#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CRATE_DIR="$ROOT_DIR/site/wasm/infotheory_workspace_wasm"
OUT_DIR="$ROOT_DIR/site/generated/assets/wasm"
TMPDIR="${TMPDIR:-/var/tmp/siteman}"
export TMPDIR
TMP_OUT_DIR="$TMPDIR/infotheory_workspace_wasm_pkg"
# rustc >=1.92 no longer sets this cfg automatically; wasm-bindgen CLI expects
# externref lowering helpers when reference types are enabled.
export CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS="${CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS:---cfg=wbg_reference_types}"
mkdir -p "$TMPDIR" "$OUT_DIR"
rm -rf "$TMP_OUT_DIR"
mkdir -p "$TMP_OUT_DIR"

cd "$CRATE_DIR"

wasm-pack build \
  --target web \
  --release \
  --out-dir "$TMP_OUT_DIR" \
  --out-name infotheory_workspace

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"
cp -R "$TMP_OUT_DIR"/. "$OUT_DIR"/
