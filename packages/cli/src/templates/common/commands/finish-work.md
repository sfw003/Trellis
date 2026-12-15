# Finish or Pause Work

Archive a completed task, or pause an in-progress task with a concise handoff.

## Step 1: Check State

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py list
git status --porcelain
```

## Option A: Complete & Archive

1. Review (optionally via `trellis-code-review`) and commit changes if appropriate.
2. Finish and archive:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py finish
{{PYTHON_CMD}} ./.trellis/scripts/task.py archive <task-name>
```

## Option B: Pause for Later

1. Write or update `.trellis/tasks/<task>/progress.md` using this compact format:

```markdown
# Progress

## 已完成
- ...

## 当前卡点 / 返工
- 无 / ...

## 下一步
- ...

## 引用
- [文档名](URL 或 ./refs/filename)
```

2. Run:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py pause
```
