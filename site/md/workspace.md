+++
title = "Workspace"
page_title = "InfoTheory - Workspace"
subtitle = "Use a browser-hosted demo of the infotheory library."
header_note = "Uploads and URLs are handled inside your browser session. This demo intentionally exposes only part of the full local feature set."
description = "InfoTheory workspace for practical information theory and AIT: entropy, mutual information, NCD, rate backends, and interactive experimentation in the browser."
formality = "formal"
sidebar = true
sidebar_label = "Workspace"
validation = { require_code_citations = true, require_bibliography_citations = false }

[citations.code.workspace_batch]
label = "Batch JSONL operation dispatch"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/main.rs"
symbol = "process_json_line"

[citations.code.workspace_search]
label = "Search pipeline entrypoint"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/search.rs"
symbol = "run_search"

[citations.code.workspace_aixi]
label = "AIXI CLI mode"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/main.rs"
symbol = "run_aixi_mode"

+++

## Overview

InfoTheory provides fast estimators for entropy, mutual information, compression distances, predictive rate modeling, and Universal AI experimentation.

This workspace lets you experiment in the browser with the subset of features currently exposed by the hosted demo, while keeping inputs local to your browser tab.

## Hosted workspace

[[embed:workspace-app]]

## Included browser tools

The current workspace includes:

- Batch JSONL requests for common metrics.
- A CLI-style runner for entropy, MI, NCD, and related operations.
- Visual editing of mixture specs for the rate-coded backends exposed in this demo.
- Search-pipeline inspection and AIXI evaluation views.

Code references:

- [[code:workspace_batch]]

Code references:

- [[code:workspace_search]]
- [[code:workspace_aixi]]

## Launch the full stack locally

Use the local binary when you want the full local feature set:

```bash
cargo build --release --features cli --bin infotheory
./target/release/infotheory --help
```

For the planner-specific details, see [Agents](./agents.html). For reproduction against external baselines, see [Benchmarks](./benchmarks.html).
