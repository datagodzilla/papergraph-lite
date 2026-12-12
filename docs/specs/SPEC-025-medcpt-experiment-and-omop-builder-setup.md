# SPEC-025: The M3 Setup — Our Own MedCPT Copy, Off by Default, and a Small OMOP File Builder
*Created: 2026-12-11 21:11 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-11)**: "Accept as written" (ACCEPT-SPEC-025-20261211). D8: Max chose to re-rate every listed paper |
| Changes | SPEC-001 §4 (Python is also used, in development only, to convert MedCPT and score NCBI's reference), §5 (a new budget, `RANK_TIMEOUT_S`), §6 (how "20 public test pairs" and the blind rating are carried out). SPEC-002 D10 (pins `@huggingface/transformers` 4.3.2 for M3) and D11 (the model hosts). Every SPEC-001 §6 threshold stays as it is |
| Milestone | M3 (T-030, T-032) |
| Plan | [M3_BUILD_PLAN_12112026.md](../superpowers/plans/M3_BUILD_PLAN_12112026.md), Task 1 |

## Context

M3 decides whether a "Rank with MedCPT" switch ships (R10), and builds the MeSH-to-OMOP file (R11). SPEC-001 fixes what each must reach, but it leaves several setup choices open:

- **The model file:** §3 says to prefer our own conversion over the unlicensed `SigmaHealth/MedCPT-Cross-Encoder-onnx` copy, but doesn't say where it lives or how it is pinned.
- **The browser library:** SPEC-002 D10 names transformers.js 4.3.2 "only for the M3 experiment". D11 leaves the model hosts as `<pin>`.
- **Ranking time:** a stalled 111 MB download (K5) needs a limit. There is no budget for ranking time yet.
- **The copy check:** §6's "20 public test pairs" and "rated without seeing which order" need a concrete form before any test is written.
- **The OMOP builder:** the builder needs a Postgres driver. The repository has no Python dependencies for the app today (`requirements.txt`).

## Grilled

| Question | Proposed answer (Max confirms or changes) |
|---|---|
| Why not use the existing browser copy, which already works? | It carries no licence, it had 10 downloads, and its owner can change or delete it (§3, §10 risk table). A copy we convert from NCBI's pinned revision has a known source, a known licence and a hash we control |
| Does publishing a converted model count as redistribution? | NCBI's model card gives the licence as public domain. Our copy keeps NCBI's attribution and states the source revision. Uploading is Max's step, because it is outward-facing |
| What does a visitor download, and when? | Nothing until they turn the switch on. Then the model file (size measured in Task 4) loads once and is cached by the browser |
| What if MedCPT doesn't beat PubMed's order? | The switch stays off (`SHOW_MEDCPT = false`), and the M3 gate still passes once the outcome is recorded. Failing the experiment is an allowed result |
| Could the OMOP builder leak names? | The query selects codes and IDs only, and a validator rejects any name field before the file is written |

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **A. Our own ONNX conversion, hosted on a Hugging Face model repository under Max's account** (proposed) | Known source and licence, pinned by commit and sha256, `huggingface.co` is already allowed | Max installs a dev Python environment once and uploads the file |
| B. Use `SigmaHealth/MedCPT-Cross-Encoder-onnx` pinned by commit | No conversion work | No licence; a third party controls it |
| C. Serve the model file from the site itself (GitHub Pages) | No new host | GitHub Pages limits file size (100 MB per file in a repository), and the file would sit in git history |
| D. Skip MedCPT and record "not tried" | No work | M3's ranking question goes unanswered (L3 learning goal) |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Model file.** `ncbi/MedCPT-Cross-Encoder` at revision `71caf65d4927987813984f54c284405a13fcca49`, exported to ONNX by `tools/medcpt/convert.py`. Quantization: try 8-bit first; if the copy check (D7) fails on it, use full precision. The file goes to a Hugging Face model repository under Max's account, name `datagodzilla/MedCPT-Cross-Encoder-ONNX`. The site pins it by repository commit `cfc791bc52e286d79a52d4656788fb792e29222b` and records the file's sha256 `a95eafb2b21fdb1e69257b4d210646620771b37ca7ea6250d8a2651f769f0188` (`onnx/model_quantized.onnx`, 8-bit, 110,334,344 bytes; the full-precision `onnx/model.onnx` in the same commit is `9577505f55a064571a415ac48ad185462ed06a47674ea013ae5ea3bd78b7a62a`). Recorded 2026-12-12 in Task 4: uploaded by Max, sizes and sha256 confirmed against the Hub; the local onnxruntime check kept NCBI's order on 4 of 4 questions for both files | The smaller file is tried first because download time matters to visitors. The copy check, not size, decides |
| D2 | **Package.** `@huggingface/transformers` 4.3.2, pinned exactly with the lockfile. It is imported only through a dynamic `import()` inside `web/lib/rank/medcpt-model.ts`, after the switch is turned on | Keeps it out of the first page load (R12's rule for the answer model, applied here too) |
| D3 | **Hosts.** `https://huggingface.co` (already allowed) plus any download host the browser is redirected to, measured with a cold cache in Task 4. A host found then is added by an amendment to this spec, then to `ALLOWED_ORIGINS`, which the content security policy reads | The final M2 review showed that host lists taken from a run without the content security policy, or from a warm cache, can miss redirect hosts |
| D4 | **Budget.** A new `RANK_TIMEOUT_S` = **60**, in `web/lib/config.ts`. It covers scoring the top `RERANK_TOP` = 50 papers, starting after the model has loaded. On timeout, PubMed's order comes back with the fallback label | Four times the 15 s speed threshold leaves room for slow machines while still ending a stall |
| D5 | **Scorer input.** Each pair is `[question, title + " " + abstract]`, where the abstract is its parts' text joined by spaces, without section labels. The title is left out when `titleSource` is `"missing"`. Text is truncated at 512 tokens, as PaperGraph's `RERANK_MAX_LENGTH`. Scores are rounded to 4 decimals, and equal scores keep PubMed's order | Matches PaperGraph's reranker and NCBI's model limit. Rounding makes the order repeatable across browsers (AC15) |
| D6 | **Development-only Python.** `tools/medcpt/` holds `convert.py` and `reference_scores.py`, with their own `tools/medcpt/requirements.txt` (pins `<pin>`, filled when Max installs). They are never shipped, never run in CI, and aren't in the repository's `requirements*.txt` | Conversion and NCBI's reference scores need PyTorch, which the site and the tests must not depend on |
| D7 | **Copy check.** `eval/medcpt_pairs.json` holds 4 questions × 5 passages = 20 pairs. The passages are synthetic sentences written for this test (no abstract text, §3). NCBI's model, at the D1 revision, scores them once into `eval/medcpt_reference_scores.json`. The check passes when, for each of the 4 questions, the browser model puts the 5 passages in the same order | "Public test pairs" can't be real abstracts in a public repository. Same order is §6's test, made exact |
| D8 | **Blind rating.** For each of the 10 questions in `eval/questions.json`, the sheet lists the union of both orders' top 10, shuffled with a fixed seed. It shows no rank, order or score. Ratings are 0 (not relevant), 1 (partly) or 2 (relevant). The sheet stays outside the repository; only `{questionId, pmid, rating}` rows are added to `eval/relevance.json`. Max rates every listed paper again, including papers he rated in M1 (his choice, ACCEPT-SPEC-025-20261211) | nDCG@10 needs a rating for every paper in either top 10. Re-rating everything removes the bias of M1's ratings, which were made from PubMed's top 5 |
| D9 | **Switch and labels.** `SHOW_MEDCPT = false` in `web/lib/config.ts`. The test-only build flag `NEXT_PUBLIC_TEST_MEDCPT=1` turns the switch on in a separate build (`out-medcpt-eval/`), never in a deployed one. The order label on the results reads exactly: `Order: PubMed's`, `Order: MedCPT (top 50)` or `Order: PubMed's (MedCPT didn't load)`. `SHOW_MEDCPT` becomes `true` only by a decision row that names a passing `score-rank` result file | R10 asks that cards say which order is in use. The same off-by-default pattern as `SHOW_METRICS` and `SHOW_ANSWER` |
| D10 | **OMOP builder tools.** `scripts/build_mesh_omop.py` uses `psycopg[binary]` `<pin>` and `click` `<pin>`, listed in a new `requirements-omop.txt`. The builder keeps MeSH descriptor codes (`D` followed by digits) that have a valid `Maps to` relationship to a valid standard concept, and writes whole-number IDs only. It connects as `omop_agent_ro` through the Unix socket, with no password | Follows the repository's `requirements*.txt` pattern. The rule matches the counts in the OMOP licence brief |

## Amendment A1, 2026-12-11 23:07 EST: the ONNX runtime comes from the site itself (accepted by Max, 2026-12-12)

Installing transformers.js 4.3.2 showed that, by default, it downloads the ONNX runtime (`ort-wasm-simd-threaded*.mjs` and `.wasm`, 14 to 27 MB each, from `onnxruntime-web`) from `https://cdn.jsdelivr.net`. That host isn't on the allowlist, so the content security policy would block it and every MedCPT run would fall back to PubMed's order.

| Change | From | To | Why |
| -- | -- | -- | -- |
| Where the runtime files come from | jsDelivr (transformers.js default) | The site's own `/ort/` folder: `loadMedcptScorer` sets `env.backends.onnx.wasm.wasmPaths` | Adds no host: `'self'` is already allowed. The files are the same `onnxruntime-web` version the lockfile pins |
| Which builds carry them | none | Only the MedCPT eval build: `scripts/build-medcpt-eval.mjs` copies them into `web/public/ort/` before building and deletes them afterwards. `/web/public/ort/` is gitignored | The public build stays as it is while `SHOW_MEDCPT` is false. If the switch ships, the public build needs the same copy step, decided then |

Also recorded under D3: the scorer runs on the CPU (WebAssembly), not WebGPU. Task 4's speed check measures that setting.

## Amendment A2, 2026-12-12 08:48 EST: MedCPT scores in a Web Worker (accepted by Max, 2026-12-12)

The first live run (ISSUE-022) showed that the D4 budget can't take effect. transformers.js runs the ONNX runtime on the page's main thread, and between batches it resumes with microtasks, so the 60-second timer never gets a turn: questions took up to 120 seconds and still showed MedCPT's order, and the page froze while scoring. Max chose to move scoring into a Web Worker (2026-12-12).

| Change | From | To | Why |
| -- | -- | -- | -- |
| Where scoring runs | The page's main thread | A dedicated module worker, `web/lib/rank/medcpt.worker.ts`, started from the site itself (`new Worker(new URL(...), { type: "module" })`, no `blob:` URL). The page and the worker talk only by messages: load (with progress), score, ready, scores, error. `loadMedcptScorer` keeps its signature, so the switch doesn't change | The page stays usable and the `RANK_TIMEOUT_S` timer can fire. A same-origin worker script is already allowed by `script-src 'self'` |
| How the allowlist holds inside the worker | The content security policy's `connect-src` | The worker replaces `fetch`, and transformers.js's `env.fetch`, before it loads transformers.js. The replacement allows only the site's own origin and `ALLOWED_ORIGINS`, follows redirects, and rejects a response whose final address is off the list | The policy is a `<meta>` tag (`app/layout.tsx`), which a worker loaded from a URL doesn't inherit, and GitHub Pages can't send it as a header. This keeps the same hosts and adds none. Hugging Face redirects file downloads to `us.aws.cdn.hf.co`, which is on the list, so redirects must be followed and their final address checked |
| A ranking that runs past the budget | Shown anyway (the bug) | The page shows PubMed's order with the fallback label, as D4 says, and ignores the late scores. The worker finishes the request it is on | Stopping the worker mid-request would mean loading the model again for the next question. Revisit if the budget decision makes timeouts common |

**Not changed by A2:** the budget itself (D4), `RERANK_TOP` and `MEDCPT_MAX_TOKENS`. The worker doesn't make scoring faster: on Max's Mac, 50 papers took about 118 seconds, so with a working timeout every 50-paper question would fall back. That is a separate decision, taken after a live run with the worker measures the time again.

**Tests:** the page never imports transformers.js; the worker is created from a same-origin module URL; `loadMedcptScorer` refuses while unpinned and creates no worker; load progress, ready and error messages reach the page; score replies are matched to requests; a reply that arrives after the budget gives PubMed's order; the worker's fetch guard allows the site and the allowlist, follows a redirect to an allowed host, and rejects an off-list request or redirect.

## Amendment A3, 2026-12-12 11:45 EST: a longer ranking budget in the eval build only (accepted by Max, 2026-12-12)

With scoring in the worker, two live runs (`eval/results/rank-run-2026-12-12T13-58-05Z.json` and `rank-run-2026-12-12T16-24-04Z.json`) showed the D4 timeout working. They also showed that scoring takes about 2.4 seconds per paper on Max's Mac, so only about 24 papers fit in 60 seconds. Five of the 10 questions (47 to 50 papers) fell back to PubMed's order, which leaves D8's blind rating without a MedCPT top 10 for half the questions. Max chose to give the eval build a longer budget and keep the site's as it is (2026-12-12), so the experiment measures MedCPT over the top 50 as designed. The site's budget is decided only if MedCPT passes.

| Change | From | To | Why |
| -- | -- | -- | -- |
| Ranking budget in the MedCPT eval build | `RANK_TIMEOUT_S` = 60 | A new `EVAL_RANK_TIMEOUT_S` = **180** in `web/lib/config.ts`, used only when the existing test flag `NEXT_PUBLIC_TEST_MEDCPT=1` is set, which only `scripts/build-medcpt-eval.mjs` sets. A function `rankTimeoutS()` picks the value, and `rerankTop`'s default timeout comes from it | The slowest measured question took 119.8 s (rank-run 13-07-03Z, before the worker), so 180 s is 1.5 times that and still ends a stall. No new flag: the eval build is the only one where the switch can be on |
| Budget everywhere else | `RANK_TIMEOUT_S` = 60 | Unchanged | `SHOW_MEDCPT` is false, so no deployed build ranks. The unit tests and every other build see 60 |
| The live check's wait for an order | `RANK_WAIT_MS` = 3 minutes, fixed | The eval budget plus 60 seconds, read from `rankTimeoutS()`'s eval value | With a 180 s budget the old 3-minute wait would fail the check before the fallback label could appear |
| The run file | No budget recorded | A top-level `rankTimeoutS` field (180 in eval runs), also added to the `rank-run` row in `eval/schema.md` | Anyone reading a result can see which budget produced it |
| A question that still falls back at 180 s | Not covered | The run is reported as it is, and Max decides whether to rerun it. If a fallback is kept, D8 lists PubMed's top 10 as that question's MedCPT top 10, which is what a visitor would see, and the `score-rank` result names the question | Counting it as PubMed's order can only make MedCPT's margin smaller, so it never helps MedCPT pass |

**Turning the switch on:** the D9 decision row that sets `SHOW_MEDCPT = true` must also set a site budget measured with the worker, by a further amendment. The eval budget is never the site's.

**Known limit (from A2):** a request that ran past the budget still holds the worker, so the next question waits behind it. With 180 s, a timeout in the eval run should be rare. If one happens, the next question's time includes the wait, and the run should be rerun.

**Not changed by A3:** `RANK_TIMEOUT_S` (60), `RERANK_TOP` (50), `MEDCPT_MAX_TOKENS` (512), the copy check (D7), the labels (D9), and every SPEC-001 §6 threshold.

**Tests:** `RANK_TIMEOUT_S` is still 60 and `EVAL_RANK_TIMEOUT_S` is 180; `rankTimeoutS()` gives 60 without the test flag and 180 with it; `rerankTop` with no `timeoutMs` uses `rankTimeoutS()` (fake scorer: a reply after 60 s but before 180 s gives MedCPT's order only with the flag); the live check's order wait is longer than the eval budget; the run file carries `rankTimeoutS`.

## Known limit K1, 2026-12-12 15:57 EST: a stuck model download never falls back (recorded by Max's choice, 2026-12-12)

The M3 final review (I1) found that `RANK_TIMEOUT_S` starts only after the model has loaded (D4). If the download stalls, the page keeps showing "Ranking with MedCPT…" under PubMed's order and never shows the fallback label, and turning the switch off and on again reuses the stuck load instead of retrying. Results stay usable (R20). The plan's Review Focus 1 asked for a fallback on a stuck download, which would need a load budget, and a new budget needs a decision spec.

Max chose to record this as a known limit rather than add a budget in M3, because the switch isn't shipped (RESULT-T030-MEDCPT-20261212). **Setting `SHOW_MEDCPT = true` is blocked until a later decision spec adds a load budget or stall rule**, a test where the model never loads and the fallback label appears, and a reset so the next try loads again. The existing test for a slow scorer is renamed to say what it checks.

## Consequences

- **Gets better:** the MedCPT question is answered from Max's own ratings, on a model file with a known source. The OMOP file can be rebuilt by anyone with Athena vocabularies.
- **Gets worse / trade-offs accepted:**
  - Max installs a PyTorch environment once and uploads one file.
  - The site gains one optional download of about 100 MB, behind a switch that stays off unless the experiment passes.
- **Effect on the ship threshold (SPEC-001 §6):** none; the three M3 thresholds are unchanged. The public site keeps PubMed's order unless the experiment passes and Max records it.
- **Diagrams to refresh:** the architecture flow gains the optional rerank step once the switch ships, not before.
- **Rollback:** keep `SHOW_MEDCPT = false`, or remove the switch. The OMOP file is never published without SPEC-026.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `SHOW_MEDCPT` is `false` in the source, and `medcptShown()` is true only with the test flag | `web/tests/config.test.ts` |
| AC2 | The ranking is repeatable, and if MedCPT fails, times out or returns bad scores, PubMed's order returns with the fallback label (SPEC-001 AC15) | `web/tests/rank/medcpt.test.ts` |
| AC3 | `@huggingface/transformers` is imported only in `web/lib/rank/medcpt-model.ts`, and only dynamically | Source scan in `web/tests/rank/switch.test.ts` |
| AC4 | The three label texts appear exactly as D9 | `web/tests/rank/switch.test.ts` |
| AC5 | The browser model passes the D7 copy check on all 4 questions | `web/e2e/medcpt-live/copy-and-run.spec.ts` (Max's terminal) |
| AC6 | The OMOP file holds whole-number IDs and no names, and unmapped codes stay unmapped (SPEC-001 AC16) | `tests/test_mesh_omop.py` |

## For a Non-Technical Reader

We will test whether a free medical ranking model, made by the National Library of Medicine, puts the most useful papers higher than PubMed's own order. Max rates the papers without knowing which order they came from, so the test is fair. If the model doesn't help by a clear margin, visitors never see it, and nothing changes for them. Separately, we build a small file that links PubMed's subject codes to the standard codes used in OHDSI studies. It stays private until Max decides the licence terms allow publishing it.

## What I Learned

*(Max writes this after the experiment.)*

## Out of Scope

- **Publishing the OMOP file:** whether it can be published, and in what form, is T-031 and SPEC-026.
- **Turning the switch on:** making MedCPT the default, or setting `SHOW_MEDCPT = true`, needs a later decision row with a passing result.
- **Other ranking models,** and any change to the answer model.
