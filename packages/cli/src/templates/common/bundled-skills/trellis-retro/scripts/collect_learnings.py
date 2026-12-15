#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Collect Trellis learning notes across active tasks, archived tasks, and standalone notes.

Scans:
  1. .trellis/tasks/*/learnings/*.md
  2. .trellis/tasks/archive/*/*/learnings/*.md
  3. .trellis/learnings/*.md

Copies matched files into an export directory (default:
.trellis/exports/learnings-YYYY-MM-DD/) and generates INDEX.md so an agent can
read all accumulated learnings from one place.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import shutil
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Optional


DATE_PREFIX_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})\b")


@dataclass
class LearningEntry:
    source_path: str
    export_rel_path: str
    scope: str  # "active_task" | "archived_task" | "standalone"
    task: str
    date: str
    title: str
    tags: list[str]
    ref: str


def find_repo_root(start: Path) -> Optional[Path]:
    """Walk upward from start to find directory containing .trellis/."""
    cur = start.resolve()
    while True:
        if (cur / ".trellis").is_dir():
            return cur
        if cur == cur.parent:
            return None
        cur = cur.parent


def parse_frontmatter_and_title(text: str, fallback_name: str) -> tuple[dict[str, str], list[str], str]:
    """Extract simple YAML frontmatter scalars, tags list, and first H1 title."""
    meta: dict[str, str] = {}
    tags: list[str] = []
    body = text

    lines = text.splitlines()
    if lines and lines[0].strip() == "---":
        end_idx = -1
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                end_idx = i
                break
        if end_idx != -1:
            fm_lines = lines[1:end_idx]
            body = "\n".join(lines[end_idx + 1 :])
            for raw in fm_lines:
                line = raw.strip()
                if not line or line.startswith("#") or ":" not in line:
                    continue
                key, val = line.split(":", 1)
                key = key.strip().lower()
                val = val.strip()
                if key == "tags":
                    cleaned = val.strip("[]")
                    if cleaned:
                        tags = [
                            t.strip().strip("\"'")
                            for t in cleaned.split(",")
                            if t.strip().strip("\"'")
                        ]
                else:
                    meta[key] = val.strip("\"'")

    title = fallback_name
    for line in body.splitlines():
        stripped = line.strip()
        if stripped.startswith("# "):
            title = stripped[2:].strip()
            break

    return meta, tags, title


def infer_date(meta: dict[str, str], filename: str) -> str:
    """Resolve YYYY-MM-DD date from frontmatter or filename prefix."""
    fm_date = meta.get("date", "").strip()
    if DATE_PREFIX_RE.match(fm_date):
        return fm_date[:10]
    m = DATE_PREFIX_RE.match(filename)
    if m:
        return m.group(1)
    return ""


def discover_learning_files(repo_root: Path) -> list[tuple[Path, str, str]]:
    """Return list of (abs_path, scope, task_name) across the repository."""
    trellis_dir = repo_root / ".trellis"
    found: list[tuple[Path, str, str]] = []

    # 1. Active / paused / planning tasks
    tasks_dir = trellis_dir / "tasks"
    if tasks_dir.is_dir():
        for task_dir in sorted(tasks_dir.iterdir()):
            if not task_dir.is_dir() or task_dir.name == "archive":
                continue
            learnings_dir = task_dir / "learnings"
            if learnings_dir.is_dir():
                for md in sorted(learnings_dir.glob("*.md")):
                    if md.is_file():
                        found.append((md, "active_task", task_dir.name))

        # 2. Archived tasks: .trellis/tasks/archive/<YYYY-MM>/<task>/learnings/*.md
        archive_dir = tasks_dir / "archive"
        if archive_dir.is_dir():
            for month_dir in sorted(archive_dir.iterdir()):
                if not month_dir.is_dir():
                    continue
                for task_dir in sorted(month_dir.iterdir()):
                    if not task_dir.is_dir():
                        continue
                    learnings_dir = task_dir / "learnings"
                    if learnings_dir.is_dir():
                        for md in sorted(learnings_dir.glob("*.md")):
                            if md.is_file():
                                found.append((md, "archived_task", task_dir.name))

    # 3. Standalone learnings: .trellis/learnings/*.md
    standalone_dir = trellis_dir / "learnings"
    if standalone_dir.is_dir():
        for md in sorted(standalone_dir.glob("*.md")):
            if md.is_file():
                found.append((md, "standalone", "standalone"))

    return found


def matches_filters(
    date_str: str,
    tags: list[str],
    since: Optional[str],
    until: Optional[str],
    required_tags: list[str],
) -> bool:
    if since and (not date_str or date_str < since):
        return False
    if until and (not date_str or date_str > until):
        return False
    if required_tags:
        lower_tags = {t.lower() for t in tags}
        if not any(rt.lower() in lower_tags for rt in required_tags):
            return False
    return True


def build_index_markdown(entries: list[LearningEntry], generated_at: str) -> str:
    lines = [
        "# Learnings Export Index",
        "",
        f"- Generated: `{generated_at}`",
        f"- Total items: **{len(entries)}**",
        "",
    ]
    if not entries:
        lines.append("No matching learning notes found.")
        return "\n".join(lines) + "\n"

    lines.extend(
        [
            "| # | Date | Scope | Task | Tags | Title | File |",
            "|---|---|---|---|---|---|---|",
        ]
    )
    for idx, item in enumerate(entries, start=1):
        tags_str = ", ".join(item.tags) if item.tags else "-"
        date_str = item.date or "-"
        safe_title = item.title.replace("|", "\\|")
        lines.append(
            f"| {idx} | {date_str} | `{item.scope}` | `{item.task}` | {tags_str} | {safe_title} | [{item.export_rel_path}](./{item.export_rel_path}) |"
        )
    return "\n".join(lines) + "\n"


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Collect Trellis learning notes into a single export directory."
    )
    parser.add_argument(
        "--workspace",
        default=".",
        help="Workspace path inside a Trellis project (default: current directory)",
    )
    parser.add_argument("--since", help="Filter learnings on or after YYYY-MM-DD")
    parser.add_argument("--until", help="Filter learnings on or before YYYY-MM-DD")
    parser.add_argument(
        "--tag",
        action="append",
        default=[],
        help="Filter by tag (repeatable, matches if any tag matches)",
    )
    parser.add_argument(
        "--out",
        help="Output directory (default: .trellis/exports/learnings-YYYY-MM-DD)",
    )
    parser.add_argument("--json", action="store_true", help="Output JSON summary")
    args = parser.parse_args(argv)

    repo_root = find_repo_root(Path(args.workspace))
    if repo_root is None:
        print("Error: .trellis directory not found from workspace.", file=sys.stderr)
        return 1

    today = dt.date.today().isoformat()
    if args.out:
        out_dir = Path(args.out)
        if not out_dir.is_absolute():
            out_dir = repo_root / out_dir
    else:
        out_dir = repo_root / ".trellis" / "exports" / f"learnings-{today}"

    items_dir = out_dir / "items"
    if items_dir.exists():
        shutil.rmtree(items_dir)
    items_dir.mkdir(parents=True, exist_ok=True)

    discovered = discover_learning_files(repo_root)
    collected_raw: list[tuple[Path, str, str, str, str, list[str], str]] = []

    for abs_path, scope, task_name in discovered:
        text = abs_path.read_text(encoding="utf-8", errors="replace")
        meta, tags, title = parse_frontmatter_and_title(text, abs_path.stem)
        date_str = infer_date(meta, abs_path.name)
        if not matches_filters(date_str, tags, args.since, args.until, args.tag):
            continue
        effective_task = meta.get("task") or task_name
        ref = meta.get("ref", "")
        collected_raw.append(
            (abs_path, scope, effective_task, date_str, title, tags, ref)
        )

    # Sort newest first, then by source path for determinism
    collected_raw.sort(key=lambda r: (r[3] or "0000-00-00", str(r[0])), reverse=True)

    entries: list[LearningEntry] = []
    for idx, (abs_path, scope, task_name, date_str, title, tags, ref) in enumerate(
        collected_raw, start=1
    ):
        export_filename = f"{idx:02d}-{abs_path.name}"
        dest = items_dir / export_filename
        shutil.copy2(abs_path, dest)
        entries.append(
            LearningEntry(
                source_path=abs_path.relative_to(repo_root).as_posix(),
                export_rel_path=f"items/{export_filename}",
                scope=scope,
                task=task_name,
                date=date_str,
                title=title,
                tags=tags,
                ref=ref,
            )
        )

    index_path = out_dir / "INDEX.md"
    index_path.write_text(build_index_markdown(entries, today), encoding="utf-8")

    try:
        out_rel = out_dir.relative_to(repo_root).as_posix()
    except ValueError:
        out_rel = str(out_dir)

    if args.json:
        print(
            json.dumps(
                {
                    "export_dir": out_rel,
                    "index": f"{out_rel}/INDEX.md",
                    "count": len(entries),
                    "items": [asdict(e) for e in entries],
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        print(f"Collected {len(entries)} learning(s) -> {out_rel}/")
        print(f"Index: {out_rel}/INDEX.md")

    return 0


if __name__ == "__main__":
    sys.exit(main())
