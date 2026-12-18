// Settings shared by the whole site. Budgets are SPEC-001 §5 and change only through a decision spec.

/** Outside origins the site may contact. Its own origin is allowed separately ('self'). */
export const ALLOWED_ORIGINS: readonly string[] = [
  "https://eutils.ncbi.nlm.nih.gov",
  "https://icite.od.nih.gov",
  // SPEC-014 D3: the answer model's weights, its WebGPU library, and the Hugging Face download host the trial saw.
  "https://huggingface.co",
  "https://raw.githubusercontent.com",
  "https://us.aws.cdn.hf.co",
];

/** SPEC-014 D1: the answer model, an id from `prebuiltAppConfig.model_list` of @mlc-ai/web-llm 0.2.89. */
export const ANSWER_MODEL_ID = "Llama-3.2-3B-Instruct-q4f16_1-MLC";
/** SPEC-014 D2: the first-download estimate shown on the answer button (measured 1817.5 MB, rounded). */
export const ANSWER_MODEL_DOWNLOAD_MB = 1800;

export const RETMAX = 100;
/** SPEC-030 D5: results shown per page. */
export const PAGE_SIZE = 10;
/** SPEC-030 D7: the three example questions under the search box, in this order. A click fills the box and searches. */
export const EXAMPLE_QUESTIONS: readonly string[] = [
  "How well does the LACE index predict hospital readmission compared with machine learning models?",
  "Does vitamin D supplementation reduce fracture risk in older adults?",
  "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?",
];
export const MAX_QUERY_TRIES = 3;
export const MAX_QUERY_TERMS = 6;
export const ANSWER_PAPERS = 8;
export const MAX_ANSWER_SENTENCES = 8;
export const MAX_SYNTH_ATTEMPTS = 2;
/** SPEC-023 D3: at most this many picked sentences are quoted in one answer, the first that pass the checks. */
export const MAX_QUOTED_SENTENCES = 4;
export const RECURSION_LIMIT = 30;
/** SPEC-024 A1 (was 10, SPEC-001 §5): the first query that finds any paper is used. */
export const MIN_RESULTS = 1;
export const RERANK_TOP = 50;
/** SPEC-025 D4: MedCPT may take this long to score the top RERANK_TOP papers, counted after the model loads. */
export const RANK_TIMEOUT_S = 60;
/** SPEC-025 A3: the MedCPT eval build's budget, 1.5 times the slowest measured question, so the experiment ranks the
 * top RERANK_TOP papers as designed. Never the site's budget. */
export const EVAL_RANK_TIMEOUT_S = 180;
export const SENTENCES_PER_PAPER = 3;
export const MAX_ANSWER_TOKENS = 1500;
/** Covers all synthesis attempts together; starts after the model has loaded. */
export const ANSWER_TIMEOUT_S = 90;
export const RATE_PER_SECOND = 3;
/** SPEC-005 D1: every PubMed (and iCite) request is cancelled after this many seconds. */
export const REQUEST_TIMEOUT_S = 15;
/** SPEC-005 D2: wait this long after a 429 before the one retry. */
export const RETRY_BACKOFF_MS = 1000;
/** Sent as `tool=` on every E-utilities request (SPEC-004 D1). Never send `email` or `api_key`. */
export const NCBI_TOOL = "papergraph-lite";

/** SPEC-011 D3: paper metrics are off. Changes only by a decision row that names a passing M1-metrics result file. */
export const SHOW_METRICS: boolean = false;

/**
 * SPEC-031 D9: seconds one metric-labelling call may take before labelMetrics gives up with status "timeout".
 * null until SPEC-031's amendment sets it from the timing trial; callers pass their own timeoutS until then.
 */
export const METRIC_LABEL_TIMEOUT_S: number | null = null;

/**
 * SPEC-031 D9: the labelling budget in seconds the results screen passes to labelMetrics. METRIC_LABEL_TIMEOUT_S when
 * it is set; otherwise the test-only build flag NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S (a number above 0), which only
 * scripts/build-metrics-on.mjs sets; otherwise null, and the page then labels nothing. Never set the flag for a
 * deployed build: with no timeout the public site shows no model-labelled metrics.
 */
