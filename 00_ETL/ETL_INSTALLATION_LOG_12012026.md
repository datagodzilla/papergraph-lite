# PaperGraph Lite: Build and Installation Log
*Created: 2026-12-01 20:15 EST*

**Bottom line:** M1 Live search's code is built and agent-reviewed (plan Tasks 4 to 11), and Max's gold data is committed. The tracker is GREEN at 18.8% (9 of 48 points), with 6 of 26 tasks done, 1 of 5 gates done and 0 DRIFT. This log is synced to HEAD `6208fdb` (2026-12-03, pushed). The fast checks pass (vitest 448 of 448, tsc and lint clean, pytest 93 passed), and the home page, SPEC-006 and the `check:css` fix are now committed. CI's `python` job passes, but its `web` job fails at "Browser tests" (runs 47212136732 and 47214345590), so the `deploy` job is skipped. Nothing is deployed, and `PAGES_ENABLED` isn't set.

Four steps stand before the M1 gate:

1. Read and fix the browser-test failure.
2. Get CI green.
3. Max runs the scoring (plan Task 11 Step 5) on Max's Mac.
4. Max signs off M1.G.

The milestone line shows where the build stands:

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12032026.png)

*The pointer marks M1 Live search, the current module (M1), at 18.8% overall (9 of 48 points). M0 is 100% (9 of 9 points); M1 is 0 of 16 because T-011 to T-016 are in review and T-010 is in progress, and unfinished tasks earn no points; M2 is 0 of 11, M3 0 of 7 and M4 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml` through `tracker_to_spec.py`.*

<!-- toc -->
## Contents

- [How to Read and Update This Log](#how-to-read-and-update-this-log)
- [Environment and Tools](#environment-and-tools)
- [Project Data Requirements](#project-data-requirements)
- [M0 Foundation](#m0-foundation)
- [M1 Live Search](#m1-live-search)
- [M2 Cited Answer](#m2-cited-answer)
- [M3 Better Ranking and Concepts](#m3-better-ranking-and-concepts)
- [M4 Admin](#m4-admin)
- [Build Steps by Date](#build-steps-by-date)
- [Next Steps](#next-steps)

<!-- /toc -->

## How to Read and Update This Log

This log is for Max, and for anyone reviewing the public repository, who needs to know what was built, with which tools, and what evidence backs each gate. Read the bottom line first, then the module you're working on.

PaperGraph Lite is a browser-only static site with no ETL and no database, so **this file holds the project's build and installation history**. It keeps the `ETL_INSTALLATION_LOG_` name because the summary hub (`scripts/project_summary.py`) shows the newest `00_ETL/ETL_INSTALLATION_LOG_*.md` in its "ETL documentation" tab.

Follow these rules when you update it:

- Take every count, hash, date and version from a file or from git output. Write "not recorded" when there's no evidence.
- Take points and task counts from [tasks.yaml](../00_PROJECT_TRACKER/tasks.yaml), and gate sign-offs from [decisions.md](../00_PROJECT_TRACKER/decisions.md).
- Add one row per commit or sign-off to Build Steps by Date, then move the `etl-log:last-commit` marker to the new HEAD.
- Keep it public-safe: no local absolute paths, email addresses, keys, abstracts or article text.

## Environment and Tools

Versions here come only from the pinned files. A range such as `^5` isn't an exact pin, and `<pin>` marks a version nobody has pinned yet.

These are the runtimes and packages the build uses:

| Tool | Version | Pinned in | Used for |
| -- | -- | -- | -- |
| Node.js | 22 (CI); v22.19.0 local | `ci.yml` `node-version` | Build, unit and browser tests |
| Python | 3.11 (CI); 3.14.7 in local `.venv` | `ci.yml` `python-version` | Issue-log and summary hub tests |
| `next` | 16.4.6 | `web/package.json` | Static export under `/papergraph-lite/` |
| `react`, `react-dom` | 19.3.0 | `web/package.json` | UI |
| `@langchain/langgraph` | 1.7.5 | `web/package.json` | The fixed browser graph (from plan Task 9) |
| `@langchain/core` | 1.5.1 (approved, D10) | `web/package.json` | Required by `@langchain/langgraph` |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.3 | `web/package.json` | Styles |
| `vitest` | 5.1.2 | `web/package.json` | Unit tests |
| `jsdom` | 29.1.1 (approved, D10) | `web/package.json` | Reading XML in tests |
| `yaml` | 2.9.1 (approved, D10) | `web/package.json` | Checking the workflow file in tests |
| `eslint-config-next` | 16.4.6 | `web/package.json` | Lint rules |
| `@playwright/test` | `^1.65.0` (range) | `web/package.json` | Browser tests |
| `typescript`, `eslint` | `^5`, `^9` (ranges) | `web/package.json` | Type check, lint |
| `@types/node` | `^22` (range; approved, D10) | `web/package.json` | Node types for `vitest` 5.1.2 |
| `tsx` | 4.23.15 | `web/package.json` (devDependency, exact pin) | Runs `score:search` and `score:metrics` (DECISION-TS-RUNNER-20261202) |
| `pytest` | 9.1.1 | `requirements-dev.txt` | Python tests |
| `PyYAML`, `markdown-it-py` | 6.0.3, 4.3.0 (committed in `f879131`) | `requirements-dev.txt` | Summary hub (SPEC-003) |

Four of these, `@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1 and `@types/node` `^22`, waited for Max under SPEC-002 D10. **Max approved all four** (APPROVAL-D10-PINS-20261201); the approval is recorded in decisions.md but not committed yet. The UI kit packages (`@base-ui/react`, `lucide-react` and others) use ranges and aren't listed.

