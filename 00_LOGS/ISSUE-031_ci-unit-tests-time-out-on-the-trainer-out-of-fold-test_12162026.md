---
id: ISSUE-031
title: CI unit tests time out on the trainer's out-of-fold threshold test, so the deploy is skipped
created: 2026-12-16 00:47 EST
status: open
milestone: M5
area: test
workflow_step: ci
task: T-061
spec: SPEC-033
command: npm run test (the CI web job's "Unit tests" step, .github/workflows/ci.yml)
resolved:
commit:
pinned_by:
concepts:
  - <concept>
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

`<explanation>`

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | `<hypothesis>` | `<command or inspection>` | `<result>` | `<ruled in or ruled out>` |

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

`<what changed, and the task, decision or SPEC-NNN it led to>`

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

`<The command that proves the fix.>` Its output:

```text
<output excerpt>
```

`<The regression test that pins it: tests/test_<module>.py::<test>>`

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** `<concept, concept>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
