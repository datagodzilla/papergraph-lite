# PaperGraph Lite: Build and Installation Log
*Created: 2026-12-01 20:15 EST*

**Bottom line:** M0 Foundation is signed off (Max, 2026-12-01 19:53 EST, `### GATE-M0 signed off` in [decisions.md](../00_PROJECT_TRACKER/decisions.md)), and M1 Live search is the current milestone at 0 of 16 points. The tracker is GREEN at 18.8% (9 of 48 points), with 6 of 26 tasks and 1 of 5 gates done, and this log is synced to commit `151b94f`. Nothing is deployed, and CI hasn't run on GitHub because the repository doesn't exist yet.

The milestone line shows where the build stands:

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12012026.png)

*The pointer marks M1 Live search, the current milestone. M0 is 100% (9 of 9 points); M1 is 0 of 16, M2 0 of 11, M3 0 of 7 and M4 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml` through `tracker_to_spec.py`.*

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
| `@langchain/core` | 1.5.1 (waiting for Max, D10) | `web/package.json` | Required by `@langchain/langgraph` |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.3 | `web/package.json` | Styles |
| `vitest` | 5.1.2 | `web/package.json` | Unit tests |
| `jsdom` | 29.1.1 (waiting for Max, D10) | `web/package.json` | Reading XML in tests |
| `yaml` | 2.9.1 (waiting for Max, D10) | `web/package.json` | Checking the workflow file in tests |
| `eslint-config-next` | 16.4.6 | `web/package.json` | Lint rules |
| `@playwright/test` | `^1.65.0` (range) | `web/package.json` | Browser tests |
| `typescript`, `eslint` | `^5`, `^9` (ranges) | `web/package.json` | Type check, lint |
| `@types/node` | `^22` (range; waiting for Max, D10) | `web/package.json` | Node types for `vitest` 5.1.2 |
| `pytest` | 9.1.1 | `requirements-dev.txt` | Python tests |
| `PyYAML`, `markdown-it-py` | 6.0.3, 4.3.0 (uncommitted) | `requirements-dev.txt` | Summary hub (SPEC-003) |

Four of these, `@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1 and `@types/node` `^22`, are installed but still marked "Waiting for Max" under SPEC-002 D10. The UI kit packages (`@base-ui/react`, `lucide-react` and others) use ranges and aren't listed.

Every GitHub Action in [ci.yml](../.github/workflows/ci.yml) is pinned to a full commit hash, with its release after it:

| Action | Release |
| -- | -- |
| `actions/checkout` | v7.0.1 |
| `actions/setup-python` | v7.1.0 |
| `actions/setup-node` | v7.1.0 |
| `actions/upload-pages-artifact` | v5.0.0 |
| `actions/deploy-pages` | v5.0.1 |

The site has no keys and no `.env` file. CI reads one repository variable, `PAGES_ENABLED`, which keeps deployment off until Max sets it to `true`, and builds with `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`.

## Project Data Requirements

The app reads live public data and stores none of it. Tests and fixtures stay synthetic (SPEC-002 D7), and nothing comes from MIMIC or any patient record.

These are the data sources and their rules:

- **PubMed** through NCBI E-utilities (`https://eutils.ncbi.nlm.nih.gov`), called from the visitor's browser only.
- **NIH iCite** (`https://icite.od.nih.gov`) for citation counts, also called from the browser only.
- Both origins are allowlisted in [web/lib/config.ts](../web/lib/config.ts) and repeated in the content security policy (CSP).
- [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) (accepted 2026-12-01): every E-utilities request sends `tool=papergraph-lite`, never `email` or `api_key`. Every page shows NLM's attribution and NCBI's policies link. Plan Tasks 6 and 10 build these.

**Nothing has been loaded yet:** no data has been fetched or stored. M1 needs 10 questions written by Max and labels for 30 abstracts (T-010, not started). The labels hold PMIDs and values, not abstract text.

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

These steps came after sign-off and aren't committed yet:

- `npm audit fix` applied per DECISION-AUDIT-20261201, so the lockfile now has `cross-spawn` 7.1.2. Who ran it is not recorded. `npm audit` couldn't be re-run in the sandbox because the registry is blocked.
- The summary hub and traceability generators, ported from `_TEMPLATE` ([SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md), accepted), with Makefile targets `summary` and `traceability`.

**Steps run in Max's terminal.** The default build and the browser tests. `web/test-results/.last-run.json` read `"passed"` at 19:34. Max's own output wasn't pasted, so everything else is not recorded.

**Data loaded.** None.

**Gate status and evidence.** Signed off by Max on 2026-12-01 at 19:53 EST: "M0.G signed off." The evidence at sign-off, from decisions.md:

