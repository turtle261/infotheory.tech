+++
title = "Workspace"
page_title = "InfoTheory - Workspace"
subtitle = "Use the infotheory library from your browser. This does not fully encapsulate all functionality of the library"
header_note = "Uploads/URLs are handled inside your web browser, and is not uploaded anywhere. We do not track user activity, nor view, analyze, or otherwise snoop on provided information."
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

This workspace lets you experiment in the browser for the currently exposed surface, while keeping inputs local to your browser tab.

## Hosted workspace

[[embed:workspace-app]]

## Included browser tools

The current workspace includes:

- Batch JSONL requests for common metrics.
- A CLI-style runner for entropy, MI, NCD, and related operations.
- Mixture-spec authoring for the hosted rate-coded path.
- Search-pipeline inspection and AIXI evaluation views.

Code references:

- [[code:workspace_batch]]

Code references:

- [[code:workspace_search]]
- [[code:workspace_aixi]]

## Launch the full stack locally

Use the local binary when you want the complete product surface:

```bash
cargo build --release --features cli --bin infotheory
./target/release/infotheory --help
```

For the planner-specific details, see [Agents](./agents.html). For reproduction against external baselines, see [Benchmarks](./benchmarks.html).
