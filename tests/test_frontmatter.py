from __future__ import annotations

import pytest

from siteman.frontmatter import FrontMatterError, parse_toml_frontmatter


def test_parse_toml_frontmatter_success() -> None:
    raw = "+++\ntitle = 'Example'\nformality = 'informal'\n+++\n\nHello.\n"
    parsed = parse_toml_frontmatter(raw, "example.md")
    assert parsed.frontmatter["title"] == "Example"
    assert parsed.frontmatter["formality"] == "informal"
    assert parsed.body.strip() == "Hello."


def test_parse_toml_frontmatter_missing_opening_delimiter() -> None:
    with pytest.raises(FrontMatterError, match="missing TOML front matter"):
        parse_toml_frontmatter("title = 'X'\n", "broken.md")


def test_parse_toml_frontmatter_missing_closing_delimiter() -> None:
    with pytest.raises(FrontMatterError, match="missing closing"):
        parse_toml_frontmatter("+++\ntitle = 'X'\nformality = 'informal'\n", "broken.md")


def test_parse_toml_frontmatter_invalid_toml() -> None:
    raw = "+++\ntitle = [\nformality = 'informal'\n+++\nbody"
    with pytest.raises(FrontMatterError, match="invalid TOML front matter"):
        parse_toml_frontmatter(raw, "broken.md")
