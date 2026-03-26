from __future__ import annotations

import inspect
import os
import pathlib
import shutil
import sys

from sphinx.cmd.build import build_main


SITE_ROOT = pathlib.Path(os.environ.get("INFOTHEORY_SITE_ROOT", pathlib.Path(__file__).resolve().parents[2])).resolve()
REPO_ROOT = pathlib.Path(os.environ.get("INFOTHEORY_REPO_ROOT", SITE_ROOT.parent)).resolve()
SOURCE_ROOT = pathlib.Path(__file__).resolve().parent
BUILD_ROOT = pathlib.Path(
    os.environ.get("INFOTHEORY_PYTHON_DOCS_BUILD_DIR", SITE_ROOT / ".python-api-build")
).resolve()
OUTPUT_DIR = pathlib.Path(
    os.environ.get("INFOTHEORY_PYTHON_DOCS_OUTPUT_DIR", SITE_ROOT / "site" / "generated" / "python-api")
).resolve()

PUBLIC_SKIP = {"ABC", "abstractmethod"}


def _section(title: str) -> list[str]:
    return [title, "-" * len(title), ""]


def _public_api() -> tuple[list[str], list[str], list[str]]:
    repo_python = str(REPO_ROOT / "python")
    if repo_python not in sys.path:
        sys.path.insert(0, repo_python)

    import infotheory_rs

    functions: list[str] = []
    classes: list[str] = []
    data_items: list[str] = []

    for name in sorted(n for n in dir(infotheory_rs) if not n.startswith("_") and n not in PUBLIC_SKIP):
        obj = getattr(infotheory_rs, name)
        if inspect.ismodule(obj):
            continue
        if inspect.isclass(obj):
            classes.append(name)
        elif inspect.isfunction(obj) or inspect.isbuiltin(obj) or inspect.ismethoddescriptor(obj):
            functions.append(name)
        else:
            data_items.append(name)

    return functions, classes, data_items


def _build_api_reference() -> str:
    functions, classes, data_items = _public_api()

    lines = [
        "API Reference",
        "=============",
        "",
        "These pages are generated from the live ``infotheory_rs`` binding that the Python package exposes.",
        "",
        ".. automodule:: infotheory_rs",
        "   :no-members:",
        "",
    ]

    if functions:
        lines.extend(_section("Functions"))
        for name in functions:
            lines.extend(
                [
                    f".. autofunction:: infotheory_rs.{name}",
                    "",
                ]
            )

    if classes:
        lines.extend(_section("Classes and Enums"))
        for name in classes:
            lines.extend(
                [
                    f".. autoclass:: infotheory_rs.{name}",
                    "   :members:",
                    "   :undoc-members:",
                    "",
                ]
            )

    if data_items:
        lines.extend(_section("Data"))
        for name in data_items:
            lines.extend(
                [
                    f".. autodata:: infotheory_rs.{name}",
                    "",
                ]
            )

    return "\n".join(lines)


def _prepare_sources(source_dir: pathlib.Path) -> None:
    shutil.rmtree(source_dir, ignore_errors=True)
    source_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE_ROOT / "conf.py", source_dir / "conf.py")
    shutil.copy2(SOURCE_ROOT / "index.rst", source_dir / "index.rst")

    static_src = SOURCE_ROOT / "_static"
    if static_src.exists():
        shutil.copytree(static_src, source_dir / "_static")

    (source_dir / "api_reference.rst").write_text(_build_api_reference(), encoding="utf-8")


def main() -> int:
    source_dir = BUILD_ROOT / "source"
    doctree_dir = BUILD_ROOT / "doctrees"

    _prepare_sources(source_dir)
    shutil.rmtree(OUTPUT_DIR, ignore_errors=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    argv = [
        "-b",
        "html",
        "-E",
        "-d",
        str(doctree_dir),
        str(source_dir),
        str(OUTPUT_DIR),
    ]
    return int(build_main(argv))


if __name__ == "__main__":
    raise SystemExit(main())
