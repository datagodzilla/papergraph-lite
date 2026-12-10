---
id: ISSUE-020
title: The cited answer went live on the public site before the M2 gate
created: 2026-12-09 22:58 EST
status: resolved
milestone: M2
area: build
workflow_step: ci
task: T-022
spec: SPEC-001
command: git push (main, 1194ca1..9b6ec1e), then CI run 48467822263
resolved: 2026-12-10
commit:
pinned_by: web/e2e/metrics-off.spec.ts (SPEC-019 AC3), web/tests/privacy-notice.test.ts, web/tests/answer-slot.test.ts, web/tests/workflows.test.ts
concepts:
  - continuous deployment
  - feature switch
  - release gate
---

# ISSUE-020: The Cited Answer Went Live on the Public Site Before the M2 Gate

A green push to `main` deployed the opt-in cited answer (Llama-3.2-3B in the visitor's browser) to the public site while the M2 gate was still open.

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

Max pushed `main` on 2026-12-09, about 22:53 EST. The push carried 10 commits, `1194ca1` to `9b6ec1e`, which include the answer panel (`bc2ecfd`, `6d94fcc`) and the live answer eval. The expected result was CI checks on those commits, with the public site staying search-only until the M2 gate passes. SPEC-001 §6 says: "every M2 threshold to add the answer".

What happened: CI run 48467822263 passed all three jobs (python, web and deploy), and the deploy job published the build. The live page's `last-modified` header changed to 03:56:02 UTC, and its JS bundle now holds the answer model id:

```text
CI 48467822263: python success, web success, deploy success
last-modified: Thu, 10 Dec 2026 03:56:02 GMT
model id in /papergraph-lite/_next/static/chunks/35pkbfvvvrb-v.js
```

At that time the M2 gate stood at 3 of 10 answered in the latest live eval (needed: 7 of 10 on two runs), and Max hadn't reviewed any answer.

## Predict First

Answer these before you scroll:

1. Which two settings together decide whether a pushed feature reaches visitors?
2. M1 kept metrics off the public site while they failed their gate. What did M1 use for that, and does the answer panel have the same thing?
3. What are two ways to take the answer off the live site, and which one also stops the next push from putting it back?

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

Two things decide whether a pushed feature reaches visitors: whether the deploy job runs (the repository variable `PAGES_ENABLED`, `.github/workflows/ci.yml:85`), and whether the build that job uploads (`web/out`) contains the feature. Deploys were on, so everything that passed CI went live. Unlike metrics, the answer has nothing in the build that keeps it out of `web/out`.

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The deployed build has no switch for the answer, unlike metrics | Read `web/components/results/results-screen.tsx:190` and `web/lib/config.ts` | `<AnswerPanel>` is mounted with no condition. `config.ts` has `SHOW_METRICS` with `metricsShown()` (SPEC-011 D3), but nothing for the answer | Ruled in |
| 2 | CI would have caught an answer in the deployed build | Read `.github/workflows/ci.yml` and `web/playwright.config.ts` | The answer specs run only on `out-fake-model/` (project `fake-model`); no test looks for the absence of the answer in `out/`. The `metrics-off` project guards metrics only | Ruled out: nothing checks it |
| 3 | A switch keeps the answer out without stopping M2 work | Drafted [SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md) on the SPEC-011 pattern: `SHOW_ANSWER = false`, test flag for the fake-model and answer-eval builds, CI guard on `out/` | Proposed; waiting on Max's acceptance before tests and code | Pending |
| 4 | Built test-first, SPEC-019 accepted by Max (ACCEPT-SPEC-019-20261209) | Wrote AC1 to AC5 tests (`web/tests/config.test.ts`, `web/tests/answer-slot.test.ts`, `web/tests/workflows.test.ts`, `web/e2e/metrics-off.spec.ts`); saw 7 unit tests fail for the missing switch; then added `SHOW_ANSWER` and `answerShown()` to `config.ts`, `AnswerSlot` to `results-screen.tsx`, and the test flag to the fake-model and answer-eval build scripts | vitest 1067 of 1067 passed, tsc and eslint clean. `next build` and Playwright can't run in the agent sandbox (port binding blocked), so the `out/` browser guard runs first in Max's terminal or CI | In, pending review and the browser run |
| 5 | Rolling back to the search-only build removes the answer from the live site | Max re-ran CI run 48209810031 (`a17043b`): attempt 2 deployed, then Max set `PAGES_ENABLED` to `false` (attempt 3's deploy job skips). Checked by the M0/M1 session: live `last-modified` and the JS chunks | `last-modified: Thu, 10 Dec 2026 04:01:39 GMT` (was 03:56:02). None of the 9 live JS chunks contains the answer model id; before, `35pkbfvvvrb-v.js` did | Workaround in place |
| 6 | The SPEC-019 review findings close the remaining gaps | Independent review of the SPEC-019 diff: APPROVED, no Critical or Important. Added the Minor fixes: a source check that `results-screen.tsx` mounts `<AnswerPanel>` only through `AnswerSlot`, a scan of every `web/scripts/*` file and `package.json` script for the flag, and the corrected build line in `playwright.answers-live.config.ts` | vitest 1068 of 1068, tsc and eslint clean. Parked: the panel's code is still in the public bundle, inert (the switch is a runtime call) | In; browser guard still unrun |
| 7 | The SPEC-019 browser guard passes on the first CI run of `out/` | CI run 48473857266 (`09f3691`, the first run of `add75fa`); Max pasted `gh run view --log-failed` | 1 failed, 51 passed. `[metrics-off] e2e/metrics-off.spec.ts:135`: lines 139 and 140 passed (no answer region, no answer button), line 141 failed: `getByText('Built with Llama')` expected 0, received 1, on both tries. Source: `web/components/privacy-notice.tsx`, whose model-download paragraph ignored the switch | Ruled out: the guard caught a real gap. The code, not the test, broke SPEC-019 D3 |
| 8 | Showing the notice's model paragraph only when the answer is shown closes the gap | Test first in `web/tests/privacy-notice.test.ts` (answer off: no model paragraph, no model host, PubMed and iCite text kept); saw it fail (`expected ... not to contain 'Built with Llama'`); then wrapped the paragraph in `answerShown()`. The four tests of that paragraph cover the answer-on builds, so they now set the test flag, with their assertions unchanged | vitest 1074 of 1074, tsc and eslint clean. Needs a new CI run for the browser guard | In, pending CI |
| 9 | The fix passes CI, and re-running a run is a safe way to deploy | CI run 48475236216 (`c17830e`, the privacy-notice fix): python and web passed, deploy skipped. Meanwhile run 48467822263 (`9b6ec1e`, the build with the answer always shown) was re-run as attempt 2; Max cancelled it. Checked the run's jobs and the live page | 48475236216 green, including the `out/` browser guard. Attempt 2 of 48467822263: `web` and `deploy` cancelled at 04:56:13Z, so nothing deployed. Live `last-modified` still `Thu, 10 Dec 2026 04:01:39 GMT`; live HTML has no "Built with Llama". Lesson: a re-run deploys whatever commit that run was on, so re-run only the run on the commit you mean to ship | Fix ruled in; deploy pending |

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

Nothing in the build kept an unfinished feature out of the deployed `web/out`. `results-screen.tsx` mounted `<AnswerPanel>` in every build and the privacy notice always described the model download, while the only gate on publishing was the repository variable `PAGES_ENABLED`, which was on. No CI test looked at the deployed build for the answer, so a green run on `main` published it.

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| A build-time switch `SHOW_ANSWER = false`, as SPEC-011 did for metrics, with a browser guard on `out/` | One place to turn the answer on, with evidence; M2 work stays on `main`; a pattern Max already uses | Yes ([SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md), accepted by Max) |
| Keep `PAGES_ENABLED` off until M2 passes | No code, but search fixes can't ship, and it relies on a setting no test checks | No |
| Build M2 on a long-lived branch | No switch, but the next merge risks the same leak | No |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

**Workaround (first):** Max re-ran the search-only build from `a17043b` and set `PAGES_ENABLED` to `false`.

**Fix:** [SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md) (ACCEPT-SPEC-019-20261209). `SHOW_ANSWER = false` and `answerShown()` in `web/lib/config.ts`; `AnswerSlot` in `web/components/results/results-screen.tsx`; `NEXT_PUBLIC_TEST_SHOW_ANSWER=1` only in `web/scripts/build-fake-model.mjs` and `web/scripts/build-answers-eval.mjs`; a browser guard on `out/` in `web/e2e/metrics-off.spec.ts`; flag and mount guards in `web/tests/workflows.test.ts`.

The first CI run of the guard (48473857266) caught the privacy notice's model paragraph, so `web/components/privacy-notice.tsx` now shows that paragraph only when `answerShown()` is true (rows 7 and 8). CI run 48475236216 passed, Max set `PAGES_ENABLED` to `true` and re-ran it, and Pages deployed `c17830e`. Turning the answer on later needs the decision row SPEC-019 D1 names.

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

GitHub's deployments API for the `github-pages` environment, the CI run's jobs, and the live page, checked on 2026-12-10 after the re-run:

```text
deployments: c17830e 2026-12-10T04:59:18Z main   (before it: a17043b 04:01:32Z, 9b6ec1e 03:55:55Z)
run 48475236216 (c17830e): python success, web success (Browser tests passed, incl. SPEC-019 AC3)
live page last-modified: Thu, 10 Dec 2026 04:59:26 GMT
live HTML: "Built with Llama" 0, "short answer" 0, "Hugging Face" 0, "sent to PubMed" 1
```

Pinned by `web/e2e/metrics-off.spec.ts` ("SPEC-019 AC3: the deployed build shows no answer panel or answer button", run by CI against `out/` before the deploy job), `web/tests/privacy-notice.test.ts` (notice with the answer off), `web/tests/answer-slot.test.ts` and `web/tests/workflows.test.ts` (only the two answer test builds set the flag).

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** continuous deployment (a green run on `main` is a release), feature switches (build-time flags inlined by Next.js), release gates (SPEC-001 §6), testing what ships (a guard that runs against the deployed `out/`).
- **Recognise it faster:** a feature with its own gate but no switch, and deploys on. Ask "what in `out/` keeps this off?" before pushing. A re-run deploys the commit that run was on: run 48467822263 (`9b6ec1e`) was re-run by mistake and cancelled before it deployed (row 9).
- **Notes to review:** [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) (the metrics switch this copies) and [SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md).
