# Start Session

Load project context and force-read `.trellis/spec/spec.md`.

## Step 1: Check State & Read Spec

```bash
{{PYTHON_CMD}} ./.trellis/scripts/get_context.py
```

- If output includes `Trellis update available:`, relay that line verbatim.
- **Always read `.trellis/spec/spec.md`** (if present) before proposing or making code changes.

## Step 2: Route by Task State

- **No active task**:
  - Trivial edit or quick question → help directly.
  - Matches a `paused` task → offer to resume via `{{PYTHON_CMD}} ./.trellis/scripts/task.py start <name>`.
  - Non-trivial feature / refactor / investigation → suggest creating a Trellis task; once agreed, use `trellis-interview` to converge `prd.md`.
- **`planning`**:
  - Use `trellis-interview` to converge `prd.md` only (no technical design or code).
  - Run `{{PYTHON_CMD}} ./.trellis/scripts/task.py start <name>` only after the user confirms `prd.md`.
- **`in_progress`**:
  - Read existing files in `.trellis/tasks/<task>/` (`prd.md`, `research/*.md`, `plan.md`, `progress.md`).
  - Follow the user's lead with `trellis-explore`, `trellis-research`, `trellis-plan`, `trellis-bug-fix`, `trellis-code-review`, or `trellis-finish-work`.
