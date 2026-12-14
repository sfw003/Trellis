import { AI_TOOLS } from "../types/ai-tools.js";
import {
  collectSkillTemplates,
  resolveAllAsSkillsNeutral,
  resolveBundledSkills,
  resolveCommands,
  resolvePlaceholders,
} from "./shared.js";

/**
 * The Antigravity file set — written at init and diffed by `trellis update`.
 * - `.agents/skills/trellis-{name}/SKILL.md` — standard skills auto-discovered
 *   by Antigravity without requiring hooks or slash commands
 * - `.agent/workflows/{name}.md` — optional slash workflows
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

  for (const cmd of resolveCommands(ctx)) {
    files.set(
      `.agent/workflows/${cmd.name}.md`,
      resolvePlaceholders(cmd.content),
    );
  }

  return files;
}
