<!-- TRELLIS:START -->
# Trellis Instructions

This project uses Trellis for task tracking and custom development workflow:

- `.trellis/workflow.md` — development workflow phases and conventions
- `.trellis/spec/spec.md` — short project-wide rules (read before editing code; edit only when the user explicitly asks)
- `.trellis/tasks/` — active and archived task directories (`task.json`, `prd.md`, optional `design.md` / `implement.md`)

## Working With Trellis

- **No slash commands or hooks required**: in normal natural-language conversation, when the user describes a feature, refactor, or multi-step change, proactively suggest creating a Trellis task to track it (`python3 ./.trellis/scripts/task.py create "<title>"`) and follow `.trellis/workflow.md`.
- For trivial one-off edits or quick questions, help directly without creating a task.
- Reusable project skills live in `.agents/skills/` (Codex / Antigravity) or `.cursor/skills/` (Cursor).

Managed by Trellis. Edits outside this block are preserved; edits inside may be overwritten by a future `trellis update`.

<!-- TRELLIS:END -->
