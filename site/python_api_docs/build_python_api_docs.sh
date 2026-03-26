#!/usr/bin/env bash
set -euo pipefail

SITE_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
REPO_ROOT="${INFOTHEORY_REPO_ROOT:-$(cd "$SITE_ROOT/.." && pwd)}"

export TMPDIR="${TMPDIR:-/var/tmp/siteman}"
mkdir -p "$TMPDIR"
unset VIRTUAL_ENV

uv run --project "$REPO_ROOT" --group dev --with sphinx python \
  "$SITE_ROOT/site/python_api_docs/build_python_api_docs.py"
