# Continue Current Task

Resume work on the current Trellis task and pick up at the right phase in `.trellis/workflow.md`.

---

## Step 1: Load Current Context

```bash
{{PYTHON_CMD}} ./.trellis/scripts/get_context.py
```

Confirms the current task, git state, and recent commits.

## Step 2: Inspect Task Artifacts & Project Spec

Read the active task's files in `.trellis/tasks/<task>/`:
- `prd.md` — requirements and acceptance criteria
- `design.md` (if present) — technical design
- `implement.md` (if present) — execution checklist

Also read `.trellis/spec/spec.md` (if present) and `.trellis/workflow.md`.

## Step 3: Pick Up at the Right Phase

Route by the active task's `status` and existing artifacts:

- **`status=planning` + `prd.md` incomplete**:
  - Continue Phase 1 (Plan) using `trellis-brainstorm` to clarify open questions and finish `prd.md` (plus `design.md` / `implement.md` for complex work).
- **`status=planning` + artifacts ready**:
  - Present the planning summary and ask the user for approval before running `{{PYTHON_CMD}} ./.trellis/scripts/task.py start <name>`.
- **`status=in_progress` + implementation not finished**:
  - Continue Phase 2 (Implement & Verify): follow `trellis-before-dev` to align on scope, implement the remaining items, and run tests/lint/typecheck.
- **`status=in_progress` + implementation ready for review**:
  - Run `trellis-check` to verify quality, tests, and scope discipline.
- **`status=in_progress` + checks passed** (or **`status=completed`**):
  - Proceed to Phase 3 (Finish) using `trellis-finish-work` to commit (if requested), finish, and archive the task.
