from __future__ import annotations

import argparse
import os
import pathlib
import shlex
import subprocess
import sys
import webbrowser
from dataclasses import dataclass

from .compiler import SiteCompiler, format_messages, summarize_messages
from .config import load_config, write_authoring_override
from .devserver import start_server


@dataclass(slots=True)
class Context:
    root: pathlib.Path
    config_path: pathlib.Path


def _ctx_from(argv_config: str | None) -> Context:
    if argv_config:
        config_path = pathlib.Path(argv_config).resolve()
        root = config_path.parent.parent
    else:
        root = pathlib.Path(__file__).resolve().parents[2]
        config_path = root / "site" / "config.toml"
    return Context(root=root, config_path=config_path)


def _run_compile(
    ctx: Context,
    run_wasm_build: bool = True,
    run_python_docs_build: bool = True,
) -> tuple[int, SiteCompiler]:
    cfg = load_config(ctx.config_path)
    compiler = SiteCompiler(cfg)
    result = compiler.compile(
        run_wasm_build=run_wasm_build,
        run_python_docs_build=run_python_docs_build,
    )

    summary = summarize_messages(result.messages)
    print(f"Build output: {result.output_dir}")
    print(f"Validation messages: errors={summary['error']} warnings={summary['warning']} notices={summary['notice']}")
    if result.messages:
        print(format_messages(result.messages))
    return 0, compiler


