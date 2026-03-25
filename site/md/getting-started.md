+++
title = "Getting Started"
page_title = "InfoTheory - Getting Started"
subtitle = "Build the current codebase, run the CLI, and reach the agent path quickly."
header_note = "These steps match the repository as it exists now."
description = "Getting started with the current InfoTheory repository: build the feature-gated CLI, understand the backend surface, run first metrics, and launch MC-AIXI or AIQI locally."
formality = "formal"
sidebar = true
sidebar_label = "Getting Started"
validation = { require_code_citations = true, require_bibliography_citations = false }

[citations.code.cargo_manifest]
label = "Cargo workspace and feature layout"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "Cargo.toml"
line_start = 1
line_end = 90
fallback_reason = "Cargo workspace metadata is TOML and therefore cited with a line-range fallback."

[citations.code.readme_build]
label = "Build and platform notes"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "README.md"
line_start = 40
line_end = 105
fallback_reason = "Build notes are maintained in the repository README and require line-range fallback."

[citations.code.cli_usage]
label = "CLI usage/help text"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/main.rs"
symbol = "print_usage"

[citations.code.build_ctx]
label = "CLI backend construction"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/main.rs"
symbol = "build_ctx"

[citations.code.python_ext_manifest]
label = "Python extension crate manifest"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "infotheory_py/Cargo.toml"
line_start = 1
line_end = 40
fallback_reason = "Python extension packaging lives in Cargo metadata and is cited via line-range fallback."

[citations.code.python_agent]
label = "Python agent runner"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "infotheory_py/src/lib.rs"
symbol = "run_agent_with_environment"
+++

## 1. Build the CLI first

The `infotheory` binary is feature-gated, so the reliable first build is:

```bash
git clone --recursive https://github.com/turtle261/infotheory
cd infotheory
cargo build --release --features cli --bin infotheory
```

That gives you the current CLI surface under `./target/release/infotheory`.

Code references:

- [[code:cargo_manifest]]
- [[code:readme_build]]

## 2. Understand what ships by default

The crate defaults already include the main backend families, but the CLI itself still needs the `cli` feature. VM-backed environments are a separate optional build because they depend on the Nyx stack and Linux/KVM-oriented infrastructure.

For most documentation and benchmarking work, start with the native CLI build above and only add VM support when you explicitly want Nyx-backed environments.

Code references:

- [[code:cargo_manifest]]

## 3. Run a few primitives

```bash
./target/release/infotheory mi file1.txt file2.txt 8
./target/release/infotheory nte file1.txt file2.txt --rate-backend ctw
./target/release/infotheory ncd a.bin b.bin --compression-backend rate-ac --rate-backend fac-ctw --method 16
```

The CLI can switch backend families without changing the outer command shape. That is the main idea to keep in mind when reading the rest of the docs: most of the tooling is one binary with backend selection rather than many separate tools.

Code references:

- [[code:cli_usage]]
- [[code:build_ctx]]

## 4. Launch the agent path

The agent entrypoint is:

```bash
./target/release/infotheory aixi aixi_confs/ui_coin_flip.json
```

Use `planner: "mc-aixi"` for the tree-search path or `planner: "aiqi"` for the return-prediction path. The same command is used for both.

See [Agents](./agents.html) for the planner-specific details and [Benchmarks](./benchmarks.html) for reproduction against PyAIXI and MC-AIXI C++.

Code references:

- [[code:cli_usage]]

## 5. Python bindings exist too

The repository also ships a Python extension crate. That matters for benchmarking, scripting, and parity checks with external baselines, even if the Rust CLI remains the primary user-facing surface.

Code references:

- [[code:python_ext_manifest]]
- [[code:python_agent]]
