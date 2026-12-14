# Start Session

Initialize a Trellis-managed development session and load compact project context.

---

## Step 1: Check Current State

Inspect git status, active task, and task list:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/get_context.py
```

If this output includes a line beginning `Trellis update available:`, copy the full line verbatim when summarizing session context.

## Step 2: Read Workflow & Project Spec

- Read `.trellis/workflow.md` for the project's development workflow phases.
- Read `.trellis/spec/spec.md` (if present) for short project-wide rules.

## Step 3: Decide Next Action

Check the active task status from Step 1:

- **No active task**:
  - For a trivial one-off edit or quick question, help directly without creating a task.
  - For a feature, refactor, bug investigation, or multi-step change, proactively ask the user whether to create a Trellis task (`{{PYTHON_CMD}} ./.trellis/scripts/task.py create "<title>" --description "<summary>"`) and enter planning.
- **Active task status `planning`**:
  - Load `trellis-brainstorm` to clarify requirements and update `prd.md` (plus `design.md` / `implement.md` for complex tasks).
  - Run `{{PYTHON_CMD}} ./.trellis/scripts/task.py start <name>` only after the user approves the plan.
- **Active task status `in_progress`**:
  - Read the task's `prd.md` (and `design.md` / `implement.md` if present).
  - Follow `trellis-before-dev` before editing code, and `trellis-check` once implementation is ready.

---

## Skill Routing

| User intent | Skill |
|---|---|
| New feature / unclear requirements | `trellis-brainstorm` |
| About to write code | `trellis-before-dev` |
| Done coding / quality check | `trellis-check` |
| Wrapping up / archiving a task | `trellis-finish-work` |
