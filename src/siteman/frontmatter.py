from __future__ import annotations

import tomllib
from dataclasses import dataclass


@dataclass(slots=True)
class ParsedDocument:
    frontmatter: dict
    body: str


class FrontMatterError(ValueError):
    pass


def parse_toml_frontmatter(raw_text: str, source_name: str) -> ParsedDocument:
    text = raw_text.replace("\r\n", "\n")
    if not text.startswith("+++\n"):
        raise FrontMatterError(f"{source_name}: missing TOML front matter (expected opening +++)")

    end = text.find("\n+++\n", 4)
    if end < 0:
        raise FrontMatterError(f"{source_name}: missing closing +++ for front matter")

    fm_text = text[4:end]
    body = text[end + 5 :]
    try:
        parsed = tomllib.loads(fm_text)
    except tomllib.TOMLDecodeError as exc:
        raise FrontMatterError(f"{source_name}: invalid TOML front matter: {exc}") from exc

    if not isinstance(parsed, dict):
        raise FrontMatterError(f"{source_name}: front matter must decode to a table")

    return ParsedDocument(frontmatter=parsed, body=body)
