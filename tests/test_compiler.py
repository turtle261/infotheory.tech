from __future__ import annotations

import pathlib
import re

import pytest

from siteman.compiler import SiteCompiler
from siteman.config import load_config


PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[1]
CONFIG_PATH = PROJECT_ROOT / "site" / "config.toml"
GENERATED_DIR = PROJECT_ROOT / "site" / "generated"


def _compiler() -> SiteCompiler:
    return SiteCompiler(load_config(CONFIG_PATH))


def _compile_fast(compiler: SiteCompiler) -> None:
    compiler.compile(run_wasm_build=False, run_python_docs_build=False)


def test_compile_generates_core_outputs_and_manifest() -> None:
    compiler = _compiler()
    result = compiler.compile(run_wasm_build=False, run_python_docs_build=False)

    assert result.output_dir == GENERATED_DIR
    assert (GENERATED_DIR / "index.html").exists()
    assert (GENERATED_DIR / "agents.html").exists()
    assert (GENERATED_DIR / "benchmarks.html").exists()
    assert (GENERATED_DIR / "library.html").exists()
    assert (GENERATED_DIR / "citations.html").exists()
    assert (GENERATED_DIR / "about.html").exists()
    assert (GENERATED_DIR / "cmr.html").exists()
    assert (GENERATED_DIR / "sitemap.xml").exists()
    assert (GENERATED_DIR / "robots.txt").exists()
    assert (PROJECT_ROOT / "site" / "citation_state.json").exists()


def test_metadata_markers_do_not_leak_into_rendered_output() -> None:
    compiler = _compiler()
    _compile_fast(compiler)

    for html_path in GENERATED_DIR.glob("*.html"):
        content = html_path.read_text(encoding="utf-8").lower()
        assert "page type" not in content
        assert "formality" not in content


def test_workspace_embed_script_present_and_wired() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    index_html = (GENERATED_DIR / "index.html").read_text(encoding="utf-8")

    assert 'import init, {run_operation} from "./assets/wasm/infotheory_workspace.js";' in index_html
    assert "window.__infotheoryWorkspace = run_operation;" in index_html
    assert 'window.dispatchEvent(new Event("infotheory-wasm-ready"));' in index_html


def test_sitemap_contains_root_not_index_path() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    sitemap = (GENERATED_DIR / "sitemap.xml").read_text(encoding="utf-8")
    assert "<loc>https://infotheory.tech/</loc>" in sitemap
    assert "<loc>https://infotheory.tech/index.html</loc>" not in sitemap


def test_workspace_page_preserves_hosted_controls() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    index_html = (GENERATED_DIR / "index.html").read_text(encoding="utf-8")
    workspace_js = (GENERATED_DIR / "workspace.js").read_text(encoding="utf-8")

    assert 'option value="rate-ac"' in workspace_js
    assert 'option value="zpaq"' not in workspace_js
    assert 'option value="rwkv7"' in workspace_js
    assert 'option value="mamba"' in workspace_js
    assert "AIXI Runner" in workspace_js
    assert "Primitive Runner" in workspace_js
    assert "Shared With Primitive Runner" in workspace_js
    assert "Shared hosted mixture builder for both MC-AIXI and AIQI" in workspace_js
    assert '"mc-aixi": ["fac-ctw", "ac-ctw", "rosa", "rwkv", "mamba", "mixture"]' in workspace_js
    assert '"convex"' in workspace_js
    assert "AIXI Evaluation" not in workspace_js
    assert "CLI Runner" not in workspace_js
    assert 'data-tab="custom"' not in workspace_js
    assert 'id="custom-run"' not in workspace_js
    assert 'id="mixture-panel"' in workspace_js
    assert 'id="aixi-mixture-panel"' in workspace_js
    assert 'class="mixture-expert-card mixture-expert"' in workspace_js
    assert 'id="result"' in workspace_js
    assert 'resultEl.textContent = String(code)' not in workspace_js
    assert 'rateBackend: true, ncdBackend: true' in workspace_js
    assert '"op":"metrics"' not in workspace_js
    assert 'id="workspace-wasm"' in index_html
    assert "Workspace" in index_html
    assert "Included browser tools" not in index_html
    assert "Launch the full stack locally" not in index_html
    assert './getting-started.html' in index_html


