import path from "node:path";
import { AI_TOOLS } from "../types/ai-tools.js";
import {
  getAllHooks,
  getConfigTemplate,
  getHooksConfig,
} from "../templates/codex/index.js";
import { ensureDir } from "../utils/file-writer.js";
import {
  resolvePlaceholders,
  resolveAllAsSkillsNeutral,
  resolveBundledSkills,
  collectSkillTemplates,
  collectSharedHooks,
  renderTemplateMap,
  writeTemplateMap,
} from "./shared.js";

/**
 * The Codex file set — written at init and diffed by `trellis update`.
 * - .agents/skills/ — shared skills from common source
 * - .codex/hooks/, hooks.json — lightweight workflow-state hook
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
  for (const hook of getAllHooks()) {
    files.set(`.codex/hooks/${hook.name}`, hook.content);
  }
  for (const [k, v] of collectSharedHooks(".codex/hooks", "codex")) {
    files.set(k, v);
  }
  files.set(".codex/hooks.json", resolvePlaceholders(getHooksConfig()));
  const config = getConfigTemplate();
  files.set(`.codex/${config.targetPath}`, config.content);

  return files;
}

export async function configureCodex(cwd: string): Promise<void> {
  const files = renderTemplateMap(collectCodexTemplates());
  await writeTemplateMap(cwd, files);
  ensureDir(path.join(cwd, ".codex", "skills"));
}
