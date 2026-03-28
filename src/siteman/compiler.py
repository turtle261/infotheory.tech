from __future__ import annotations

import dataclasses
import html
import os
import pathlib
import re
import shutil
import subprocess
from typing import Any
from urllib.parse import urlsplit

from .bibtex import BibEntry, format_entry_html, format_entry_text, parse_bibtex
from .citations import (
    CitationMessage,
    CodeCitation,
    github_branch_url,
    github_permalink_url,
    load_citation_manifest,
    resolve_code_citation,
    validate_drift,
    write_citation_manifest,
)
from .config import get_path, root_dir
from .frontmatter import ParsedDocument, parse_toml_frontmatter
from .markdown_renderer import render_markdown


PAGE_FIELD_DENYLIST = {"page type", "formality", "page_type"}


@dataclasses.dataclass(slots=True)
class Page:
    slug: str
    source_path: pathlib.Path
    frontmatter: dict[str, Any]
    markdown_body: str
    rendered_html_override: str | None = None

    @property
    def title(self) -> str:
        return str(self.frontmatter["title"])

    @property
    def output_name(self) -> str:
        return "index.html" if self.slug == "workspace" else f"{self.slug}.html"

    @property
    def output_href(self) -> str:
        return f"./{self.output_name}"


@dataclasses.dataclass(slots=True)
class BuildResult:
    output_dir: pathlib.Path
    pages: list[Page]
    messages: list[CitationMessage]


