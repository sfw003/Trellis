# @sfw003/trellis

A streamlined, personal fork of [Trellis](https://github.com/mindfold-ai/Trellis) focused on **task state containers** (`.trellis/tasks/`), a **single project spec** (`.trellis/spec/spec.md`), and **universal `.agents/skills/`** for AI coding agents (Cursor, Codex, Antigravity, and other `AGENTS.md`-compatible tools).

## Key Design Choices

- **Universal `.agents/skills/` + `AGENTS.md`**: No `.cursor/` commands, no `.codex/` configs, and no platform hooks—every compatible agent discovers `.agents/skills/trellis-*/SKILL.md` and `AGENTS.md` natively.
- **Human controls the flow**: 4 task states (`planning` → `in_progress` ⇄ `paused` → `completed`). `planning` converges `prd.md` only; `in_progress` lets you freely combine exploration, research, planning, bug fixes, review, and rework.
- **On-demand context loading**: `get_context.py` scans the active task's core docs (`prd.md`, `plan.md`, `progress.md`) and outputs compact `path — summary` listings for `research/`, `refs/`, and `learnings/` so new sessions restore context without loading bloated research files.
- **Built-in skills (`trellis-*`)**: `trellis-start`, `trellis-continue`, `trellis-finish-work`, `trellis-interview`, `trellis-explore`, `trellis-research`, `trellis-plan`, `trellis-bug-fix`, `trellis-code-review`, and `trellis-retro`.

## Installation

```bash
npm install -g @sfw003/trellis
```

## Quick Start

Initialize Trellis in any project (creates `.trellis/`, `.agents/skills/`, and `AGENTS.md`):

```bash
trellis init
# or non-interactive:
trellis init -y
```

### Other Commands

```bash
trellis update        # Update managed scripts/skills while respecting local edits
trellis platforms     # Show configured universal setup
trellis uninstall     # Remove Trellis-managed files from the current project
trellis upgrade       # Upgrade the global CLI package
```

## Local Presets (`--preset`)

Keep private or environment-specific overrides under `~/.trellis/presets/<name>/` (or any local folder):

```text
~/.trellis/presets/company/
├── spec/
│   └── spec.md          # Overrides/adds files under .trellis/spec/
└── skills/              # Adds/overrides skills under .agents/skills/
    └── my-skill/
        └── SKILL.md
```

Apply a preset during `init`:

```bash
trellis init --preset company -y
# or pass any local directory path:
trellis init --preset /path/to/my-preset -y
```

## Task Management

```bash
python3 ./.trellis/scripts/get_context.py [--json] [--all-materials]
python3 ./.trellis/scripts/task.py create "<title>" --description "<summary>"
python3 ./.trellis/scripts/task.py start <name>
python3 ./.trellis/scripts/task.py pause [name]
python3 ./.trellis/scripts/task.py list
python3 ./.trellis/scripts/task.py finish
python3 ./.trellis/scripts/task.py archive <name>
```

## Development

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm lint
pnpm --filter @sfw003/trellis lint:py
pnpm test
```

## License

AGPL-3.0-only (inherited from upstream Trellis). See [LICENSE](./LICENSE).
