+++
title = "Agents"
page_title = "InfoTheory - Agents"
subtitle = "MC-AIXI and AIQI in the current codebase."
header_note = "Two planner paths, one environment layer, one repo."
description = "InfoTheory agent reference: MC-AIXI, AIQI, environment integration, Nyx VM support, Python parity, and how the current implementation maps to the relevant literature."
formality = "formal"
sidebar = true
sidebar_label = "Agents"
validation = { require_code_citations = true, require_bibliography_citations = true }

[citations.code.run_aixi_mode]
label = "AIXI CLI mode"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/main.rs"
symbol = "run_aixi_mode"

[citations.code.agent_config]
label = "MC-AIXI AgentConfig"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/agent.rs"
symbol = "AgentConfig"

[citations.code.aiqi_config]
label = "AIQI AiqiConfig"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/aiqi.rs"
symbol = "AiqiConfig"

[citations.code.predictor_trait]
label = "Predictor trait"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/model.rs"
symbol = "Predictor"

[citations.code.environment_trait]
label = "Environment trait"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/environment.rs"
symbol = "Environment"

[citations.code.vm_config]
label = "NyxVmConfig"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxVmConfig"

[citations.code.vm_action_filter]
label = "NyxActionFilter"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "src/aixi/vm_nyx.rs"
symbol = "NyxActionFilter"

[citations.code.py_run_agent]
label = "Python MC-AIXI runner"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "infotheory_py/src/lib.rs"
symbol = "run_agent_with_environment"

[citations.code.py_run_aiqi]
label = "Python AIQI runner"
repository = "turtle261/infotheory"
remote = "github"
branch = "python"
permalink_commit = "7ed7fcde3a3d361cc897c8833931ae267c9b36eb"
path = "infotheory_py/src/lib.rs"
symbol = "run_aiqi_with_environment"
+++

## MC-AIXI

The repository implements the classic Monte Carlo AIXI approximation path and exposes it from the same `infotheory aixi <config.json>` entrypoint used by the rest of the agent stack [@veness2011_mcaixi]. In the current codebase, MC-AIXI is the default planner path behind `planner: "mc-aixi"`.

What matters structurally is that the planner is not tied to one single world model. The implementation is built around a shared predictor interface, so CTW/FAC-CTW remain the canonical paper-aligned choices, while other backends can still be plugged in where appropriate.

Code references:

- [[code:run_aixi_mode]]
- [[code:agent_config]]
- [[code:predictor_trait]]

## AIQI

AIQI is present as a first-class planner path, not a note for future work. The implementation follows the model-free H-step return framing from the AIQI paper and validates the paper-critical constraints directly in configuration: `N >= H`, `discount_gamma in (0, 1)`, and `baseline_exploration in (0, 1]` [@kim2026_aiqi].

The paper-faithful path is `algorithm: "ac-ctw"` or `algorithm: "ctw"`. The codebase also extends AIQI to other compatible predictors, while intentionally rejecting ZPAQ-backed strict conditioning.

Code references:

- [[code:aiqi_config]]
- [[code:run_aixi_mode]]

## Shared environment layer

Both planners sit on top of the same environment abstraction. That shared layer matters for benchmarking because it means the same built-in environments can be used while swapping only the planner.

Today the repository includes built-in environments such as coin-flip, Kuhn poker, extended tiger, tic-tac-toe, and biased rock-paper-scissors, with optional Nyx VM-backed environments when the `vm` feature is enabled.

Code references:

- [[code:environment_trait]]
- [[code:vm_config]]
- [[code:vm_action_filter]]

## Python parity

The Python extension crate exposes both agent paths too. That matters for reproducible experiments, quick scripting, and external baseline comparison against older Python implementations such as PyAIXI.

Code references:

- [[code:py_run_agent]]
- [[code:py_run_aiqi]]

For browser-based experimentation on the currently exposed surface, see [Workspace](./index.html).
