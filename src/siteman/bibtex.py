from __future__ import annotations

import html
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

    author_html = html.escape(author)
    year_html = html.escape(year)
    title_html = html.escape(title)
    venue_html = html.escape(venue)
    url_html = html.escape(url)

    parts = [f"{author_html} ({year_html}). <em>{title_html}</em>."]
    if venue:
        parts.append(f" {venue_html}.")
    if url:
        parts.append(f' <a href="{url_html}" target="_blank" rel="noopener">{url_html}</a>')
    return "".join(parts)


def format_entry_text(entry: BibEntry) -> str:
    author = entry.fields.get("author", "Unknown")
    year = entry.fields.get("year", "n.d.")
    title = entry.fields.get("title", entry.key)
    venue = entry.fields.get("journal") or entry.fields.get("booktitle") or entry.fields.get("howpublished") or ""
    url = entry.fields.get("url", "")

    parts = [f"{author} ({year}). {title}."]
    if venue:
        parts.append(f" {venue}.")
    if url:
        parts.append(f" {url}")
    return "".join(parts)
