from __future__ import annotations

import argparse
import pathlib

from siteman.cli import _ctx_from
from siteman.compiler import SiteCompiler
from siteman.config import load_config


def test_ctx_root_points_to_newsite_root() -> None:
    ctx = _ctx_from(None)
    expected = pathlib.Path(__file__).resolve().parents[1]
    assert ctx.root == expected
    assert ctx.config_path == expected / "site" / "config.toml"


def test_preview_target_resolution_for_workspace_and_other_pages() -> None:
    cfg = load_config(pathlib.Path(__file__).resolve().parents[1] / "site" / "config.toml")
    compiler = SiteCompiler(cfg)

    from siteman.cli import _resolve_preview_target

    assert _resolve_preview_target(compiler, "workspace").name == "index.html"
    assert _resolve_preview_target(compiler, "cmr").name == "cmr.html"


def test_tmpdir_default_is_set_in_cli_main(monkeypatch) -> None:
    from siteman import cli

    class DummyArgs:
        def __init__(self) -> None:
            self.func = lambda _args: 0

    parser = cli.make_parser()
    monkeypatch.setattr(parser, "parse_args", lambda _argv=None: DummyArgs())
    monkeypatch.setattr(cli, "make_parser", lambda: parser)
    monkeypatch.delenv("TMPDIR", raising=False)

    rc = cli.main([])
    assert rc == 0
    assert cli.os.environ["TMPDIR"] == "/var/tmp/siteman"


def test_ctx_root_follows_custom_config_path(tmp_path: pathlib.Path) -> None:
    cfg = tmp_path / "site" / "config.toml"
    cfg.parent.mkdir(parents=True)
    cfg.write_text("[site]\nname = \"x\"\n", encoding="utf-8")

    ctx = _ctx_from(str(cfg))
    assert ctx.root == tmp_path
    assert ctx.config_path == cfg


def test_new_page_template_is_markdown(tmp_path: pathlib.Path) -> None:
    from siteman.cli import cmd_new_page

    cfg = tmp_path / "site" / "config.toml"
    md_dir = tmp_path / "site" / "md"
    md_dir.mkdir(parents=True)
    cfg.write_text("[site]\nname = \"x\"\n", encoding="utf-8")

    args = argparse.Namespace(config=str(cfg), slug="example-page", title="Example Page")
    rc = cmd_new_page(args)
    assert rc == 0

    created = md_dir / "example-page.md"
    text = created.read_text(encoding="utf-8")
    assert "## Example Page" in text
    assert "<section" not in text
