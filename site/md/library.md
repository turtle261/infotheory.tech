+++
title = "Library"
page_title = "InfoTheory Library - Primitives, Backends, Environments"
subtitle = "Primitives, backends, and environments designed for researchers."
header_note = "All outputs come from a single CLI binary. Consistent, reproducible, scriptable."
description = "InfoTheory library reference for entropy, mutual information, NCD, CTW/FAC-CTW/ZPAQ/RWKV backends, and AIXI environment capabilities."
formality = "formal"
sidebar = true
sidebar_label = "Library"
validation = { require_code_citations = true, require_bibliography_citations = false }

[citations.code.cli_dispatch]
label = "CLI primitive dispatch and help text"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "print_usage"

[citations.code.rust_api]
label = "Public Rust API surface (lib.rs)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/lib.rs"
symbol = "set_default_ctx"

[citations.code.ctw_core]
label = "CTW core (ContextTree)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/backends/ctw.rs"
symbol = "ContextTree"

[citations.code.fac_ctw_core]
label = "FAC-CTW core (FacContextTree)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/backends/ctw.rs"
symbol = "FacContextTree"

[citations.code.predictor_trait]
label = "Predictor trait and AIXI world models"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/model.rs"
symbol = "Predictor"

[citations.code.ncd_variants]
label = "NCD variants (Vitanyi/Symmetric/Conservative)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/lib.rs"
symbol = "NcdVariant"

[citations.code.cargo_features]
label = "Cargo features and backend wiring"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "Cargo.toml"
line_start = 21
line_end = 41
fallback_reason = "TOML dependency/features declarations are not symbol-resolvable Rust items."

[citations.code.rwkv_model]
label = "RWKV7 model implementation"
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

[citations.code.build_ctx]
label = "CLI backend construction (build_ctx)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "build_ctx"

[citations.code.batch_dispatch]
label = "Batch JSONL parser and op dispatch (process_json_line)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "process_json_line"

[citations.code.ite_bench_readme]
label = "ite-bench README"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "ite-bench/README.md"
line_start = 1
line_end = 120
fallback_reason = "Markdown documentation has no Rust symbol table; line-range fallback is required."

[citations.code.ite_bench_results]
label = "ite-bench results"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "ite-bench/RESULTS.md"
line_start = 1
line_end = 200
fallback_reason = "Markdown results file is non-symbolic documentation content."

[citations.code.ite_runner]
label = "Runner implementation (Runner.lean)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "ite-bench/src/Runner.lean"
line_start = 1
line_end = 220
fallback_reason = "Lean code is outside Rust symbol parsing scope in current citation resolver."

[citations.code.aixi_mode]
label = "AIXI CLI mode and config parsing (run_aixi_mode)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "run_aixi_mode"

[citations.code.agent_config]
label = "AgentConfig and agent loop interface"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/agent.rs"
symbol = "AgentConfig"

[citations.code.backend_selection]
label = "Backend selection and runtime context construction"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "build_ctx"

[citations.code.builtin_envs]
label = "Built-in environments"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/environment.rs"
symbol = "Environment"

[citations.code.vm_config]
label = "VM environment config (NyxVmConfig)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxVmConfig"

[citations.code.vm_obs_modes]
label = "VM observation modes"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxObservationStreamMode"

[citations.code.vm_reward]
label = "VM reward policies and shaping"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxRewardPolicy"

[citations.code.vm_action_source]
label = "VM action sources (literal/fuzz)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxActionSource"

[citations.code.vm_action_filter]
label = "Information-theoretic action filtering"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxActionFilter"
+++

## Core primitives

### AIXI Approximation

