const WORKSPACE_SHELL_HTML = `
<div id="workspace-app">
  <div class="tabbar">
    <button class="tab" data-tab="batch">Batch JSONL</button>
    <button class="tab" data-tab="search">Search</button>
    <button class="tab" data-tab="aixi">AIXI Runner</button>
    <button class="tab active" data-tab="cli">Primitive Runner</button>
  </div>

  <div class="tabpanel" data-tab-panel="batch">
    <div class="panel">
      <p class="hint">Batch mode runs one JSON object per line and returns JSON per line.</p>
      <label>
        JSONL input (one object per line)
        <textarea id="batch-jsonl" rows="8" placeholder='{"op":"entropy","text":"hello world","max_order":0}'></textarea>
      </label>
      <div class="actions">
        <button type="button" id="batch-run">Run Batch</button>
      </div>
      <div class="examples">
        <div class="label">Examples</div>
        <div id="batch-examples" class="example-list"></div>
      </div>
    </div>
  </div>

  <div class="tabpanel" data-tab-panel="search">
    <div class="panel search-disabled">
      <div class="search-banner">
        <div class="label">Search is disabled on the hosted UI.</div>
        <p class="hint">
          The cascade is compute-heavy and tuned for local repos. Run it on your own machine
          to explore the full search stack and tweak priors, granularity, and ranking settings.
        </p>
      </div>

      <div class="stage-grid">
        <div class="stage-card">
          <div class="stage-title">Stage 0 · Prefilter</div>
          <p>Unigram likelihood-gain proxy removes the weakest candidates quickly.</p>
          <ul class="stage-options">
            <li>stage0_keep_frac (default 0.2)</li>
            <li>top_k (cap for later stages)</li>
          </ul>
        </div>
        <div class="stage-card">
          <div class="stage-title">Stage 1 · Filter</div>
          <p>Entropy-rate filter, optionally conditioned on a universal prior corpus.</p>
          <ul class="stage-options">
            <li>--prior (local CLI only)</li>
            <li>--max-order &lt;n&gt;</li>
            <li>--rate-backend rosaplus | ctw</li>
          </ul>
        </div>
        <div class="stage-card">
          <div class="stage-title">Stage 2 · Rerank</div>
          <p>KMI/NCD rerank on the top-k shortlist with optional prior summaries.</p>
          <ul class="stage-options">
            <li>--stage2-prior-mode use | none | summarize</li>
            <li>--level snippet | file</li>
            <li>--method &lt;name&gt;</li>
          </ul>
        </div>
      </div>

      <div class="search-cta">
        <div class="label">Try it locally</div>
        <code>infotheory search "encryption" ./src --level snippet --top-k 50 --max-order 8 --stage2-prior-mode use</code>
        <p class="hint">Add a prior: <code>--prior "./notes/prior.txt"</code></p>
      </div>
    </div>
  </div>

  <div class="tabpanel" data-tab-panel="aixi">
    <div class="panel aixi-panel">
      <div class="aixi-hero">
        <div>
          <div class="label">Interactive AIXI Lab</div>
          <p class="hint">
            Configure MC-AIXI or AIQI, run the planner directly in the browser, and inspect the
            trace live with reward curves, playback, and environment views.
          </p>
        </div>
        <div class="aixi-runtime-strip" id="aixi-runtime-strip">
          <div class="aixi-runtime-chip" id="aixi-runtime-planner">No run</div>
          <div class="aixi-runtime-chip" id="aixi-runtime-environment">Choose an environment</div>
          <div class="aixi-runtime-chip" id="aixi-runtime-algorithm">Choose a model</div>
        </div>
      </div>

      <div class="aixi-config-grid">
        <label>
          Planner
          <select id="aixi-planner">
            <option value="mc-aixi">MC-AIXI</option>
            <option value="aiqi">AIQI</option>
          </select>
        </label>
        <label>
          Environment
          <select id="aixi-environment">
            <option value="coin-flip">Coin Flip</option>
            <option value="biased-rock-paper-scissor">Biased Rock Paper Scissors</option>
            <option value="kuhn-poker">Kuhn Poker</option>
            <option value="tictactoe">Tic-Tac-Toe</option>
            <option value="extended-tiger">Extended Tiger</option>
          </select>
        </label>
        <label>
          Model
          <select id="aixi-algorithm">
            <option value="fac-ctw">FAC-CTW</option>
            <option value="ac-ctw">AC-CTW</option>
            <option value="rosa">ROSA+</option>
            <option value="rwkv">RWKV</option>
            <option value="mamba">Mamba</option>
          </select>
        </label>
        <label>
          Step chunk
          <input id="aixi-step-chunk" type="number" min="1" max="256" step="1" value="24" />
        </label>
      </div>

      <div class="aixi-config-grid aixi-config-grid-tight">
        <label>
          Learn cycles
          <input id="aixi-learn-cycles" type="number" min="0" step="1" />
        </label>
        <label>
          Eval cycles
          <input id="aixi-eval-cycles" type="number" min="0" step="1" />
        </label>
        <label>
          CT depth
          <input id="aixi-ct-depth" type="number" min="1" step="1" />
        </label>
        <label>
          Random seed
          <input id="aixi-random-seed" type="number" min="0" step="1" />
        </label>
        <label>
          Explore epsilon
          <input id="aixi-explore-epsilon" type="number" min="0" max="1" step="0.001" />
        </label>
        <label>
          Explore gamma
          <input id="aixi-explore-gamma" type="number" min="0" max="1" step="0.0001" />
        </label>
        <label>
          Discount gamma
          <input id="aixi-discount-gamma" type="number" min="0" max="1" step="0.0001" />
        </label>
        <label class="aixi-mc-only">
          Agent horizon
          <input id="aixi-agent-horizon" type="number" min="1" step="1" />
        </label>
        <label class="aixi-mc-only">
          Simulations
          <input id="aixi-num-simulations" type="number" min="1" step="1" />
        </label>
        <label class="aixi-mc-only">
          Explore / exploit ratio
          <input id="aixi-exploration-ratio" type="number" min="0.001" step="0.1" />
        </label>
        <label class="aixi-aiqi-only">
          Baseline exploration
          <input id="aixi-baseline-exploration" type="number" min="0.000001" max="1" step="0.01" />
        </label>
        <label class="aixi-aiqi-only">
          Return horizon
          <input id="aixi-return-horizon" type="number" min="1" step="1" />
        </label>
        <label class="aixi-aiqi-only">
          Return bins
          <input id="aixi-return-bins" type="number" min="1" step="1" />
        </label>
        <label class="aixi-aiqi-only">
          Augmentation period
          <input id="aixi-augmentation-period" type="number" min="1" step="1" />
        </label>
        <label class="aixi-aiqi-only">
          History prune keep steps
          <input id="aixi-history-prune" type="number" min="1" step="1" placeholder="optional" />
        </label>
        <label class="aixi-aiqi-only">
          Observation key mode
          <select id="aixi-observation-key-mode">
            <option value="full">full</option>
            <option value="first">first</option>
            <option value="last">last</option>
            <option value="stream-hash">stream-hash</option>
          </select>
        </label>
        <label class="aixi-coin-only">
          Coin flip P(heads)
          <input id="aixi-coinflip-probability" type="number" min="0.001" max="0.999" step="0.01" />
        </label>
        <label class="aixi-rosa-only">
          ROSA max_order
          <input id="aixi-rosa-max-order" type="number" min="0" step="1" />
        </label>
        <label class="aixi-neural-only aixi-method-field">
          Neural method spec
          <input id="aixi-model-method" type="text" />
        </label>
      </div>

      <div id="aixi-mixture-panel" class="mixture-panel aixi-mixture-panel hidden" data-mixture-surface="aixi">
        <div class="aixi-mixture-ribbon">Shared With Primitive Runner</div>
        <div class="mixture-header">
          <div>
            <div class="label">Hosted mixture builder</div>
            <div class="hint">
              Use the same mixture editor from the Primitive Runner here. In the browser AIXI lab,
              both MC-AIXI and AIQI accept the same <code>rate_backend</code> mixture configuration
              exposed by this demo.
              Switching and convex can use either the default schedule or the theorem
              schedule from On Ensemble Techniques for AIXI Approximation directly; fading,
              neural, and MDL remain extensions.
            </div>
          </div>
          <div class="actions">
            <button type="button" data-mixture-reset>Reset</button>
          </div>
        </div>
        <div class="mixture-editor" data-mixture-editor></div>
        <details class="mixture-json">
          <summary>View mixture JSON</summary>
          <pre data-mixture-json></pre>
          <div class="actions">
            <button type="button" data-mixture-copy-json>Copy JSON</button>
          </div>
        </details>
      </div>

      <div class="aixi-callouts">
        <div class="aixi-callout" id="aixi-planner-note"></div>
        <div class="aixi-callout" id="aixi-environment-note"></div>
        <div class="aixi-callout" id="aixi-algorithm-note"></div>
      </div>

      <div class="actions">
        <button type="button" id="aixi-start">Start / Reconfigure</button>
        <button type="button" id="aixi-run">Run</button>
        <button type="button" id="aixi-pause">Pause</button>
        <button type="button" id="aixi-step">Step 1</button>
        <button type="button" id="aixi-step-chunk-button">Step Chunk</button>
        <button type="button" id="aixi-live">Jump to Live</button>
        <button type="button" id="aixi-reset">Reset</button>
      </div>

      <div id="aixi-config-note" class="hint"></div>
      <div id="aixi-error" class="aixi-error hidden"></div>

      <div class="aixi-progress-card">
        <div class="aixi-progress-head">
          <div>
            <div class="label" id="aixi-progress-label">Awaiting run</div>
            <div class="hint" id="aixi-progress-caption">Start a session to stream the trajectory here.</div>
          </div>
          <div class="aixi-progress-stats">
            <div class="aixi-metric"><span class="aixi-metric-label">Phase</span><span id="aixi-phase">Idle</span></div>
            <div class="aixi-metric"><span class="aixi-metric-label">Speed</span><span id="aixi-speed">0 cyc/s</span></div>
            <div class="aixi-metric"><span class="aixi-metric-label">Chunk</span><span id="aixi-chunk-latency">0 ms</span></div>
          </div>
        </div>
        <div class="aixi-progress-track">
          <div class="aixi-progress-fill" id="aixi-progress-fill"></div>
        </div>
        <div class="aixi-progress-foot">
          <span id="aixi-progress-numbers">0 / 0 cycles</span>
          <span id="aixi-progress-reward">Reward 0</span>
        </div>
      </div>

      <div class="aixi-results-grid">
        <div class="aixi-card aixi-board-card">
          <div class="label">Environment state</div>
          <div id="aixi-board"></div>
        </div>
        <div class="aixi-card aixi-chart-card">
          <div class="label">Cumulative reward</div>
          <div id="aixi-chart"></div>
        </div>
        <div class="aixi-card aixi-summary-card">
          <div class="label">Run summary</div>
          <div id="aixi-summary"></div>
        </div>
      </div>

      <div class="aixi-card aixi-playback-card">
        <div class="aixi-playback-head">
          <div>
            <div class="label">Playback</div>
            <div class="hint" id="aixi-playback-caption">Scrub across the full trace once steps arrive.</div>
          </div>
          <div class="aixi-playback-meta">
            <span id="aixi-playback-label">Initial state</span>
            <span id="aixi-playback-phase">idle</span>
          </div>
        </div>
        <input id="aixi-playback-slider" type="range" min="0" max="0" step="1" value="0" />
      </div>

      <div class="aixi-detail-grid">
        <div class="aixi-card">
          <div class="label">Selected transition</div>
          <div id="aixi-step-details"></div>
        </div>
        <div class="aixi-card">
          <div class="label">Trace window</div>
          <div id="aixi-trace-table" class="aixi-trace-table"></div>
        </div>
      </div>
    </div>
  </div>

  <div class="tabpanel active" data-tab-panel="cli">
    <div class="panel">
      <div class="grid">
        <label>
          Primitive
          <select id="primitive"></select>
        </label>
        <label>
          max_order
          <input id="maxOrder" type="text" placeholder="-1 (infinite)" />
        </label>
        <label>
          rate backend
          <select id="rateBackend">
            <option value="">default (rosaplus)</option>
            <option value="rosaplus">rosaplus</option>
            <option value="ctw">ctw</option>
            <option value="fac-ctw">fac-ctw</option>
            <option value="match">match</option>
            <option value="sparse-match">sparse-match</option>
            <option value="ppmd">ppmd</option>
            <option value="rwkv7">rwkv7</option>
            <option value="mamba">mamba</option>
            <option value="mixture">mixture</option>
          </select>
        </label>
        <label>
          ncd backend
          <select id="ncdBackend">
            <option value="rate-ac">rate-ac (hosted)</option>
            <option value="rwkv7">rwkv7 (hosted)</option>
            <option value="mamba">mamba (hosted)</option>
          </select>
        </label>
        <label>
          method / depth / cfg
          <input id="method" type="text" placeholder="e.g. 16 or 5" />
        </label>
      </div>
      <p class="hint">
        Inputs are taken from text, uploads, or URLs only. <code>max_order</code> sets the
        Markov order (0 = marginal, &gt;0 = sequential, -1 = infinite/auto); CTW backends
        use <code>method</code> as depth; PPMD uses <code>method</code> as order; RWKV and
        Mamba use <code>method</code> as a hosted cfg string; mixture is configured below.
      </p>
      <div id="mixture-panel" class="mixture-panel hidden" data-mixture-surface="cli">
        <div class="mixture-header">
          <div>
            <div class="label">Mixture builder</div>
            <div class="hint">
              Build Bayes, fading Bayes, switching, convex, neural, or MDL mixtures visually. Switching
              and convex can use either the default schedule or the theorem schedule from
              On Ensemble Techniques for AIXI Approximation directly; fading, neural, and MDL stay
              available as extensions.
              The CLI runner generates a temporary JSON spec when you run.
            </div>
          </div>
          <div class="actions">
            <button type="button" data-mixture-reset>Reset</button>
          </div>
        </div>
        <div class="mixture-editor" data-mixture-editor></div>
        <details class="mixture-json">
          <summary>View mixture JSON</summary>
          <pre data-mixture-json></pre>
          <div class="actions">
            <button type="button" data-mixture-copy-json>Copy JSON</button>
          </div>
        </details>
      </div>
      <div class="helper">
        <div id="primitive-name"></div>
        <a id="primitive-doc" href="#" target="_blank" rel="noopener">Open documentation</a>
      </div>
      <div class="inputs">
        <div class="input-block" data-input="file1">
          <div class="input-title">Input A</div>
          <div class="source-tabs">
            <button type="button" class="source active" data-source="text">Text</button>
            <button type="button" class="source" data-source="upload">Upload</button>
            <button type="button" class="source" data-source="url">URL</button>
          </div>
          <div class="source-panel active" data-source="text">
            <textarea id="file1-text" rows="5" placeholder="Paste text or bytes (UTF-8)"></textarea>
          </div>
          <div class="source-panel" data-source="upload">
            <input id="file1-file" type="file" />
          </div>
          <div class="source-panel" data-source="url">
            <input id="file1-url" type="text" placeholder="https://example.com/data.txt" />
          </div>
        </div>

        <div class="input-block" data-input="file2">
          <div class="input-title">Input B</div>
          <div class="source-tabs">
            <button type="button" class="source active" data-source="text">Text</button>
            <button type="button" class="source" data-source="upload">Upload</button>
            <button type="button" class="source" data-source="url">URL</button>
          </div>
          <div class="source-panel active" data-source="text">
            <textarea id="file2-text" rows="5" placeholder="Second input (optional)"></textarea>
          </div>
          <div class="source-panel" data-source="upload">
            <input id="file2-file" type="file" />
          </div>
          <div class="source-panel" data-source="url">
            <input id="file2-url" type="text" placeholder="https://example.com/other.txt" />
          </div>
        </div>
      </div>

      <div class="actions">
        <button type="button" id="runner-run">Run</button>
        <button type="button" id="runner-clear">Clear</button>
      </div>
      <div class="cli-preview">
        <div class="label">Command preview</div>
        <code id="cli-command-preview"></code>
      </div>

      <div class="examples">
        <div class="label">Examples</div>
        <div id="cli-examples" class="example-list"></div>
      </div>
    </div>
  </div>
</div>

<section id="output">
  <h2>Output</h2>
  <div class="panel output">
    <div id="working" class="working hidden" aria-live="polite">
      <span class="working-label">Working</span>
      <span class="dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>
    </div>
    <div class="label">stdout</div>
    <pre id="stdout"></pre>
    <div class="label">stderr</div>
    <pre id="stderr"></pre>
    <div class="label">result</div>
    <div id="result"></div>
  </div>
</section>
`;

