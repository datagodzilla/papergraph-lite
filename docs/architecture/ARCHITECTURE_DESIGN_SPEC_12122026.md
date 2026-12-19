# PaperGraph Lite Architecture Design Spec
*Created: 2026-12-12 16:46 EST*

This page records what the architecture is and where it stands:

| Field | Value |
| --- | --- |
| Status | Final at project closure (2026-12-19, DECISION-CLOSE-RELEASE-1-20261219). Records the architecture as built; decides nothing |
| Source of truth | [SPEC-001](../specs/SPEC-001-project.md) and its decision specs (SPEC-002 onward). A change to any element needs a decision spec first |
| Graph detail | [MULTI_AGENT_WORKFLOW.md](MULTI_AGENT_WORKFLOW.md) |
| As of | 2026-12-19 13:09 EST (synced to `3446abe` plus the closure decision). **Project concluded:** Max closed release 1 as final (DECISION-CLOSE-RELEASE-1-20261219), so the architecture below is the final one, `SHOW_METRICS` and `SHOW_MEDCPT` stay `false`, and any change needs a new decision first. `3446abe` changes records only. GitHub `main` is at `87c2ac0` (checked with the GitHub connector at about 13:09 EST). At 12:36 EST, GitHub `main` was at `87c2ac0` (checked at 12:27 EST). CI runs 50509366893 (`3e26b16`, which also built `d9656c2`), 50516033575 (`aaa13e8`) and 50516715532 (`87c2ac0`) passed and deployed, the last at 17:25:04 UTC, and a live check at 12:36 EST found no test hooks in the 13 chunks loaded by the home, `/admin/` and 404 pages. Since `3e26b16`: `aaa13e8` committed the 11:18 sync with the Site design phase (DECISION-POST-GATE-SITE-PHASE-20261219), and `87c2ac0` made the traceability matrix colour a phase with no gate from its own tasks; neither changes the site's code. Since `dfa2e12`, two commits: `d9656c2` (2026-12-19 11:10) added paper details, Cite, Copy PMID, MeSH terms, a year chart and narrow-down filters (SPEC-037, ACCEPT-SPEC-037-20261219), display only and with no new request (section 2), and `3e26b16` synced the records. The tracker change that moves site work into its own phase is committed in `aaa13e8` (DECISION-POST-GATE-SITE-PHASE-20261219). A check of the live site with `curl` at about 11:15 EST found last-modified 16:15:01 GMT, served JavaScript containing "Copy PMID", "AMA", "MeSH" and "Colour theme", and no `__loadSharedModel` or `createScriptedModel`. Before that, since `ce3505f`: `438c323` and `fe981aa` synced the records; `f8d88c3` restyled the site in light and dark (SPEC-036, ACCEPT-SPEC-036-20261218), presentation only (section 2); `a5f857c` parked SPEC-035, MedCPT ranking on the public site, as tracker task T-069 (Pending Changes); `2384e77` changed a skill file path, with no architecture effect; `dfa2e12` recorded SPEC-036 as tracker task T-070. The owner reported that CI passed on `2384e77`, with no run ID recorded. A browser check of the live site at about 09:05 EST on 2026-12-19 found the new header and links, the "Colour theme" switch, the "How it works" strip and Geist Sans loaded, with `connect-src` unchanged. Earlier runs, deploys and live checks, through CI run 50201745657 on `ce3505f`: see the [ETL log](../../00_ETL/ETL_INSTALLATION_LOG_12012026.md). iCite status and Figure 3 last updated on 2026-12-14 |
| Build state | Tracker 92.6% (88 of 95 points), 51 of 53 tasks, 5 of 6 gates passed (M0 to M4), RAG AMBER, 0 DRIFT, 0 READY (2026-12-19 12:29 EST, at `87c2ac0`). A new phase with no gate, "Site design (after the gates)", holds site work shipped after the M0 to M4 sign-offs: T-070 (SPEC-036, 3 points, evidence `f8d88c3` and ACCEPT-SPEC-036-20261218), moved there from M1, and T-071 (SPEC-037, 3 points, evidence `d9656c2` and ACCEPT-SPEC-037-20261219), both done (DECISION-POST-GATE-SITE-PHASE-20261219, `aaa13e8`). M1 goes back to the 22 points its 2026-12-04 gate covered. T-069 (SPEC-035, 5 points, phase "Later", not started, added in `a5f857c`) is parked and keeps counting, so it keeps the figure below 100%. M5 (metrics) changed approach on 2026-12-15: SPEC-031's development runs stopped short of their bar (DEV-STOP-SPEC-031-20261215), and SPEC-033, a learned scorer, replaced it (ACCEPT-SPEC-033-20261215, `5299076`). SPEC-033's first scored held-out run missed the D5 bar (DEV-STOP-SPEC-033-20261216, `fa3bae0`), and SPEC-034 then closed the metrics gate, T-019, as not passed (ACCEPT-SPEC-034-20261216, `fa0cbe5`). M5 stands at 78% (7 of 9 points: SPEC-031's T-055, T-056, T-057 and T-059, SPEC-033's T-061 and T-062, and T-068, the test-hook fix, `b43247c`, recorded in `880d7ee`). T-063 to T-067 were removed (SPEC-034 D2). The open tasks are T-019, closed as not passed and kept `blocked` by design (SPEC-034 D1; reaffirmed by the owner on 2026-12-19), and T-069, parked as `todo`; since `ae405aa` T-019 carries no evidence, so the tracker shows 0 READY. M5 stays closed in this release: the owner chose not to write a reopening spec, and D5 and D6 stay parked (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`). The public answer is on since `608526a` (DECISION-SHOW-ANSWER-ON-20261217). Turning it on wasn't a tracker task, so M2 stays at 100%. Checks on 2026-12-19, at `87c2ac0`: vitest 1,890 of 1,890 in 89 files, tsc and eslint clean, pytest 168 passed, 1 skipped, 1 deselected (at `3e26b16`: pytest 162; at `dfa2e12`: vitest 1,833 in 86 files; at `ce3505f`: 1,733 in 84); before `d01819f`, `web/tests/evals/metrics-live-set.test.ts`, which reads the labels file, passed 6 of 6. Dev3 labels for PMID 40924423 corrected (DECISION-DEV3-LABEL-FIX-20261216, `d01819f`), with no recorded result changes |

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
| **Static export** | Next.js `output: "export"` | Builds the whole site into plain HTML, JS and CSS files, with no server code. `npm run build` runs `next build`, then three post-build scripts on `out/`: `csp-first.mjs`, `check-medcpt-output.mjs` and, since `b43247c`, `check-no-test-hooks.mjs` (SPEC-034 D4, section 7) | Built |
| **GitHub Pages** | Static file host | Serves the files at datagodzilla.github.io/papergraph-lite/ | Live since 2026-12-07 |
| **GitHub Actions CI** | `ci.yml` | Python tests, lint, type check, unit tests, test builds, Tailwind check, browser tests, then deploy | Built; deploys on push to `main` when `PAGES_ENABLED` is on. The deploy job joins concurrency group `pages` with `cancel-in-progress: false`, so a later deploy waits for the one in progress and only the newest waiting run is kept (ISSUE-028, resolved in `061e0fb`) |
| **Next.js 16.4.6 + React 19.3.0** | Web framework and UI library | The page, results screen, answer panel and switches | Built |
| **Tailwind 4.3.3, shadcn, Base UI, lucide** | Styling and UI components | Look and layout. Since `f8d88c3`, the SPEC-036 palette for light and dark lives as Tailwind v4 theme variables and shadcn tokens in `web/app/globals.css` (SPEC-036 D1) | Built |
| **Geist Sans and Geist Mono** | `geist` 1.10.0 (exact pin in `web/package.json`, OFL-1.1) | The site's typeface, loaded through `next/font/local` and served from the site's own base path, so no font request leaves the site (SPEC-036 D2, `f8d88c3`) | Live (Geist Sans seen loaded in a browser check of the live site, 2026-12-19 about 09:05 EST) |

"Client-host" here means a *thick client and a dumb host*. The host never runs code for a visitor, so there is nothing to scale, secure or pay for on the server side ([SPEC-002](../specs/SPEC-002-browser-only-stack.md)).

## 2. In-Browser Application Logic

All application logic is code that runs in the browser, in these parts:

| Element | Package | Role | Status |
| --- | --- | --- | --- |
| **LangGraph.js graph** | `@langchain/langgraph` 1.7.5, `@langchain/core` 1.5.1 | One fixed graph in [web/lib/graph.ts](../../web/lib/graph.ts). Search half: `input_guard` → `build_query` → `search` → `fetch` → `rank` → `extract`. Answer half: `select_evidence` → `generate` → `verify` → `output_guard` | Built |
| **Query rules** | [web/lib/pubmed/](../../web/lib/pubmed/) | Turn the question into PubMed key terms, with fallbacks (code, not a model) | Built |
| **Evidence** | [web/lib/evidence/](../../web/lib/evidence/) | Sentence splitting, highlighting, study type, criteria, metrics | Built |
| **Metric labelling** | [candidates.ts](../../web/lib/evidence/candidates.ts), [label-prompt.ts](../../web/lib/evidence/label-prompt.ts), [label-metrics.ts](../../web/lib/evidence/label-metrics.ts) | Code lists every number in a paper's evidence sentences as a candidate (SPEC-031 D1, `6cade92`). The model labels candidate IDs with one of six kinds (D2, `4c2e266`); since prompt changes 1 and 2 the prompt shows short IDs (`c1`, `c2` …) and tells the model to leave most numbers out (`f7ff0e7`, DECISION-METRICS-PROMPT-CHANGE-1/2-20261215). `labelMetrics` checks every label and takes the value, interval and raw text from the candidate, never from the model, and lists each drop with its reason (D3, D9, `d83ba10`) | **Superseded by SPEC-033** (DEV-STOP-SPEC-031-20261215, ACCEPT-SPEC-033-20261215). The best development set reached precision 0.352 and recall 0.543, against the bar of 0.97 and 0.75. `candidates.ts` carries over to SPEC-033; `label-prompt.ts` and `label-metrics.ts` stay in the repository with their tests, unwired going forward (SPEC-033 D9); **off** (`METRIC_LABEL_TIMEOUT_S = null`, `SHOW_METRICS = false`, which stays `false` this release: SPEC-034 D1) |
| **Learned metric scorer** | [candidates.ts](../../web/lib/evidence/candidates.ts), [metric-features.ts](../../web/lib/evidence/metric-features.ts), [train-metric-scorer.ts](../../web/lib/evidence/train-metric-scorer.ts), [metric-scorer.ts](../../web/lib/evidence/metric-scorer.ts), [metric-checks.ts](../../web/lib/evidence/metric-checks.ts) | `listCandidates` also reads space-grouped numbers and `million`/`billion` (SPEC-033 D1, `656ab8e`). Each candidate gets 44 binary features: measure words by distance, the word after the number, the number's shape, and whether the rule `extractMetrics` read it (D2, `6fed14e`). A deterministic trainer fits one L2-regularised logistic regression per kind and sets each kind's threshold from out-of-fold scores (D3, D4, `c2cf8fa`). `pickMetrics` applies the committed weights at run time, with no model: among the kinds that clear their threshold it takes the one furthest above it, then runs that kind's check, with no fallback to another kind (D4, `8e913bb`). It lives in the browser-safe `metric-scorer.ts`, with `KindModel`, `ScorerWeights` and `scoreOf` moved there from the trainer, and a test pins that it imports nothing from `node:`, `@/lib/scoring` or the trainer. The Node-only `weightsSha256` is in `metric-scorer-hash.ts`, which the page never imports | Built through plan Task 5. Trained once on real labels (`npm run train:metric-scorer`, 2026-12-16): held out, precision 1.000 / 1.000 / 0.933 and recall 0.345 / 0.500 / 0.483 for dev1 / dev2 / dev3, below the D5 bar (0.97, 0.75), so M5 stopped (DEV-STOP-SPEC-033-20261216). The trained weights (sha256 `33612f71…`) are kept as a record in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (`6eb9c8a`); the committed `metric-scorer-weights.json` stays the placeholder, every threshold `null`, so no kind fires (a test pins this). **Not wired** to the page or to `score:metrics`. SPEC-034 closed the metrics gate as not passed and removed plan Tasks 6 to 9 (T-063 to T-067, D1, D2); the scorer code stays in the repository with its tests, unwired, as the starting point for any reopening spec (D3, D7) |
| **Labelling on the results screen** | [use-page-metrics.ts](../../web/components/results/use-page-metrics.ts), [shared-model.ts](../../web/lib/answer/shared-model.ts) | The cards and the comparison table take metrics only from `labelMetrics`, for the papers on the visible page. `usePageMetrics` labels one paper at a time in page order, keyed by the page's PMIDs; a page change aborts the old run, and none of its results show. It runs only when metrics are shown, the visitor has loaded the model (`useModelReady()`), and a label timeout exists (SPEC-031 D4, D10, `3280e10`). It returns each paper's state beside its metrics (waiting, labelled or failed), and the card and table text follows it: "Metrics need a browser with WebGPU", "Load the model to see metrics", "Reading the numbers…", "Couldn't read the numbers", and the metrics or "Not stated in the abstract" only once the paper is labelled (`45c7106`) | Wired (`3280e10`) and still in the code at `880d7ee`; **off on the live site**, because the public build has no label timeout. **Superseded by SPEC-033:** plan Task 8 was to rewire the page to take metrics from the scorer for every paper, with no model and no wait, and remove the model-dependent states (SPEC-033 D8). SPEC-034 removed that task (T-065, D2), so the page shows no scorer metrics and this path stays as it is, off |
| **Guards** | [web/lib/guards/](../../web/lib/guards/) | Input (PHI, empty), scope, output (advice wording, identifiers) | Built |
| **Answer checks** | [web/lib/answer/checks.ts](../../web/lib/answer/checks.ts) | Citation and relevance per picked sentence (SPEC-023) | Built |
| **Answer findings and summary** | [web/lib/answer/findings.ts](../../web/lib/answer/findings.ts), [summary.ts](../../web/lib/answer/summary.ts) | `answerFindings(claims)` reads the values in each verified quote on its own; `answerSummary()` writes the summary from fixed templates, so the model still writes no text (SPEC-030 D2, D3) | Built (`c6ac5ba`); shown only where the answer is shown, which since `608526a` includes the public site (`SHOW_ANSWER_METRICS` follows `answerShown()`, SPEC-030 D1) |
| **Results paging** | [web/lib/config.ts](../../web/lib/config.ts) `PAGE_SIZE = 10`, `EXAMPLE_QUESTIONS` | Pages of 10 with a pager top and bottom, floating scroll buttons, three example questions (SPEC-030 D5 to D7) | Live (`c6ac5ba`) |
| **Reranking** | [web/lib/rank/](../../web/lib/rank/) | `rerankTop`, the MedCPT worker and its fetch guard, nDCG scoring | Built behind a flag |
| **Page layout and theme** | [site-header.tsx](../../web/components/site-header.tsx), [theme-switch.tsx](../../web/components/theme-switch.tsx), [run-strip.tsx](../../web/components/run-strip.tsx), [why-trust.tsx](../../web/components/answer/why-trust.tsx), [web/lib/theme.ts](../../web/lib/theme.ts); `next-themes` (`^0.4.6`, 0.4.6 in the lock file) | A site header with the name, three links and a labelled "Colour theme" switch (Light, Dark) that follows the system setting until the visitor picks one, and remembers the pick in this browser; it replaces the unused icon toggle `theme-toggle.tsx`, now deleted. A "How it works" strip whose steps follow only the page's own search state. A "Why trust it" card under the answer. Study-type badges get quiet tints. From the `xl` breakpoint, filters, results and the answer sit in three columns, with the answer column sticky and scrolling on its own; narrower screens get one column with the answer first. The answer panel is dark in both themes (SPEC-036 D1 to D11) | Live (`f8d88c3`; ACCEPT-SPEC-036-20261218) |
| **Paper details, Cite and narrow-down filters** | [parse.ts](../../web/lib/pubmed/parse.ts), [types.ts](../../web/lib/types.ts), [web/lib/cite.ts](../../web/lib/cite.ts), [article-card.tsx](../../web/components/results/article-card.tsx), [paper-actions.tsx](../../web/components/results/paper-actions.tsx), [paper-links.ts](../../web/components/results/paper-links.ts), [year-chart.tsx](../../web/components/results/year-chart.tsx), [filters.tsx](../../web/components/results/filters.tsx) | The parser reads more of the same efetch XML: each record gains `bib` (type `Bibliographic`: authors, volume, issue, pages, DOI and journal abbreviation), and each MeSH term a `major` flag when the descriptor or a qualifier is a major topic; a field PubMed doesn't give stays empty (SPEC-037 D1). The card shows an author line, `year;volume(issue):pages`, the PMID, the DOI as a plain link to `https://doi.org/<doi>` that the visitor follows, "· iCite" after the citation count, and a MeSH terms row with major topics starred (D3 to D5). `cite.ts` builds AMA, APA and NLM citations in code from the parsed fields, leaving out what PubMed doesn't give (D6). Cite and Copy PMID sit in `paper-actions.tsx` (D6, D7). The sidebar gets a chart of the loaded papers by year ("Of the N papers loaded", D8), study-type checkboxes with counts (D9) and "Hide retracted papers", off by default (D10); Clear filters still clears all of them (D11) | Live (`d9656c2`; ACCEPT-SPEC-037-20261219; served JavaScript checked with `curl` about 11:15 EST on 2026-12-19) |

SPEC-036 changed only this presentation layer: the graph, the checks, the models, the outside APIs and hosts, the budgets, the guards and the thresholds are unchanged (ACCEPT-SPEC-036-20261218).

SPEC-037 reads more of the efetch response the site already gets and adds no network path: no new request, address, `ALLOWED_ORIGINS` entry, content security policy change or privacy notice change (ACCEPT-SPEC-037-20261219). Its fields are display only and never reach the model, the answer checks or the ranking (SPEC-037 D2). The `bib` field travels with each record in the search results, and a test in `web/tests/graph.test.ts` (AC2) pins that none of its values appear in any message sent to the model. The board's features that need new data or new behaviour still wait for their own decisions (SPEC-037, Out of scope; Pending Changes).

The graph has 10 steps in two halves, and only the answer half touches a model. The answer findings and summary run after `output_guard` as plain code, not as graph nodes. Metric labelling isn't a graph node either, and neither is SPEC-033's scorer.

Since `3280e10` the results screen calls labelling, and `extract` no longer calls the rule `extractMetrics`, which stays for the rule baseline score and the answer panel's chips. Nothing on the live site labels today: the public build has no label timeout (`METRIC_LABEL_TIMEOUT_S = null`) and `SHOW_METRICS` is `false`. This labelling path is superseded by SPEC-033 (ACCEPT-SPEC-033-20261215): M5 plan Task 8 was to replace it on the results screen with the learned scorer, with `extractMetrics` as one of the scorer's input features, never shown on its own (SPEC-033 D2, D8). SPEC-034 closed the metrics gate as not passed and removed that task (D1, D2), so neither path shows numbers in this release.

The labelling checks are these (SPEC-031 D3, D9). SPEC-033 keeps them unchanged as the floor after its scorer picks a kind (SPEC-033 D4). Since `8e913bb` both paths call one shared `kindCheck` in [metric-checks.ts](../../web/lib/evidence/metric-checks.ts), and `label-metrics.ts` no longer keeps its own copy:

| Kind | Kept only if |
| --- | --- |
| `auc` | The value is in [0, 1] |
| `or`, `hr`, `rr` | The value is above 0 and inside any interval |
| `n` | The value is a whole number of at least 1 |
| `follow_up` | The candidate has a duration word |

The labelling call is aborted at `METRIC_LABEL_TIMEOUT_S`, counted from the moment the call leaves the shared model's queue (`onStart`), so time spent queued doesn't count against it (ruling T5-R8, `3280e10`). That budget is `null`, which keeps labelling off. It stays `null`: the development runs stopped before setting it, and SPEC-031's Amendment A1 (the label timeout) won't be written (DEV-STOP-SPEC-031-20261215; SPEC-033 D9). The full node-by-node detail is in [MULTI_AGENT_WORKFLOW.md](MULTI_AGENT_WORKFLOW.md).

A known limit of the labelling path, that an answer can wait behind at most one label call per attempt, is moot going forward (resolved by ACCEPT-SPEC-033-20261215). It was recorded for SPEC-031's timeout amendment, which won't be written, and SPEC-033 makes no model call for metrics. Task 8 won't rewire the page (SPEC-034 D2), but no label call can queue ahead of an answer while the label timeout stays `null`.

## 3. Models

These are the models in the code, with where their weights come from:

| Model | Runs with | Job | Weights from | Status |
| --- | --- | --- | --- | --- |
| **Llama 3.2 3B Instruct** (`Llama-3.2-3B-Instruct-q4f16_1-MLC`) | WebLLM `@mlc-ai/web-llm` 0.2.89, on WebGPU | Picks the evidence sentence IDs that answer the question (SPEC-014, SPEC-023). Second closed-choice use: labels code-found number candidates with one of six kinds, one request per paper on the visible page (SPEC-031 D2, D4) | Hugging Face `mlc-ai/…`, about 1.8 GB | Built; M2 signed off; **on for the public site, opt-in**, since `608526a` (`SHOW_ANSWER = true`, DECISION-SHOW-ANSWER-ON-20261217): the weights download only after the visitor clicks for an answer. Labelling: wired into the results screen (`3280e10`), **off** (`METRIC_LABEL_TIMEOUT_S = null`); **superseded by SPEC-033** (DEV-STOP-SPEC-031-20261215). Plan Task 8, which would have removed this second job from the page, was dropped by SPEC-034 D2, so the job stays in the code, off |
| **MedCPT Cross-Encoder** (NCBI) | transformers.js `@huggingface/transformers` 4.3.2 + ONNX Runtime Web, in a Web Worker | Scores (question, paper) pairs to reorder the top 50 (SPEC-025) | The developer's ONNX copy `datagodzilla/MedCPT-Cross-Encoder-ONNX`, pinned commit; 8-bit, about 110 MB | Built, CPU; **failed on speed** (119 s vs 15 s); switch off |
| MedCPT fp16 on WebGPU | same, `device: "webgpu"` | Same job, faster | New fp16 file in the same repository, about 220 MB | **Gate passed, not shipped** (SPEC-027 accepted 2026-12-12; passed 2026-12-13, RESULT-SPEC027-MEDCPT-20261213) |
| Scripted fake model | [web/components/answer/test-model.ts](../../web/components/answer/test-model.ts) | Stands in for Llama in tests and the fake-model build | none | Built (tests only). Since `b43247c`, [shared-model.ts](../../web/lib/answer/shared-model.ts) loads it only through a dynamic import inside the literal `NEXT_PUBLIC_TEST_FAKE_MODEL === "1"` check, so a public build drops it (SPEC-034 D4, T-068) |
| Trial candidates: Qwen2.5-1.5B, Phi-3.5-mini, Qwen2.5-3B | WebLLM | Compared in the four-model trial, then not chosen | Hugging Face | Trial only |

Only one model answers questions on the site. Since `608526a` it is switched on for the public site, and it runs only when the visitor asks for an answer (DECISION-SHOW-ANSWER-ON-20261217). SPEC-031 gives the same pinned model a second job, and it is just as closed: the model returns only `{id, kind}` pairs, `parseLabels` drops anything else, and code takes every value from the candidate (`4c2e266`, `d83ba10`). In both jobs the model writes no text.

The second job didn't meet its development bar: after two prompt changes the best set reached precision 0.352 and recall 0.543, against 0.97 and 0.75 (DEV-STOP-SPEC-031-20261215, `5299076`). SPEC-033 replaces it with a learned scorer: one L2-regularised logistic regression per kind over binary features of the candidates, with weights trained deterministically by `npm run train:metric-scorer` in the owner's terminal on the 90 development abstracts and committed as `web/lib/evidence/metric-scorer-weights.json`, with no abstract text saved (SPEC-033 D3, AC5). It is plain code in the site bundle, so **no model runs for metrics** at run time, and it isn't listed in the table above.

The training script ran on 2026-12-16 and the scorer missed its development bar (held-out recall 0.345 to 0.500 against 0.75), so M5 stopped for the owner's decision (DEV-STOP-SPEC-033-20261216, `fa3bae0`). The owner then closed the metrics gate as not passed (SPEC-034 D1). The trained weights are kept in `eval/results/` as a record, and the committed weights file is still the placeholder that fires no kind (SPEC-034 D3).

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
| **PubMed E-utilities** (NCBI) | `eutils.ncbi.nlm.nih.gov/entrez/eutils`: `esearch` (find PMIDs, JSON, sorted by relevance, up to 100) and `efetch` (titles and abstracts, XML; since `d9656c2` the parser also reads authors, volume, issue, pages, DOI and MeSH major-topic flags from the same response, for display only: SPEC-037 D1, D2) | Search and fetch steps | `tool=papergraph-lite`, never `email` or `api_key`; 3 requests a second; 15 s timeout; one retry after a 429 | Live |
| **iCite** (NIH) | `icite.od.nih.gov/api/pubs` | Citation counts per paper, shown on each card and in the comparison table | Called by the results screen after the graph returns papers, not by a graph node; same timeout; a missing count shows as "Not available" | Live (SPEC-011 D4 keeps citations with metrics off) |

These are the only 2 data APIs on the allowlist. E-utilities requests carry `tool=papergraph-lite` and never an email address or API key.

`SHOW_METRICS = false` doesn't turn iCite off. It hides only the reported numbers from abstracts (sample size and the metrics column). They stay off in this release: M5's metrics gate is closed as not passed, and reopening it needs a new decision spec (SPEC-034 D1, D7).

Since `3280e10` those numbers come only from the model's checked labels of code-found candidates, never from the rule `extractMetrics`. SPEC-031 adds model labelling to those numbers, and calls no new service: the model runs in the browser, and labelling adds no host, origin or content security policy entry (ACCEPT-SPEC-031-20261214).

That path is superseded by SPEC-033 (ACCEPT-SPEC-033-20261215): under its plan Task 8 the numbers would come only from the learned scorer, which is plain code with a committed weight file, so metrics would need no model download and add no host or origin either (SPEC-033 D8). SPEC-034 removed Task 8 (D2), so the scorer isn't wired to the page. Only the training run (`npm run train:metric-scorer`, `7f7f68d`) fetches PubMed, from the owner's terminal, never the site.

## 6. Model and File Hosts

These hosts serve files to the browser and run nothing:

| Host | Serves | Status |
| --- | --- | --- |
| **huggingface.co** | Model weights: Llama (`mlc-ai`) and MedCPT (the developer's ONNX copy, pinned by commit) | On the allowlist |
| **us.aws.cdn.hf.co** | Hugging Face's download CDN, where weight requests are redirected | On the allowlist |
| **raw.githubusercontent.com** | WebLLM's compiled WebGPU model library (`.wasm`) | On the allowlist |

Hugging Face only **stores** files. Nothing runs there.

The answer is opt-in, and that is also a privacy control: the browser contacts the model hosts only after the visitor clicks for an answer, and the privacy notice names those hosts (SPEC-002 D4). Since `608526a` the browser test `privacy-requests.spec.ts` checks that no model host is contacted before the click (DECISION-SHOW-ANSWER-ON-20261217).

## 7. Security Boundary

Five controls keep the browser inside the allowlist and keep unfinished features and test code off:

| Element | Where | Role |
| --- | --- | --- |
| **`ALLOWED_ORIGINS`** | [web/lib/config.ts](../../web/lib/config.ts) | The only 5 outside addresses the site may contact: NCBI, iCite, Hugging Face, its CDN, GitHub raw |
| **Content security policy** | `<meta>` tag from `cspContent()` in [web/lib/net.ts](../../web/lib/net.ts) | The browser enforces the same list (`connect-src`); `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`; `font-src 'self'`. The Geist fonts added by SPEC-036 ship with the site, so `f8d88c3` left the policy and `ALLOWED_ORIGINS` unchanged; a unit test fails if any app file loads a font from Google Fonts (`web/tests/theme.test.ts`, SPEC-036 AC3). `d9656c2` (SPEC-037) left them unchanged too: the DOI on each card is a link the visitor follows, not a request by the page (SPEC-037 D4) |
| **Worker fetch guard** | [web/lib/rank/worker-fetch.ts](../../web/lib/rank/worker-fetch.ts) | Repeats the allowlist inside the MedCPT worker, which the page's `<meta>` policy doesn't reach |
| **Feature switches** | `SHOW_ANSWER` (`true` since `608526a`, DECISION-SHOW-ANSWER-ON-20261217), `SHOW_METRICS` and `SHOW_MEDCPT` (both `false`), and `SHOW_ANSWER_METRICS` (`true`, which follows the answer: SPEC-030 D1). The labelling budget `METRIC_LABEL_TIMEOUT_S` is `null`, which keeps metric labelling off (SPEC-031 D9); it stays `null` under SPEC-033, which needs no labelling budget (SPEC-033 D9) | Each changes only by a decision row from the project owner. `SHOW_ANSWER` turned on by DECISION-SHOW-ANSWER-ON-20261217; setting it back to `false`, with its own decision row, is the rollback. `SHOW_METRICS` stays `false` this release: SPEC-033's gate was closed as not passed, and it turns on only after the gate of a new reopening spec passes (SPEC-034 D1, D7). Test-only build flags never reach a deployed build, and since `b43247c` the build enforces it (next row). `metricLabelTimeoutS()` reads one, `NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S`, which only the metrics-on browser build sets; that build loads the scripted model (`3280e10`) |
| **Test-flag defaults and post-build check** | [web/next.config.ts](../../web/next.config.ts), [web/scripts/check-no-test-hooks.mjs](../../web/scripts/check-no-test-hooks.mjs) | Next inlines a `NEXT_PUBLIC_` variable only when it is set, so `next.config.ts` always defines `NEXT_PUBLIC_TEST_FAKE_MODEL`, `NEXT_PUBLIC_TEST_SHOW_ANSWER`, `NEXT_PUBLIC_TEST_SHOW_METRICS`, `NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S` and `NEXT_PUBLIC_ANSWER_EVAL_HOOK` as `""` unless a test build sets them. That is the same rule SPEC-027 D4 and SPEC-031 D7 apply to `NEXT_PUBLIC_TEST_MEDCPT` and `NEXT_PUBLIC_TEST_METRICS_EVAL`, and every guard on these flags now folds away in a public build. `npm run build` then runs `check-no-test-hooks.mjs out` after `check-medcpt-output.mjs`. It fails any build whose JavaScript names one of the five flags, and fails on the `__loadSharedModel` window hook or the scripted model's labels unless `NEXT_PUBLIC_TEST_FAKE_MODEL=1` (SPEC-034 D4, T-068, `b43247c`; tested by `shared-model-hooks.test.ts`) |

The allowlist is written twice on purpose: once in code, and once in the policy the browser itself enforces.

> **Note**
> Resolved in `b43247c` (T-068, recorded done in `880d7ee`). The open item was recorded in DECISION-SPEC-031-TRACKER-TASKS-20261215 (`50bbe2e`): the test hooks `__loadSharedModel` and `createScriptedModel` shipped in the public bundle. They were inert, because both were guarded by `fakeModelEnabled()`, which read `process.env.NEXT_PUBLIC_TEST_FAKE_MODEL` at run time, but [shared-model.ts](../../web/lib/answer/shared-model.ts) imported `createScriptedModel` unconditionally. The planned fix (M5 plan Task 8 Step 6) was split out as T-068 by SPEC-034 D4 and built test-first: the literal-guarded dynamic import and the post-build check in the row above. The owner's `npm run build:e2e` passed with the new check. CI run 49811466495 deployed `b43247c` at 13:50:18 UTC, so the live site no longer ships the hooks' code path. The live bundle was checked later and has no test hooks: at 09:07 EST on 2026-12-16, in its 13 JavaScript chunks (`c891c87`), and again after run 49817953423 deployed `ae405aa`.

## 8. Testing, Evals and Observability

These parts measure whether each feature is good enough to switch on:

| Element | Package / command | Role | Where it runs |
| --- | --- | --- | --- |
| **Vitest + jsdom** | `vitest` 5.1.2 | Unit tests on synthetic fixtures, no network, each under vitest's default 5,000 ms per-test limit. The trainer's out-of-fold test passed locally but timed out in CI run 49728997556 on `4a9f17b`, so that deploy was skipped; it now trains once per fold instead of once per paper, with its assertions unchanged (ISSUE-031, `5b06c3d`). CI run 49731534477 on `6f0f127` passed and deployed. T-068 added `web/tests/answer/shared-model-hooks.test.ts` (17 tests) for the test-hook fix (`b43247c`). SPEC-036 added `web/tests/theme.test.ts` (palette values, WCAG text contrast of at least 4.5:1 for the listed pairs in both themes, the Light/Dark switch, and Geist bundled with no Google Fonts) and `web/tests/run-strip.test.ts`, plus SPEC-036 blocks in `results-components.test.ts` and `answer-panel.test.ts` (`f8d88c3`). SPEC-037 added `web/tests/cite.test.ts`, `paper-actions.test.ts` and `year-chart.test.ts`, a synthetic fixture `web/tests/fixtures/pubmed_bib.xml`, a D2 block in `graph.test.ts`, and extended `pubmed/parse.test.ts`, `results-components.test.ts` and `results-pages.test.ts`, and updated `rank/results-order.test.ts` (`d9656c2`). At `3e26b16` the suite is 1,890 of 1,890 in 89 files (at `2384e77`: 1,833 in 86) | The developer's Mac and CI |
| **Playwright** | `@playwright/test` | Browser tests (CI), and live evals: answers, model trial, MedCPT run. CI run 50199496781 on `608526a` failed at the browser tests: `e2e/admin.spec.ts` still expected the answer section of `/admin` to carry the "Off on the site" tag (2 failed, 85 passed), so that deploy was skipped and the live site kept the answer off. `b1e59b8` updated the test, and CI run 50200844917 passed and made the first deploy with the answer on (ISSUE-033, resolved). SPEC-036 added a header and theme-switch test to `web/e2e/static.spec.ts` (AC4, `f8d88c3`). SPEC-037 extended `web/e2e/results.spec.ts` (AC9) and updated `web/e2e/metrics-off.spec.ts` (`d9656c2`); no CI run on `d9656c2` or `3e26b16` was read in this sync | CI; live evals on the developer's Mac |
| **Scoring scripts** | `score:search`, `score:metrics`, `eval:answers`, `rank:sheet`, `score:rank`, `pick:test-pmids`, and `eval:search:weekly` and `eval:search:upload` (M4, `5d4fbfb`) | Turn live runs into the committed summaries in `eval/results/` | The developer's Mac (Node, `tsx` 4.23.15) |
| **LangSmith** | `langsmith` 0.14.1, [web/scripts/eval-upload.ts](../../web/scripts/eval-upload.ts) | Uploads answer-eval results (questions, PMIDs, sentence IDs, scores, no abstract text) to the dataset `papergraph-lite-questions`. A second dataset, `papergraph-lite-search`, takes the weekly search score ([web/scripts/search-upload.ts](../../web/scripts/search-upload.ts), SPEC-029). Does nothing without `LANGSMITH_API_KEY` | Node only, never the browser; **no tracing in the site** |
| **Eval data** | `eval/questions.json`, `relevance.json`, `rank_relevance.json`, `answer_review*.json`, `medcpt_pairs.json` | Golden questions, the developer's blind ratings, and the reviews that decided M1 to M3 | Repository |
| **Metric test set 4** | `eval/metric_test4_pmids.json` | The SPEC-031 gate set, now the SPEC-033 gate set too: 30 PMIDs, frozen with a sha256 before any run (FREEZE-METRIC-PMIDS-TEST4-20261214, `a6ae418`; SPEC-033 D6). SPEC-031's gate was never run on it (DEV-STOP-SPEC-031-20261215), so no extractor has seen it. The owner labels it blind, and the labels' sha256 gets its own row before the gate. The gate is one `score:metrics` run with the scorer as its extractor (SPEC-033 D7). The thresholds are unchanged: precision ≥ 0.95, recall ≥ 0.70 | Repository. Not labelled and not run: SPEC-034 closed the gate (T-019) as not passed and removed the blind labelling (T-066) and the gate run (T-067) (D1, D2). The PMID list stays frozen (sha256 `cab64f47…`) and unseen by any extractor, so a later gate can still use it (D1) |
| **Metric scorer training** | `npm run train:metric-scorer` ([web/scripts/train-metric-scorer.ts](../../web/scripts/train-metric-scorer.ts), [web/lib/train-run.ts](../../web/lib/train-run.ts); built in M5 plan Task 5, `7f7f68d`) | Fetches the 90 development abstracts once, trains the scorer, scores three held-out rotations (each development set scored by a scorer trained on the other two) against the bar of precision ≥ 0.97 and recall ≥ 0.75, with at most three changes, and writes `metric-scorer-weights.json`; no abstract text is saved (SPEC-033 D3, D5). Each rotation goes to `train-metrics-heldout-<dev1\|dev2\|dev3>-<stamp>.json` in `eval/results/`, renamed from the plan's `score-metrics-heldout-` so the `/admin` results loader ([web/lib/admin/results.ts](../../web/lib/admin/results.ts)), which reads every `score-metrics-*` file, ignores them; a test pins it. Test set 4's PMID list is read only to refuse overlap, never fetched | The owner's terminal, because it fetches PubMed. Run twice on 2026-12-16 (12:58 and 13:02 UTC, exit 1), with identical results apart from the date: training is deterministic. The six held-out files are committed (`fa3bae0`); the bar was missed in every rotation. The script stays in the repository with its tests, unwired (SPEC-034 D3); ISSUE-032 records why the bar can't be reached with today's labels |
| **Weekly search eval** | [`.github/workflows/search-eval.yml`](../../.github/workflows/search-eval.yml) | Weekly and manual only; the only workflow that reads a secret, `LANGSMITH_API_KEY`, in its upload step; added in `d3f1336`; in `c357e21` a failed run keeps its file and the guards were widened | GitHub Actions; first run 49144866757, started by hand on 2026-12-13, passed 10 of 10 after a re-score (`58e633f`); its upload skipped because the secret wasn't set. The key was first saved as a repository variable, not a secret, so run 49176218032 and the runs after it skipped the upload (ISSUE-027, reopened in `a665440`). With the key saved as a secret, run 49443660058 uploaded 10 examples (ISSUE-027 resolved, `63c855e`). The job has a 15-minute timeout (`73d2f07`). Without the key, the upload still skips with exit 0, and it now prints a `::warning` annotation and a job-summary line instead of skipping silently (SPEC-029 A1, AMEND-SPEC-029-A1-20261213, `57bba6d`) |
| **Privacy host test** | `web/e2e/privacy-requests.spec.ts` | Checks the privacy notice names every host the page contacts (SPEC-029 D17, `c71b60e`). Since `608526a` it also checks that no model host is contacted before the visitor clicks for an answer | CI |
| **`/admin` page** | `web/app/admin/page.tsx`, `web/lib/admin/` | A static page built from committed files in `eval/results/` and `eval/deploys.json`, public fields only (SPEC-029, `322dc14`). "Off on the site" tags mark MedCPT ranking and metrics; since `608526a` the answer section carries none (ISSUE-033, `b1e59b8`) | GitHub Pages, built at deploy |

LangSmith never runs in the visitor's browser, so the public site sends no traces anywhere.

The sandbox can't run the default build, because Turbopack's CSS step binds a local port (ISSUE-001), so sandbox builds use `next build --webpack`; CI runs the normal `npm run build` and the browser tests on each pushed commit (ACCEPT-SPEC-036-20261218).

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

1. Dana's browser loads the static files from **GitHub Pages**, the Geist font files included (SPEC-036 D2).
2. Her question runs through the **LangGraph.js** graph in her browser, starting with the input guard and the query rules.
3. The graph calls **PubMed E-utilities** through the **allowlist** to search and fetch papers.
4. Code ranks the papers and extracts the evidence sentences. Once the results show, the page asks **iCite** for each paper's citation count, also through the allowlist. Each card also shows the authors, journal issue, DOI and MeSH terms that the parser read from the same efetch response, and the sidebar's year chart and filters work on the loaded papers only (SPEC-037).
5. If she clicks for an answer, **WebLLM** downloads **Llama 3.2 3B** from **Hugging Face** and runs it on **WebGPU**. This step is on for the public site since `608526a` (`SHOW_ANSWER = true`, DECISION-SHOW-ANSWER-ON-20261217), and it stays opt-in: nothing downloads until she clicks.
6. Code checks every sentence the model picks before the page shows it, then reads the values in the quotes and writes the summary from fixed templates (SPEC-030).
7. If the MedCPT switch ships, **transformers.js** runs **MedCPT** in a **Web Worker** to reorder the top papers.
8. Behind all this, **Playwright**, the scoring scripts and **LangSmith** on the developer's machine measure whether each part is good enough to switch on.

At no step does a server run code for Dana. Every outside call in steps 3, 4, 5 and 7 goes to an origin on the allowlist.

The figure shows the same visit across the five places it touches:

![PaperGraph Lite request flow across five places: the developer pushes and CI deploys the static site to GitHub Pages; the visitor's browser loads it and runs the LangGraph.js graph, which searches PubMed E-utilities through the allowlist, ranks and extracts evidence, and, when answers are on, downloads Llama 3.2 3B from Hugging Face and runs it with WebLLM on WebGPU to pick sentences that code checks before showing them; the developer's machine runs the evals](figures/fig-2-architecture-request-flow.png)

*Figure 2. Every arrow into the visitor's browser carries files or data, never a request to run code: GitHub serves the site, PubMed returns papers, and Hugging Face serves model weights. The answer step, opt-in, is on for the public site since `608526a`; the figure predates that and still labels it "off today". MedCPT, also off, is left out, and so is iCite, which is live and adds citation counts after the results show.*

For every element at once, including the parts Figure 2 leaves out, open the interactive map:

- [Figure 3. Every architecture element](figures/fig-3-architecture-all-elements.html): all 20 components from sections 1 to 9, grouped by the developer machine, GitHub, the visitor's browser and the allowlisted origins. WebLLM and MedCPT carry an "off" tag, and their lines are dashed. The figure predates `608526a`, so its WebLLM tag and its feature-switch card ("all off today", `SHOW_ANSWER = false`) are out of date: the answer is now on. iCite is live: a line from the page to the allowlist carries its citation counts (section 5). Cards list the feature switches, the 10 graph steps, the pinned versions, the budgets, the tests and evals, and the agent hooks (SPEC-028). Its pinned-stack card also predates `f8d88c3` and doesn't list `geist` 1.10.0 (section 1), and the figure predates `d9656c2`, so it doesn't show SPEC-037's citation formatter `cite.ts` or the new card and sidebar components (section 2); it may need a re-draw (SPEC-037, Consequences). It's a standalone HTML page, so it opens in a browser, not in a Markdown preview.
- [Figure 4. The answer flow](figures/fig-4-answer-flow.html): the answer half of the graph, from choosing sentences to the panel. The model picks sentence IDs; code checks each pick, then reads the scores in the quotes and writes the summary after `output_guard` (SPEC-030), outside the graph. It shows the three endings without an answer and the one retry

## Pending Changes

No architecture change is in progress. M5's learned metric scorer (SPEC-033) stopped, and SPEC-034 closed the metrics gate as not passed, with two ways to reopen it parked; on 2026-12-17 the owner chose not to reopen it in this release.

SPEC-036's restyle is done, in `f8d88c3` (section 2), and changed no architecture element. SPEC-037's paper details, Cite, Copy PMID, MeSH row, year chart and narrow-down filters are done too, in `d9656c2` (section 2), with no new request or origin. The board extras still waiting, each for its own decision, are those in SPEC-037's Out of scope: the sample size ("[N] studies", part of the key study numbers that stay off this release), a free full text badge and filter (not confirmed from the efetch response), the "Best match", "Most recent" and "Most cited" sorts and a Cards/Table toggle, a show/hide toggle for the sentences and MeSH row, clicking a year bar to filter, and hover-linking quote chips to cards.

Shipping MedCPT is a separate decision, now drafted as SPEC-035 (proposed, not accepted) and parked as tracker task T-069 in the "Later" phase, not started (`a5f857c`; SPEC-027 bullet). Turning the answer on was the other one, and it is resolved in `608526a` (first bullet):

- **DECISION-SHOW-ANSWER-ON-20261217: the cited answer is on for the public site (resolved in `608526a`).** Accepted by the project owner on 2026-12-17 at about 20:10 EST. The row names both M2 gate runs (`answers-2026-12-12T01-18-17Z`, 10 of 10, and `answers-2026-12-12T01-26-00Z`, 9 of 10) and the owner's review, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211), as SPEC-019 D1 requires. `SHOW_ANSWER` is `true`, and the answer stays opt-in (SPEC-002 D4): the "Short answer" panel and its button show on the results page, and the model (about 1.8 GB) downloads only after the visitor clicks. `SHOW_ANSWER_METRICS` (`true`) follows it, so the panel shows the summary written by code, the score chips and the score table; `SHOW_METRICS` and `SHOW_MEDCPT` stay `false`. The first deploy with the answer on was CI run 50200844917 on `b1e59b8`, after the stale browser test in ISSUE-033 was fixed (resolved). Rollback: set `SHOW_ANSWER` back to `false` with its own decision row.
- **SPEC-034: the metrics gate is closed as not passed, with two ways to reopen (M5, closed).** Accepted by the project owner on 2026-12-16 (ACCEPT-SPEC-034-20261216, `fa0cbe5`). T-019 is closed as not passed and stays `blocked`, because the tracker counts a gate as passed only when it is `done`. R4 (key study numbers) isn't delivered in this release, `SHOW_METRICS` stays `false`, the thresholds don't change, and test set 4 stays frozen and unseen (D1). T-063 to T-067 are removed, and the M5 plan stops after Task 5 (D2). The SPEC-033 code stays in the repository with its tests, unwired, and the app keeps the placeholder weights (D3). The test-hook fix was split out as T-068 and is done (D4, `b43247c`; section 7). Two ways to reopen are parked: balanced 5-fold by paper, so every fold trains on at least 10 labels of each kind (D5), and more labelled development abstracts, until `or`, `rr` and `follow_up` each have at least 30 labels across at least 15 papers (D6). Reopening needs a new decision spec that cites SPEC-034 and keeps the thresholds and the test4 freeze (D7). On 2026-12-17 the owner decided not to write one in this release: T-019 stays `blocked`, and D5 and D6 stay parked (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`). The cause is logged as ISSUE-032, at `workaround`: holding out whole development sets caps dev1's recall at 0.741, and 358 labels are too few for the scorer. Since `d01819f`, dev3 has 114 values, not 116 (DECISION-DEV3-LABEL-FIX-20261216); recorded results don't change, and the corrected labels apply to any reopening.
- **SPEC-033: a learned scorer picks the metrics from code's candidates (M5, stopped; gate closed by SPEC-034).** Accepted by the project owner on 2026-12-15 (ACCEPT-SPEC-033-20261215, `5299076`); built by [M5_BUILD_PLAN_12152026.md](../superpowers/plans/M5_BUILD_PLAN_12152026.md), 9 tasks. One L2-regularised logistic regression per kind over binary features of `listCandidates`' candidates, with weights trained deterministically on the 90 development abstracts and committed as a JSON file; no model runs for metrics (SPEC-033 D1 to D4). Plan Tasks 1 to 5 are committed: the candidate finder's two new number forms (`656ab8e`), 44 binary features per candidate (`6fed14e`), the trainer with out-of-fold thresholds (`c2cf8fa`), the picker with the shared checks and placeholder weights (`8e913bb`), and the training script that scores three held-out rotations (`7f7f68d`). The first scored held-out run (2026-12-16) missed the development bar in every rotation: precision 1.000, 1.000 and 0.933, recall 0.345, 0.500 and 0.483. The candidate finder lists 116 of 116, 125 of 126 and 112 of 116 labelled values (dev3 counted on the labels file of that run, which `d01819f` later corrected to 114 values; the recorded results keep that file's sha256), so the scorer's thresholds are the limit, and dev1 can't pass under the D4 rule (recall capped at 0.741, because `or` and `rr` have too few training labels when dev1 is held out). The owner chose to stop under D5 (DEV-STOP-SPEC-033-20261216, `fa3bae0`): Tasks 6 to 9 are not built or run, the gate isn't run, and test set 4 stays unseen. The owner then closed M5 as not passed (SPEC-034, above), which removed Tasks 6 to 9 and keeps the scorer code unwired. The development bar is held out (precision ≥ 0.97 and recall ≥ 0.75 on each set, scored by a scorer trained on the other two, at most three changes); the gate is one `score:metrics` run on test set 4 at precision ≥ 0.95 and recall ≥ 0.70 (SPEC-033 D5 to D7). `SHOW_METRICS` stays `false` until a gate passes (D10), which now needs a new reopening spec (SPEC-034 D7).
- **SPEC-031: the model labels the numbers that code finds (stopped; superseded by SPEC-033).** Accepted by the project owner on 2026-12-14 (ACCEPT-SPEC-031-20261214, `e953205`). Candidates, the label request and parser, and the label checks are built (`6cade92`, `4c2e266`, `d83ba10`), and the fourth test set is frozen (`a6ae418`). Plan Task 5 wired labelling into the results screen with one shared model (`3280e10`). Task 6, the live metric run through an eval-only hook and `score:metrics --found`, is committed (`680ca42`); the hook loads only in the metrics eval build. Task 7W made the metric text follow each paper's state (`45c7106`, DECISION-METRICS-WAITING-TEXT-20261214). The first live development run stopped once while loading the model (ISSUE-030, now at `workaround`, `5b3ee84`). After prompt changes 1 and 2 (`f7ff0e7`; DECISION-METRICS-PROMPT-CHANGE-1/2-20261215), the best development set reached precision 0.352 and recall 0.543, against the bar of 0.97 and 0.75, and the project owner stopped it under SPEC-031 D5 (DEV-STOP-SPEC-031-20261215, `5299076`). Its gate was not run, Amendment A1 (the label timeout) won't be written, and `METRIC_LABEL_TIMEOUT_S` stays `null`. Its labelling code stays in the repository, unwired going forward (ACCEPT-SPEC-033-20261215, SPEC-033 D9); at `880d7ee` the results screen still calls `labelMetrics` behind the `null` timeout; plan Task 8, which would have rewired it, was removed (SPEC-034 D2). Tracker tasks T-058 and T-060 were removed as superseded, and T-059 was recorded done (DECISION-SPEC-031-TRACKER-TASKS-20261215, `50bbe2e`).
- **SPEC-032: a prose summary written by the model (closed).** Accepted, then closed on 2026-12-14 (ACCEPT-SPEC-032-20261214, CLOSE-SPEC-032-20261214, `2b91d24`). The offline replay let 5 of 27 unsupported sentences pass, against a bar of 0, and the project owner chose Option D. The summary written by code stays, and the model still writes no text. `summary-check.ts` and `summary-replay.ts` stay in `web/lib/answer/` as the record and aren't wired into the site.
- **SPEC-027: MedCPT fp16 on WebGPU, plus a load budget.** It passed its gate on 2026-12-13 (nDCG@10 +0.090, median 10.7 s for 50 papers; RESULT-SPEC027-MEDCPT-20261213), and the MedCPT switch stays off until its own shipping decision. That decision is drafted as [SPEC-035](../specs/SPEC-035-medcpt-ranking-ships-on-the-public-site.md), proposed and not accepted, and parked as tracker task T-069 (5 points, phase "Later", not started; `a5f857c`). It records why setting `SHOW_MEDCPT = true` alone isn't enough: the model import, the WebGPU runtime copy and the build check follow the eval-build flag `NEXT_PUBLIC_TEST_MEDCPT`, not the switch (SPEC-027 final review, finding m1). The load budget, `MEDCPT_LOAD_TIMEOUT_S`, is `300`, set from the measured cold load (`7e69288`, SPEC-027 D3, amendment A2).

Each feature switch changes only by a decision row, and a switch turns on only when its row names a passing result. `SHOW_ANSWER` turned on that way in `608526a`. `SHOW_ANSWER_METRICS`, `true`, follows it. The other two stay `false`:

| Switch | Value | What changes it |
| --- | --- | --- |
| `SHOW_ANSWER` | `true` (since `608526a`) | Turned on by DECISION-SHOW-ANSWER-ON-20261217, which names both passing M2 gate runs (10 of 10 and 9 of 10) and the owner's review, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211; SPEC-019 D1). Rollback: back to `false`, with its own decision row |
| `SHOW_METRICS` | `false` | A decision row naming a passing M1-metrics result; under SPEC-033 that was the gate on test set 4 (precision ≥ 0.95, recall ≥ 0.70; SPEC-033 D7, D10), which replaced SPEC-031's gate (DEV-STOP-SPEC-031-20261215). SPEC-034 closed that gate as not passed, so the switch stays `false` this release; a new reopening spec with the same thresholds and test set is needed first (SPEC-034 D1, D7). It covers only the reported numbers from abstracts; iCite citation counts are live either way (SPEC-011 D4) |
| `SHOW_MEDCPT` | `false` | A decision row naming a passing score-rank result. The shipping spec, SPEC-035, is drafted and parked as T-069, not accepted (`a5f857c`) |
| `SHOW_ANSWER_METRICS` | `true` | Shows the answer's scores and summary only where the answer itself is shown (`answerMetricsShown() = answerShown() && SHOW_ANSWER_METRICS`), so since `608526a` the public answer panel shows the summary written by code, the score chips and the score table, all from the quoted sentences. These aren't the card metrics: `SHOW_METRICS` stays `false` (SPEC-030 D1, `c6ac5ba`; DECISION-SHOW-ANSWER-ON-20261217) |

The M2 gate passed on 2026-12-11, and its decision row was written on 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217, `608526a`), so `SHOW_ANSWER` is `true`. CI run 50199496781 on `608526a` failed one stale browser test and skipped its deploy (ISSUE-033). The first deploy with the answer on was CI run 50200844917 on `b1e59b8`.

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
- [SPEC-019: The answer stays off until the M2 gate (D1 sets the decision row that turned it on)](../specs/SPEC-019-answer-off-until-the-m2-gate.md)
- [SPEC-023: The answer quotes the sentences the model picks](../specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md)
- [SPEC-025: The MedCPT experiment and the OMOP file builder](../specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md)
- [SPEC-026: The MeSH-to-OMOP file stays local](../specs/SPEC-026-omop-file-stays-local.md)
- [SPEC-027: MedCPT on WebGPU in half precision, with a load limit](../specs/SPEC-027-medcpt-on-webgpu.md)
- [SPEC-029: The admin page from committed results](../specs/SPEC-029-admin-page-from-committed-results.md)
- [SPEC-031: The model labels the numbers that code finds (stopped, superseded by SPEC-033)](../specs/SPEC-031-the-model-labels-numbers-that-code-finds.md)
- [SPEC-032: A prose summary by the model (closed)](../specs/SPEC-032-a-prose-summary-by-the-model-only-after-a-stricter-check-passes.md)
- [SPEC-033: A learned scorer picks the metrics from the numbers code finds (stopped, unwired)](../specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md)
- [SPEC-034: The metrics gate is closed as not passed, with two ways to reopen](../specs/SPEC-034-metrics-gate-closed-with-two-ways-to-reopen.md)
- [SPEC-035: MedCPT ranking ships on the public site, as an opt-in switch (proposed, parked as T-069)](../specs/SPEC-035-medcpt-ranking-ships-on-the-public-site.md)
- [SPEC-036: The site takes the classic theme design, in light and dark](../specs/SPEC-036-the-site-takes-the-classic-theme-design.md)
- [SPEC-037: Paper details and narrow-down filters from the PubMed record the site already fetches](../specs/SPEC-037-paper-details-and-narrow-down-filters.md)
- [ISSUE-032: The metrics gate can't be reached with the current labels](../../00_LOGS/ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md)
- [ISSUE-033: The CI browser test still expected the answer's off tag on the admin page (resolved, `b1e59b8`)](../../00_LOGS/ISSUE-033_ci-browser-test-still-expects-answer-off-tag-on-admin-page_12172026.md)
- [decisions.md: DECISION-SHOW-ANSWER-ON-20261217, DECISION-M5-STAYS-CLOSED-20261217, ACCEPT-SPEC-036-20261218 and ACCEPT-SPEC-037-20261219](../../00_PROJECT_TRACKER/decisions.md)
- [M5_BUILD_PLAN_12152026.md: the M5 build plan for SPEC-033 (halted after Task 5 by SPEC-034 D2)](../superpowers/plans/M5_BUILD_PLAN_12152026.md)
- [MULTI_AGENT_WORKFLOW.md: the browser graph](MULTI_AGENT_WORKFLOW.md)

Official documentation:

- [WebLLM documentation](https://webllm.mlc.ai/docs/)
- [NCBI E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)
- [LangGraph.js](https://langchain-ai.github.io/langgraphjs/)
- [MedCPT Cross-Encoder on Hugging Face](https://huggingface.co/ncbi/MedCPT-Cross-Encoder)
- [transformers.js](https://huggingface.co/docs/transformers.js)
- [WebGPU API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API)
