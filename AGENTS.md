# AGENTS.md

This repository is **`@sfw003/trellis`**, a streamlined fork of Trellis focused on **task state tracking** (`.trellis/tasks/`), a **single project spec** (`.trellis/spec/spec.md`), and **universal `.agents/skills/`** for AI coding agents (Cursor, Codex, Antigravity, etc.).

## Design Principles (Do Not Re-Introduce Removed Bloat)

- **Universal `.agents/skills/` only**: Ship skills exclusively under `.agents/skills/` plus root `AGENTS.md`. Do not re-add `.cursor/`, `.codex/`, slash `commands/`, or platform-specific hook configurators unless explicitly requested.
- **No `workflow.md` or hooks**: Human controls the workflow; Trellis provides task state persistence, on-demand material summaries, and natural-language skills.
- **Single project spec**: `.trellis/spec/spec.md` is the only spec file. Never scaffold frontend/backend layer specs or auto-update spec after tasks.
- **No workspace / developer identity**: No `.trellis/workspace/`, no `init_developer.py`, no `add_session.py`. `task.py` must work out of the box without developer setup.
- **No built-in sub-agent JSONL machinery**: No `implement.jsonl` / `check.jsonl` and no platform `agents/` templates.
- **Local-only presets**: Personal/company presets live outside this repo (e.g., `~/.trellis/presets/<name>/` or any local path passed to `trellis init --preset`). Never commit private presets here.

## Repository Layout

- `packages/core/` (`@sfw003/trellis-core`) — Task domain primitives (`src/task/`).
- `packages/cli/` (`@sfw003/trellis`) — CLI (`src/cli/index.ts`), commands (`init`, `update`, `upgrade`, `uninstall`, `platforms`), universal configurator (`src/configurators/agents.ts`), and shipped templates (`src/templates/`).
  - `src/templates/trellis/` — `.trellis/` templates (`config.yaml`, `.gitignore`, `scripts/task.py`, `scripts/get_context.py`, `scripts/common/task_materials.py`).
  - `src/templates/common/` — Core task skills (`commands/`) and bundled skills (`bundled-skills/`).
  - `src/templates/markdown/agents.md` — `AGENTS.md` template written into target projects.
  - `src/utils/preset-overlay.ts` — Local `--preset` overlay logic for `spec/` and `skills/`.

## Development Commands

```bash
pnpm install              # Install dependencies
pnpm build                # Build @sfw003/trellis-core then @sfw003/trellis (copies templates to dist/)
pnpm typecheck            # TypeScript check
pnpm lint                 # ESLint (core + cli)
pnpm --filter @sfw003/trellis lint:py   # Python typecheck (basedpyright on templates/**/*.py)
pnpm test                 # Run Vitest suites (core + cli)
```

> **Note**: Always run `pnpm build` before `pnpm test` when changing templates or CLI code, because integration tests execute `packages/cli/bin/trellis.js` against `dist/`.
