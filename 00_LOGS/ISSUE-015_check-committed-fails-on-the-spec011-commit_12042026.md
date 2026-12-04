---
id: ISSUE-015
title: check-committed fails on the SPEC-011 commit
created: 2026-12-04 07:31 EST
status: resolved
milestone: M1
area: test
workflow_step: ci
task: T-018
spec: SPEC-011
command: make check-committed
resolved: 2026-12-04
commit: c3fc2b7
pinned_by: web/tests/workflows.test.ts
concepts:
  - pinned CI command list
  - test evidence that predates the last edit
---

# ISSUE-015: check-committed Fails on the SPEC-011 Commit

`make check-committed` fails on Max's local commit e7047ac (SPEC-011, the `SHOW_METRICS` switch), before any push.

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

Max committed the reviewed SPEC-011 change and ran `make check-committed`. The implementer had reported 652 of 652 unit tests passing, and the review had approved it, so the check was expected to pass. It failed. Max's terminal showed the end of the output only:

```text
98 passed, 3 skipped in 1.38s
check-committed: FAILED (e7047ac)
make: *** [check-committed] Error 1
```

Re-running lint, type check and unit tests on a clean copy of the same tree gave lint and type check passing, and one unit test failing:

```text
 FAIL  tests/workflows.test.ts > ci.yml web job > runs no other shell command
 Test Files  1 failed | 21 passed (22)
      Tests  1 failed | 651 passed (652)
```

The same test also fails in the working tree (`npx vitest run tests/workflows.test.ts`: 1 failed, 30 passed).

## Predict First

Answer these before you scroll:

1. The Python tests passed. Which part of `check-committed` failed, and why did the pasted output not show it?
2. A test called "runs no other shell command" reads `ci.yml`. What did SPEC-011 add to `ci.yml`?
3. The implementer reported 652 passed. How could that report and this failure both be true?

## Explanation

`tests/workflows.test.ts` pins the CI web job to an exact, ordered list of shell commands (lint, typecheck, test, build, check:css, Playwright install, e2e). Any extra command fails "runs no other shell command", on purpose: no check can be added to or slipped into CI without a test noticing.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | A file was left out of the commit | Lint, type check and unit tests on a clean copy of the reviewed tree | Lint and type check pass; 1 unit test fails | Ruled out as the only cause: the tree itself fails |
| 2 | The failure is only in the clean copy | `npx vitest run tests/workflows.test.ts` in `web/` | 1 failed, 30 passed | Ruled out: it fails in the working tree too |
| 3 | The new CI step isn't on the test's list | Compared `run:` lines in `.github/workflows/ci.yml` with the `ordered` list in `web/tests/workflows.test.ts:197` | `npm run build:metrics-on` is in CI but not on the list | Ruled in |

## Root Cause

SPEC-011 (DECISION-METRICS-E2E-SWITCHON-20261204) added a CI step, `npm run build:metrics-on`, to the web job. `tests/workflows.test.ts` lists every command the web job may run, and wasn't updated, so "runs no other shell command" fails. The implementer's "652 passed" must have come from a run before `ci.yml` was edited, and the review didn't re-run the tests.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Add `npm run build:metrics-on` to the list, between `npm run test` and `npm run build` | Follows the approved CI change; the list still rejects every other command, and the order and upload-after-every-check tests now cover the new step | Yes (Max, 2026-12-04: "Add it to the list") |
| Have `npm run e2e` build the metrics-on site itself | Leaves the test untouched, but hides a build inside a test command and slows every local e2e run | No |

## Resolution

Max chose "Just fix it" on 2026-12-04. `web/tests/workflows.test.ts` adds `"npm run build:metrics-on"` to the web job's `ordered` list, with a comment naming SPEC-011 AC6 and DECISION-METRICS-E2E-SWITCHON-20261204. It also gains one test, "builds the metrics-on test site under the repository path", which checks that step sets `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`. No assertion was removed or loosened. Commit e7047ac stays local; the fix goes in a follow-up commit.

## Verification

The new check was first run against a copy of the tree whose `ci.yml` step had no `NEXT_PUBLIC_BASE_PATH`, to see it fail:

```text
     × builds the metrics-on test site under the repository path
      Tests  1 failed | 31 passed (32)
```

Then in the real tree, from `web/`:

```text
npx vitest run tests/workflows.test.ts   Tests  32 passed (32)
npx vitest run                           Test Files  22 passed (22)   Tests  653 passed (653)
npx tsc --noEmit                         ok
npx eslint .                             ok
```

Max ran `make check-committed` on the follow-up commit c3fc2b7 in their own terminal: `check-committed: OK`. After the push, GitHub Actions run 47350059692 on c3fc2b7 passed every step of the `python` and `web` jobs, including "Unit tests", "Build the metrics-on test site", "Build under the repository path" and "Browser tests" (both Playwright projects, metrics-off and metrics-on). The run before it, 47349618202 on e7047ac, had failed at "Unit tests" ("runs no other shell command"), and its deploy job was skipped: e7047ac was first pushed on its own at 09:01 EST, before the fix was committed, so CI saw the same failure `check-committed` had caught locally. Nothing went live, because deployment isn't turned on yet. The tests that pin it are "runs no other shell command" and "builds the metrics-on test site under the repository path" in `web/tests/workflows.test.ts`.

## Takeaways

- A pinned list of CI commands is a feature, not friction: it caught an approved CI change that the test file hadn't been told about. When `ci.yml` changes, update `tests/workflows.test.ts` in the same change.
- Test evidence counts only if it was run after the last edit. "652 passed" was true when it was taken and false by the time it was reported.
- A reviewer reading a diff that touches `ci.yml` should open the tests that read `ci.yml`, not only the code the brief names.
- `make check-committed` did its job: it stopped the commit before CI did, on a clean copy of exactly what was committed.