Every GitHub Action in [ci.yml](../.github/workflows/ci.yml) is pinned to a full commit hash, with its release after it:

| Action | Release |
| -- | -- |
| `actions/checkout` | v7.0.1 |
| `actions/setup-python` | v7.1.0 |
| `actions/setup-node` | v7.1.0 |
| `actions/upload-pages-artifact` | v5.0.0 |
| `actions/deploy-pages` | v5.0.1 |

The site has no keys and no `.env` file. CI reads one repository variable, `PAGES_ENABLED`, which keeps deployment off until Max sets it to `true`, and builds with `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`.

The Makefile gains `check-committed` (`scripts/check_committed.sh`, commit `8b74647`). It runs lint, typecheck and unit tests on `git archive HEAD`, so it checks exactly what's committed, but it doesn't run the production build or the browser tests. Commit `cf2e90e` made it run pytest too and list every uncommitted file.

In the sandbox, `npm run score:*` can't start, because tsx's IPC socket is refused ([ISSUE-011](../00_LOGS/ISSUE-011_score-scripts-cannot-start-under-npm-run_12022026.md)). The workaround is `node --import tsx scripts/score-search.ts`.

The repository is licensed under Apache-2.0, with a `NOTICE` file (DECISION-LICENCE-20261201, commit `6fbe7f5`).

## Project Data Requirements

The app reads live public data and stores none of it. Tests and fixtures stay synthetic (SPEC-002 D7), and nothing comes from MIMIC or any patient record.

These are the data sources and their rules:

- **PubMed** through NCBI E-utilities (`https://eutils.ncbi.nlm.nih.gov`), called from the visitor's browser only.
- **NIH iCite** (`https://icite.od.nih.gov`) for citation counts, also called from the browser only.
- Both origins are allowlisted in [web/lib/config.ts](../web/lib/config.ts) and repeated in the content security policy (CSP).
- [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) (accepted 2026-12-01): every E-utilities request sends `tool=papergraph-lite`, never `email` or `api_key`. Every page shows NLM's attribution and NCBI's policies link. Plan Tasks 6 and 10 build these.
- Plan Task 6 (`58ac128`) built the request half: `web/lib/config.ts` sets `NCBI_TOOL="papergraph-lite"`, and the client sends no `email` or `api_key`. The attribution and policies link came with Task 10 (T-015, built in `e069d7d`, now in review).
- SPEC-005 (accepted by Max, ACCEPT-SPEC-005-20261201) sets the request limits in `web/lib/config.ts`: `REQUEST_TIMEOUT_S=15` and `RETRY_BACKOFF_MS=1000` (D1, D2).

**Nothing is loaded into a database:** the app fetches live data and stores none. M1's gold data (T-010) is committed, and it holds PMIDs and values only, never abstract text:

