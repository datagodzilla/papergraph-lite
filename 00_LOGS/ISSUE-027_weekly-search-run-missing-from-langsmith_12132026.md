---
id: ISSUE-027
title: The first weekly search run doesn't appear in LangSmith
created: 2026-12-13 17:39 EST
status: resolved
milestone: M4
area: eval
workflow_step: ci
task: T-040
spec: SPEC-029
command: GitHub Actions workflow search-eval.yml, run 49144866757 (started by hand), step "Upload the score to LangSmith (skips without the key)"
resolved: 2026-12-14
commit:
pinned_by: web/tests/evals/search-upload.test.ts::a skipped upload shows on the run (SPEC-029 A1, ISSUE-027)
concepts:
  - CI secrets
  - fail-soft steps
  - LangSmith datasets
---

# ISSUE-027: The First Weekly Search Run Doesn't Appear in LangSmith

The first weekly live search run finished and produced its score file, but nothing from it shows up in LangSmith.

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
- [Reopened](#reopened)
  - [Closed again](#closed-again)

<!-- /toc -->

## Symptom

The weekly search workflow (`.github/workflows/search-eval.yml`) was started by hand on 2026-12-13 as run 49144866757. Its score step wrote `score-search-2026-12-13T18-08-51Z.json` (10 of 10 questions returned, 6 top-5 papers unrated), kept as a run artifact and later committed as `eval/results/score-search-2026-12-13T18-08-51Z.json`. The next step, "Upload the score to LangSmith (skips without the key)", should have added 10 examples to the LangSmith dataset `papergraph-lite-search` (`web/scripts/search-upload.ts`).

After the 17:19 progress sync, Max checked LangSmith: nothing dated 2026-12-13 appears, and the newest entries are from 2026-12-11, which is when `papergraph-lite-questions` (the answer evals, `web/scripts/eval-upload.ts`) was last written. Max then added the `LANGSMITH_API_KEY` repository secret on GitHub. The upload step's own log line hasn't been read yet: the sandbox can't open Actions logs.

## Predict First

Answer these before you scroll:

1. The run was reported as passing. Can a step that uploads nothing still show green, and how would you tell from the log?
2. The 12/11 entries come from a different script. Which dataset should hold the weekly rows, and what does it mean if that dataset doesn't exist at all?
3. Name two causes besides a missing secret that would leave LangSmith empty after a "successful" upload.

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

The workflow treats a missing key as a normal outcome: `search-upload.ts` prints a skip line and exits 0, so the step and the run stay green (SPEC-029 skips without the key on purpose). A green run therefore says the score was made, not that it reached LangSmith. The 12/11 entries Max saw belong to another dataset, `papergraph-lite-questions`, written by the answer-eval uploader from the terminal; the weekly rows go to `papergraph-lite-search`, which the uploader creates on its first real upload.

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | Max is looking at the wrong dataset | Read `web/scripts/search-upload.ts` and `eval-upload.ts` | Weekly rows go to `papergraph-lite-search`; the 12/11 rows are `papergraph-lite-questions` | Open: Max to look for `papergraph-lite-search` by name |
| 2 | The upload skipped because `LANGSMITH_API_KEY` wasn't set | Public Actions API, jobs of run 49144866757 | Step 6, the upload, ran green and started and finished in the same second (18:08:52Z); a real upload loads tsx and calls LangSmith, which should take longer, though step 5 shows timing alone can't prove it. The log line itself needs a signed-in GitHub session | Likely, not proven. Max added the secret afterwards |
| 3 | With the secret set, the upload works in CI | Max started the workflow again by hand after adding the secret; public Actions API read at 22:55Z and again after 22:56Z | Max reported "Uploaded 10 examples", with LangSmith metadata `hitAt5` 10 and `complete` false. The API lists CI run 68 on `73d2f07` (22:55:43Z), so it is current, but it still shows only one `search-eval.yml` run, 49144866757, attempt 1. `73d2f07` is a commit (the T-053 fix wave), not a run ID | Settled by step 4 |
| 4 | The 10 examples came from a new Actions run | Max read the `file` field of an example in LangSmith | `score-search-2026-12-13T18-08-51Z.json`: the 13:08 run's score, so the upload ran from Max's terminal with the local key, not in CI | Ruled out. Run 49144866757 is now in `papergraph-lite-search`; the GitHub secret is still untested by a workflow run |
| 5 | A workflow run uploads with the secret | Max started run 49176218032 (run 2, on `73d2f07`) at 23:02:49Z; public Actions API, jobs and artifacts | Green; score step 23:03:20Z to 23:03:38Z; the upload step again started and finished in the same second (23:03:38Z), like run 1's skip; artifact `score-search`, 3,236 bytes. The timing can't tell a skip from a fast upload, so step 2's timing argument is weaker than it looked | Ruled in: Max read run 2's upload step log: "Uploaded 10 examples" |

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

The repository had no `LANGSMITH_API_KEY` Actions secret when run 49144866757 ran, so `web/scripts/search-upload.ts` took its no-key branch and exited 0, and the step stayed green. Run 1's own log line wasn't read, so this rests on run 2: with the secret added and nothing else about the upload changed, run 2's step printed "Uploaded 10 examples". The skip-and-stay-green behaviour is by design (SPEC-029), which is why nothing flagged it.

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Add the secret and re-run the workflow by hand | Proves the CI path end to end; a new live search, so it can bring new top-5 papers to rate | Yes, as the proof (run 49176218032) |
| Upload the 13:08 score from the terminal | Puts run 1 in LangSmith without a new search; proves the uploader, not the secret | Yes, to fill the gap for run 1 |
| Make a missing key visible: a workflow warning, or fail on scheduled runs | Stops a silent skip from recurring and gives a testable pin; changes SPEC-029's skip-without-key rule, so it needs a decision spec first | Yes, the warning (Max: "Warn, stay green"; AMEND-SPEC-029-A1-20261213). Was: not yet, Max's call |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

No code changed. Max added the `LANGSMITH_API_KEY` repository Actions secret on GitHub, uploaded run 1's score (`score-search-2026-12-13T18-08-51Z.json`) from the terminal, and started run 49176218032 by hand, which uploaded its own 10 examples. `papergraph-lite-search` should now hold 20 examples, from runs 1 and 2.

**What remained at `workaround` (closed by A1 below):** the step still skips silently and stays green if the secret is ever removed or renamed, and no test can check a GitHub secret. A warning when the key is missing would make that visible and testable; it changes SPEC-029, so it needs a decision spec.

**Closing fix, 2026-12-13 about 18:55 EST:** Max chose "Warn, stay green", recorded as [SPEC-029](../docs/specs/SPEC-029-admin-page-from-committed-results.md) amendment A1 (AMEND-SPEC-029-A1-20261213). `web/scripts/search-upload.ts` gains `reportOutcome()`: inside GitHub Actions (`GITHUB_ACTIONS` is `true`), a skip also prints a `::warning` annotation and appends the same sentence to the job summary named by `GITHUB_STEP_SUMMARY`. The exit code stays 0 (SPEC-029 D4), and `search-eval.yml` and the one-secret rule (D8) are unchanged. A missing or renamed secret now shows as a warning on the run instead of passing unseen.

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

GitHub Actions run 49176218032 (search-eval.yml, `workflow_dispatch`, commit `73d2f07`, 2026-12-13 23:02:49Z, success), step "Upload the score to LangSmith (skips without the key)", as read by Max:

```text
Uploaded 10 examples
```

No regression test pins it yet. `web/tests/evals/search-upload.test.ts` ("skips with no key and never builds a client") pins the skip itself, not the secret.

After the A1 fix, the upload script run as GitHub Actions would run it, with no key (`env -u LANGSMITH_API_KEY GITHUB_ACTIONS=true GITHUB_STEP_SUMMARY=<temp file> node --import tsx scripts/search-upload.ts`, from `web/`):

```text
LangSmith upload skipped: LANGSMITH_API_KEY is not set.
::warning title=LangSmith upload skipped::LANGSMITH_API_KEY is not set, so this run's score is kept only as an artifact.
exit 0
summary file: LANGSMITH_API_KEY is not set, so this run's score is kept only as an artifact.
```

Outside Actions the same command prints only the first line, exit 0. The regression tests are the 4 in `web/tests/evals/search-upload.test.ts`, "a skipped upload shows on the run (SPEC-029 A1, ISSUE-027)": each failed first with `TypeError: reportOutcome is not a function` and passes now. Full suite: vitest 1,511 of 1,511 in 68 files; `tsc --noEmit` and eslint clean. Not seen yet: the annotation on a real GitHub run, which appears only if the secret goes missing.

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** CI secrets, fail-soft steps, LangSmith datasets
- **Recognise it faster:** a green run proves the step ran, not what it did. Read the step's own log line, or check the destination (a dataset row whose `file` names this run). Step timings to the second can't tell a skip from a fast upload.
- **Notes to review:** SPEC-029 (weekly search eval) and `.github/workflows/search-eval.yml`

## Reopened

*2026-12-14 20:41 EST.* No weekly search run has ever uploaded from CI. The Verification above is wrong about run 49176218032.

**Symptom.** Max asked whether this evening's two weekly runs reached LangSmith: run 49426721620 (`schedule`, 00:11:32Z on 2026-12-15) and run 49429377922 (`workflow_dispatch`, 00:28:35Z), both on `710f414` and both green. In each, the upload step's log reads `LANGSMITH_API_KEY: ` (empty), then "LangSmith upload skipped: LANGSMITH_API_KEY is not set.", and the job carries the SPEC-029 A1 warning annotation. Their scores exist only as artifacts 16827591335 and 16827873009.

**Approach, continued** (one row per check, in the order run):

| # | Hypothesis | Check | Result |
|---|---|---|---|
| 6 | The two new runs uploaded | Public Actions API: annotations of jobs 152140894681 and 152150216357; their logs (read with Max's `gh` token, upload-step lines only) | Ruled out: one warning annotation each, and the log line "upload skipped" |
| 7 | Run 49176218032 really uploaded (Verification above) | Log of its job 151278247538, upload-step lines | **Ruled out:** `LANGSMITH_API_KEY: ` empty and "LangSmith upload skipped: LANGSMITH_API_KEY is not set." The "Uploaded 10 examples" Max read most likely came from the terminal upload of run 1's file the same evening (row 4) |
| 8 | The secret was removed or renamed after 2026-12-13 | Actions API, secret names only: repository, `github-pages` environment, Codespaces, Dependabot | 0 secrets in each. Not removed: no Actions secret exists |
| 9 | The key was saved somewhere the workflow doesn't read | Actions API, variable names only (values not read) | **Ruled in:** a repository **variable** named `LANGSMITH_API_KEY` exists (beside `PAGES_ENABLED`). `.github/workflows/search-eval.yml` line 38 reads `${{ secrets.LANGSMITH_API_KEY }}`, and a variable is only visible as `vars.LANGSMITH_API_KEY` |

**Root cause (revised).** The key was added as an Actions variable, not an Actions secret, so the upload step's environment was always empty. Run 1's diagnosis (no secret) was right; the fix recorded in Resolution never took effect.

**Fix to make (Max, on GitHub).** Repository Settings → Secrets and variables → Actions → **Secrets** tab → New repository secret, named `LANGSMITH_API_KEY`, with the key. Then delete the variable of that name, because variables are stored unencrypted and are not masked in logs. The workflow file doesn't change: it may read only the secret (SPEC-029 D3). Consider rotating the LangSmith key, since it was stored as plain text; it was never printed, because no workflow reads the variable.

**To close again.** Start search-eval.yml by hand. The upload step's own log must read "Uploaded 10 examples" with no warning annotation. That is the Verification, quoted from the log, not from memory. `pinned_by` stays the A1 tests, which make the skip visible but can't check a secret.

### Closed again

*2026-12-14 21:06 EST.*

**Resolution.** Max added `LANGSMITH_API_KEY` as a repository Actions **secret** (created 2026-12-15 01:48:36Z, the repository's first). A start from the Actions tab didn't register, so Claude dispatched search-eval.yml on `main` through the API with Max's approval ("yes, start it through the API"; HTTP 204 at 02:04:28Z).

**Verification.** Run 49443660058 (`workflow_dispatch`, `57e07cf`, created 02:04:27Z, success), job 152199164584. It has no annotations, and the upload step's own log reads:

```text
LANGSMITH_API_KEY: ***
Uploaded 10 examples to LangSmith dataset papergraph-lite-search.
```

The same run scored 10 of 10 questions returning results and 10 of 10 with a relevant paper in the top 5; the score file is artifact 16833603204. `pinned_by` is unchanged: the A1 tests make a skip visible on the run, and no test can check a secret.

**Still to do (Max).** The repository variable `LANGSMITH_API_KEY` still exists beside the secret (checked 21:06 EST). No workflow reads it, but it keeps the key stored unencrypted: delete it, and consider rotating the key.

**Takeaway added.** Verify an upload from the CI step's own log line, quoted, not from what someone remembers seeing. A `***` beside the key name shows a secret reached the step; an empty value shows it didn't. A variable never shows up in `secrets.*`.

