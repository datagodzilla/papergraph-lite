# SPEC-027: MedCPT Runs on WebGPU in Half Precision, With a Load Limit
*Created: 2026-12-12 16:08 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-12) |
| Changes | SPEC-025 D1 (model file), D3's CPU-only note (A1), D4 (a load budget beside `RANK_TIMEOUT_S`) and known limit K1; SPEC-001 R10 is unchanged |
| Loop | M3 sign-off (GATE-M3, 2026-12-12): "sign off M3 first, then MedCPT on WebGPU" |

## Context

The M3 experiment ranked better than PubMed by more than the margin (nDCG@10 +0.080, needs +0.05) but failed on speed: a median of 119 s to rank 50 papers, against at most 15 s (RESULT-T030-MEDCPT-20261212). It ran on the CPU in WebAssembly, on one thread (a static host can't send the headers that multi-threading needs), with the 8-bit file, about 2.4 s a paper. The site already runs its answer model on WebGPU, and the ONNX runtime it hosts (SPEC-025 A1) already includes the WebGPU build (`ort-wasm-simd-threaded.jsep.*`). Known limit K1 also blocks the switch: a stuck model download never falls back.

## Grilled

| Question | Max's answer |
|---|---|
| Sign off M3 as it stands, or fix MedCPT first? | "sign off M3 first, then MedCPT on WebGPU" |
| Which model file on WebGPU? | Half precision, converted and uploaded to his copy |
| What does a visitor without WebGPU see? | No switch: PubMed's order only |
| How is the load limited (K1)? | A load time budget |
| What if the fp16 file fails the copy check or won't run on WebGPU? | Stop and decide: no fallback file |
| Does the 15 s bar include WebGPU's one-time warm-up? | No: warm-up counts as loading |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Half precision (fp16) on WebGPU (**chosen**) | WebGPU's native format; about 220 MB, half of full precision | One conversion and upload; scores shift slightly, so every check runs again |
| B. Full precision on WebGPU | File already uploaded; closest to NCBI's scores | 438 MB per visitor who turns the switch on |
| C. 8-bit on WebGPU | No new file | 8-bit dynamic quantization is a CPU format; likely slow or unsupported |
| D. Shorter text or fewer papers on the CPU | No GPU needed | Can't reach 15 s from 119 s; fewer papers changes what the 50-paper bar measures |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Model file.** `tools/medcpt/convert.py` gains a half-precision export, `onnx/model_fp16.onnx`, converted from the existing full-precision export with inputs and outputs kept as they are. Max uploads it to `datagodzilla/MedCPT-Cross-Encoder-ONNX`. The site pins the new repository commit in `MEDCPT_REVISION`, and `MEDCPT_DTYPE` becomes `"fp16"`. The converter package and version are `<pin>` until Max installs them, in `tools/medcpt/requirements.txt`. `convert.py` runs the local copy check (SPEC-025 D7) on the fp16 file before upload; a file that fails it isn't uploaded (Claude's call). If the fp16 file fails the local or live copy check, or won't run on WebGPU, the work stops with an issue-log entry and comes back to Max; no other file is used without his decision | Max's choice (A). The commit pin keeps the file content-addressed, as D1 did |
| D2 | **Device.** The worker loads the model with `device: "webgpu"`. The switch shows only when the browser gives a WebGPU adapter that supports `shader-f16`. Otherwise there is no switch and PubMed's order stays, with no message | Max's choice. Half precision on WebGPU needs `shader-f16`; the CPU path fails the bar |
| D3 | **Load budget (settles K1).** A new `MEDCPT_LOAD_TIMEOUT_S` in `web/lib/config.ts` covers the download and set-up, from turning the switch on until the model is ready. Loading ends with one warm-up scoring call on a fixed synthetic pair, so WebGPU's one-time set-up counts as loading, not ranking (Max's choice). Its value is `<pin>` until one cold load is measured on Max's machine; then it is set to 4 times that time, rounded up to the next 30 s, by an amendment to this spec. On timeout: PubMed's order with the fallback label, the worker ends, and the shared load is cleared so the next try loads again. `RANK_TIMEOUT_S` = 60 and its start (after loading) don't change. Until the value is set, `medcptShown()` stays false outside the eval build, and the eval build has no load limit, so the cold load can be measured; the order is convert, local check, upload, pin the revision, eval build, measure, amend, set. The AC3 test injects its own timeout (Claude's call) | Max's choice. Measuring first avoids inventing a number; 4 times leaves room for slower connections |
| D4 | **Ship-readiness fixes.** The switch-only findings from the M3 final review are fixed, each test-first: the summary line names the order in use (M1); a filter that hides every paper doesn't reset the switch (M2); the ranked list's key includes the question (M3); the worker's guard rejects any response whose final address is off the allowlist, handles `Request` inputs, covers `fetch` and `importScripts`, and fails closed when the runtime path is missing (M4; a worker can't inspect each redirect hop, so the M5 live check is the check on redirect hosts); the live check asserts every recorded origin is allowlisted (M5); the eval hook exists only in the eval build (M6); a crashed worker clears the cached scorer (M7); the build output is checked (M8): with `SHOW_MEDCPT = false` the public `out/` holds no MedCPT worker and no `/ort/` files, and a build with the switch holds only the WebGPU runtime files (`ort-wasm-simd-threaded.jsep.*`), since the CPU path is gone; and the two missing tests are added (M12) | Claude's call: if the switch ships, each of these reaches visitors |
| D5 | **Measuring again.** The live copy check (SPEC-025 D7) runs on the fp16 WebGPU model and must keep all 4 orders. The ranking run repeats on Max's machine, in the eval build with the A3 budget, and records the GPU adapter it ran on. The live specs launch the installed Chrome, headed, with a persistent profile, as the answer-model trials did (Claude's call). A rating sheet lists only (question, paper) pairs in either order's top 10 that `eval/rank_relevance.json` doesn't hold yet, shuffled with the D8 seed and blind as before; Max's new ratings are added to that file. `score:rank` then scores the run with the existing rules | Ratings belong to a question and a paper, not to an order, so earlier ratings stay valid |
| D6 | **Thresholds and the switch.** Both thresholds stay: nDCG@10 at least 0.05 above PubMed's order, and a median of at most 15 s for 50 papers after loading. `SHOW_MEDCPT` stays `false` until Max records a decision row naming a passing `score-rank` result (SPEC-025 D9). Turning it on, and deploying, are Max's steps | Never lower a threshold; Max decides what ships |

