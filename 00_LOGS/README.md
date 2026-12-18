# The Issue Log
*Created: 2026-12-01*

PaperGraph Lite is built with Claude Code, so problems get solved quickly and the reasoning behind each fix is easy to lose. This folder keeps it: every problem met during development gets one file that records the issue, its explanation, the approach taken, the reasoning and the resolution. Errors, failing tests, environment trouble, surprising eval results and sandbox limits all count.

Later, when you study the build, you read each entry as an exercise: read the symptom, predict the cause, then compare your answer with the recorded diagnosis. Future Claude Code sessions fill in entries with the same template, so every entry has the same sections in the same order.

<!-- toc -->
## Contents

- [Layout](#layout)
- [When to Log](#when-to-log)
- [Workflow Steps](#workflow-steps)
- [Lifecycle](#lifecycle)
- [How It Relates to the Other Records](#how-it-relates-to-the-other-records)
- [Using an Entry to Learn](#using-an-entry-to-learn)
- [Data Rules](#data-rules)
- [Index](#index)

<!-- /toc -->

## Layout

The folder is flat, with three kinds of file:

| File | Holds |
| -- | -- |
| `README.md` | This page, with the index of all issues |
| [ISSUE_TEMPLATE_12012026.md](ISSUE_TEMPLATE_12012026.md) | The template to copy for each new issue |
| `ISSUE-NNN_<short-kebab-slug>_<mmddyyyy>.md` | One issue per file |

The date in an issue's filename is the day the issue was opened. IDs are sequential, zero-padded to three digits (`ISSUE-001`, `ISSUE-002`) and **never reused**, even when an entry turns out to be a duplicate.

## When to Log

Log anything that took more than one attempt to get past, or that changed code, config, a test, a spec or the environment. A typo fixed on the first try is not an issue. The `/issue-log` command (`open`, `update`, `close`, `list`) holds the procedure.

## Workflow Steps

Each issue records where it was **identified** in its `workflow_step` field: the step whose output first showed the problem. That is often not where the cause lives; the cause goes in Root Cause. A lessons learnt figure can then place each issue on the architecture diagram by this field, and on the milestone line by `milestone`.

| Step | Where it is | Covers |
| -- | -- | -- |
| `environment` | Build pipeline | Python, venv, Node, packages, local services |
| `data` | Build pipeline | Fixtures, the MeSH-to-OMOP file, loads |
| `input-guard` | Workflow | The input and scope guards |
| `build-query` | Workflow | The fixed query rules and fallbacks |
| `search` | Workflow | The PubMed search and its rate limit |
| `fetch` | Workflow | Fetching and parsing records |
| `rank` | Workflow | Ranking, iCite counts and optional reranking |
| `extract` | Workflow | Evidence sentences, highlights and metrics |
| `generate` | Workflow | Choosing sentences and the in-browser model |
| `verify` | Workflow | The citation, grounding and number checks |
| `output-guard` | Workflow | The output guard and the held-back message |
| `eval-harness` | Build pipeline | The gold set, metrics and thresholds |
| `tests` | Build pipeline | The fast suite |
| `ci` | Build pipeline | Lint, type check and CI |

The workflow names are the nodes in `docs/architecture/MULTI_AGENT_WORKFLOW.md`. When the project changes its architecture, change this table first: a step is added here before an issue uses it.

## Lifecycle

An issue moves through three statuses, and the file is created at the first one:

| Status | Meaning | What the file must hold |
| -- | -- | -- |
| `open` | First sighting; the cause is not known yet | Symptom and the Predict First questions |
| `workaround` | Unblocked, but the root cause is not fixed | The sections so far, plus what remains to fix |
| `resolved` | Root cause fixed | Every section, with evidence in Verification |

Writing Symptom and Predict First before the cause is known keeps the questions honest: they can't leak the answer.

> **Warning**
> A resolved entry is history: never rewrite it. If the problem returns, append a dated `## Reopened` section, or open a new issue that links back to the old one.

## How It Relates to the Other Records

The issue log records what went wrong and how it was diagnosed. It links to the project's other records and never replaces them:

| Record | Stays the only place for | An issue |
| -- | -- | -- |
| `00_PROJECT_TRACKER/tasks.yaml` | Tasks | Links to the task it led to |
| `00_PROJECT_TRACKER/decisions.md` and `docs/specs/SPEC-NNN-*.md` | Decisions | Links to the decision or spec it led to |
| `00_DOCUMENTS/PROJECT_DOCUMENTATION_<mmddyyyy>.md` (and `docs/learn/` when the project has one) | Concept explanations | Links to the section or note that explains its concept |

If fixing an issue needs a decision, the decision is made in a spec first, and the issue then points at it.

## Using an Entry to Learn

Each entry is built to be read in this order:

1. Read **Symptom**.
2. Answer the **Predict First** questions without scrolling.
3. Read on, and compare your answers with Explanation, Approach and Root Cause.
4. Review the concepts named in **Takeaways**, through the notes it links.

The gap between your prediction and the recorded root cause tells you which concept to study next.

## Data Rules

The project's data rules apply to every entry:

- Never paste source documents or patient-level rows, even synthetic ones, beyond the line that matters.
- Never include secrets or `.env` values.
- Never include anything from MIMIC or another credentialed dataset.
- Quote only the part of an error that matters, with paths relative to the repo root.

## Index

One row per issue, newest last, with the ID linking to its file:

| ID | Opened | Milestone | Area | Symptom | Status | Root cause | Commit |
| -- | -- | -- | -- | -- | -- | -- | -- |
| [ISSUE-001](ISSUE-001_default-build-stops-at-globals-css_12012026.md) | 2026-12-01 | M0 | build | The default build stops at `globals.css` | resolved | Sandbox blocks local ports (confirmed: CI's default build passes) | |
| [ISSUE-002](ISSUE-002_webpack-build-rejects-page-props_12012026.md) | 2026-12-01 | M0 | frontend | The webpack build rejects the props in `page.tsx` | workaround | `onSubmit` in a server component | |
| [ISSUE-003](ISSUE-003_npm-install-refused_12012026.md) | 2026-12-01 | M0 | env | The first npm install is refused | workaround | Registry not on the sandbox network list | |
| [ISSUE-004](ISSUE-004_action-hash-lookup-returns-403_12012026.md) | 2026-12-01 | M0 | env | The action hash lookup returns 403 | workaround | Host not on the sandbox network list | |
| [ISSUE-005](ISSUE-005_python-lookup-incomplete-read_12012026.md) | 2026-12-01 | M0 | env | The Python hash lookup stops with `IncompleteRead` | workaround | Not proved; the report suspects the proxy | |
| [ISSUE-006](ISSUE-006_upload-order-check-never-fails-first_12012026.md) | 2026-12-01 | M0 | test | The upload-order check never gets to fail first | workaround | An earlier check in the same test failed first | |
| [ISSUE-007](ISSUE-007_zsh-runs-words-as-one-argument_12012026.md) | 2026-12-01 | M0 | tooling | Commands stored in variables fail in zsh | workaround | zsh doesn't split unquoted variables | |
| [ISSUE-008](ISSUE-008_pip-install-fails-certificate-check_12012026.md) | 2026-12-01 | M0 | env | `pip install` in the project venv fails the certificate check | workaround | Not proved; likely the sandbox stops pip's macOS trust store check | |
| [ISSUE-009](ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) | 2026-12-01 | M1 | tooling | The template bake test can't write cookiecutter's replay file | workaround | The sandbox blocks writes to the home folder | |
| [ISSUE-010](ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md) | 2026-12-01 | M1 | test | The rate-limit test stamps every fetch at the same time | resolved | The fake sleep didn't move the fake clock | |
| [ISSUE-011](ISSUE-011_score-scripts-cannot-start-under-npm-run_12022026.md) | 2026-12-02 | M1 | tooling | The score scripts can't start under npm run in the sandbox | workaround | The tsx CLI opens a local socket the sandbox blocks | |
| [ISSUE-012](ISSUE-012_check-css-passes-on-its-own-text_12032026.md) | 2026-12-03 | M1 | build | `check:css` passes on its own text | resolved | Tailwind generated classes from the check script and its test | |
| [ISSUE-013](ISSUE-013_browser-tests-find-two-alerts_12032026.md) | 2026-12-03 | M1 | test | Five browser tests find two alerts on the page | resolved | The unscoped `getByRole("alert")` also matched the Next.js route announcer outside `<main>` | 15f478c |
| [ISSUE-014](ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md) | 2026-12-04 | M1 | eval | The metrics eval misses half the labelled values (precision 0.897, recall 0.530) | workaround | Not proved; likely value shapes the strict rules don't accept | |
| [ISSUE-015](ISSUE-015_check-committed-fails-on-the-spec011-commit_12042026.md) | 2026-12-04 | M1 | test | `check-committed` fails on the SPEC-011 commit | resolved | The new CI step `npm run build:metrics-on` isn't on the web job's command list in `tests/workflows.test.ts` | c3fc2b7 |
| [ISSUE-016](ISSUE-016_picker-cannot-reach-pubmed-from-the-sandbox_12042026.md) | 2026-12-04 | M1 | env | The test-PMID picker can't reach PubMed from the sandbox | workaround | Node's `fetch` resolves the host itself and the sandbox gives Node no DNS | |
| [ISSUE-017](ISSUE-017_model-trial-fails-with-bare-error-or-hangs-at-load_12082026.md) | 2026-12-08 | M2 | eval | The model trial fails with a bare "Error" or hangs at load | workaround | Hang: slow download re-done on every run (shared cache fixes it). Bare "Error": Chrome lost the page mid-download, cause unknown (disk 97% full, cache evicted); now named PageClosed/PageNavigated/PageCrash and auto-resumed up to 3 times | |
| [ISSUE-018](ISSUE-018_browser-tests-fail-after-the-answer-screen_12092026.md) | 2026-12-09 | M2 | test | 21 browser tests fail after the answer screen lands | resolved | `out/` built without `NEXT_PUBLIC_BASE_PATH` (19); the answer button's name matched the unscoped `Download` locator; the answer button couldn't wrap at 375 px | 6d94fcc |
| [ISSUE-019](ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md) | 2026-12-09 | M2 | eval | The live answer eval answers only 3 of 10 questions | resolved | The search lost the question's topic and the evidence offered background sentences; fixed in code before the model picks (SPEC-023, SPEC-024) | `7b3eb4e` |
| [ISSUE-020](ISSUE-020_cited-answer-went-live-before-the-m2-gate_12092026.md) | 2026-12-09 | M2 | build | The cited answer went live on the public site before the M2 gate | resolved | | |
| [ISSUE-021](ISSUE-021_one-quote-holds-four-sentences_12102026.md) | 2026-12-10 | M2 | retrieval | One quoted "sentence" holds four sentences of its abstract | resolved | The splitter needed whitespace right after the stop; abstracts with flattened reference numbers (`nerve.1 It`) never split | |
| [ISSUE-022](ISSUE-022_medcpt-ranks-past-the-60-second-budget-and-still-shows-its-order_12122026.md) | 2026-12-12 | M3 | frontend | MedCPT ranks for two minutes, past its 60-second budget, and the page still shows its order | resolved | WASM scoring blocked the main thread between microtask-only awaits, so the timeout's timer never ran; fixed by scoring in a Web Worker (SPEC-025 A2) | 8055237 |
| [ISSUE-023](ISSUE-023_score-scripts-cant-run-or-reach-pubmed-in-the-claude-code-sandbox_12122026.md) | 2026-12-12 | M3 | env | The rank:sheet script can't start, then can't reach PubMed, inside the Claude Code sandbox | workaround | The sandbox blocks the tsx CLI's IPC pipe, and Node 22's fetch ignores its HTTPS proxy; run with node --import (proxy preload, tsx) | |
| [ISSUE-024](ISSUE-024_switch-build-check-expects-runtime-files-webgpu-never-loads_12122026.md) | 2026-12-12 | M3 | build | The switch-build check expects ONNX runtime files the WebGPU path never loads | resolved | SPEC-027 D4 names jsep; transformers.js's WebGPU bundle loads asyncify | |
| [ISSUE-025](ISSUE-025_check-committed-fails-two-admin-tests-not-a-git-repository_12132026.md) | 2026-12-13 | M4 | test | `check-committed` fails two admin tests with "not a git repository" | resolved | The guard copied HEAD with `git archive`, which leaves out `.git`; the two tests ask real git which commit added a file. Fixed with a shared clone at REF | fc84cb8 |
| [ISSUE-026](ISSUE-026_issue-025-regression-test-times-out-in-the-clean-copy_12132026.md) | 2026-12-13 | M4 | test | The ISSUE-025 regression test times out in the clean copy of `322dc14` | resolved | The pinned commit looks up each results file with its own `git log` spawn: 2.7 s alone, over 5 s in the parallel suite. Re-pinned to `c357e21`, which batches the lookup | e12d049 |
| [ISSUE-027](ISSUE-027_weekly-search-run-missing-from-langsmith_12132026.md) | 2026-12-13 | M4 | eval | The first weekly search run doesn't appear in LangSmith | resolved | No `LANGSMITH_API_KEY` Actions secret, so the upload step skipped and stayed green. Secret added; run 49176218032 uploaded 10 examples. A missing key now warns on the run (SPEC-029 A1) | |
| [ISSUE-028](ISSUE-028_pages-deploy-fails-when-two-pushes-land-close-together_12132026.md) | 2026-12-13 | M4 | build | The Pages deploy fails when two pushes land close together | resolved | The deploy job had no `concurrency` group, so a deploy started while the previous run's was still publishing and Pages refused it. The job now queues in group `pages` without cancelling | |
| [ISSUE-029](ISSUE-029_owner-commands-fail-or-silently-skip-from-the-wrong-folder_12142026.md) | 2026-12-14 | M5 | tooling | Commands given to the owner fail, or silently skip, when run from the wrong folder | workaround | Commands ran in another folder or in a terminal still busy with a live run, and `&&` chains stopped silently. Every command now starts with a `cd` to the repo root and commits run in a second tab. A multi-line quoted commit message also never ran (2026-12-17); commits are now one line with `git commit -F` | |
| [ISSUE-030](ISSUE-030_live-metrics-run-stops-with-model-load-failed_12152026.md) | 2026-12-15 | M5 | eval | The live metrics run stops with ModelError load_failed and writes no results file | workaround | Transient: the model loaded on the next three runs. ModelError now keeps WebLLM's error so a repeat names its cause | |
| [ISSUE-031](ISSUE-031_ci-unit-tests-time-out-on-the-trainer-out-of-fold-test_12162026.md) | 2026-12-16 | M5 | test | CI unit tests time out on the trainer's out-of-fold threshold test (5000 ms), so the deploy is skipped | resolved | The test trained the scorer once per paper (22 calls) when papers in a fold share a training set; it now trains once per fold (6 calls), 2389 ms → 662 ms locally, assertions unchanged. Fixed in 5b06c3d; CI run 49731534477 on 6f0f127 passed (the first push didn't reach GitHub) | |
| [ISSUE-032](ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md) | 2026-12-16 | M5 | eval | The learned metric scorer misses the development bar in every held-out rotation (recall 0.345 / 0.500 / 0.483), so the metrics gate can't be reached | workaround | Parked by SPEC-034: dev1 recall capped at 0.741 because `or`/`rr` fall below `MIN_POSITIVES` when dev1 is held out, and 358 labels are too few; T-019 closed as not passed; reopen by balanced folds or more labels | |
| [ISSUE-033](ISSUE-033_ci-browser-test-still-expects-answer-off-tag-on-admin-page_12172026.md) | 2026-12-17 | M2 | test | The first CI run with the answer on fails one browser test: the admin page's answer section has no "Off on the site" tag | resolved | `e2e/admin.spec.ts` still listed `answers` as switched off; the page was right (`SHOW_ANSWER` is `true`). The test now checks rank and metrics tagged, answers and search not; CI passed on the fix | b1e59b8 |

> **Note**
> The frontmatter fields in each issue map one-to-one onto GitHub issue labels and fields. If the project later gets a GitHub remote, the entries can be imported.
