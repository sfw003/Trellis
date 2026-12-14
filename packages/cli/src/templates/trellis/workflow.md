# Development Workflow

---

## Core Principles

1. **Plan before code** — clarify requirements and approach before editing files
2. **Track work in tasks** — persist requirements, design notes, and progress in `.trellis/tasks/`
3. **Single project spec** — `.trellis/spec/spec.md` holds short, project-wide rules; edit it only when the user explicitly asks
4. **Custom workflow** — customize this file (`.trellis/workflow.md`) to match your own development process

---

## Natural-Language Task Discovery

You do **not** need the user to invoke `/start` or any slash command to use Trellis.

- When the user describes a new feature, refactor, bug investigation, or multi-step change in normal conversation, **proactively suggest creating a Trellis task** to track it (e.g., *"Want me to create a Trellis task to track this?"*).
- For trivial one-off edits or quick questions, skip task creation and just help directly.
- Always read `.trellis/spec/spec.md` (if present) before making code changes.

---

## Spec & Skills

- **`.trellis/spec/spec.md`**: the only spec file. Keep it short and limited to project-wide rules that apply across all tasks. Only add or edit rules when the user explicitly asks. Never auto-update it after finishing a task.
- **Project skills**: repeatable procedures for specific situations belong in a project skill (`.agents/skills/<name>/SKILL.md` or `.cursor/skills/<name>/SKILL.md`), not in `spec.md`.

---

## Task System

Every task lives in `.trellis/tasks/{MM-DD-slug}/` with:
- `task.json` — metadata (`title`, `status`, `priority`, `branch`, `base_branch`, `children`, etc.)
- `prd.md` — requirements and acceptance criteria
- Optional `design.md`, `implement.md`, `research/` — added for complex tasks as needed

```bash
# Task lifecycle
python3 ./.trellis/scripts/task.py create "<title>" [--slug <name>] [--parent <dir>]
python3 ./.trellis/scripts/task.py start <name>
python3 ./.trellis/scripts/task.py current --source
python3 ./.trellis/scripts/task.py finish
python3 ./.trellis/scripts/task.py archive <name>
python3 ./.trellis/scripts/task.py list [--status <s>]
python3 ./.trellis/scripts/task.py list-archive
python3 ./.trellis/scripts/task.py rename <name> <new-slug>
```

---

## Phases

### Phase 1: Plan
1. Clarify scope, acceptance criteria, and edge cases with the user.
2. Create a task directory (`task.py create`) and write `prd.md`.
3. For complex work, also write `design.md` (and `implement.md` if helpful) before coding.

### Phase 2: Implement & Verify
1. Start the task (`task.py start <name>`) to mark it `in_progress` and record the git branch.
2. Follow `.trellis/spec/spec.md` and implement the planned changes.
3. Run the project's build, lint, typecheck, and tests; fix all failures.

### Phase 3: Finish
1. Review the diff against `prd.md` and `.trellis/spec/spec.md`.
2. Commit your changes cleanly (if requested / appropriate).
3. Run `task.py finish` (and `task.py archive <name>` once merged or complete).

---

## Workflow State Breadcrumbs

[workflow-state:no_task]
No active Trellis task. Read `.trellis/spec/spec.md` before coding. If the user is asking for a feature, refactor, or multi-step change, suggest creating a task with `python3 ./.trellis/scripts/task.py create "<title>"`.
[/workflow-state:no_task]

[workflow-state:planning]
Active task is in `planning`. Finalize `prd.md` (and `design.md` for complex work), then run `python3 ./.trellis/scripts/task.py start <name>` to begin implementation.
[/workflow-state:planning]

[workflow-state:in_progress]
Active task is `in_progress`. Follow `.trellis/spec/spec.md`, implement and verify changes with tests/lint/typecheck, and run `python3 ./.trellis/scripts/task.py finish` when done.
[/workflow-state:in_progress]

[workflow-state:task_error]
Active task metadata is missing or unreadable. Inspect `.trellis/tasks/` and repair `task.json` or run `python3 ./.trellis/scripts/task.py finish` to clear the stale pointer.
[/workflow-state:task_error]
