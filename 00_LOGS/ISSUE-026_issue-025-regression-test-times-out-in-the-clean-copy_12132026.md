---
id: ISSUE-026
title: The ISSUE-025 regression test times out in the clean copy
created: 2026-12-13 16:49 EST
status: resolved
milestone: M4
area: test
workflow_step: tests
task: T-041
spec: SPEC-029
command: .venv/bin/python -m pytest -q tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression
resolved: 2026-12-13
commit: e12d049
pinned_by: tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression
concepts:
  - timing-dependent tests
  - regression tests that replay an old commit
---

# ISSUE-026: The ISSUE-025 Regression Test Times Out in the Clean Copy

The pytest regression test that pins ISSUE-025 fails because one vitest test, run inside the clean copy of commit `322dc14`, passes its 5-second limit.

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

During the 16:46 progress sync at `09eff64`, the full pytest run (`.venv/bin/python -m pytest -q`) was expected to pass as it did at 10:47 (156 passed, 1 skipped). It reported 1 failed, 155 passed, 1 skipped, 1 deselected in 105.17 s. The failing test is `tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression`, which runs `scripts/check_committed.sh 322dc14`. Inside that copy, vitest at `322dc14` failed one test. Run alone at 16:49, the pytest test failed the same way (1 failed in 17.24 s), with a load average of 43.55 / 19.98 / 11.31. Here's the relevant excerpt:

```text
check-committed: checking 322dc14 (322dc14) in a clean copy
 ❯ tests/admin/results.test.ts (18 tests | 1 failed) 5439ms
     × reads every committed eval/results file 5295ms
 FAIL  tests/admin/results.test.ts > committed eval/results > reads every committed eval/results file
TestTimeoutError: Test timed out in 5000ms.
check-committed: FAILED (322dc14)
```

The same test file took 2.70 s on 2026-12-13 before the I1 fix (`c357e21`) batched the git lookups; the 1,497 vitest tests at HEAD pass.

## Predict First

Answer these before you scroll:

1. The failing vitest test belongs to commit `322dc14`, not to HEAD. Why would code that hasn't changed get slower?
2. Is this a fault in the product, in the test, or in the machine? What single check would tell them apart?
3. Should a regression test depend on how fast an old commit's code runs?

## Explanation

The regression test doesn't test today's code. It runs the whole suite of an old commit, `322dc14`, inside the guard's clean copy, to prove that tests which ask git for history can run there. One of that commit's tests reads every file in `eval/results/` and asks git, once per file, which commit added it. Vitest stops any test that runs longer than 5 seconds, so the regression test now depends on how fast an old, since-replaced piece of code runs on this machine.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | Machine load: the load average was 43.55 at 16:49 while another session ran its own checks | Re-ran the test alone at 17:06 with a load average of 4.99 / 5.31 / 6.78 | Still failed: 1 failed in 17.79 s; `results.test.ts` took 5,610 ms and `reads every committed eval/results file` 5,449 ms | Ruled out as the only cause: it fails at normal load, a little slower than at high load |
| 2 | Git itself got slow in the shared clone (alternates, more objects) | Timed the same 56 `git log --diff-filter=A --format=%h -1 -- <file>` calls from the shell, in a fresh shared clone at `322dc14` and in the main repository | 0.13 s in the clone, 0.09 s in the main repository | Ruled out: git answers fast |
| 3 | The cost is starting 56 git processes from Node, one at a time, made worse by the full suite running in parallel | Ran `npx vitest run tests/admin/results.test.ts` alone in the clone at `322dc14` | The test took 2,772 ms alone (2.70 s earlier today); in the guard's full run of 62 files it took 5,064 to 5,449 ms | Ruled in: about 50 ms per `execFileSync` spawn, doubled under a parallel suite, puts it over 5,000 ms |
| 4 | A later commit with the batched lookup still proves the ISSUE-025 fix | Ran the pre-fix guard (`git show fc84cb8^:scripts/check_committed.sh`, the `git archive` copy) on `c357e21` in a scratch clone | Exit 1: `fatal: not a git repository`, 2 failed test files of 62 | Ruled in: `c357e21` still catches ISSUE-025 |

## Root Cause

At `322dc14` the admin loader (`web/lib/admin/git.ts`) runs one `git log` per committed results file through `execFileSync`. With 56 files that costs about 2.7 s alone and over 5 s when vitest runs the full 62-file suite in parallel, past vitest's default 5,000 ms test timeout. The regression test pinned that commit, so it tested the old code's speed as well as the guard. The I1 fix (`c357e21`) replaced the per-file calls with one batched `git log`, but the pin still pointed at the slow commit.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Pin the regression test to `c357e21`, the first commit with the batched lookup and the same two git-reading admin tests | Keeps the same assertions (no "not a git repository", exit 0); the pre-fix guard still fails on it (Approach step 4) | Yes: removes the timing dependence without loosening anything |
| Raise vitest's timeout for that test | Can't be done: the test lives in an old commit, and raising a timeout would loosen a test | No |
| Skip or mark the test slow | Loses the ISSUE-025 guard on the usual pytest run | No: never skip or weaken a test |

## Resolution

`tests/test_check_committed.py`: `ADMIN_GIT` now names `c357e21` instead of `322dc14`, with a comment saying why, and the skip reason names the new commit. No product code changed; the guard script is unchanged.

## Verification

`.venv/bin/python -m pytest -q tests/test_check_committed.py`, then the full suite, at 17:10 EST with a load average of about 6. Their output:

```text
6 passed in 99.41s (0:01:39)
156 passed, 1 skipped, 1 deselected in 100.49s (0:01:40)
```

The regression test that pins it: `tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression`

## Takeaways

- **Concepts:** timing-dependent tests; a regression test that replays an old commit inherits that commit's speed; process spawn cost under a parallel test runner.
- **Recognise it faster:** `TestTimeoutError` inside `check-committed: checking <old ref>` while HEAD's own suite is green means the old commit, not the guard, is slow. Time the test alone before blaming load.
- **Notes to review:** [ISSUE-025](ISSUE-025_check-committed-fails-two-admin-tests-not-a-git-repository_12132026.md) for why the guard needs the git history; I1 in the M4 final review for the batched lookup.