## Consequences

- **Gets better:** MedCPT can meet the speed bar on machines with a modern GPU; a stalled download no longer hangs; the switch is ready to ship if the result passes.
- **Gets worse / trade-offs accepted:** visitors without WebGPU and `shader-f16` (some Safari and older machines) don't get MedCPT; the optional download grows from about 110 MB to about 220 MB; Max converts and uploads one more file and rates any newly surfaced papers.
- **Speed is measured on one machine,** Max's. A slower GPU may take longer; `RANK_TIMEOUT_S` still returns PubMed's order with the fallback label.
- **Hosts:** no new address is expected (the model comes from the same repository). If the cold-cache run sees a new download host, it is added by amendment first, as SPEC-025 D3 required.
- **Rollback:** keep `SHOW_MEDCPT = false`; the CPU 8-bit file stays in the repository's history.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | The scorer loads `fp16` with `device: "webgpu"` at the pinned revision | `web/tests/rank/medcpt-scorer.test.ts` |
| AC2 | No WebGPU, or no `shader-f16`: the switch isn't rendered and PubMed's order shows | `web/tests/rank/switch.test.ts` |
| AC3 | A load that never finishes falls back to `Order: PubMed's (MedCPT didn't load)` after `MEDCPT_LOAD_TIMEOUT_S`, and the next try starts a new load | `web/tests/rank/switch.test.ts` (fake timers) |
| AC4 | Each D4 fix has a test that failed before it | the test files named in the plan |
| AC5 | The fp16 WebGPU model passes the copy check on all 4 questions; every recorded origin is allowlisted | `web/e2e/medcpt-live/copy-and-run.spec.ts` (Max's terminal) |
| AC6 | `score:rank` on the new run, with every listed pair rated, gives its verdict under the unchanged thresholds | `eval/results/score-rank-*.json` |

## For a Non-Technical Reader

The medical ranking model chose better papers than PubMed but took two minutes, because it ran on the computer's main processor. This change moves it to the graphics chip, which most recent computers have and which is built for this kind of work, using a smaller copy of the model. If the download stalls, the site now gives up after a set time and keeps PubMed's order. Nothing ships unless the same fair test passes again.

## Out of Scope

- A different ranking model, shorter text, or fewer than 50 papers.
- Multi-threaded CPU scoring (needs response headers a static host can't send).
- Deploying, or turning the switch on: Max's steps after a passing result.

## Amendment A1, 2026-12-12 18:33 EST: the WebGPU runtime files are the asyncify build (accepted by Max, 2026-12-12)

D4 (M8) and the Context named `ort-wasm-simd-threaded.jsep.*` as the WebGPU runtime files. Task 7 showed that this is wrong for the installed packages (ISSUE-024). transformers.js 4.3.2 imports `onnxruntime-web/webgpu`, and that bundle (`ort.webgpu.bundle.min.mjs`) loads only `ort-wasm-simd-threaded.asyncify.mjs` and `.wasm`; the jsep files belong to the `all` bundle. With `wasmPaths` set to `/ort/`, a jsep-only folder would answer the runtime's request with a 404. Max chose to correct the file names and keep the rule just as strict (2026-12-12).

| Change | From | To | Why |
| -- | -- | -- | -- |
| Runtime files a switch build may hold | `ort-wasm-simd-threaded.jsep.*` only | `ort-wasm-simd-threaded.asyncify.*` only; `ort/ort-wasm-simd-threaded.asyncify.mjs` and `.wasm` must exist, and any other `ort-wasm*` variant anywhere in the output is a problem | These are the files the imported WebGPU bundle fetches. No bundler override of the library's import |
| The eval build's copy step | Every `ort-wasm-simd-threaded*` file (Task 7 draft: jsep only) | `/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/` | Copies only what is loaded |
| The public build's rule | No MedCPT worker, no `ort-wasm*` file, no `/ort/` | Unchanged | — |

**Not changed by A1:** the strictness of the check, the D3 load budget, D6's thresholds. The load-budget amendment the plan calls "A1" (Task 10) becomes **A2**.

## Amendment A2, 2026-12-12 23:28 EST: the MedCPT load budget from the measured cold load (D3)

D3 set the load budget as 4 times one measured cold load, rounded up to the next 30 s (`loadBudgetFromColdLoad`), with `MEDCPT_LOAD_TIMEOUT_S` left `null` until that load was measured. Max measured it.

| Item | Value |
| -- | -- |
| Run file | `eval/results/rank-run-2026-12-13T00-42-31Z.json` |
| `loadMs` (cold) | 70328 (`cold: true`) |
| GPU adapter | `{"vendor":"apple","architecture":"metal-3"}` |
| Model | `datagodzilla/MedCPT-Cross-Encoder-ONNX`, revision `df98c9787f19058d557407b362beff54e608c0b0`, dtype fp16, 219345728 bytes |
| Rule | `ceil(4 x 70.328 / 30) x 30` |
| `MEDCPT_LOAD_TIMEOUT_S` | **300** (was `null`) |

Two cold runs exist. The earlier one, `eval/results/rank-run-2026-12-13T00-20-54Z.json`, has `loadMs` 63796, which would give 270 s. The budget comes from the newer run because it is the slower of the two, so it gives the more forgiving budget.

Both runs passed the copy check, answered 10 of 10 questions, and had no blocked requests. Every origin they contacted was already on `ALLOWED_ORIGINS` (eutils.ncbi.nlm.nih.gov, huggingface.co, icite.od.nih.gov, us.aws.cdn.hf.co), so no new host is needed.

**Not changed by A2:** `SHOW_MEDCPT` stays `false` (D6), so the switch is still hidden outside the eval build; the thresholds; the host list.
