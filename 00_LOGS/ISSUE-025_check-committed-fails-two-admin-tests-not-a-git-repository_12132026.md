---
id: ISSUE-025
title: check-committed fails two admin tests with "not a git repository"
created: 2026-12-13 10:39 EST
status: resolved
milestone: M4
area: test
workflow_step: ci
task: T-041
spec: SPEC-029
command: bash scripts/check_committed.sh
resolved: 2026-12-13
commit: fc84cb8
pinned_by: tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression
concepts:
  - git archive versus a checkout
  - test environment parity with CI
---

# ISSUE-025: check-committed Fails Two Admin Tests With "Not a Git Repository"

`make check-committed`, the pre-push guard, reads FAILED because two M4 admin tests can't run git inside its clean copy, while the same tests pass in the working tree.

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

<!-- What was run, what was expected, what happened. Then only the part of the raw error
     that matters, with paths relative to the repo root. -->

I ran `bash scripts/check_committed.sh` during the progress sync at `b907a46` and again at `322dc14`, and expected `check-committed: OK`. Both runs ended `check-committed: FAILED`. Vitest failed 2 of 1,422 tests at `322dc14` (2 of 1,402 at `b907a46`), in `tests/admin/deploys.test.ts` and `tests/admin/results.test.ts`. Pytest passed (152 passed, 4 skipped). Here's the relevant excerpt from the `322dc14` run:

```text
check-committed: checking HEAD (322dc14) in a clean copy
 FAIL  tests/admin/deploys.test.ts > loadDeploys > every committed deploy commit exists in git
Error: Command failed: git cat-file -t 6429b73
fatal: not a git repository (or any of the parent directories): .git
 FAIL  tests/admin/results.test.ts > committed eval/results > reads every committed eval/results file
Error: Command failed: git log --diff-filter=A --format=%h -1 -- <clean copy>/eval/results/answers-summary-2026-12-09T19-30-03Z.json
fatal: not a git repository (or any of the parent directories): .git
      Tests  2 failed | 1420 passed (1422)
check-committed: FAILED (322dc14)
```

## Predict First

<!-- Two or three questions for the owner to answer before reading further. Write them when the
     issue is opened, before the cause is known. -->

Answer these before you scroll:

1. What is git telling you with "not a git repository", and which directory was it run from?
2. The same two tests pass in the working tree. What does the guard's clean copy have, or lack, that the working tree doesn't?
3. Would CI fail the same way? What in `.github/workflows/ci.yml` decides that?

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

Git looks for a `.git` folder in the directory it runs from and in every parent. "Not a git repository" means it found none. The two tests ask real git about history: does the commit named in `eval/deploys.json` exist, and which commit added each `eval/results` file. So they need a repository, not only the files.

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The failure belonged to the uncommitted M4 Task 5 files at `b907a46` | Re-ran `bash scripts/check_committed.sh` after Task 5 was committed as `322dc14` | The same two tests fail with the same error | Ruled out |
| 2 | The tests run git somewhere without a repository | Read `web/lib/admin/git.ts` | `realGitExec` runs `git` with `cwd` set to the repository root, worked out from the file's own location, three folders up from `web/lib/admin/` | Ruled in: inside the guard that root is the clean copy |
| 3 | The clean copy has no `.git` | Read `scripts/check_committed.sh` | The copy is made with `git archive "$REF" \| tar -x`, which exports files only, never `.git` | Ruled in |
| 4 | CI fails the same way | Read `.github/workflows/ci.yml` | The web job checks out with `fetch-depth: 0` (added in `d3f1336` for SPEC-029 D11), so CI has the full history. CI runs were not checked in this session | Probably ruled out; not verified |
| 5 | CI really passes these tests | Read CI runs 49127819282 (`b907a46`) and 49129556076 (`322dc14`) through the GitHub API | Both passed the web job's unit tests | Ruled out: the failure is the guard's copy only |
| 6 | A clone at REF gives the copy the same files as the archive, plus history | Checked for `.gitattributes` (`export-ignore` would make `git archive` drop files a clone keeps) | No `.gitattributes`; the committed tree is identical either way | Ruled in: a clone is a safe swap |

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

`scripts/check_committed.sh` built its clean copy with `git archive "$REF" | tar -x`, which exports the committed files without `.git`. Two admin tests (`web/tests/admin/deploys.test.ts`, `web/tests/admin/results.test.ts`) run real `git` from the repository root that `realGitExec` works out from its own file location, which inside the guard is the copy. With no `.git` there or in any parent, git stops with "not a git repository". CI has the history because its checkout uses `fetch-depth: 0` (SPEC-029 D11).

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Make the copy a shared clone at REF (`git clone --shared --no-checkout`, then `checkout --detach`) | Same committed files as the archive (no `.gitattributes`), full history like CI, and nothing written back to the source repository (it only reads the objects through an alternates file) | Yes: matches CI, keeps the tests as they are |
| `git worktree add` | Also has history, but writes into the source `.git/worktrees` (the guard promises to be read-only), and the Claude Code sandbox blocks that folder | No |
| Skip the two tests when there is no `.git` | Hides the failure, and the tests would never run in the pre-push guard | No: weakens a test, which the project rules forbid |
| Inject a fake git in those tests | The fake-git cases already exist; the real-history tests are the ones that prove D11 against committed files | No: removes the real check |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

`scripts/check_committed.sh`: the copy is now made with `git clone --quiet --shared --no-checkout "$ROOT" "$COPY"` and `git -C "$COPY" checkout --quiet --detach "$FULL_SHA"` instead of `git archive | tar`. The ref is resolved to its full hash first, and the header's Limits note says why the copy keeps history. The other session's regression test in `tests/test_check_committed.py` pins it. No spec or decision needed: the guard's purpose (check exactly what's committed) is unchanged. Task: SPEC-029 M4.

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

`bash scripts/check_committed.sh` on HEAD (`322dc14`), run after the fix. Its output:

```text
check-committed: checking HEAD (322dc14) in a clean copy
 Test Files  62 passed (62)
      Tests  1422 passed (1422)
152 passed, 4 skipped, 1 deselected in 1.39s
check-committed: OK (322dc14)
```

The regression test failed before the fix (`E   fatal: not a git repository (or any of the parent directories): .git`) and passes after it: `tests/test_check_committed.py`: 6 passed. Full pytest from the project root: 156 passed, 1 skipped, 1 deselected. `.git/objects/info/` in the source repository was unchanged (dated 2026-12-01), so the shared clone wrote nothing back.

Pinned by `tests/test_check_committed.py::test_tests_that_read_git_history_pass_in_the_clean_copy_regression`.

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** `git archive` exports a tree, not a repository; a shared clone (`--shared`) borrows the source's objects read-only; test environment parity with CI (`fetch-depth: 0`).
- **Recognise it faster:** a test that passes in the working tree and in CI but fails only in the pre-push guard points at what the guard's copy lacks. "Not a git repository" means the copy has no `.git`.
- **Notes to review:** SPEC-029 D11 (`docs/specs/SPEC-029-admin-page-from-committed-results.md`) and ISSUE-015, an earlier `check-committed` difference from CI.
