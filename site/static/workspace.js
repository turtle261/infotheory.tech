const WORKSPACE_SHELL_HTML = `
<div id="workspace-app">
  <div class="tabbar">
    <button class="tab" data-tab="batch">Batch JSONL</button>
    <button class="tab" data-tab="search">Search</button>
    <button class="tab" data-tab="aixi">AIXI Evaluation</button>
    <button class="tab active" data-tab="cli">CLI Runner</button>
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
    <div class="panel">
      <p>
        AIXI runs are precomputed offline and summarized here to avoid heavy compute in the UI.
        The snapshot shows the end of a run: actions, observations, and rewards.
      </p>
      <label>
        Evaluation run
        <select id="aixi-example"></select>
      </label>
      <div class="actions">
        <button type="button" id="aixi-load">Load Snapshot</button>
      </div>
      <div class="aixi-visual">
        <div class="aixi-board" id="aixi-board"></div>
        <div class="aixi-log">
          <div class="label">Last steps</div>
          <div id="aixi-steps" class="aixi-steps"></div>
        </div>
        <div class="aixi-eval">
          <div class="label">Evaluation</div>
          <div id="aixi-eval"></div>
        </div>
      </div>
      <p class="hint">
        Running arbitrary environments is supported by the CLI, but not hosted here due to
        compute constraints. Use the Library page for more environments and configs.
      </p>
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
            <option value="mixture">mixture</option>
          </select>
        </label>
        <label>
          ncd backend
          <select id="ncdBackend">
            <option value="rate-ac">rate-ac (hosted)</option>
          </select>
        </label>
        <label>
          method/depth/coder
          <input id="method" type="text" placeholder="e.g. 16 or 5" />
        </label>
      </div>
      <p class="hint">
        Inputs are taken from text, uploads, or URLs only. <code>max_order</code> sets the
        Markov order (0 = marginal, &gt;0 = sequential, -1 = infinite/auto); CTW backends
        use <code>method</code> as depth; PPMD uses <code>method</code> as order;
        mixture is configured with the builder below.
      </p>
      <div id="mixture-panel" class="mixture-panel hidden">
        <div class="mixture-header">
          <div>
            <div class="label">Mixture builder</div>
            <div class="hint">
              Build Bayes, fading Bayes, switching, or MDL mixtures visually. The CLI runner
              generates a temporary JSON spec when you run.
            </div>
          </div>
          <div class="actions">
            <button type="button" id="mixture-reset">Reset</button>
          </div>
        </div>
        <div id="mixture-editor" class="mixture-editor"></div>
        <details class="mixture-json">
          <summary>View mixture JSON</summary>
          <pre id="mixture-json"></pre>
          <div class="actions">
            <button type="button" id="mixture-copy-json">Copy JSON</button>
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

const MAX_BYTES = 10 * 1024 * 1024;

const MIXTURE_KINDS = ["bayes", "fading-bayes", "switching", "mdl"];
const HOSTED_RATE_BACKENDS = ["rosaplus", "ctw", "fac-ctw", "match", "sparse-match", "ppmd", "mixture"];
const HOSTED_NCD_BACKENDS = ["rate-ac"];
const MIXTURE_EXPERT_BACKENDS = HOSTED_RATE_BACKENDS.filter((backend) => backend !== "mixture");

function normalizeRateBackendName(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "rosa") return "rosaplus";
  if (raw === "facctw") return "fac-ctw";
  if (raw === "sparse_match" || raw === "sparsematch") return "sparse-match";
  if (raw === "mix") return "mixture";
  return raw;
}

function normalizeNcdBackendName(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "rate" || raw === "ac") return "rate-ac";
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

function defaultMixtureExpert(index) {
  const useRosa = index % 2 === 0;
  return {
    name: "",
    backend: useRosa ? "rosaplus" : "ctw",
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

function expertNeedsDepth(backend) {
  return backend === "ctw" || backend === "fac-ctw" || backend === "ppmd";
}

function expertUsesMaxOrder(backend) {
  return backend === "rosaplus";
}

function expertUsesMatchParams(backend) {
  return backend === "match" || backend === "sparse-match";
}

function renderMixtureExpertCard(expert, index, canRemove) {
  const backend = normalizeRateBackendName(expert.backend) || "rosaplus";

  return `
    <article class="mixture-expert-card mixture-expert" data-mixture-index="${index}">
      <header class="mixture-expert-head">
        <div class="mixture-expert-title">Expert ${index + 1}</div>
        <button type="button" class="mx-remove mixture-remove"${canRemove ? "" : " disabled"}>Remove</button>
      </header>
      <div class="mixture-expert-grid">
        <div class="mixture-field">
          <label for="mx-name-${index}">expert name</label>
          <input id="mx-name-${index}" class="mx-name" type="text" placeholder="optional" value="${escapeHtmlAttr(expert.name)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-backend-${index}">expert type</label>
          <select id="mx-backend-${index}" class="mx-backend">${mixtureBackendOptionMarkup(backend)}</select>
        </div>
        <div class="mixture-field">
          <label for="mx-log-prior-${index}">log prior</label>
          <input id="mx-log-prior-${index}" class="mx-log-prior" type="number" step="0.5" value="${escapeHtmlAttr(expert.logPrior)}" />
        </div>
        ${expertUsesMaxOrder(backend) ? `
        <div class="mixture-field">
          <label for="mx-max-order-${index}">max_order</label>
          <input id="mx-max-order-${index}" class="mx-max-order" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.maxOrder)}" />
        </div>` : ""}
        ${expertNeedsDepth(backend) ? `
        <div class="mixture-field">
          <label for="mx-depth-${index}">${backend === "ppmd" ? "order" : "depth"}</label>
          <input id="mx-depth-${index}" class="mx-depth" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.depth)}" />
        </div>` : ""}
        ${backend === "ppmd" ? `
        <div class="mixture-field">
          <label for="mx-memory-${index}">memory_mb</label>
          <input id="mx-memory-${index}" class="mx-memory" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.memoryMb)}" />
        </div>` : ""}
      </div>
        ${expertUsesMatchParams(backend) ? `
      <div class="mixture-expert-grid mixture-match-grid">
        <div class="mixture-field">
          <label for="mx-hash-${index}">hash_bits</label>
          <input id="mx-hash-${index}" class="mx-hash" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.hashBits)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-min-len-${index}">min_len</label>
          <input id="mx-min-len-${index}" class="mx-min-len" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.minLen)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-max-len-${index}">max_len</label>
          <input id="mx-max-len-${index}" class="mx-max-len" type="number" min="1" step="1" value="${escapeHtmlAttr(expert.maxLen)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-base-mix-${index}">base_mix</label>
          <input id="mx-base-mix-${index}" class="mx-base-mix" type="number" min="0.000001" max="0.999999" step="0.001" value="${escapeHtmlAttr(expert.baseMix)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-confidence-${index}">confidence_scale</label>
          <input id="mx-confidence-${index}" class="mx-confidence" type="number" min="0.000001" step="0.1" value="${escapeHtmlAttr(expert.confidenceScale)}" />
        </div>
        ${backend === "sparse-match" ? `
        <div class="mixture-field">
          <label for="mx-gap-min-${index}">gap_min</label>
          <input id="mx-gap-min-${index}" class="mx-gap-min" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.gapMin)}" />
        </div>
        <div class="mixture-field">
          <label for="mx-gap-max-${index}">gap_max</label>
          <input id="mx-gap-max-${index}" class="mx-gap-max" type="number" min="0" step="1" value="${escapeHtmlAttr(expert.gapMax)}" />
        </div>` : ""}
      </div>
      ` : ""}
    </article>
  `;
}

function mixtureSpecForWasm() {
  // Do NOT call ensureMixtureStateShape() here — it replaces mixtureState.experts
  // with new objects, invalidating the `expert` references captured in event handlers.
  // ensureMixtureStateShape() is only called inside renderMixtureEditor(), which also
  // re-captures fresh references for all event listeners.
  const kind = mixtureState.kind || "bayes";
  if (!MIXTURE_KINDS.includes(kind)) {
    throw new Error(`Unsupported mixture kind '${kind}'.`);
  }

  const rawAlpha = mixtureState.alpha;
  const alpha = parseUnitInterval(rawAlpha ?? 0.01, "Mixture alpha");
  const experts = (mixtureState.experts || []);
  if (experts.length === 0) {
    throw new Error("Mixture must have at least one expert.");
  }
  const spec = {
    kind,
    alpha,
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

  if (kind === "fading-bayes") {
    spec.decay = parseUnitInterval(mixtureState.decay ?? 0.995, "Mixture decay");
  }

  return spec;
}

function updateMixtureJsonPreview() {
  const preview = document.getElementById("mixture-json");
  if (!preview) return;
  try {
    preview.textContent = JSON.stringify(mixtureSpecForWasm(), null, 2);
  } catch (err) {
    preview.textContent = String(err?.message || err || "Invalid mixture spec");
  }
}

function renderMixtureEditor() {
  const panel = document.getElementById("mixture-panel");
  const editor = document.getElementById("mixture-editor");
  if (!panel || !editor) return;

  const visible = isMixtureBackendSelected();
  panel.classList.toggle("hidden", !visible);
  if (!visible) {
    return;
  }

  ensureMixtureStateShape();
  const canRemove = mixtureState.experts.length > 1;
  editor.innerHTML = `
    <div class="mixture-config-grid">
      <div class="mixture-field">
        <label for="mixture-kind">mixture kind</label>
        <select id="mixture-kind">${mixtureKindOptionMarkup(mixtureState.kind)}</select>
      </div>
      <div class="mixture-field">
        <label for="mixture-alpha">switch alpha</label>
        <input id="mixture-alpha" type="number" min="0.000001" max="0.999999" step="0.001" value="${escapeHtmlAttr(mixtureState.alpha)}" />
      </div>
      ${mixtureState.kind === "fading-bayes" ? `
      <div class="mixture-field">
        <label for="mixture-decay">fading decay</label>
        <input id="mixture-decay" type="number" min="0.000001" max="0.999999" step="0.001" value="${escapeHtmlAttr(mixtureState.decay)}" />
      </div>` : ""}
    </div>
    <div class="mixture-expert-list">
      ${mixtureState.experts.map((expert, index) => renderMixtureExpertCard(expert, index, canRemove)).join("")}
    </div>
    <div class="actions">
      <button type="button" id="mixture-add-expert">Add Expert</button>
    </div>
  `;

  const kindSelect = editor.querySelector("#mixture-kind");
  if (kindSelect) {
    kindSelect.addEventListener("change", (event) => {
      mixtureState.kind = event.target.value;
      renderMixtureEditor();
      updateCliPreview();
    });
  }

  const alphaInput = editor.querySelector("#mixture-alpha");
  if (alphaInput) {
    alphaInput.addEventListener("input", (event) => {
      mixtureState.alpha = event.target.value;
      updateMixtureJsonPreview();
    });
  }

  const decayInput = editor.querySelector("#mixture-decay");
  if (decayInput) {
    decayInput.addEventListener("input", (event) => {
      mixtureState.decay = event.target.value;
      updateMixtureJsonPreview();
    });
  }

  editor.querySelectorAll(".mixture-expert").forEach((card) => {
    const index = Number(card.dataset.mixtureIndex);
    const expert = mixtureState.experts[index];
    if (!expert) return;

    card.querySelector(".mx-name")?.addEventListener("input", (event) => {
      expert.name = event.target.value;
      updateMixtureJsonPreview();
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
      }

      renderMixtureEditor();
      updateCliPreview();
    });
    card.querySelector(".mx-log-prior")?.addEventListener("input", (event) => {
      expert.logPrior = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-max-order")?.addEventListener("input", (event) => {
      expert.maxOrder = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-depth")?.addEventListener("input", (event) => {
      expert.depth = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-memory")?.addEventListener("input", (event) => {
      expert.memoryMb = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-hash")?.addEventListener("input", (event) => {
      expert.hashBits = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-min-len")?.addEventListener("input", (event) => {
      expert.minLen = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-max-len")?.addEventListener("input", (event) => {
      expert.maxLen = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-gap-min")?.addEventListener("input", (event) => {
      expert.gapMin = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-gap-max")?.addEventListener("input", (event) => {
      expert.gapMax = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-base-mix")?.addEventListener("input", (event) => {
      expert.baseMix = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-confidence")?.addEventListener("input", (event) => {
      expert.confidenceScale = event.target.value;
      updateMixtureJsonPreview();
    });
    card.querySelector(".mx-remove")?.addEventListener("click", () => {
      if (mixtureState.experts.length <= 1) return;
      mixtureState.experts.splice(index, 1);
      renderMixtureEditor();
      updateCliPreview();
    });
  });

  const addButton = editor.querySelector("#mixture-add-expert");
  if (addButton) {
    addButton.addEventListener("click", () => {
      mixtureState.experts.push(defaultMixtureExpert(mixtureState.experts.length));
      renderMixtureEditor();
      updateCliPreview();
    });
  }

  updateMixtureJsonPreview();
}

function resetMixtureBuilder() {
  mixtureState = cloneMixtureState(defaultMixtureState);
  renderMixtureEditor();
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
      out.push(window.__infotheoryWorkspace(req));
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

  const result = window.__infotheoryWorkspace(request);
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

const aixiExamples = [
  {
    name: "Biased Rock Paper Scissors",
    path: "aixi_confs/ui_biased_rps.json",
  },
  {
    name: "Coin Flip (biased)",
    path: "aixi_confs/ui_coin_flip.json",
  },
  {
    name: "Kuhn Poker",
    path: "aixi_confs/ui_kuhn_poker.json",
  },
];

const aixiSnapshots = {
  "aixi_confs/ui_biased_rps.json": {
    name: "Biased Rock Paper Scissors",
    game: "rps",
    description: "Opponent is biased toward Rock (60%), then Paper (25%), Scissors (15%).",
    steps: [
      { t: 41, observation: "opp=rock", action: "paper", reward: 1 },
      { t: 42, observation: "opp=rock", action: "paper", reward: 1 },
      { t: 43, observation: "opp=paper", action: "scissors", reward: 1 },
      { t: 44, observation: "opp=rock", action: "paper", reward: 1 },
      { t: 45, observation: "opp=scissors", action: "rock", reward: 1 },
      { t: 46, observation: "opp=paper", action: "rock", reward: -1 },
      { t: 47, observation: "opp=rock", action: "paper", reward: 1 },
      { t: 48, observation: "opp=rock", action: "paper", reward: 1 },
    ],
  },
  "aixi_confs/ui_coin_flip.json": {
    name: "Coin Flip (biased)",
    game: "coinflip",
    description: "Coin lands Heads with p=0.7. Agent predicts H/T for reward.",
    steps: [
      { t: 17, observation: "flip=H", action: "H", reward: 1 },
      { t: 18, observation: "flip=H", action: "H", reward: 1 },
      { t: 19, observation: "flip=T", action: "H", reward: -1 },
      { t: 20, observation: "flip=H", action: "H", reward: 1 },
      { t: 21, observation: "flip=H", action: "H", reward: 1 },
      { t: 22, observation: "flip=H", action: "H", reward: 1 },
      { t: 23, observation: "flip=T", action: "H", reward: -1 },
      { t: 24, observation: "flip=H", action: "H", reward: 1 },
    ],
  },
  "aixi_confs/ui_kuhn_poker.json": {
    name: "Kuhn Poker",
    game: "kuhn",
    description: "Single-card poker. Agent chooses bet/check, then call/fold.",
    steps: [
      { t: 9, observation: "card=K, opp=bet", action: "call", reward: 1 },
      { t: 10, observation: "card=Q, opp=check", action: "bet", reward: 1 },
      { t: 11, observation: "card=J, opp=bet", action: "fold", reward: -1 },
      { t: 12, observation: "card=K, opp=check", action: "bet", reward: 1 },
      { t: 13, observation: "card=Q, opp=bet", action: "call", reward: -1 },
      { t: 14, observation: "card=K, opp=check", action: "bet", reward: 1 },
      { t: 15, observation: "card=J, opp=check", action: "check", reward: -1 },
      { t: 16, observation: "card=Q, opp=check", action: "bet", reward: 1 },
    ],
  },
};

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
  const backend = (rateBackendSelect?.value || "").trim().toLowerCase();
  const needsRateMethod = Boolean(
    meta.rateBackend && (backend === "ctw" || backend === "fac-ctw" || backend === "ppmd")
  );
  return Boolean(meta.method || needsRateMethod);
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
    const rb = (rateBackendSelect?.value || "").trim().toLowerCase();
    if (meta.rateBackend && rb === "mixture") {
      methodInput.placeholder = "Mixture configured below";
    } else if (meta.rateBackend && rb === "ppmd") {
      methodInput.placeholder = "order (e.g. 10)";
    } else if (meta.rateBackend && (rb === "ctw" || rb === "fac-ctw")) {
      methodInput.placeholder = "depth (e.g. 16)";
    } else {
      methodInput.placeholder = "depth/order when required";
    }
  }

  const inputB = document.querySelector('.input-block[data-input="file2"]');
  inputB.style.opacity = meta.arity === 2 ? "1" : "0.4";
  inputB.querySelectorAll("textarea, input, button").forEach((el) => {
    el.disabled = meta.arity !== 2;
  });

  renderMixtureEditor();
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

function initExamples() {
  renderExamples("cli-examples", cliExamples, applyCliExample);
  renderExamples("batch-examples", batchExamples, (ex) => {
    document.getElementById("batch-jsonl").value = ex.jsonl;
  });

  const aixiSelect = document.getElementById("aixi-example");
  if (aixiSelect) {
    aixiSelect.innerHTML = "";
    aixiExamples.forEach((ex) => {
      const opt = document.createElement("option");
      opt.value = ex.path;
      opt.textContent = ex.name;
      aixiSelect.appendChild(opt);
    });
    if (aixiExamples[0]) {
      aixiSelect.value = aixiExamples[0].path;
      loadAixiSnapshot(aixiExamples[0].path);
    }
  }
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
      stderr: `Rate backend '${selectedRate}' is not supported in hosted wasm mode.`,
      code: 1,
    });
    return;
  }
  if (meta.ncdBackend && selectedNcd && !supportedNcdBackends.has(selectedNcd)) {
    setOutput({
      stdout: "",
      stderr: `NCD backend '${selectedNcd}' is not supported in hosted wasm mode.`,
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

function computeSnapshotSummary(snapshot) {
  const steps = snapshot.steps || [];
  const totalReward = steps.reduce((sum, step) => sum + (Number(step.reward) || 0), 0);
  const wins = steps.filter((step) => Number(step.reward) > 0).length;
  const rounds = steps.length;
  const avgReward = rounds ? (totalReward / rounds).toFixed(2) : "0.00";
  const winRate = rounds ? `${Math.round((wins / rounds) * 100)}%` : "0%";
  return { totalReward, avgReward, winRate, rounds };
}

function renderAixiBoard(snapshot) {
  const board = document.getElementById("aixi-board");
  if (!board) return;
  if (!snapshot.steps || !snapshot.steps.length) {
    board.innerHTML = `<div class="label">${snapshot.name}</div><p>No steps available.</p>`;
    return;
  }
  const last = snapshot.steps[snapshot.steps.length - 1];
  if (snapshot.game === "coinflip") {
    const flips = snapshot.steps.map((step) => (step.observation.includes("H") ? "H" : "T")).slice(-6);
    board.innerHTML = `
      <div class="label">${snapshot.name}</div>
      <p>${snapshot.description}</p>
      <div class="coin-row">${flips.map((f) => `<span class="coin">${f}</span>`).join("")}</div>
      <div class="board-meta">Last action: ${last.action} | Last reward: ${last.reward}</div>
    `;
    return;
  }
  if (snapshot.game === "rps") {
    board.innerHTML = `
      <div class="label">${snapshot.name}</div>
      <p>${snapshot.description}</p>
      <div class="rps-row">
        <div class="rps-card">Agent: ${last.action.toUpperCase()}</div>
        <div class="rps-card">Opponent: ${last.observation.split("=")[1].toUpperCase()}</div>
      </div>
      <div class="board-meta">Last reward: ${last.reward}</div>
    `;
    return;
  }
  if (snapshot.game === "kuhn") {
    const card = last.observation.split(",")[0].split("=")[1];
    const opp = last.observation.split(",")[1].split("=")[1];
    board.innerHTML = `
      <div class="label">${snapshot.name}</div>
      <p>${snapshot.description}</p>
      <div class="kuhn-row">
        <div class="kuhn-card">Card: ${card}</div>
        <div class="kuhn-card">Opponent: ${opp}</div>
        <div class="kuhn-card">Action: ${last.action}</div>
      </div>
      <div class="board-meta">Last reward: ${last.reward}</div>
    `;
    return;
  }
  board.innerHTML = `<div class="label">${snapshot.name}</div>`;
}

function renderAixiSteps(snapshot) {
  const stepsEl = document.getElementById("aixi-steps");
  if (!stepsEl) return;
  stepsEl.innerHTML = "";
  snapshot.steps.slice(-6).forEach((step) => {
    const row = document.createElement("div");
    row.className = "aixi-step";
    row.innerHTML = `
      <div>t=${step.t} | obs: ${step.observation}</div>
      <div>action: ${step.action} | reward: ${step.reward}</div>
    `;
    stepsEl.appendChild(row);
  });
}

function renderAixiEval(snapshot) {
  const evalEl = document.getElementById("aixi-eval");
  if (!evalEl) return;
  const summary = computeSnapshotSummary(snapshot);
  evalEl.innerHTML = `
    <div>Total reward: ${summary.totalReward}</div>
    <div>Average reward: ${summary.avgReward}</div>
    <div>Win rate: ${summary.winRate}</div>
    <div>Rounds shown: ${summary.rounds}</div>
  `;
}

function loadAixiSnapshot(path) {
  const snapshot = aixiSnapshots[path];
  if (!snapshot) return;
  renderAixiBoard(snapshot);
  renderAixiSteps(snapshot);
  renderAixiEval(snapshot);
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

  const mixtureReset = document.getElementById("mixture-reset");
  if (mixtureReset) {
    mixtureReset.addEventListener("click", () => {
      resetMixtureBuilder();
    });
  }

  const mixtureCopy = document.getElementById("mixture-copy-json");
  if (mixtureCopy) {
    mixtureCopy.addEventListener("click", () => {
      copyMixtureJson(mixtureCopy);
    });
  }

  const aixiLoad = document.getElementById("aixi-load");
  if (aixiLoad) {
    aixiLoad.addEventListener("click", () => {
      const path = document.getElementById("aixi-example").value;
      loadAixiSnapshot(path);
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
  updatePrimitiveUi();
  updateCliPreview();
  initHandlers();
  initNavHighlight();
}

if (document.body?.dataset?.page === "workspace") {
  bootWorkspace();
}
