# PaperGraph Lite: Lessons Learnt (Semi-Technical)
*Created: 2026-12-01 20:34 EST*

This page is for PMs, informaticists and data leads who need to know what went wrong while building PaperGraph Lite's foundation, why, and what has to happen before each issue can close. It draws only on the ten issue files in `00_LOGS/` and the index in the [issue log](../README.md).

Issues covered: ISSUE-001 to ISSUE-010, eight met in M0 (Foundation) and two in M1. By status: 1 resolved, 9 workaround, 0 open.

<!-- toc -->
## Contents

- [Bottom Line](#bottom-line)
- [What the Issues Are](#what-the-issues-are)
  - [ISSUE-001: Default build stops at globals.css](#issue-001-default-build-stops-at-globalscss)
  - [ISSUE-002: Webpack build rejects the props in page.tsx](#issue-002-webpack-build-rejects-the-props-in-pagetsx)
  - [ISSUE-003: First npm install is refused](#issue-003-first-npm-install-is-refused)
  - [ISSUE-004: Action hash lookup returns 403](#issue-004-action-hash-lookup-returns-403)
  - [ISSUE-005: Python lookup stops with IncompleteRead](#issue-005-python-lookup-stops-with-incompleteread)
  - [ISSUE-006: Upload-order check never fails first](#issue-006-upload-order-check-never-fails-first)
  - [ISSUE-007: Commands in variables fail in zsh](#issue-007-commands-in-variables-fail-in-zsh)
  - [ISSUE-008: pip install fails the certificate check](#issue-008-pip-install-fails-the-certificate-check)
  - [ISSUE-009: Bake test can't write the replay file](#issue-009-bake-test-cant-write-the-replay-file)
  - [ISSUE-010: Rate-limit test stamps every fetch at the same time](#issue-010-rate-limit-test-stamps-every-fetch-at-the-same-time)
- [Patterns Across the Issues](#patterns-across-the-issues)
- [What Still Has to Happen](#what-still-has-to-happen)
- [Parked for a Later Date (Added 2026-12-16)](#parked-for-a-later-date-added-2026-12-16)

<!-- /toc -->

## Bottom Line

Nine of the ten issues are at `workaround`: the build moved on, and their root causes aren't fixed and verified yet. **ISSUE-010 is the first `resolved` issue**: found and fixed during the M1 build, with evidence in its Verification section. Six involve the Claude Code sandbox, two came from tool behaviour (Next.js and zsh), and two were gaps in test-first practice.

Of the six sandbox issues, three were shown directly by a retry (ISSUE-003, 004 and 009). ISSUE-001 is ruled in from its error message but not yet confirmed outside the sandbox, and the causes of ISSUE-005 and ISSUE-008 are not proved.

> **Key idea**
> A workaround that passes in the sandbox proves the workaround, not the original command. Three issues (ISSUE-001, 008 and 009) close with one run of the unchanged command in Max's own terminal.

Only three project files changed: `web/app/page.tsx` (ISSUE-002), `web/tests/workflows.test.ts` (ISSUE-006) and the test harness in `web/tests/pubmed/client.test.ts` (ISSUE-010). Every other workaround changed how commands run in the sandbox, not the product.

## What the Issues Are

Here are the ten issues in the order they were opened:

| ID | Milestone | Area | Symptom | Status | Lesson |
| -- | -- | -- | -- | -- | -- |
| [ISSUE-001](../ISSUE-001_default-build-stops-at-globals-css_12012026.md) | M0 | build | Default build stops at `globals.css` | workaround | Read to the last "Caused by" line |
| [ISSUE-002](../ISSUE-002_webpack-build-rejects-page-props_12012026.md) | M0 | frontend | Webpack build rejects the props in `page.tsx` | workaround | Server components can't pass functions to the browser |
| [ISSUE-003](../ISSUE-003_npm-install-refused_12012026.md) | M0 | env | First npm install is refused | workaround | Check for a refused host before changing packages |
| [ISSUE-004](../ISSUE-004_action-hash-lookup-returns-403_12012026.md) | M0 | env | Action hash lookup returns 403 | workaround | A 403 on `CONNECT` comes from the proxy |
| [ISSUE-005](../ISSUE-005_python-lookup-incomplete-read_12012026.md) | M0 | env | Python lookup stops with `IncompleteRead` | workaround | Retries are safe only for read-only calls |
| [ISSUE-006](../ISSUE-006_upload-order-check-never-fails-first_12012026.md) | M0 | test | Upload-order check never fails first | workaround | One check per test |
| [ISSUE-007](../ISSUE-007_zsh-runs-words-as-one-argument_12012026.md) | M0 | tooling | Commands in variables fail in zsh | workaround | zsh doesn't split unquoted variables |
| [ISSUE-008](../ISSUE-008_pip-install-fails-certificate-check_12012026.md) | M0 | env | `pip install` fails the certificate check | workaround | An `OSStatus` code points to the macOS trust check |
| [ISSUE-009](../ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) | M1 | tooling | Bake test can't write the replay file | workaround | A home-folder `PermissionError` points to sandbox write limits |
| [ISSUE-010](../ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md) | M1 | test | Rate-limit test stamps every fetch at the same time | resolved | A fake `sleep` must move the fake clock |

Each section below gives what happened, the root cause, the workaround (for ISSUE-010, the fix and its evidence), the lesson and what would close the issue.

### ISSUE-001: Default build stops at globals.css

Opened 2026-12-01 09:10 EST in M0, task T-003 (SPEC-002), found at the `environment` step:

- **What happened:** The first production build of the site shell (`npm --prefix web run build`) exited with code 1 and a `TurbopackInternalError` naming `app/globals.css`. Its last "Caused by" lines read `binding to a port` and `Operation not permitted`.
- **Root cause:** The sandbox doesn't let commands bind local ports, and Turbopack starts a separate PostCSS process that needs one. The CSS file is only where the build had got to. This is ruled in from the error, and a run outside the sandbox would confirm it.
- **Workaround:** Sandbox checks use `next build --webpack`, which exited 0 and wrote `web/out/`. Switching the build script to webpack and changing the sandbox settings were both rejected, and no project file changed.
- **Lesson:** `Operation not permitted` points to permissions, not code. The webpack pass proves the workaround, not the default build that CI will use.
- **What would close it:** Max runs the default build outside the sandbox.

### ISSUE-002: Webpack build rejects the props in page.tsx

Opened 2026-12-01 09:10 EST in M0, task T-003 (SPEC-002), found at the `ci` step:

- **What happened:** After the switch to webpack (ISSUE-001), the build failed with `Event handlers cannot be passed to Client Component props`. This was logged from the Task 1 report; the controller session didn't see the failure.
- **Root cause:** In Next.js, `web/app/page.tsx` is a server component rendered at build time, and its form had an `onSubmit` handler. A function can't be sent from there to the browser.
- **Workaround:** The handler was removed, since the M0 page has no search. Marking the page `"use client"` was rejected, because Task 9 can add an interactive component later. The webpack build then exited 0 and listed `/` as static.
- **Lesson:** "Event handlers cannot be passed" means a function is crossing from server to browser.
- **What would close it:** The browser test that would pin the fix, `web/e2e/static.spec.ts`, runs. It needs a working build and hasn't run yet.

### ISSUE-003: First npm install is refused

Opened 2026-12-01 09:10 EST in M0, task T-003 (SPEC-002), found at the `environment` step:

- **What happened:** `npm --prefix web install` couldn't reach the npm registry. This was logged from the Task 1 report, which doesn't include the raw error.
- **Root cause:** `registry.npmjs.org` wasn't on the sandbox's network list for the first attempt.
- **Workaround:** One retry, allowing only `registry.npmjs.org` for that command, installed 649 packages. `npm --prefix web test` then passed 6 of 6 tests. The sandbox settings were left alone, because changing them is Max's decision.
- **Lesson:** A refused connection isn't a missing package. Check whether the host was refused before changing package versions.
- **What would close it:** The file names no project step. Later installs in the sandbox may need the same one-command permission, and no regression test covers a sandbox limit.

### ISSUE-004: Action hash lookup returns 403

Opened 2026-12-01 09:19 EST in M0, task T-004 (SPEC-002), found at the `ci` step:

- **What happened:** Looking up the commit hashes behind the GitHub Actions tags on `api.github.com` failed with `CONNECT tunnel failed, response 403`. This was logged from the Task 2 report, which doesn't give the exact first command.
- **Root cause:** `api.github.com` wasn't on the sandbox's network list. The proxy refused the tunnel, so the request never reached GitHub.
- **Workaround:** A retry allowing only `api.github.com` worked. The controller session looked up all five tags again, and all five hashes matched. Using hashes from memory was rejected, because a wrong hash could run the wrong code and the project's rules forbid it.
- **Lesson:** A 403 on `CONNECT` comes from the proxy, not the website.
- **What would close it:** The file names no project step. Later lookups may need the same one-command permission.

### ISSUE-005: Python lookup stops with IncompleteRead

Opened 2026-12-01 09:19 EST in M0, task T-004 (SPEC-002), found at the `ci` step:

- **What happened:** After ISSUE-004's fix, a temporary Python `urllib` script stopped partway through the five lookups with `http.client.IncompleteRead`. Neither the exact command nor the full error was recorded.
- **Root cause:** Not proved. The Task 2 report blames an unreliable proxy, but nobody has tested that.
- **Workaround:** The lookups moved to curl with up to four attempts each, and every call gave the same results. The controller session's own curl lookups then ran without retries, and all five matched.
- **Lesson:** `IncompleteRead` means the reply started and then stopped. A retry is safe here only because the lookups read data and change nothing, and the matching hashes confirm the data, not the cause.
- **What would close it:** Finding the cause, which the file says to look into if it happens again. There's no regression test, because the script was temporary.

### ISSUE-006: Upload-order check never fails first

Opened 2026-12-01 09:19 EST in M0, task T-004 (SPEC-002), found at the `tests` step:

- **What happened:** In the first red run against a wrong-value stub, one combined test in `web/tests/workflows.test.ts` failed on its upload-path check and stopped. Its upload-order check never showed that it could fail. The controller session didn't see that first run.
- **Root cause:** One test checked both the upload path and its position, and the path check failed first.
- **Workaround:** The test was split, and each new test failed on its own check against the stub. The Task 2 review found other checks with the same problem, and the first fix round moved each into its own test. The follow-up review found all its findings fixed, and the controller's full run shows 47 of 47 tests passing.
- **Lesson:** In test-first work, keep one check per test. If a combined test fails, ask which of its checks never ran.
- **What would close it:** Nothing checks automatically that each new check can fail, and nothing pins how the tests are split (`pinned_by` is empty).

### ISSUE-007: Commands in variables fail in zsh

Opened 2026-12-01 09:19 EST in M0, task T-004 (SPEC-002), found at the `environment` step:

- **What happened:** Commands stored in shell variables failed twice. A loop over npm scripts gave `Unknown command: "run lint"`, with typecheck, lint and `check:css` all exiting 1. The Task 2 agent's `$N test` gave `no such file or directory`.
- **Root cause:** Unlike bash, zsh doesn't split an unquoted variable into words by default. Both commands relied on bash's word splitting, so the project checks never started.
- **Workaround:** Commands were written out in full, or kept one word per variable. The rerun exited 0 for all three checks. Turning on zsh word splitting was rejected, because it's easy to forget and changes how other commands behave.
- **Lesson:** An unknown command with a space in its name was probably passed as one argument. Rule out "the checks are failing" before debugging the checks.
- **What would close it:** The file names no project step. No test can pin one-off commands.

### ISSUE-008: pip install fails the certificate check

Opened 2026-12-01 18:59 EST in M0, task T-004 (SPEC-002), found at the `environment` step:

- **What happened:** Plan Task 3 needed pytest 9.1.1 in the project's `.venv/` (Python 3.14.7, pip 26.2.1). With `pypi.org` and `files.pythonhosted.org` allowed, pip reached PyPI but failed to confirm the SSL certificate with `OSStatus -26276`, then reported no matching distribution.
- **Root cause:** Not proved. The hosts were reachable, so it isn't the network list. The working guess is that pip's default check goes through truststore to the macOS keychain, and the sandbox stops that request.
- **Workaround:** The controller reinstalled with `--use-deprecated=legacy-certs`, so pip checks against its bundled certifi CA file, and `pytest -q` then reported 5 passed. This still verifies certificates, but the flag is deprecated and may go away. `--trusted-host` and turning verification off were rejected as unsafe. CI isn't affected, because its runner isn't sandboxed.
- **Lesson:** An `OSStatus` number in a pip SSL error means the macOS trust check failed, not the network.
- **What would close it:** Max runs the plain install command in their own terminal, which confirms or rules out the sandbox.

### ISSUE-009: Bake test can't write the replay file

Opened 2026-12-01 20:08 EST in M1, no task (SPEC-003), found at the `tests` step:

- **What happened:** While the summary hub was moved into the template (SPEC-003), the template's bake test (`tests/test_bake.py`) failed all 3 cases. Each raised a `PermissionError` on cookiecutter's replay file in the home folder, before any generated test ran. The full traceback wasn't kept.
- **Root cause:** The sandbox allows writes only to the working folders and `$TMPDIR`, and cookiecutter's default replay folder is in the home folder.
- **Workaround:** Sandbox runs set `COOKIECUTTER_CONFIG` to a config in `$TMPDIR` whose `replay_dir` is also in `$TMPDIR`, and the bake test then reported 3 passed. Editing `test_bake.py` was rejected, because it would change a shared test to suit one environment. Nothing in the template changed.
- **Lesson:** A `PermissionError` on a home-folder path from a sandboxed tool points to the sandbox's write limits, not the code.
- **What would close it:** Max runs the plain bake test in their own terminal. It should pass there unchanged, but that hasn't been checked.

### ISSUE-010: Rate-limit test stamps every fetch at the same time

Opened 2026-12-01 20:27 EST in M1, task T-012 (SPEC-001), found at the `tests` step:

- **What happened:** While plan Task 6 was being built, the first green run after the client code was written gave "57 passed, 1 failed". The failing test expected four requests to start at least 334 ms apart, but every fetch was stamped with the same final time. This was logged after the fix, from the Task 6 agent's report.
- **Root cause:** The client waits by calling the `sleep` it's given and reads the time from the `now` it's given. The test's fake `sleep` resolved at once without moving the fake clock, so every wait was invisible and the rate-limit test measured nothing. The fault was in the test's fake clock, not in the client.
- **Fix:** The harness in `web/tests/pubmed/client.test.ts` now uses a virtual clock whose `run()` moves time on to the next waiting sleep, and the next run passed 58 of 58. Real timers were rejected as slow and variable from run to run, and Vitest's own fake timers as harder to combine with the client's injected `now` and `sleep`. The client didn't change, and the independent review of plan Task 6 confirmed the harness.
- **Evidence:** After the fix, `npm --prefix web test` reported 179 of 179 tests passing. With `MIN_SPACING_MS` set to 0 for one run, the result was `2 failed | 20 passed` (the spacing and 429-retry tests), and the value was then restored. Those two tests pin the fix.
- **Lesson:** If every timestamp in a timing test is the same, check whether the fake `sleep` moves the fake time. Break the code once to prove the test can fail.
- **What would close it:** Nothing; it was resolved on 2026-12-01. The file's `commit` field is still empty.

## Patterns Across the Issues

Four patterns repeat across the ten files:

| Pattern | Issues | What to do next time |
| -- | -- | -- |
| Sandbox network list or proxy | 003, 004, 005, 008 | Allow one host for one command, and read whether the proxy or the trust check refused |
| Sandbox local limits (ports, home folder) | 001, 009 | Use an in-sandbox workaround for checks, then run the unchanged command outside |
| Tool behaviour | 002, 007 | Read the error for what crossed a boundary or was passed as one argument |
| Test-first gaps | 006, 010 | Keep one check per test, make a fake `sleep` move the fake clock, and break the code once to see each check fail |

The evidence is also uneven, and that matters when you weigh it. Seven entries (ISSUE-002 to 006, 009 and 010) were written from agent reports. For ISSUE-002 to 006 the controller session didn't see the original failure, and ISSUE-003, 005 and 009 lack the full error output.

> **Note**
> All ten entries say they were logged after the workaround or fix. The issue log asks for a file at first sighting, so its Predict First questions are written before the cause is known.

## What Still Has to Happen

Here is each issue's closing step, as its file states it:

| Issue | Closing step | Needs |
| -- | -- | -- |
| ISSUE-001 | Run the default build outside the sandbox | Max's terminal |
| ISSUE-002 | Run `web/e2e/static.spec.ts` | A working build |
| ISSUE-003, 004, 007 | None named; each stays at workaround | Nothing in the project |
| ISSUE-005 | Find the cause if it happens again | A repeat |
| ISSUE-006 | An automatic check that each new check can fail | Nothing exists yet |
| ISSUE-008 | Run the plain `pip install` outside the sandbox | Max's terminal |
| ISSUE-009 | Run the plain bake test outside the sandbox | Max's terminal |
| ISSUE-010 | None; resolved on 2026-12-01 | Nothing (the `commit` field is still empty) |

For the same story in plain language, read the [non-technical companion](LESSONS_LEARNT_NONTECHNICAL_12012026_2034.md).

## Parked for a Later Date (Added 2026-12-16)

This section is a dated addendum. The pages above cover ISSUE-001 to ISSUE-010; this one records parked work to pick up later.

**[ISSUE-032](../ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md): the metrics gate can't be reached with today's labels** (M5, `workaround`). The learned scorer of SPEC-033 was right about almost every value it showed (precision 0.933 to 1.000), but found only 0.345 to 0.500 of the labelled values against a 0.75 bar. Two causes stack:

- **The measurement:** holding out a whole development set left `or` and `rr` with 3 and 5 training labels when dev1 was held out, below the minimum of 10. That capped dev1 at 0.741 before any tuning.
- **The data:** 358 labels, with the rare kinds drawn from 6 papers each, are too few for the scorer to learn `n`, `auc` and `follow_up`.

[SPEC-034](../../docs/specs/SPEC-034-metrics-gate-closed-with-two-ways-to-reopen.md) closes the gate (T-019) as not passed, keeps metrics off, and parks two ways back:

| Way back | What it takes | Odds |
| -- | -- | -- |
| Balanced 5-fold by paper (SPEC-034 D5) | A fixed fold file and a `--cv` mode for the training run | Removes the cap; about 0.53 recall before changes |
| Label 30–60 more development abstracts (SPEC-034 D6) | Max's labelling time, then retraining measured with the folds | The real lever for a learned model |

> **Key idea**
> Before a held-out run, count each kind's training labels in every rotation. A minimum-positives rule can put the bar out of reach before the first run.

To discuss the options, ask the coach: `/papergraph-lite-coach recap ISSUE-032` or `recap SPEC-034`.
