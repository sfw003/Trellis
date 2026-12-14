import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DIR_NAMES, PATHS } from "../constants/paths.js";
import { AI_TOOLS, type AITool } from "../types/ai-tools.js";
import { ensureDir, writeFile } from "./file-writer.js";

export interface PresetInfo {
  name: string;
  dir: string;
  source: "default" | "user" | "path";
}

export function getUserPresetsDir(): string {
  return path.join(os.homedir(), ".trellis", "presets");
}

function listSubdirs(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();
}

/**
 * List available local presets: the built-in `default` (no overlay) plus any
 * user-defined preset directories under `~/.trellis/presets/`.
 */
export function listAvailablePresets(): PresetInfo[] {
  const presets: PresetInfo[] = [
    { name: "default", dir: "", source: "default" },
  ];

  const userDir = getUserPresetsDir();
  for (const name of listSubdirs(userDir)) {
    if (name === "default") continue;
    presets.push({
      name,
      dir: path.join(userDir, name),
      source: "user",
    });
  }

  return presets;
}

/**
 * Resolve a `--preset <name-or-path>` argument to a local directory.
 */
export function resolvePreset(presetArg: string): PresetInfo {
  const trimmed = presetArg.trim();
  if (trimmed === "default") {
    return { name: "default", dir: "", source: "default" };
  }

  const asPath = path.resolve(trimmed);
  if (fs.existsSync(asPath) && fs.statSync(asPath).isDirectory()) {
    return {
      name: path.basename(asPath),
      dir: asPath,
      source: "path",
    };
  }

  const available = listAvailablePresets();
  const match = available.find((p) => p.name === trimmed);
  if (match) return match;

  const known = available.map((p) => p.name).join(", ");
  throw new Error(
    `Preset "${trimmed}" not found. Available presets: ${known}. ` +
      `Put personal/company presets in ~/.trellis/presets/<name>/ or pass a local directory path.`,
  );
}

async function copyOverlayDir(
  srcDir: string,
  destDir: string,
): Promise<string[]> {
  const written: string[] = [];
  if (!fs.existsSync(srcDir)) return written;

  ensureDir(destDir);
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".DS_Store") || entry.name === "__pycache__") {
      continue;
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      written.push(...(await copyOverlayDir(srcPath, destPath)));
    } else if (entry.isFile()) {
      const content = fs.readFileSync(srcPath, "utf-8");
      await writeFile(destPath, content);
      written.push(destPath);
    }
  }
  return written;
}

function getSkillTargetDirs(platforms: AITool[]): string[] {
  const dirs = new Set<string>();
  for (const platform of platforms) {
    if (AI_TOOLS[platform].supportsAgentSkills) {
      dirs.add(".agents/skills");
    } else if (platform === "cursor") {
      dirs.add(".cursor/skills");
    }
  }
  return [...dirs];
}

/**
 * Apply a local preset directory on top of an initialized project:
 * - `<preset>/spec/**` -> `.trellis/spec/**`
 * - `<preset>/workflow.md` -> `.trellis/workflow.md`
 * - `<preset>/workflow/**` -> `.trellis/workflow/**`
 * - `<preset>/skills/**` -> each selected platform's skills dir (`.agents/skills/`, `.cursor/skills/`)
 */
export async function applyPresetOverlay(
  cwd: string,
  preset: PresetInfo,
  platforms: AITool[],
): Promise<string[]> {
  if (!preset.dir) return [];

  const applied: string[] = [];

  const specSrc = path.join(preset.dir, "spec");
  applied.push(...(await copyOverlayDir(specSrc, path.join(cwd, PATHS.SPEC))));

  const workflowFileSrc = path.join(preset.dir, "workflow.md");
  if (fs.existsSync(workflowFileSrc) && fs.statSync(workflowFileSrc).isFile()) {
    const dest = path.join(cwd, PATHS.WORKFLOW_GUIDE_FILE);
    await writeFile(dest, fs.readFileSync(workflowFileSrc, "utf-8"));
    applied.push(dest);
  }
  const workflowDirSrc = path.join(preset.dir, "workflow");
  applied.push(
    ...(await copyOverlayDir(
      workflowDirSrc,
      path.join(cwd, DIR_NAMES.WORKFLOW, "workflow"),
    )),
  );

  for (const skillFolderName of ["skills", "skill"]) {
    const skillsSrc = path.join(preset.dir, skillFolderName);
    if (!fs.existsSync(skillsSrc)) continue;
    for (const targetRel of getSkillTargetDirs(platforms)) {
      applied.push(
        ...(await copyOverlayDir(skillsSrc, path.join(cwd, targetRel))),
      );
    }
  }

  return applied;
}
