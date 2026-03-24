from __future__ import annotations

from markdown_it import MarkdownIt


_MD = MarkdownIt("commonmark", {"html": False, "linkify": True})


def render_markdown(markdown_text: str) -> str:
    return _MD.render(markdown_text)