function ensureWorkspaceShell() {
  const page = document.body?.dataset?.page;
  if (page !== "workspace") {
    return;
  }

  if (document.getElementById("workspace-app")) {
    return;
  }

  const mount = document.getElementById("workspace-wasm");
  if (!mount) {
    return;
  }
  mount.innerHTML = WORKSPACE_SHELL_HTML;
}

ensureWorkspaceShell();

const stdoutEl = document.getElementById("stdout");
const stderrEl = document.getElementById("stderr");
const resultEl = document.getElementById("result");
const workingEl = document.getElementById("working");

const primitiveSelect = document.getElementById("primitive");
const primitiveName = document.getElementById("primitive-name");
const primitiveDoc = document.getElementById("primitive-doc");
const maxOrderInput = document.getElementById("maxOrder");
const rateBackendSelect = document.getElementById("rateBackend");
const ncdBackendSelect = document.getElementById("ncdBackend");
const methodInput = document.getElementById("method");
const cliPreviewEl = document.getElementById("cli-command-preview");
const aixiUi = {
  planner: document.getElementById("aixi-planner"),
  environment: document.getElementById("aixi-environment"),
  algorithm: document.getElementById("aixi-algorithm"),
  stepChunk: document.getElementById("aixi-step-chunk"),
  learnCycles: document.getElementById("aixi-learn-cycles"),
  evalCycles: document.getElementById("aixi-eval-cycles"),
  ctDepth: document.getElementById("aixi-ct-depth"),
  randomSeed: document.getElementById("aixi-random-seed"),
  exploreEpsilon: document.getElementById("aixi-explore-epsilon"),
  exploreGamma: document.getElementById("aixi-explore-gamma"),
  discountGamma: document.getElementById("aixi-discount-gamma"),
  agentHorizon: document.getElementById("aixi-agent-horizon"),
  numSimulations: document.getElementById("aixi-num-simulations"),
  explorationRatio: document.getElementById("aixi-exploration-ratio"),
  baselineExploration: document.getElementById("aixi-baseline-exploration"),
  returnHorizon: document.getElementById("aixi-return-horizon"),
  returnBins: document.getElementById("aixi-return-bins"),
  augmentationPeriod: document.getElementById("aixi-augmentation-period"),
  historyPruneKeepSteps: document.getElementById("aixi-history-prune"),
  observationKeyMode: document.getElementById("aixi-observation-key-mode"),
  coinFlipProbability: document.getElementById("aixi-coinflip-probability"),
  rosaMaxOrder: document.getElementById("aixi-rosa-max-order"),
  modelMethod: document.getElementById("aixi-model-method"),
  startButton: document.getElementById("aixi-start"),
  runButton: document.getElementById("aixi-run"),
  pauseButton: document.getElementById("aixi-pause"),
  stepButton: document.getElementById("aixi-step"),
  stepChunkButton: document.getElementById("aixi-step-chunk-button"),
  resetButton: document.getElementById("aixi-reset"),
  liveButton: document.getElementById("aixi-live"),
  error: document.getElementById("aixi-error"),
  configNote: document.getElementById("aixi-config-note"),
  plannerNote: document.getElementById("aixi-planner-note"),
  environmentNote: document.getElementById("aixi-environment-note"),
  algorithmNote: document.getElementById("aixi-algorithm-note"),
  runtimePlanner: document.getElementById("aixi-runtime-planner"),
  runtimeEnvironment: document.getElementById("aixi-runtime-environment"),
  runtimeAlgorithm: document.getElementById("aixi-runtime-algorithm"),
  progressLabel: document.getElementById("aixi-progress-label"),
  progressCaption: document.getElementById("aixi-progress-caption"),
  phase: document.getElementById("aixi-phase"),
  speed: document.getElementById("aixi-speed"),
  chunkLatency: document.getElementById("aixi-chunk-latency"),
  progressFill: document.getElementById("aixi-progress-fill"),
  progressNumbers: document.getElementById("aixi-progress-numbers"),
  progressReward: document.getElementById("aixi-progress-reward"),
  board: document.getElementById("aixi-board"),
  chart: document.getElementById("aixi-chart"),
  summary: document.getElementById("aixi-summary"),
  playbackSlider: document.getElementById("aixi-playback-slider"),
  playbackLabel: document.getElementById("aixi-playback-label"),
  playbackCaption: document.getElementById("aixi-playback-caption"),
  playbackPhase: document.getElementById("aixi-playback-phase"),
  stepDetails: document.getElementById("aixi-step-details"),
  traceTable: document.getElementById("aixi-trace-table"),
};

const MAX_BYTES = 10 * 1024 * 1024;

const MIXTURE_KINDS = ["bayes", "fading-bayes", "switching", "convex", "neural", "mdl"];
const MIXTURE_SCHEDULES = ["default", "theorem"];
const HOSTED_RATE_BACKENDS = ["rosaplus", "ctw", "fac-ctw", "match", "sparse-match", "ppmd", "rwkv7", "mamba", "mixture"];
const HOSTED_NCD_BACKENDS = ["rate-ac", "rwkv7", "mamba"];
const MIXTURE_EXPERT_BACKENDS = HOSTED_RATE_BACKENDS.filter((backend) => backend !== "mixture");
const DEFAULT_HOSTED_RWKV_METHOD =
  "cfg:hidden=64,layers=1,intermediate=128,decay_rank=8,a_rank=8,v_rank=8,g_rank=16,seed=7,train=none,lr=0.0,stride=1";
const DEFAULT_HOSTED_MAMBA_METHOD =
  "cfg:hidden=64,layers=1,intermediate=128,state=8,conv=3,dt_rank=4,seed=7,train=none,lr=0.0,stride=1";

function mixtureAlphaLabel(kind) {
  if (kind === "switching") return "switch rate";
  if (kind === "convex") return "step size scale";
  if (kind === "neural") return "learning rate";
  return "mixture alpha";
}

function mixtureSupportsSchedule(kind) {
  return kind === "switching" || kind === "convex";
}

function mixtureScheduleDescription(kind, schedule) {
  if (!mixtureSupportsSchedule(kind)) return "";
  if (kind === "switching" && schedule === "theorem") {
    return "paper schedule alpha_t = 1 / t";
  }
  if (kind === "convex" && schedule === "theorem") {
    return "paper schedule eta_t = epsilon * ln(2) / sqrt(t)";
  }
  if (kind === "switching") {
    return "constant switch rate alpha";
  }
  return "step size alpha / sqrt(t)";
}

function mixtureAlphaStep(kind) {
  return kind === "convex" ? "0.01" : "0.001";
}

function mixtureAlphaInputAttributes(kind) {
  if (kind === "convex") {
    return `min="0.000001" step="${mixtureAlphaStep(kind)}"`;
  }
  return `min="0.000001" max="0.999999" step="${mixtureAlphaStep(kind)}"`;
}

function normalizeRateBackendName(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "rosa") return "rosaplus";
  if (raw === "facctw") return "fac-ctw";
  if (raw === "sparse_match" || raw === "sparsematch") return "sparse-match";
  if (raw === "rwkv" || raw === "rwkv-7") return "rwkv7";
  if (raw === "mamba1") return "mamba";
  if (raw === "mix") return "mixture";
  return raw;
}

function normalizeNcdBackendName(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "rate" || raw === "ac") return "rate-ac";
  if (raw === "rwkv" || raw === "rwkv-7") return "rwkv7";
  if (raw === "mamba1") return "mamba";
  return raw;
}

function parseFlagValue(args, flag) {
  const idx = args.indexOf(flag);
  if (idx < 0 || idx + 1 >= args.length) return "";
  return String(args[idx + 1] || "");
}

