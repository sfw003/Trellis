#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""On-demand task material scanning and summary extraction.

Scans a bound Trellis task directory for:
  - coreDocs: existing files among prd.md, plan.md, progress.md (in that order)
  - materials: non-empty groups among research/, refs/, learnings/

Only direct child regular files are included (hidden entries and symlinks are
skipped). Markdown summaries are extracted from the first 4096 bytes with zero
third-party dependencies.
"""

from __future__ import annotations

import re
from pathlib import Path

CORE_DOCS: tuple[str, ...] = ("prd.md", "plan.md", "progress.md")
MATERIAL_GROUPS: tuple[str, ...] = ("research", "refs", "learnings")
MARKDOWN_EXTENSIONS: tuple[str, ...] = (".md", ".markdown")

HEAD_BYTES_LIMIT = 4096
SUMMARY_MAX_CHARS = 120
DEFAULT_MATERIALS_LIMIT = 30

_SUMMARY_KEY_RE = re.compile(r"^summary\s*:\s*(.*)$")
_FENCE_OPEN_RE = re.compile(r"^\s{0,3}(`{3,}|~{3,})")
_FENCE_CLOSE_RE = re.compile(r"^\s{0,3}(`{3,}|~{3,})\s*$")
_ATX_HEADING_RE = re.compile(r"^\s{0,3}(#{1,6})\s+(.+?)\s*$")
_TRAILING_HASHES_RE = re.compile(r"\s+#+\s*$")
_WHITESPACE_RE = re.compile(r"\s+")
_YAML_BLOCK_SCALAR_RE = re.compile(r"^[|>][+-]?\d*$")


def _truncate_summary(text: str, max_chars: int = SUMMARY_MAX_CHARS) -> str:
    """Normalize whitespace and clamp summary length to max_chars."""
    cleaned = _WHITESPACE_RE.sub(" ", text).strip()
    if len(cleaned) <= max_chars:
        return cleaned
    return cleaned[: max_chars - 1].rstrip() + "…"


def _parse_single_line_scalar(raw: str) -> str | None:
    """Parse a single-line YAML scalar value for `summary:`."""
    val = raw.strip()
    if not val or _YAML_BLOCK_SCALAR_RE.match(val):
        return None
    if val[0] in ("[", "{"):
        return None

    if len(val) >= 2 and val[0] == '"' and val[-1] == '"':
        inner = val[1:-1]
        inner = inner.replace('\\"', '"').replace("\\\\", "\\")
        cleaned = _WHITESPACE_RE.sub(" ", inner).strip()
        return cleaned or None

    if len(val) >= 2 and val[0] == "'" and val[-1] == "'":
        inner = val[1:-1].replace("''", "'")
        cleaned = _WHITESPACE_RE.sub(" ", inner).strip()
        return cleaned or None

    cleaned = _WHITESPACE_RE.sub(" ", val).strip()
    return cleaned or None


def extract_markdown_summary(file_path: Path) -> str | None:
    """Extract a concise single-line summary from the first 4096 bytes of a Markdown file.

    Priority:
      1. Top YAML frontmatter single-line `summary:`
      2. First level-1 ATX heading (`# ...`), skipping fenced code blocks
      3. First other ATX heading (`##`..`###### ...`), skipping fenced code blocks

    Returns None for non-Markdown files, unreadable files, or files with no
    summary/heading.
    """
    if file_path.suffix.lower() not in MARKDOWN_EXTENSIONS:
        return None

    try:
        with file_path.open("rb") as fh:
            raw_bytes = fh.read(HEAD_BYTES_LIMIT)
    except OSError:
        return None

    text = raw_bytes.decode("utf-8-sig", errors="replace")
    lines = text.splitlines()
    if not lines:
        return None

    body_lines = lines

    # 1. Check top YAML frontmatter
    if lines[0].strip() == "---":
        end_idx = -1
        for i in range(1, len(lines)):
            stripped = lines[i].strip()
            if stripped in ("---", "..."):
                end_idx = i
                break
        if end_idx != -1:
            for fm_line in lines[1:end_idx]:
                if fm_line and fm_line[0] in (" ", "\t"):
                    continue
                m = _SUMMARY_KEY_RE.match(fm_line)
                if m:
                    parsed = _parse_single_line_scalar(m.group(1))
                    if parsed:
                        return _truncate_summary(parsed)
                    break
            body_lines = lines[end_idx + 1 :]

    # 2 & 3. Scan headings while skipping fenced code blocks
    in_fence = False
    fence_char = ""
    fence_len = 0
    first_h1: str | None = None
    first_other: str | None = None

    for line in body_lines:
        if not in_fence:
            open_match = _FENCE_OPEN_RE.match(line)
            if open_match:
                marker = open_match.group(1)
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
                continue
        else:
            close_match = _FENCE_CLOSE_RE.match(line)
            if close_match:
                marker = close_match.group(1)
                if marker[0] == fence_char and len(marker) >= fence_len:
                    in_fence = False
            continue

        heading_match = _ATX_HEADING_RE.match(line)
        if not heading_match:
            continue

        level = len(heading_match.group(1))
        heading_text = _TRAILING_HASHES_RE.sub("", heading_match.group(2)).strip()
        heading_text = _WHITESPACE_RE.sub(" ", heading_text)
        if not heading_text:
            continue

        if level == 1 and first_h1 is None:
            first_h1 = heading_text
            break
        if level > 1 and first_other is None:
            first_other = heading_text

    if first_h1:
        return _truncate_summary(first_h1)
    if first_other:
        return _truncate_summary(first_other)
    return None


def scan_task_materials(
    task_dir: Path,
    limit: int | None = DEFAULT_MATERIALS_LIMIT,
) -> dict:
    """Scan a task directory for coreDocs and on-demand materials."""
    core_docs: list[str] = []
    for name in CORE_DOCS:
        candidate = task_dir / name
        if not candidate.is_symlink() and candidate.is_file():
            core_docs.append(name)

    materials: dict[str, dict] = {}
    for group in MATERIAL_GROUPS:
        group_dir = task_dir / group
        if group_dir.is_symlink() or not group_dir.is_dir():
            continue

        try:
            raw_entries = sorted(group_dir.iterdir(), key=lambda p: p.name)
        except OSError:
            continue

        files: list[Path] = []
        for entry in raw_entries:
            if entry.name.startswith("."):
                continue
            if entry.is_symlink():
                continue
            try:
                if not entry.is_file():
                    continue
            except OSError:
                continue
            files.append(entry)

        if not files:
            continue

        if limit is not None and len(files) > limit:
            shown = files[:limit]
            omitted = len(files) - limit
        else:
            shown = files
            omitted = 0

        items: list[dict[str, str]] = []
        for file_path in shown:
            item: dict[str, str] = {"path": f"{group}/{file_path.name}"}
            summary = extract_markdown_summary(file_path)
            if summary:
                item["summary"] = summary
            items.append(item)

        materials[group] = {
            "items": items,
            "omitted": omitted,
        }

    return {
        "coreDocs": core_docs,
        "materials": materials,
    }


def format_task_materials_lines(core_docs: list[str], materials: dict[str, dict]) -> list[str]:
    """Format coreDocs and materials groups for get_context.py text output."""
    lines: list[str] = []
    if core_docs:
        lines.append(f"Core docs: {', '.join(core_docs)}")
    for group in MATERIAL_GROUPS:
        group_data = materials.get(group)
        if not group_data:
            continue
        label = group.capitalize()
        lines.append(f"{label} (on demand):")
        for item in group_data.get("items", []):
            path_str = item["path"]
            summary = item.get("summary")
            if summary:
                lines.append(f"  - {path_str} — {summary}")
            else:
                lines.append(f"  - {path_str}")
        omitted = int(group_data.get("omitted", 0))
        if omitted > 0:
            lines.append(
                f"  ... ({omitted} more omitted; pass --all-materials to list all)"
            )
    return lines
