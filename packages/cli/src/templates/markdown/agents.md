<!-- TRELLIS:START -->
# Trellis Instructions

This project uses Trellis as a lightweight **task state container** and **project spec** so any new conversation restores context immediately:

- `.trellis/spec/spec.md` — short project-wide rules (**always read before editing code**; edit only when the user explicitly asks)
- `.trellis/tasks/{MM-DD-slug}/` — per-task directory:
  - `task.json` — state (`planning` → `in_progress` ⇄ `paused` → `completed`)
  - `prd.md` — confirmed requirements (`trellis-interview`)
  - `research/*.md` — external research (`trellis-research`, on demand)
  - `plan.md` — technical & execution plan (`trellis-plan`, on demand)
  - `progress.md` — handoff log (written **only** on `task.py pause` or when the user asks to sync progress)
  - `learnings/` — problem-solving notes for reviews & talks (`trellis-retro`; standalone notes go to `.trellis/learnings/`)
  - `refs/` — local reference docs linked from `## 引用` (cloud docs use URLs)

## Working With Trellis

- **No slash commands or hooks required**: on any non-trivial request, trigger `trellis-start` (or `trellis-continue` when resuming), run `python3 ./.trellis/scripts/get_context.py`, and read `.trellis/spec/spec.md`.
- **Human controls the flow**:
  - `planning`: `trellis-interview` converges `prd.md` only; run `task.py start <name>` only after user confirms `prd.md`.
  - `in_progress`: freely use `trellis-explore`, `trellis-research`, `trellis-plan`, `trellis-bug-fix`, `trellis-code-review`.
  - Capture / Summarize learnings: `trellis-retro` (records solved problems or collects all learnings across active & archived tasks).
  - Pause / Wrap-up: `trellis-finish-work` (`task.py pause` or `task.py finish` + `task.py archive`).
- Skip task creation for trivial one-off edits or quick questions.

Managed by Trellis. Edits outside this block are preserved; edits inside may be overwritten by a future `trellis update`.

<!-- TRELLIS:END -->