function parseFiniteNumber(raw, label) {
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number.`);
  }
  return value;
}

function parsePositiveNumber(raw, label) {
  const value = parseFiniteNumber(raw, label);
  if (value <= 0) {
    throw new Error(`${label} must be > 0.`);
  }
  return value;
}

function parseUnitInterval(raw, label) {
  const value = parseFiniteNumber(raw, label);
  if (value <= 0 || value >= 1) {
    throw new Error(`${label} must be between 0 and 1 (exclusive).`);
  }
  return value;
}

function parseIntegerAtLeast(raw, label, min) {
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < min) {
    throw new Error(`${label} must be an integer >= ${min}.`);
  }
  return value;
}

function escapeHtmlAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeWorkspaceValue(value) {
  if (value instanceof Map) {
    return Object.fromEntries(
      Array.from(value.entries(), ([key, entry]) => [key, normalizeWorkspaceValue(entry)])
    );
  }
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeWorkspaceValue(entry));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, normalizeWorkspaceValue(entry)])
    );
  }
  return value;
}

function defaultMixtureExpert(index) {
  const useRosa = index % 2 === 0;
  return {
    name: "",
    backend: useRosa ? "rosaplus" : "ctw",
    method: "",
    logPrior: 0,
    maxOrder: 8,
    depth: 20,
    memoryMb: 64,
    hashBits: 20,
    minLen: 4,
    maxLen: 255,
    gapMin: 1,
    gapMax: 2,
    baseMix: 0.02,
    confidenceScale: 1,
  };
}

function cloneMixtureState(state) {
  return JSON.parse(JSON.stringify(state));
}

const defaultMixtureState = {
  kind: "bayes",
  schedule: "default",
  alpha: 0.01,
  decay: 0.995,
  experts: [defaultMixtureExpert(0), defaultMixtureExpert(1)],
};

let mixtureState = cloneMixtureState(defaultMixtureState);

function isMixtureBackendSelected() {
  return normalizeRateBackendName(rateBackendSelect?.value) === "mixture";
}

function ensureMixtureStateShape() {
  if (!MIXTURE_KINDS.includes(mixtureState.kind)) {
    mixtureState.kind = "bayes";
  }
  if (!MIXTURE_SCHEDULES.includes(mixtureState.schedule)) {
    mixtureState.schedule = "default";
  }

  if (mixtureState.alpha === undefined || mixtureState.alpha === null || mixtureState.alpha === "") {
    mixtureState.alpha = 0.01;
  }
  if (mixtureState.decay === undefined || mixtureState.decay === null || mixtureState.decay === "") {
    mixtureState.decay = 0.995;
  }

  if (!Array.isArray(mixtureState.experts) || mixtureState.experts.length === 0) {
    mixtureState.experts = [defaultMixtureExpert(0)];
  }

  mixtureState.experts = mixtureState.experts.map((expertLike, index) => {
    const expert = expertLike || {};
    const defaults = defaultMixtureExpert(index);
    const normalizedBackend = normalizeRateBackendName(expert.backend);
    const backend = MIXTURE_EXPERT_BACKENDS.includes(normalizedBackend)
      ? normalizedBackend
      : defaults.backend;

    return {
      name: String(expert.name ?? defaults.name),
      backend,
      method: String(
        expert.method
          ?? (backend === "rwkv7"
            ? DEFAULT_HOSTED_RWKV_METHOD
            : backend === "mamba"
              ? DEFAULT_HOSTED_MAMBA_METHOD
              : defaults.method)
      ),
      logPrior: expert.logPrior ?? defaults.logPrior,
      maxOrder: expert.maxOrder ?? defaults.maxOrder,
      depth: expert.depth ?? (backend === "ppmd" ? 10 : defaults.depth),
      memoryMb: expert.memoryMb ?? defaults.memoryMb,
      hashBits: expert.hashBits ?? (backend === "sparse-match" ? 19 : defaults.hashBits),
      minLen: expert.minLen ?? (backend === "sparse-match" ? 3 : defaults.minLen),
      maxLen: expert.maxLen ?? (backend === "sparse-match" ? 64 : defaults.maxLen),
      gapMin: expert.gapMin ?? defaults.gapMin,
      gapMax: expert.gapMax ?? defaults.gapMax,
      baseMix: expert.baseMix ?? (backend === "sparse-match" ? 0.05 : defaults.baseMix),
      confidenceScale: expert.confidenceScale ?? defaults.confidenceScale,
    };
  });
}

function mixtureKindOptionMarkup(selected) {
  return MIXTURE_KINDS
    .map((kind) => `<option value="${kind}"${kind === selected ? " selected" : ""}>${kind}</option>`)
    .join("");
}

function mixtureBackendOptionMarkup(selected) {
  return MIXTURE_EXPERT_BACKENDS
    .map((backend) => `<option value="${backend}"${backend === selected ? " selected" : ""}>${backend}</option>`)
    .join("");
}

function mixtureScheduleOptionMarkup(selected) {
  return MIXTURE_SCHEDULES
    .map((schedule) => `<option value="${schedule}"${schedule === selected ? " selected" : ""}>${schedule}</option>`)
    .join("");
}

function expertNeedsDepth(backend) {
  return backend === "ctw" || backend === "fac-ctw" || backend === "ppmd";
}

function expertUsesMaxOrder(backend) {
  return backend === "rosaplus";
}

function expertUsesMatchParams(backend) {
  return backend === "match" || backend === "sparse-match";
}

function expertUsesMethodSpec(backend) {
  return backend === "rwkv7" || backend === "mamba";
}

function renderMixtureExpertCard(expert, index, canRemove, idPrefix) {
  const backend = normalizeRateBackendName(expert.backend) || "rosaplus";
  const idBase = `${idPrefix}-mx-${index}`;

  return `
    <article class="mixture-expert-card mixture-expert" data-mixture-index="${index}">
      <header class="mixture-expert-head">
        <div class="mixture-expert-title">Expert ${index + 1}</div>
        <button type="button" class="mx-remove mixture-remove"${canRemove ? "" : " disabled"}>Remove</button>
      </header>
      <div class="mixture-expert-grid">
        <div class="mixture-field">
          <label for="${idBase}-name">expert name</label>
          <input id="${idBase}-name" class="mx-name" type="text" placeholder="optional" value="${escapeHtmlAttr(expert.name)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-backend">expert type</label>
          <select id="${idBase}-backend" class="mx-backend">${mixtureBackendOptionMarkup(backend)}</select>
        </div>
        <div class="mixture-field">
          <label for="${idBase}-log-prior">log prior</label>
          <input id="${idBase}-log-prior" class="mx-log-prior" type="number" step="0.5" value="${escapeHtmlAttr(expert.logPrior)}" />
        </div>
        ${expertUsesMaxOrder(backend) ? `
        <div class="mixture-field">
          <label for="${idBase}-max-order">max_order</label>
          <input id="${idBase}-max-order" class="mx-max-order" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.maxOrder)}" />
        </div>` : ""}
        ${expertNeedsDepth(backend) ? `
        <div class="mixture-field">
          <label for="${idBase}-depth">${backend === "ppmd" ? "order" : "depth"}</label>
          <input id="${idBase}-depth" class="mx-depth" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.depth)}" />
        </div>` : ""}
        ${backend === "ppmd" ? `
        <div class="mixture-field">
          <label for="${idBase}-memory">memory_mb</label>
          <input id="${idBase}-memory" class="mx-memory" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.memoryMb)}" />
        </div>` : ""}
        ${expertUsesMethodSpec(backend) ? `
        <div class="mixture-field mixture-field-wide">
          <label for="${idBase}-method">method spec</label>
          <input
            id="${idBase}-method"
            class="mx-method"
            type="text"
            placeholder="${backend === "rwkv7" ? "cfg:hidden=64,..." : "cfg:hidden=64,state=8,..."}"
            value="${escapeHtmlAttr(expert.method || (backend === "rwkv7" ? DEFAULT_HOSTED_RWKV_METHOD : DEFAULT_HOSTED_MAMBA_METHOD))}"
          />
        </div>` : ""}
      </div>
        ${expertUsesMatchParams(backend) ? `
      <div class="mixture-expert-grid mixture-match-grid">
        <div class="mixture-field">
          <label for="${idBase}-hash">hash_bits</label>
          <input id="${idBase}-hash" class="mx-hash" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.hashBits)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-min-len">min_len</label>
          <input id="${idBase}-min-len" class="mx-min-len" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.minLen)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-max-len">max_len</label>
          <input id="${idBase}-max-len" class="mx-max-len" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.maxLen)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-base-mix">base_mix</label>
          <input id="${idBase}-base-mix" class="mx-base-mix" type="number" min="0.000001" max="0.999999" step="0.001" value="${escapeHtmlAttr(expert.baseMix)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-confidence">confidence_scale</label>
          <input id="${idBase}-confidence" class="mx-confidence" type="number" min="0.000001" step="0.1" value="${escapeHtmlAttr(expert.confidenceScale)}" />
        </div>
        ${backend === "sparse-match" ? `
        <div class="mixture-field">
          <label for="${idBase}-gap-min">gap_min</label>
          <input id="${idBase}-gap-min" class="mx-gap-min" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.gapMin)}" />
        </div>
        <div class="mixture-field">
          <label for="${idBase}-gap-max">gap_max</label>
          <input id="${idBase}-gap-max" class="mx-gap-max" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.gapMax)}" />
        </div>` : ""}
      </div>
      ` : ""}
    </article>
  `;
}

function mixtureSpecForWasm() {
  // Do NOT call ensureMixtureStateShape() here — it replaces mixtureState.experts
  // with new objects, invalidating the `expert` references captured in event handlers.
  // ensureMixtureStateShape() is only called inside renderMixturePanels(), which also
  // re-captures fresh references for all event listeners.
  const kind = mixtureState.kind || "bayes";
  if (!MIXTURE_KINDS.includes(kind)) {
    throw new Error(`Unsupported mixture kind '${kind}'.`);
  }
  const schedule = mixtureSupportsSchedule(kind)
    ? (MIXTURE_SCHEDULES.includes(mixtureState.schedule) ? mixtureState.schedule : "default")
    : "default";
  const experts = (mixtureState.experts || []);
  if (experts.length === 0) {
    throw new Error("Mixture must have at least one expert.");
  }
  const spec = {
    kind,
    experts: experts.map((expert, index) => {
      const backend = normalizeRateBackendName(expert?.backend) || "rosaplus";
      const expertLabel = `Expert ${index + 1}`;
      if (!MIXTURE_EXPERT_BACKENDS.includes(backend)) {
        throw new Error(`${expertLabel}: unsupported backend '${expert?.backend}'.`);
      }

      const logPrior = Number(expert?.logPrior ?? 0);
      if (!Number.isFinite(logPrior)) {
        throw new Error(`${expertLabel}: log prior must be a finite number.`);
      }
      const weight = Math.exp(logPrior);
      const name = String(expert?.name || "").trim() || `expert_${index + 1}`;

      const payload = {
        name,
        backend,
        weight,
      };

      if (expertUsesMaxOrder(backend)) {
        payload.max_order = parseIntegerAtLeast(expert?.maxOrder ?? 8, `${expertLabel} max_order`, 0);
      }
      if (expertNeedsDepth(backend)) {
        payload.depth = parseIntegerAtLeast(
          expert?.depth ?? 20,
          `${expertLabel} ${backend === "ppmd" ? "order" : "depth"}`,
          1,
        );
      }
      if (backend === "ppmd") {
        payload.memory_mb = parseIntegerAtLeast(expert?.memoryMb ?? 64, `${expertLabel} memory_mb`, 1);
      }
      if (expertUsesMethodSpec(backend)) {
        payload.method = String(
          expert?.method
          || (backend === "rwkv7" ? DEFAULT_HOSTED_RWKV_METHOD : DEFAULT_HOSTED_MAMBA_METHOD)
        ).trim();
      }
      if (expertUsesMatchParams(backend)) {
        payload.hash_bits = parseIntegerAtLeast(expert?.hashBits ?? 20, `${expertLabel} hash_bits`, 1);
        payload.min_len = parseIntegerAtLeast(expert?.minLen ?? 4, `${expertLabel} min_len`, 1);
        payload.max_len = parseIntegerAtLeast(expert?.maxLen ?? 255, `${expertLabel} max_len`, 1);
        if (payload.max_len < payload.min_len) {
          throw new Error(`${expertLabel}: max_len must be >= min_len.`);
        }

        payload.base_mix = parseUnitInterval(expert?.baseMix ?? 0.02, `${expertLabel} base_mix`);
        payload.confidence_scale = parsePositiveNumber(
          expert?.confidenceScale ?? 1,
          `${expertLabel} confidence_scale`,
        );

        if (backend === "sparse-match") {
          payload.gap_min = parseIntegerAtLeast(expert?.gapMin ?? 1, `${expertLabel} gap_min`, 0);
          payload.gap_max = parseIntegerAtLeast(expert?.gapMax ?? 2, `${expertLabel} gap_max`, 0);
          if (payload.gap_max < payload.gap_min) {
            throw new Error(`${expertLabel}: gap_max must be >= gap_min.`);
          }
        }
      }

      return payload;
    }),
  };

  if (mixtureSupportsSchedule(kind)) {
    spec.schedule = schedule;
  }

  if (!(mixtureSupportsSchedule(kind) && schedule === "theorem")) {
    const rawAlpha = mixtureState.alpha;
    spec.alpha = kind === "convex"
      ? parsePositiveNumber(rawAlpha ?? 0.01, "Mixture step size scale")
      : kind === "switching"
        ? parseUnitInterval(rawAlpha ?? 0.01, "Mixture switch rate")
        : parseUnitInterval(rawAlpha ?? 0.01, "Mixture alpha");
  }

  if (kind === "fading-bayes") {
    spec.decay = parseUnitInterval(mixtureState.decay ?? 0.995, "Mixture decay");
  }

  return spec;
}

function isAixiMixtureSelected() {
  const { algorithm } = getAixiSelectionIds();
  return algorithm === "mixture";
}

function updateMixtureJsonPreviewForPanel(panel) {
  const preview = panel?.querySelector("[data-mixture-json]");
  if (!preview) return;
  try {
    preview.textContent = JSON.stringify(mixtureSpecForWasm(), null, 2);
  } catch (err) {
    preview.textContent = String(err?.message || err || "Invalid mixture spec");
  }
}

function updateMixtureJsonPreviews() {
  document.querySelectorAll("[data-mixture-surface]").forEach((panel) => {
    updateMixtureJsonPreviewForPanel(panel);
  });
}

function renderMixturePanel(panelId, visible) {
  const panel = document.getElementById(panelId);
  const editor = panel?.querySelector("[data-mixture-editor]");
  if (!panel || !editor) return;

  panel.classList.toggle("hidden", !visible);
  if (!visible) {
    return;
  }

  ensureMixtureStateShape();
  const canRemove = mixtureState.experts.length > 1;
  editor.innerHTML = `
    <div class="mixture-config-grid">
      <div class="mixture-field">
        <label>mixture kind</label>
        <select class="mixture-kind-select">${mixtureKindOptionMarkup(mixtureState.kind)}</select>
      </div>
      ${mixtureSupportsSchedule(mixtureState.kind) ? `
      <div class="mixture-field">
        <label>schedule</label>
        <select class="mixture-schedule-select">${mixtureScheduleOptionMarkup(mixtureState.schedule || "default")}</select>
      </div>` : ""}
      ${mixtureSupportsSchedule(mixtureState.kind) && (mixtureState.schedule || "default") === "theorem" ? `
      <div class="mixture-field">
        <label>schedule formula</label>
        <div class="hint">${escapeHtmlText(mixtureScheduleDescription(mixtureState.kind, mixtureState.schedule || "default"))}</div>
      </div>` : `
      <div class="mixture-field">
        <label>${escapeHtmlText(mixtureAlphaLabel(mixtureState.kind))}</label>
        <input class="mixture-alpha-input" type="number" ${mixtureAlphaInputAttributes(mixtureState.kind)} value="${escapeHtmlAttr(mixtureState.alpha)}" />
      </div>`}
      ${mixtureState.kind === "fading-bayes" ? `
      <div class="mixture-field">
        <label>fading decay</label>
        <input class="mixture-decay-input" type="number" min="0.000001" max="0.999999" step="0.001" value="${escapeHtmlAttr(mixtureState.decay)}" />
      </div>` : ""}
    </div>
    <div class="mixture-expert-list">
      ${mixtureState.experts.map((expert, index) => renderMixtureExpertCard(expert, index, canRemove, panelId)).join("")}
    </div>
    <div class="actions">
      <button type="button" class="mixture-add-expert">Add Expert</button>
    </div>
  `;

  const kindSelect = editor.querySelector(".mixture-kind-select");
  if (kindSelect) {
    kindSelect.addEventListener("change", (event) => {
      mixtureState.kind = event.target.value;
      if (!mixtureSupportsSchedule(mixtureState.kind)) {
        mixtureState.schedule = "default";
      }
      renderMixturePanels();
      updateCliPreview();
    });
  }

  const scheduleSelect = editor.querySelector(".mixture-schedule-select");
  if (scheduleSelect) {
    scheduleSelect.addEventListener("change", (event) => {
      mixtureState.schedule = event.target.value;
      renderMixturePanels();
      updateCliPreview();
    });
  }

  const alphaInput = editor.querySelector(".mixture-alpha-input");
  if (alphaInput) {
    alphaInput.addEventListener("input", (event) => {
      mixtureState.alpha = event.target.value;
      updateMixtureJsonPreviews();
    });
  }

  const decayInput = editor.querySelector(".mixture-decay-input");
  if (decayInput) {
    decayInput.addEventListener("input", (event) => {
      mixtureState.decay = event.target.value;
      updateMixtureJsonPreviews();
    });
  }

  editor.querySelectorAll(".mixture-expert").forEach((card) => {
    const index = Number(card.dataset.mixtureIndex);
    const expert = mixtureState.experts[index];
    if (!expert) return;

    card.querySelector(".mx-name")?.addEventListener("input", (event) => {
      expert.name = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-backend")?.addEventListener("change", (event) => {
      expert.backend = normalizeRateBackendName(event.target.value) || "rosaplus";

      if (expert.backend === "sparse-match") {
        expert.hashBits = 19;
        expert.minLen = 3;
        expert.maxLen = 64;
        expert.gapMin = 1;
        expert.gapMax = 2;
        expert.baseMix = 0.05;
      } else if (expert.backend === "match") {
        expert.hashBits = 20;
        expert.minLen = 4;
        expert.maxLen = 255;
        expert.baseMix = 0.02;
        expert.confidenceScale = expert.confidenceScale || 1;
      } else if (expert.backend === "ppmd") {
        expert.depth = expert.depth || 10;
        expert.memoryMb = expert.memoryMb || 64;
      } else if (expert.backend === "rosaplus") {
        expert.maxOrder = expert.maxOrder || 8;
      } else if (expert.backend === "ctw" || expert.backend === "fac-ctw") {
        expert.depth = expert.depth || 20;
      } else if (expert.backend === "rwkv7") {
        expert.method = expert.method || DEFAULT_HOSTED_RWKV_METHOD;
      } else if (expert.backend === "mamba") {
        expert.method = expert.method || DEFAULT_HOSTED_MAMBA_METHOD;
      }

      renderMixturePanels();
      updateCliPreview();
    });
    card.querySelector(".mx-log-prior")?.addEventListener("input", (event) => {
      expert.logPrior = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-max-order")?.addEventListener("input", (event) => {
      expert.maxOrder = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-depth")?.addEventListener("input", (event) => {
      expert.depth = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-memory")?.addEventListener("input", (event) => {
      expert.memoryMb = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-method")?.addEventListener("input", (event) => {
      expert.method = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-hash")?.addEventListener("input", (event) => {
      expert.hashBits = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-min-len")?.addEventListener("input", (event) => {
      expert.minLen = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-max-len")?.addEventListener("input", (event) => {
      expert.maxLen = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-gap-min")?.addEventListener("input", (event) => {
      expert.gapMin = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-gap-max")?.addEventListener("input", (event) => {
      expert.gapMax = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-base-mix")?.addEventListener("input", (event) => {
      expert.baseMix = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-confidence")?.addEventListener("input", (event) => {
      expert.confidenceScale = event.target.value;
      updateMixtureJsonPreviews();
    });
    card.querySelector(".mx-remove")?.addEventListener("click", () => {
      if (mixtureState.experts.length <= 1) return;
      mixtureState.experts.splice(index, 1);
      renderMixturePanels();
      updateCliPreview();
    });
  });

  const addButton = editor.querySelector(".mixture-add-expert");
  if (addButton) {
    addButton.addEventListener("click", () => {
      mixtureState.experts.push(defaultMixtureExpert(mixtureState.experts.length));
      renderMixturePanels();
      updateCliPreview();
    });
  }

  updateMixtureJsonPreviewForPanel(panel);
}

function renderMixturePanels() {
  renderMixturePanel("mixture-panel", isMixtureBackendSelected());
  renderMixturePanel("aixi-mixture-panel", isAixiMixtureSelected());
}

function resetMixtureBuilder() {
  mixtureState = cloneMixtureState(defaultMixtureState);
  renderMixturePanels();
  updateCliPreview();
}

async function copyMixtureJson(button) {
  let payload = "";
  try {
    payload = JSON.stringify(mixtureSpecForWasm(), null, 2);
  } catch (err) {
    setOutput({ stdout: "", stderr: err?.message || "Invalid mixture spec", code: 1 });
    return;
  }
  try {
    await navigator.clipboard.writeText(payload);
    if (button) {
      const original = button.textContent;
      button.textContent = "Copied";
      window.setTimeout(() => {
        button.textContent = original;
      }, 1000);
    }
  } catch (err) {
    setOutput({ stdout: "", stderr: err?.message || "Clipboard access failed", code: 1 });
  }
}


async function fetchTextFromUrl(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";
  const res = await fetch(trimmed);
  if (!res.ok) {
    throw new Error(`URL request failed (${res.status})`);
  }
  const blob = await res.blob();
  if (blob.size > MAX_BYTES) {
    throw new Error("Remote file exceeds 10MB limit.");
  }
  return await blob.text();
}


async function runWasmCli(args, stdin, inputs, options) {
  if (typeof window.__infotheoryWorkspace !== "function") {
    return { stdout: "", stderr: "WASM workspace not loaded", code: 1 };
  }

  async function pickInput(name) {
    const v = inputs?.[name] || {};
    if (v.kind === "text") return String(v.data || "");
    if (v.kind === "url") return await fetchTextFromUrl(v.url || "");
    if (v.kind === "file") {
      try {
        return atob(String(v.data || ""));
      } catch {
        return "";
      }
    }
    return "";
  }

  const op = String(args?.[0] || "").trim();
  const rateBackend = normalizeRateBackendName(parseFlagValue(args, "--rate-backend"));
  const ncdBackend = normalizeNcdBackendName(parseFlagValue(args, "--ncd-backend"));
  const request = {
    op,
    file1: await pickInput("file1"),
    file2: (await pickInput("file2")) || null,
    max_order: null,
    method: null,
    variant: null,
    rate_backend: rateBackend || null,
    ncd_backend: ncdBackend || null,
    mixture_spec: null,
  };

  if (rateBackend === "mixture" && options?.mixtureSpec) {
    request.mixture_spec = options.mixtureSpec;
  }

  if (stdin) {
    const lines = String(stdin)
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const out = [];
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex];
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch (err) {
        return {
          stdout: "",
          stderr: `Invalid JSON on batch line ${lineIndex + 1}: ${err?.message || err}`,
          code: 1,
        };
      }

      const parsedRateBackend = normalizeRateBackendName(parsed.rate_backend);
      const req = {
        op: parsed.op,
        file1: parsed.file1 || parsed.text || parsed.text1 || parsed.text_x || "",
        file2: parsed.file2 || parsed.text2 || parsed.text_2 || parsed.text_y || parsed.text_b || null,
        max_order: parsed.max_order ?? 8,
        method: parsed.method || null,
        variant: parsed.variant || null,
        rate_backend: parsedRateBackend || null,
        ncd_backend: normalizeNcdBackendName(parsed.ncd_backend) || null,
        mixture_spec: parsed.mixture_spec || null,
      };
      if (parsedRateBackend === "mixture" && !req.mixture_spec && options?.mixtureSpec) {
        req.mixture_spec = options.mixtureSpec;
      }
      out.push(normalizeWorkspaceValue(window.__infotheoryWorkspace(req)));
    }
    const failures = out.filter((entry) => !entry || entry.ok === false).length;
    return {
      stdout: out.map((entry) => JSON.stringify(entry)).join("\n"),
      stderr: failures ? `${failures} batch row(s) failed.` : "",
      result: `${out.length} row(s)`,
      code: failures ? 1 : 0,
    };
  }

  if (args.includes("--method")) {
    request.method = parseFlagValue(args, "--method") || null;
  }
  if (args.includes("--variant")) {
    request.variant = parseFlagValue(args, "--variant") || null;
  }

  const opLower = op.toLowerCase();
  const hasRateBackend = Boolean(rateBackend);
  const hasPositionalOrder = [
    "h",
    "entropy",
    "entropy_rate",
    "h_rate",
    "id",
    "intrinsic_dep",
    "joint_entropy",
    "h_xy",
    "ce",
    "conditional_entropy",
    "xe",
    "cross_entropy",
    "mi",
    "mutual_info",
    "ned",
    "ned_cons",
    "nte",
    "rt",
    "resistance",
    "tvd",
    "nhd",
  ].includes(opLower);
  const orderArg = args.find((item, idx) => idx >= 1 && /^-?\d+$/.test(String(item)));
  if (orderArg !== undefined && hasPositionalOrder) {
    request.max_order = Number(orderArg);
  } else if (opLower === "h" || opLower === "entropy") {
    request.max_order = 0;
  } else {
    request.max_order = -1;
  }

  if ((opLower === "h" || opLower === "entropy") && hasRateBackend) {
    request.max_order = request.max_order === 0 ? -1 : request.max_order;
  }

  if (opLower.startsWith("ncd") && !ncdBackend) {
    request.ncd_backend = "rate-ac";
  }

  const result = normalizeWorkspaceValue(window.__infotheoryWorkspace(request));
  if (!result || result.ok === false) {
    return { stdout: "", stderr: result?.error || "operation failed", code: 1 };
  }

  const details = typeof result.details === "string" && result.details.trim() !== "computed via infotheory wasm bindings"
    ? result.details.trim()
    : "";
  return {
    stdout: details,
    stderr: "",
    result: formatResultValue(result.result),
    code: 0,
  };
}

const primitiveMeta = [
  { value: "h", label: "Entropy H(X) (alias: entropy)", arity: 1, maxOrder: true, rateBackend: true, doc: "#1-entropy--rates" },
  { value: "entropy_rate", label: "Entropy Rate Hdot(X) (alias: h_rate)", arity: 1, maxOrder: true, rateBackend: true, doc: "#1-entropy--rates" },
  { value: "joint_entropy", label: "Joint Entropy H(X,Y) (alias: h_xy)", arity: 2, maxOrder: true, rateBackend: true, doc: "#1-entropy--rates" },
  { value: "ce", label: "Conditional Entropy H(X|Y) (alias: conditional_entropy)", arity: 2, maxOrder: true, rateBackend: true, doc: "#1-entropy--rates" },
  { value: "xe", label: "Cross Entropy H(P,Q) (alias: cross_entropy)", arity: 2, maxOrder: true, rateBackend: true, doc: "#1-entropy--rates" },
  { value: "mi", label: "Mutual Information I(X;Y) (alias: mutual_info)", arity: 2, maxOrder: true, rateBackend: true, doc: "#2-mutual-information--dependence" },
  { value: "id", label: "Intrinsic Dependence (alias: intrinsic_dep)", arity: 1, maxOrder: true, rateBackend: true, doc: "#2-mutual-information--dependence" },
  { value: "ned", label: "Normalized Entropy Distance (NED)", arity: 2, maxOrder: true, rateBackend: true, doc: "#2-mutual-information--dependence" },
  { value: "ned_cons", label: "NED Conservative", arity: 2, maxOrder: true, rateBackend: true, doc: "#2-mutual-information--dependence" },
  { value: "nte", label: "Normalized Transform Effort (NTE)", arity: 2, maxOrder: true, rateBackend: true, doc: "#3-normalized-transform-effort-nte" },
  { value: "ncd", label: "Normalized Compression Distance (Vitanyi)", arity: 2, maxOrder: false, rateBackend: true, ncdBackend: true, method: false, doc: "#4-normalized-compression-distance-ncd" },
  { value: "ncd_sym", label: "NCD Symmetric (alias: ncd_sym_vitanyi)", arity: 2, maxOrder: false, rateBackend: true, ncdBackend: true, method: false, doc: "#4-normalized-compression-distance-ncd" },
  { value: "ncd_cons", label: "NCD Conservative", arity: 2, maxOrder: false, rateBackend: true, ncdBackend: true, method: false, doc: "#4-normalized-compression-distance-ncd" },
  { value: "ncd_sym_cons", label: "NCD Symmetric Conservative", arity: 2, maxOrder: false, rateBackend: true, ncdBackend: true, method: false, doc: "#4-normalized-compression-distance-ncd" },
  { value: "kl", label: "Kullback-Leibler Divergence (alias: kl_divergence)", arity: 2, maxOrder: false, rateBackend: false, doc: "#5-divergences--distances" },
  { value: "js", label: "Jensen-Shannon Divergence (alias: js_divergence)", arity: 2, maxOrder: false, rateBackend: false, doc: "#5-divergences--distances" },
  { value: "tvd", label: "Total Variation Distance", arity: 2, maxOrder: false, rateBackend: false, doc: "#5-divergences--distances" },
  { value: "nhd", label: "Normalized Hellinger Distance", arity: 2, maxOrder: false, rateBackend: false, doc: "#5-divergences--distances" },
  { value: "rt", label: "Resistance to Transformation (alias: resistance)", arity: 2, maxOrder: true, rateBackend: true, doc: "#6-resistance" },
];

const supportedRateBackends = new Set(HOSTED_RATE_BACKENDS);
const supportedNcdBackends = new Set(HOSTED_NCD_BACKENDS);

const cliExamples = [
  {
    name: "Entropy (H) of simple text",
    primitive: "h",
    maxOrder: "0",
    inputs: { file1: { kind: "text", data: "abababababababab" } },
  },
  {
    name: "Entropy rate (ROSAPlus) on periodic data",
    primitive: "entropy_rate",
    maxOrder: "-1",
    inputs: { file1: { kind: "text", data: "0101010101010101010101010101" } },
  },
  {
    name: "Mutual information of identical texts",
    primitive: "mi",
    maxOrder: "8",
    inputs: {
      file1: { kind: "text", data: "the quick brown fox jumps over the lazy dog" },
      file2: { kind: "text", data: "the quick brown fox jumps over the lazy dog" },
    },
  },
  {
    name: "NCD between compressible vs noisy text",
    primitive: "ncd",
    inputs: {
      file1: { kind: "text", data: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
      file2: { kind: "text", data: "ax9!qk2m7p4z1n8v5t0s3r6w2x9y" },
    },
  },
  {
    name: "TVD between two symbol streams",
    primitive: "tvd",
    inputs: {
      file1: { kind: "text", data: "00000011111111110000" },
      file2: { kind: "text", data: "01010101010101010101" },
    },
  },
  {
    name: "Entropy rate with RWKV7",
    primitive: "entropy_rate",
    maxOrder: "-1",
    rateBackend: "rwkv7",
    method: DEFAULT_HOSTED_RWKV_METHOD,
    inputs: {
      file1: { kind: "text", data: "ABABABAABABABAABABABAABABABA" },
    },
  },
  {
    name: "NCD with Mamba",
    primitive: "ncd",
    rateBackend: "mamba",
    ncdBackend: "mamba",
    method: DEFAULT_HOSTED_MAMBA_METHOD,
    inputs: {
      file1: { kind: "text", data: "theory theory theory compression" },
      file2: { kind: "text", data: "theory theory theory planning" },
    },
  },
];

const batchExamples = [
  {
    name: "Batch entropy",
    jsonl: '{"op":"entropy","text":"hello world","max_order":0}',
  },
  {
    name: "Batch mutual information",
    jsonl: '{"op":"mi","text_x":"0101010101","text_y":"0101010101","max_order":8,"rate_backend":"rosaplus"}',
  },
  {
    name: "Batch NCD (rate-ac)",
    jsonl: '{"op":"ncd","file1":"aaaaaa","file2":"aaabaa","ncd_backend":"rate-ac","rate_backend":"ctw","method":"16","variant":"vitanyi"}',
  },
];

const AIXI_PLANNER_INFO = {
  "mc-aixi": {
    label: "MC-AIXI",
    description: "Monte Carlo planning with a learned environment model and explicit rollout budget.",
  },
  aiqi: {
    label: "AIQI",
    description: "Discounted return-distribution planning with the same benchmark environments.",
  },
};

const AIXI_ENVIRONMENT_INFO = {
  "coin-flip": {
    label: "Coin Flip",
    description: "Predict the next outcome of a biased coin and watch the agent learn the latent bias.",
  },
  "biased-rock-paper-scissor": {
    label: "Biased Rock Paper Scissors",
    description: "Exploit a structured opponent in a small adversarial environment.",
  },
  "kuhn-poker": {
    label: "Kuhn Poker",
    description: "Single-card poker with hidden information and opponent-dependent decisions.",
  },
  tictactoe: {
    label: "Tic-Tac-Toe",
    description: "A compact board game where the evolving state can be inspected cell by cell.",
  },
  "extended-tiger": {
    label: "Extended Tiger",
    description: "A partial-observation control problem with listen/open/stand tradeoffs.",
  },
};

const AIXI_ALGORITHM_INFO = {
  "fac-ctw": {
    label: "FAC-CTW",
    description: "Factored context-tree weighting, typically the strongest symbolic default for these percept streams.",
  },
  "ac-ctw": {
    label: "AC-CTW",
    description: "Action-conditional CTW baseline with a compact context representation.",
  },
  rosa: {
    label: "ROSA+",
    description: "General-purpose rate estimator with a tunable Markov order budget.",
  },
  rwkv: {
    label: "RWKV",
    description: "Hosted online RWKV sequence model via a cfg method string; useful for neural comparisons.",
  },
  mamba: {
    label: "Mamba",
    description: "Hosted online selective state-space model via a cfg method string.",
  },
  mixture: {
    label: "Mixture",
    description: "Shared hosted mixture builder for both MC-AIXI and AIQI. Reuse the Primitive Runner mixture spec directly inside the browser planner.",
  },
};

const AIXI_ALGORITHM_OPTIONS = {
  "mc-aixi": ["fac-ctw", "ac-ctw", "rosa", "rwkv", "mamba", "mixture"],
  aiqi: ["fac-ctw", "ac-ctw", "rosa", "rwkv", "mamba", "mixture"],
};

const AIXI_DEFAULTS = {
  ctDepth: { "mc-aixi": 20, aiqi: 18 },
  learnCycles: {
    "mc-aixi": {
      "coin-flip": 800,
      "biased-rock-paper-scissor": 1200,
      "kuhn-poker": 1500,
      tictactoe: 350,
      "extended-tiger": 600,
    },
    aiqi: {
      "coin-flip": 900,
      "biased-rock-paper-scissor": 1200,
      "kuhn-poker": 1400,
      tictactoe: 400,
      "extended-tiger": 700,
    },
  },
  evalCycles: {
    "coin-flip": 160,
    "biased-rock-paper-scissor": 160,
    "kuhn-poker": 180,
    tictactoe: 80,
    "extended-tiger": 160,
  },
  agentHorizon: {
    "coin-flip": 2,
    "biased-rock-paper-scissor": 4,
    "kuhn-poker": 2,
    tictactoe: 2,
    "extended-tiger": 4,
  },
  numSimulations: {
    "coin-flip": 96,
    "biased-rock-paper-scissor": 120,
    "kuhn-poker": 180,
    tictactoe: 80,
    "extended-tiger": 120,
  },
  explorationRatio: {
    "coin-flip": 1.0,
    "biased-rock-paper-scissor": 0.6,
    "kuhn-poker": 1.4,
    tictactoe: 1.1,
    "extended-tiger": 1.2,
  },
  discountGamma: { "mc-aixi": 1.0, aiqi: 0.99 },
  exploreEpsilon: { "mc-aixi": 0.995, aiqi: 0.95 },
  exploreGamma: { "mc-aixi": 0.999, aiqi: 0.999 },
  baselineExploration: 0.01,
  returnHorizon: {
    "coin-flip": 2,
    "biased-rock-paper-scissor": 3,
    "kuhn-poker": 2,
    tictactoe: 2,
    "extended-tiger": 3,
  },
  returnBins: {
    "coin-flip": 8,
    "biased-rock-paper-scissor": 12,
    "kuhn-poker": 16,
    tictactoe: 16,
    "extended-tiger": 32,
  },
  augmentationPeriod: {
    "coin-flip": 2,
    "biased-rock-paper-scissor": 3,
    "kuhn-poker": 2,
    tictactoe: 2,
    "extended-tiger": 3,
  },
  observationKeyMode: "full",
  coinFlipProbability: 0.9,
  rosaMaxOrder: 20,
  stepChunk: 24,
  randomSeed: 7,
};

function createEmptyAixiState() {
  return {
    sessionId: null,
    requestSignature: "",
    response: null,
    initialStats: null,
    trace: [],
    playbackIndex: 0,
    followLive: true,
    autoRun: false,
    busy: false,
    timerId: 0,
    totalStepCycles: 0,
    totalComputeMs: 0,
    lastChunkLatencyMs: 0,
    recentChunks: [],
  };
}

let aixiState = createEmptyAixiState();

function clampValue(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatSignedNumber(value) {
  const numeric = Number(value || 0);
  return numeric > 0 ? `+${formatResultValue(numeric)}` : formatResultValue(numeric);
}

function formatAixiPercent(value) {
  const numeric = Number(value || 0);
  return `${(numeric * 100).toFixed(numeric >= 0.995 ? 0 : 1)}%`;
}

function compactText(value, maxLen = 80) {
  const text = String(value || "");
  if (text.length <= maxLen) return text;
  const half = Math.max(8, Math.floor((maxLen - 3) / 2));
  return `${text.slice(0, half)}...${text.slice(-half)}`;
}

function titleCaseToken(value) {
  return String(value || "")
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ");
}

function rewardToneClass(reward) {
  const numeric = Number(reward || 0);
  if (numeric > 0) return "reward-pos";
  if (numeric < 0) return "reward-neg";
  return "reward-flat";
}

function parseOptionalIntegerInput(element, label, min) {
  const raw = String(element?.value ?? "").trim();
  if (!raw) return undefined;
  return parseIntegerAtLeast(raw, label, min);
}

function parseOptionalFloatInput(element, label, options = {}) {
  const raw = String(element?.value ?? "").trim();
  if (!raw) return undefined;
  const value = parseFiniteNumber(raw, label);
  if (options.integer && !Number.isInteger(value)) {
    throw new Error(`${label} must be an integer.`);
  }
  if (options.min !== undefined && value < options.min) {
    throw new Error(`${label} must be >= ${options.min}.`);
  }
  if (options.max !== undefined && value > options.max) {
    throw new Error(`${label} must be <= ${options.max}.`);
  }
  if (options.exclusiveMin !== undefined && value <= options.exclusiveMin) {
    throw new Error(`${label} must be > ${options.exclusiveMin}.`);
  }
  if (options.exclusiveMax !== undefined && value >= options.exclusiveMax) {
    throw new Error(`${label} must be < ${options.exclusiveMax}.`);
  }
  return value;
}

function resolveAixiDefaults(planner, environment) {
  return {
    planner,
    environment,
    ctDepth: AIXI_DEFAULTS.ctDepth[planner],
    learnCycles: AIXI_DEFAULTS.learnCycles[planner][environment],
    evalCycles: AIXI_DEFAULTS.evalCycles[environment],
    discountGamma: AIXI_DEFAULTS.discountGamma[planner],
    exploreEpsilon: AIXI_DEFAULTS.exploreEpsilon[planner],
    exploreGamma: AIXI_DEFAULTS.exploreGamma[planner],
    agentHorizon: AIXI_DEFAULTS.agentHorizon[environment],
    numSimulations: AIXI_DEFAULTS.numSimulations[environment],
    explorationRatio: AIXI_DEFAULTS.explorationRatio[environment],
    baselineExploration: AIXI_DEFAULTS.baselineExploration,
    returnHorizon: AIXI_DEFAULTS.returnHorizon[environment],
    returnBins: AIXI_DEFAULTS.returnBins[environment],
    augmentationPeriod: AIXI_DEFAULTS.augmentationPeriod[environment],
    observationKeyMode: AIXI_DEFAULTS.observationKeyMode,
    coinFlipProbability: AIXI_DEFAULTS.coinFlipProbability,
    rosaMaxOrder: AIXI_DEFAULTS.rosaMaxOrder,
    stepChunk: AIXI_DEFAULTS.stepChunk,
    randomSeed: AIXI_DEFAULTS.randomSeed,
  };
}

function setAixiError(message) {
  if (!aixiUi.error) return;
  const text = String(message || "").trim();
  aixiUi.error.textContent = text;
  aixiUi.error.classList.toggle("hidden", !text);
}

function clearAixiTimer() {
  if (aixiState.timerId) {
    window.clearTimeout(aixiState.timerId);
    aixiState.timerId = 0;
  }
}

function stopAixiAutorun() {
  aixiState.autoRun = false;
  clearAixiTimer();
}

function parseKeyValueLabel(label) {
  const out = {};
  String(label || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const eqIndex = part.indexOf("=");
      if (eqIndex >= 0) {
        out[part.slice(0, eqIndex).trim()] = part.slice(eqIndex + 1).trim();
      } else {
        out.value = part;
      }
    });
  return out;
}

function extractTicTacToeRows(label) {
  const match = /board=([XO./]+)/.exec(String(label || ""));
  const rows = (match?.[1] || ".../.../...").split("/");
  return rows.length === 3 ? rows : ["...", "...", "..."];
}

function extractTicTacToeCells(label) {
  return extractTicTacToeRows(label)
    .join("")
    .padEnd(9, ".")
    .slice(0, 9)
    .split("");
}

function renderTicTacToeBoardCard(role, title, subtitle, cells, options = {}) {
  const {
    targetIndex = null,
    illegalTarget = false,
    agentMoveIndices = [],
    opponentMoveIndices = [],
  } = options;
  const agentSet = new Set(agentMoveIndices);
  const opponentSet = new Set(opponentMoveIndices);

  return `
    <section class="aixi-ttt-card" data-ttt-role="${escapeHtmlAttr(role)}">
      <header class="aixi-ttt-card-head">
        <div class="aixi-ttt-card-title">${escapeHtmlText(title)}</div>
        ${subtitle ? `<div class="aixi-ttt-card-subtitle">${escapeHtmlText(subtitle)}</div>` : ""}
      </header>
      <div class="aixi-ttt-board">
        ${cells
          .map((cell, index) => {
            const classes = [`cell-${cell === "." ? "empty" : cell.toLowerCase()}`];
            if (index === targetIndex) {
              classes.push("cell-target");
              if (illegalTarget) classes.push("cell-target-illegal");
            }
            if (agentSet.has(index)) classes.push("cell-agent-new");
            if (opponentSet.has(index)) classes.push("cell-opponent-new");
            return `
              <div class="aixi-ttt-cell ${classes.join(" ")}">
                <span>${cell === "." ? "" : escapeHtmlText(cell)}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function getAixiSelectionIds() {
  return {
    planner: aixiUi.planner?.value || "mc-aixi",
    environment: aixiUi.environment?.value || "coin-flip",
    algorithm: aixiUi.algorithm?.value || "fac-ctw",
  };
}

function syncAixiAlgorithmOptions() {
  if (!aixiUi.algorithm || !aixiUi.planner) return;
  const planner = aixiUi.planner.value || "mc-aixi";
  const allowed = AIXI_ALGORITHM_OPTIONS[planner] || AIXI_ALGORITHM_OPTIONS["mc-aixi"];
  const current = aixiUi.algorithm.value;
  const nextValue = allowed.includes(current) ? current : allowed[0];
  const nextMarkup = allowed
    .map((value) => `<option value="${value}">${escapeHtmlText(AIXI_ALGORITHM_INFO[value].label)}</option>`)
    .join("");

  if (aixiUi.algorithm.innerHTML !== nextMarkup) {
    aixiUi.algorithm.innerHTML = nextMarkup;
  }
  aixiUi.algorithm.value = nextValue;
}

function syncAixiMethodField(force = false) {
  if (!aixiUi.modelMethod || !aixiUi.algorithm) return;
  const algorithm = aixiUi.algorithm.value;
  const previous = aixiUi.modelMethod.dataset.algorithm || "";
  if (algorithm === "rwkv") {
    if (force || previous !== "rwkv" || !aixiUi.modelMethod.value.trim()) {
      aixiUi.modelMethod.value = DEFAULT_HOSTED_RWKV_METHOD;
    }
  } else if (algorithm === "mamba") {
    if (force || previous !== "mamba" || !aixiUi.modelMethod.value.trim()) {
      aixiUi.modelMethod.value = DEFAULT_HOSTED_MAMBA_METHOD;
    }
  }
  aixiUi.modelMethod.dataset.algorithm = algorithm;
}

function applyAixiDefaults() {
  if (!aixiUi.planner || !aixiUi.environment) return;
  syncAixiAlgorithmOptions();
  const { planner, environment } = getAixiSelectionIds();
  const defaults = resolveAixiDefaults(planner, environment);
  aixiUi.learnCycles.value = defaults.learnCycles;
  aixiUi.evalCycles.value = defaults.evalCycles;
  aixiUi.ctDepth.value = defaults.ctDepth;
  aixiUi.randomSeed.value = defaults.randomSeed;
  aixiUi.exploreEpsilon.value = defaults.exploreEpsilon;
  aixiUi.exploreGamma.value = defaults.exploreGamma;
  aixiUi.discountGamma.value = defaults.discountGamma;
  aixiUi.agentHorizon.value = defaults.agentHorizon;
  aixiUi.numSimulations.value = defaults.numSimulations;
  aixiUi.explorationRatio.value = defaults.explorationRatio;
  aixiUi.baselineExploration.value = defaults.baselineExploration;
  aixiUi.returnHorizon.value = defaults.returnHorizon;
  aixiUi.returnBins.value = defaults.returnBins;
  aixiUi.augmentationPeriod.value = defaults.augmentationPeriod;
  aixiUi.historyPruneKeepSteps.value = "";
  aixiUi.observationKeyMode.value = defaults.observationKeyMode;
  aixiUi.coinFlipProbability.value = defaults.coinFlipProbability;
  aixiUi.rosaMaxOrder.value = defaults.rosaMaxOrder;
  aixiUi.stepChunk.value = defaults.stepChunk;
  syncAixiMethodField(true);
}

function updateAixiConfigVisibility() {
  syncAixiAlgorithmOptions();
  const { planner, environment, algorithm } = getAixiSelectionIds();
  document.querySelectorAll(".aixi-mc-only").forEach((node) => {
    node.classList.toggle("hidden", planner !== "mc-aixi");
  });
  document.querySelectorAll(".aixi-aiqi-only").forEach((node) => {
    node.classList.toggle("hidden", planner !== "aiqi");
  });
  document.querySelectorAll(".aixi-coin-only").forEach((node) => {
    node.classList.toggle("hidden", environment !== "coin-flip");
  });
  document.querySelectorAll(".aixi-rosa-only").forEach((node) => {
    node.classList.toggle("hidden", algorithm !== "rosa");
  });
  document.querySelectorAll(".aixi-neural-only").forEach((node) => {
    node.classList.toggle("hidden", algorithm !== "rwkv" && algorithm !== "mamba");
  });

  const plannerInfo = AIXI_PLANNER_INFO[planner];
  const environmentInfo = AIXI_ENVIRONMENT_INFO[environment];
  const algorithmInfo = AIXI_ALGORITHM_INFO[algorithm];

  if (aixiUi.plannerNote) {
    aixiUi.plannerNote.innerHTML = `<strong>${escapeHtmlText(plannerInfo.label)}</strong><span>${escapeHtmlText(plannerInfo.description)}</span>`;
  }
  if (aixiUi.environmentNote) {
    aixiUi.environmentNote.innerHTML = `<strong>${escapeHtmlText(environmentInfo.label)}</strong><span>${escapeHtmlText(environmentInfo.description)}</span>`;
  }
  if (aixiUi.algorithmNote) {
    aixiUi.algorithmNote.innerHTML = `<strong>${escapeHtmlText(algorithmInfo.label)}</strong><span>${escapeHtmlText(algorithmInfo.description)}</span>`;
  }

  syncAixiMethodField(false);
  renderMixturePanels();
}

function collectAixiStartRequest() {
  const { planner, environment, algorithm } = getAixiSelectionIds();
  const request = {
    op: "aixi_demo_start",
    planner,
    environment,
    algorithm,
    learn_cycles: parseOptionalIntegerInput(aixiUi.learnCycles, "Learn cycles", 0),
    eval_cycles: parseOptionalIntegerInput(aixiUi.evalCycles, "Eval cycles", 0),
    ct_depth: parseOptionalIntegerInput(aixiUi.ctDepth, "CT depth", 1),
    random_seed: parseOptionalIntegerInput(aixiUi.randomSeed, "Random seed", 0),
    explore_epsilon: parseOptionalFloatInput(aixiUi.exploreEpsilon, "Explore epsilon", { min: 0, max: 1 }),
    explore_gamma: parseOptionalFloatInput(aixiUi.exploreGamma, "Explore gamma", { min: 0, max: 1 }),
    discount_gamma: parseOptionalFloatInput(
      aixiUi.discountGamma,
      "Discount gamma",
      planner === "aiqi" ? { exclusiveMin: 0, exclusiveMax: 1 } : { min: 0, max: 1 },
    ),
  };

  if (planner === "mc-aixi") {
    request.agent_horizon = parseOptionalIntegerInput(aixiUi.agentHorizon, "Agent horizon", 1);
    request.num_simulations = parseOptionalIntegerInput(aixiUi.numSimulations, "Simulations", 1);
    request.exploration_exploitation_ratio = parseOptionalFloatInput(
      aixiUi.explorationRatio,
      "Explore / exploit ratio",
      { exclusiveMin: 0 },
    );
  }

  if (planner === "aiqi") {
    request.baseline_exploration = parseOptionalFloatInput(
      aixiUi.baselineExploration,
      "Baseline exploration",
      { exclusiveMin: 0, max: 1 },
    );
    request.return_horizon = parseOptionalIntegerInput(aixiUi.returnHorizon, "Return horizon", 1);
    request.return_bins = parseOptionalIntegerInput(aixiUi.returnBins, "Return bins", 1);
    request.augmentation_period = parseOptionalIntegerInput(aixiUi.augmentationPeriod, "Augmentation period", 1);
    request.history_prune_keep_steps = parseOptionalIntegerInput(
      aixiUi.historyPruneKeepSteps,
      "History prune keep steps",
      1,
    );
    request.observation_key_mode = String(aixiUi.observationKeyMode?.value || "full");
  }

  if (environment === "coin-flip") {
    request.coin_flip_probability = parseOptionalFloatInput(
      aixiUi.coinFlipProbability,
      "Coin flip probability",
      { exclusiveMin: 0, exclusiveMax: 1 },
    );
  }

  if (algorithm === "rosa") {
    request.rosa_max_order = parseOptionalIntegerInput(aixiUi.rosaMaxOrder, "ROSA max_order", 0);
  }
  if (algorithm === "mixture") {
    request.mixture_spec = mixtureSpecForWasm();
  }
  if (algorithm === "rwkv" || algorithm === "mamba") {
    request.model_method = String(aixiUi.modelMethod?.value || "").trim()
      || (algorithm === "rwkv" ? DEFAULT_HOSTED_RWKV_METHOD : DEFAULT_HOSTED_MAMBA_METHOD);
  }

  return Object.fromEntries(
    Object.entries(request).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function currentAixiRequestSignature() {
  try {
    return JSON.stringify(collectAixiStartRequest());
  } catch {
    return "";
  }
}

function runAixiRequest(request) {
  if (typeof window.__infotheoryWorkspace !== "function") {
    throw new Error("WASM workspace not loaded");
  }
  const result = normalizeWorkspaceValue(window.__infotheoryWorkspace(request));
  if (!result || result.ok === false) {
    throw new Error(result?.error || "AIXI demo request failed");
  }
  return result;
}

function destroyAixiSessionSilently() {
  stopAixiAutorun();
  const sessionId = aixiState.sessionId;
  if (!sessionId) return;
  try {
    runAixiRequest({ op: "aixi_demo_destroy", session_id: sessionId });
  } catch {
    // Best effort only.
  }
}

function recordAixiResponse(response, durationMs) {
  if (response.op === "aixi_demo_start") {
    aixiState.trace = [];
    aixiState.initialStats = response.stats ? JSON.parse(JSON.stringify(response.stats)) : null;
    aixiState.totalStepCycles = 0;
    aixiState.totalComputeMs = 0;
    aixiState.lastChunkLatencyMs = 0;
    aixiState.recentChunks = [];
    aixiState.followLive = true;
  }

  const newSteps = Array.isArray(response.new_steps) ? response.new_steps : [];
  if (newSteps.length) {
    aixiState.trace.push(...newSteps);
    if (durationMs > 0) {
      aixiState.totalStepCycles += newSteps.length;
      aixiState.totalComputeMs += durationMs;
      aixiState.lastChunkLatencyMs = durationMs;
      aixiState.recentChunks.push({ cycles: newSteps.length, durationMs });
      if (aixiState.recentChunks.length > 10) {
        aixiState.recentChunks.shift();
      }
    }
  }

  aixiState.sessionId = response.session_id ?? aixiState.sessionId;
  aixiState.response = response;
  if (aixiState.followLive || response.op === "aixi_demo_start") {
    aixiState.playbackIndex = aixiState.trace.length;
  } else {
    aixiState.playbackIndex = clampValue(aixiState.playbackIndex, 0, aixiState.trace.length);
  }
  if (response.done) {
    stopAixiAutorun();
  }
}

function startAixiSession() {
  const request = collectAixiStartRequest();
  const signature = JSON.stringify(request);
  destroyAixiSessionSilently();
  aixiState = createEmptyAixiState();
  aixiState.requestSignature = signature;
  const response = runAixiRequest(request);
  recordAixiResponse(response, 0);
  aixiState.requestSignature = signature;
  return response;
}

function aixiSessionNeedsRestart() {
  if (!aixiState.sessionId || !aixiState.response) return true;
  if (aixiState.response.done) return true;
  const signature = currentAixiRequestSignature();
  return Boolean(signature) && signature !== aixiState.requestSignature;
}

function parseAixiStepChunk() {
  const value = parseOptionalIntegerInput(aixiUi.stepChunk, "Step chunk", 1) ?? AIXI_DEFAULTS.stepChunk;
  return clampValue(value, 1, 256);
}

function performAixiStep(maxCycles) {
  if (!aixiState.sessionId) {
    throw new Error("Start a session before stepping.");
  }
  const startedAt = performance.now();
  aixiState.busy = true;
  try {
    const response = runAixiRequest({
      op: "aixi_demo_step",
      session_id: aixiState.sessionId,
      max_cycles: clampValue(maxCycles, 1, 256),
    });
    recordAixiResponse(response, performance.now() - startedAt);
    return response;
  } finally {
    aixiState.busy = false;
  }
}

function recentAixiCyclesPerSecond() {
  if (!aixiState.recentChunks.length) return 0;
  const totals = aixiState.recentChunks.reduce((acc, chunk) => {
    acc.cycles += chunk.cycles;
    acc.durationMs += chunk.durationMs;
    return acc;
  }, { cycles: 0, durationMs: 0 });
  return totals.durationMs > 0 ? (totals.cycles * 1000) / totals.durationMs : 0;
}

function selectedAixiPlayback() {
  const traceLen = aixiState.trace.length;
  const index = clampValue(Number(aixiState.playbackIndex) || 0, 0, traceLen);
  const initialObservation = aixiState.initialStats?.current_observation_label
    || aixiState.response?.stats?.current_observation_label
    || "none";
  const initialReward = aixiState.initialStats?.current_reward ?? 0;
  if (!traceLen || index === 0) {
    return {
      index,
      traceLen,
      step: null,
      phaseLabel: "Initial",
      observationBeforeLabel: initialObservation,
      observationAfterLabel: initialObservation,
      rewardBefore: initialReward,
      rewardAfter: initialReward,
      cumulativeReward: 0,
      actionLabel: null,
    };
  }
  const step = aixiState.trace[index - 1];
  return {
    index,
    traceLen,
    step,
    phaseLabel: titleCaseToken(step.phase),
    observationBeforeLabel: step.observation_before_label,
    observationAfterLabel: step.observation_after_label,
    rewardBefore: step.reward_before,
    rewardAfter: step.reward_after,
    cumulativeReward: step.cumulative_reward,
    actionLabel: step.action_label,
  };
}

function buildAixiChartSvg() {
  if (!aixiState.trace.length) {
    return `<div class="aixi-empty-state">Cumulative reward will appear here as the run advances.</div>`;
  }

  const width = 560;
  const height = 220;
  const pad = 22;
  const values = aixiState.trace.map((step) => Number(step.cumulative_reward || 0));
  let minValue = Math.min(0, ...values);
  let maxValue = Math.max(0, ...values);
  if (minValue === maxValue) {
    minValue -= 1;
    maxValue += 1;
  }
  const xScale = (index) => {
    if (aixiState.trace.length <= 1) return pad + (width - pad * 2) / 2;
    return pad + (index / (aixiState.trace.length - 1)) * (width - pad * 2);
  };
  const yScale = (value) => {
    const ratio = (value - minValue) / (maxValue - minValue);
    return height - pad - ratio * (height - pad * 2);
  };
  const points = aixiState.trace
    .map((step, index) => `${xScale(index).toFixed(2)},${yScale(Number(step.cumulative_reward || 0)).toFixed(2)}`)
    .join(" ");
  const fillPath = `M ${pad} ${height - pad} ${points ? `L ${points}` : ""} L ${width - pad} ${height - pad} Z`;
  const zeroY = yScale(0);
  const selection = selectedAixiPlayback();
  const selectedPoint = selection.step
    ? {
      x: xScale(selection.index - 1),
      y: yScale(Number(selection.step.cumulative_reward || 0)),
    }
    : null;
  const learnCycles = Number(aixiState.response?.progress?.learn_cycles || 0);
  const learnBoundary = learnCycles > 0 && learnCycles <= aixiState.trace.length
    ? xScale(Math.max(0, learnCycles - 1))
    : null;

  return `
    <svg class="aixi-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Cumulative reward chart">
      <rect x="${pad}" y="${pad}" width="${width - pad * 2}" height="${height - pad * 2}" rx="10" ry="10" class="aixi-chart-bg" />
      ${learnBoundary ? `<line x1="${learnBoundary}" y1="${pad}" x2="${learnBoundary}" y2="${height - pad}" class="aixi-chart-boundary" />` : ""}
      <line x1="${pad}" y1="${zeroY}" x2="${width - pad}" y2="${zeroY}" class="aixi-chart-baseline" />
      <path d="${fillPath}" class="aixi-chart-fill" />
      <polyline points="${points}" class="aixi-chart-line" />
      ${selectedPoint ? `<circle cx="${selectedPoint.x}" cy="${selectedPoint.y}" r="5" class="aixi-chart-point" />` : ""}
      <text x="${pad}" y="${pad - 4}" class="aixi-chart-label">${escapeHtmlText(formatSignedNumber(maxValue))}</text>
      <text x="${pad}" y="${height - 4}" class="aixi-chart-label">${escapeHtmlText(formatSignedNumber(minValue))}</text>
    </svg>
  `;
}

function renderAixiBoardVisual() {
  if (!aixiUi.board) return;
  const selection = selectedAixiPlayback();
  const environmentId = aixiState.response?.environment?.id || getAixiSelectionIds().environment;
  const environment = aixiState.response?.environment || AIXI_ENVIRONMENT_INFO[environmentId];
  const actionLabel = selection.actionLabel ? titleCaseToken(selection.actionLabel) : "Pending";
  const rewardClass = rewardToneClass(selection.rewardAfter);
  const summaryRow = `
    <div class="aixi-pill-row">
      <span class="aixi-pill ${rewardClass}">Reward ${formatSignedNumber(selection.rewardAfter)}</span>
      <span class="aixi-pill">Cumulative ${formatSignedNumber(selection.cumulativeReward)}</span>
      <span class="aixi-pill">${selection.phaseLabel}</span>
    </div>
  `;

  if (!aixiState.response) {
    const info = AIXI_ENVIRONMENT_INFO[environmentId];
    aixiUi.board.innerHTML = `
      <div class="aixi-empty-state">
        <strong>${escapeHtmlText(info.label)}</strong>
        <p>${escapeHtmlText(info.description)}</p>
        <p>Start or run the planner to generate the live trace and environment view.</p>
      </div>
    `;
    return;
  }

  if (environmentId === "coin-flip") {
    const recent = aixiState.trace
      .slice(Math.max(0, selection.index - 8), selection.index)
      .map((step) => step.observation_after_label.includes("heads") ? "H" : "T");
    const observed = selection.observationAfterLabel.includes("heads") ? "Heads" : "Tails";
    aixiUi.board.innerHTML = `
      <div class="aixi-visual-title">${escapeHtmlText(environment.label)}</div>
      <p>${escapeHtmlText(environment.description)}</p>
      <div class="aixi-coin-stage">
        <div class="aixi-coin-face">${escapeHtmlText(observed.slice(0, 1))}</div>
        <div class="aixi-coin-meta">
          <div><strong>Prediction</strong> ${escapeHtmlText(actionLabel)}</div>
          <div><strong>Observed</strong> ${escapeHtmlText(observed)}</div>
        </div>
      </div>
      ${summaryRow}
      <div class="aixi-sequence">${recent.map((item) => `<span class="aixi-seq-token">${item}</span>`).join("")}</div>
    `;
    return;
  }

  if (environmentId === "biased-rock-paper-scissor") {
    const opponent = titleCaseToken(selection.observationAfterLabel.replace(/^opponent=/, ""));
    aixiUi.board.innerHTML = `
      <div class="aixi-visual-title">${escapeHtmlText(environment.label)}</div>
      <p>${escapeHtmlText(environment.description)}</p>
      <div class="aixi-versus">
        <div class="aixi-versus-card">
          <div class="aixi-versus-label">Agent</div>
          <div class="aixi-versus-move">${escapeHtmlText(actionLabel)}</div>
        </div>
        <div class="aixi-versus-card">
          <div class="aixi-versus-label">Opponent</div>
          <div class="aixi-versus-move">${escapeHtmlText(opponent)}</div>
        </div>
      </div>
      ${summaryRow}
      <div class="aixi-board-caption">Observation after step: ${escapeHtmlText(selection.observationAfterLabel)}</div>
    `;
    return;
  }

  if (environmentId === "kuhn-poker") {
    const before = parseKeyValueLabel(selection.observationBeforeLabel);
    aixiUi.board.innerHTML = `
      <div class="aixi-visual-title">${escapeHtmlText(environment.label)}</div>
      <p>${escapeHtmlText(environment.description)}</p>
      <div class="aixi-key-card-grid">
        <div class="aixi-key-card"><span>Card</span><strong>${escapeHtmlText(before.card || "?")}</strong></div>
        <div class="aixi-key-card"><span>Opponent</span><strong>${escapeHtmlText(titleCaseToken(before.opponent || "?"))}</strong></div>
        <div class="aixi-key-card"><span>Action</span><strong>${escapeHtmlText(actionLabel)}</strong></div>
      </div>
      ${summaryRow}
      <div class="aixi-board-caption">Decision state: ${escapeHtmlText(selection.observationBeforeLabel)}</div>
    `;
    return;
  }

  if (environmentId === "tictactoe") {
    const beforeCells = extractTicTacToeCells(selection.observationBeforeLabel);
    const afterCells = extractTicTacToeCells(selection.observationAfterLabel);
    const actionIndex = Number.isInteger(selection.step?.action)
      && selection.step.action >= 0
      && selection.step.action < 9
      ? selection.step.action
      : null;
    const actionWasLegal = actionIndex != null && beforeCells[actionIndex] === ".";
    const boardReset = actionWasLegal
      && afterCells.every((cell) => cell === ".")
      && beforeCells.some((cell) => cell !== ".");
    const agentMoveIndices = [];
    const opponentMoveIndices = [];
    if (!boardReset) {
      afterCells.forEach((cell, index) => {
        if (cell === beforeCells[index]) return;
        if (index === actionIndex && cell === "X") {
          agentMoveIndices.push(index);
        } else if (cell === "O") {
          opponentMoveIndices.push(index);
        }
      });
    }

    let outcomeTitle = "Observed post-step board";
    let outcomeSubtitle = "Each full step includes the benchmark opponent's reply.";
    let transitionNote = "Action target shown on the decision board below.";
    let tttStatusPill = `<span class="aixi-pill">Opponent reply included</span>`;

    if (actionIndex == null) {
      outcomeSubtitle = "No valid Tic-Tac-Toe action index was recorded for this step.";
      transitionNote = "Trace metadata did not include a standard board action.";
    } else if (!actionWasLegal) {
      outcomeTitle = "Observed board after illegal action";
      outcomeSubtitle = "The selected square was already occupied, so the board stayed unchanged.";
      transitionNote = "Illegal move: Tic-Tac-Toe returns reward -3 and leaves the board untouched.";
      tttStatusPill = `<span class="aixi-pill reward-neg">Illegal move</span>`;
    } else if (boardReset) {
      outcomeTitle = "Board after automatic reset";
      if (selection.rewardAfter > 1) {
        outcomeSubtitle = "The agent completed a winning line and the environment immediately reset.";
        tttStatusPill = `<span class="aixi-pill reward-pos">Agent win + reset</span>`;
      } else if (selection.rewardAfter < 0) {
        outcomeSubtitle = "The benchmark opponent ended the game during the same step and the environment reset.";
        tttStatusPill = `<span class="aixi-pill reward-neg">Opponent win + reset</span>`;
      } else {
        outcomeSubtitle = "The game reached a draw and the environment immediately reset.";
        tttStatusPill = `<span class="aixi-pill reward-flat">Draw + reset</span>`;
      }
      transitionNote = "The observed state is empty because terminal Tic-Tac-Toe games auto-reset before the next cycle.";
    } else if (!opponentMoveIndices.length) {
      outcomeSubtitle = "Only the agent move changed the board on this step.";
      tttStatusPill = `<span class="aixi-pill">Agent move applied</span>`;
    }

    aixiUi.board.innerHTML = `
      <div class="aixi-visual-title">${escapeHtmlText(environment.label)}</div>
      <div class="aixi-ttt-panel">
        <p class="aixi-ttt-intro">Agent plays as <strong>X</strong>; the benchmark random opponent plays as <strong>O</strong>.</p>
        <div class="aixi-ttt-legend">
          <span class="aixi-ttt-legend-chip agent">Agent X</span>
          <span class="aixi-ttt-legend-chip opponent">Benchmark O</span>
        </div>
        <div class="aixi-ttt-stage">
          ${renderTicTacToeBoardCard(
            "decision",
            "Decision board",
            actionWasLegal ? "State before the chosen move." : "Target square was already occupied.",
            beforeCells,
            { targetIndex: actionIndex, illegalTarget: actionIndex != null && !actionWasLegal },
          )}
          ${renderTicTacToeBoardCard(
            "outcome",
            outcomeTitle,
            outcomeSubtitle,
            afterCells,
            { agentMoveIndices, opponentMoveIndices },
          )}
        </div>
      </div>
      <div class="aixi-pill-row">
        ${tttStatusPill}
        ${summaryRow.replace('<div class="aixi-pill-row">', "").replace("</div>", "")}
      </div>
      <div class="aixi-board-caption">Action target: ${escapeHtmlText(actionLabel)}</div>
      <div class="aixi-board-caption">${escapeHtmlText(transitionNote)}</div>
    `;
    return;
  }

  const tiger = parseKeyValueLabel(selection.observationAfterLabel);
  aixiUi.board.innerHTML = `
    <div class="aixi-visual-title">${escapeHtmlText(environment.label)}</div>
    <p>${escapeHtmlText(environment.description)}</p>
    <div class="aixi-key-card-grid">
      <div class="aixi-key-card"><span>Posture</span><strong>${escapeHtmlText(titleCaseToken(tiger.value || selection.observationAfterLabel.split(",")[0] || "unknown"))}</strong></div>
      <div class="aixi-key-card"><span>Signal</span><strong>${escapeHtmlText(titleCaseToken(tiger.signal || "silent"))}</strong></div>
      <div class="aixi-key-card"><span>Action</span><strong>${escapeHtmlText(actionLabel)}</strong></div>
    </div>
    ${summaryRow}
    <div class="aixi-board-caption">Observation after step: ${escapeHtmlText(selection.observationAfterLabel)}</div>
  `;
}

function renderAixiSummaryPanel() {
  if (!aixiUi.summary) return;
  if (!aixiState.response) {
    const ids = getAixiSelectionIds();
    const defaults = resolveAixiDefaults(ids.planner, ids.environment);
    aixiUi.summary.innerHTML = `
      <div class="aixi-summary-grid">
        <div class="aixi-kpi"><span>Planner</span><strong>${escapeHtmlText(AIXI_PLANNER_INFO[ids.planner].label)}</strong></div>
        <div class="aixi-kpi"><span>Environment</span><strong>${escapeHtmlText(AIXI_ENVIRONMENT_INFO[ids.environment].label)}</strong></div>
        <div class="aixi-kpi"><span>Model</span><strong>${escapeHtmlText(AIXI_ALGORITHM_INFO[ids.algorithm].label)}</strong></div>
        <div class="aixi-kpi"><span>Default budget</span><strong>${defaults.learnCycles + defaults.evalCycles} cycles</strong></div>
      </div>
    `;
    return;
  }

  const { progress, stats, config, environment } = aixiState.response;
  const methodSummary = config.model_method ? compactText(config.model_method, 56) : null;
  aixiUi.summary.innerHTML = `
    <div class="aixi-summary-grid">
      <div class="aixi-kpi"><span>Total reward</span><strong>${formatSignedNumber(stats.total_reward)}</strong></div>
      <div class="aixi-kpi"><span>Eval average</span><strong>${stats.eval_average_reward == null ? "n/a" : formatResultValue(stats.eval_average_reward)}</strong></div>
      <div class="aixi-kpi"><span>Trace length</span><strong>${aixiState.trace.length}</strong></div>
      <div class="aixi-kpi"><span>Actions</span><strong>${environment.agent_actions}</strong></div>
      <div class="aixi-kpi"><span>Learn / eval</span><strong>${progress.learn_completed} / ${progress.eval_completed}</strong></div>
      <div class="aixi-kpi"><span>Current observation</span><strong>${escapeHtmlText(stats.current_observation_label)}</strong></div>
    </div>
    <div class="aixi-config-list">
      <div><strong>Resolved model:</strong> ${escapeHtmlText(AIXI_ALGORITHM_INFO[config.algorithm]?.label || config.algorithm)}</div>
      <div><strong>Resolved environment:</strong> ${escapeHtmlText(environment.label)}</div>
      <div><strong>CT depth:</strong> ${config.ct_depth}</div>
      ${config.agent_horizon != null ? `<div><strong>Horizon:</strong> ${config.agent_horizon}</div>` : ""}
      ${config.num_simulations != null ? `<div><strong>Simulations:</strong> ${config.num_simulations}</div>` : ""}
      ${config.exploration_exploitation_ratio != null ? `<div><strong>Explore / exploit:</strong> ${formatResultValue(config.exploration_exploitation_ratio)}</div>` : ""}
      ${config.baseline_exploration != null ? `<div><strong>Baseline exploration:</strong> ${formatResultValue(config.baseline_exploration)}</div>` : ""}
      ${config.return_horizon != null ? `<div><strong>Return horizon:</strong> ${config.return_horizon}</div>` : ""}
      ${config.return_bins != null ? `<div><strong>Return bins:</strong> ${config.return_bins}</div>` : ""}
      ${config.mixture_kind ? `<div><strong>Mixture kind:</strong> ${escapeHtmlText(titleCaseToken(config.mixture_kind))}</div>` : ""}
      ${config.mixture_schedule ? `<div><strong>Mixture schedule:</strong> ${escapeHtmlText(titleCaseToken(config.mixture_schedule))}</div>` : ""}
      ${config.mixture_expert_count != null ? `<div><strong>Mixture experts:</strong> ${config.mixture_expert_count}</div>` : ""}
      ${config.rosa_max_order != null ? `<div><strong>ROSA max_order:</strong> ${config.rosa_max_order}</div>` : ""}
      ${methodSummary ? `<div><strong>Method:</strong> <code>${escapeHtmlText(methodSummary)}</code></div>` : ""}
    </div>
  `;
}

function renderAixiStepDetailsPanel() {
  if (!aixiUi.stepDetails) return;
  const selection = selectedAixiPlayback();
  if (!aixiState.response) {
    aixiUi.stepDetails.innerHTML = `<div class="aixi-empty-state">Start a run to inspect transitions, rewards, and percept updates.</div>`;
    return;
  }
  if (!selection.step) {
    aixiUi.stepDetails.innerHTML = `
      <div class="aixi-detail-list">
        <div><strong>State:</strong> initial percept stream</div>
        <div><strong>Observation:</strong> ${escapeHtmlText(selection.observationAfterLabel)}</div>
        <div><strong>Reward:</strong> ${formatSignedNumber(selection.rewardAfter)}</div>
      </div>
    `;
    return;
  }
  const step = selection.step;
  aixiUi.stepDetails.innerHTML = `
    <div class="aixi-detail-list">
      <div><strong>Cycle:</strong> ${step.cycle}</div>
      <div><strong>Phase:</strong> ${escapeHtmlText(titleCaseToken(step.phase))} (${step.phase_step})</div>
      <div><strong>Action:</strong> ${escapeHtmlText(step.action_label)} [${step.action}]</div>
      <div><strong>Observation before:</strong> ${escapeHtmlText(step.observation_before_label)}</div>
      <div><strong>Reward before:</strong> ${formatSignedNumber(step.reward_before)}</div>
      <div><strong>Observation after:</strong> ${escapeHtmlText(step.observation_after_label)}</div>
      <div><strong>Reward after:</strong> ${formatSignedNumber(step.reward_after)}</div>
      <div><strong>Cumulative reward:</strong> ${formatSignedNumber(step.cumulative_reward)}</div>
    </div>
  `;
}

function renderAixiTraceWindow() {
  if (!aixiUi.traceTable) return;
  if (!aixiState.trace.length) {
    aixiUi.traceTable.innerHTML = `<div class="aixi-empty-state">Trace rows appear here as soon as the planner takes actions.</div>`;
    return;
  }
  const selected = selectedAixiPlayback();
  const center = selected.index || aixiState.trace.length;
  const start = Math.max(0, center - 6);
  const end = Math.min(aixiState.trace.length, start + 12);
  aixiUi.traceTable.innerHTML = aixiState.trace
    .slice(start, end)
    .map((step, localIndex) => {
      const absoluteIndex = start + localIndex + 1;
      return `
        <button
          type="button"
          class="aixi-trace-row ${absoluteIndex === selected.index ? "active" : ""} ${rewardToneClass(step.reward_after)}"
          data-trace-index="${absoluteIndex}"
        >
          <span class="aixi-trace-cycle">#${step.cycle}</span>
          <span>${escapeHtmlText(step.action_label)}</span>
          <span>${escapeHtmlText(step.observation_after_label)}</span>
          <span>${formatSignedNumber(step.reward_after)}</span>
        </button>
      `;
    })
    .join("");
}

function renderAixiProgressPanel() {
  const response = aixiState.response;
  if (!response) {
    if (aixiUi.progressLabel) aixiUi.progressLabel.textContent = "Awaiting run";
    if (aixiUi.progressCaption) aixiUi.progressCaption.textContent = "Start a session to stream the trajectory here.";
    if (aixiUi.phase) aixiUi.phase.textContent = "Idle";
    if (aixiUi.speed) aixiUi.speed.textContent = "0 cyc/s";
    if (aixiUi.chunkLatency) aixiUi.chunkLatency.textContent = "0 ms";
    if (aixiUi.progressFill) aixiUi.progressFill.style.width = "0%";
    if (aixiUi.progressNumbers) aixiUi.progressNumbers.textContent = "0 / 0 cycles";
    if (aixiUi.progressReward) aixiUi.progressReward.textContent = "Reward 0";
    return;
  }

  const progress = response.progress;
  const stats = response.stats;
  const percent = clampValue((progress.percent_complete || 0) * 100, 0, 100);
  if (aixiUi.progressLabel) {
    aixiUi.progressLabel.textContent = `${response.planner_label} on ${response.environment.label}`;
  }
  if (aixiUi.progressCaption) {
    aixiUi.progressCaption.textContent = `${progress.learn_completed}/${progress.learn_cycles} learn, ${progress.eval_completed}/${progress.eval_cycles} eval`;
  }
  if (aixiUi.phase) aixiUi.phase.textContent = response.done ? "Done" : progress.phase_label;
  if (aixiUi.speed) {
    const speed = recentAixiCyclesPerSecond();
    aixiUi.speed.textContent = speed > 0 ? `${formatResultValue(speed)} cyc/s` : "0 cyc/s";
  }
  if (aixiUi.chunkLatency) {
    aixiUi.chunkLatency.textContent = aixiState.lastChunkLatencyMs > 0
      ? `${formatResultValue(aixiState.lastChunkLatencyMs)} ms`
      : "0 ms";
  }
  if (aixiUi.progressFill) aixiUi.progressFill.style.width = `${percent}%`;
  if (aixiUi.progressNumbers) {
    aixiUi.progressNumbers.textContent = `${progress.total_completed} / ${progress.total_cycles} cycles (${formatAixiPercent(progress.percent_complete)})`;
  }
  if (aixiUi.progressReward) {
    aixiUi.progressReward.textContent = `Reward ${formatSignedNumber(stats.total_reward)}`;
  }
}

function renderAixiRuntimeStrip() {
  const ids = getAixiSelectionIds();
  const plannerLabel = aixiState.response?.planner_label || AIXI_PLANNER_INFO[ids.planner].label;
  const environmentLabel = aixiState.response?.environment?.label || AIXI_ENVIRONMENT_INFO[ids.environment].label;
  const algorithmId = aixiState.response?.config?.algorithm || ids.algorithm;
  const algorithmLabel = AIXI_ALGORITHM_INFO[algorithmId]?.label || titleCaseToken(algorithmId);
  if (aixiUi.runtimePlanner) aixiUi.runtimePlanner.textContent = plannerLabel;
  if (aixiUi.runtimeEnvironment) aixiUi.runtimeEnvironment.textContent = environmentLabel;
  if (aixiUi.runtimeAlgorithm) aixiUi.runtimeAlgorithm.textContent = algorithmLabel;
}

function renderAixiPlaybackUi() {
  const selection = selectedAixiPlayback();
  if (aixiUi.playbackSlider) {
    aixiUi.playbackSlider.max = String(aixiState.trace.length);
    aixiUi.playbackSlider.value = String(selection.index);
    aixiUi.playbackSlider.disabled = !aixiState.trace.length;
  }
  if (aixiUi.playbackLabel) {
    aixiUi.playbackLabel.textContent = selection.step
      ? `Cycle ${selection.step.cycle} of ${aixiState.trace.length}`
      : `Initial state (${aixiState.trace.length} steps recorded)`;
  }
  if (aixiUi.playbackCaption) {
    aixiUi.playbackCaption.textContent = selection.step
      ? `${selection.step.action_label} -> ${selection.step.observation_after_label}`
      : "Move the slider or use Jump to Live while the run streams in.";
  }
  if (aixiUi.playbackPhase) {
    aixiUi.playbackPhase.textContent = selection.phaseLabel.toLowerCase();
  }
}

function updateAixiConfigNote() {
  if (!aixiUi.configNote) return;
  if (!aixiState.response) {
    aixiUi.configNote.textContent = "Controls set the next run. Start / Reconfigure resolves the exact parameters in WASM.";
    return;
  }
  const dirty = currentAixiRequestSignature() && currentAixiRequestSignature() !== aixiState.requestSignature;
  if (dirty) {
    aixiUi.configNote.textContent = "Controls differ from the active run. Start / Reconfigure will launch a fresh session with the new settings.";
  } else if (aixiState.autoRun) {
    aixiUi.configNote.textContent = "Run is live. Use Pause to inspect the current trace without advancing.";
  } else if (aixiState.response.done) {
    aixiUi.configNote.textContent = "Run completed. You can scrub the full trace or reconfigure and launch another session.";
  } else {
    aixiUi.configNote.textContent = "Session is paused. Step manually or continue the run from the current state.";
  }
}

function updateAixiControls() {
  const hasSession = Boolean(aixiState.sessionId);
  const done = Boolean(aixiState.response?.done);
  if (aixiUi.startButton) aixiUi.startButton.disabled = aixiState.busy;
  if (aixiUi.runButton) aixiUi.runButton.disabled = aixiState.busy || (hasSession && aixiState.autoRun) || (hasSession && done && !aixiSessionNeedsRestart());
  if (aixiUi.pauseButton) aixiUi.pauseButton.disabled = !aixiState.autoRun;
  if (aixiUi.stepButton) aixiUi.stepButton.disabled = aixiState.busy || aixiState.autoRun;
  if (aixiUi.stepChunkButton) aixiUi.stepChunkButton.disabled = aixiState.busy || aixiState.autoRun;
  if (aixiUi.resetButton) aixiUi.resetButton.disabled = !hasSession && !aixiState.trace.length;
  if (aixiUi.liveButton) aixiUi.liveButton.disabled = !aixiState.trace.length;
}

function renderAixiDemo() {
  updateAixiConfigVisibility();
  renderAixiRuntimeStrip();
  renderAixiProgressPanel();
  renderAixiBoardVisual();
  if (aixiUi.chart) {
    aixiUi.chart.innerHTML = buildAixiChartSvg();
  }
  renderAixiSummaryPanel();
  renderAixiPlaybackUi();
  renderAixiStepDetailsPanel();
  renderAixiTraceWindow();
  updateAixiConfigNote();
  updateAixiControls();
}

function scheduleAixiAutorun() {
  clearAixiTimer();
  if (!aixiState.autoRun || !aixiState.sessionId) {
    return;
  }
  aixiState.timerId = window.setTimeout(() => {
    aixiState.timerId = 0;
    if (!aixiState.autoRun) {
      return;
    }
    try {
      if (!aixiState.sessionId || aixiState.response?.done) {
        stopAixiAutorun();
        renderAixiDemo();
        return;
      }
      performAixiStep(parseAixiStepChunk());
      renderAixiDemo();
      if (aixiState.autoRun && !aixiState.response?.done) {
        scheduleAixiAutorun();
      } else {
        stopAixiAutorun();
        renderAixiDemo();
      }
    } catch (err) {
      aixiState.busy = false;
      stopAixiAutorun();
      setAixiError(err?.message || String(err));
      renderAixiDemo();
    }
  }, 0);
}

function ensureAixiSessionForExecution() {
  if (aixiSessionNeedsRestart()) {
    startAixiSession();
  }
}

function handleAixiStart() {
  try {
    setAixiError("");
    stopAixiAutorun();
    startAixiSession();
    renderAixiDemo();
  } catch (err) {
    setAixiError(err?.message || String(err));
    renderAixiDemo();
  }
}

function handleAixiRun() {
  try {
    setAixiError("");
    ensureAixiSessionForExecution();
    if (aixiState.response?.done) {
      renderAixiDemo();
      return;
    }
    aixiState.autoRun = true;
    renderAixiDemo();
    scheduleAixiAutorun();
  } catch (err) {
    setAixiError(err?.message || String(err));
    renderAixiDemo();
  }
}

function handleAixiManualStep(stepCount) {
  try {
    setAixiError("");
    stopAixiAutorun();
    ensureAixiSessionForExecution();
    if (!aixiState.response?.done) {
      performAixiStep(stepCount);
    }
    renderAixiDemo();
  } catch (err) {
    aixiState.busy = false;
    setAixiError(err?.message || String(err));
    renderAixiDemo();
  }
}

function handleAixiReset() {
  setAixiError("");
  destroyAixiSessionSilently();
  aixiState = createEmptyAixiState();
  renderAixiDemo();
}

function formatResultValue(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  const asFixed = value.toString();
  if (!asFixed.includes("e") && !asFixed.includes("E")) {
    return asFixed;
  }
  return value
    .toPrecision(12)
    .replace(/(\.\d*?[1-9])0+$/, "$1")
    .replace(/\.0+(e[+-]?\d+)$/, "$1")
    .replace(/e\+?/, "e");
}

function setOutput({ stdout, stderr, result, code }) {
  if (!stdoutEl || !stderrEl || !resultEl) return;
  stdoutEl.textContent = stdout || "";
  stderrEl.textContent = stderr || "";
  if (result !== undefined && result !== null && String(result).length > 0) {
    resultEl.textContent = String(result);
  } else {
    resultEl.textContent = "";
  }
}

function setWorking(active) {
  if (!workingEl) return;
  workingEl.classList.toggle("hidden", !active);
}

async function runCli(args, stdin, inputs, options) {
  setOutput({ stdout: "", stderr: "", result: "", code: "" });
  setWorking(true);
  try {
    const payload = await runWasmCli(args, stdin, inputs, options);
    setOutput(payload);
  } catch (err) {
    setOutput({ stdout: "", stderr: err.message || "Request failed", code: 1 });
  } finally {
    setWorking(false);
  }
}

function setActiveTab(tab) {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  document.querySelectorAll(".tabpanel").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.tabPanel === tab);
  });
  renderMixturePanels();
}

function initTabs() {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });
}

function initInputBlocks() {
  document.querySelectorAll(".input-block").forEach((block) => {
    const buttons = block.querySelectorAll(".source");
    const panels = block.querySelectorAll(".source-panel");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((panel) => {
          panel.classList.toggle("active", panel.dataset.source === btn.dataset.source);
        });
      });
    });
  });
}

function setInputSource(block, source) {
  const buttons = block.querySelectorAll(".source");
  const panels = block.querySelectorAll(".source-panel");
  buttons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.source === source);
  });
  panels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.source === source);
  });
}

function setPrimitiveOptions() {
  if (!primitiveSelect) return;
  primitiveSelect.innerHTML = "";
  primitiveMeta.forEach((meta) => {
    const opt = document.createElement("option");
    opt.value = meta.value;
    opt.textContent = `${meta.value} - ${meta.label}`;
    primitiveSelect.appendChild(opt);
  });
}

function getSelectedMeta() {
  if (!primitiveSelect) return primitiveMeta[0];
  return primitiveMeta.find((m) => m.value === primitiveSelect.value) || primitiveMeta[0];
}

function methodEnabled(meta) {
  const backend = normalizeRateBackendName(rateBackendSelect?.value);
  const ncdBackend = normalizeNcdBackendName(ncdBackendSelect?.value);
  const needsRateMethod = Boolean(
    meta.rateBackend
      && (backend === "ctw" || backend === "fac-ctw" || backend === "ppmd" || backend === "rwkv7" || backend === "mamba")
  );
  const needsNcdMethod = Boolean(
    meta.ncdBackend && (ncdBackend === "rwkv7" || ncdBackend === "mamba")
  );
  return Boolean(meta.method || needsRateMethod || needsNcdMethod);
}

function updatePrimitiveUi() {
  if (!primitiveSelect) return;
  const meta = getSelectedMeta();
  primitiveName.textContent = meta.label;
  primitiveDoc.href = `./library.html${meta.doc}`;

  maxOrderInput.disabled = !meta.maxOrder;
  rateBackendSelect.disabled = !meta.rateBackend;
  ncdBackendSelect.disabled = !meta.ncdBackend;
  const enableMethod = methodEnabled(meta);
  methodInput.disabled = !enableMethod;

  if (!meta.maxOrder) maxOrderInput.value = "";
  if (!meta.rateBackend) rateBackendSelect.value = "";
  if (!meta.ncdBackend) {
    ncdBackendSelect.value = "rate-ac";
  } else if (!ncdBackendSelect.value) {
    ncdBackendSelect.value = "rate-ac";
  }
  if (!enableMethod) {
    methodInput.value = "";
    methodInput.placeholder = "depth/order when required";
  }

  // Improve "method" guidance based on the selected backend.
  if (enableMethod) {
    const rb = normalizeRateBackendName(rateBackendSelect?.value);
    const nb = normalizeNcdBackendName(ncdBackendSelect?.value);
    if (meta.rateBackend && rb === "mixture") {
      methodInput.placeholder = "Mixture configured below";
    } else if (meta.rateBackend && rb === "ppmd") {
      methodInput.placeholder = "order (e.g. 10)";
    } else if (meta.rateBackend && (rb === "ctw" || rb === "fac-ctw")) {
      methodInput.placeholder = "depth (e.g. 16)";
    } else if ((meta.rateBackend && rb === "rwkv7") || (meta.ncdBackend && nb === "rwkv7")) {
      methodInput.placeholder = DEFAULT_HOSTED_RWKV_METHOD;
    } else if ((meta.rateBackend && rb === "mamba") || (meta.ncdBackend && nb === "mamba")) {
      methodInput.placeholder = DEFAULT_HOSTED_MAMBA_METHOD;
    } else {
      methodInput.placeholder = "depth/order when required";
    }
  }

  const inputB = document.querySelector('.input-block[data-input="file2"]');
  inputB.style.opacity = meta.arity === 2 ? "1" : "0.4";
  inputB.querySelectorAll("textarea, input, button").forEach((el) => {
    el.disabled = meta.arity !== 2;
  });

  renderMixturePanels();
  updateCliPreview();
}

async function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result || "";
      const base64 = typeof result === "string" ? result.split(",").pop() : "";
      resolve(base64 || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function resolveInputPayload(name) {
  const block = document.querySelector(`.input-block[data-input="${name}"]`);
  if (!block) {
    throw new Error(`Missing input block: ${name}`);
  }
  const activeSource = block.querySelector(".source.active")?.dataset.source;
  if (activeSource === "text") {
    const value = block.querySelector(`#${name}-text`).value;
    return { kind: "text", data: value };
  }
  if (activeSource === "url") {
    const url = block.querySelector(`#${name}-url`).value.trim();
    return { kind: "url", url };
  }
  if (activeSource === "upload") {
    const file = block.querySelector(`#${name}-file`).files[0];
    if (!file) return { kind: "file", data: "", filename: "" };
    if (file.size > MAX_BYTES) {
      throw new Error("File exceeds 10MB limit.");
    }
    const data = await readFileAsBase64(file);
    return { kind: "file", data, filename: file.name };
  }
  return null;
}

function clearInputs() {
  ["file1", "file2"].forEach((name) => {
    const block = document.querySelector(`.input-block[data-input="${name}"]`);
    setInputSource(block, "text");
    block.querySelector(`#${name}-text`).value = "";
    block.querySelector(`#${name}-url`).value = "";
    block.querySelector(`#${name}-file`).value = "";
  });
}

function renderExamples(containerId, examples, onClick) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  examples.forEach((ex) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = ex.name;
    btn.addEventListener("click", () => onClick(ex));
    container.appendChild(btn);
  });
}