- `eval/questions.json`: 10 questions written by Max before any results were seen (`757b9bf`).
- `eval/metric_labels.json`: 30 abstracts and 115 labelled values (41 `hr`, 26 `n`, 19 `auc`, 12 `rr`, 11 `or`, 6 `follow_up`), with 6 abstracts that have none. Max labelled them directly from PubMed, without the app's output (`12354ca`, `dc8d676`).
- `eval/relevance.json`: not yet. It comes after `score:search`.

Max's labelling review pages are in a git-ignored `evals/` folder. The T-010 templates (`eval/templates/`, `web/tests/evals/templates.test.ts`) exist but aren't committed.

## M0 Foundation

**Goal and gate criteria.** Deliver the static site shell, the test setup and CI ([SPEC-001 §7](../docs/specs/SPEC-001-project.md)). The gate requires AC1 (the site builds and opens under its repository path) and AC2 (no keys in the build, and requests to other addresses are blocked), plus CI's commands passing on Max's Mac.

**Tasks.** 5 of 5 tasks and the gate are done: 6 of 6 items, 9 of 9 points, 100%.

Here are the M0 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-000 | Review and accept SPEC-001 and SPEC-002 | Max | 1 | done |
| T-001 | Check that the template's tests pass | Max | 1 | done |
| T-002 | Write the M0 and M1 build plan | Claude | 1 | done |
| T-003 | Site shell and reused UI (AC1, AC2) | Claude | 3 | done |
| T-004 | CI, deploy off, template app removed (D12, AC18) | Claude | 2 | done |
| M0.G | M0 gate | Max | 1 | done |

**Tools installed or used.** Node 22, the `web/package.json` dependencies, Playwright's Chromium, the project `.venv` with `requirements-dev.txt`, and superpowers subagent-driven development.

**Build steps by Claude Code.** One agent built each plan task, and each task passed agent review after one fix round. Max committed each step:

1. `7d98631`: the static site shell with network limits. A Next.js static export under `/papergraph-lite/`; `scripts/csp-first.mjs` moves the CSP tag before anything loads; `allowedFetch` reaches only NCBI and iCite. Adds 16 unit tests and 5 Playwright browser tests.
2. `ee8b651`: CI, with `python` and `web` jobs and a `deploy` job that runs only on `main` when `PAGES_ENABLED` is set. Actions pinned to hashes, with 31 workflow tests.
3. `7e52d5d`: removed the template's 21 Python files (APPROVAL-DELETE-20261201). Adds the README, `CLAUDE.md`, the workflow doc, SPEC-000 to SPEC-002, and issues ISSUE-001 to ISSUE-008.

These steps came after sign-off, and Max has now committed them:

- `75b751d`: `npm audit fix` applied per DECISION-AUDIT-20261201, lockfile only, so the lockfile now has `cross-spawn` 7.1.2. Who ran it is not recorded. `npm audit` couldn't be re-run in the sandbox because the registry is blocked.
- `f879131`: the summary hub and traceability generators, ported from `_TEMPLATE` ([SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md), accepted), with Makefile targets `summary` and `traceability`. `requirements-dev.txt` adds `PyYAML==6.0.3` and `markdown-it-py==4.3.0`.
- `6fbe7f5`: the Apache-2.0 licence and `NOTICE` (DECISION-LICENCE-20261201).
- `b004c08`: `.gitignore` keeps the private status archive out of the repository.
- `f65e524` and `67ca803`: records only (the M0 sign-off and progress sync; the licence decision, lessons pairs and issue-log updates).

**Steps run in Max's terminal.** The default build and the browser tests. `web/test-results/.last-run.json` read `"passed"` at 19:34. Max's own output wasn't pasted, so everything else is not recorded.

**Data loaded.** None.

**Gate status and evidence.** Signed off by Max on 2026-12-01 at 19:53 EST: "M0.G signed off." The evidence at sign-off, from decisions.md:

- All three plan tasks passed their agent reviews, each after one fix round.
- Unit tests 47/47, typecheck and lint, run by Claude in the sandbox.
- Webpack build, CSP move and `check:css`, run by the Task 1 agent.
- Issue-log test 5/5 in the project's `.venv`.
- `web/test-results/.last-run.json` read `"status": "passed"` at 19:34.

Re-checked in this sync (2026-12-01 20:14, Claude Code, sandbox): `npm --prefix web test` 47/47, typecheck and lint clean, and `.venv/bin/python -m pytest -q` 88 passed.

After sign-off, GitHub Actions passed at `d1958c6` (run 46788038671), including the default (Turbopack) build, which resolved ISSUE-001. Later runs are not checked.

