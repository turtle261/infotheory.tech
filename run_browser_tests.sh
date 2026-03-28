#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

export TMPDIR="${TMPDIR:-/var/tmp/siteman}"
export RUN_BROWSER_TESTS=1
mkdir -p "$TMPDIR"

uv run python -m playwright install chromium
uv run python -m pytest tests/test_browser_workspace.py "$@"