function applyCliExample(example) {
  primitiveSelect.value = example.primitive;
  maxOrderInput.value = example.maxOrder || "";
  methodInput.value = example.method || "";
  rateBackendSelect.value = example.rateBackend || "";
  ncdBackendSelect.value = example.ncdBackend || "";
  updatePrimitiveUi();
  clearInputs();
  const file1Block = document.querySelector('.input-block[data-input="file1"]');
  const file2Block = document.querySelector('.input-block[data-input="file2"]');
  const sourceMap = { text: "text", url: "url", file: "upload" };
  if (example.inputs?.file1?.kind) {
    setInputSource(file1Block, sourceMap[example.inputs.file1.kind] || "text");
  }
  if (example.inputs?.file2?.kind) {
    setInputSource(file2Block, sourceMap[example.inputs.file2.kind] || "text");
  }
  if (example.inputs?.file1?.kind === "text") {
    document.getElementById("file1-text").value = example.inputs.file1.data || "";
  }
  if (example.inputs?.file2?.kind === "text") {
    document.getElementById("file2-text").value = example.inputs.file2.data || "";
  }
}

function initAixiDemo() {
  if (!aixiUi.planner) return;
  applyAixiDefaults();
  renderAixiDemo();
}

function initExamples() {
  renderExamples("cli-examples", cliExamples, applyCliExample);
  renderExamples("batch-examples", batchExamples, (ex) => {
    document.getElementById("batch-jsonl").value = ex.jsonl;
  });
}

