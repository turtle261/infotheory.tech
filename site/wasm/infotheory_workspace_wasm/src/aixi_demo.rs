use infotheory::RateBackend;
use infotheory::aixi::agent::{Agent, AgentConfig};
use infotheory::aixi::aiqi::{AiqiAgent, AiqiConfig};
use infotheory::aixi::common::{ObservationKeyMode, PerceptVal, RandomGenerator, Reward};
use infotheory::aixi::environment::{
    BiasedRockPaperScissor, CoinFlip, Environment, ExtendedTiger, KuhnPoker, TicTacToe,
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::Arc;

const EXPLORATION_SALT: u64 = 0x4558_504C_4F52_455F;

thread_local! {
    static DEMO_SESSIONS: RefCell<HashMap<u32, DemoSession>> = RefCell::new(HashMap::new());
    static NEXT_SESSION_ID: RefCell<u32> = const { RefCell::new(1) };
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct AixiDemoStartRequest {
    pub planner: Option<String>,
    pub environment: Option<String>,
    pub algorithm: Option<String>,
    pub ct_depth: Option<usize>,
    pub agent_horizon: Option<usize>,
    pub num_simulations: Option<usize>,
    pub exploration_exploitation_ratio: Option<f64>,
    pub explore_epsilon: Option<f64>,
    pub explore_gamma: Option<f64>,
    pub learn_cycles: Option<usize>,
    pub eval_cycles: Option<usize>,
    pub discount_gamma: Option<f64>,
    pub random_seed: Option<u64>,
    pub planner_seed: Option<u64>,
    pub environment_seed: Option<u64>,
    pub baseline_exploration: Option<f64>,
    pub return_horizon: Option<usize>,
    pub return_bins: Option<usize>,
    pub augmentation_period: Option<usize>,
    pub history_prune_keep_steps: Option<usize>,
    pub observation_key_mode: Option<String>,
    pub coin_flip_probability: Option<f64>,
    pub rosa_max_order: Option<i64>,
    pub model_method: Option<String>,
    pub mixture_spec: Option<crate::MixtureSpecRequest>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct AixiDemoStepRequest {
    pub session_id: u32,
    pub max_cycles: Option<usize>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct AixiDemoSessionRequest {
    pub session_id: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum DemoPlannerKind {
    McAixi,
    Aiqi,
}

impl DemoPlannerKind {
    fn id(self) -> &'static str {
        match self {
            Self::McAixi => "mc-aixi",
            Self::Aiqi => "aiqi",
        }
    }

    fn label(self) -> &'static str {
        match self {
            Self::McAixi => "MC-AIXI",
            Self::Aiqi => "AIQI",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum DemoEnvironmentKind {
    CoinFlip,
    BiasedRockPaperScissor,
    KuhnPoker,
    TicTacToe,
    ExtendedTiger,
}

impl DemoEnvironmentKind {
    fn id(self) -> &'static str {
        match self {
            Self::CoinFlip => "coin-flip",
            Self::BiasedRockPaperScissor => "biased-rock-paper-scissor",
            Self::KuhnPoker => "kuhn-poker",
            Self::TicTacToe => "tictactoe",
            Self::ExtendedTiger => "extended-tiger",
        }
    }

    fn label(self) -> &'static str {
        match self {
            Self::CoinFlip => "Coin Flip",
            Self::BiasedRockPaperScissor => "Biased Rock Paper Scissors",
            Self::KuhnPoker => "Kuhn Poker",
            Self::TicTacToe => "Tic-Tac-Toe",
            Self::ExtendedTiger => "Extended Tiger",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum DemoPhase {
    Learn,
    Eval,
    Done,
}

impl DemoPhase {
    fn id(self) -> &'static str {
        match self {
            Self::Learn => "learn",
            Self::Eval => "eval",
            Self::Done => "done",
        }
    }

    fn label(self) -> &'static str {
        match self {
            Self::Learn => "Learn",
            Self::Eval => "Eval",
            Self::Done => "Done",
        }
    }
}

#[derive(Clone)]
struct DemoNormalizedConfig {
    planner: DemoPlannerKind,
    environment: DemoEnvironmentKind,
    algorithm: String,
    rate_backend: Option<RateBackend>,
    ct_depth: usize,
    agent_horizon: usize,
    num_simulations: usize,
    exploration_exploitation_ratio: f64,
    explore_epsilon: f64,
    explore_gamma: f64,
    learn_cycles: usize,
    eval_cycles: usize,
    discount_gamma: f64,
    random_seed: Option<u64>,
    planner_seed: Option<u64>,
    environment_seed: Option<u64>,
    baseline_exploration: f64,
    return_horizon: usize,
    return_bins: usize,
    augmentation_period: usize,
    history_prune_keep_steps: Option<usize>,
    observation_key_mode: ObservationKeyMode,
    coin_flip_probability: f64,
    rosa_max_order: Option<i64>,
    model_method: Option<String>,
    mixture_kind: Option<String>,
    mixture_schedule: Option<String>,
    mixture_expert_count: Option<usize>,
    observation_bits: usize,
    observation_stream_len: usize,
    reward_bits: usize,
    reward_offset: Reward,
    agent_actions: usize,
    min_reward: Reward,
    max_reward: Reward,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoEnvironmentInfo {
    id: String,
    label: String,
    description: String,
    observation_bits: usize,
    observation_stream_len: usize,
    reward_bits: usize,
    reward_offset: Reward,
    agent_actions: usize,
    min_reward: Reward,
    max_reward: Reward,
    action_labels: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoResolvedConfigResponse {
    planner: String,
    planner_label: String,
    algorithm: String,
    environment: String,
    environment_label: String,
    ct_depth: usize,
    learn_cycles: usize,
    eval_cycles: usize,
    discount_gamma: f64,
    explore_epsilon: f64,
    explore_gamma: f64,
    random_seed: Option<u64>,
    planner_seed: Option<u64>,
    environment_seed: Option<u64>,
    observation_bits: usize,
    observation_stream_len: usize,
    reward_bits: usize,
    reward_offset: Reward,
    agent_actions: usize,
    min_reward: Reward,
    max_reward: Reward,
    observation_key_mode: String,
    coin_flip_probability: Option<f64>,
    rosa_max_order: Option<i64>,
    model_method: Option<String>,
    mixture_kind: Option<String>,
    mixture_schedule: Option<String>,
    mixture_expert_count: Option<usize>,
    agent_horizon: Option<usize>,
    num_simulations: Option<usize>,
    exploration_exploitation_ratio: Option<f64>,
    baseline_exploration: Option<f64>,
    return_horizon: Option<usize>,
    return_bins: Option<usize>,
    augmentation_period: Option<usize>,
    history_prune_keep_steps: Option<usize>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoProgressResponse {
    phase: String,
    phase_label: String,
    learn_completed: usize,
    learn_cycles: usize,
    eval_completed: usize,
    eval_cycles: usize,
    total_completed: usize,
    total_cycles: usize,
    percent_complete: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoStatsResponse {
    total_reward: Reward,
    learn_total_reward: Reward,
    eval_total_reward: Reward,
    eval_average_reward: Option<f64>,
    current_observation: Vec<PerceptVal>,
    current_observation_label: String,
    current_reward: Reward,
    last_action: Option<u64>,
    last_action_label: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoTraceStep {
    cycle: usize,
    phase: String,
    phase_step: usize,
    action: u64,
    action_label: String,
    observation_before: Vec<PerceptVal>,
    observation_before_label: String,
    reward_before: Reward,
    observation_after: Vec<PerceptVal>,
    observation_after_label: String,
    reward_after: Reward,
    cumulative_reward: Reward,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoStatusResponse {
    ok: bool,
    op: String,
    session_id: u32,
    done: bool,
    planner: String,
    planner_label: String,
    environment: DemoEnvironmentInfo,
    config: DemoResolvedConfigResponse,
    progress: DemoProgressResponse,
    stats: DemoStatsResponse,
    trace_len: usize,
    new_steps: Vec<DemoTraceStep>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "snake_case")]
struct DemoDestroyResponse {
    ok: bool,
    op: String,
    session_id: u32,
}

enum DemoSession {
    McAixi(McAixiSession),
    Aiqi(AiqiSession),
}

struct McAixiSession {
    config: DemoNormalizedConfig,
    config_response: DemoResolvedConfigResponse,
    environment_info: DemoEnvironmentInfo,
    env: Box<dyn Environment>,
    agent: Agent,
    explore_rng: RandomGenerator,
    prev_action: u64,
    obs_stream: Vec<PerceptVal>,
    reward: Reward,
    learn_completed: usize,
    eval_completed: usize,
    learn_total_reward: Reward,
    eval_total_reward: Reward,
    trace: Vec<DemoTraceStep>,
}

struct AiqiSession {
    config: DemoNormalizedConfig,
    config_response: DemoResolvedConfigResponse,
    environment_info: DemoEnvironmentInfo,
    env: Box<dyn Environment>,
    agent: AiqiAgent,
    last_action: Option<u64>,
    obs_stream: Vec<PerceptVal>,
    reward: Reward,
    learn_completed: usize,
    eval_completed: usize,
    learn_total_reward: Reward,
    eval_total_reward: Reward,
    trace: Vec<DemoTraceStep>,
}

impl DemoSession {
    fn from_request(req: AixiDemoStartRequest) -> Result<Self, String> {
        let config = DemoNormalizedConfig::from_request(req)?;
        match config.planner {
            DemoPlannerKind::McAixi => McAixiSession::new(config).map(Self::McAixi),
            DemoPlannerKind::Aiqi => AiqiSession::new(config).map(Self::Aiqi),
        }
    }

    fn current_phase(&self) -> DemoPhase {
        match self {
            Self::McAixi(session) => session.current_phase(),
            Self::Aiqi(session) => session.current_phase(),
        }
    }

    fn step(&mut self, max_cycles: usize) -> Result<Vec<DemoTraceStep>, String> {
        match self {
            Self::McAixi(session) => session.step(max_cycles),
            Self::Aiqi(session) => session.step(max_cycles),
        }
    }

    fn trace_len(&self) -> usize {
        match self {
            Self::McAixi(session) => session.trace.len(),
            Self::Aiqi(session) => session.trace.len(),
        }
    }

    fn environment_info(&self) -> &DemoEnvironmentInfo {
        match self {
            Self::McAixi(session) => &session.environment_info,
            Self::Aiqi(session) => &session.environment_info,
        }
    }

    fn config_response(&self) -> &DemoResolvedConfigResponse {
        match self {
            Self::McAixi(session) => &session.config_response,
            Self::Aiqi(session) => &session.config_response,
        }
    }

    fn planner(&self) -> DemoPlannerKind {
        match self {
            Self::McAixi(session) => session.config.planner,
            Self::Aiqi(session) => session.config.planner,
        }
    }

    fn progress(&self) -> DemoProgressResponse {
        match self {
            Self::McAixi(session) => session.progress(),
            Self::Aiqi(session) => session.progress(),
        }
    }

    fn stats(&self) -> DemoStatsResponse {
        match self {
            Self::McAixi(session) => session.stats(),
            Self::Aiqi(session) => session.stats(),
        }
    }

    fn snapshot_response(
        &self,
        session_id: u32,
        op: &str,
        new_steps: Vec<DemoTraceStep>,
    ) -> DemoStatusResponse {
        DemoStatusResponse {
            ok: true,
            op: op.to_string(),
            session_id,
            done: matches!(self.current_phase(), DemoPhase::Done),
            planner: self.planner().id().to_string(),
            planner_label: self.planner().label().to_string(),
            environment: self.environment_info().clone(),
            config: self.config_response().clone(),
            progress: self.progress(),
            stats: self.stats(),
            trace_len: self.trace_len(),
            new_steps,
        }
    }
}

impl DemoNormalizedConfig {
    fn from_request(req: AixiDemoStartRequest) -> Result<Self, String> {
        let planner = parse_planner(req.planner.as_deref())?;
        let environment = parse_environment(req.environment.as_deref())?;
        let algorithm = normalize_algorithm(req.algorithm.as_deref())?;
        let parsed_mixture = req
            .mixture_spec
            .as_ref()
            .map(crate::parse_mixture_spec_request)
            .transpose()?;
        let model_method = match algorithm.as_str() {
            "rwkv" => Some(crate::hosted_rwkv_method(req.model_method.as_deref())?),
            "mamba" => Some(crate::hosted_mamba_method(req.model_method.as_deref())?),
            _ => None,
        };
        let (rate_backend, mixture_kind, mixture_schedule, mixture_expert_count) = if algorithm
            == "mixture"
        {
            let spec = parsed_mixture.ok_or_else(|| {
                "algorithm 'mixture' requires 'mixture_spec' in the start request".to_string()
            })?;
            let kind = mixture_kind_name(spec.kind).to_string();
            let schedule = mixture_schedule_name(spec.schedule).to_string();
            let expert_count = spec.experts.len();
            (
                Some(RateBackend::Mixture {
                    spec: Arc::new(spec),
                }),
                Some(kind),
                Some(schedule),
                Some(expert_count),
            )
        } else {
            if parsed_mixture.is_some() {
                return Err(
                    "mixture_spec is only supported when algorithm is set to 'mixture'".to_string(),
                );
            }
            (None, None, None, None)
        };
        let coin_flip_probability = req.coin_flip_probability.unwrap_or(0.9);
        if !(0.0 < coin_flip_probability && coin_flip_probability < 1.0) {
            return Err("coin_flip_probability must be in (0, 1)".to_string());
        }

        let environment_seed = req.environment_seed.or(req.random_seed);
        let mut env = create_environment(environment, coin_flip_probability, environment_seed);
        let obs_stream = env.drain_observations();
        let observation_stream_len = obs_stream.len().max(1);
        let observation_bits = env.get_observation_bits();
        let reward_bits = env.get_reward_bits();
        let agent_actions = env.get_num_actions();
        let min_reward = env.min_reward();
        let max_reward = env.max_reward();
        let reward_offset = (-min_reward).max(0);

        let ct_depth = req.ct_depth.unwrap_or(match planner {
            DemoPlannerKind::McAixi => 20,
            DemoPlannerKind::Aiqi => 18,
        });
        if ct_depth == 0 {
            return Err("ct_depth must be >= 1".to_string());
        }

        let learn_cycles = req.learn_cycles.unwrap_or(match (planner, environment) {
            (DemoPlannerKind::McAixi, DemoEnvironmentKind::CoinFlip) => 800,
            (DemoPlannerKind::McAixi, DemoEnvironmentKind::BiasedRockPaperScissor) => 1200,
            (DemoPlannerKind::McAixi, DemoEnvironmentKind::KuhnPoker) => 1500,
            (DemoPlannerKind::McAixi, DemoEnvironmentKind::TicTacToe) => 350,
            (DemoPlannerKind::McAixi, DemoEnvironmentKind::ExtendedTiger) => 600,
            (DemoPlannerKind::Aiqi, DemoEnvironmentKind::CoinFlip) => 900,
            (DemoPlannerKind::Aiqi, DemoEnvironmentKind::BiasedRockPaperScissor) => 1200,
            (DemoPlannerKind::Aiqi, DemoEnvironmentKind::KuhnPoker) => 1400,
            (DemoPlannerKind::Aiqi, DemoEnvironmentKind::TicTacToe) => 400,
            (DemoPlannerKind::Aiqi, DemoEnvironmentKind::ExtendedTiger) => 700,
        });
        let eval_cycles = req.eval_cycles.unwrap_or(match environment {
            DemoEnvironmentKind::TicTacToe => 80,
            DemoEnvironmentKind::KuhnPoker => 180,
            _ => 160,
        });

        let discount_gamma = req.discount_gamma.unwrap_or(match planner {
            DemoPlannerKind::McAixi => 1.0,
            DemoPlannerKind::Aiqi => 0.99,
        });
        if !(0.0..=1.0).contains(&discount_gamma) {
            return Err("discount_gamma must be in [0, 1]".to_string());
        }
        if planner == DemoPlannerKind::Aiqi && !(0.0 < discount_gamma && discount_gamma < 1.0) {
            return Err("AIQI requires discount_gamma in (0, 1)".to_string());
        }

        let explore_epsilon = req.explore_epsilon.unwrap_or(match planner {
            DemoPlannerKind::McAixi => 0.995,
            DemoPlannerKind::Aiqi => 0.95,
        });
        if explore_epsilon < 0.0 {
            return Err("explore_epsilon must be >= 0".to_string());
        }

        let explore_gamma = req.explore_gamma.unwrap_or(match planner {
            DemoPlannerKind::McAixi => 0.999,
            DemoPlannerKind::Aiqi => 0.999,
        });
        if !(0.0..=1.0).contains(&explore_gamma) {
            return Err("explore_gamma must be in [0, 1]".to_string());
        }

        let observation_key_mode =
            parse_observation_key_mode(req.observation_key_mode.as_deref().unwrap_or("full"));

        let config = Self {
            planner,
            environment,
            algorithm,
            rate_backend,
            ct_depth,
            agent_horizon: req.agent_horizon.unwrap_or(match environment {
                DemoEnvironmentKind::TicTacToe => 2,
                DemoEnvironmentKind::KuhnPoker => 2,
                DemoEnvironmentKind::ExtendedTiger => 4,
                DemoEnvironmentKind::CoinFlip => 2,
                DemoEnvironmentKind::BiasedRockPaperScissor => 4,
            }),
            num_simulations: req.num_simulations.unwrap_or(match environment {
                DemoEnvironmentKind::TicTacToe => 80,
                DemoEnvironmentKind::KuhnPoker => 180,
                DemoEnvironmentKind::ExtendedTiger => 120,
                DemoEnvironmentKind::CoinFlip => 96,
                DemoEnvironmentKind::BiasedRockPaperScissor => 120,
            }),
            exploration_exploitation_ratio: req.exploration_exploitation_ratio.unwrap_or(
                match environment {
                    DemoEnvironmentKind::CoinFlip => 1.0,
                    DemoEnvironmentKind::BiasedRockPaperScissor => 0.6,
                    DemoEnvironmentKind::KuhnPoker => 1.4,
                    DemoEnvironmentKind::TicTacToe => 1.1,
                    DemoEnvironmentKind::ExtendedTiger => 1.2,
                },
            ),
            explore_epsilon,
            explore_gamma,
            learn_cycles,
            eval_cycles,
            discount_gamma,
            random_seed: req.random_seed,
            planner_seed: req.planner_seed.or(req.random_seed),
            environment_seed,
            baseline_exploration: req.baseline_exploration.unwrap_or(0.01),
            return_horizon: req.return_horizon.unwrap_or(match environment {
                DemoEnvironmentKind::CoinFlip => 2,
                DemoEnvironmentKind::BiasedRockPaperScissor => 3,
                DemoEnvironmentKind::KuhnPoker => 2,
                DemoEnvironmentKind::TicTacToe => 2,
                DemoEnvironmentKind::ExtendedTiger => 3,
            }),
            return_bins: req.return_bins.unwrap_or(match environment {
                DemoEnvironmentKind::CoinFlip => 8,
                DemoEnvironmentKind::BiasedRockPaperScissor => 12,
                DemoEnvironmentKind::KuhnPoker => 16,
                DemoEnvironmentKind::TicTacToe => 16,
                DemoEnvironmentKind::ExtendedTiger => 32,
            }),
            augmentation_period: req.augmentation_period.unwrap_or(match environment {
                DemoEnvironmentKind::CoinFlip => 2,
                DemoEnvironmentKind::BiasedRockPaperScissor => 3,
                DemoEnvironmentKind::KuhnPoker => 2,
                DemoEnvironmentKind::TicTacToe => 2,
                DemoEnvironmentKind::ExtendedTiger => 3,
            }),
            history_prune_keep_steps: req.history_prune_keep_steps,
            observation_key_mode,
            coin_flip_probability,
            rosa_max_order: req.rosa_max_order.or(Some(20)),
            model_method,
            mixture_kind,
            mixture_schedule,
            mixture_expert_count,
            observation_bits,
            observation_stream_len,
            reward_bits,
            reward_offset,
            agent_actions,
            min_reward,
            max_reward,
        };

        if config.learn_cycles == 0 && config.eval_cycles == 0 {
            return Err("at least one of learn_cycles or eval_cycles must be > 0".to_string());
        }
        if config.agent_horizon == 0 {
            return Err("agent_horizon must be >= 1".to_string());
        }
        if config.num_simulations == 0 && config.planner == DemoPlannerKind::McAixi {
            return Err("num_simulations must be >= 1".to_string());
        }
        if config.exploration_exploitation_ratio <= 0.0 && config.planner == DemoPlannerKind::McAixi
        {
            return Err("exploration_exploitation_ratio must be > 0".to_string());
        }
        if config.return_horizon == 0 && config.planner == DemoPlannerKind::Aiqi {
            return Err("return_horizon must be >= 1".to_string());
        }
        if config.return_bins == 0 && config.planner == DemoPlannerKind::Aiqi {
            return Err("return_bins must be >= 1".to_string());
        }
        if config.augmentation_period < config.return_horizon
            && config.planner == DemoPlannerKind::Aiqi
        {
            return Err("augmentation_period must be >= return_horizon".to_string());
        }
        if !(0.0 < config.baseline_exploration && config.baseline_exploration <= 1.0)
            && config.planner == DemoPlannerKind::Aiqi
        {
            return Err("baseline_exploration must be in (0, 1] for AIQI".to_string());
        }

        Ok(config)
    }

    fn environment_info(&self) -> DemoEnvironmentInfo {
        DemoEnvironmentInfo {
            id: self.environment.id().to_string(),
            label: self.environment.label().to_string(),
            description: environment_description(self.environment, self.coin_flip_probability),
            observation_bits: self.observation_bits,
            observation_stream_len: self.observation_stream_len,
            reward_bits: self.reward_bits,
            reward_offset: self.reward_offset,
            agent_actions: self.agent_actions,
            min_reward: self.min_reward,
            max_reward: self.max_reward,
            action_labels: action_label_list(self.environment),
        }
    }

    fn response_config(&self) -> DemoResolvedConfigResponse {
        DemoResolvedConfigResponse {
            planner: self.planner.id().to_string(),
            planner_label: self.planner.label().to_string(),
            algorithm: self.algorithm.clone(),
            environment: self.environment.id().to_string(),
            environment_label: self.environment.label().to_string(),
            ct_depth: self.ct_depth,
            learn_cycles: self.learn_cycles,
            eval_cycles: self.eval_cycles,
            discount_gamma: self.discount_gamma,
            explore_epsilon: self.explore_epsilon,
            explore_gamma: self.explore_gamma,
            random_seed: self.random_seed,
            planner_seed: self.planner_seed,
            environment_seed: self.environment_seed,
            observation_bits: self.observation_bits,
            observation_stream_len: self.observation_stream_len,
            reward_bits: self.reward_bits,
            reward_offset: self.reward_offset,
            agent_actions: self.agent_actions,
            min_reward: self.min_reward,
            max_reward: self.max_reward,
            observation_key_mode: observation_key_mode_name(self.observation_key_mode).to_string(),
            coin_flip_probability: if matches!(self.environment, DemoEnvironmentKind::CoinFlip) {
                Some(self.coin_flip_probability)
            } else {
                None
            },
            rosa_max_order: if self.algorithm == "rosa" {
                self.rosa_max_order
            } else {
                None
            },
            model_method: self.model_method.clone(),
            mixture_kind: self.mixture_kind.clone(),
            mixture_schedule: self.mixture_schedule.clone(),
            mixture_expert_count: self.mixture_expert_count,
            agent_horizon: if self.planner == DemoPlannerKind::McAixi {
                Some(self.agent_horizon)
            } else {
                None
            },
            num_simulations: if self.planner == DemoPlannerKind::McAixi {
                Some(self.num_simulations)
            } else {
                None
            },
            exploration_exploitation_ratio: if self.planner == DemoPlannerKind::McAixi {
                Some(self.exploration_exploitation_ratio)
            } else {
                None
            },
            baseline_exploration: if self.planner == DemoPlannerKind::Aiqi {
                Some(self.baseline_exploration)
            } else {
                None
            },
            return_horizon: if self.planner == DemoPlannerKind::Aiqi {
                Some(self.return_horizon)
            } else {
                None
            },
            return_bins: if self.planner == DemoPlannerKind::Aiqi {
                Some(self.return_bins)
            } else {
                None
            },
            augmentation_period: if self.planner == DemoPlannerKind::Aiqi {
                Some(self.augmentation_period)
            } else {
                None
            },
            history_prune_keep_steps: if self.planner == DemoPlannerKind::Aiqi {
                self.history_prune_keep_steps
            } else {
                None
            },
        }
    }
}

impl McAixiSession {
    fn new(config: DemoNormalizedConfig) -> Result<Self, String> {
        let environment_info = config.environment_info();
        let config_response = config.response_config();
        let mut env = create_environment(
            config.environment,
            config.coin_flip_probability,
            config.environment_seed,
        );
        let obs_stream = env.drain_observations();
        validate_obs_stream_len(config.observation_stream_len, obs_stream.len())?;
        let reward = env.get_reward();

        let agent_config = AgentConfig {
            algorithm: config.algorithm.clone(),
            ct_depth: config.ct_depth,
            agent_horizon: config.agent_horizon,
            observation_bits: config.observation_bits,
            observation_stream_len: config.observation_stream_len,
            observation_key_mode: config.observation_key_mode,
            reward_bits: config.reward_bits,
            agent_actions: config.agent_actions,
            num_simulations: config.num_simulations,
            exploration_exploitation_ratio: config.exploration_exploitation_ratio,
            discount_gamma: config.discount_gamma,
            min_reward: config.min_reward,
            max_reward: config.max_reward,
            reward_offset: config.reward_offset,
            random_seed: config.planner_seed,
            rate_backend: config.rate_backend.clone(),
            rate_backend_max_order: config.rosa_max_order.unwrap_or(20),
            rwkv_model_path: None,
            rwkv_method: if config.algorithm == "rwkv" {
                config.model_method.clone()
            } else {
                None
            },
            mamba_model_path: None,
            mamba_method: if config.algorithm == "mamba" {
                config.model_method.clone()
            } else {
                None
            },
            rosa_max_order: config.rosa_max_order,
            zpaq_method: None,
        };
        let agent = Agent::try_new(agent_config)?;
        let explore_rng = if let Some(seed) = config.planner_seed {
            RandomGenerator::from_seed(seed).fork_with(EXPLORATION_SALT)
        } else {
            RandomGenerator::new()
        };

        Ok(Self {
            config,
            config_response,
            environment_info,
            env,
            agent,
            explore_rng,
            prev_action: 0,
            obs_stream,
            reward,
            learn_completed: 0,
            eval_completed: 0,
            learn_total_reward: 0,
            eval_total_reward: 0,
            trace: Vec::new(),
        })
    }

    fn current_phase(&self) -> DemoPhase {
        if self.learn_completed < self.config.learn_cycles {
            DemoPhase::Learn
        } else if self.eval_completed < self.config.eval_cycles {
            DemoPhase::Eval
        } else {
            DemoPhase::Done
        }
    }

    fn progress(&self) -> DemoProgressResponse {
        progress_response(
            self.current_phase(),
            self.learn_completed,
            self.config.learn_cycles,
            self.eval_completed,
            self.config.eval_cycles,
        )
    }

    fn stats(&self) -> DemoStatsResponse {
        let last_step = self.trace.last();
        DemoStatsResponse {
            total_reward: self.learn_total_reward + self.eval_total_reward,
            learn_total_reward: self.learn_total_reward,
            eval_total_reward: self.eval_total_reward,
            eval_average_reward: if self.eval_completed > 0 {
                Some(self.eval_total_reward as f64 / self.eval_completed as f64)
            } else {
                None
            },
            current_observation: self.obs_stream.clone(),
            current_observation_label: observation_stream_label(
                self.config.environment,
                &self.obs_stream,
            ),
            current_reward: self.reward,
            last_action: last_step.map(|step| step.action),
            last_action_label: last_step.map(|step| step.action_label.clone()),
        }
    }

    fn step(&mut self, max_cycles: usize) -> Result<Vec<DemoTraceStep>, String> {
        let mut new_steps = Vec::new();
        let limit = max_cycles.clamp(1, 256);
        for _ in 0..limit {
            let phase = self.current_phase();
            if matches!(phase, DemoPhase::Done) {
                break;
            }

            let observation_before = self.obs_stream.clone();
            let reward_before = self.reward;
            self.agent
                .model_update_percept_stream(&observation_before, reward_before);

            let action = match phase {
                DemoPhase::Learn => {
                    let explore_p = if self.config.explore_epsilon > 0.0 {
                        self.config.explore_epsilon
                            * self.config.explore_gamma.powi(self.learn_completed as i32)
                    } else {
                        0.0
                    };
                    if explore_p > 0.0 && self.explore_rng.gen_bool(explore_p.min(1.0)) {
                        self.explore_rng.gen_range(self.config.agent_actions) as u64
                    } else {
                        self.agent.get_planned_action(
                            &observation_before,
                            reward_before,
                            self.prev_action,
                        )
                    }
                }
                DemoPhase::Eval => self.agent.get_planned_action(
                    &observation_before,
                    reward_before,
                    self.prev_action,
                ),
                DemoPhase::Done => break,
            };

            self.agent.model_update_action_external(action);
            self.env.perform_action(action);
            let observation_after = self.env.drain_observations();
            validate_obs_stream_len(self.config.observation_stream_len, observation_after.len())?;
            let reward_after = self.env.get_reward();

            self.prev_action = action;
            self.obs_stream = observation_after.clone();
            self.reward = reward_after;

            let (cycle, phase_step, cumulative_reward) = match phase {
                DemoPhase::Learn => {
                    self.learn_completed += 1;
                    self.learn_total_reward += reward_after;
                    (
                        self.learn_completed + self.eval_completed,
                        self.learn_completed,
                        self.learn_total_reward + self.eval_total_reward,
                    )
                }
                DemoPhase::Eval => {
                    self.eval_completed += 1;
                    self.eval_total_reward += reward_after;
                    (
                        self.learn_completed + self.eval_completed,
                        self.eval_completed,
                        self.learn_total_reward + self.eval_total_reward,
                    )
                }
                DemoPhase::Done => break,
            };

            let step = DemoTraceStep {
                cycle,
                phase: phase.id().to_string(),
                phase_step,
                action,
                action_label: action_label(self.config.environment, action, &observation_before),
                observation_before_label: observation_stream_label(
                    self.config.environment,
                    &observation_before,
                ),
                observation_before,
                reward_before,
                observation_after_label: observation_stream_label(
                    self.config.environment,
                    &observation_after,
                ),
                observation_after,
                reward_after,
                cumulative_reward,
            };
            self.trace.push(step.clone());
            new_steps.push(step);
        }
        Ok(new_steps)
    }
}

impl AiqiSession {
    fn new(config: DemoNormalizedConfig) -> Result<Self, String> {
        let environment_info = config.environment_info();
        let config_response = config.response_config();
        let mut env = create_environment(
            config.environment,
            config.coin_flip_probability,
            config.environment_seed,
        );
        let obs_stream = env.drain_observations();
        validate_obs_stream_len(config.observation_stream_len, obs_stream.len())?;
        let reward = env.get_reward();

        let aiqi_config = AiqiConfig {
            algorithm: config.algorithm.clone(),
            ct_depth: config.ct_depth,
            observation_bits: config.observation_bits,
            observation_stream_len: config.observation_stream_len,
            reward_bits: config.reward_bits,
            agent_actions: config.agent_actions,
            min_reward: config.min_reward,
            max_reward: config.max_reward,
            reward_offset: config.reward_offset,
            discount_gamma: config.discount_gamma,
            return_horizon: config.return_horizon,
            return_bins: config.return_bins,
            augmentation_period: config.augmentation_period,
            history_prune_keep_steps: config.history_prune_keep_steps,
            baseline_exploration: config.baseline_exploration,
            random_seed: config.planner_seed,
            rate_backend: aiqi_rate_backend(&config)?,
            rate_backend_max_order: config.rosa_max_order.unwrap_or(20),
            rwkv_model_path: None,
            rosa_max_order: config.rosa_max_order,
            zpaq_method: None,
        };
        let agent = AiqiAgent::new(aiqi_config)?;

        Ok(Self {
            config,
            config_response,
            environment_info,
            env,
            agent,
            last_action: None,
            obs_stream,
            reward,
            learn_completed: 0,
            eval_completed: 0,
            learn_total_reward: 0,
            eval_total_reward: 0,
            trace: Vec::new(),
        })
    }

    fn current_phase(&self) -> DemoPhase {
        if self.learn_completed < self.config.learn_cycles {
            DemoPhase::Learn
        } else if self.eval_completed < self.config.eval_cycles {
            DemoPhase::Eval
        } else {
            DemoPhase::Done
        }
    }

    fn progress(&self) -> DemoProgressResponse {
        progress_response(
            self.current_phase(),
            self.learn_completed,
            self.config.learn_cycles,
            self.eval_completed,
            self.config.eval_cycles,
        )
    }

    fn stats(&self) -> DemoStatsResponse {
        let last_step = self.trace.last();
        DemoStatsResponse {
            total_reward: self.learn_total_reward + self.eval_total_reward,
            learn_total_reward: self.learn_total_reward,
            eval_total_reward: self.eval_total_reward,
            eval_average_reward: if self.eval_completed > 0 {
                Some(self.eval_total_reward as f64 / self.eval_completed as f64)
            } else {
                None
            },
            current_observation: self.obs_stream.clone(),
            current_observation_label: observation_stream_label(
                self.config.environment,
                &self.obs_stream,
            ),
            current_reward: self.reward,
            last_action: self.last_action,
            last_action_label: last_step.map(|step| step.action_label.clone()),
        }
    }

    fn step(&mut self, max_cycles: usize) -> Result<Vec<DemoTraceStep>, String> {
        let mut new_steps = Vec::new();
        let limit = max_cycles.clamp(1, 256);
        for _ in 0..limit {
            let phase = self.current_phase();
            if matches!(phase, DemoPhase::Done) {
                break;
            }

            let observation_before = self.obs_stream.clone();
            let reward_before = self.reward;
            let action = match phase {
                DemoPhase::Learn => {
                    let extra_explore = if self.config.explore_epsilon > 0.0 {
                        (self.config.explore_epsilon
                            * self.config.explore_gamma.powi(self.learn_completed as i32))
                        .min(1.0)
                    } else {
                        0.0
                    };
                    self.agent
                        .get_planned_action_with_extra_exploration(extra_explore)
                }
                DemoPhase::Eval => self.agent.get_planned_action(),
                DemoPhase::Done => break,
            };

            self.env.perform_action(action);
            let observation_after = self.env.drain_observations();
            validate_obs_stream_len(self.config.observation_stream_len, observation_after.len())?;
            let reward_after = self.env.get_reward();

            self.agent
                .observe_transition(action, &observation_after, reward_after)?;

            self.last_action = Some(action);
            self.obs_stream = observation_after.clone();
            self.reward = reward_after;

            let (cycle, phase_step, cumulative_reward) = match phase {
                DemoPhase::Learn => {
                    self.learn_completed += 1;
                    self.learn_total_reward += reward_after;
                    (
                        self.learn_completed + self.eval_completed,
                        self.learn_completed,
                        self.learn_total_reward + self.eval_total_reward,
                    )
                }
                DemoPhase::Eval => {
                    self.eval_completed += 1;
                    self.eval_total_reward += reward_after;
                    (
                        self.learn_completed + self.eval_completed,
                        self.eval_completed,
                        self.learn_total_reward + self.eval_total_reward,
                    )
                }
                DemoPhase::Done => break,
            };

            let step = DemoTraceStep {
                cycle,
                phase: phase.id().to_string(),
                phase_step,
                action,
                action_label: action_label(self.config.environment, action, &observation_before),
                observation_before_label: observation_stream_label(
                    self.config.environment,
                    &observation_before,
                ),
                observation_before,
                reward_before,
                observation_after_label: observation_stream_label(
                    self.config.environment,
                    &observation_after,
                ),
                observation_after,
                reward_after,
                cumulative_reward,
            };
            self.trace.push(step.clone());
            new_steps.push(step);
        }
        Ok(new_steps)
    }
}

pub fn handle_request(raw: Value) -> Result<Value, String> {
    let op = raw
        .get("op")
        .and_then(Value::as_str)
        .unwrap_or_default()
        .trim()
        .to_ascii_lowercase();

    match op.as_str() {
        "aixi_demo_start" => {
            let req: AixiDemoStartRequest = serde_json::from_value(raw)
                .map_err(|err| format!("invalid aixi_demo_start request: {err}"))?;
            let session = DemoSession::from_request(req)?;
            let session_id = NEXT_SESSION_ID.with(|slot| {
                let mut next = slot.borrow_mut();
                let id = *next;
                *next = next.saturating_add(1).max(1);
                id
            });
            let response = session.snapshot_response(session_id, "aixi_demo_start", Vec::new());
            DEMO_SESSIONS.with(|sessions| {
                sessions.borrow_mut().insert(session_id, session);
            });
            Ok(json!(response))
        }
        "aixi_demo_status" => {
            let req: AixiDemoSessionRequest = serde_json::from_value(raw)
                .map_err(|err| format!("invalid aixi_demo_status request: {err}"))?;
            DEMO_SESSIONS.with(|sessions| {
                let sessions = sessions.borrow();
                let session = sessions
                    .get(&req.session_id)
                    .ok_or_else(|| format!("unknown session_id {}", req.session_id))?;
                Ok(json!(session.snapshot_response(
                    req.session_id,
                    "aixi_demo_status",
                    Vec::new()
                )))
            })
        }
        "aixi_demo_step" => {
            let req: AixiDemoStepRequest = serde_json::from_value(raw)
                .map_err(|err| format!("invalid aixi_demo_step request: {err}"))?;
            DEMO_SESSIONS.with(|sessions| {
                let mut sessions = sessions.borrow_mut();
                let session = sessions
                    .get_mut(&req.session_id)
                    .ok_or_else(|| format!("unknown session_id {}", req.session_id))?;
                let new_steps = session.step(req.max_cycles.unwrap_or(8))?;
                Ok(json!(session.snapshot_response(
                    req.session_id,
                    "aixi_demo_step",
                    new_steps
                )))
            })
        }
        "aixi_demo_destroy" => {
            let req: AixiDemoSessionRequest = serde_json::from_value(raw)
                .map_err(|err| format!("invalid aixi_demo_destroy request: {err}"))?;
            DEMO_SESSIONS.with(|sessions| {
                sessions.borrow_mut().remove(&req.session_id);
            });
            Ok(json!(DemoDestroyResponse {
                ok: true,
                op: "aixi_demo_destroy".to_string(),
                session_id: req.session_id,
            }))
        }
        other => Err(format!("unsupported AIXI demo op '{other}'")),
    }
}

fn create_environment(
    environment: DemoEnvironmentKind,
    coin_flip_probability: f64,
    seed: Option<u64>,
) -> Box<dyn Environment> {
    match environment {
        DemoEnvironmentKind::CoinFlip => {
            Box::new(CoinFlip::new_with_seed(coin_flip_probability, seed))
        }
        DemoEnvironmentKind::BiasedRockPaperScissor => {
            Box::new(BiasedRockPaperScissor::new_with_seed(seed))
        }
        DemoEnvironmentKind::KuhnPoker => Box::new(KuhnPoker::new_with_seed(seed)),
        DemoEnvironmentKind::TicTacToe => {
            let mut env = TicTacToe::new();
            if let Some(value) = seed {
                env.set_random_seed(value);
            }
            Box::new(env)
        }
        DemoEnvironmentKind::ExtendedTiger => {
            let mut env = ExtendedTiger::new();
            if let Some(value) = seed {
                env.set_random_seed(value);
            }
            Box::new(env)
        }
    }
}

fn validate_obs_stream_len(expected: usize, actual: usize) -> Result<(), String> {
    if expected != actual {
        return Err(format!(
            "observation stream length mismatch: expected {expected}, got {actual}"
        ));
    }
    Ok(())
}

fn parse_planner(raw: Option<&str>) -> Result<DemoPlannerKind, String> {
    match raw
        .unwrap_or("mc-aixi")
        .trim()
        .to_ascii_lowercase()
        .as_str()
    {
        "mc-aixi" | "mcaixi" | "mc_aixi" => Ok(DemoPlannerKind::McAixi),
        "aiqi" => Ok(DemoPlannerKind::Aiqi),
        other => Err(format!(
            "unknown planner '{other}'. Supported values: mc-aixi, aiqi"
        )),
    }
}

fn parse_environment(raw: Option<&str>) -> Result<DemoEnvironmentKind, String> {
    match raw
        .unwrap_or("coin-flip")
        .trim()
        .to_ascii_lowercase()
        .as_str()
    {
        "coin-flip" | "coinflip" => Ok(DemoEnvironmentKind::CoinFlip),
        "biased-rock-paper-scissor" | "biased_rps" | "rps" | "biased-rock-paper-scissors" => {
            Ok(DemoEnvironmentKind::BiasedRockPaperScissor)
        }
        "kuhn-poker" | "kuhn_poker" | "kuhn" => Ok(DemoEnvironmentKind::KuhnPoker),
        "tictactoe" | "tic-tac-toe" | "tic_tac_toe" => Ok(DemoEnvironmentKind::TicTacToe),
        "extended-tiger" | "extended_tiger" | "tiger" => Ok(DemoEnvironmentKind::ExtendedTiger),
        other => Err(format!("unknown environment '{other}'")),
    }
}

fn normalize_algorithm(raw: Option<&str>) -> Result<String, String> {
    let normalized = raw.unwrap_or("fac-ctw").trim().to_ascii_lowercase();
    match normalized.as_str() {
        "fac-ctw" | "facctw" | "ctw" => Ok("fac-ctw".to_string()),
        "ac-ctw" | "ctw-context-tree" | "ctw_context_tree" => Ok("ac-ctw".to_string()),
        "rosa" | "rosa+" | "rosaplus" => Ok("rosa".to_string()),
        "rwkv" | "rwkv7" => Ok("rwkv".to_string()),
        "mamba" | "mamba1" => Ok("mamba".to_string()),
        "mixture" | "mix" => Ok("mixture".to_string()),
        other => Err(format!(
            "unsupported algorithm '{other}'. Supported values: fac-ctw, ac-ctw, rosa, rwkv, mamba, mixture"
        )),
    }
}

fn aiqi_rate_backend(config: &DemoNormalizedConfig) -> Result<Option<RateBackend>, String> {
    if let Some(rate_backend) = config.rate_backend.clone() {
        return Ok(Some(rate_backend));
    }
    match config.algorithm.as_str() {
        "rwkv" => Ok(Some(RateBackend::Rwkv7Method {
            method: config
                .model_method
                .clone()
                .ok_or_else(|| "missing rwkv model method".to_string())?,
        })),
        "mamba" => Ok(Some(RateBackend::MambaMethod {
            method: config
                .model_method
                .clone()
                .ok_or_else(|| "missing mamba model method".to_string())?,
        })),
        _ => Ok(None),
    }
}

fn mixture_kind_name(kind: infotheory::MixtureKind) -> &'static str {
    match kind {
        infotheory::MixtureKind::Bayes => "bayes",
        infotheory::MixtureKind::FadingBayes => "fading-bayes",
        infotheory::MixtureKind::Switching => "switching",
        infotheory::MixtureKind::Convex => "convex",
        infotheory::MixtureKind::Mdl => "mdl",
        infotheory::MixtureKind::Neural => "neural",
    }
}

fn mixture_schedule_name(schedule: infotheory::MixtureScheduleMode) -> &'static str {
    match schedule {
        infotheory::MixtureScheduleMode::Default => "default",
        infotheory::MixtureScheduleMode::Theorem => "theorem",
    }
}

fn parse_observation_key_mode(raw: &str) -> ObservationKeyMode {
    match raw.trim().to_ascii_lowercase().as_str() {
        "full" | "full-stream" | "stream" => ObservationKeyMode::FullStream,
        "last" => ObservationKeyMode::Last,
        "hash" | "stream-hash" => ObservationKeyMode::StreamHash,
        _ => ObservationKeyMode::First,
    }
}

fn observation_key_mode_name(mode: ObservationKeyMode) -> &'static str {
    match mode {
        ObservationKeyMode::FullStream => "full",
        ObservationKeyMode::First => "first",
        ObservationKeyMode::Last => "last",
        ObservationKeyMode::StreamHash => "stream-hash",
    }
}

fn environment_description(kind: DemoEnvironmentKind, coin_flip_probability: f64) -> String {
    match kind {
        DemoEnvironmentKind::CoinFlip => format!(
            "Predict the next biased coin outcome. Heads appears with probability {:.2}.",
            coin_flip_probability
        ),
        DemoEnvironmentKind::BiasedRockPaperScissor => {
            "The opponent repeats Rock after winning with Rock; otherwise it samples Rock, Paper, or Scissors uniformly.".to_string()
        }
        DemoEnvironmentKind::KuhnPoker => {
            "Single-card poker against the built-in Nash-style opponent from the benchmark environment."
                .to_string()
        }
        DemoEnvironmentKind::TicTacToe => {
            "Play Tic-Tac-Toe against the benchmark random opponent with automatic game resets."
                .to_string()
        }
        DemoEnvironmentKind::ExtendedTiger => {
            "Stand, listen, or open doors in the benchmark partial-observation tiger environment."
                .to_string()
        }
    }
}

fn action_label_list(kind: DemoEnvironmentKind) -> Vec<String> {
    match kind {
        DemoEnvironmentKind::CoinFlip => vec!["tails".to_string(), "heads".to_string()],
        DemoEnvironmentKind::BiasedRockPaperScissor => vec![
            "rock".to_string(),
            "paper".to_string(),
            "scissors".to_string(),
        ],
        DemoEnvironmentKind::KuhnPoker => {
            vec!["bet / call".to_string(), "check / fold".to_string()]
        }
        DemoEnvironmentKind::TicTacToe => vec![
            "top-left".to_string(),
            "top-middle".to_string(),
            "top-right".to_string(),
            "middle-left".to_string(),
            "middle".to_string(),
            "middle-right".to_string(),
            "bottom-left".to_string(),
            "bottom-middle".to_string(),
            "bottom-right".to_string(),
        ],
        DemoEnvironmentKind::ExtendedTiger => vec![
            "stand".to_string(),
            "listen".to_string(),
            "open door 1".to_string(),
            "open door 2".to_string(),
        ],
    }
}

fn action_label(
    kind: DemoEnvironmentKind,
    action: u64,
    observation_before: &[PerceptVal],
) -> String {
    match kind {
        DemoEnvironmentKind::CoinFlip => match action {
            0 => "tails".to_string(),
            1 => "heads".to_string(),
            _ => format!("action {action}"),
        },
        DemoEnvironmentKind::BiasedRockPaperScissor => match action {
            0 => "rock".to_string(),
            1 => "paper".to_string(),
            2 => "scissors".to_string(),
            _ => format!("action {action}"),
        },
        DemoEnvironmentKind::KuhnPoker => {
            let obs = observation_before.first().copied().unwrap_or(0);
            let opponent_passed = obs >= 4;
            match (opponent_passed, action) {
                (true, 0) => "bet".to_string(),
                (true, 1) => "check".to_string(),
                (false, 0) => "call".to_string(),
                (false, 1) => "fold".to_string(),
                _ => format!("action {action}"),
            }
        }
        DemoEnvironmentKind::TicTacToe => action_label_list(kind)
            .get(action as usize)
            .cloned()
            .unwrap_or_else(|| format!("cell {action}")),
        DemoEnvironmentKind::ExtendedTiger => action_label_list(kind)
            .get(action as usize)
            .cloned()
            .unwrap_or_else(|| format!("action {action}")),
    }
}

fn observation_stream_label(kind: DemoEnvironmentKind, observations: &[PerceptVal]) -> String {
    if observations.is_empty() {
        return "none".to_string();
    }
    observations
        .iter()
        .map(|&obs| observation_label(kind, obs))
        .collect::<Vec<_>>()
        .join(", ")
}

fn observation_label(kind: DemoEnvironmentKind, observation: PerceptVal) -> String {
    match kind {
        DemoEnvironmentKind::CoinFlip => match observation {
            0 => "tails".to_string(),
            1 => "heads".to_string(),
            other => format!("obs={other}"),
        },
        DemoEnvironmentKind::BiasedRockPaperScissor => match observation {
            0 => "opponent=rock".to_string(),
            1 => "opponent=paper".to_string(),
            2 => "opponent=scissors".to_string(),
            other => format!("obs={other}"),
        },
        DemoEnvironmentKind::KuhnPoker => decode_kuhn_observation(observation),
        DemoEnvironmentKind::TicTacToe => format!("board={}", encode_tictactoe_board(observation)),
        DemoEnvironmentKind::ExtendedTiger => decode_tiger_observation(observation),
    }
}

fn decode_kuhn_observation(observation: PerceptVal) -> String {
    let opponent_passed = observation >= 4;
    let card = match observation % 4 {
        0 => "J",
        1 => "Q",
        2 => "K",
        _ => "?",
    };
    let opponent = if opponent_passed { "check" } else { "bet" };
    format!("card={card}, opponent={opponent}")
}

fn encode_tictactoe_board(state: PerceptVal) -> String {
    let mut rows = Vec::new();
    for row in 0..3 {
        let mut cells = String::new();
        for col in 0..3 {
            let index = row * 3 + col;
            let cell = (state >> (2 * index)) & 0b11;
            cells.push(match cell {
                1 => 'X',
                2 => 'O',
                _ => '.',
            });
        }
        rows.push(cells);
    }
    rows.join("/")
}

fn decode_tiger_observation(observation: PerceptVal) -> String {
    let standing = observation >= 4;
    let base = if standing {
        observation - 4
    } else {
        observation
    };
    let posture = if standing { "standing" } else { "sitting" };
    let signal = match base {
        0 => "silent",
        1 => "door 1",
        2 => "door 2",
        3 => "door 3",
        other => return format!("{posture}, obs={other}"),
    };
    format!("{posture}, signal={signal}")
}

fn progress_response(
    phase: DemoPhase,
    learn_completed: usize,
    learn_cycles: usize,
    eval_completed: usize,
    eval_cycles: usize,
) -> DemoProgressResponse {
    let total_completed = learn_completed + eval_completed;
    let total_cycles = learn_cycles + eval_cycles;
    let percent_complete = if total_cycles > 0 {
        total_completed as f64 / total_cycles as f64
    } else {
        1.0
    };
    DemoProgressResponse {
        phase: phase.id().to_string(),
        phase_label: phase.label().to_string(),
        learn_completed,
        learn_cycles,
        eval_completed,
        eval_cycles,
        total_completed,
        total_cycles,
        percent_complete,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn start_and_step_mc_aixi_demo_session() {
        let response = handle_request(json!({
            "op": "aixi_demo_start",
            "planner": "mc-aixi",
            "environment": "coin-flip",
            "learn_cycles": 4,
            "eval_cycles": 2,
            "num_simulations": 16,
            "ct_depth": 8,
            "random_seed": 7
        }))
        .expect("start session");

        let session_id = response["session_id"].as_u64().expect("session id") as u32;
        let stepped = handle_request(json!({
            "op": "aixi_demo_step",
            "session_id": session_id,
            "max_cycles": 3
        }))
        .expect("step session");

        assert_eq!(stepped["ok"], Value::Bool(true));
        assert_eq!(stepped["progress"]["total_completed"], json!(3));
        assert_eq!(stepped["new_steps"].as_array().expect("new_steps").len(), 3);
        assert_eq!(stepped["planner"], json!("mc-aixi"));
    }

    #[test]
    fn start_and_complete_aiqi_demo_session() {
        let response = handle_request(json!({
            "op": "aixi_demo_start",
            "planner": "aiqi",
            "environment": "biased-rock-paper-scissor",
            "learn_cycles": 3,
            "eval_cycles": 1,
            "ct_depth": 8,
            "return_horizon": 2,
            "return_bins": 8,
            "augmentation_period": 2,
            "baseline_exploration": 0.05,
            "discount_gamma": 0.99,
            "random_seed": 11
        }))
        .expect("start session");

        let session_id = response["session_id"].as_u64().expect("session id") as u32;
        let stepped = handle_request(json!({
            "op": "aixi_demo_step",
            "session_id": session_id,
            "max_cycles": 8
        }))
        .expect("step session");

        assert_eq!(stepped["done"], Value::Bool(true));
        assert_eq!(stepped["progress"]["total_completed"], json!(4));
        assert_eq!(stepped["stats"]["eval_average_reward"].is_null(), false);
    }

    #[test]
    fn invalid_aiqi_discount_is_rejected() {
        let err = match DemoNormalizedConfig::from_request(AixiDemoStartRequest {
            planner: Some("aiqi".to_string()),
            environment: Some("coin-flip".to_string()),
            algorithm: None,
            ct_depth: Some(8),
            agent_horizon: None,
            num_simulations: None,
            exploration_exploitation_ratio: None,
            explore_epsilon: None,
            explore_gamma: None,
            learn_cycles: Some(2),
            eval_cycles: Some(1),
            discount_gamma: Some(1.0),
            random_seed: Some(5),
            planner_seed: None,
            environment_seed: None,
            baseline_exploration: Some(0.05),
            return_horizon: Some(2),
            return_bins: Some(8),
            augmentation_period: Some(2),
            history_prune_keep_steps: None,
            observation_key_mode: None,
            coin_flip_probability: None,
            rosa_max_order: None,
            model_method: None,
            mixture_spec: None,
        }) {
            Ok(_) => panic!("AIQI discount_gamma=1 should fail"),
            Err(err) => err,
        };

        assert!(err.contains("AIQI requires discount_gamma"));
    }

    #[test]
    fn mc_aixi_rwkv_demo_session_starts_and_steps() {
        let response = handle_request(json!({
            "op": "aixi_demo_start",
            "planner": "mc-aixi",
            "environment": "coin-flip",
            "algorithm": "rwkv",
            "learn_cycles": 1,
            "eval_cycles": 1,
            "num_simulations": 4,
            "ct_depth": 4,
            "model_method": crate::DEFAULT_HOSTED_RWKV_METHOD,
            "random_seed": 13
        }))
        .expect("start rwkv session");

        let session_id = response["session_id"].as_u64().expect("session id") as u32;
        let stepped = handle_request(json!({
            "op": "aixi_demo_step",
            "session_id": session_id,
            "max_cycles": 2
        }))
        .expect("step rwkv session");

        assert_eq!(stepped["done"], Value::Bool(true));
        assert_eq!(stepped["config"]["algorithm"], json!("rwkv"));
        assert_eq!(stepped["new_steps"].as_array().expect("new_steps").len(), 2);
    }

    #[test]
    fn aiqi_mamba_demo_session_starts_and_steps() {
        let response = handle_request(json!({
            "op": "aixi_demo_start",
            "planner": "aiqi",
            "environment": "biased-rock-paper-scissor",
            "algorithm": "mamba",
            "learn_cycles": 1,
            "eval_cycles": 1,
            "ct_depth": 4,
            "return_horizon": 2,
            "return_bins": 4,
            "augmentation_period": 2,
            "baseline_exploration": 0.05,
            "discount_gamma": 0.99,
            "model_method": crate::DEFAULT_HOSTED_MAMBA_METHOD,
            "random_seed": 17
        }))
        .expect("start mamba session");

        let session_id = response["session_id"].as_u64().expect("session id") as u32;
        let stepped = handle_request(json!({
            "op": "aixi_demo_step",
            "session_id": session_id,
            "max_cycles": 2
        }))
        .expect("step mamba session");

        assert_eq!(stepped["done"], Value::Bool(true));
        assert_eq!(stepped["config"]["algorithm"], json!("mamba"));
        assert_eq!(stepped["new_steps"].as_array().expect("new_steps").len(), 2);
    }
}
