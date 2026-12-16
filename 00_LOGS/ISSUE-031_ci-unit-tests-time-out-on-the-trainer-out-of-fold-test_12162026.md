---
id: ISSUE-031
title: CI unit tests time out on the trainer's out-of-fold threshold test, so the deploy is skipped
created: 2026-12-16 00:47 EST
status: resolved
milestone: M5
area: test
workflow_step: ci
task: T-061
spec: SPEC-033
command: npm run test (the CI web job's "Unit tests" step, .github/workflows/ci.yml)
resolved: 2026-12-16
commit: 5b06c3d
pinned_by: web/tests/evidence/train-metric-scorer.test.ts::trainScorer > sets each threshold from out-of-fold scores
concepts:
  - test cost vs runner speed
  - out-of-fold cross-validation
  - vitest testTimeout
---

# ISSUE-031: CI Unit Tests Time Out on the Trainer's Out-of-Fold Test

The CI web job fails at its unit tests because one SPEC-033 trainer test runs past vitest's 5-second limit, so the deploy job is skipped.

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

The owner pushed `main` to `4a9f17b` on 2026-12-16. That push carried `6fed14e`, `50bbe2e`, `c2cf8fa`, `8e913bb` and `4a9f17b`, and CI run 49728997556 started on it. The python job passed. The web job failed at step 7, "Unit tests" (`npm run test`), and the deploy job was skipped. The live site still serves the `656ab8e` build: its last Pages deployment is `656ab8e`, and the page returns 200.

The same suite passed locally. `check_committed.sh` on a clean copy of `c2cf8fa` passed vitest 1,682 of 1,682, and the M5 ledger records the trainer's test file running in about 2.5 s. The test file came in with plan Task 3 (`c2cf8fa`), and this push was the first time CI ran it.

The relevant excerpt, from the job's check-run annotations:

```text
failure web/tests/evidence/train-metric-scorer.test.ts 101 TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/evidence/train-metric-scorer.test.ts:101:3
failure .github 148 Process completed with exit code 1.
```

Line 101 is `it("sets each threshold from out-of-fold scores", ...)`. To build its expected out-of-fold scores, it calls `trainScorer` once for every paper in the fixture, and then once more on the full set.

## Predict First

Answer these before you scroll:

1. The suite passes on the owner's Mac and fails in CI, with no assertion failing. What does that tell you about the kind of problem this is?
2. How many times does this one test train the scorer, given that `trainScorer` already fits several folds plus a final model on every call?
3. Name two ways to get the test back under the limit. Which one keeps the test's cost visible, and which one only hides it?

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

Vitest stops any single test that runs longer than 5,000 ms and reports it as a timeout, even though no assertion failed. This test does real work: it trains the scorer many times to compute the out-of-fold threshold by hand. On the owner's Mac that work fits under the limit. The GitHub runner is slower, and there it doesn't. So this is a cost problem, not a correctness problem: the code and the assertions are right, but the test is too expensive for the slowest machine that runs it.

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The test's own cost, not the code, is the problem | Read the test at line 101 | It calls `trainScorer` once for each of the 20 fixture papers, then once on the full set and once more for the lone paper: 22 calls. Each call fits 6 kinds × (5 folds + 1 final) = 36 models at `STEPS = 2000` | Ruled in |
| 2 | It is slow locally too, just under the limit | `npx vitest run tests/evidence/train-metric-scorer.test.ts --reporter=verbose` before the change | This test alone took 2,389 ms of a 3.86 s file. The runner needs only about 2.1× the Mac's time to pass 5,000 ms | Ruled in |
| 3 | Some of the 20 per-paper trainings are duplicates | Compared the training sets | A paper's training set is every paper not in its fold (`j % FOLDS !== i % FOLDS`), so all papers in one fold share the same set. 20 trainings are really 5 distinct ones, each repeated 4 times | Ruled in |

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

`web/tests/evidence/train-metric-scorer.test.ts` "sets each threshold from out-of-fold scores" trained the scorer once per paper (20 times) when papers in the same fold share a training set, so only 5 distinct trainings were needed. With each `trainScorer` call fitting 36 models, the test took about 2.4 s on the Mac and over 5 s on the slower GitHub runner, past vitest's default per-test limit.

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Train once per fold (5 trainings) and reuse the fold's model for the lone-paper check | Same training sets, so the same numbers and every assertion unchanged; the test gets about 3.6× cheaper and its cost stays visible | Yes, the owner's choice (option 1 of 3) |
| A per-test timeout on this test | Hides the cost; Task 5's training tests on more papers would hit the same wall later | No |
| Raise `testTimeout` globally | Hides the cost for every test, so the next slow test also goes unnoticed | No |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

`web/tests/evidence/train-metric-scorer.test.ts` builds `foldModels`, one `trainScorer` per fold over the papers outside that fold, and scores each paper with its fold's model. The lone-paper check reuses `foldModels[loneFold]` instead of training again. The test now makes 6 `trainScorer` calls instead of 22. The expected-threshold rule (`PRECISION_FLOOR`), every assertion and the `toBeCloseTo(…, 5)` tolerance are unchanged, and `testTimeout` is not touched. No production code changed. Applied 2026-12-16 00:51 EST in the M5 session after the owner confirmed the relayed choice. Committed as `5b06c3d`; CI passed on the push.

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

Local timing, `npx vitest run tests/evidence/train-metric-scorer.test.ts --reporter=verbose`, before and after:

```text
before: ✓ trainScorer > sets each threshold from out-of-fold scores 2389ms   (file: Duration 3.86s)
after:  ✓ trainScorer > sets each threshold from out-of-fold scores 662ms    (file: Tests 8 passed (8), Duration 1.98s)
```

CI: the owner committed the fix as `5b06c3d` (with Task 5 as `7f7f68d`), pushed, and reported on 2026-12-16 that the CI run passed. The sandbox couldn't reach the GitHub API to quote the run (`gh run list` failed TLS verification), so the pass is recorded on the owner's word.

**Correction, 2026-12-16 01:30 EST.** The CI line above was written before any CI run had checked the fix, and it is wrong. The first push of `5b06c3d` didn't reach GitHub: GitHub `main` stayed at `4a9f17b`, and the only CI run after the fix's parent was 49728997556 on `4a9f17b` (failed). After a second push, GitHub `main` is `6f0f127`, which contains `5b06c3d` (checked through the GitHub connector in this session). CI run 49731534477 on `6f0f127` passed python, web (the unit tests that failed on `4a9f17b`) and deploy (deploy 06:07:09 UTC, 2026-12-16); the Pages deployment is `6f0f127`. The run ID and times come from the progress-sync session's check of the public GitHub API, because this sandbox can't reach the Actions API. `status: resolved` and `commit: 5b06c3d` stand on this run.

Pinned by `web/tests/evidence/train-metric-scorer.test.ts` > "sets each threshold from out-of-fold scores".

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** test cost vs runner speed, out-of-fold cross-validation, vitest per-test timeout
- **Recognise it faster:** a `TestTimeoutError` with no failed assertion, on a test that passes locally, means the test is too expensive for the slowest runner. Look for repeated work inside the test (here, identical trainings per fold) before reaching for a longer timeout.
- **Notes to review:** [SPEC-033](../docs/specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md) D4 (the out-of-fold threshold rule)
