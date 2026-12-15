import { AI_TOOLS } from "../types/ai-tools.js";
import {
  collectSkillTemplates,
  resolveAllAsSkillsNeutral,
  resolveBundledSkills,
} from "./shared.js";

/**
 * The Antigravity file set — written at init and diffed by `trellis update`.
 * - `.agents/skills/trellis-{name}/SKILL.md` — standard skills auto-discovered
 *   by Antigravity without requiring hooks or slash commands
 */
export function collectAntigravityTemplates(): Map<string, string> {
  const ctx = AI_TOOLS.antigravity.templateContext;
  const files = new Map<string, string>();

  for (const [filePath, content] of collectSkillTemplates(
    ".agents/skills",
    resolveAllAsSkillsNeutral(ctx),
    resolveBundledSkills(ctx),
  )) {
    files.set(filePath, content);
  }

  return files;
}
