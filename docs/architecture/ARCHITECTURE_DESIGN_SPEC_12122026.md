# PaperGraph Lite Architecture Design Spec
*Created: 2026-12-12 16:46 EST*

This page records what the architecture is and where it stands:

| Field | Value |
| --- | --- |
| Status | Living document. Records the architecture as built; decides nothing |
| Source of truth | [SPEC-001](../specs/SPEC-001-project.md) and its decision specs (SPEC-002 onward). A change to any element needs a decision spec first |
| Graph detail | [MULTI_AGENT_WORKFLOW.md](MULTI_AGENT_WORKFLOW.md) |
| As of | 2026-12-16 04:33 EST (synced to `16a23bd`); GitHub `main` is at `16a23bd`, where CI run 49744288815 passed with its deploy (07:34:09 UTC). iCite status and Figure 3 last updated on 2026-12-14 |
| Build state | Tracker 90.9% (80 of 88 points), 47 of 54 tasks, 5 of 6 gates passed (M0 to M4), RAG AMBER. M5 (metrics) changed approach on 2026-12-15: SPEC-031's development runs stopped short of their bar (DEV-STOP-SPEC-031-20261215), and SPEC-033, a learned scorer, replaced it (ACCEPT-SPEC-033-20261215, `5299076`). M5 stands at 5 of 13 points (SPEC-031's T-055, T-056, T-057 and T-059, and SPEC-033's T-061, which is recorded done in the working tree and not yet committed). SPEC-033 plan Tasks 1 to 5 are committed (`656ab8e`, `6fed14e`, `c2cf8fa`, `8e913bb`, `7f7f68d`). Checks at `16a23bd`: vitest 1,712 of 1,712 in 83 files, pytest 152 passed |

**TL;DR:** PaperGraph Lite is a static site on GitHub Pages with no application server. All computing happens in the visitor's browser: a LangGraph.js graph, WebLLM running Llama 3.2 3B on WebGPU, and MedCPT behind a flag. Outside calls are limited to 5 allowlisted origins, and evals run on the developer's machine.

This page is for engineers and technical reviewers who want the whole system on one page. Each section below lists one layer: what each part is, where it runs, its pinned version and its status. The inventory was built from the code, not from reference documents: `web/package.json` (pinned versions), [web/lib/config.ts](../../web/lib/config.ts), [web/lib/net.ts](../../web/lib/net.ts), [web/next.config.ts](../../web/next.config.ts), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), and the `tools/`, `scripts/` and `eval/` folders.

<!-- toc -->
## Contents