**Open items.** These are now settled:

- The SPEC-002 D10 package pins: Max approved them (APPROVAL-D10-PINS-20261201, in decisions.md, committed in `6208fdb`).
- `web/next-env.d.ts` is in `.gitignore` (DECISION-NEXTENV-20261201, not committed yet).
- CI has run on GitHub and passed at `d1958c6`. Whether that run settles pytest on Python 3.11 is not recorded.
- The 4 DRIFT tasks are fixed; the tracker reports 0 DRIFT.
- ISSUE-001 is resolved. The [issue index](../00_LOGS/README.md) now has 12 entries: 3 resolved (ISSUE-001, ISSUE-010, ISSUE-012) and 9 at workaround status.
- LangGraph putting `LANGSMITH` text into the built site (AC2) is answered by SPEC-006: ship LangGraph without LangSmith's client and scan the site for real keys. Max accepted it per its header, and it's applied in Task 9 (see M1).
- `check:css` could pass on its own script text, because Tailwind generated `.h-64` from the check's own text. Fixed in `a3d245c` (DECISION-CHECKCSS-FIX-20261203): `web/app/globals.css` gained `@source not` for `../scripts`, `../tests` and `../e2e`, `web/scripts/check-css.mjs` requires only `.flex{` and `.w-full{`, and the regression test `web/tests/check-css.test.ts` is committed. ISSUE-012 is resolved.

These are still open:

- The test-first gaps in Tasks 1 and 2.

## M1 Live Search

**Goal and gate criteria.** Deliver search, cards, highlights, metrics, the table and diagnostics: the first working app. The gate requires the M1 thresholds in SPEC-001 §6 and AC3 to AC10, after which Max decides on the first public release.

**Tasks.** 0 of 8 items done, 0 of 16 points, 0%. T-011 to T-016 are in review, T-010 is in progress and M1.G is to do. Tasks not yet done earn no points.

Here are the M1 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-010 | 10 questions and labels for 30 abstracts | Max | 2 | in_progress |
| T-011 | Input and scope guards (R16, AC9) | Claude | 2 | review |
| T-012 | PubMed client, query rules and parser (AC3 to AC5) | Claude | 3 | review |
| T-013 | Highlights, metrics, criteria and study type (AC6, AC7) | Claude | 3 | review |
| T-014 | Results screen, table and citation counts (AC8) | Claude | 3 | review |
| T-015 | Diagnostics panel and privacy notice (AC10) | Claude | 1 | review |
| T-016 | Scoring scripts for the M1 thresholds | Claude | 1 | review |
| M1.G | M1 gate | Max | 1 | todo |

The [build plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) works through M1 in this order:

1. Task 4: input and scope guards (T-011).
2. Task 5: query rules.
3. Task 6: PubMed client and parser.
4. Task 7: highlights.
5. Task 8: metrics and study type.
6. Task 9: the graph and results screen.
7. Task 10: diagnostics and the privacy notice.
8. Task 11: scoring scripts (T-010, T-016).

**Tools installed or used.** M0's tools, plus `tsx` 4.23.15 for the scoring scripts.

**Build steps by Claude Code.** Plan Tasks 4 to 11 are built, one agent per task, and Max committed each step:

