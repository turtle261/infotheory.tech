+++
title = "Library"
page_title = "InfoTheory - Library"
subtitle = "Current primitives, backend families, and agent-adjacent surfaces."
header_note = "This page tracks the repository as it exists now, not the older site wording."
description = "Current InfoTheory library reference: primitives, rate backends, compression backends, MC-AIXI and AIQI integration points, and the relationship between native, Python, and browser-facing surfaces."
formality = "formal"
sidebar = true
sidebar_label = "Library"
validation = { require_code_citations = true, require_bibliography_citations = true }

[citations.code.readme_overview]
label = "Repository overview"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "README.md"
line_start = 1
line_end = 37
fallback_reason = "Repository overview lives in Markdown and is cited with a justified line-range fallback."

[citations.code.rate_backend_enum]
label = "RateBackend enum"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/lib.rs"
symbol = "RateBackend"

[citations.code.compression_backend_enum]
label = "CompressionBackend enum"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/lib.rs"
symbol = "CompressionBackend"

[citations.code.backend_aliases]
label = "Backend alias resolution"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/backends/mod.rs"
symbol = "resolve_rate_backend_name"

[citations.code.ctw_core]
label = "ContextTree"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/backends/ctw.rs"
symbol = "ContextTree"

[citations.code.fac_ctw_core]
label = "FacContextTree"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/backends/ctw.rs"
symbol = "FacContextTree"

[citations.code.mamba_model]
label = "Mamba runtime model"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/backends/mambazip/mamba1/model.rs"
symbol = "Model"

[citations.code.agent_config]
label = "MC-AIXI agent configuration"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/agent.rs"
symbol = "AgentConfig"

[citations.code.aiqi_config]
label = "AIQI configuration"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/aiqi.rs"
symbol = "AiqiConfig"
+++

## Scope

InfoTheory combines general information-theoretic primitives, a shared predictive model class, compression adapters, and two Universal-AI-oriented planners: MC-AIXI and AIQI [@kim2026_aiqi].

Code references:

- [[code:readme_overview]]
- [[code:agent_config]]
- [[code:aiqi_config]]

## Primitives and estimators

The core library exposes entropy, entropy-rate, mutual information, cross-entropy, intrinsic dependence, NED, NTE, and several NCD variants. The implementation is organized around explicit runtime contexts so the same higher-level operations can be driven by different predictive or compression backends.

Code references:

- [[code:rate_backend_enum]]
- [[code:compression_backend_enum]]

## Rate backend families

The central predictive model class is `RateBackend`. Library operations such as entropy-rate estimation, generation, rate-coded compression, and agent planning all consume this same model class. The important `RateBackend` families are:

- ROSA+ for fast sequential estimation.
- CTW and FAC-CTW for Bayesian bit-level modeling and AIXI-compatible world models.
- Match, sparse-match, and PPMD-style byte predictors.
- Mixture, calibrated, and particle-style meta-predictors.
- Mamba and RWKV neural backends for deterministic CPU-oriented byte modeling.
- ZPAQ as a rate model where strict conditioning constraints are not required.

Mamba is not a vague future idea here; the repository already contains a deterministic CPU Mamba-1 runtime and exposes it through the shared backend surface [@gu2023_mamba].

`RateBackend::Mixture` is the ensemble model-class mechanism. It combines a list of `RateBackend` experts into one predictive model. `Bayes`, `Switching`, and `Convex` follow *On Ensemble Techniques for AIXI Approximation* [@veness2012_aixiens]; `FadingBayes`, `Mdl`, and `Neural` are extensions implemented in this repository.

Code references:

- [[code:backend_aliases]]
- [[code:ctw_core]]
- [[code:fac_ctw_core]]
- [[code:mamba_model]]

## Compression backends

Compression is handled separately from prediction. The library supports standalone ZPAQ where enabled, generic rate-coded compression through arithmetic coding or rANS, and RWKV-specific compression wiring in builds that include the RWKV feature set. This separation is what makes the same modeling stack useful for both information estimation and compression-distance workflows.

Code references:

- [[code:compression_backend_enum]]

## Agent-facing configuration

On the agent side, MC-AIXI and AIQI are not separate projects bolted onto the repo. They share the same environment layer, use the same backend abstractions, and are configured from the same codebase.

Both planners can also take a `rate_backend` object using the same `RateBackend` schema and mixture parser as the rest of the repo, including the browser mixture editor. This is how the library's shared model class becomes the planner world model. In practice that means Bayes and Convex mixtures are exposed directly, while Switching uses the fixed-share update from *On Ensemble Techniques for AIXI Approximation* [@veness2012_aixiens] with a constant switch-rate `alpha`; FadingBayes, Mdl, and Neural remain explicit extensions.

For the planner-specific details, see [Agents](./agents.html).

Code references:

- [[code:agent_config]]
- [[code:aiqi_config]]
