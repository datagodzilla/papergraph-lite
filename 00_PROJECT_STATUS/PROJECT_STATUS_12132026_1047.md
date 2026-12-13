# PaperGraph Lite: Project Status
*Created: 2026-12-13 10:47 EST*

**Bottom line:** **M4 is five of seven plan tasks in: the `/admin` page is committed, passed CI and is deployed (`322dc14`), on top of the weekly search eval, its workflow and the data loaders. The tracker still reads 89.2%, because T-040, T-041 and M4.G are recorded only when the plan finishes.** Two steps remain before Max's gate run: Task 6 (the privacy notice checked against the site's real requests) and the final whole-branch review. The pre-push check fails on HEAD for an environment reason, not a code fault: two admin tests ask real `git` about history, and the check's clean copy has no `.git`. That is ISSUE-025, open, with its regression test written and the fix not yet made.

![Vertical milestone line, 89.2% complete overall, pointer at M4 Admin. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12132026_1047.png)

*Figure 1. The pointer is on M4, set by hand: M4's build plan has 5 of its 7 tasks committed, but the tracker records M4's tasks (T-040, T-041) only when the plan's parts finish, so M4 still shows 0 of 6 points. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 10:45 EST on 2026-12-13.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 10:47) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | **In progress: plan Tasks 1 to 5 of 7 committed and pushed; Task 6 and the final review next; gate not run** |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013 and SPEC-029. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M4. Task 5 (the `/admin` page and its footer link) passed its review (spec compliant, 0 Critical, 0 Important); two of its seven minors were fixed before the commit and five are logged for T-053. Next are Task 6 (the privacy notice checked against the site's real requests, AC9, D17), the final whole-branch review, and Task 7, Max's gate run. No gate run yet.

<!-- toc -->
## Contents

