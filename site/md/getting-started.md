+++
title = "Getting Started"
page_title = "InfoTheory - Getting Started"
subtitle = "From install to first experiment in minutes."
header_note = "CLI-first design. This UI mirrors common CLI workflows."
description = "Get started with InfoTheory: clone, build, run CLI primitives, use Rust APIs, and configure advanced backends including RWKV and VM-enabled Universal AI Approximation."
formality = "formal"
sidebar = true
sidebar_label = "Getting Started"
validation = { require_code_citations = true, require_bibliography_citations = false }

[citations.code.readme]
label = "Project README (build + usage)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "README.md"
line_start = 1
line_end = 260
fallback_reason = "Repository README is documentation and not symbol-addressable Rust code."

[citations.code.cargo_config]
label = "Build config (.cargo/config.toml)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = ".cargo/config.toml"
line_start = 1
line_end = 80
fallback_reason = "Cargo config is TOML and outside Rust symbol resolution scope."

[citations.code.cargo_workspace]
label = "Cargo workspace (Cargo.toml)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "Cargo.toml"
line_start = 1
line_end = 120
fallback_reason = "Cargo workspace manifest is TOML and line-based in this resolver."

[citations.code.cli_usage]
label = "CLI usage/help text and primitive dispatch"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "print_usage"

[citations.code.lib_surface]
label = "Public Rust API surface (lib.rs)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/lib.rs"
symbol = "set_default_ctx"

[citations.code.rwkv_crate]
label = "RWKV backend module tree"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/backends/rwkvzip/mod.rs"
line_start = 1
line_end = 120
fallback_reason = "Module file has no distinct exported symbol matching historical citation label."

[citations.code.rwkv_model]
label = "RWKV model implementation"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/backends/rwkvzip/rwkv7/model.rs"
symbol = "Model"

[citations.code.rwkv_coder_parse]
label = "RWKV coder parsing"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/backends/mod.rs"
symbol = "parse_rwkv7_coder"

[citations.code.backend_build_ctx]
label = "Compression backend construction"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "build_ctx"

[citations.code.vm_impl]
label = "Nyx VM environment implementation"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxVmEnvironment"

[citations.code.ite_readme]
label = "ite-bench README"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "ite-bench/README.md"
line_start = 1
line_end = 180
fallback_reason = "Markdown documentation citation uses line fallback."

[citations.code.ite_results]
label = "ite-bench results"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "ite-bench/RESULTS.md"
line_start = 1
line_end = 200
fallback_reason = "Results markdown uses line fallback."
+++

## 1. Requirements

The project targets x86_64 and is tested on Linux. It can work on other OSes, but you may need minor configuration.

### Linux

Install Rust via rustup, plus clang++ and lld from your package manager.

### FreeBSD

`pkg install rust`

### OpenBSD

`pkg_add rust`

### NetBSD

`pkg_add rust clang lld` and disable LTO in `.cargo/config.toml`.

If your OS enforces W^X or you are not on x86_64, set `CARGO_FEATURE_NOJIT=1` to disable the ZPAQ JIT. Otherwise NCD can be inaccurate at runtime.

Code references:

- [[code:readme]]
- [[code:cargo_config]]

## 2. Build the CLI

Clone the repo and build the binary:

```bash
git clone --recursive https://github.com/turtle261/infotheory
cd infotheory
cargo build --release
```

The CLI binary will be available at `./target/release/infotheory`.

Code references:

- [[code:cargo_workspace]]

## 3. Basic CLI usage

```bash
# Mutual information with ROSAPlus (order 8)
./target/release/infotheory mi file1.txt file2.txt 8

# NTE using CTW
./target/release/infotheory nte file1.txt file2.txt --rate-backend ctw

# NCD with custom ZPAQ method
./target/release/infotheory ncd file1.txt file2.txt 5

# Mixture rate backend (spec file)
./target/release/infotheory h file1.txt --rate-backend mixture --method mixture.json
```

Inputs are file based, so you can feed any preprocessing pipeline as long as it emits files or byte streams.

External reference: [ROSAPlus](https://github.com/bcml-labs/rosa-plus).

Code references:

- [[code:cli_usage]]

## 4. Use as a Rust library

Add the crate via a path or git dependency:

```toml
[dependencies]
infotheory = { path = "." }
```

```rust
use infotheory::*;

let h = entropy_rate_bytes(data, 8);
set_default_ctx(InfotheoryCtx::new(
    RateBackend::Ctw { depth: 32 },
    CompressionBackend::default()
));
```

For multivariate use cases that need high performance, the Rust API provides the low-level control needed for optimized pipelines.

Code references:

- [[code:lib_surface]]

## 5. Optional components

### [RWKV7](https://arxiv.org/abs/2503.14456)

This repository includes an RWKV7-based backend and model code paths for byte-level inference and compression-oriented usage.

```bash
# Build infotheory release binary
cargo build --release --features cli

# Use RWKV backend via backend configuration path
export RWKV7_MODEL_PATH=./rwkv-model.safetensors
./target/release/infotheory ncd a.bin b.bin --compression-backend rwkv7 --method ac
./target/release/infotheory ncd a.bin b.bin --compression-backend rwkv7 --method rans
```

Code references:

- [[code:rwkv_crate]]
- [[code:rwkv_model]]
- [[code:rwkv_coder_parse]]
- [[code:backend_build_ctx]]

### VM feature (VM-backed AIXI)

Enable with `cargo build --release --features vm` and provide a kernel image and rootfs for Firecracker.

VM mode uses nyx-lite + Firecracker (Linux/KVM) with snapshot-based resets and a shared-memory protocol (OBS/REW/DONE framing). Performance depends on hardware and guest behavior.

Code references:

- [[code:vm_impl]]

### Lean validation (ite-bench)

Run `lake build` and `lake exe runner` inside `./ite-bench` to validate estimators against oracle truths and identities.

Code references:

- [[code:ite_readme]]
- [[code:ite_results]]
