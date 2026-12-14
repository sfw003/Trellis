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

describe("slim trellis CLI (Cursor / Codex / Antigravity)", () => {
  it("initializes Antigravity with .agents/skills, .agent/workflows, single spec.md, and no workspace", () => {
    const dir = makeTempDir("trellis-ag-");
    runCli(dir, ["init", "--antigravity", "-y"]);

    expect(fs.existsSync(path.join(dir, ".trellis/workflow.md"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".trellis/spec/spec.md"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".trellis/tasks"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".trellis/workspace"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".trellis/agents"))).toBe(false);

    expect(fs.existsSync(path.join(dir, ".agents/skills"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".agent/workflows"))).toBe(true);
    expect(fs.existsSync(path.join(dir, "AGENTS.md"))).toBe(true);

    const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf-8");
    expect(agentsMd).toContain("No slash commands or hooks required");

    const platformsOut = runCli(dir, ["platforms", "--json"]);
    const parsed = JSON.parse(platformsOut) as {
      platforms: { id: string }[];
    };
    expect(parsed.platforms.map((p) => p.id)).toEqual(["antigravity"]);
  });

  it("initializes Cursor and Codex without sub-agent profiles or sub-agent hooks", () => {
    const dir = makeTempDir("trellis-cc-");
    runCli(dir, ["init", "--cursor", "--codex", "-y"]);

    expect(fs.existsSync(path.join(dir, ".cursor/hooks.json"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".cursor/agents"))).toBe(false);
    expect(
      fs.existsSync(path.join(dir, ".cursor/hooks/inject-subagent-context.py")),
    ).toBe(false);

    expect(fs.existsSync(path.join(dir, ".codex/hooks.json"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".codex/config.toml"))).toBe(true);
    expect(fs.existsSync(path.join(dir, ".codex/agents"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".agents/skills"))).toBe(true);

    const platformsOut = runCli(dir, ["platforms", "--json"]);
    const parsed = JSON.parse(platformsOut) as {
      platforms: { id: string }[];
    };
    expect(parsed.platforms.map((p) => p.id).sort()).toEqual([
      "codex",
      "cursor",
    ]);
  });

  it("applies a local --preset overlay across spec/, workflow.md, workflow/, and skills/", () => {
    const dir = makeTempDir("trellis-preset-proj-");
    const presetDir = makeTempDir("trellis-preset-src-");

    fs.mkdirSync(path.join(presetDir, "spec"), { recursive: true });
    fs.writeFileSync(
      path.join(presetDir, "spec/spec.md"),
      "# Company Spec\nCustom rules.\n",
    );
    fs.writeFileSync(
      path.join(presetDir, "workflow.md"),
      "# Company Workflow\nCustom phases.\n",
    );
    fs.mkdirSync(path.join(presetDir, "workflow"), { recursive: true });
    fs.writeFileSync(
      path.join(presetDir, "workflow/release.md"),
      "# Release Checklist\n",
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
      fs.readFileSync(path.join(dir, ".trellis/workflow.md"), "utf-8"),
    ).toBe("# Company Workflow\nCustom phases.\n");
    expect(
      fs.existsSync(path.join(dir, ".trellis/workflow/release.md")),
    ).toBe(true);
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

  it("cleanly uninstalls Trellis from an initialized project", () => {
    const dir = makeTempDir("trellis-uninstall-");
    runCli(dir, ["init", "--antigravity", "-y"]);
    runCli(dir, ["uninstall", "-y"]);

    expect(fs.existsSync(path.join(dir, ".trellis"))).toBe(false);
    expect(fs.existsSync(path.join(dir, ".agent/workflows"))).toBe(false);
  });
});
