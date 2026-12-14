---
id: ISSUE-022
title: MedCPT ranks for two minutes, past its 60-second budget, and the page still shows its order
created: 2026-12-12 08:36 EST
status: resolved
milestone: M3
area: frontend
workflow_step: rank
task: T-030
spec: SPEC-025
command: cd web && npm run build:medcpt-eval && npx playwright test -c playwright.medcpt-live.config.ts (eval/results/rank-run-2026-12-12T13-07-03Z.json)
resolved: 2026-12-12
commit: 8055237
pinned_by: web/tests/rank/medcpt-model.test.ts (a ranking whose scores arrive after the budget gives PubMed's order)
concepts:
  - event loop (macrotasks and microtasks)
  - timeouts with Promise.race
  - WebAssembly on the main thread
---

# ISSUE-022: MedCPT Ranks for Two Minutes, Past Its 60-Second Budget, and the Page Still Shows Its Order

The first live MedCPT ranking run passed its own checks, but five of its ten questions took 115 to 120 seconds to score, twice `RANK_TIMEOUT_S`, and none of them fell back to PubMed's order.

<!-- toc -->
## Contents

- [Symptom](#symptom)
- [Predict First](#predict-first)
- [Explanation](#explanation)
- [Approach](#approach)
- [Root Cause](#root-cause)
- [Reasoning](#reasoning)
- [Resolution](#resolution)
- [Verification](#verification)
- [Takeaways](#takeaways)

<!-- /toc -->

## Symptom

Max ran the live MedCPT check (M3 Task 4) against the pinned 8-bit model. It passed what it asserts: the copy check kept
NCBI's order on all 4 questions, nothing was blocked, and every question has a record. SPEC-025 D4 says scoring the
top 50 papers may take at most `RANK_TIMEOUT_S` = 60 seconds after the model loads, and that on timeout the page shows
PubMed's order with the fallback label. The run file shows scoring times far past that, every one still labelled
MedCPT. Here is the relevant excerpt, per question (status, `rankMs`, papers ranked):

```text
Q01 ok   43278  18      Q06 ok   34544  14
Q02 ok    2364   1      Q07 ok  115120  47
Q03 ok  118600  50      Q08 ok  116661  50
Q04 ok   48598  20      Q09 ok  119119  50
Q05 ok  119753  50      Q10 search_failed  -  0
```

`rankMs` is measured after the model has loaded (`web/components/results/rank-switch.tsx`), and it grows in a straight
line with the number of papers, about 2.37 seconds per paper, so it is scoring time.

## Predict First

Answer these before you scroll:

1. `rerankTop` races the scores against a 60-second `setTimeout`. What has to happen on the page's event loop for that timer to run?
2. The model runs in WebAssembly on the page's main thread. What does that do to a timer that comes due in the middle of scoring?
3. Even if the timer worked, what would every 50-paper question in this run have shown?

## Explanation

The budget check exists in code but can't take effect. `withTimeout` in `web/lib/rank/medcpt.ts` resolves with `null`
when its `setTimeout` fires first. A timer callback is a macrotask: it runs only when the current task and every queued
microtask have finished. transformers.js runs onnxruntime-web on the page's main thread, and between batches the loader
continues with `await`, which resumes as a microtask. So scoring never hands the event loop back long enough for the
timer to run; when the scorer's promise resolves, its `.then` (another microtask) wins the race, and the page shows
MedCPT's order however long it took. The same blocking also freezes the page while it scores.

The run shows a second, separate problem: on this machine 50 papers take about 118 seconds, so with a working timeout
every 50-paper question would fall back to PubMed's order, and the experiment (AC15) would have no MedCPT rankings to
rate for them.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | `rankMs` includes the model download or load, so the 60-second budget wasn't really exceeded | Per-question `rankMs` against papers ranked, and where the switch starts its clock | Time is about 2.37 s per paper (1 paper 2.4 s, 50 papers about 118 s); the clock starts after `loadScorer()` returns | Ruled out |
| 2 | The switch passes no timeout, or a longer one | `rank-switch.tsx` calls `rerankTop(question, articles, scorer, { signal })`, so the default `RANK_TIMEOUT_S * 1000` applies | The 60-second default is in force | Ruled out |
| 3 | The timer can't run while scoring blocks the main thread and yields only through microtasks | Throwaway Vitest probe (deleted after): a fake scorer that busy-waits 60 ms three times, `await Promise.resolve()` between, against `timeoutMs: 50`; then the same with `await new Promise((r) => setTimeout(r, 0))` between | Microtask yields: order `medcpt` after about 180 ms against a 50 ms timeout. Macrotask yields: order `pubmed-fallback` | Ruled in |

**Fix in progress (2026-12-12):** Max accepted SPEC-025 amendment A2: scoring now runs in a Web Worker (`web/lib/rank/medcpt.worker.ts`), and the page only posts messages, so the `RANK_TIMEOUT_S` timer gets a turn. `web/tests/rank/medcpt-model.test.ts` holds the regression test ("a ranking whose scores arrive after the budget gives PubMed's order"), which passes on fakes. The entry stays open until a live run of the rebuilt eval site shows the fallback label on a question that goes past the budget.

## Root Cause

transformers.js ran the ONNX model with WebAssembly on the page's main thread. Each batch blocks the thread, and the `await` between batches resumes as a microtask, which runs before any timer. So the `setTimeout` in `rerankTop`'s `withTimeout` race never ran until every score was in, and the scores always won the race, however long they took.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Yield with `setTimeout(0)` between batches | Smallest change; the timer can fire between batches, but the page still freezes for a whole batch (about 19 s for 8 papers) | No: the page stays unusable while ranking |
| Run scoring in a Web Worker (SPEC-025 A2) | The main thread only passes messages, so the timer and the page stay live; needs a module worker, a message protocol, and its own fetch guard, because a worker loaded from a URL doesn't inherit the page's meta CSP | Yes: fixes the budget and the frozen page together; accepted by Max |
| Raise `RANK_TIMEOUT_S` to fit 50 papers | Hides the bug; the timer still couldn't fire, and a budget change needs a decision spec | No |

## Resolution

SPEC-025 amendment A2: scoring moved to `web/lib/rank/medcpt.worker.ts` (model library imported dynamically, only there). `web/lib/rank/medcpt-model.ts` is now the page's message client. The worker guards its own fetch (`web/lib/rank/worker-fetch.ts`: same origin or `ALLOWED_ORIGINS`, final redirect URL re-checked). When the budget runs out, the page shows PubMed's order and the worker finishes its current request. The switch is unchanged. The time budget itself (`RANK_TIMEOUT_S`, `RERANK_TOP`, `MEDCPT_MAX_TOKENS`) is a separate decision for Max.

## Verification

`cd web && npm run build:medcpt-eval && npx playwright test -c playwright.medcpt-live.config.ts`, run twice by Max after the fix (`eval/results/rank-run-2026-12-12T13-58-05Z.json` and `eval/results/rank-run-2026-12-12T16-24-04Z.json`). The second run, per question (status, papers, rankMs):

```text
Q01 ok 18 44520 | Q02 ok 1 2382 | Q03 fallback 50 - | Q04 ok 20 48420 | Q05 fallback 50 -
Q06 ok 14 34093 | Q07 fallback 47 - | Q08 fallback 50 - | Q09 fallback 50 - | Q10 ok 2 5217
copyCheck pass, blocked [], modelBytes 110334344
```

Before the fix, the same 47-to-50-paper questions showed the MedCPT order after 115 to 120 s. Now they fall back to PubMed's order at the 60-second budget. Questions under the budget still rank, at the same speed in the worker (about 2.4 s per paper).

Regression test: `web/tests/rank/medcpt-model.test.ts`, "a ranking whose scores arrive after the budget gives PubMed's order (regression: ISSUE-022)". Full suite after the fix: vitest 48 files, 1228/1228.

## Takeaways

- **Concepts:** event loop (macrotasks and microtasks), timeouts with `Promise.race`, WebAssembly on the main thread, Web Workers and CSP
- **Recognise it faster:** a timeout that never fires while CPU-heavy async work runs means the work never yields to a macrotask. Check whether the "async" work only awaits promises that are already resolved, or runs synchronously inside them.
- **Notes to review:** [SPEC-025 amendment A2](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md)