class SiteCompiler:
    def __init__(self, config: dict[str, Any]) -> None:
        self.config = config
        self.project_root = root_dir(config)
        self.site_dir = self.project_root / "site"
        self.md_dir = get_path(config, "markdown", "site/md")
        self.bib_path = get_path(config, "references", "site/references.bib")
        self.static_dir = get_path(config, "static", "site/static")
        self.generated_dir = get_path(config, "generated", "site/generated")

        self.site_cfg = config.get("site", {})
        self.nav_cfg = config.get("navigation", {})
        self.embed_cfg = config.get("embeds", {})
        self.docs_cfg = config.get("docs", {})
        self.validation_defaults = config.get("validation", {}).get("defaults", {})

        repo_cfg = self.site_cfg.get("code_repository", {})
        repo_root = pathlib.Path(repo_cfg.get("local_path", self.project_root))
        if not repo_root.is_absolute():
            repo_root = self.project_root / repo_root
        self.repo_root = repo_root.resolve()
        self.citation_manifest_path = self.site_dir / "citation_state.json"

    def _load_pages(self) -> list[Page]:
        pages: list[Page] = []
        for md_path in sorted(self.md_dir.rglob("*.md")):
            rel = md_path.relative_to(self.md_dir).as_posix()
            slug = rel[:-3]
            parsed: ParsedDocument = parse_toml_frontmatter(md_path.read_text(encoding="utf-8"), str(md_path))

            fm = parsed.frontmatter
            if "title" not in fm:
                raise ValueError(f"{md_path}: missing front matter key 'title'")
            if "formality" not in fm:
                raise ValueError(f"{md_path}: missing front matter key 'formality'")

            pages.append(
                Page(
                    slug=slug,
                    source_path=md_path,
                    frontmatter=fm,
                    markdown_body=parsed.body,
                )
            )

        if not pages:
            raise ValueError(f"No markdown pages found under {self.md_dir}")
        return pages

    def _load_bib(self) -> dict[str, BibEntry]:
        return parse_bibtex(self.bib_path.read_text(encoding="utf-8"))

    def _build_citations_page(self, bib_entries: dict[str, BibEntry]) -> Page:
        return Page(
            slug="citations",
            source_path=self.bib_path,
            frontmatter={
                "title": "Citations",
                "page_title": "InfoTheory - Citations",
                "subtitle": "Auto-generated bibliography index for this site.",
                "header_note": "Built automatically from site/references.bib.",
                "description": "Generated bibliography page for the InfoTheory technical site.",
                "formality": "formal",
                "sidebar": False,
            },
            markdown_body="",
            rendered_html_override=self._render_citations_page_html(bib_entries),
        )

    @staticmethod
    def _citation_anchor(entry: BibEntry) -> str:
        return f"cite-{entry.key}"

    def _render_citations_page_html(self, bib_entries: dict[str, BibEntry]) -> str:
        intro = (
            "<section>\n"
            "<h2>Bibliography</h2>\n"
            "<div class=\"panel\">\n"
            "<p>This page is generated automatically from <code>site/references.bib</code>. "
            "Click any bibliography citation badge elsewhere on the site to jump directly to its entry here.</p>\n"
        )
        items: list[str] = []
        for entry in sorted(bib_entries.values(), key=lambda item: item.key.lower()):
            anchor = html.escape(self._citation_anchor(entry))
            key = html.escape(entry.key)
            title = html.escape(entry.fields.get("title", entry.key))
            author = html.escape(entry.fields.get("author", "Unknown"))
            year = html.escape(entry.fields.get("year", "n.d."))
            entry_type = html.escape(entry.entry_type)
            venue = entry.fields.get("journal") or entry.fields.get("booktitle") or entry.fields.get("howpublished") or ""
            venue_html = html.escape(venue)
            url = entry.fields.get("url", "")
            url_html = html.escape(url)
            body_parts = [
                f'<p class="citation-entry-full">{format_entry_html(entry)}</p>',
                '<dl class="citation-entry-meta">',
                f"<dt>Key</dt><dd><code>{key}</code></dd>",
                f"<dt>Type</dt><dd>{entry_type}</dd>",
                f"<dt>Authors</dt><dd>{author}</dd>",
                f"<dt>Year</dt><dd>{year}</dd>",
            ]
            if venue:
                body_parts.append(f"<dt>Venue</dt><dd>{venue_html}</dd>")
            if url:
                body_parts.append(
                    f'<dt>Source</dt><dd><a href="{url_html}" target="_blank" rel="noopener">{url_html}</a></dd>'
                )
            body_parts.append("</dl>")
            items.append(
                "<details class=\"citation-entry\" id=\"{anchor}\">"
                "<summary>"
                "<span class=\"citation-entry-key\">[{key}]</span> "
                "<span class=\"citation-entry-title\">{title}</span> "
                "<span class=\"citation-entry-summary\">{author} · {year}</span>"
                "</summary>"
                "<div class=\"citation-entry-body\">{body}</div>"
                "</details>".format(
                    anchor=anchor,
                    key=key,
                    title=title,
                    author=author,
                    year=year,
                    body="".join(body_parts),
                )
            )
        outro = "</div>\n</section>"
        return intro + "\n".join(items) + "\n" + outro

    @staticmethod
    def _is_formal(page: Page) -> bool:
        return str(page.frontmatter.get("formality", "")).strip().lower() == "formal"

    def _policy(self, page: Page) -> dict[str, Any]:
        out = dict(self.validation_defaults)
        out.update(page.frontmatter.get("validation", {}))
        return out

    @staticmethod
    def _extract_tokens(text: str, pattern: re.Pattern[str]) -> list[str]:
        return [m.group(1).strip() for m in pattern.finditer(text)]

    def _validate_metadata_leak(self, page: Page, rendered_html: str) -> list[CitationMessage]:
        lowered = rendered_html.lower()
        out: list[CitationMessage] = []
        for denied in PAGE_FIELD_DENYLIST:
            if denied in lowered:
                out.append(
                    CitationMessage(
                        level="error",
                        page_slug=page.slug,
                        citation_id="metadata",
                        message=f"Rendered output contains forbidden metadata marker '{denied}'",
                    )
                )
        return out

    def _resolve_citations(
        self,
        page: Page,
        rendered_html: str,
        bib_entries: dict[str, BibEntry],
        previous_manifest: dict[str, Any],
    ) -> tuple[str, list[CitationMessage], dict[str, Any]]:
        messages: list[CitationMessage] = []
        page_state: dict[str, Any] = {"code_citations": {}}

        bib_pattern = re.compile(r"\[@([A-Za-z0-9_.:-]+)\]")
        code_pattern = re.compile(r"\[\[code:([A-Za-z0-9_.:-]+)\]\]")

        bib_ids = self._extract_tokens(page.markdown_body, bib_pattern)
        code_ids = self._extract_tokens(page.markdown_body, code_pattern)

        if self._policy(page).get("require_bibliography_citations", False) and not bib_ids:
            messages.append(
                CitationMessage(
                    level="error",
                    page_slug=page.slug,
                    citation_id="citations",
                    message="Formal citation policy requires at least one bibliography citation",
                )
            )

        if self._policy(page).get("require_code_citations", False) and not code_ids:
            messages.append(
                CitationMessage(
                    level="error",
                    page_slug=page.slug,
                    citation_id="citations",
                    message="Formal citation policy requires at least one code citation",
                )
            )

        for bib_id in bib_ids:
            marker = f"[@{bib_id}]"
            if bib_id not in bib_entries:
                messages.append(
                    CitationMessage(
                        level="error",
                        page_slug=page.slug,
                        citation_id=bib_id,
                        message=f"Missing bibliography entry '{bib_id}'",
                    )
                )
                rendered_html = rendered_html.replace(marker, f"<span class=\"citation citation-missing\">[{html.escape(bib_id)}]</span>")
                continue

            entry = bib_entries[bib_id]
            tooltip = html.escape(format_entry_text(entry))
            href = f"./citations.html#{html.escape(self._citation_anchor(entry))}"
            replacement = (
                f"<a class=\"citation\" data-cite=\"{html.escape(bib_id)}\" "
                f'href="{href}" title="{tooltip}">[{html.escape(bib_id)}]</a>'
            )
            rendered_html = rendered_html.replace(marker, replacement)

        code_cfg = page.frontmatter.get("citations", {}).get("code", {})

        for code_id in code_ids:
            marker = f"[[code:{code_id}]]"
            cfg = code_cfg.get(code_id)
            if cfg is None:
                messages.append(
                    CitationMessage(
                        level="error",
                        page_slug=page.slug,
                        citation_id=code_id,
                        message="Code citation token exists but front matter config is missing",
                    )
                )
                rendered_html = rendered_html.replace(marker, f"<span class=\"code-citation code-citation-missing\">{html.escape(code_id)}</span>")
                continue

            try:
                resolved, resolve_messages = resolve_code_citation(code_id, cfg, self.repo_root)
            except ValueError as exc:
                messages.append(
                    CitationMessage(
                        level="error",
                        page_slug=page.slug,
                        citation_id=code_id,
                        message=str(exc),
                    )
                )
                rendered_html = rendered_html.replace(marker, f"<span class=\"code-citation code-citation-broken\">{html.escape(code_id)}</span>")
                continue

            for msg in resolve_messages:
                messages.append(
                    CitationMessage(
                        level=msg.level,
                        page_slug=page.slug,
                        citation_id=code_id,
                        message=msg.message,
                    )
                )

            old_sig = (
                previous_manifest.get("pages", {})
                .get(page.slug, {})
                .get("code_citations", {})
                .get(code_id, {})
                .get("signature")
            )
            messages.extend(validate_drift(page.slug, code_id, resolved.signature, old_sig))

            page_state["code_citations"][code_id] = {
                "signature": resolved.signature,
                "repository": resolved.repository,
                "remote": resolved.remote,
                "branch": resolved.branch,
                "permalink_commit": resolved.permalink_commit,
                "path": resolved.path,
                "symbol": resolved.symbol,
                "line_start": resolved.line_start,
                "line_end": resolved.line_end,
                "fallback_reason": resolved.fallback_reason,
            }

            href = github_permalink_url(resolved) if resolved.permalink_commit else github_branch_url(resolved)
            kind = "symbol" if resolved.uses_symbol else "line"
            replacement = (
                f"<a class=\"code-citation\" data-cite-kind=\"{kind}\" href=\"{html.escape(href)}\" "
                f"target=\"_blank\" rel=\"noopener\" title=\"{html.escape(code_id)}\">{html.escape(resolved.label)}</a>"
            )
            rendered_html = rendered_html.replace(marker, replacement)

        return rendered_html, messages, page_state

    def _inject_embeds(self, page_slug: str, rendered_html: str) -> tuple[str, list[CitationMessage]]:
        inline_pattern = re.compile(r"\[\[embed:([A-Za-z0-9_.:-]+)\]\]")
        paragraph_pattern = re.compile(r"<p>\s*\[\[embed:([A-Za-z0-9_.:-]+)\]\]\s*</p>")
        messages: list[CitationMessage] = []

        def replacement(match: re.Match[str]) -> str:
            widget_id = match.group(1)
            widget = self.embed_cfg.get("widgets", {}).get(widget_id)
            if not widget:
                messages.append(
                    CitationMessage(
                        level="error",
                        page_slug=page_slug,
                        citation_id=widget_id,
                        message=f"Unknown embed widget '{widget_id}'",
                    )
                )
                return f"<div class=\"embed-missing\">Missing embed: {html.escape(widget_id)}</div>"

            if widget.get("type") != "wasm-app":
                messages.append(
                    CitationMessage(
                        level="error",
                        page_slug=page_slug,
                        citation_id=widget_id,
                        message=f"Unsupported widget type '{widget.get('type')}'",
                    )
                )
                return f"<div class=\"embed-missing\">Unsupported embed: {html.escape(widget_id)}</div>"

            module_js = html.escape(widget["module_js"])
            mount_id = html.escape(widget["mount_id"])
            init_symbol = html.escape(widget.get("init_symbol", "run_operation"))
            event_name = html.escape(widget.get("ready_event", "infotheory-wasm-ready"))

            return (
                f'<section class="workspace-section">'
                f'<div id="{mount_id}" class="workspace-mount"></div>'
                f'<script type="module">\n'
                f'import init, {{{init_symbol}}} from "{module_js}";\n'
                f'init().then(() => {{\n'
                f'  window.__infotheoryWorkspace = {init_symbol};\n'
                f'  window.dispatchEvent(new Event("{event_name}"));\n'
                f'}});\n'
                f'</script>'
                f'</section>'
            )

        rendered_html = paragraph_pattern.sub(replacement, rendered_html)
        rendered_html = inline_pattern.sub(replacement, rendered_html)
        return rendered_html, messages

    @staticmethod
    def _apply_markdown_sections(rendered_html: str) -> str:
        heading_pattern = re.compile(r"(<h2[^>]*>.*?</h2>)", re.DOTALL)
        parts = heading_pattern.split(rendered_html)
        if len(parts) < 3:
            return rendered_html

        prefix = parts[0].strip()
        sections: list[str] = []
        for idx in range(1, len(parts), 2):
            heading_html = parts[idx]
            body_html = parts[idx + 1] if idx + 1 < len(parts) else ""
            body = body_html.strip()
            if body:
                section = f"<section>\n{heading_html}\n<div class=\"panel\">\n{body}\n</div>\n</section>"
            else:
                section = f"<section>\n{heading_html}\n</section>"
            sections.append(section)

        if prefix:
            sections.insert(0, prefix)
        return "\n".join(sections)

    @staticmethod
    def _convert_code_reference_blocks(rendered_html: str) -> str:
        pattern = re.compile(r"<p>\s*Code references:\s*</p>\s*<ul>(.*?)</ul>", re.DOTALL)

        def replacement(match: re.Match[str]) -> str:
            body = match.group(1).strip()
            return (
                '<details class="code-links">'
                '<summary>Code references</summary>'
                f'<ul class="code-list">{body}</ul>'
                '</details>'
            )

        return pattern.sub(replacement, rendered_html)

    def _render_nav(self, pages: list[Page]) -> str:
        by_slug = {p.slug: p for p in pages}

        metadata_pages = [p for p in pages if bool(p.frontmatter.get("sidebar", False))]
        metadata_pages.sort(
            key=lambda p: (
                int(p.frontmatter.get("sidebar_order", 1_000_000)),
                str(p.frontmatter.get("sidebar_label", p.title)).lower(),
                p.slug,
            )
        )

        def page_label(page: Page, override: dict[str, Any] | None = None) -> str:
            if override and "label" in override:
                return str(override["label"])
            return str(page.frontmatter.get("sidebar_label", page.title))

        def page_class(page: Page, override: dict[str, Any] | None = None) -> str | None:
            if override and "class" in override:
                return str(override["class"])
            if "sidebar_class" in page.frontmatter:
                return str(page.frontmatter["sidebar_class"])
            return None

        items_html: list[str] = []
        used_pages: set[str] = set()
        nav_items = list(self.nav_cfg.get("items", []))

        def add_page_item(page: Page, item_override: dict[str, Any] | None = None) -> None:
            classes = ["nav-link"]
            custom_class = page_class(page, item_override)
            if custom_class:
                classes.append(custom_class)
            class_attr = " ".join(classes)

            label = html.escape(page_label(page, item_override))
            href = html.escape(page.output_href)
            items_html.append(f'<a class="{class_attr}" href="{href}" data-page-link="{html.escape(page.slug)}">{label}</a>')

        for item in nav_items:
            kind = item.get("kind", "page")

            if kind == "page":
                slug = str(item["slug"])
                page = by_slug.get(slug)
                if page is None:
                    continue
                add_page_item(page, item)
                used_pages.add(slug)
            elif kind == "external":
                classes = ["nav-link"]
                if item.get("class"):
                    classes.append(str(item["class"]))
                class_attr = " ".join(classes)
                label = html.escape(str(item["label"]))
                href = html.escape(str(item["href"]))
                items_html.append(f'<a class="{class_attr}" href="{href}">{label}</a>')

        if nav_items:
            for page in metadata_pages:
                if page.slug in used_pages:
                    continue
                add_page_item(page)
        else:
            for page in metadata_pages:
                add_page_item(page)

        return "\n".join(items_html)

    def _render_layout(self, page: Page, pages: list[Page], body_html: str) -> str:
        nav_html = self._render_nav(pages)
        title = html.escape(page.title)
        subtitle = html.escape(str(page.frontmatter.get("subtitle", "")))
        header_note = html.escape(str(page.frontmatter.get("header_note", "")))
        description = html.escape(str(page.frontmatter.get("description", "")))
        page_title = html.escape(str(page.frontmatter.get("page_title", f"InfoTheory - {page.title}")))

        brand_mark = html.escape(str(self.site_cfg.get("brand_mark", "InfoTheory")))
        brand_sub = html.escape(str(self.site_cfg.get("brand_sub", "Practical Information Theory & AIT Toolkit")))
        sidebar_note = html.escape(str(self.site_cfg.get("sidebar_note", "")))

        return (
            "<!doctype html>\n"
            "<html lang=\"en\">\n"
            "<head>\n"
            "  <meta charset=\"utf-8\" />\n"
            "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n"
            f"  <meta name=\"description\" content=\"{description}\" />\n"
            f"  <title>{page_title}</title>\n"
            "  <link rel=\"stylesheet\" href=\"./styles.css\" />\n"
            "</head>\n"
            f"<body data-page=\"{html.escape(page.slug)}\">\n"
            "  <div class=\"layout\">\n"
            "    <aside class=\"sidebar\">\n"
            "      <div class=\"brand\">\n"
            f"        <div class=\"brand-mark\">{brand_mark}</div>\n"
            f"        <div class=\"brand-sub\">{brand_sub}</div>\n"
            "      </div>\n"
            "      <nav class=\"nav\">\n"
            f"{nav_html}\n"
            "      </nav>\n"
            f"      <div class=\"sidebar-note\">{sidebar_note}</div>\n"
            "    </aside>\n"
            "\n"
            "    <main class=\"main\">\n"
            "      <header class=\"header\">\n"
            "        <div>\n"
            f"          <h1>{title}</h1>\n"
            f"          <p>{subtitle}</p>\n"
            "        </div>\n"
            f"        <div class=\"header-note\">{header_note}</div>\n"
            "      </header>\n"
            "\n"
            f"{body_html}\n"
            "    </main>\n"
            "  </div>\n"
            "  <script src=\"./site.js\"></script>\n"
            "  <script src=\"./workspace.js\"></script>\n"
            "</body>\n"
            "</html>\n"
        )

    def _copy_static(self) -> None:
        if not self.static_dir.exists():
            return
        for src in sorted(self.static_dir.rglob("*")):
            if src.is_dir():
                continue
            rel = src.relative_to(self.static_dir)
            dst = self.generated_dir / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)

    def _write_site_js(self) -> None:
        script = (
            "(function(){"
            "const page=document.body?.dataset?.page||'';"
            "document.querySelectorAll('[data-page-link]').forEach((el)=>{"
            "el.classList.toggle('active', el.dataset.pageLink===page);"
            "});"
            "const activateCitationTarget=()=>{"
            "document.querySelectorAll('.citation-entry.is-target').forEach((el)=>el.classList.remove('is-target'));"
            "const hash=window.location.hash||'';"
            "if(!hash.startsWith('#cite-')) return;"
            "const entry=document.querySelector(hash);"
            "if(!entry) return;"
            "entry.classList.add('is-target');"
            "if(entry.tagName==='DETAILS'){entry.open=true;}"
            "const details=entry.closest('details.citation-entry')||entry;"
            "if(details.tagName==='DETAILS'){details.open=true;}"
            "const target=details.querySelector('summary')||details;"
            "target.scrollIntoView({block:'center'});"
            "};"
            "window.addEventListener('hashchange',activateCitationTarget);"
            "if(document.readyState==='loading'){"
            "document.addEventListener('DOMContentLoaded',activateCitationTarget,{once:true});"
            "}else{activateCitationTarget();}"
            "})();"
        )
        (self.generated_dir / "site.js").write_text(script, encoding="utf-8")

    def _write_sitemap_and_robots(self, pages: list[Page]) -> None:
        base_url = str(self.site_cfg.get("base_url", "https://infotheory.tech")).rstrip("/")
        ordered_paths = ["/"] + [f"/{page.output_name}" for page in pages if page.slug != "workspace"]
        seen: set[str] = set()
        final_paths: list[str] = []
        for p in ordered_paths:
            if p not in seen:
                seen.add(p)
                final_paths.append(p)

        urls = "\n".join(f"  <url><loc>{html.escape(base_url + p)}</loc></url>" for p in final_paths)
        sitemap = (
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
            f"{urls}\n"
            "</urlset>\n"
        )
        (self.generated_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

        robots = f"User-agent: *\nAllow: /\n\nSitemap: {base_url}/sitemap.xml\n"
        (self.generated_dir / "robots.txt").write_text(robots, encoding="utf-8")

    def _validate_links(self, output_html: dict[str, str]) -> list[CitationMessage]:
        href_pattern = re.compile(r'href="([^"]+)"')
        known_assets = {
            f"./{path.relative_to(self.generated_dir).as_posix()}"
            for path in self.generated_dir.rglob("*")
            if path.is_file()
        }
        known_assets |= {f"./{name}" for name in output_html}
        known_assets |= {path[2:] for path in known_assets if path.startswith("./")}
        known_assets.add("/")

        messages: list[CitationMessage] = []
        for out_name, doc in output_html.items():
            slug = "workspace" if out_name == "index.html" else out_name[:-5]
            for href in href_pattern.findall(doc):
                if href.startswith("http://") or href.startswith("https://") or href.startswith("mailto:"):
                    continue
                if href.startswith("#"):
                    continue
                base = href.split("#", 1)[0]
                if base == "":
                    continue
                if base not in known_assets:
                    messages.append(
                        CitationMessage(
                            level="error",
                            page_slug=slug,
                            citation_id="link",
                            message=f"Broken internal link '{href}'",
                        )
                    )
        return messages

    def _build_wasm_if_enabled(self) -> None:
        wasm_cfg = self.embed_cfg.get("wasm", {})
        if not wasm_cfg.get("build_on_compile", True):
            return
        script_rel = str(wasm_cfg.get("build_script", "site/wasm/build_workspace_wasm.sh"))
        script = self.project_root / script_rel
        if not script.exists():
            raise ValueError(f"Configured WASM build script does not exist: {script}")

        env = os.environ.copy()
        env.setdefault("TMPDIR", "/var/tmp/siteman")
        pathlib.Path(env["TMPDIR"]).mkdir(parents=True, exist_ok=True)

        subprocess.run(["bash", str(script)], cwd=self.project_root, check=True, env=env)

    def _build_python_api_docs_if_enabled(self) -> None:
        docs_cfg = self.docs_cfg.get("python_api", {})
        if not docs_cfg.get("build_on_compile", True):
            return

        script_rel = str(docs_cfg.get("build_script", "site/python_api_docs/build_python_api_docs.sh"))
        script = self.project_root / script_rel
        if not script.exists():
            raise ValueError(f"Configured Python API docs build script does not exist: {script}")

        output_subdir = str(docs_cfg.get("output_subdir", "python-api")).strip().strip("/")
        if not output_subdir:
            raise ValueError("Configured Python API docs output_subdir must not be empty")

        env = os.environ.copy()
        env.setdefault("TMPDIR", "/var/tmp/siteman")
        pathlib.Path(env["TMPDIR"]).mkdir(parents=True, exist_ok=True)
        env["INFOTHEORY_REPO_ROOT"] = str(self.repo_root)
        env["INFOTHEORY_SITE_ROOT"] = str(self.project_root)
        env["INFOTHEORY_PYTHON_DOCS_OUTPUT_DIR"] = str((self.generated_dir / output_subdir).resolve())
        env["INFOTHEORY_PYTHON_DOCS_BUILD_DIR"] = str((self.project_root / ".python-api-build").resolve())

        subprocess.run(["bash", str(script)], cwd=self.project_root, check=True, env=env)

    def _write_python_api_docs_placeholder(self) -> None:
        docs_cfg = self.docs_cfg.get("python_api", {})
        output_subdir = str(docs_cfg.get("output_subdir", "python-api")).strip().strip("/")
        if not output_subdir:
            return

        target = self.generated_dir / output_subdir / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            (
                "<!doctype html>\n"
                "<html lang=\"en\">\n"
                "<head>\n"
                "  <meta charset=\"utf-8\" />\n"
                "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n"
                "  <title>InfoTheory Python API Docs</title>\n"
                "  <style>body{font-family:Georgia,serif;background:#f4ecd2;color:#241a10;"
                "margin:0;padding:3rem;}main{max-width:52rem;margin:0 auto;background:#fff9e8;"
                "border:1px solid #cfbf89;padding:2rem 2.5rem;}a{color:#8a3f00;}</style>\n"
                "</head>\n"
                "<body>\n"
                "  <main>\n"
                "    <h1>InfoTheory Python API Docs</h1>\n"
                "    <p>This compile skipped the generated Python API docs build step.</p>\n"
                "    <p>Re-run the site build without <code>--skip-python-docs</code> to generate the full Sphinx reference.</p>\n"
                "  </main>\n"
                "</body>\n"
                "</html>\n"
            ),
            encoding="utf-8",
        )

    def compile(self, run_wasm_build: bool = True, run_python_docs_build: bool = True) -> BuildResult:
        if self.generated_dir.exists():
            shutil.rmtree(self.generated_dir)
        self.generated_dir.mkdir(parents=True, exist_ok=True)

        if run_wasm_build:
            self._build_wasm_if_enabled()

        bib_entries = self._load_bib()
        pages = self._load_pages()
        pages.append(self._build_citations_page(bib_entries))
        prev_manifest = load_citation_manifest(self.citation_manifest_path)

        self._copy_static()
        if run_python_docs_build:
            self._build_python_api_docs_if_enabled()
        else:
            self._write_python_api_docs_placeholder()

        output_html: dict[str, str] = {}
        all_messages: list[CitationMessage] = []
        next_manifest: dict[str, Any] = {"pages": {}}

        for page in pages:
            if page.rendered_html_override is None:
                rendered = render_markdown(page.markdown_body)
                rendered, citation_messages, page_state = self._resolve_citations(page, rendered, bib_entries, prev_manifest)
                rendered, embed_messages = self._inject_embeds(page.slug, rendered)
                rendered = self._apply_markdown_sections(rendered)
                rendered = self._convert_code_reference_blocks(rendered)
            else:
                rendered = page.rendered_html_override
                citation_messages = []
                embed_messages = []
                page_state = {"code_citations": {}}

            page_messages = citation_messages + embed_messages
            page_messages += self._validate_metadata_leak(page, rendered)

            html_doc = self._render_layout(page, pages, rendered)
            output_path = self.generated_dir / page.output_name
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_text(html_doc, encoding="utf-8")
            output_html[page.output_name] = html_doc

            next_manifest["pages"][page.slug] = page_state
            all_messages.extend(page_messages)

        self._write_site_js()
        self._write_sitemap_and_robots(pages)

        link_messages = self._validate_links(output_html)
        all_messages.extend(link_messages)

        write_citation_manifest(self.citation_manifest_path, next_manifest)

        formal_pages = {p.slug for p in pages if self._is_formal(p)}
        formal_errors = [m for m in all_messages if m.level == "error" and m.page_slug in formal_pages]
        if formal_errors:
            details = "\n".join(f"- {m.page_slug}:{m.citation_id}: {m.message}" for m in formal_errors)
            raise ValueError(f"Formal page validation failed:\n{details}")

        return BuildResult(output_dir=self.generated_dir, pages=pages, messages=all_messages)


def summarize_messages(messages: list[CitationMessage]) -> dict[str, int]:
    out = {"error": 0, "warning": 0, "notice": 0}
    for msg in messages:
        out[msg.level] = out.get(msg.level, 0) + 1
    return out


def format_messages(messages: list[CitationMessage]) -> str:
    return "\n".join(f"[{m.level}] {m.page_slug}:{m.citation_id}: {m.message}" for m in messages)
