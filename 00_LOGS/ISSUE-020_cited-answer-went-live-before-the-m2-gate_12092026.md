---
id: ISSUE-020
title: The cited answer went live on the public site before the M2 gate
created: 2026-12-09 22:58 EST
status: workaround
milestone: M2
area: build
workflow_step: ci
task: T-022
spec: SPEC-001
command: git push (main, 1194ca1..9b6ec1e), then CI run 48467822263
resolved:
commit:
pinned_by:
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

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

`<root cause>`

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `<option A>` | `<trade-off>` | `<yes or no, and why>` |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

**Workaround (in place):** the live site is back on the search-only build from `a17043b`, and `PAGES_ENABLED` is `false`, so no push deploys.

**Fix (built, not yet committed):** [SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md) (ACCEPT-SPEC-019-20261209). `SHOW_ANSWER = false` and `answerShown()` in `web/lib/config.ts`; `AnswerSlot` in `web/components/results/results-screen.tsx`; `NEXT_PUBLIC_TEST_SHOW_ANSWER=1` only in `web/scripts/build-fake-model.mjs` and `web/scripts/build-answers-eval.mjs`; a browser guard on `out/` in `web/e2e/metrics-off.spec.ts`; flag and mount guards in `web/tests/workflows.test.ts`.

**What remains before `resolved`:** commit the privacy-notice fix (rows 7 and 8), a green CI run with the `out/` guard passing, then Max turns `PAGES_ENABLED` back on.

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

`<The command that proves the fix.>` Its output:

```text
<output excerpt>
```

`<The regression test that pins it>`

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** `<concept, concept>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