def test_compile_generates_python_api_docs_and_sidebar_link() -> None:
    compiler = _compiler()
    compiler.compile(run_wasm_build=False, run_python_docs_build=True)

    index_html = (GENERATED_DIR / "index.html").read_text(encoding="utf-8")
    python_index = GENERATED_DIR / "python-api" / "index.html"

    assert python_index.exists()
    assert "Python API Docs" in index_html
    assert './python-api/index.html' in index_html


def test_browser_validation_script_is_present() -> None:
    script = PROJECT_ROOT / "run_browser_tests.sh"
    content = script.read_text(encoding="utf-8")

    assert script.exists()
    assert "RUN_BROWSER_TESTS=1" in content
    assert 'mkdir -p "$TMPDIR"' in content
    assert "playwright install chromium" in content
    assert "pytest tests/test_browser_workspace.py" in content


def test_cmr_bibliography_citations_resolve() -> None:
    compiler = _compiler()
    result = compiler.compile(run_wasm_build=False, run_python_docs_build=False)
    cmr_errors = [m for m in result.messages if m.page_slug == "cmr" and m.level == "error"]
    assert cmr_errors == []


def test_bibliography_citations_link_to_generated_citations_page() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    library_html = (GENERATED_DIR / "library.html").read_text(encoding="utf-8")

    assert 'href="./citations.html#cite-kim2026_aiqi"' in library_html
    assert 'href="./citations.html#cite-veness2012_aixiens"' in library_html
    assert 'data-page-link="citations"' not in library_html


def test_generated_citations_page_contains_targetable_entries() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    citations_html = (GENERATED_DIR / "citations.html").read_text(encoding="utf-8")
    site_js = (GENERATED_DIR / "site.js").read_text(encoding="utf-8")

    assert 'id="cite-kim2026_aiqi"' in citations_html
    assert 'id="cite-veness2012_aixiens"' in citations_html
    assert "A Model-Free Universal AI" in citations_html
    assert "On Ensemble Techniques for AIXI Approximation" in citations_html
    assert "http://www.hutter1.net/publ/aixiens.pdf" in citations_html
    assert "citation-entry" in citations_html
    assert "activateCitationTarget" in site_js


def test_missing_embed_widget_raises_on_formal_page(tmp_path: pathlib.Path) -> None:
    cfg_path = tmp_path / "site" / "config.toml"
    md_dir = tmp_path / "site" / "md"
    static_dir = tmp_path / "site" / "static"
    refs = tmp_path / "site" / "references.bib"
    md_dir.mkdir(parents=True)
    static_dir.mkdir(parents=True)
    refs.write_text("", encoding="utf-8")

    (md_dir / "workspace.md").write_text(
        "+++\n"
        "title = \"Workspace\"\n"
        "formality = \"formal\"\n"
        "page_title = \"Workspace\"\n"
        "subtitle = \"\"\n"
        "header_note = \"\"\n"
        "description = \"\"\n"
        "validation = { require_code_citations = false, require_bibliography_citations = false }\n"
        "+++\n\n"
        "[[embed:unknown-widget]]\n",
        encoding="utf-8",
    )

    cfg_path.write_text(
        "[site]\n"
        "base_url = \"https://infotheory.tech\"\n"
        "[paths]\n"
        "markdown = \"site/md\"\n"
        "references = \"site/references.bib\"\n"
        "static = \"site/static\"\n"
        "generated = \"site/generated\"\n"
        "[validation.defaults]\n"
        "hard_levels = [\"error\"]\n"
        "require_bibliography_citations = false\n"
        "require_code_citations = false\n",
        encoding="utf-8",
    )

    compiler = SiteCompiler(load_config(cfg_path))
    with pytest.raises(ValueError, match="Formal page validation failed"):
        compiler.compile(run_wasm_build=False, run_python_docs_build=False)


