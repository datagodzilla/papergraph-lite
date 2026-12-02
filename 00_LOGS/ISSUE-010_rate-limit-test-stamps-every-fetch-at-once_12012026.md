---
id: ISSUE-010
title: The rate-limit test stamps every fetch at the same time
created: 2026-12-01 20:27 EST
status: resolved
milestone: M1
area: test
workflow_step: tests
task: T-012
spec: SPEC-001
command: npm --prefix web test -- tests/pubmed
resolved: 2026-12-01
commit:
pinned_by: web/tests/pubmed/client.test.ts
concepts:
  - fake clocks in async tests
  - rate limiting
  - mutation checks
---

# ISSUE-010: The rate-limit test stamps every fetch at the same time

While plan Task 6 was being built, the first client test run failed one spacing check. The fault was in the test's fake clock, not in the client.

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

Logged after the fix, from the Task 6 agent's report. The test expected four requests to start at least 334 ms apart. The first run after the client code was written gave "57 passed, 1 failed". In the failing test, every fetch was stamped with the same final time, as if no time had passed between requests.

## Predict First

Answer these before you scroll:

1. If a client waits between requests, but every request is recorded at the same moment, is the client wrong or the clock?
2. What does a fake `sleep` have to do for a rate-limit test to mean anything?
3. How would you prove the test can fail for the right reason?

## Explanation

The client waits by calling the `sleep` it's given and reads the time from the `now` it's given. In the first test setup, `sleep` returned at once without moving the fake time forward. So every request saw the same `now`, and the test couldn't measure any spacing.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The client doesn't space requests | First GREEN run | 1 spacing failure; all fetches had the same timestamp | ruled out: the timestamps show the clock never moved |
| 2 | The fake `sleep` doesn't move the fake time | Replace it with a virtual clock whose `run()` moves time on to the next waiting sleep | 58/58 pass | ruled in |
| 3 | The new test can fail | Set `MIN_SPACING_MS` to 0 for one run | `2 failed \| 20 passed` (spacing and 429 retry), then the value was restored | the test catches a broken limiter |

## Root Cause

A fake `sleep` that resolves at once, while the fake clock stays where it is, makes all waits invisible. A rate-limit test built on it measures nothing.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| A virtual clock that moves time on to each waiting sleep | Spacing becomes measurable and the tests stay fast | yes |
| Real timers | Slow, and the results would vary from run to run | no |
| Vitest's own fake timers | Workable, but harder to combine with the client's injected `now` and `sleep` | no |

## Resolution

The test harness in `web/tests/pubmed/client.test.ts` now uses a virtual clock. The client didn't change. The independent review of plan Task 6 confirmed the harness: time stamps are taken at fetch time, the clock moves only to a waiting sleep, and the spacing and retry tests fail when spacing breaks.

## Verification

`npm --prefix web test`, run by the build session after the fix. Its output:

```text
      Tests  179 passed (179)
```

With `MIN_SPACING_MS` set to 0, 2 tests fail, which shows the spacing test can catch a broken limiter.

`web/tests/pubmed/client.test.ts` (the spacing and 429-retry tests)

## Takeaways

- **Concepts:** fake clocks in async tests, rate limiting, mutation checks
- **Recognise it faster:** if every timestamp in a timing test is the same, check whether the fake `sleep` moves the fake time
- **Notes to review:** [ISSUE-006](ISSUE-006_upload-order-check-never-fails-first_12012026.md), the other test that could pass without checking anything
