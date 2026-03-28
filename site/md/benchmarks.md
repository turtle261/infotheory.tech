+++
title = "Benchmarks"
page_title = "InfoTheory - Benchmarks"
subtitle = "How to reproduce internal and external AIXI comparisons."
header_note = "Benchmark claims should be reproducible before they are persuasive."
description = "Benchmark documentation for InfoTheory: internal AIQI-vs-MC-AIXI harnesses, PyAIXI comparison, reproducible Guix-based competitor runs, and the role of MC-AIXI C++ and PyAIXI as external baselines."
formality = "formal"
sidebar = true
sidebar_label = "Benchmarks"
validation = { require_code_citations = true, require_bibliography_citations = true }

[citations.code.bench_aiqi_vs_aixi]
label = "AIQI vs MC-AIXI harness"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "scripts/bench_aiqi_vs_aixi.sh"
line_start = 1
line_end = 220
fallback_reason = "Benchmark harness is a shell script, so line-range fallback is required."

[citations.code.bench_vs_pyaixi]
label = "MC-AIXI vs PyAIXI harness"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "scripts/bench_aixi_vs_pyaixi.sh"
line_start = 1
line_end = 220
fallback_reason = "Benchmark harness is a shell script, so line-range fallback is required."

[citations.code.bench_competitors_guix]
label = "Reproducible Guix competitor benchmark wrapper"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "scripts/bench_aixi_competitors_guix.sh"
line_start = 1
line_end = 210
fallback_reason = "Reproducible benchmark wrapper is a shell script, so line-range fallback is required."

[citations.code.bench_competitors_runner]
label = "Competitor benchmark runner"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "scripts/bench_aixi_competitors_runner.py"
line_start = 1
line_end = 260
fallback_reason = "Python benchmark runner is cited with a justified line-range fallback."
+++

## External baselines in scope

The current benchmark documentation explicitly tracks two external reference implementations:

- PyAIXI, used as a Python baseline for MC-AIXI-style experiments [@pyaixi_repo].
- The older MC-AIXI C++ codebase, used as a native AC-CTW reference point [@mcaixi_cpp_repo].

Those are baselines, not bundled dependencies. The repository keeps them external and drives them through harness scripts so the comparison remains inspectable instead of silently vendored.

## 1. In-repo AIQI vs MC-AIXI

For quick relative comparisons inside this repository, use:

```bash
scripts/bench_aiqi_vs_aixi.sh
```

This harness is intentionally narrow. It compares the two planners in this repository; it is not a reproduction of *A Model-Free Universal AI* [@kim2026_aiqi] and it is not an external cross-implementation benchmark.

Code references:

- [[code:bench_aiqi_vs_aixi]]

## 2. Compare against PyAIXI

If you already have a PyAIXI clone, run:

```bash
scripts/bench_aixi_vs_pyaixi.sh --pyaixi-root /path/to/pyaixi
```

This script is useful when you want a direct comparison between the current `infotheory` MC-AIXI implementation and PyAIXI without bringing in the full Guix-pinned multi-implementation harness.

Code references:

- [[code:bench_vs_pyaixi]]

## 3. Reproducible multi-implementation runs

For the heavier, more reproducible comparison across:

- `infotheory` Rust CLI,
- `infotheory` Python bindings,
- PyAIXI,
- and MC-AIXI C++,

use the Guix wrapper:

```bash
scripts/bench_aixi_competitors_guix.sh --trials 3 --profile default
```

The script writes plot-ready TSV files under `target/aixi-competitors/<timestamp>/`, records the commands used, and pins the external competitor repositories by commit for the run.

Code references:

- [[code:bench_competitors_guix]]
- [[code:bench_competitors_runner]]

## Comparison notes

The runner distinguishes between the directly comparable AC-CTW path and the repository's FAC-CTW variants. That distinction matters: FAC-CTW is informative and often useful, but it is not a like-for-like drop-in for older AC-CTW reference implementations [@veness2011_mcaixi].

The benchmark runner also normalizes reward reporting for Kuhn Poker because some older implementations print encoded reward symbols rather than native-domain rewards. That normalization step is part of the comparison logic rather than an after-the-fact spreadsheet fix.

Code references:

- [[code:bench_competitors_runner]]
