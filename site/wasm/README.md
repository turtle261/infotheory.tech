# Workspace WASM

This directory contains the real WASM workspace module used by the migrated site.

- Crate: `infotheory_workspace_wasm`
- Dependency: `infotheory` from `https://github.com/turtle261/infotheory` branch `python`
- Build script: `build_workspace_wasm.sh`
- Build output: `site/generated/assets/wasm/`

The module exports `run_operation` and is loaded through declarative page embeds.

Build compatibility note:
- The build script sets `CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS=--cfg=wbg_reference_types` (unless already set) to keep wasm-bindgen reference-types lowering compatible with current rustc target cfg behavior.
