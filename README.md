# InfoTheory site workspace

This directory contains the current `infotheory.tech` source tree:

- `site/md/` for markdown pages with TOML front matter
- `site/references.bib` for external citations
- `src/siteman/` for the site compiler and authoring workflow
- `site/static/` for copied assets
- `site/wasm/` for the real browser workspace bundle
- `site/generated/` for disposable build output

## Prerequisites

- Python 3.12+
- `uv`
- Rust toolchain
- `wasm-pack`
- an optional terminal HTML renderer such as `w3m`

## Setup

```bash
cd infotheory.tech
TMPDIR=/var/tmp/siteman uv sync
```

## Common commands

Build the site:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py build
```

That build also generates the hosted Python API docs at `site/generated/python-api/`.

Compile and validate citations:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py validate
```

Preview a page in a terminal renderer:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py preview workspace
```

Serve locally:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py serve --host 127.0.0.1 --port 8787 --open-browser
```

Run the full headless browser validation for the hosted workspace:

```bash
./run_browser_tests.sh
```

Create a new page:

```bash
TMPDIR=/var/tmp/siteman uv run python3 siteman.py new-page notes "Notes"
```

## Validation model

- Formal pages can require bibliography citations, code citations, or both.
- Code citations prefer symbol resolution and fall back to line ranges only with an explicit reason.
- Citation drift is tracked in `site/citation_state.json`.
- The WASM workspace is built through `site/wasm/build_workspace_wasm.sh` and emitted under `site/generated/assets/wasm/`.