def test_repo_root_relative_local_path_is_resolved_from_project_root(
    tmp_path: pathlib.Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    repo_root = tmp_path / "repo-root"
    site_project = repo_root / "infotheory.tech"
    cfg_path = site_project / "site" / "config.toml"
    cfg_path.parent.mkdir(parents=True)

    cfg_path.write_text(
        "[site]\n"
        "base_url = \"https://infotheory.tech\"\n"
        "[site.code_repository]\n"
        "local_path = \"..\"\n",
        encoding="utf-8",
    )

    other_cwd = tmp_path / "elsewhere"
    other_cwd.mkdir()
    monkeypatch.chdir(other_cwd)

    compiler = SiteCompiler(load_config(cfg_path))
    assert compiler.repo_root == repo_root.resolve()


def test_workspace_embed_is_not_wrapped_in_paragraph() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    index_html = (GENERATED_DIR / "index.html").read_text(encoding="utf-8")

    assert '<section class="workspace-section">' in index_html
    assert '<p><section class="workspace-section">' not in index_html


def test_workspace_html_not_escaped_into_code_blocks() -> None:
    compiler = _compiler()
    _compile_fast(compiler)
    index_html = (GENERATED_DIR / "index.html").read_text(encoding="utf-8")

    assert '&lt;div class=&quot;stage-grid&quot;&gt;' not in index_html
    assert '&lt;div class=&quot;input-block&quot;' not in index_html


def test_markdown_sources_are_not_html_templates() -> None:
    md_dir = PROJECT_ROOT / "site" / "md"
    html_pattern = re.compile(r"<\s*(section|div|h2|p|ul|li)\b", re.IGNORECASE)
    for md_file in sorted(md_dir.glob("*.md")):
        raw = md_file.read_text(encoding="utf-8")
        parsed_body = raw.split("\n+++\n", 1)[1]
        assert html_pattern.search(parsed_body) is None, f"raw HTML template markup found in {md_file.name}"


def test_compiler_loads_pages_from_nested_markdown_subdirs(tmp_path: pathlib.Path) -> None:
    cfg_path = tmp_path / "site" / "config.toml"
    md_dir = tmp_path / "site" / "md"
    static_dir = tmp_path / "site" / "static"
    refs = tmp_path / "site" / "references.bib"

    nested = md_dir / "wiki"
    nested.mkdir(parents=True)
    static_dir.mkdir(parents=True)
    refs.write_text("", encoding="utf-8")

    (md_dir / "workspace.md").write_text(
        "+++\n"
        "title = \"Workspace\"\n"
        "page_title = \"Workspace\"\n"
        "subtitle = \"\"\n"
        "header_note = \"\"\n"
        "description = \"\"\n"
        "formality = \"informal\"\n"
        "sidebar = true\n"
        "+++\n\n"
        "## Root page\n\n"
        "Workspace root body.\n",
        encoding="utf-8",
    )

    (nested / "nested.md").write_text(
        "+++\n"
        "title = \"Nested\"\n"
        "page_title = \"Nested\"\n"
        "subtitle = \"\"\n"
        "header_note = \"\"\n"
        "description = \"\"\n"
        "formality = \"informal\"\n"
        "sidebar = true\n"
        "+++\n\n"
        "## Nested page\n\n"
        "Nested body.\n",
        encoding="utf-8",
    )

    cfg_path.write_text(
        "[site]\n"
        "base_url = \"https://infotheory.tech\"\n"
        "[site.code_repository]\n"
        "repository = \"turtle261/infotheory\"\n"
        "remote = \"github\"\n"
        "branch = \"python\"\n"
        f"local_path = {str((PROJECT_ROOT / '..' / '..').resolve())!r}\n"
        "[paths]\n"
        "markdown = \"site/md\"\n"
        "references = \"site/references.bib\"\n"
        "static = \"site/static\"\n"
        "generated = \"site/generated\"\n"
        "[validation.defaults]\n"
        "hard_levels = [\"error\"]\n"
        "require_bibliography_citations = false\n"
        "require_code_citations = false\n",
        encoding="utf-8",
    )

    compiler = SiteCompiler(load_config(cfg_path))
    result = compiler.compile(run_wasm_build=False, run_python_docs_build=False)
    assert (result.output_dir / "wiki/nested.html").exists()