async function runCliRunner() {
  const meta = getSelectedMeta();
  const inputs = {};

  try {
    inputs.file1 = await resolveInputPayload("file1");
    if (!inputs.file1 || (!inputs.file1.data && !inputs.file1.url)) {
      setOutput({ stdout: "", stderr: "Input A is required.", code: 1 });
      return;
    }
    if (meta.arity === 2) {
      inputs.file2 = await resolveInputPayload("file2");
      if (!inputs.file2 || (!inputs.file2.data && !inputs.file2.url)) {
        setOutput({ stdout: "", stderr: "Input B is required.", code: 1 });
        return;
      }
    }
  } catch (err) {
    setOutput({ stdout: "", stderr: err.message || String(err), code: 1 });
    return;
  }

  const args = [meta.value, "__FILE1__"];
  if (meta.arity === 2) args.push("__FILE2__");

  if (meta.maxOrder && maxOrderInput.value.trim()) args.push(maxOrderInput.value.trim());
  if (meta.rateBackend && rateBackendSelect.value.trim()) {
    const normalizedRate = normalizeRateBackendName(rateBackendSelect.value);
    if (normalizedRate) args.push("--rate-backend", normalizedRate);
  }
  if (meta.ncdBackend && ncdBackendSelect.value.trim()) {
    const normalizedNcd = normalizeNcdBackendName(ncdBackendSelect.value);
    if (normalizedNcd) args.push("--ncd-backend", normalizedNcd);
  }
  if (methodEnabled(meta) && methodInput.value.trim()) args.push("--method", methodInput.value.trim());
  const selectedRate = normalizeRateBackendName(rateBackendSelect.value);
  const selectedNcd = normalizeNcdBackendName(ncdBackendSelect.value);
  if (meta.rateBackend && selectedRate && !supportedRateBackends.has(selectedRate)) {
    setOutput({
      stdout: "",
      stderr: `Rate backend '${selectedRate}' is not exposed by this hosted workspace demo.`,
      code: 1,
    });
    return;
  }
  if (meta.ncdBackend && selectedNcd && !supportedNcdBackends.has(selectedNcd)) {
    setOutput({
      stdout: "",
      stderr: `NCD backend '${selectedNcd}' is not exposed by this hosted workspace demo.`,
      code: 1,
    });
    return;
  }

  const runOptions = {};
  if (meta.rateBackend && selectedRate === "mixture") {
    try {
      runOptions.mixtureSpec = mixtureSpecForWasm();
    } catch (err) {
      setOutput({
        stdout: "",
        stderr: err?.message || "Invalid mixture configuration.",
        code: 1,
      });
      return;
    }
  }

  updateCliPreview();
  runCli(args, undefined, inputs, runOptions);
}

