# AGENTS.md

This repository is **`@sfw003/trellis`**, a streamlined fork of Trellis focused on **task tracking** (`.trellis/tasks/`) and **customizable development workflows** (`.trellis/workflow.md`) for **Cursor**, **Codex**, and **Antigravity**.

## Design Principles (Do Not Re-Introduce Removed Bloat)

- **3 platforms only**: `cursor`, `codex`, `antigravity`. Do not add other platform configurators unless explicitly requested.
- **Single project spec**: `.trellis/spec/spec.md` is the only spec file. Never scaffold frontend/backend layer specs or auto-update spec after tasks.
- **No workspace / developer identity**: No `.trellis/workspace/`, no `init_developer.py`, no `add_session.py`. `task.py` must work out of the box without developer setup.
- **No built-in sub-agent JSONL machinery**: No `implement.jsonl` / `check.jsonl` and no platform `agents/` templates.
- **Hookless-first UX**: Workflows must work via natural-language conversation and `AGENTS.md` / `.agents/skills/` without requiring hooks or `/start` (especially for Antigravity).
- **Local-only presets**: Personal/company presets live outside this repo (e.g., `~/.trellis/presets/<name>/` or any local path passed to `trellis init --preset`). Never commit private presets here.

## Repository Layout

- `packages/core/` (`@sfw003/trellis-core`) — Task domain primitives (`src/task/`).
- `packages/cli/` (`@sfw003/trellis`) — CLI (`src/cli/index.ts`), commands (`init`, `update`, `upgrade`, `uninstall`, `platforms`), platform configurators (`src/configurators/`), and shipped templates (`src/templates/`).
  - `src/templates/trellis/` — `.trellis/` templates (`workflow.md`, `config.yaml`, `scripts/task.py`, `scripts/get_context.py`).
  - `src/templates/common/` — Shared commands and skills.
  - `src/templates/markdown/agents.md` — `AGENTS.md` template written into target projects.
  - `src/templates/cursor/`, `codex/`, `shared-hooks/` — Lightweight platform hooks and configs.
  - `src/utils/preset-overlay.ts` — Local `--preset` overlay logic for `spec/`, `workflow.md`, `workflow/`, and `skills/`.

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
