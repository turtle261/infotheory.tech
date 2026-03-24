+++
title = "Workspace"
page_title = "InfoTheory - Practical Information Theory & AIT Toolkit"
subtitle = "Use the infotheory library from your browser. This does not fully encapsulate all functionality of the library"
header_note = "Uploads/URLs are handled inside your web browser, and is not uploaded anywhere. We do not track user activity, nor view, analyze, or otherwise snoop on provided information."
description = "InfoTheory workspace for practical information theory and AIT: entropy, mutual information, NCD, rate backends, and interactive CLI experimentation in the browser."
formality = "formal"
sidebar = true
sidebar_label = "Workspace"
validation = { require_code_citations = true, require_bibliography_citations = false }

[citations.code.batch_dispatch]
label = "Batch JSONL op dispatch (process_json_line)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "process_json_line"

[citations.code.search_impl]
label = "Search implementation (run_search)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/search.rs"
symbol = "run_search"

[citations.code.search_cli]
label = "Search CLI command parsing (search_command)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "search_command"

[citations.code.aixi_mode]
label = "AIXI mode (run_aixi_mode)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "run_aixi_mode"

[citations.code.agent_config]
label = "AgentConfig and world model selection"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/agent.rs"
symbol = "AgentConfig"

[citations.code.builtin_envs]
label = "Built-in environments"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/environment.rs"
symbol = "Environment"

[citations.code.vm_env]
label = "VM-backed environments (nyx-lite)"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxVmEnvironment"

[citations.code.cli_dispatch]
label = "CLI help text + primitive dispatch"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "a32b828b09feb159b3739993bd332a8fa4f28e6c"
path = "src/main.rs"
symbol = "print_usage"
+++

## Overview

InfoTheory provides fast estimators for entropy, mutual information, compression distances, and predictive rate modeling ([ROSAPlus](https://github.com/bcml-labs/rosa-plus), CTW).

This workspace allows you to experiment without downloading anything, as it runs on your browser using WebAssembly!

Welcome! Get to experimenting, or read more if you prefer via the sidebar.

## Workspace

Use the workspace tabs to run Batch JSONL, inspect the search pipeline setup, review AIXI snapshots, and run CLI primitives.

[[embed:workspace-app]]

The hosted workspace keeps all inputs in-browser and does not upload your data.

## Code References

### Batch JSONL

Code references:

- [[code:batch_dispatch]]

### Search

Code references:

- [[code:search_impl]]
- [[code:search_cli]]

### AIXI

Code references:

- [[code:aixi_mode]]
- [[code:agent_config]]
- [[code:builtin_envs]]
- [[code:vm_env]]

### CLI Runner

Code references:

- [[code:cli_dispatch]]