- [Status](#status)
- [What the Project Is For](#what-the-project-is-for)
- [What Works Today](#what-works-today)
- [How Far We've Come](#how-far-weve-come)
- [What Isn't Built Yet](#what-isnt-built-yet)
- [Tracker Problems to Fix](#tracker-problems-to-fix)
- [Known Limits](#known-limits)
- [Next Steps](#next-steps)

<!-- /toc -->

## Status

**M4's page is built, passes CI and is deployed; two plan tasks and the gate remain, and the pre-push check needs the ISSUE-025 fix.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 89.2% of points (66 of 74) and 37 of 42 tasks done; 0 in progress, 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
  - Left: T-040, T-041, M4.G and T-053 in M4 (6 points), and T-019 in M5 (2 points).
- **Evidence:** 0 DRIFT and 0 READY.
- **Forecast:** not meaningful; baseline v1 is only proposed and has no finish date.
- **This status describes:** `322dc14` (M4 Task 5). GitHub's `main` is also at `322dc14` (checked through the GitHub API at 10:45 EST).
- **CI:** run `49129556076` on `322dc14` passed python, web (lint, type check, unit tests, three site builds and the browser tests, including the new `/admin` tests) and deploy, finishing at 10:47 EST. The run before it, `49127819282` on `b907a46`, also passed.
- **Checks run for this status:** vitest 1,422 of 1,422 passed in 62 files on the Task 5 code, with type check and lint clean. `check-committed` fails on `322dc14` with 2 of 1,422 vitest tests failing in the clean copy (ISSUE-025, recorded by the other session at 10:39).
- **Working tree:** the other session's uncommitted 10:19 progress records, ISSUE-025 and its regression test `test_tests_that_read_git_history_pass_in_the_clean_copy_regression` in `tests/test_check_committed.py`. No uncommitted product code.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and traces every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. The answer and MedCPT models load only in test and eval builds. Tests and fixtures are synthetic (SPEC-002 D7); there is no patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with ranked article cards, study-type labels, a comparison table, local diagnostics and a privacy notice; `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`. M4 adds a static `/admin` page built from committed files in `eval/results/` and `eval/deploys.json`, public fields only (SPEC-029).
- **How it gets built:** spec first, then failing tests, then code, with a fresh reviewer per task and a whole-branch review before each gate. One fixed LangGraph.js graph runs in the browser; code builds the query and filters the evidence, and WebLLM only picks which offered sentences to quote.
- **Who decides:** Max accepts specs, signs off every gate, labels gold data, rates ranking pairs, reviews answers, decides releases, runs every git command and controls deploys. Agents never push, deploy, lower a threshold or weaken a test; hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, presenters using the user manual and marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search, with metrics, answer and MedCPT hidden. Every push to `main` deploys; the last deploy job passed on `322dc14` (run `49129556076`) |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases; the M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported). Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (M4 Tasks 1 and 2, `5d4fbfb`, `d3f1336`) | Search run script, LangSmith upload to `papergraph-lite-search`, and `search-eval.yml` (weekly and manual only). GitHub lists the workflow as active; it has not run yet, and a push does not start it |
| `/admin` page (M4 Tasks 3 to 5, `647744e`, `56985d5`, `322dc14`) | Static page with search, answers, rank and metrics sections (each with date, commit and verdict, "Not run" when empty, "Off on the site" tags), the checks text, deploy history and a public-page notice; footer link "Eval scores and deploys". 19 view-model unit tests and 9 browser tests |
| Deferred minors | `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`: 30 rows, 28 open; T-053 triages them. Task 5's 5 logged minors are not on it yet |
| Issue log | 25 entries: 11 resolved, 13 at `workaround`, 1 open (ISSUE-025) |
| Metrics v2 | Not built (M5) |

## How Far We've Come

- **Decided by Max:** ACCEPT-SPEC-029-20261213 (unchanged since 10:19).
- **Committed since the last status (10:19, at `b907a46`):** 1 commit, `322dc14`, M4 Task 5 (T-041, part 3): the `/admin` page, its two components, the view model, the footer link, 19 unit tests and the browser tests; `notice.spec.ts` now covers `/admin`.
- **Task 5 review:** spec compliant and approved, 0 Critical, 0 Important, 7 Minor. Two were fixed before the commit: the off tag printed "medcpt ranking", and the checks browser test could not fail. The fixes came with a new unit test, "keeps product names as written in the off tag", which failed before the fix and passes after it. The checks test now insists on the exact local text.
- **Pushed:** `b907a46` and `322dc14` are on GitHub. The first push attempt didn't land; the second did.
- **Last status's open items:** the `check-committed` failure is now ISSUE-025 with a regression test. Still open: where SPEC-027's gate sits in the tracker, SPEC-017's status, ISSUE-022's commit field and SPEC-028's three questions.

## What Isn't Built Yet

- **ISSUE-025 fix:** make the pre-push check's clean copy carry git history (for example a local clone at HEAD instead of an archive), so the two history tests run as they do in CI. Its regression test is written and uncommitted.
- **M4 Task 6:** the privacy notice checked against the site's real requests (AC9, D17).
- **Final whole-branch review,** with T-053's triage of the deferred minors.
- **M4 Task 7:** the M4 gate run (M4.G), Max's step: build, a manual `search-eval.yml` run, LangSmith plan limits, the deployed `/admin` page and the gate record.
- **Shipping MedCPT:** needs its own decision spec first (deferred minor m1).
- **Public answer:** its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4.

## Tracker Problems to Fix

1. **`check-committed` fails on HEAD (`322dc14`), ISSUE-025:** the pre-push check blocks a clean push until its copy carries git history. CI is not affected, because its checkout uses `fetch-depth: 0`.
2. **M4 progress is invisible in the tracker:** 5 of the plan's 7 tasks are committed, but T-040 and T-041 stay `todo` until their parts finish, so the figure shows M4 at 0%.
3. **Task 5's 5 logged minors are not in `DEFERRED_MINORS_12132026.md` yet:** they are in the build ledger only; T-053 can't triage what isn't on its list.
4. **Deploy history covers releases only:** every push to `main` deploys, but `eval/deploys.json` lists the two 2026-12-07 releases (by design, SPEC-029 D15). Which later deploys to list is Max's call at the gate.
5. **SPEC-027 sits under a signed-off milestone:** its 11 tasks are in M3, and its gate result is a decision row, not a gate task.
6. **STALE NOTE, SPEC-017:** its Status row still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
7. **ISSUE-022 `commit:` field is empty:** closed in `8055237`; the field waits for Max's hash.
8. **SPEC-028's three open questions have no task.**
9. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The deployed `/admin` page has not been looked at:** CI deployed it with `322dc14`, and its browser tests passed in CI, but no one has opened the live page yet. The dark-mode badge check against the mockup is Max's.
- **The weekly workflow has not run on GitHub yet:** its tests are unit tests of the workflow file.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds run only in Max's terminal or CI:** Turbopack can't bind a port in the sandbox (ISSUE-001).

## Next Steps

1. **Max with Claude:** fix ISSUE-025 so `check-committed` passes on HEAD, then close the issue with its regression test.
2. **Claude:** M4 Task 6, the privacy notice checked against the site's real requests.
3. **Claude, then Max:** the final whole-branch review, adding Task 5's minors to the deferred list for T-053's triage.
4. **Max:** M4 gate run (Task 7): a manual `search-eval.yml` run, LangSmith plan limits, the deployed `/admin` page, and which deploys `eval/deploys.json` should list.
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 hash and SPEC-028's three questions.
