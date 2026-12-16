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
  - Matches a `paused` task → offer to resume via `{{PYTHON_CMD}} ./.trellis/scripts/task.py start <name>`, then hand off to `trellis-continue`.
  - Non-trivial feature / refactor / investigation → suggest creating a Trellis task; once agreed, use `trellis-interview` to converge `prd.md`.
- **Active task already bound (`planning` or `in_progress`)**:
  - Hand off task restoration to `trellis-continue` and **reuse the `get_context.py` output from this turn** (do not re-run `get_context.py` unless the active task binding changes, and do not read all `research/`, `refs/`, or `learnings/` files by default).