- `d1958c6` (Task 4): input and scope guards (T-011; R16, AC9), with 74 guard tests. Passed agent review after one fix round.
- `15b1c81`: SPEC-005, the request time limit and retry backoff, accepted by Max (ACCEPT-SPEC-005-20261201). A record, not code.
- `22a11bc` (Task 5): fixed PubMed query rules (T-012 part 1, AC3). Passed first review.
- `58ac128` (Task 6): live PubMed client and parser (T-012 part 2, AC4, AC5). It follows SPEC-004 (`tool=papergraph-lite`, no `email` or `api_key`), and `web/lib/config.ts` adds `NCBI_TOOL="papergraph-lite"`, `REQUEST_TIMEOUT_S=15` and `RETRY_BACKOFF_MS=1000` (SPEC-005 D1, D2). Passed first review.
- `8ddf90e` (Task 7): evidence sentences and safe highlights (T-013 part 1, AC6). Passed first review.
- `62d337c` (Task 8): metrics and study type from abstracts (T-013 part 2, AC7). Passed agent review after one fix round.
- Task 9 (the graph, iCite with SPEC-005's limit, and the results screen; T-014) passed its agent reviews after 2 fix rounds. Its files landed in `e069d7d` and `d690d7d`.
- `e069d7d` (Task 10): local diagnostics and the privacy notice (T-015). It also carried `web/lib/graph.ts` and `results-screen.tsx` from Task 9. Passed agent review after 2 fix rounds.
- `f6794f4` (Task 11): the M1 scoring scripts (T-016). Passed agent review.
- `ba2b0be`: the final M1 review cycle's one fix wave (an e2e race, scoring errors, a unit guard and a duplicate `n`), followed by a clean re-review.
- `d690d7d`: adds the 7 files missing from the SPEC-005 and Task 9 commits (T-012, T-014).
- `2494ef0` (SPEC-007): caps the first PubMed query at 6 terms (T-012).
- `9229655` (SPEC-008): more personal words in the scope guard, with fewer false refusals (T-011).
- `a3d245c` (2026-12-03): `check:css` no longer passes on its own text (see M0 open items). Claude Code, after Max said "just fix it".
- `7fc5db7` (2026-12-03): Max committed the reviewed home page (`web/app/page.tsx`), `web/e2e/network.spec.ts`, SPEC-006 and ISSUE-011, which had been left uncommitted. CI run 47119974217 on `a3d245c` had failed in both jobs because of them.
- `cf2e90e` (2026-12-03): `make check-committed` also runs pytest and lists every uncommitted file (`scripts/check_committed.sh`, `tests/test_check_committed.py`). Another Claude Code session, with Max's approval.
- `6208fdb` (2026-12-03): progress sync of 2026-12-02 (status, docs, ETL log, matrix, hub, tracker refresh). A record, committed by Max.

**Steps run in Max's terminal.** Max wrote the 10 questions in a guided interview, labelled 30 abstracts directly from PubMed, and ran the commits and pushes. The scoring run (plan Task 11 Step 5) hasn't happened yet.

Since the last sync, Max also ran the pushes of `7fc5db7` and `6208fdb`, and `make check-committed` on `7fc5db7`: "90 passed, 2 skipped" and "check-committed: OK (7fc5db7)".

**Data loaded.** None into a database. The gold set counts are under [Project Data Requirements](#project-data-requirements).

**Gate status and evidence.** Not run. The tracker (refresh 2026-12-03 17:08) reports GREEN, 18.8% (9 of 48 points), 6 of 26 tasks, 1 of 5 gates (M0), T-010 and T-011 as READY, and 0 DRIFT.

Re-checked in this sync (2026-12-01 21:06, Claude Code, sandbox): `npm --prefix web test` 292 of 294 passed, typecheck and lint clean, and `.venv` pytest 88 passed. The 2 failures come from the uncommitted `web/tests/check-css.test.ts`, a deliberate red step for the M0 `check:css` item.

The evidence from the 2026-12-02 sync:

- A count-only check (DECISION-COUNT-CHECK-20261202) found that 4 of 10 questions returned 0 papers under the old query rule. Under SPEC-007's cap of 6 terms, all 10 return results (min 3, max 1,262).
- CI was red at `757b9bf`, `12354ca` and `dc8d676` because of missing files: runs 46792967447 and 46966690559 failed the unit tests, and run 47016978802 failed the type check.
- (2026-12-02, superseded by the 2026-12-03 sync below) `make check-committed` passes on `8b74647`. CI run 47019000086 for `8b74647` failed at the browser tests; its other steps passed. The likely cause is the uncommitted home page, which the committed `e2e/results.spec.ts` expects.
- Local checks at 21:22: unit tests 446 of 448 passed, typecheck and lint clean, and pytest 92 passed. The 2 failures are the uncommitted `web/tests/check-css.test.ts`.

The evidence from the 2026-12-03 sync:

- CI runs 47212136732 (`7fc5db7`) and 47214345590 (`6208fdb`): the `python` job passed. The `web` job passed install, lint, typecheck, unit tests, build and `check:css`, then failed at "Browser tests", and `deploy` was skipped.
- All 98 tracked `web/` and `.github/` files match the reviewed tree, so missing files are ruled out.
- The failing test isn't known yet, because reading the log needs a GitHub sign-in and Playwright can't run in the sandbox.
- Fast checks on the working tree at 17:12: vitest 448 of 448 (17 files), tsc and lint clean, and pytest 93 passed.

**Open items.** These remain before the gate:

- The browser-test failure in CI. Max runs `gh run view 47214345590 -R datagodzilla/papergraph-lite --log-failed` to find the test.
- The T-010 templates (`eval/templates/`, `web/tests/evals/templates.test.ts`) are still uncommitted.
- T-012 to T-016 have no evidence entries in `tasks.yaml`.
- [ISSUE-009](../00_LOGS/ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) and [ISSUE-011](../00_LOGS/ISSUE-011_score-scripts-cannot-start-under-npm-run_12022026.md) are at workaround status.
- The scoring run (plan Task 11 Step 5) waits for CI to go green.
- The M1 gate hasn't been run. Max signs off M1.G after the scoring run.

## M2 Cited Answer

**Goal and gate criteria.** WebLLM model test, graph, checks and LangSmith evals; the gate requires the M2 thresholds and AC11 to AC14.

**Tasks.** 0 of 5 items including the gate, 0 of 11 points, 0%.

**Tools installed or used.** Not started.

**Build steps by Claude Code.** Not started.

**Steps run in Max's terminal.** Not started.

**Data loaded.** Not started.

**Gate status and evidence.** Not started.

**Open items.** Not started.

## M3 Better Ranking and Concepts

**Goal and gate criteria.** MedCPT experiment and the OMOP file; the gate requires AC15 and AC16, the MedCPT switch decided from results, and the OMOP file published only after the licence decision.

**Tasks.** 0 of 4 items including the gate, 0 of 7 points, 0%.

**Tools installed or used.** Not started.

**Build steps by Claude Code.** Not started.

**Steps run in Max's terminal.** Not started.

**Data loaded.** Not started.

**Gate status and evidence.** Not started.

**Open items.** Not started. A draft OHDSI forum question on publishing the OMOP file (T-031 prep) is committed as `0f03166`.

## M4 Admin

**Goal and gate criteria.** The `/admin` page, live search evals and deploy history; the gate requires AC17 and AC18, and the privacy notice checked against the site's real requests.

**Tasks.** 0 of 3 items including the gate, 0 of 5 points, 0%.

**Tools installed or used.** Not started.

**Build steps by Claude Code.** Not started.

**Steps run in Max's terminal.** Not started.

**Data loaded.** Not started.

**Gate status and evidence.** Not started.

**Open items.** Not started.

## Build Steps by Date

Max runs every git command (`CLAUDE.md`), so each commit is listed as Claude Code's work, committed by Max. Docs commits are records, listed as committed by Max.

Here is every commit and sign-off so far, oldest first:

| Date and time | Commit | Who | Step | Module |
| -- | -- | -- | -- | -- |
| 2026-12-01 18:55 | `7d98631` | Claude Code, committed by Max | Static site shell with network limits | M0 |
| 2026-12-01 18:55 | `ee8b651` | Claude Code, committed by Max | CI checks and a main-only deploy that starts off | M0 |
| 2026-12-01 19:34 | `7e52d5d` | Claude Code, committed by Max | Replace the template app with the browser stack | M0 |
| 2026-12-01 19:53 | none | Max | Signs off the M0 gate | M0.G |
| 2026-12-01 20:13 | `151b94f` | Claude Code, committed by Max | Licence briefs (OMOP file licence for T-031, repository licence) and SPEC-004 | M1 (spec) |
| 2026-12-01 20:17 | `0f03166` | Record, committed by Max | Draft OHDSI forum question on publishing the OMOP file | M3 (T-031 prep) |
| 2026-12-01 20:27 | `6fbe7f5` | Claude Code, committed by Max | Apache-2.0 licence and NOTICE (DECISION-LICENCE-20261201) | Repository |
| 2026-12-01 20:28 | `75b751d` | Claude Code, committed by Max | `npm audit fix` in `web/`, lockfile only (DECISION-AUDIT-20261201) | M0 (close-out) |
| 2026-12-01 20:29 | `f879131` | Claude Code, committed by Max | Summary hub and traceability matrix from `_TEMPLATE` (SPEC-003) | M0 (close-out) |
| 2026-12-01 20:30 | `f65e524` | Record, committed by Max | M0 sign-off and progress sync | M0 (close-out) |
| 2026-12-01 20:30 | `d1958c6` | Claude Code, committed by Max | Input and scope guards, plan Task 4 | M1 (T-011) |
| 2026-12-01 20:40 | `67ca803` | Record, committed by Max | Licence decision, lessons pairs and issue-log updates | Repository |
| 2026-12-01 20:40 | `b004c08` | Claude Code, committed by Max | Keep the private status archive out of the repository | Repository |
| 2026-12-01 21:01 | `15b1c81` | Record, committed by Max | SPEC-005 request time limit and retry backoff | M1 (spec) |
| 2026-12-01 21:02 | `22a11bc` | Claude Code, committed by Max | Fixed PubMed query rules, plan Task 5 | M1 (T-012) |
| 2026-12-01 21:02 | `58ac128` | Claude Code, committed by Max | Live PubMed client and parser, plan Task 6 | M1 (T-012) |
| 2026-12-01 21:02 | `8ddf90e` | Claude Code, committed by Max | Evidence sentences and safe highlights, plan Task 7 | M1 (T-013) |
| 2026-12-01 21:03 | `62d337c` | Claude Code, committed by Max | Metrics and study type from abstracts, plan Task 8 | M1 (T-013) |
| 2026-12-01 21:09 | `757b9bf` | Max (questions, written in a guided interview), formatted by Claude Code, committed by Max | Freeze the M1 question set | M1 (T-010 part 1) |
| 2026-12-02 15:44 | `12354ca` | Max (labels, from PubMed directly), converted by Claude Code, committed by Max | Metric labels batch 1 of 3 | M1 (T-010 part 2) |
| 2026-12-02 21:04 | `e069d7d` | Claude Code, committed by Max | Local diagnostics and privacy notice, plan Task 10. Also carried `web/lib/graph.ts` and `results-screen.tsx` from Task 9 | M1 (T-015, T-014) |
| 2026-12-02 21:04 | `f6794f4` | Claude Code, committed by Max | M1 scoring scripts, plan Task 11 | M1 (T-016) |
| 2026-12-02 21:04 | `ba2b0be` | Claude Code, committed by Max | M1 final-review fixes (e2e race, scoring errors, unit guard, duplicate n) | M1 |
| 2026-12-02 21:05 | `dc8d676` | Max (labels), converted by Claude Code, committed by Max | Metric labels batches 2 and 3 (T-010 part 2 complete) | M1 (T-010) |
| 2026-12-02 21:17 | `d690d7d` | Claude Code, committed by Max | Add the 7 files missing from the SPEC-005 and Task 9 commits | M1 (T-012, T-014) |
| 2026-12-02 21:17 | `2494ef0` | Claude Code, committed by Max | Cap the first PubMed query at 6 terms (SPEC-007) | M1 (T-012) |
| 2026-12-02 21:17 | `9229655` | Claude Code, committed by Max | More personal words in the scope guard (SPEC-008) | M1 (T-011) |
| 2026-12-02 21:21 | `8b74647` | Claude Code, committed by Max | `make check-committed`: CI's fast checks on the committed tree | Repository |
| 2026-12-03 08:50 | `a3d245c` | Claude Code, committed by Max | `check:css` no longer passes on its own text (DECISION-CHECKCSS-FIX-20261203, ISSUE-012) | M0 (close-out) |
| 2026-12-03 16:56 | `7fc5db7` | Max | Commit the reviewed home page, network test, SPEC-006 and ISSUE-011 | M1 |
| 2026-12-03 17:08 | `cf2e90e` | Claude Code, committed by Max | `check-committed` also runs pytest and lists every uncommitted file | Repository |
| 2026-12-03 17:08 | `6208fdb` | Record, committed by Max | Progress sync 2026-12-02: status, docs, ETL log, matrix, hub, tracker refresh | Repository |

The next sync resumes from the commit in this marker.

<!-- etl-log:last-commit 6208fdb -->

## Next Steps

These come next, in order:

1. Max runs `gh run view 47214345590 -R datagodzilla/papergraph-lite --log-failed` in Max's terminal and reads which browser test fails.
2. Fix that test and confirm CI is green, including the browser tests.
3. Max runs plan Task 11 Step 5 on Max's Mac: `score:search`, rate the top-5 papers into `eval/relevance.json`, then `score:metrics`.
4. The project-tracker agent adds commit evidence to T-012 to T-016.
5. Max reviews T-010 to T-016 and signs off M1.G.
