import { AI_TOOLS } from "../types/ai-tools.js";
import { collectBothTemplates } from "./shared.js";

/**
 * The Cursor file set — written at init and diffed by `trellis update`.
 * - commands/ — slash commands (trellis- prefix)
 * - skills/trellis-{name}/SKILL.md — auto-triggered & bundled skills
 */
export function collectCursorTemplates(): Map<string, string> {
  return collectBothTemplates(
    AI_TOOLS.cursor.templateContext,
    (n) => `.cursor/commands/trellis-${n}.md`,
    ".cursor/skills",
  );
}