function updateCliPreview() {
  if (!cliPreviewEl || !primitiveSelect) return;
  const meta = getSelectedMeta();
  const args = [meta.value, "__FILE1__"];
  if (meta.arity === 2) args.push("__FILE2__");
  if (meta.maxOrder && maxOrderInput.value.trim()) args.push(maxOrderInput.value.trim());
  if (meta.rateBackend && rateBackendSelect.value.trim()) {
    const normalizedRate = normalizeRateBackendName(rateBackendSelect.value);
    if (normalizedRate) args.push("--rate-backend", normalizedRate);
  }
  if (meta.ncdBackend && ncdBackendSelect.value.trim()) {
    const normalizedNcd = normalizeNcdBackendName(ncdBackendSelect.value);
    if (normalizedNcd) args.push("--ncd-backend", normalizedNcd);
  }
  if (methodEnabled(meta) && methodInput.value.trim()) args.push("--method", methodInput.value.trim());
  cliPreviewEl.textContent = `infotheory ${args.join(" ")}`;
}

function initHandlers() {
  const runnerRun = document.getElementById("runner-run");
  if (runnerRun) runnerRun.addEventListener("click", runCliRunner);
  const runnerClear = document.getElementById("runner-clear");
  if (runnerClear) {
    runnerClear.addEventListener("click", () => {
      maxOrderInput.value = "";
      rateBackendSelect.value = "";
      ncdBackendSelect.value = "rate-ac";
      methodInput.value = "";
      clearInputs();
      updateCliPreview();
    });
  }

  if (primitiveSelect) primitiveSelect.addEventListener("change", updatePrimitiveUi);
  if (rateBackendSelect) rateBackendSelect.addEventListener("change", updatePrimitiveUi);
  if (maxOrderInput) maxOrderInput.addEventListener("input", updateCliPreview);
  if (methodInput) methodInput.addEventListener("input", updateCliPreview);
  if (ncdBackendSelect) ncdBackendSelect.addEventListener("change", updatePrimitiveUi);

  document.querySelectorAll("[data-mixture-reset]").forEach((button) => {
    button.addEventListener("click", () => {
      resetMixtureBuilder();
    });
  });

  document.querySelectorAll("[data-mixture-copy-json]").forEach((button) => {
    button.addEventListener("click", () => {
      copyMixtureJson(button);
    });
  });

  if (aixiUi.planner) {
    aixiUi.planner.addEventListener("change", () => {
      applyAixiDefaults();
      renderAixiDemo();
    });
  }
  if (aixiUi.environment) {
    aixiUi.environment.addEventListener("change", () => {
      applyAixiDefaults();
      renderAixiDemo();
    });
  }
  if (aixiUi.algorithm) {
    aixiUi.algorithm.addEventListener("change", () => {
      syncAixiMethodField(true);
      renderAixiDemo();
    });
  }
  [
    aixiUi.stepChunk,
    aixiUi.learnCycles,
    aixiUi.evalCycles,
    aixiUi.ctDepth,
    aixiUi.randomSeed,
    aixiUi.exploreEpsilon,
    aixiUi.exploreGamma,
    aixiUi.discountGamma,
    aixiUi.agentHorizon,
    aixiUi.numSimulations,
    aixiUi.explorationRatio,
    aixiUi.baselineExploration,
    aixiUi.returnHorizon,
    aixiUi.returnBins,
    aixiUi.augmentationPeriod,
    aixiUi.historyPruneKeepSteps,
    aixiUi.coinFlipProbability,
    aixiUi.rosaMaxOrder,
    aixiUi.modelMethod,
    aixiUi.observationKeyMode,
  ].filter(Boolean).forEach((input) => {
    input.addEventListener("input", renderAixiDemo);
    input.addEventListener("change", renderAixiDemo);
  });

  if (aixiUi.startButton) aixiUi.startButton.addEventListener("click", handleAixiStart);
  if (aixiUi.runButton) aixiUi.runButton.addEventListener("click", handleAixiRun);
  if (aixiUi.pauseButton) aixiUi.pauseButton.addEventListener("click", () => {
    stopAixiAutorun();
    renderAixiDemo();
  });
  if (aixiUi.stepButton) aixiUi.stepButton.addEventListener("click", () => {
    handleAixiManualStep(1);
  });
  if (aixiUi.stepChunkButton) aixiUi.stepChunkButton.addEventListener("click", () => {
    handleAixiManualStep(parseAixiStepChunk());
  });
  if (aixiUi.resetButton) aixiUi.resetButton.addEventListener("click", handleAixiReset);
  if (aixiUi.liveButton) {
    aixiUi.liveButton.addEventListener("click", () => {
      aixiState.followLive = true;
      aixiState.playbackIndex = aixiState.trace.length;
      renderAixiDemo();
    });
  }
  if (aixiUi.playbackSlider) {
    aixiUi.playbackSlider.addEventListener("input", (event) => {
      const value = clampValue(Number(event.target.value) || 0, 0, aixiState.trace.length);
      aixiState.playbackIndex = value;
      aixiState.followLive = value === aixiState.trace.length;
      renderAixiDemo();
    });
  }
  if (aixiUi.traceTable) {
    aixiUi.traceTable.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const button = target?.closest("[data-trace-index]");
      if (!button) return;
      const value = clampValue(Number(button.dataset.traceIndex) || 0, 0, aixiState.trace.length);
      aixiState.playbackIndex = value;
      aixiState.followLive = value === aixiState.trace.length;
      renderAixiDemo();
    });
  }

  const batchRun = document.getElementById("batch-run");
  if (batchRun) batchRun.addEventListener("click", () => {
    const jsonl = document.getElementById("batch-jsonl").value.trim();
    if (!jsonl) {
      setOutput({ stdout: "", stderr: "JSONL input required.", code: 1 });
      return;
    }
    runCli(["batch"], jsonl);
  });
}

function initNavHighlight() {
  const page = document.body?.dataset?.page;
  if (!page) return;
  document.querySelectorAll("[data-page-link]").forEach((link) => {
    link.classList.toggle("active", link.dataset.pageLink === page);
  });
}

function bootWorkspace(){
  setPrimitiveOptions();
  initTabs();
  initInputBlocks();
  initExamples();
  initAixiDemo();
  updatePrimitiveUi();
  updateCliPreview();
  initHandlers();
  initNavHighlight();
}

if (document.body?.dataset?.page === "workspace") {
  window.addEventListener("beforeunload", () => {
    destroyAixiSessionSilently();
  });
  bootWorkspace();
}
