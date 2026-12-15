# Continue Task

Resume work on the current or a paused Trellis task and restore context quickly.

---

## Step 1: Load Current Context & Project Spec

```bash
{{PYTHON_CMD}} ./.trellis/scripts/get_context.py
```

- **Always read `.trellis/spec/spec.md`** (if present).
- If there is no active task but the user wants to resume a `paused` task from `task.py list`, activate it first:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py start <task-name>
```

## Step 2: Restore Task Artifacts

Inspect the task directory `.trellis/tasks/<task>/` and read whichever files exist:
- `prd.md` — confirmed requirements and acceptance criteria
- `research/*.md` — external research reports
- `plan.md` — technical & execution plan
- `progress.md` — latest handoff notes (completed work, blockers, next step)

## Step 3: Resume

Briefly summarize where the task left off and continue based on its `status`:

- **`status=planning`**: Continue converging `prd.md` with `trellis-interview`; do not start development until the user confirms `prd.md`.
- **`status=in_progress`**: Pick up from `progress.md` / `plan.md` / `prd.md` and follow the user's lead (`trellis-explore`, `trellis-research`, `trellis-plan`, `trellis-bug-fix`, `trellis-code-review`, or `trellis-finish-work`).
