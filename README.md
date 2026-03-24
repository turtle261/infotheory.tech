# InfoTheory newsite (compiler + authoring workspace)

This directory is a conversion-first migration target for `infotheory.tech`.

It implements a **site compiler** and **interactive authoring CLI** (`siteman`) with:

- Markdown + TOML front matter source of truth (`site/md`)
- Unified site metadata/config (`site/config.toml`)
- Structured code citations (symbol-aware first, line-range fallback with explicit reason)
- Bibliography handling (`site/references.bib`)
- Deterministic generated output (`site/generated`, disposable, gitignored)
- Real WASM workspace module built from `turtle261/infotheory` branch `python`
- Preview and local development hosting workflow

## Layout

- `siteman.py` — CLI entrypoint
- `src/siteman/` — compiler and workflow implementation
- `site/md/` — markdown content pages (human-edited source)
- `site/config.toml` — navigation/layout/embed/validation config
- `site/references.bib` — non-code citations
- `site/wasm/` — real WASM workspace crate + build script
- `site/static/` — shared static assets copied into generated output
- `site/generated/` — compiled output (HTML/assets/sitemap/robots)

## Prerequisites

- Python 3.12+
- `uv`
- `wasm-pack`
- Rust toolchain (`cargo`)
- terminal renderer such as `w3m`

## Setup

```bash
cd infotheory.tech/newsite
TMPDIR=/var/tmp/siteman uv sync
```

## Commands

Compile site output:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py build
```

Validate citations/links (same compile pipeline):

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py validate
```

Preview one page in terminal HTML renderer:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py preview cmr
```

Serve locally for browser-based development:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py serve --host 127.0.0.1 --port 8787 --open-browser
```

Configure editor and terminal renderer:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py configure --editor "nvim" --renderer "w3m -T text/html"
```

Edit an existing page and preview immediately:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py edit library --preview-after
```

Create a new markdown page from template:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py new-page experiments "Experiments"
```

## Validation model

- Per-page `formality` is explicit front matter.
- Formal pages enforce strict policy (`error` severity fails build).
- Informal pages still compile with looser requirements.
- Code citations support drift notices by comparing current signature/hash to stored state in `site/citation_state.json`.

## WASM workspace

Build script:

```bash
TMPDIR=/var/tmp/siteman bash site/wasm/build_workspace_wasm.sh
```

The resulting bundle is emitted into `site/generated/assets/wasm/` and loaded declaratively from `workspace.md` through `[[embed:workspace-app]]`.
