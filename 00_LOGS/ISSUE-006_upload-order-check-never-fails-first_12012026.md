---
id: ISSUE-006
title: The upload-order check never gets to fail first
created: 2026-12-01 09:19 EST
status: workaround
milestone: M0
area: test
workflow_step: tests
task: T-004
spec: SPEC-002
command: npm --prefix web test -- tests/workflows.test.ts
resolved:
commit:
pinned_by:
concepts:
  - several assertions in one test
  - seeing each check fail first
---

# ISSUE-006: The upload-order check never gets to fail first

In the first failing run, one combined test stopped before it reached its upload-order check.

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

Logged after the fix, from the Task 2 report. The controller session didn't see the first failing run. Every check was expected to fail against the wrong-value stub. The report says:

```text
First red run: the combined upload test hid the order check (see RED).
```

## Predict First

Answer these before you scroll:

1. What happens to later checks in a test when an earlier one fails?
2. Why does that matter when each check must fail first?
3. How could the test be changed without removing a check?

## Explanation

A test stops at its first failed check. The order check came later in the same test, so nothing showed that it could fail.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | An earlier check in the same test hid the order check | Split the test in two and run it against the stub again | Both new tests failed, each on its own check | Ruled in |

## Root Cause

One test checked both the upload path and its position, and the path check failed first.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Split the test | Keeps both checks, and each one fails first | Yes |
| Fix the path in the stub | The order check would run, but the path check wouldn't fail first | No |

## Resolution

Split the test in `web/tests/workflows.test.ts`. The Task 2 review then found other checks with the same problem. The first fix round moved each one into its own test. The follow-up review found all its findings fixed. **Still to do:** nothing checks automatically that each new check can fail, so this entry stays at `workaround`.

## Verification

The report shows this failure for the order check against the stub:

```text
AssertionError: expected 1 to be greater than 10
```

Against the real workflow, the report shows `Tests  15 passed (15)`. That was the first version of the test. After the fix round, the saved output of a new fault check, which moved the upload before the browser tests, shows `AssertionError: expected 9 to be greater than 10`. That isn't the original failing-first run. On the real project, the controller session's full run shows `Tests  47 passed (47)`, including this test file. Nothing pins the way the tests are split, so `pinned_by` is empty.

## Takeaways

- **Concepts:** one check per test, failing first
- **Recognise it faster:** if a combined test fails, ask which of its checks never ran
- **Notes to review:** none yet
