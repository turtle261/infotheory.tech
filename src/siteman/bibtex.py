from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(slots=True)
class BibEntry:
    key: str
    entry_type: str
    fields: dict[str, str]


def parse_bibtex(raw_text: str) -> dict[str, BibEntry]:
    entries: dict[str, BibEntry] = {}
    pattern = re.compile(r"@(\w+)\s*\{\s*([^,]+),", re.IGNORECASE)
    pos = 0
    while True:
        match = pattern.search(raw_text, pos)
        if not match:
            break
        entry_type = match.group(1).strip()
        key = match.group(2).strip()
        start = match.end()

        depth = 1
        i = start
        while i < len(raw_text) and depth > 0:
            ch = raw_text[i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
            i += 1

        body = raw_text[start : i - 1]
        fields: dict[str, str] = {}
        for line in body.splitlines():
            if "=" not in line:
                continue
            left, right = line.split("=", 1)
            field = left.strip().lower()
            value = right.strip().rstrip(",").strip()
            if value.startswith("{") and value.endswith("}"):
                value = value[1:-1]
            if value.startswith('"') and value.endswith('"'):
                value = value[1:-1]
            fields[field] = value.strip()

        entries[key] = BibEntry(key=key, entry_type=entry_type, fields=fields)
        pos = i

    return entries


def format_entry_html(entry: BibEntry) -> str:
    author = entry.fields.get("author", "Unknown")
    year = entry.fields.get("year", "n.d.")
    title = entry.fields.get("title", entry.key)
    venue = entry.fields.get("journal") or entry.fields.get("booktitle") or entry.fields.get("howpublished") or ""
    url = entry.fields.get("url", "")

    parts = [f"{author} ({year}). <em>{title}</em>."]
    if venue:
        parts.append(f" {venue}.")
    if url:
        parts.append(f' <a href="{url}" target="_blank" rel="noopener">{url}</a>')
    return "".join(parts)
