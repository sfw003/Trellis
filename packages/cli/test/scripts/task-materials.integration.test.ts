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

function runPy(cwd: string, scriptRel: string, args: string[] = []): string {
  return execFileSync("python3", [path.join(cwd, scriptRel), ...args], {
    cwd,
    encoding: "utf-8",
  });
}

function initGitRepo(dir: string): void {
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: dir,
  });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
  fs.writeFileSync(path.join(dir, "README.md"), "# Demo\n");
  execFileSync("git", ["add", "README.md"], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: dir });
}

interface MaterialItem {
  path: string;
  summary?: string;
}

interface MaterialGroup {
  items: MaterialItem[];
  omitted: number;
}

interface ContextJson {
  developer: string;
  git: Record<string, unknown>;
  currentTask: {
    path: string;
    status: string;
    coreDocs: string[];
    materials: Record<string, MaterialGroup>;
  } | null;
  tasks: { active: unknown[]; directory: string };
  journal: Record<string, unknown>;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("on-demand task materials in get_context.py & platform templates", () => {
  it("handles empty task and preserves packages mode behavior", () => {
    const dir = makeTempDir("trellis-mat-empty-");
    initGitRepo(dir);
    runCli(dir, ["init", "--antigravity", "-y"]);

    const jsonOut = runPy(dir, ".trellis/scripts/get_context.py", ["--json"]);
    const parsed = JSON.parse(jsonOut) as ContextJson;
    expect(parsed.currentTask).toBeNull();
    expect(parsed.git).toBeDefined();
    expect(parsed.tasks).toBeDefined();
    expect(parsed.journal).toBeDefined();

    const textOut = runPy(dir, ".trellis/scripts/get_context.py");
    expect(textOut).toContain("## CURRENT TASK\n(none)");

    const pkgJsonOut = runPy(dir, ".trellis/scripts/get_context.py", [
      "--mode",
      "packages",
      "--json",
    ]);
    const pkgParsed = JSON.parse(pkgJsonOut) as Record<string, unknown>;
    expect(pkgParsed).not.toHaveProperty("currentTask");
    expect(pkgParsed).toHaveProperty("mode", "single-repo");

    const pkgTextOut = runPy(dir, ".trellis/scripts/get_context.py", [
      "--mode",
      "packages",
    ]);
    expect(pkgTextOut).toContain("Single-repo project");
  });

  it("extracts frontmatter summary, BOM/CRLF, heading fallbacks, code-fence skip, 4096-byte and 120-char limits, non-markdown, hidden/symlink filtering, deletion, and task switching", () => {
    const dir = makeTempDir("trellis-mat-full-");
    initGitRepo(dir);
    runCli(dir, ["init", "--antigravity", "-y"]);

    const taskARel = runPy(dir, ".trellis/scripts/task.py", [
      "create",
      "Task Alpha",
      "--slug",
      "alpha",
      "--description",
      "Primary test task",
    ]).trim();
    runPy(dir, ".trellis/scripts/task.py", ["start", "alpha"]);

    const taskADir = path.join(dir, taskARel);
    // Create progress.md and plan.md out of order; coreDocs must remain [prd.md, plan.md, progress.md]
    fs.writeFileSync(path.join(taskADir, "progress.md"), "# Progress\n");
    fs.writeFileSync(path.join(taskADir, "plan.md"), "# Plan\n");

    const researchDir = path.join(taskADir, "research");
    const refsDir = path.join(taskADir, "refs");
    const learningsDir = path.join(taskADir, "learnings");
    fs.mkdirSync(researchDir, { recursive: true });
    fs.mkdirSync(refsDir, { recursive: true });
    fs.mkdirSync(learningsDir, { recursive: true });

    // 01: UTF-8 BOM + CRLF + frontmatter single-line summary
    const bomCrlf = Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from(
        '---\r\nsummary: "系统声线验证结论"\r\ndate: 2026-12-15\r\n---\r\n\r\n# Ignored Title\r\n',
        "utf-8",
      ),
    ]);
    fs.writeFileSync(path.join(researchDir, "01-bom-crlf.md"), bomCrlf);

    // 02: H1 fallback while skipping fenced code blocks (``` and ~~~)
    fs.writeFileSync(
      path.join(researchDir, "02-fence-h1.md"),
      [
        "```bash",
        "# Fake heading inside backtick fence",
        "```",
        "~~~md",
        "# Fake heading inside tilde fence",
        "~~~",
        "## Earlier H2 should lose to H1",
        "# Real Level One Heading",
      ].join("\n"),
    );

    // 03: H2 fallback when no H1 exists
    fs.writeFileSync(
      path.join(researchDir, "03-h2-only.md"),
      "Intro paragraph.\n\n## Fallback H2 Heading ##\n",
    );

    // 04: Summary > 120 chars is clamped to <= 120 chars
    const longSummary = "A".repeat(150);
    fs.writeFileSync(
      path.join(researchDir, "04-long.md"),
      `---\nsummary: "${longSummary}"\n---\n`,
    );

    // 05: Heading beyond 4096 bytes -> no summary (path only)
    fs.writeFileSync(
      path.join(researchDir, "05-late-heading.md"),
      "x".repeat(4200) + "\n# Too Late Heading\n",
    );

    // 06: No heading markdown -> path only
    fs.writeFileSync(
      path.join(researchDir, "06-plain.md"),
      "Just plain text without any heading.\n",
    );

    // Hidden file, nested subdir file, and symlink must be skipped
    fs.writeFileSync(path.join(researchDir, ".hidden.md"), "# Hidden\n");
    fs.mkdirSync(path.join(researchDir, "nested"), { recursive: true });
    fs.writeFileSync(
      path.join(researchDir, "nested", "sub.md"),
      "# Nested\n",
    );
    fs.symlinkSync(
      path.join(researchDir, "01-bom-crlf.md"),
      path.join(researchDir, "99-link.md"),
    );

    // refs/: non-markdown file -> path only
    fs.writeFileSync(path.join(refsDir, "design.pdf"), "%PDF-1.4 binary");

    // learnings/: empty dir -> must be omitted from materials

    const parsed = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", ["--json"]),
    ) as ContextJson;

    expect(parsed.currentTask).not.toBeNull();
    expect(parsed.currentTask?.path).toBe(taskARel);
    expect(parsed.currentTask?.status).toBe("in_progress");
    expect(parsed.currentTask?.coreDocs).toEqual([
      "prd.md",
      "plan.md",
      "progress.md",
    ]);

    const materials = parsed.currentTask?.materials ?? {};
    expect(Object.keys(materials).sort()).toEqual(["refs", "research"]);
    expect(materials.learnings).toBeUndefined();

    expect(materials.research?.omitted).toBe(0);
    expect(materials.research?.items).toEqual([
      { path: "research/01-bom-crlf.md", summary: "系统声线验证结论" },
      { path: "research/02-fence-h1.md", summary: "Real Level One Heading" },
      { path: "research/03-h2-only.md", summary: "Fallback H2 Heading" },
      {
        path: "research/04-long.md",
        summary: "A".repeat(119) + "…",
      },
      { path: "research/05-late-heading.md" },
      { path: "research/06-plain.md" },
    ]);
    expect(materials.research?.items[3]?.summary?.length).toBeLessThanOrEqual(
      120,
    );

    expect(materials.refs).toEqual({
      items: [{ path: "refs/design.pdf" }],
      omitted: 0,
    });

    // Verify text output formatting
    const textOut = runPy(dir, ".trellis/scripts/get_context.py");
    expect(textOut).toContain("Core docs: prd.md, plan.md, progress.md");
    expect(textOut).toContain("  - research/01-bom-crlf.md — 系统声线验证结论");
    expect(textOut).toContain("  - research/05-late-heading.md\n");
    expect(textOut).toContain("  - refs/design.pdf\n");
    expect(textOut).not.toContain("Learnings");

    // Dynamic scan: deleting a file immediately removes it
    fs.unlinkSync(path.join(researchDir, "06-plain.md"));
    const afterDelete = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", ["--json"]),
    ) as ContextJson;
    expect(
      afterDelete.currentTask?.materials.research?.items.map((i) => i.path),
    ).not.toContain("research/06-plain.md");

