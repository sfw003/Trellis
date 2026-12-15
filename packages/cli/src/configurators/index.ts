/**
 * Platform Registry — Single source of truth for platform functions and derived helpers
 */

import {
  AI_TOOLS,
  getManagedPaths,
  type AITool,
  type CliFlag,
} from "../types/ai-tools.js";
import { loadHashes } from "../utils/template-hash.js";
import { collectCursorTemplates } from "./cursor.js";
import { collectCodexTemplates, configureCodex } from "./codex.js";
import { collectAntigravityTemplates } from "./antigravity.js";
import {
  renderTemplateMap,
  writeTemplateMap,
  type PlatformConfigureOptions,
} from "./shared.js";

interface PlatformFunctions {
  configure: (cwd: string, options?: PlatformConfigureOptions) => Promise<void>;
  collectTemplates?: () => Map<string, string>;
}

function fromTemplates(
  collectTemplates: () => Map<string, string>,
): PlatformFunctions {
  return {
    configure: (cwd) => writeTemplateMap(cwd, collectTemplates()),
    collectTemplates,
  };
}

const PLATFORM_FUNCTIONS: Record<AITool, PlatformFunctions> = {
  cursor: fromTemplates(collectCursorTemplates),
  codex: { configure: configureCodex, collectTemplates: collectCodexTemplates },
  antigravity: fromTemplates(collectAntigravityTemplates),
};

export const PLATFORM_IDS = Object.keys(AI_TOOLS) as AITool[];

export const CONFIG_DIRS = PLATFORM_IDS.map((id) => AI_TOOLS[id].configDir);

export const PLATFORM_MANAGED_DIRS = PLATFORM_IDS.flatMap((id) =>
  getManagedPaths(id),
);

export const ALL_MANAGED_DIRS = [".trellis", ...new Set(PLATFORM_MANAGED_DIRS)];

export function getConfiguredPlatforms(cwd: string): Set<AITool> {
  const platforms = new Set<AITool>();
  const hashes = loadHashes(cwd);

  for (const id of PLATFORM_IDS) {
    const configDir = AI_TOOLS[id].configDir;
    // Skip platforms whose sole configDir is the shared `.agents/skills` root
    // until exclusive platforms (e.g. codex) have been checked.
    if (configDir === ".agents/skills") continue;
    const templates = collectPlatformTemplates(id);
    const hasTrackedTemplate = [...(templates?.keys() ?? [])].some(
      (relativePath) =>
        (relativePath === configDir ||
          relativePath.startsWith(`${configDir}/`)) &&
        hashes[relativePath] !== undefined,
    );
    if (hasTrackedTemplate) {
      platforms.add(id);
    }
  }

  const sharedSkillsOwned = [...platforms].some(
    (id) => AI_TOOLS[id].supportsAgentSkills,
  );
  if (!sharedSkillsOwned) {
    for (const id of PLATFORM_IDS) {
      if (AI_TOOLS[id].configDir !== ".agents/skills") continue;
      const templates = collectPlatformTemplates(id);
      const hasTrackedTemplate = [...(templates?.keys() ?? [])].some(
        (relativePath) =>
          relativePath.startsWith(".agents/skills/") &&
          hashes[relativePath] !== undefined,
      );
      if (hasTrackedTemplate) {
        platforms.add(id);
      }
    }
  }

  return platforms;
}

export function getPlatformsWithPythonHooks(): AITool[] {
  return PLATFORM_IDS.filter((id) => AI_TOOLS[id].hasPythonHooks);
}

export function isManagedPath(dirPath: string): boolean {
  const normalized = dirPath.replace(/\\/g, "/");
  return ALL_MANAGED_DIRS.some(
    (d) => normalized.startsWith(d + "/") || normalized === d,
  );
}

export function isManagedRootDir(dirName: string): boolean {
  return ALL_MANAGED_DIRS.includes(dirName);
}

export function getPlatformManagedPaths(platformId: AITool): string[] {
  return getManagedPaths(platformId);
}

export function configurePlatform(
  platformId: AITool,
  cwd: string,
  options?: PlatformConfigureOptions,
): Promise<void> {
  return PLATFORM_FUNCTIONS[platformId].configure(cwd, options);
}

export function collectPlatformTemplates(
  platformId: AITool,
): Map<string, string> | undefined {
  const map = PLATFORM_FUNCTIONS[platformId].collectTemplates?.();
  return map ? renderTemplateMap(map) : map;
}

export function getInitToolChoices(): {
  key: CliFlag;
  name: string;
  defaultChecked: boolean;
  platformId: AITool;
}[] {
  return PLATFORM_IDS.map((id) => ({
    key: AI_TOOLS[id].cliFlag,
    name: AI_TOOLS[id].name,
    defaultChecked: AI_TOOLS[id].defaultChecked,
    platformId: id,
  }));
}

export function resolveCliFlag(flag: string): AITool | undefined {
  return PLATFORM_IDS.find((id) => AI_TOOLS[id].cliFlag === flag);
}