- [Where Each Part Runs](#where-each-part-runs)
- [1. Client-Host Architecture](#1-client-host-architecture)
- [2. In-Browser Application Logic](#2-in-browser-application-logic)
- [3. Models](#3-models)
- [4. Compute in the Browser](#4-compute-in-the-browser)
- [5. Outside Data APIs](#5-outside-data-apis)
- [6. Model and File Hosts](#6-model-and-file-hosts)
- [7. Security Boundary](#7-security-boundary)
- [8. Testing, Evals and Observability](#8-testing-evals-and-observability)
- [9. Development-Only Tools (Never Shipped)](#9-development-only-tools-never-shipped)
- [Request Flow, End to End](#request-flow-end-to-end)
- [Pending Changes](#pending-changes)
- [Change Control](#change-control)
- [References](#references)

<!-- /toc -->

## Where Each Part Runs

The figure sorts every part of the system by the place it runs:

![PaperGraph Lite architecture by where each part runs: the visitor's browser, GitHub, outside services, and the development machine](figures/fig-1-architecture-where-it-runs.png)

*Figure 1. There is no application server. GitHub only stores and serves files, the visitor's browser does all the work, and the developer's machine does development and evals.*

**Rule:** at run time, only the visitor's browser computes; everything else is a file host or a public data API on the allowlist.

## 1. Client-Host Architecture

These parts build the site and deliver it to the visitor:

| Element | What it is | Role here | Status |
| --- | --- | --- | --- |
| **Static export** | Next.js `output: "export"` | Builds the whole site into plain HTML, JS and CSS files, with no server code | Built |
| **GitHub Pages** | Static file host | Serves the files at datagodzilla.github.io/papergraph-lite/ | Live since 2026-12-07 |
| **GitHub Actions CI** | `ci.yml` | Python tests, lint, type check, unit tests, test builds, Tailwind check, browser tests, then deploy | Built; deploys on push to `main` when `PAGES_ENABLED` is on. The deploy job joins concurrency group `pages` with `cancel-in-progress: false`, so a later deploy waits for the one in progress and only the newest waiting run is kept (ISSUE-028, resolved in `061e0fb`) |
| **Next.js 16.4.6 + React 19.3.0** | Web framework and UI library | The page, results screen, answer panel and switches | Built |
| **Tailwind 4.3.3, shadcn, Base UI, lucide** | Styling and UI components | Look and layout | Built |

"Client-host" here means a *thick client and a dumb host*. The host never runs code for a visitor, so there is nothing to scale, secure or pay for on the server side ([SPEC-002](../specs/SPEC-002-browser-only-stack.md)).

## 2. In-Browser Application Logic

All application logic is code that runs in the browser, in these parts:

| Element | Package | Role | Status |
| --- | --- | --- | --- |
| **LangGraph.js graph** | `@langchain/langgraph` 1.7.5, `@langchain/core` 1.5.1 | One fixed graph in [web/lib/graph.ts](../../web/lib/graph.ts). Search half: `input_guard` → `build_query` → `search` → `fetch` → `rank` → `extract`. Answer half: `select_evidence` → `generate` → `verify` → `output_guard` | Built |
| **Query rules** | [web/lib/pubmed/](../../web/lib/pubmed/) | Turn the question into PubMed key terms, with fallbacks (code, not a model) | Built |
| **Evidence** | [web/lib/evidence/](../../web/lib/evidence/) | Sentence splitting, highlighting, study type, criteria, metrics | Built |
| **Metric labelling** | [candidates.ts](../../web/lib/evidence/candidates.ts), [label-prompt.ts](../../web/lib/evidence/label-prompt.ts), [label-metrics.ts](../../web/lib/evidence/label-metrics.ts) | Code lists every number in a paper's evidence sentences as a candidate (SPEC-031 D1, `6cade92`). The model labels candidate IDs with one of six kinds (D2, `4c2e266`); since prompt changes 1 and 2 the prompt shows short IDs (`c1`, `c2` …) and tells the model to leave most numbers out (`f7ff0e7`, DECISION-METRICS-PROMPT-CHANGE-1/2-20261215). `labelMetrics` checks every label and takes the value, interval and raw text from the candidate, never from the model, and lists each drop with its reason (D3, D9, `d83ba10`) | **Superseded by SPEC-033** (DEV-STOP-SPEC-031-20261215, ACCEPT-SPEC-033-20261215). The best development set reached precision 0.352 and recall 0.543, against the bar of 0.97 and 0.75. `candidates.ts` carries over to SPEC-033; `label-prompt.ts` and `label-metrics.ts` stay in the repository with their tests, unwired going forward (SPEC-033 D9); **off** (`METRIC_LABEL_TIMEOUT_S = null`, `SHOW_METRICS = false`) |
| **Learned metric scorer** | [candidates.ts](../../web/lib/evidence/candidates.ts), [metric-features.ts](../../web/lib/evidence/metric-features.ts), [train-metric-scorer.ts](../../web/lib/evidence/train-metric-scorer.ts), [metric-scorer.ts](../../web/lib/evidence/metric-scorer.ts), [metric-checks.ts](../../web/lib/evidence/metric-checks.ts) | `listCandidates` also reads space-grouped numbers and `million`/`billion` (SPEC-033 D1, `656ab8e`). Each candidate gets 44 binary features: measure words by distance, the word after the number, the number's shape, and whether the rule `extractMetrics` read it (D2, `6fed14e`). A deterministic trainer fits one L2-regularised logistic regression per kind and sets each kind's threshold from out-of-fold scores (D3, D4, `c2cf8fa`). `pickMetrics` applies the committed weights at run time, with no model: among the kinds that clear their threshold it takes the one furthest above it, then runs that kind's check, with no fallback to another kind (D4, `8e913bb`). It lives in the browser-safe `metric-scorer.ts`, with `KindModel`, `ScorerWeights` and `scoreOf` moved there from the trainer, and a test pins that it imports nothing from `node:`, `@/lib/scoring` or the trainer. The Node-only `weightsSha256` is in `metric-scorer-hash.ts`, which the page never imports | Built through plan Task 5, tested on synthetic data only. The committed weights file is a placeholder: every threshold is `null`, so no kind fires (a test pins this) until a training run replaces it. **Not wired** to the page or to `score:metrics` (M5 plan Tasks 6 and 8) |
| **Labelling on the results screen** | [use-page-metrics.ts](../../web/components/results/use-page-metrics.ts), [shared-model.ts](../../web/lib/answer/shared-model.ts) | The cards and the comparison table take metrics only from `labelMetrics`, for the papers on the visible page. `usePageMetrics` labels one paper at a time in page order, keyed by the page's PMIDs; a page change aborts the old run, and none of its results show. It runs only when metrics are shown, the visitor has loaded the model (`useModelReady()`), and a label timeout exists (SPEC-031 D4, D10, `3280e10`). It returns each paper's state beside its metrics (waiting, labelled or failed), and the card and table text follows it: "Metrics need a browser with WebGPU", "Load the model to see metrics", "Reading the numbers…", "Couldn't read the numbers", and the metrics or "Not stated in the abstract" only once the paper is labelled (`45c7106`) | Wired (`3280e10`) and still in the code at `16a23bd`; **off on the live site**, because the public build has no label timeout. **Superseded by SPEC-033:** plan Task 8 rewires the page to take metrics from the scorer for every paper, with no model and no wait, and removes the model-dependent states (SPEC-033 D8) |
| **Guards** | [web/lib/guards/](../../web/lib/guards/) | Input (PHI, empty), scope, output (advice wording, identifiers) | Built |
| **Answer checks** | [web/lib/answer/checks.ts](../../web/lib/answer/checks.ts) | Citation and relevance per picked sentence (SPEC-023) | Built |
| **Answer findings and summary** | [web/lib/answer/findings.ts](../../web/lib/answer/findings.ts), [summary.ts](../../web/lib/answer/summary.ts) | `answerFindings(claims)` reads the values in each verified quote on its own; `answerSummary()` writes the summary from fixed templates, so the model still writes no text (SPEC-030 D2, D3) | Built (`c6ac5ba`); shown only where the answer is shown |
| **Results paging** | [web/lib/config.ts](../../web/lib/config.ts) `PAGE_SIZE = 10`, `EXAMPLE_QUESTIONS` | Pages of 10 with a pager top and bottom, floating scroll buttons, three example questions (SPEC-030 D5 to D7) | Live (`c6ac5ba`) |
| **Reranking** | [web/lib/rank/](../../web/lib/rank/) | `rerankTop`, the MedCPT worker and its fetch guard, nDCG scoring | Built behind a flag |

The graph has 10 steps in two halves, and only the answer half touches a model. The answer findings and summary run after `output_guard` as plain code, not as graph nodes. Metric labelling isn't a graph node either, and neither is SPEC-033's scorer.

Since `3280e10` the results screen calls labelling, and `extract` no longer calls the rule `extractMetrics`, which stays for the rule baseline score and the answer panel's chips. Nothing on the live site labels today: the public build has no label timeout (`METRIC_LABEL_TIMEOUT_S = null`) and `SHOW_METRICS` is `false`. This labelling path is superseded by SPEC-033 (ACCEPT-SPEC-033-20261215): M5 plan Task 8 replaces it on the results screen with the learned scorer, and `extractMetrics` becomes one of the scorer's input features, never shown on its own (SPEC-033 D2, D8).

The labelling checks are these (SPEC-031 D3, D9). SPEC-033 keeps them unchanged as the floor after its scorer picks a kind (SPEC-033 D4). Since `8e913bb` both paths call one shared `kindCheck` in [metric-checks.ts](../../web/lib/evidence/metric-checks.ts), and `label-metrics.ts` no longer keeps its own copy:

| Kind | Kept only if |
| --- | --- |
| `auc` | The value is in [0, 1] |
| `or`, `hr`, `rr` | The value is above 0 and inside any interval |
| `n` | The value is a whole number of at least 1 |
| `follow_up` | The candidate has a duration word |

The labelling call is aborted at `METRIC_LABEL_TIMEOUT_S`, counted from the moment the call leaves the shared model's queue (`onStart`), so time spent queued doesn't count against it (ruling T5-R8, `3280e10`). That budget is `null`, which keeps labelling off. It stays `null`: the development runs stopped before setting it, and SPEC-031's Amendment A1 (the label timeout) won't be written (DEV-STOP-SPEC-031-20261215; SPEC-033 D9). The full node-by-node detail is in [MULTI_AGENT_WORKFLOW.md](MULTI_AGENT_WORKFLOW.md).

A known limit of the labelling path, that an answer can wait behind at most one label call per attempt, is moot going forward (resolved by ACCEPT-SPEC-033-20261215). It was recorded for SPEC-031's timeout amendment, which won't be written, and SPEC-033 makes no model call for metrics, so no label call can queue ahead of an answer once Task 8 rewires the page.

## 3. Models

These are the models in the code, with where their weights come from:

| Model | Runs with | Job | Weights from | Status |
| --- | --- | --- | --- | --- |
| **Llama 3.2 3B Instruct** (`Llama-3.2-3B-Instruct-q4f16_1-MLC`) | WebLLM `@mlc-ai/web-llm` 0.2.89, on WebGPU | Picks the evidence sentence IDs that answer the question (SPEC-014, SPEC-023). Second closed-choice use: labels code-found number candidates with one of six kinds, one request per paper on the visible page (SPEC-031 D2, D4) | Hugging Face `mlc-ai/…`, about 1.8 GB | Built; M2 signed off; **off on the public site** (`SHOW_ANSWER = false`). Labelling: wired into the results screen (`3280e10`), **off** (`METRIC_LABEL_TIMEOUT_S = null`); **superseded by SPEC-033** (DEV-STOP-SPEC-031-20261215), so the model's second job goes away when plan Task 8 rewires the page |
| **MedCPT Cross-Encoder** (NCBI) | transformers.js `@huggingface/transformers` 4.3.2 + ONNX Runtime Web, in a Web Worker | Scores (question, paper) pairs to reorder the top 50 (SPEC-025) | The developer's ONNX copy `datagodzilla/MedCPT-Cross-Encoder-ONNX`, pinned commit; 8-bit, about 110 MB | Built, CPU; **failed on speed** (119 s vs 15 s); switch off |
| MedCPT fp16 on WebGPU | same, `device: "webgpu"` | Same job, faster | New fp16 file in the same repository, about 220 MB | **Gate passed, not shipped** (SPEC-027 accepted 2026-12-12; passed 2026-12-13, RESULT-SPEC027-MEDCPT-20261213) |
| Scripted fake model | [web/components/answer/test-model.ts](../../web/components/answer/test-model.ts) | Stands in for Llama in tests and the fake-model build | none | Built (tests only) |
| Trial candidates: Qwen2.5-1.5B, Phi-3.5-mini, Qwen2.5-3B | WebLLM | Compared in the four-model trial, then not chosen | Hugging Face | Trial only |

Only one model answers questions on the site, and today it is switched off. SPEC-031 gives the same pinned model a second job, and it is just as closed: the model returns only `{id, kind}` pairs, `parseLabels` drops anything else, and code takes every value from the candidate (`4c2e266`, `d83ba10`). In both jobs the model writes no text.

The second job didn't meet its development bar: after two prompt changes the best set reached precision 0.352 and recall 0.543, against 0.97 and 0.75 (DEV-STOP-SPEC-031-20261215, `5299076`). SPEC-033 replaces it with a learned scorer: one L2-regularised logistic regression per kind over binary features of the candidates, with weights trained deterministically by `npm run train:metric-scorer` in the owner's terminal on the 90 development abstracts and committed as `web/lib/evidence/metric-scorer-weights.json`, with no abstract text saved (SPEC-033 D3, AC5). It is plain code in the site bundle, so **no model runs for metrics** at run time, and it isn't listed in the table above. The training script is built (plan Task 5, `7f7f68d`) but hasn't been run yet, so the committed weights are still a placeholder that fires no kind.

Both jobs use one shared model ([shared-model.ts](../../web/lib/answer/shared-model.ts)), so the engine loads onto the GPU once. Its `generate` calls run one at a time, in the order they were made, and a queued call that aborts never runs (SPEC-031 D10, `3280e10`). MedCPT ranks better but was too slow on the CPU, which is why SPEC-027 moves it to WebGPU.

> **Note**
> Ollama isn't in the code. The project rules allow it for development only, and [web/lib/answer/model.ts](../../web/lib/answer/model.ts) has only WebLLM and the scripted fake. Its `generate()` takes an optional reply schema for the labelling request (`LABEL_SCHEMA`); without one, it behaves as before (SPEC-031 D2, `4c2e266`). It also takes an optional `onStart`, fired when the call begins on the engine, which the label timeout counts from (ruling T5-R8, `3280e10`). Since `5b3ee84`, a `ModelError` keeps WebLLM's own error name and message in a `detail` field, cut to 500 characters, for logs and eval runs; the page never shows it (ISSUE-030, at `workaround`: the model failed to load once in the first live metric run, then loaded on the next three).

## 4. Compute in the Browser

The browser supplies all the compute, through these features:

| Element | What it is | Used by | Status |
| --- | --- | --- | --- |
| **WebGPU** | Browser access to the graphics chip | Llama via WebLLM; MedCPT under SPEC-027 | Built for Llama; accepted for MedCPT (SPEC-027), not shipped |
| **WebAssembly** | Compiled code the browser runs at near-native speed | WebLLM's model library; ONNX Runtime (MedCPT on CPU), served from the site's own `/ort/` folder (SPEC-025 A1) | Built; allowed by `'wasm-unsafe-eval'` (SPEC-015) |
| **Web Worker** | Background thread | MedCPT scoring, so the page and its timeout stay live (SPEC-025 A2, ISSUE-022) | Built |
| **Browser cache** | Storage for downloaded files | Model weights download once, then load locally | Built-in |

Because weights are cached, a visitor pays the download cost once per model, not once per question.

## 5. Outside Data APIs

The model has no tools. These services are called by code, from the browser:

| Service | Endpoint | Used for | Rules | Status |
| --- | --- | --- | --- | --- |
| **PubMed E-utilities** (NCBI) | `eutils.ncbi.nlm.nih.gov/entrez/eutils`: `esearch` (find PMIDs, JSON, sorted by relevance, up to 100) and `efetch` (titles and abstracts, XML) | Search and fetch steps | `tool=papergraph-lite`, never `email` or `api_key`; 3 requests a second; 15 s timeout; one retry after a 429 | Live |
| **iCite** (NIH) | `icite.od.nih.gov/api/pubs` | Citation counts per paper, shown on each card and in the comparison table | Called by the results screen after the graph returns papers, not by a graph node; same timeout; a missing count shows as "Not available" | Live (SPEC-011 D4 keeps citations with metrics off) |

These are the only 2 data APIs on the allowlist. E-utilities requests carry `tool=papergraph-lite` and never an email address or API key.

`SHOW_METRICS = false` doesn't turn iCite off. It hides only the reported numbers from abstracts (sample size and the metrics column), which stay off until a metrics result passes (M5).

Since `3280e10` those numbers come only from the model's checked labels of code-found candidates, never from the rule `extractMetrics`. SPEC-031 adds model labelling to those numbers, and calls no new service: the model runs in the browser, and labelling adds no host, origin or content security policy entry (ACCEPT-SPEC-031-20261214).

That path is superseded by SPEC-033 (ACCEPT-SPEC-033-20261215): once plan Task 8 rewires the page, the numbers come only from the learned scorer, which is plain code with a committed weight file, so metrics need no model download and add no host or origin either (SPEC-033 D8). Only the training run (`npm run train:metric-scorer`, `7f7f68d`) fetches PubMed, from the owner's terminal, never the site.

## 6. Model and File Hosts

These hosts serve files to the browser and run nothing:

| Host | Serves | Status |
| --- | --- | --- |
| **huggingface.co** | Model weights: Llama (`mlc-ai`) and MedCPT (the developer's ONNX copy, pinned by commit) | On the allowlist |
| **us.aws.cdn.hf.co** | Hugging Face's download CDN, where weight requests are redirected | On the allowlist |
| **raw.githubusercontent.com** | WebLLM's compiled WebGPU model library (`.wasm`) | On the allowlist |

Hugging Face only **stores** files. Nothing runs there.

## 7. Security Boundary

Four controls keep the browser inside the allowlist and keep unfinished features off:

| Element | Where | Role |
| --- | --- | --- |
| **`ALLOWED_ORIGINS`** | [web/lib/config.ts](../../web/lib/config.ts) | The only 5 outside addresses the site may contact: NCBI, iCite, Hugging Face, its CDN, GitHub raw |
| **Content security policy** | `<meta>` tag from `cspContent()` in [web/lib/net.ts](../../web/lib/net.ts) | The browser enforces the same list (`connect-src`); `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` |
| **Worker fetch guard** | [web/lib/rank/worker-fetch.ts](../../web/lib/rank/worker-fetch.ts) | Repeats the allowlist inside the MedCPT worker, which the page's `<meta>` policy doesn't reach |
| **Feature switches** | `SHOW_ANSWER`, `SHOW_METRICS`, `SHOW_MEDCPT` (all `false`), and `SHOW_ANSWER_METRICS` (`true`, which only narrows the answer: SPEC-030 D1). The labelling budget `METRIC_LABEL_TIMEOUT_S` is `null`, which keeps metric labelling off (SPEC-031 D9); it stays `null` under SPEC-033, which needs no labelling budget (SPEC-033 D9) | Each turns on only by a decision row from the project owner; `SHOW_METRICS` only after SPEC-033's gate passes (SPEC-033 D10). Test-only build flags never reach a deployed build. `metricLabelTimeoutS()` reads one, `NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S`, which only the metrics-on browser build sets; that build loads the scripted model (`3280e10`) |

The allowlist is written twice on purpose: once in code, and once in the policy the browser itself enforces.

> **Warning**
> One open item (DECISION-SPEC-031-TRACKER-TASKS-20261215, `50bbe2e`): the test hooks `__loadSharedModel` and `createScriptedModel` ship in the public bundle. They are inert, because both are guarded by `fakeModelEnabled()`, which reads `process.env.NEXT_PUBLIC_TEST_FAKE_MODEL` at run time, but [shared-model.ts](../../web/lib/answer/shared-model.ts) imports `createScriptedModel` unconditionally. Both are still present at `16a23bd`, the deployed build. M5 plan Task 8 Step 6 fixes it before the gate: a literal-guarded dynamic import, and a post-build check, `scripts/check-no-test-hooks.mjs`, that fails the build while either hook is present in `out/`.

## 8. Testing, Evals and Observability

These parts measure whether each feature is good enough to switch on:

| Element | Package / command | Role | Where it runs |
| --- | --- | --- | --- |
| **Vitest + jsdom** | `vitest` 5.1.2 | Unit tests on synthetic fixtures, no network, each under vitest's default 5,000 ms per-test limit. The trainer's out-of-fold test passed locally but timed out in CI run 49728997556 on `4a9f17b`, so that deploy was skipped; it now trains once per fold instead of once per paper, with its assertions unchanged (ISSUE-031, `5b06c3d`). CI run 49731534477 on `6f0f127` passed and deployed | The developer's Mac and CI |
| **Playwright** | `@playwright/test` | Browser tests (CI), and live evals: answers, model trial, MedCPT run | CI; live evals on the developer's Mac |
| **Scoring scripts** | `score:search`, `score:metrics`, `eval:answers`, `rank:sheet`, `score:rank`, `pick:test-pmids`, and `eval:search:weekly` and `eval:search:upload` (M4, `5d4fbfb`) | Turn live runs into the committed summaries in `eval/results/` | The developer's Mac (Node, `tsx` 4.23.15) |
| **LangSmith** | `langsmith` 0.14.1, [web/scripts/eval-upload.ts](../../web/scripts/eval-upload.ts) | Uploads answer-eval results (questions, PMIDs, sentence IDs, scores, no abstract text) to the dataset `papergraph-lite-questions`. A second dataset, `papergraph-lite-search`, takes the weekly search score ([web/scripts/search-upload.ts](../../web/scripts/search-upload.ts), SPEC-029). Does nothing without `LANGSMITH_API_KEY` | Node only, never the browser; **no tracing in the site** |
| **Eval data** | `eval/questions.json`, `relevance.json`, `rank_relevance.json`, `answer_review*.json`, `medcpt_pairs.json` | Golden questions, the developer's blind ratings, and the reviews that decided M1 to M3 | Repository |
| **Metric test set 4** | `eval/metric_test4_pmids.json` | The SPEC-031 gate set, now the SPEC-033 gate set too: 30 PMIDs, frozen with a sha256 before any run (FREEZE-METRIC-PMIDS-TEST4-20261214, `a6ae418`; SPEC-033 D6). SPEC-031's gate was never run on it (DEV-STOP-SPEC-031-20261215), so no extractor has seen it. The owner labels it blind, and the labels' sha256 gets its own row before the gate. The gate is one `score:metrics` run with the scorer as its extractor (SPEC-033 D7). The thresholds are unchanged: precision ≥ 0.95, recall ≥ 0.70 | Repository; blind labels (T-066) and the gate run (plan Task 9, T-019) are still to come (M5) |
| **Metric scorer training** | `npm run train:metric-scorer` ([web/scripts/train-metric-scorer.ts](../../web/scripts/train-metric-scorer.ts), [web/lib/train-run.ts](../../web/lib/train-run.ts); built in M5 plan Task 5, `7f7f68d`) | Fetches the 90 development abstracts once, trains the scorer, scores three held-out rotations (each development set scored by a scorer trained on the other two) against the bar of precision ≥ 0.97 and recall ≥ 0.75, with at most three changes, and writes `metric-scorer-weights.json`; no abstract text is saved (SPEC-033 D3, D5). Each rotation goes to `train-metrics-heldout-<dev1\|dev2\|dev3>-<stamp>.json` in `eval/results/`, renamed from the plan's `score-metrics-heldout-` so the `/admin` results loader ([web/lib/admin/results.ts](../../web/lib/admin/results.ts)), which reads every `score-metrics-*` file, ignores them; a test pins it. Test set 4's PMID list is read only to refuse overlap, never fetched | The owner's terminal, because it fetches PubMed. Built, not yet run: no held-out result file exists, and the weights are still the placeholder |
| **Weekly search eval** | [`.github/workflows/search-eval.yml`](../../.github/workflows/search-eval.yml) | Weekly and manual only; the only workflow that reads a secret, `LANGSMITH_API_KEY`, in its upload step; added in `d3f1336`; in `c357e21` a failed run keeps its file and the guards were widened | GitHub Actions; first run 49144866757, started by hand on 2026-12-13, passed 10 of 10 after a re-score (`58e633f`); its upload skipped because the secret wasn't set. The key was first saved as a repository variable, not a secret, so run 49176218032 and the runs after it skipped the upload (ISSUE-027, reopened in `a665440`). With the key saved as a secret, run 49443660058 uploaded 10 examples (ISSUE-027 resolved, `63c855e`). The job has a 15-minute timeout (`73d2f07`). Without the key, the upload still skips with exit 0, and it now prints a `::warning` annotation and a job-summary line instead of skipping silently (SPEC-029 A1, AMEND-SPEC-029-A1-20261213, `57bba6d`) |
| **Privacy host test** | `web/e2e/privacy-requests.spec.ts` | Checks the privacy notice names every host the page contacts (SPEC-029 D17, `c71b60e`) | CI |
| **`/admin` page** | `web/app/admin/page.tsx`, `web/lib/admin/` | A static page built from committed files in `eval/results/` and `eval/deploys.json`, public fields only (SPEC-029, `322dc14`) | GitHub Pages, built at deploy |

LangSmith never runs in the visitor's browser, so the public site sends no traces anywhere.

## 9. Development-Only Tools (Never Shipped)

These Python and data tools run on the developer's machine and never reach the site:

| Element | What it does | Status |
| --- | --- | --- |
| `tools/medcpt/convert.py`, `reference_scores.py` | Export NCBI's MedCPT to ONNX; score the copy-check pairs with the original model | Built (SPEC-025 D6). An fp16 export is part of SPEC-027 D1 |
| `scripts/build_mesh_omop.py` | MeSH codes → `Maps to` → standard OMOP `concept_id`, from the local OMOP vocabulary in Postgres (`psycopg` 3.3.10, `click` 8.5.1) | Built. The output file **stays local**, under `data/local/` (SPEC-026) |
| `scripts/project_summary.py`, `traceability_matrix.py`, `check_committed.sh` | Project hub, milestone × spec × task matrix, a check run before each push (clean copy is a shared clone, `fc84cb8`) | Built |

The MeSH-to-OMOP output is a local file by decision (SPEC-026), so it never ships with the public site.

## Request Flow, End to End

Follow Dana, the project's example user, through one visit:

1. Dana's browser loads the static files from **GitHub Pages**.
2. Her question runs through the **LangGraph.js** graph in her browser, starting with the input guard and the query rules.
3. The graph calls **PubMed E-utilities** through the **allowlist** to search and fetch papers.
4. Code ranks the papers and extracts the evidence sentences. Once the results show, the page asks **iCite** for each paper's citation count, also through the allowlist.
5. If she asks for an answer, **WebLLM** downloads **Llama 3.2 3B** from **Hugging Face** and runs it on **WebGPU**. On the public site this step is off today (`SHOW_ANSWER = false`).
6. Code checks every sentence the model picks before the page shows it, then reads the values in the quotes and writes the summary from fixed templates (SPEC-030).
7. If the MedCPT switch ships, **transformers.js** runs **MedCPT** in a **Web Worker** to reorder the top papers.
8. Behind all this, **Playwright**, the scoring scripts and **LangSmith** on the developer's machine measure whether each part is good enough to switch on.

At no step does a server run code for Dana. Every outside call in steps 3, 4, 5 and 7 goes to an origin on the allowlist.

The figure shows the same visit across the five places it touches:

![PaperGraph Lite request flow across five places: the developer pushes and CI deploys the static site to GitHub Pages; the visitor's browser loads it and runs the LangGraph.js graph, which searches PubMed E-utilities through the allowlist, ranks and extracts evidence, and, when answers are on, downloads Llama 3.2 3B from Hugging Face and runs it with WebLLM on WebGPU to pick sentences that code checks before showing them; the developer's machine runs the evals](figures/fig-2-architecture-request-flow.png)

*Figure 2. Every arrow into the visitor's browser carries files or data, never a request to run code: GitHub serves the site, PubMed returns papers, and Hugging Face serves model weights. The answer step is off on the public site today (`SHOW_ANSWER = false`). MedCPT, also off, is left out, and so is iCite, which is live and adds citation counts after the results show.*

For every element at once, including the parts Figure 2 leaves out, open the interactive map:

- [Figure 3. Every architecture element](figures/fig-3-architecture-all-elements.html): all 20 components from sections 1 to 9, grouped by the developer machine, GitHub, the visitor's browser and the allowlisted origins. WebLLM and MedCPT carry an "off" tag, and their lines are dashed. iCite is live: a line from the page to the allowlist carries its citation counts (section 5). Cards list the feature switches, the 10 graph steps, the pinned versions, the budgets, the tests and evals, and the agent hooks (SPEC-028). It's a standalone HTML page, so it opens in a browser, not in a Markdown preview.
- [Figure 4. The answer flow](figures/fig-4-answer-flow.html): the answer half of the graph, from choosing sentences to the panel. The model picks sentence IDs; code checks each pick, then reads the scores in the quotes and writes the summary after `output_guard` (SPEC-030), outside the graph. It shows the three endings without an answer and the one retry

## Pending Changes

One architecture change is in progress, M5's learned metric scorer (SPEC-033). Shipping MedCPT and turning the answer on are each a separate decision:

- **SPEC-033: a learned scorer picks the metrics from code's candidates (M5, in progress).** Accepted by the project owner on 2026-12-15 (ACCEPT-SPEC-033-20261215, `5299076`); built by [M5_BUILD_PLAN_12152026.md](../superpowers/plans/M5_BUILD_PLAN_12152026.md), 9 tasks. One L2-regularised logistic regression per kind over binary features of `listCandidates`' candidates, with weights trained deterministically on the 90 development abstracts and committed as a JSON file; no model runs for metrics (SPEC-033 D1 to D4). Plan Tasks 1 to 5 are committed: the candidate finder's two new number forms (`656ab8e`), 44 binary features per candidate (`6fed14e`), the trainer with out-of-fold thresholds (`c2cf8fa`), the picker with the shared checks and placeholder weights (`8e913bb`), and the training script that scores three held-out rotations (`7f7f68d`). The first scored held-out run is still pending. Task 6, `score:metrics` with the scorer, is next; the held-out development runs (Task 7), the page rewiring and the hook-leak fix (Task 8) and the gate run (Task 9) are still to come. The development bar is held out (precision ≥ 0.97 and recall ≥ 0.75 on each set, scored by a scorer trained on the other two, at most three changes); the gate is one `score:metrics` run on test set 4 at precision ≥ 0.95 and recall ≥ 0.70 (SPEC-033 D5 to D7). `SHOW_METRICS` stays `false` until the gate passes (D10).
- **SPEC-031: the model labels the numbers that code finds (stopped; superseded by SPEC-033).** Accepted by the project owner on 2026-12-14 (ACCEPT-SPEC-031-20261214, `e953205`). Candidates, the label request and parser, and the label checks are built (`6cade92`, `4c2e266`, `d83ba10`), and the fourth test set is frozen (`a6ae418`). Plan Task 5 wired labelling into the results screen with one shared model (`3280e10`). Task 6, the live metric run through an eval-only hook and `score:metrics --found`, is committed (`680ca42`); the hook loads only in the metrics eval build. Task 7W made the metric text follow each paper's state (`45c7106`, DECISION-METRICS-WAITING-TEXT-20261214). The first live development run stopped once while loading the model (ISSUE-030, now at `workaround`, `5b3ee84`). After prompt changes 1 and 2 (`f7ff0e7`; DECISION-METRICS-PROMPT-CHANGE-1/2-20261215), the best development set reached precision 0.352 and recall 0.543, against the bar of 0.97 and 0.75, and the project owner stopped it under SPEC-031 D5 (DEV-STOP-SPEC-031-20261215, `5299076`). Its gate was not run, Amendment A1 (the label timeout) won't be written, and `METRIC_LABEL_TIMEOUT_S` stays `null`. Its labelling code stays in the repository, unwired going forward (ACCEPT-SPEC-033-20261215, SPEC-033 D9); at `16a23bd` the results screen still calls `labelMetrics` behind the `null` timeout until plan Task 8 rewires it. Tracker tasks T-058 and T-060 were removed as superseded, and T-059 was recorded done (DECISION-SPEC-031-TRACKER-TASKS-20261215, `50bbe2e`).
- **SPEC-032: a prose summary written by the model (closed).** Accepted, then closed on 2026-12-14 (ACCEPT-SPEC-032-20261214, CLOSE-SPEC-032-20261214, `2b91d24`). The offline replay let 5 of 27 unsupported sentences pass, against a bar of 0, and the project owner chose Option D. The summary written by code stays, and the model still writes no text. `summary-check.ts` and `summary-replay.ts` stay in `web/lib/answer/` as the record and aren't wired into the site.
- **SPEC-027: MedCPT fp16 on WebGPU, plus a load budget.** It passed its gate on 2026-12-13 (nDCG@10 +0.090, median 10.7 s for 50 papers; RESULT-SPEC027-MEDCPT-20261213), and the MedCPT switch stays off until its own shipping decision. The load budget, `MEDCPT_LOAD_TIMEOUT_S`, is `300`, set from the measured cold load (`7e69288`, SPEC-027 D3, amendment A2).

Three feature switches are `false`, and each one turns on only by a decision row that names a passing result. The fourth, `SHOW_ANSWER_METRICS`, is `true` but only narrows the answer:

| Switch | Value | What turns it on |
| --- | --- | --- |
| `SHOW_ANSWER` | `false` | A decision row naming the passing M2 gate (signed off 2026-12-11) |
| `SHOW_METRICS` | `false` | A decision row naming a passing M1-metrics result; under SPEC-033 that is the gate on test set 4 (precision ≥ 0.95, recall ≥ 0.70; SPEC-033 D7, D10), which replaces SPEC-031's gate (DEV-STOP-SPEC-031-20261215). It covers only the reported numbers from abstracts; iCite citation counts are live either way (SPEC-011 D4) |
| `SHOW_MEDCPT` | `false` | A decision row naming a passing score-rank result |
| `SHOW_ANSWER_METRICS` | `true` | Shows the answer's scores and summary only where the answer itself is shown (`answerMetricsShown() = answerShown() && SHOW_ANSWER_METRICS`), so it changes nothing on the public site while `SHOW_ANSWER` is false (SPEC-030 D1, `c6ac5ba`) |

The M2 gate has passed, but `SHOW_ANSWER` stays `false` until that decision row is written.

## Change Control

The architecture changes only through decisions, in this order:

1. A change of model, data source, host or origin, guardrail, budget or deploy target needs a decision spec in `docs/specs/` before any code.
2. New outside origins go in `ALLOWED_ORIGINS` and the content security policy together, in the same change.
3. Update this document in the same change.

## References

Project specs and design documents:

- [SPEC-001: PaperGraph Lite](../specs/SPEC-001-project.md)
- [SPEC-002: A browser-only app on GitHub Pages](../specs/SPEC-002-browser-only-stack.md)
- [SPEC-014: Llama-3.2-3B as the answer model](../specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md)
- [SPEC-015: The content security policy allows WebAssembly](../specs/SPEC-015-allow-webassembly-for-the-answer-model.md)
- [SPEC-023: The answer quotes the sentences the model picks](../specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md)
- [SPEC-025: The MedCPT experiment and the OMOP file builder](../specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md)
- [SPEC-026: The MeSH-to-OMOP file stays local](../specs/SPEC-026-omop-file-stays-local.md)
- [SPEC-027: MedCPT on WebGPU in half precision, with a load limit](../specs/SPEC-027-medcpt-on-webgpu.md)
- [SPEC-029: The admin page from committed results](../specs/SPEC-029-admin-page-from-committed-results.md)
- [SPEC-031: The model labels the numbers that code finds (stopped, superseded by SPEC-033)](../specs/SPEC-031-the-model-labels-numbers-that-code-finds.md)
- [SPEC-032: A prose summary by the model (closed)](../specs/SPEC-032-a-prose-summary-by-the-model-only-after-a-stricter-check-passes.md)
- [SPEC-033: A learned scorer picks the metrics from the numbers code finds](../specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md)
- [M5_BUILD_PLAN_12152026.md: the M5 build plan for SPEC-033](../superpowers/plans/M5_BUILD_PLAN_12152026.md)
- [MULTI_AGENT_WORKFLOW.md: the browser graph](MULTI_AGENT_WORKFLOW.md)

Official documentation:

- [WebLLM documentation](https://webllm.mlc.ai/docs/)
- [NCBI E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)
- [LangGraph.js](https://langchain-ai.github.io/langgraphjs/)
- [MedCPT Cross-Encoder on Hugging Face](https://huggingface.co/ncbi/MedCPT-Cross-Encoder)
- [transformers.js](https://huggingface.co/docs/transformers.js)
- [WebGPU API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API)