    // Switching task updates currentTask path and materials
    const taskBRel = runPy(dir, ".trellis/scripts/task.py", [
      "create",
      "Task Beta",
      "--slug",
      "beta",
      "--description",
      "Second task",
      "--no-start",
    ]).trim();
    const taskBLearnings = path.join(dir, taskBRel, "learnings");
    fs.mkdirSync(taskBLearnings, { recursive: true });
    fs.writeFileSync(
      path.join(taskBLearnings, "2026-12-16-note.md"),
      '---\nsummary: "Beta 学习沉淀摘要"\n---\n\n# Beta Note\n',
    );
    runPy(dir, ".trellis/scripts/task.py", ["start", "beta"]);

    const afterSwitch = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", ["--json"]),
    ) as ContextJson;
    expect(afterSwitch.currentTask?.path).toBe(taskBRel);
    expect(afterSwitch.currentTask?.coreDocs).toEqual(["prd.md"]);
    expect(Object.keys(afterSwitch.currentTask?.materials ?? {})).toEqual([
      "learnings",
    ]);
    expect(afterSwitch.currentTask?.materials.learnings?.items).toEqual([
      { path: "learnings/2026-12-16-note.md", summary: "Beta 学习沉淀摘要" },
    ]);
  });

  it("caps materials at 30 items by default and expands with --all-materials", () => {
    const dir = makeTempDir("trellis-mat-limit-");
    initGitRepo(dir);
    runCli(dir, ["init", "--antigravity", "-y"]);

    const taskRel = runPy(dir, ".trellis/scripts/task.py", [
      "create",
      "Many Research",
      "--slug",
      "many-research",
      "--description",
      "Test 30-item cap",
    ]).trim();
    const researchDir = path.join(dir, taskRel, "research");
    fs.mkdirSync(researchDir, { recursive: true });

    for (let i = 1; i <= 35; i++) {
      const idx = String(i).padStart(2, "0");
      fs.writeFileSync(
        path.join(researchDir, `doc-${idx}.md`),
        `# Report ${idx}\n\nBody text ${idx}\n`,
      );
    }

    const defaultJson = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", ["--json"]),
    ) as ContextJson;
    expect(defaultJson.currentTask?.materials.research?.items.length).toBe(30);
    expect(defaultJson.currentTask?.materials.research?.omitted).toBe(5);

    const defaultText = runPy(dir, ".trellis/scripts/get_context.py");
    expect(defaultText).toContain("5 more omitted");

    const allJson = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", [
        "--json",
        "--all-materials",
      ]),
    ) as ContextJson;
    expect(allJson.currentTask?.materials.research?.items.length).toBe(35);
    expect(allJson.currentTask?.materials.research?.omitted).toBe(0);

    const allText = runPy(dir, ".trellis/scripts/get_context.py", [
      "--all-materials",
    ]);
    expect(allText).toContain("research/doc-35.md — Report 35");
    expect(allText).not.toContain("Body text 35");
  });

  it("updates existing projects cleanly via trellis update while preserving historical docs and verifies all platform entrypoints", () => {
    const dir = makeTempDir("trellis-mat-update-");
    initGitRepo(dir);
    runCli(dir, ["init", "--antigravity", "--cursor", "--codex", "-y"]);

    // Verify all platform entrypoints reflect on-demand loading
    const startPaths = [
      ".agents/skills/trellis-start/SKILL.md",
      ".cursor/commands/trellis-start.md",
    ];
    for (const rel of startPaths) {
      const content = fs.readFileSync(path.join(dir, rel), "utf-8");
      expect(content).toContain("trellis-continue");
      expect(content).not.toContain("Read existing files in `.trellis/tasks/<task>/` (`prd.md`, `research/*.md`");
    }

    const continuePaths = [
      ".agents/skills/trellis-continue/SKILL.md",
      ".cursor/commands/trellis-continue.md",
    ];
    for (const rel of continuePaths) {
      const content = fs.readFileSync(path.join(dir, rel), "utf-8");
      expect(content).toContain("re-run `get_context.py`");
      expect(content).toContain("Load on demand");
    }

    for (const skillRel of [
      ".agents/skills/trellis-research/SKILL.md",
      ".cursor/skills/trellis-research/SKILL.md",
      ".agents/skills/trellis-retro/SKILL.md",
      ".cursor/skills/trellis-retro/SKILL.md",
    ]) {
      const content = fs.readFileSync(path.join(dir, skillRel), "utf-8");
      expect(content).toContain("summary:");
    }

    // Simulate an older project missing task_materials.py and holding a historical research doc
    const taskRel = runPy(dir, ".trellis/scripts/task.py", [
      "create",
      "Legacy Task",
      "--slug",
      "legacy",
      "--description",
      "Historical docs test",
    ]).trim();
    const legacyDocPath = path.join(dir, taskRel, "research", "old-notes.md");
    fs.mkdirSync(path.dirname(legacyDocPath), { recursive: true });
    const legacyContent = "# Legacy Research Title\n\nOriginal content stays untouched.\n";
    fs.writeFileSync(legacyDocPath, legacyContent);

    // Simulate an older project (pre-0.6.22): task_materials.py did not exist on disk or in hashes
    const hashesPath = path.join(dir, ".trellis/.template-hashes.json");
    const hashesDoc = JSON.parse(fs.readFileSync(hashesPath, "utf-8")) as {
      hashes?: Record<string, string>;
      [key: string]: unknown;
    };
    if (hashesDoc.hashes) {
      delete hashesDoc.hashes[".trellis/scripts/common/task_materials.py"];
    } else {
      delete hashesDoc[".trellis/scripts/common/task_materials.py"];
    }
    fs.writeFileSync(hashesPath, JSON.stringify(hashesDoc, null, 2));
    fs.unlinkSync(path.join(dir, ".trellis/scripts/common/task_materials.py"));
    fs.writeFileSync(path.join(dir, ".trellis/.version"), "0.6.20\n");

    runCli(dir, ["update", "-f"]);

    // task_materials.py restored by update, historical doc untouched, heading fallback works
    expect(
      fs.existsSync(path.join(dir, ".trellis/scripts/common/task_materials.py")),
    ).toBe(true);
    expect(fs.readFileSync(legacyDocPath, "utf-8")).toBe(legacyContent);

    const parsed = JSON.parse(
      runPy(dir, ".trellis/scripts/get_context.py", ["--json"]),
    ) as ContextJson;
    expect(parsed.currentTask?.materials.research?.items).toEqual([
      { path: "research/old-notes.md", summary: "Legacy Research Title" },
    ]);
  });
});