export function metricLabelTimeoutS(): number | null {
  if (METRIC_LABEL_TIMEOUT_S !== null) return METRIC_LABEL_TIMEOUT_S;
  const flag = Number(process.env.NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S);
  return Number.isFinite(flag) && flag > 0 ? flag : null;
}

/**
 * Whether the graph and the results screen use metrics. The one place that reads the test-only build flag
 * NEXT_PUBLIC_TEST_SHOW_METRICS=1, which the browser-test build and the unit tests set (SPEC-011, AC6). Never set it
 * for a deployed build: the metrics-off browser tests run against that build and fail if metrics are on.
 */
export function metricsShown(): boolean {
  return SHOW_METRICS || process.env.NEXT_PUBLIC_TEST_SHOW_METRICS === "1";
}

/**
 * SPEC-019 D1: the cited answer on the public site. Turned on by DECISION-SHOW-ANSWER-ON-20261217, which names both
 * passing M2 gate runs (answers-2026-12-12T01-18-17Z 10 of 10, answers-2026-12-12T01-26-00Z 9 of 10) and Max's review
 * of the answers with 0 of 35 quotes unsupported (SIGNOFF-M2-20261211). Rollback: set false with its own decision row.
 */
export const SHOW_ANSWER: boolean = true;

/**
 * Whether the results screen shows the answer panel. The one place that reads the test-only build flag
 * NEXT_PUBLIC_TEST_SHOW_ANSWER=1, which only the fake-model and answer-eval builds set (SPEC-019 D2, D4). Never set it
 * for a deployed build: the metrics-off browser tests run against that build and fail if the answer is shown.
 */
export function answerShown(): boolean {
  return SHOW_ANSWER || process.env.NEXT_PUBLIC_TEST_SHOW_ANSWER === "1";
}

/** SPEC-030 D1: scores in the answer panel (chips, summary, table). On, but shown only while the answer is shown. Rollback: set false. */
export const SHOW_ANSWER_METRICS: boolean = true;

/** Whether the answer panel shows scores (SPEC-030 D1). Follows `answerShown()`, so the public site shows none while SHOW_ANSWER is false. */
export function answerMetricsShown(): boolean {
  return answerShown() && SHOW_ANSWER_METRICS;
}

/** SPEC-025 D9: the "Rank with MedCPT" switch is off on the public site. Changes only by a decision row that names a
 * passing score-rank result file. */
export const SHOW_MEDCPT: boolean = false;

/**
 * SPEC-027 D3: the MedCPT load budget in seconds, from turning the switch on until the model is ready: 4 times one
 * measured cold load, rounded up to the next 30 s (loadBudgetFromColdLoad). Measured loadMs 70328 in
 * eval/results/rank-run-2026-12-13T00-42-31Z.json, so 300; set by SPEC-027 amendment A2. If it were null the switch
 * would stay hidden outside the eval build.
 */
export const MEDCPT_LOAD_TIMEOUT_S: number | null = 300;

/** Whether this is the MedCPT eval build, from the test-only flag NEXT_PUBLIC_TEST_MEDCPT=1, which only
 * scripts/build-medcpt-eval.mjs sets. Never set it for a deployed build. rankTimeoutS() below and loadMedcptForBuild()
 * in components/results/rank-switch.tsx read the flag directly too; the latter must, so the bundler drops the model
 * import from every other build. */
export function medcptEvalBuild(): boolean {
  return process.env.NEXT_PUBLIC_TEST_MEDCPT === "1";
}

/**
 * SPEC-031 D7 (M5 Task 6): whether this is the metrics eval build, from the test-only flag
 * NEXT_PUBLIC_TEST_METRICS_EVAL=1, which only scripts/build-metrics-eval.mjs sets. The eval-only window hook that
 * labels given PMIDs with the real model exists only here. Never set it for a deployed build. app/page.tsx repeats
 * the literal so the bundler drops the hook from every other build.
 */
export function metricsEvalHookEnabled(): boolean {
  return process.env.NEXT_PUBLIC_TEST_METRICS_EVAL === "1";
}

/** The rule behind medcptShown(), with its inputs passed in so a test can set them. */
export function medcptShownFor(v: { show: boolean; timeoutS: number | null; evalBuild: boolean }): boolean {
  return (v.show && v.timeoutS !== null) || v.evalBuild;
}

