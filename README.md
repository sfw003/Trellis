# @sfw003/trellis

A streamlined, personal fork of [Trellis](https://github.com/mindfold-ai/Trellis) focused on two core capabilities:

1. **Task Tracking** (`.trellis/tasks/` + `task.py`) — Create, track, and archive tasks (`prd.md`, optional `design.md` / `implement.md`) without mandatory developer setup or journal boilerplate.
2. **Custom Workflow** (`.trellis/workflow.md`) — Define your own development workflow and apply local presets per environment (e.g. work vs. personal).

## Key Differences From Upstream Trellis

- **Focused platform support**: **Cursor**, **Codex**, and **Antigravity** only.
- **Natural-language & hookless friendly**: Generates `AGENTS.md` and standard `.agents/skills/` so agents (including hookless platforms like Antigravity) proactively suggest creating tasks in normal conversation—no `/start` slash command required.
- **Single project spec**: `.trellis/spec/spec.md` only; no layered frontend/backend spec scaffolding and no automatic spec generation.
- **Minimal footprint**: Removed `channel`, `mem`, `ablate`, `workspace/` journals, sub-agent JSONL manifests, remote marketplace fetching, and legacy version migrations.

## Installation

```bash
npm install -g @sfw003/trellis
```

## Quick Start

Initialize Trellis in any project:

```bash
# Interactive (pick platforms & local preset if available)
trellis init

# Non-interactive examples
trellis init --antigravity -y
trellis init --cursor -y
trellis init --codex -y
```

### Other Commands

```bash
trellis update        # Update managed scripts/templates while respecting local edits
trellis platforms     # Show configured platforms in the current project
trellis uninstall     # Remove Trellis-managed files from the current project
trellis upgrade       # Upgrade the global CLI package
```

## Local Presets (`--preset`)

Keep private or environment-specific templates (e.g. company vs. personal) on your own machine under `~/.trellis/presets/<name>/` (or any local folder):

```text
~/.trellis/presets/company/
├── spec/
│   └── spec.md          # Overrides/adds files under .trellis/spec/
├── workflow.md          # Overrides .trellis/workflow.md
├── workflow/            # Adds files under .trellis/workflow/
│   └── release.md
└── skills/              # Adds/overrides skills in .agents/skills/ or .cursor/skills/
    └── my-skill/
        └── SKILL.md
```

Apply a preset during `init`:

```bash
trellis init --antigravity --preset company -y
# or pass any local directory path:
trellis init --cursor --preset /path/to/my-preset -y
```

## Task Management

```bash
python3 ./.trellis/scripts/task.py create "<title>" --description "<summary>"
python3 ./.trellis/scripts/task.py start <name>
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
