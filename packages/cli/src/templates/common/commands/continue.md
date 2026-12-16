# Continue Task

Resume work on the current or a paused Trellis task and restore context on demand.

---

## Step 1: Verify Current Task & Read Spec

- If `get_context.py` was not already run in this turn, run:
  ```bash
  {{PYTHON_CMD}} ./.trellis/scripts/get_context.py
  ```
- **Always read `.trellis/spec/spec.md`** (if present).
- If there is no active task (or you need to switch to a `paused` / different task), bind it first and **re-run `get_context.py`** to confirm the active task path and refresh its material summaries:
  ```bash
  {{PYTHON_CMD}} ./.trellis/scripts/task.py start <task-name>
  {{PYTHON_CMD}} ./.trellis/scripts/get_context.py
  ```

## Step 2: Load Core Docs & Select Materials On Demand

- **Read by default** (whichever exist in `coreDocs` under the bound task path):
  - `prd.md` — confirmed requirements and acceptance criteria
  - `plan.md` — technical & execution plan
  - `progress.md` — latest handoff notes (completed work, blockers, next step)
- **Load on demand** (`research/`, `refs/`, `learnings/`):
  - Do **not** read all files in `research/`, `refs/`, or `learnings/` by default.
  - Use the path + summary entries from `get_context.py` (run with `--all-materials` only if omitted entries are needed), plus references in `plan.md` / `progress.md` and the user's current question, to open only the specific files whose full text is needed.
  - Treat summaries as retrieval clues only, never as a substitute for full evidence when details matter.

## Step 3: Resume

Briefly summarize where the task left off and continue based on its `status`:

- **`status=planning`**: Continue converging `prd.md` with `trellis-interview`; do not start development until the user confirms `prd.md`.
- **`status=in_progress`**: Pick up from the loaded core docs and follow the user's lead (`trellis-explore`, `trellis-research`, `trellis-plan`, `trellis-bug-fix`, `trellis-code-review`, `trellis-retro`, or `trellis-finish-work`).