def cmd_build(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    _run_compile(
        ctx,
        run_wasm_build=not args.skip_wasm,
        run_python_docs_build=not args.skip_python_docs,
    )
    return 0


def cmd_validate(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    _run_compile(
        ctx,
        run_wasm_build=not args.skip_wasm,
        run_python_docs_build=not args.skip_python_docs,
    )
    return 0


def _resolve_preview_target(compiler: SiteCompiler, page_slug: str) -> pathlib.Path:
    if page_slug == "workspace":
        name = "index.html"
    else:
        name = f"{page_slug}.html"
    return compiler.generated_dir / name


def cmd_preview(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    _, compiler = _run_compile(
        ctx,
        run_wasm_build=not args.skip_wasm,
        run_python_docs_build=not args.skip_python_docs,
    )

    page = args.page
    target = _resolve_preview_target(compiler, page)
    if not target.exists():
        print(f"Unknown page slug '{page}'", file=sys.stderr)
        return 2

    renderer = str(load_config(ctx.config_path).get("authoring", {}).get("terminal_renderer", "w3m -T text/html"))
    cmd = shlex.split(renderer)
    html_text = target.read_text(encoding="utf-8")

    proc = subprocess.run(cmd, input=html_text, text=True)
    return proc.returncode


def cmd_serve(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    _, compiler = _run_compile(
        ctx,
        run_wasm_build=not args.skip_wasm,
        run_python_docs_build=not args.skip_python_docs,
    )

    host = args.host
    port = args.port
    handle = start_server(compiler.generated_dir, host=host, port=port)
    print(f"Serving {compiler.generated_dir} at {handle.url}")
    if args.open_browser:
        webbrowser.open(handle.url)

    try:
        handle.thread.join()
    except KeyboardInterrupt:
        print("Shutting down server...")
        handle.server.shutdown()
    return 0


def cmd_configure(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    cfg = load_config(ctx.config_path)

    editor = args.editor or input("Terminal editor command: ").strip() or "vim"
    renderer = args.renderer or input("Terminal HTML renderer command: ").strip() or "w3m -T text/html"
    pager = args.pager

    override = write_authoring_override(cfg, editor=editor, renderer=renderer, pager=pager)
    print(f"Saved authoring preferences: {override}")
    return 0


def cmd_edit(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    cfg = load_config(ctx.config_path)
    md_dir = ctx.root / "site" / "md"

    slug = args.page
    page_path = md_dir / f"{slug}.md"
    if not page_path.exists():
        print(f"Page '{slug}' not found: {page_path}", file=sys.stderr)
        return 2

    editor = str(cfg.get("authoring", {}).get("editor", "vim"))
    cmd = shlex.split(editor) + [str(page_path)]
    proc = subprocess.run(cmd)
    if proc.returncode != 0:
        return proc.returncode

    if args.preview_after:
        preview_args = argparse.Namespace(config=args.config, page=slug, skip_wasm=True)
        return cmd_preview(preview_args)
    return 0


def cmd_new_page(args: argparse.Namespace) -> int:
    ctx = _ctx_from(args.config)
    md_dir = ctx.root / "site" / "md"
    md_dir.mkdir(parents=True, exist_ok=True)

    slug = args.slug.strip().replace(" ", "-")
    target = md_dir / f"{slug}.md"
    if target.exists():
        print(f"Page already exists: {target}", file=sys.stderr)
        return 2

    template = f"""+++
title = \"{args.title}\"
page_title = \"InfoTheory - {args.title}\"
subtitle = \"\"
header_note = \"\"
description = \"\"
formality = \"informal\"
sidebar = false
validation = {{ require_code_citations = false, require_bibliography_citations = false }}
+++

## {args.title}

Write content here.
"""
    target.write_text(template, encoding="utf-8")
    print(f"Created {target}")
    return 0


def make_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="siteman", description="Site compiler + authoring workspace")
    parser.add_argument("--config", help="Path to site/config.toml", default=None)

    sub = parser.add_subparsers(dest="command", required=True)

    build = sub.add_parser("build", help="Compile site output")
    build.add_argument("--skip-wasm", action="store_true", help="Skip WASM build step")
    build.add_argument("--skip-python-docs", action="store_true", help="Skip Python API docs build step")
    build.set_defaults(func=cmd_build)

    validate = sub.add_parser("validate", help="Compile + validate citations/links")
    validate.add_argument("--skip-wasm", action="store_true", help="Skip WASM build step")
    validate.add_argument("--skip-python-docs", action="store_true", help="Skip Python API docs build step")
    validate.set_defaults(func=cmd_validate)

    preview = sub.add_parser("preview", help="Compile then render page in terminal renderer")
    preview.add_argument("page", help="Page slug (e.g. workspace, library, cmr)")
    preview.add_argument("--skip-wasm", action="store_true", help="Skip WASM build step")
    preview.add_argument("--skip-python-docs", action="store_true", help="Skip Python API docs build step")
    preview.set_defaults(func=cmd_preview)

    serve = sub.add_parser("serve", help="Compile then serve output via local HTTP")
    serve.add_argument("--host", default="127.0.0.1")
    serve.add_argument("--port", type=int, default=8787)
    serve.add_argument("--open-browser", action="store_true")
    serve.add_argument("--skip-wasm", action="store_true", help="Skip WASM build step")
    serve.add_argument("--skip-python-docs", action="store_true", help="Skip Python API docs build step")
    serve.set_defaults(func=cmd_serve)

    configure = sub.add_parser("configure", help="Configure editor/renderer preferences")
    configure.add_argument("--editor", default=None)
    configure.add_argument("--renderer", default=None)
    configure.add_argument("--pager", default=None)
    configure.set_defaults(func=cmd_configure)

    edit = sub.add_parser("edit", help="Open a page in configured editor")
    edit.add_argument("page", help="Page slug")
    edit.add_argument("--preview-after", action="store_true")
    edit.set_defaults(func=cmd_edit)

    new_page = sub.add_parser("new-page", help="Create a new page from template")
    new_page.add_argument("slug")
    new_page.add_argument("title")
    new_page.set_defaults(func=cmd_new_page)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = make_parser()
    args = parser.parse_args(argv)

    os.environ.setdefault("TMPDIR", "/var/tmp/siteman")
    pathlib.Path(os.environ["TMPDIR"]).mkdir(parents=True, exist_ok=True)

    return int(args.func(args))
