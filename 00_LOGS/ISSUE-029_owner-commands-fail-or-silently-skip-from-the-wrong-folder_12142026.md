---
id: ISSUE-029
title: Commands given to the owner fail, or silently skip, when run from the wrong folder
created: 2026-12-14 21:06 EST
status: workaround
milestone: M5
area: tooling
workflow_step: environment
task: T-055
spec: SPEC-031
command: METRICS_SET=dev1 npx playwright test -c playwright.metrics-live.config.ts
resolved:
commit:
pinned_by:
concepts:
  - working directory
  - npx package resolution
  - shell && chains
  - multi-line paste
---

# ISSUE-029: Commands Given to the Owner Fail, or Silently Skip, When Run from the Wrong Folder

`Commands handed to the owner during the M5 build ran in a folder other than the one they were written for, so they failed or never ran, and several needed a second attempt.`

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

On 2026-12-14, five commands handed to the owner needed a second attempt:

- **The test-set picker:** stopped with `ERR_MODULE_NOT_FOUND` for `tsx`.
- **Three commits (plan Tasks 4, 5 and 6):** each was reported as done, but HEAD didn't move and the files stayed uncommitted. For the Task 6 commit, `git reflog` showed no commit attempt at all, and nothing was staged.
- **The first live metric run:** stopped before it started.

The first live run was expected to open Chrome and write `eval/results/metrics-found-dev1-<stamp>.json`. Instead, `npx` installed a separate Playwright and stopped before any test ran. Here's the relevant excerpt:

```text
Need to install the following packages:
playwright@1.66.0
Ok to proceed? (y) y

Error: <repo root>/playwright.metrics-live.config.ts does not exist
    at resolveConfigFile2 (~/.npm/_npx/.../playwright/lib/common/index.js:1624:11)
```

## Predict First

Answer these before you scroll:

1. `Why would npx offer to install Playwright when the project already has it?`
2. `If git add fails inside "git add ... && git commit ...", what does the commit do, and what does git reflog show?`
3. `What could a command do so it works whatever folder the terminal is in?`

## Explanation

Each command in this project is written for one folder. Node tools (`tsx`, the pinned Playwright, `vitest`) are installed in `web/node_modules`, so a command run from the repo root either can't find them or, through `npx`, fetches a different copy. Git paths such as `web/lib/config.ts` are written from the repo root, so from `web/` `git add` finds nothing, and in `git add ... && git commit ...` the `&&` then stops the commit before it runs. A terminal that is still running a long command (a live Playwright eval takes many minutes) doesn't run what is typed next until that command ends, so a commit typed there never happens while the run is going. In every case nothing reaches git, which is why `git reflog` showed no attempt.

*Update 2026-12-17:* the same symptom came back with a command that already started with a `cd` to the full repo path and was run in a second tab, so neither earlier cause fits. The commit command for the 12172026 progress sync was reported pushed twice. Both times HEAD and GitHub `main` stayed at `d01819f`, all 15 files stayed unstaged, and `.git/index` was last written at 19:16:51 EST, the time of the `d01819f` commit. So `git add` never ran in this repository. Unlike the earlier commands, this one carried a commit message of 11 lines inside double quotes. A likely explanation, not confirmed because the terminal output wasn't seen: the pasted lines didn't run as one command. Either the shell was left waiting at a `dquote>` continuation prompt, or the editor's multi-line paste confirmation was never accepted. The same command on one line, with the message in a file (`git commit -F <message file>`), landed first time.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | `The Task 6 commit was refused (a hook or a lock)` | `git diff --cached --stat; ls .git/index.lock; ls .git/hooks; git reflog -5` | `Nothing staged, no lock, no active hooks, and no Task 6 commit entry in the reflog` | `ruled out: the commit never ran here` |
| 2 | `The live run stopped because the config wasn't found` | `The owner's pasted output` | `npx looked for the config at the repo root and installed playwright@1.66.0, so the terminal was at the repo root, not in web/` | `ruled in for the live run` |
| 3 | `A command prefixed with cd "$(git rev-parse --show-toplevel)" always runs at the root` | `The waiting-text commit (plan Task 7W), given with that prefix while a live dev run was still going; then git status and git reflog -3` | `Reported committed, but HEAD stayed at cbb8be6, the reflog showed no commit attempt, and the files were unstaged` | `ruled in: run again in a second tab, the same command landed as 45c7106` |
| 4 | `On 2026-12-17 the sync commit failed again from the wrong folder or a busy tab` | `After each "pushed": git log --oneline -2; git status --short; git ls-remote origin refs/heads/main; ls .git/index.lock; ls .git/hooks; the .git/index modification time; tail of .git/logs/HEAD` | `Twice: HEAD and main at d01819f, 15 files unstaged, no lock, no active hooks, .git/index last written 19:16:51 (the d01819f commit), no new reflog entry. The command started with a cd to the full repo path and ran in a second tab` | `ruled out: folder and busy tab don't explain it; the 11-line quoted message is the remaining suspect (unconfirmed)` |
| 5 | `A one-line command avoids the multi-line paste` | `The same git add, then git commit -F with the message in a file outside the repository, then the push and git log --oneline -2; checked here with git log and git ls-remote` | `45112c9 committed and on GitHub main on the first try; CI run 50192907245 passed and deployed` | `ruled in as a workaround` |

## Root Cause

Commands were handed over without saying where they run, and they ran in a terminal that was either in another folder (the picker and the live run in the repo root; the commits in `web/` after a browser-test run) or still busy with a long live run (the waiting-text commit). The `&&` chains then stopped silently, so no error pointed at the folder.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Start every handed-over command with `cd "$(git rev-parse --show-toplevel)"` (or `.../web`), and run commits in a terminal tab that isn't running anything | Longer commands; works from any folder and never interrupts a run | yes: it fixes both causes without changing the project |
| Add a `make commit-<task>` or script per task | One more file per task, and still depends on the terminal's folder unless it `cd`s itself | no: more moving parts for the same effect |
| Have Claude run git | Breaks the project rule that Max runs every git command | no |

## Resolution

Workaround, no code change. From 2026-12-14 every command handed to the owner starts with `cd "$(git rev-parse --show-toplevel)"` (or `/web` for Node commands), and commits go in a second terminal tab while a live eval runs in the first. Every commit command ends with `git log --oneline -1` so a missed commit shows at once. From 2026-12-17, commit commands are also given as one line, with the message in a file read by `git commit -F`, never as a multi-line quoted message (Approach steps 4 and 5). What remains: nothing in the repository can enforce how commands are run, so there is no regression test, and the entry stays `workaround`.

## Verification

The waiting-text commit (plan Task 7W), run with the prefix in a second tab while the dev run continued in the first; then `git log --oneline -2` and `git reflog -2` here. Their output:

```text
45c7106 feat(results): cards say when metrics are waiting, unreadable or need WebGPU, not "Not stated"
45c7106 HEAD@{2026-12-15 08:03:20 -0500}: commit: feat(results): cards say when metrics are waiting, unreadable or need WebGPU, not "Not stated"
```

No regression test: how the owner's terminal runs a command can't be tested from the repository. The `git log --oneline -1` line at the end of each commit command is the check instead.

## Takeaways

- **Concepts:** working directory, `npx` package resolution, `&&` short-circuit, a busy terminal
- **Recognise it faster:** `npx` offering to install a package the project already has; or "committed" with HEAD unchanged and no reflog entry; or `.git/index` older than the attempted commit, which means `git add` never ran
- **Notes to review:** [Explanation](#explanation) above