- All three plan tasks passed their agent reviews, each after one fix round.
- Unit tests 47/47, typecheck and lint, run by Claude in the sandbox.
- Webpack build, CSP move and `check:css`, run by the Task 1 agent.
- Issue-log test 5/5 in the project's `.venv`.
- `web/test-results/.last-run.json` read `"status": "passed"` at 19:34.

Re-checked in this sync (2026-12-01 20:14, Claude Code, sandbox): `npm --prefix web test` 47/47, typecheck and lint clean, and `.venv/bin/python -m pytest -q` 88 passed.

**Open items.** The sign-off doesn't settle these:

- The SPEC-002 D10 package pins.
- The test-first gaps in Tasks 1 and 2.
- `check:css` can pass on its own script text.
- `web/next-env.d.ts` isn't in `.gitignore`.
- LangGraph may put `LANGSMITH` text into the built site (AC2). Settle it before Task 9.
- CI hasn't run on GitHub, and pytest hasn't run on Python 3.11.
- The tracker reports 4 DRIFT tasks. Their evidence text "GATE-M0 signed off 2026-12-01" doesn't match the decisions.md heading `### GATE-M0 signed off`. The sign-off exists; it's a wording mismatch.
- ISSUE-001 to ISSUE-008 are all at workaround status ([issue index](../00_LOGS/README.md)).

## M1 Live Search

**Goal and gate criteria.** Deliver search, cards, highlights, metrics, the table and diagnostics: the first working app. The gate requires the M1 thresholds in SPEC-001 §6 and AC3 to AC10, after which Max decides on the first public release.

**Tasks.** 0 of 8 items including the gate, 0 of 16 points, 0%.

Here are the M1 tasks from the tracker:

| ID | Task | Owner | Points | Status |
| -- | -- | -- | --: | -- |
| T-010 | 10 questions and labels for 30 abstracts | Max | 2 | todo |
| T-011 | Input and scope guards (R16, AC9) | Claude | 2 | todo |
| T-012 | PubMed client, query rules and parser (AC3 to AC5) | Claude | 3 | todo |
| T-013 | Highlights, metrics, criteria and study type (AC6, AC7) | Claude | 3 | todo |
| T-014 | Results screen, table and citation counts (AC8) | Claude | 3 | todo |
| T-015 | Diagnostics panel and privacy notice (AC10) | Claude | 1 | todo |
| T-016 | Scoring scripts for the M1 thresholds | Claude | 1 | todo |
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

**Tools installed or used.** None beyond M0's.

**Build steps by Claude Code.** Not started in the tracker. At 20:15 another session created uncommitted `web/lib/guards/` and `web/tests/guards/` (input and scope guards, plan Task 4 / T-011). The tracker still shows T-011 as todo, and these files weren't in the 47-test run.

**Steps run in Max's terminal.** None recorded.

**Data loaded.** None.

**Gate status and evidence.** Not started.

**Open items.** [ISSUE-009](../00_LOGS/ISSUE-009_bake-test-cannot-write-replay-file_12012026.md) is filed against M1 at workaround status: the template bake test can't write cookiecutter's replay file. T-011 needs its tracker update once its tests are run.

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

**Open items.** Not started.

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

Max runs every git command (`CLAUDE.md`), so each commit is listed as Claude Code's work, committed by Max.

Here is every commit and sign-off so far, oldest first:

| Date and time | Commit | Who | Step | Module |
| -- | -- | -- | -- | -- |
| 2026-12-01 18:55 | `7d98631` | Claude Code, committed by Max | Static site shell with network limits | M0 |
| 2026-12-01 18:55 | `ee8b651` | Claude Code, committed by Max | CI checks and a main-only deploy that starts off | M0 |
| 2026-12-01 19:34 | `7e52d5d` | Claude Code, committed by Max | Replace the template app with the browser stack | M0 |
| 2026-12-01 19:53 | none | Max | Signs off the M0 gate | M0.G |
| 2026-12-01 20:13 | `151b94f` | Claude Code, committed by Max | Licence briefs (OMOP file licence for T-031, repository licence) and SPEC-004 | M1 (spec) |

The next sync resumes from the commit in this marker.

<!-- etl-log:last-commit 151b94f -->

## Next Steps

These come next, in order:

1. Max commits the uncommitted M0 close-out work.
2. Fix the 4 DRIFT evidence refs through the project-tracker agent, with Max's OK.
3. Max decides the SPEC-002 D10 pins.
4. Finish M1 Task 4 (T-011) and record it in the tracker.
5. Max writes the 10 questions and labels 30 abstracts (T-010).