[MC-AIXI](https://arxiv.org/abs/0909.0801) with any library supported Rate Backend (See Predictive Backends Below), including FAC-CTW. We include a programmable environment API, both natively, and with a secure, highly performant Virtual Machine Environment, so you can set up a custom environment in an OS (i.e. Linux), with whatever program(s) you like, without bottlenecking performance. This allows direct application to security, testing, and experimental usecases, without expensive hardware.

### Entropy and rates

H, entropy rate, joint/conditional entropy, and cross-entropy. You can compute marginal estimates (order 0) or sequential estimates with a Markov order.

### Dependence and distance

Mutual information, intrinsic dependence, normalized entropy distance, and normalized compression distance (Vitanyi).

### Divergences

KL, Jensen-Shannon, total variation, and normalized Hellinger for discrete distributions.

### Transform effort

Normalized Transform Effort (NTE) and Resistance to Transformation for structure under noise or perturbation.

Code references:

- [[code:cli_dispatch]]
- [[code:rust_api]]

## Predictive backends

### [ROSAPlus](https://github.com/bcml-labs/rosa-plus)

Rapid Online Suffix Automaton with Witten-Bell smoothing. Default for entropy rate. Designed for fast online learning with memory tuning and disk caching.

### CTW / AC-CTW

Context Tree Weighting with KT-estimator. The CLI accepts `ctw` and the alias `ac-ctw` for action-conditional CTW when used in agent contexts.

### FAC-CTW

Factorized action-conditional CTW. Uses one context tree per percept bit with a shared history buffer, allowing action/percept conditioning without duplicating histories.

### [RWKV7](https://arxiv.org/abs/2503.14456)

InfoTheory includes an RWKV7 backend implementation in `src/backends/rwkvzip` on branch `python`. Inference is available and can be used as an optional rate backend / world model for MC-AIXI.

RWKV7 can also be selected as a compression backend path through CLI backend construction and coder parsing.

### ZPAQ

Compression-based distance estimates with conservative variants for stability. ZPAQ is now also available as a rate backend (streaming for standard levels, batch for arbitrary methods), in addition to NCD. [ZPAQ is a very powerful, configurable compressor.](https://mattmahoney.net/dc/zpaq.html) ZPAQ grants you fine tuned compression algorithm control.

### Rate mixtures

Mix any supported rate models using Bayes, fading Bayes, switching, or MDL. The CLI accepts `--rate-backend mixture` with `--method` pointing to a JSON mixture spec. Mixtures can be nested to build hierarchical ensembles.

Code references:

- [[code:ctw_core]]
- [[code:fac_ctw_core]]
- [[code:predictor_trait]]
- [[code:ncd_variants]]
- [[code:cargo_features]]
- [[code:rwkv_model]]
- [[code:rwkv_coder_parse]]
- [[code:build_ctx]]

## Bivariate by default, multivariate by batch

The CLI primitives operate on one or two inputs (bivariate). For multivariate analyses, use Batch JSONL to run many operations with different parameters in a single request. This makes the CLI usable as a kernel: you can run several different operations at once and receive structured results together.

```json
{"op":"metrics","text":"hello world","max_order":8}
{"op":"cross_entropy","text_x":"0101010101","text_y":"0011001100","max_order":8}
{"op":"ncd","text1":"aaaaaa","text2":"aaabaa","method":"5","variant":"vitanyi"}
```

```json
{"h0":2.845351,"h_rate":1.831446,"id":0.356338,"len":11}
{"cross_entropy":2.369176}
{"ncd":0.009524}
```

For specialized multivariate pipelines, the Rust API is the intended path: an optimized high-level multivariate implementation cannot be universally fast, so the library exposes low-level hooks for manual performance tuning.

Code references:

- [[code:batch_dispatch]]

## Validation via Lean testing (ite-bench)

The Lean 4 benchmark runner in `./ite-bench` validates estimators against oracle truths and formal properties. It generates synthetic data, runs the Rust estimators, and checks identities and inequalities such as non-negativity and bounds.

### Validated quantities

Shannon entropy, mutual information, KL divergence, JS divergence, conditional entropy, joint entropy, and cross-entropy.

### Methodology

Lean generates oracle distributions (uniform, independent, etc.), the Rust CLI computes estimates, and tolerances and identities are verified automatically.

Code references:

- [[code:ite_bench_readme]]
- [[code:ite_bench_results]]
- [[code:ite_runner]]

## AIXI capability (agent + environments)

### MC-AIXI planning

The agent is a full MC-AIXI implementation with MCTS planning. It simulates rollouts against an internal world model, supports configurable horizon, discounting, and exploration/exploitation ratio, and can run separate learn/eval phases.

### World models (rate backends)

The AIXI world model is backend-agnostic: use FAC-CTW (default), AC-CTW (single-tree), [ROSAPlus](https://github.com/bcml-labs/rosa-plus), or RWKV7. FAC-CTW is recommended for action-conditional modeling. RWKV7 uses a provided model path for deep sequence prediction.

### Observation and reward encoding

Configurable observation bits, reward bits, and stream length. Observation keying supports full-stream or reduced-key modes (first/last/hash) for tree branching. Reward encoding supports offsets for signed ranges, with validation of bounds.

### Built-in environments

Standard environments include coin flip, CTW test, extended tiger, tic-tac-toe, biased rock-paper-scissors, and Kuhn poker. Each environment exposes bit-widths, rewards, and action space for correct agent configuration.

### VM-backed environments (nyx-lite)

The VM mode uses Firecracker with nyx-lite snapshotting for high-frequency resets (Linux/KVM; performance depends on hardware and guest behavior). Communication is over shared memory plus hypercalls, with a structured wire protocol (OBS/REW/DONE framing) and optional serial output. It supports output hashing, raw output streams, or shared memory observations.

### Action sources and filtering

Actions can be literal payloads or fuzz-mutated sequences. Optional action filters allow information-theoretic constraints (entropy thresholds, intrinsic dependence, novelty vs prior) and reject rewards for filtered actions.

### Rewards, shaping, and traces

Rewards can come from guest responses, pattern matching, or custom callbacks. Optional shaping includes entropy reduction vs baseline or trace-entropy scaling. Trace collection supports shared-memory tracing with configurable limits.

### Security and features

Securely design AIXI experiments on real, already existing program via a VM environment. VM environments require the `vm` feature and provide a sandboxed execution model (Firecracker + KVM via nyx-lite). Firecracker largely works with Linux guests but may work for others.

Code references:

- [[code:aixi_mode]]
- [[code:agent_config]]
- [[code:backend_selection]]
- [[code:builtin_envs]]
- [[code:vm_config]]
- [[code:vm_obs_modes]]
- [[code:vm_reward]]
- [[code:vm_action_source]]
- [[code:vm_action_filter]]

## Data ingestion and preprocessing

The CLI accepts text, uploads, and URLs, and all operations ultimately work on files. That means any preprocessing you want can be done upstream, as long as it can be represented in a file or byte stream. This keeps the system compatible with existing ETL pipelines and custom encodings.
