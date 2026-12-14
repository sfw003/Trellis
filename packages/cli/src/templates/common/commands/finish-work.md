# Finish Work

Wrap up the current task: verify the working tree is clean, finish the active task, and archive completed tasks.

## Step 1: Survey current state

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py list
git status --porcelain
```

Check whether any uncommitted changes belong to the current task. If so, review and commit them first before archiving.

## Step 2: Finish and archive task(s)

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py finish
{{PYTHON_CMD}} ./.trellis/scripts/task.py archive <task-name>
```

If there are other completed tasks in `.trellis/tasks/`, ask the user whether to archive them too.