/** The rule behind medcptLoadTimeoutMs(): the eval build has no load limit, because it measures the cold load. */
export function medcptLoadTimeoutMsFor(v: { timeoutS: number | null; evalBuild: boolean }): number | null {
  return v.evalBuild || v.timeoutS === null ? null : v.timeoutS * 1000;
}

/**
 * Whether the results show the MedCPT switch: in the eval build, or when SHOW_MEDCPT is on and the load budget is set
 * (SPEC-027 D3).
 */
export function medcptShown(): boolean {
  return medcptShownFor({ show: SHOW_MEDCPT, timeoutS: MEDCPT_LOAD_TIMEOUT_S, evalBuild: medcptEvalBuild() });
}

/** SPEC-027 D3: the load budget in milliseconds, or null for no limit (the eval build, or while the value is unset). */
export function medcptLoadTimeoutMs(): number | null {
  return medcptLoadTimeoutMsFor({ timeoutS: MEDCPT_LOAD_TIMEOUT_S, evalBuild: medcptEvalBuild() });
}

/** SPEC-025 A3: the ranking budget in seconds. EVAL_RANK_TIMEOUT_S only in the MedCPT eval build (the same test-only
 * flag as medcptShown()), RANK_TIMEOUT_S everywhere else. */
export function rankTimeoutS(): number {
  return process.env.NEXT_PUBLIC_TEST_MEDCPT === "1" ? EVAL_RANK_TIMEOUT_S : RANK_TIMEOUT_S;
}

/** SPEC-025 D1, SPEC-027 D1: our ONNX copy of ncbi/MedCPT-Cross-Encoder (revision 71caf65d4927987813984f54c284405a13fcca49), on
 * huggingface.co, uploaded by Max on 2026-12-12 (plan Task 4). Loaded by commit, never by branch, so the file can't
 * change under the site. The revision below is the commit that holds onnx/model_fp16.onnx (SPEC-027 D1); its LFS sha256,
 * d107469c00899bc43d97bab23ce255b6ded6df267fd36740821fcb843245dc35, matches the local conversion report (checked
 * 2026-12-13). It replaces cfc791bc52e286d79a52d4656788fb792e29222b (the 8-bit file, sha256 of
 * onnx/model_quantized.onnx a95eafb2b21fdb1e69257b4d210646620771b37ca7ea6250d8a2651f769f0188). */
export const MEDCPT_MODEL_REPO: string = "datagodzilla/MedCPT-Cross-Encoder-ONNX";
export const MEDCPT_REVISION: string = "df98c9787f19058d557407b362beff54e608c0b0";
/** SPEC-027 D1: the half-precision file (transformers.js loads onnx/model_fp16.onnx), which runs on WebGPU. The 8-bit
 * file of SPEC-025 D1 is not used on WebGPU. */
export const MEDCPT_DTYPE = "fp16";
/** SPEC-027 D2: the scorer runs on WebGPU; there is no WASM fallback. */
export const MEDCPT_DEVICE = "webgpu" as const;
/** SPEC-025 D5: NCBI's model reads at most 512 tokens per pair. */
export const MEDCPT_MAX_TOKENS = 512;

/** Whether the MedCPT model repository and commit are pinned; until then the loader refuses to run. */
export function medcptPinned(): boolean {
  return MEDCPT_MODEL_REPO !== "<pin>" && MEDCPT_REVISION !== "<pin>";
}

/**
 * Whether the answer button uses the scripted test model instead of WebLLM. The one place that reads the test-only
 * build flag NEXT_PUBLIC_TEST_FAKE_MODEL=1, which only the browser-test build sets (scripts/build-fake-model.mjs).
 * Never set it for a deployed build.
 */
export function fakeModelEnabled(): boolean {
  return process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1";
}

/**
 * Whether a held-back answer exposes the question words grounding named, as `data-held-back-words` on its message
 * (SPEC-017 D3). The one place that reads the test-only build flag NEXT_PUBLIC_ANSWER_EVAL_HOOK=1, which only the
 * answer-eval build sets (scripts/build-answers-eval.mjs). Never set it for a deployed build.
 */
export function answerEvalHookEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ANSWER_EVAL_HOOK === "1";
}
