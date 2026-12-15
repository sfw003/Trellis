import path from "node:path";
import { AI_TOOLS } from "../types/ai-tools.js";
import { getConfigTemplate } from "../templates/codex/index.js";
import { ensureDir } from "../utils/file-writer.js";
import {
  resolveAllAsSkillsNeutral,
  resolveBundledSkills,
  collectSkillTemplates,
  renderTemplateMap,
  writeTemplateMap,
} from "./shared.js";

/**
 * The Codex file set — written at init and diffed by `trellis update`.
 * - .agents/skills/ — shared skills from common source
 * - .codex/config.toml — platform config
 */
export function collectCodexTemplates(): Map<string, string> {
  const files = new Map<string, string>();
  const ctx = AI_TOOLS.codex.templateContext;

  for (const [filePath, content] of collectSkillTemplates(
    ".agents/skills",
    resolveAllAsSkillsNeutral(ctx),
    resolveBundledSkills(ctx),
  )) {
    files.set(filePath, content);
  }
  const config = getConfigTemplate();
  files.set(`.codex/${config.targetPath}`, config.content);

  return files;
}

export async function configureCodex(cwd: string): Promise<void> {
  const files = renderTemplateMap(collectCodexTemplates());
  await writeTemplateMap(cwd, files);
  ensureDir(path.join(cwd, ".codex", "skills"));
}
