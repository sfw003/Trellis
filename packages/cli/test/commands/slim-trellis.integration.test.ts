import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_BIN = path.resolve(__dirname, "../../bin/trellis.js");

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runCli(cwd: string, args: string[]): string {
  return execFileSync(process.execPath, [CLI_BIN, ...args], {
    cwd,
    encoding: "utf-8",
    env: { ...process.env, TRELLIS_QUIET: "1" },
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("slim trellis CLI (universal .agents/skills)", () => {
  it("initializes universal .agents/skills by default with no .cursor, .codex, workflow.md, .agent/workflows, or workspace", () => {
    const dir = makeTempDir("trellis-ag-");
    runCli(dir, ["init", "-y"]);

    expect(fs.existsSync(path.join(dir, ".trellis/workflow.md"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".trellis/spec/spec.md"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".trellis/tasks"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".trellis/workspace"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".trellis/agents"))).toBe(false);

    expect(fs.existsSync(path.join(dir, ".agents/skills"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".agent/workflows"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".cursor"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".codex"))).toBe(false);
    expect(fs.existsSync(path.join(dir, "AGENTS.md"))).toBe(true);

    const installedSkills = fs
      .readdirSync(path.join(dir, ".agents/skills"))
      .sort();
    expect(installedSkills).toEqual([
      "trellis-bug-fix",
      "trellis-code-review",
      "trellis-continue",
      "trellis-explore",
      "trellis-finish-work",
      "trellis-interview",
      "trellis-plan",
      "trellis-research",
      "trellis-retro",
      "trellis-start",
    ]);

    const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf-8");
    expect(agentsMd).toContain("No slash commands or hooks required");

    const platformsOut = runCli(dir, ["platforms", "--json"]);
    const parsed = JSON.parse(platformsOut) as {
      platforms: { id: string }[];
    };
    expect(parsed.platforms.map((p) => p.id)).toEqual(["agents"]);
  });

  it("accepts legacy --cursor / --codex / --antigravity flags as universal .agents/skills aliases", () => {
    const dir = makeTempDir("trellis-cc-");
    runCli(dir, ["init", "--cursor", "--codex", "--antigravity", "-y"]);

    expect(fs.existsSync(path.join(dir, ".cursor"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".codex"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".agents/skills/trellis-start/SKILL.md"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "AGENTS.md"))).toBe(true);

    const platformsOut = runCli(dir, ["platforms", "--json"]);
    const parsed = JSON.parse(platformsOut) as {
      platforms: { id: string }[];
    };
    expect(parsed.platforms.map((p) => p.id)).toEqual(["agents"]);
  });

  it("applies a local --preset overlay across spec/ and skills/", () => {
    const dir = makeTempDir("trellis-preset-proj-");
    const presetDir = makeTempDir("trellis-preset-src-");

    fs.mkdirSync(path.join(presetDir, "spec"), { recursive: true });
    fs.writeFileSync(
      path.join(presetDir, "spec/spec.md"),
      "# Company Spec\nCustom rules.\n",
    );
    fs.mkdirSync(path.join(presetDir, "skills/company-review"), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(presetDir, "skills/company-review/SKILL.md"),
      "---\nname: company-review\ndescription: Company review\n---\n",
    );

    runCli(dir, ["init", "--antigravity", "--preset", presetDir, "-y"]);

    expect(
      fs.readFileSync(path.join(dir, ".trellis/spec/spec.md"), "utf-8"),
    ).toBe("# Company Spec\nCustom rules.\n");
    expect(
      fs.existsSync(
        path.join(dir, ".agents/skills/company-review/SKILL.md"),
      ),
    ).toBe(true);
  });

  it("runs task.py create/start/list/finish/archive without developer setup or JSONL manifests", () => {
    const dir = makeTempDir("trellis-task-");
    runCli(dir, ["init", "--antigravity", "-y"]);

    const taskScript = path.join(dir, ".trellis/scripts/task.py");
    const taskRel = execFileSync(
      "python3",
      [
        taskScript,
        "create",
        "My test task",
        "--slug",
        "my-test",
        "--description",
        "Verify slim task lifecycle",
      ],
      { cwd: dir, encoding: "utf-8" },
    ).trim();

    const taskDir = path.join(dir, taskRel);
    expect(fs.existsSync(path.join(taskDir, "task.json"))).toBe(true);
    expect(fs.existsSync(path.join(taskDir, "implement.jsonl"))).toBe(false);
    expect(fs.existsSync(path.join(taskDir, "check.jsonl"))).toBe(false);

    execFileSync("python3", [taskScript, "start", "my-test"], {
      cwd: dir,
      encoding: "utf-8",
    });

    const listOut = execFileSync("python3", [taskScript, "list", "--json"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const listData = JSON.parse(listOut) as {
      tasks: { name: string; status: string }[];
    };
    expect(listData.tasks.length).toBe(1);
    expect(listData.tasks[0]?.status).toBe("in_progress");

    const ctxOut = execFileSync(
      "python3",
      [path.join(dir, ".trellis/scripts/get_context.py")],
      { cwd: dir, encoding: "utf-8" },
    );
    expect(ctxOut).toContain("12-");
    expect(ctxOut).toContain("in_progress");

    // Argless pause clears .current-task and marks paused
    execFileSync("python3", [taskScript, "pause"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const pausedOut = execFileSync("python3", [taskScript, "list", "--json"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const pausedData = JSON.parse(pausedOut) as {
      tasks: { name: string; status: string }[];
    };
    expect(pausedData.tasks[0]?.status).toBe("paused");

    // Resume via start
    execFileSync("python3", [taskScript, "start", "my-test"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const resumedOut = execFileSync("python3", [taskScript, "list", "--json"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const resumedData = JSON.parse(resumedOut) as {
      tasks: { name: string; status: string }[];
    };
    expect(resumedData.tasks[0]?.status).toBe("in_progress");

    // Starting a second task auto-pauses the first
    execFileSync(
      "python3",
      [
        taskScript,
        "create",
        "Second task",
        "--slug",
        "second-task",
        "--description",
        "Verify auto-pause on task switch",
        "--no-start",
      ],
      { cwd: dir, encoding: "utf-8" },
    );
    execFileSync("python3", [taskScript, "start", "second-task"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const switchedOut = execFileSync("python3", [taskScript, "list", "--json"], {
      cwd: dir,
      encoding: "utf-8",
    });
    const switchedData = JSON.parse(switchedOut) as {
      tasks: { id: string; status: string }[];
    };
    const statusById = Object.fromEntries(
      switchedData.tasks.map((t) => [t.id, t.status]),
    );
    expect(statusById["my-test"]).toBe("paused");
    expect(statusById["second-task"]).toBe("in_progress");

    execFileSync("python3", [taskScript, "finish"], {
      cwd: dir,
      encoding: "utf-8",
    });
    execFileSync(
      "python3",
      [
        taskScript,
        "archive",
        "my-test",
        "--skip-branch-validation",
        "--no-commit",
      ],
      { cwd: dir, encoding: "utf-8" },
    );

    expect(fs.existsSync(taskDir)).toBe(false);
  });

  it("executes all bundled skill Python scripts and preserves spec.md across trellis update", () => {
    const dir = makeTempDir("trellis-scripts-");
    execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
    execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: dir });
    execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
    fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
    execFileSync("git", ["add", "README.md"], { cwd: dir });
    execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: dir });

    runCli(dir, ["init", "--antigravity", "-y"]);

    const smokeCmds: [string, string[]][] = [
      [".agents/skills/trellis-explore/scripts/repo_map.py", ["--workspace", dir]],
      [".agents/skills/trellis-code-review/scripts/review_helper.py", ["--workspace", dir]],
      [".agents/skills/trellis-retro/scripts/collect_learnings.py", ["--workspace", dir, "--json"]],
      [".agents/skills/trellis-explore/scripts/preferences.py", ["show"]],
      [".agents/skills/trellis-plan/scripts/preferences.py", ["show"]],
      [".agents/skills/trellis-research/scripts/preferences.py", ["show"]],
    ];
    for (const [relScript, args] of smokeCmds) {
      execFileSync("python3", [path.join(dir, relScript), ...args], {
        cwd: dir,
        encoding: "utf-8",
      });
    }

    const specPath = path.join(dir, ".trellis/spec/spec.md");
    fs.appendFileSync(specPath, "\n- Custom user rule\n");
    runCli(dir, ["update", "-s"]);
    expect(fs.readFileSync(specPath, "utf-8")).toContain("Custom user rule");
  });

  it("collects learnings across active tasks, archived tasks, and standalone notes via trellis-retro", () => {
    const dir = makeTempDir("trellis-retro-");
    runCli(dir, ["init", "--antigravity", "-y"]);

    // 1. Active task learning
    const activeLearnings = path.join(dir, ".trellis/tasks/12-15-pdf/learnings");
    fs.mkdirSync(activeLearnings, { recursive: true });
    fs.writeFileSync(
      path.join(activeLearnings, "2026-12-15-font-subset.md"),
      "---\ndate: 2026-12-15\ntask: 12-15-pdf\ntags: [performance, pdf]\n---\n\n# PDF Font Subsetting\n",
    );

    // 2. Archived task learning
    const archivedLearnings = path.join(
      dir,
      ".trellis/tasks/archive/2026-11/11-10-cache/learnings",
    );
    fs.mkdirSync(archivedLearnings, { recursive: true });
    fs.writeFileSync(
      path.join(archivedLearnings, "2026-11-12-redis-stampede.md"),
      "---\ndate: 2026-11-12\ntask: 11-10-cache\ntags: [performance, redis]\n---\n\n# Redis Cache Stampede Fix\n",
    );

    // 3. Standalone learning (no active task)
    const standaloneDir = path.join(dir, ".trellis/learnings");
    fs.mkdirSync(standaloneDir, { recursive: true });
    fs.writeFileSync(
      path.join(standaloneDir, "2026-12-01-ci-flaky.md"),
      "---\ndate: 2026-12-01\ntask: standalone\ntags: [ci]\n---\n\n# Flaky CI Race Condition\n",
    );

    const script = path.join(
      dir,
      ".agents/skills/trellis-retro/scripts/collect_learnings.py",
    );
    const outAll = execFileSync(
      "python3",
      [script, "--workspace", dir, "--json"],
      { cwd: dir, encoding: "utf-8" },
    );
    const parsedAll = JSON.parse(outAll) as {
      export_dir: string;
      index: string;
      count: number;
      items: { scope: string; title: string; export_rel_path: string }[];
    };

    expect(parsedAll.count).toBe(3);
    expect(parsedAll.items.map((i) => i.scope).sort()).toEqual([
      "active_task",
      "archived_task",
      "standalone",
    ]);
    expect(fs.existsSync(path.join(dir, parsedAll.index))).toBe(true);
    for (const item of parsedAll.items) {
      expect(
        fs.existsSync(path.join(dir, parsedAll.export_dir, item.export_rel_path)),
      ).toBe(true);
    }

    // Filter by --since and --tag
    const outFiltered = execFileSync(
      "python3",
      [
        script,
        "--workspace",
        dir,
        "--since",
        "2026-12-01",
        "--tag",
        "performance",
        "--json",
      ],
      { cwd: dir, encoding: "utf-8" },
    );
    const parsedFiltered = JSON.parse(outFiltered) as {
      count: number;
      items: { title: string }[];
    };
    expect(parsedFiltered.count).toBe(1);
    expect(parsedFiltered.items[0]?.title).toBe("PDF Font Subsetting");
  });

  it("populates universal .agents/skills when updating a legacy .cursor-only project", () => {
    const dir = makeTempDir("trellis-legacy-cursor-update-");
    runCli(dir, ["init", "-y"]);

    // Simulate a legacy 0.6.21 project that only had .cursor/ tracked and no .agents/skills/
    fs.rmSync(path.join(dir, ".agents"), { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, ".cursor/commands"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, ".cursor/commands/start.md"),
      "# Legacy Cursor Command\n",
    );
    const hashesPath = path.join(dir, ".trellis/.template-hashes.json");
    const hashesDoc = JSON.parse(fs.readFileSync(hashesPath, "utf-8")) as {
      __version: number;
      hashes: Record<string, string>;
    };
    hashesDoc.hashes = Object.fromEntries(
      Object.entries(hashesDoc.hashes).filter(
        ([key]) => !key.startsWith(".agents/"),
      ),
    );
    hashesDoc.hashes[".cursor/commands/start.md"] = "legacy-hash";
    fs.writeFileSync(hashesPath, JSON.stringify(hashesDoc, null, 2));

    runCli(dir, ["update", "-f"]);

    expect(
      fs.existsSync(path.join(dir, ".agents/skills/trellis-start/SKILL.md")),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(dir, ".agents/skills/trellis-continue/SKILL.md")),
    ).toBe(true);
  });

  it("cleanly uninstalls Trellis from an initialized project", () => {
    const dir = makeTempDir("trellis-uninstall-");
    runCli(dir, ["init", "--antigravity", "-y"]);
    runCli(dir, ["uninstall", "-y"]);

    expect(fs.existsSync(path.join(dir, ".trellis"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".agents/skills"))).toBe(false);
  });
});
