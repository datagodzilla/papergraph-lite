# PaperGraph Lite: Project Status
*Created: 2026-12-13 10:19 EST*

**Bottom line:** **M4 has started: SPEC-029 is accepted, its build plan is written, and Tasks 1 to 4 of 7 are committed (the weekly search eval, its workflow, the eval-results loader and the build-info and deploy-history loaders). The tracker still reads 89.2%, because T-040, T-041 and M4.G are recorded only when the plan finishes.** Task 5, the `/admin` page itself, is being built by another session and is not committed. The pre-push check on `b907a46` fails: two new admin tests call real `git`, and `check-committed` runs in a copy without `.git`. The 28 open review findings now have one tracked list and a task to triage them (T-053).

![Vertical milestone line, 89.2% complete overall, pointer at M4 Admin. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12132026_1019.png)

*Figure 1. The pointer is on M4, set by hand: M4's build plan has 4 of its 7 tasks committed, but the tracker records M4's tasks (T-040, T-041) only when the plan's parts finish, so M4 still shows 0 of 6 points. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 10:17 EST on 2026-12-13.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 10:19) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | **In progress: plan Tasks 1 to 4 of 7 committed; Task 5 (the page) uncommitted in another session; gate not run** |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013 and now SPEC-029. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M4. The plan's last steps are Task 6 (the privacy notice checked against the site's real requests, AC9) and Task 7 (the M4 gate run, Max's). The final whole-branch review picks which of the "M4 final review" rows in `DEFERRED_MINORS_12132026.md` get fixed before the gate. No gate run yet.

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

**M4 is half built and moving; nothing is new in M0 to M3, and the pre-push check on HEAD fails for an environment reason in two new tests.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 89.2% of points (66 of 74) and 37 of 42 tasks done; 0 in progress, 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
  - Left: T-040, T-041, M4.G and T-053 in M4 (6 points), and T-019 in M5 (2 points).
  - The totals grew by 1 task and 1 point since 07:49: T-053, triage the deferred minors (`b907a46`).
- **Evidence:** 0 DRIFT and 0 READY; 37 tasks check out and 1 is pending (T-019).
- **Forecast:** not meaningful; baseline v1 is only proposed and has no finish date.
- **This status describes:** `b907a46` (2026-12-13 10:08 EST). The local `origin/main` ref is at `935a72e`, 6 commits behind; GitHub itself was not checked for this status.
- **Working tree:** another session's M4 Task 5 is uncommitted: `web/app/admin/`, `web/components/admin/`, `web/lib/admin/view.ts`, `web/e2e/admin.spec.ts`, `web/tests/admin/view.test.ts`, and edits to `web/app/page.tsx` and `web/e2e/notice.spec.ts`. This status does not count it.
- **Checks run for this status:** `check-committed: FAILED (b907a46)`. vitest 1,400 of 1,402 passed in 61 files; the 2 failures are `tests/admin/deploys.test.ts` ("every committed deploy commit exists in git") and `tests/admin/results.test.ts` ("reads every committed eval/results file"), both with `fatal: not a git repository`, because the check copies HEAD without `.git`. pytest 152 passed, 4 skipped, 1 deselected. Lint and type-check results were not reported in the check's output.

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
| Public site | The SPEC-024 search, with metrics, answer and MedCPT hidden. The last deploy check was not repeated here |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases; the M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported). Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (M4 Task 1, `5d4fbfb`) | A search run script and a LangSmith upload to the dataset `papergraph-lite-search`; the key is optional until Max checks LangSmith's plan limits (SPEC-029 open question 4) |
| Weekly workflow (M4 Task 2, `d3f1336`) | `.github/workflows/search-eval.yml`, weekly and manual only, with one keyed upload step and its tested AC18 exception; it has not run on GitHub yet |
| Admin data loaders (M4 Tasks 3 and 4, `647744e`, `56985d5`) | Eval results with public fields only, build info with a CI run link, and deploy history from `eval/deploys.json`. The page that shows them is Task 5, uncommitted |
| Deferred minors (`b907a46`) | One tracked list, `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`: 30 rows, 28 open, 2 closed; T-053 triages them |
| Issue log | 24 entries: 11 resolved, 13 at `workaround`, 0 open; unchanged since 07:49 |
| Metrics v2 | Not built (M5) |

## How Far We've Come

- **Decided by Max:** ACCEPT-SPEC-029-20261213. The admin page is built from committed results, every kind shows whatever its switch ("Show all, labelled"), and the weekly search eval keeps its result as a run file that Max commits.
- **Committed since the last status (07:49, at `0bf495a`):** 7 commits.
  - `935a72e`: the 07:49 status record.
  - `f9c6bd1`: SPEC-029 accepted and the M4 build plan (`docs/superpowers/plans/M4_BUILD_PLAN_12132026.md`).
  - `5d4fbfb`, `d3f1336`: M4 Tasks 1 and 2 (T-040): weekly search run, LangSmith upload and the weekly workflow.
  - `647744e`, `56985d5`: M4 Tasks 3 and 4 (T-041, parts 1 and 2): results loader, build info and deploy history.
  - `b907a46`: deferred minors in one list, and T-053 to triage them.
- **Last status's open items:** closed are the M4 build plan, a tracked home for the deferred minors, and amendment A2's missing ACCEPT row now has a tracked row (m7). Still open: where SPEC-027's gate sits in the tracker, SPEC-017's status, ISSUE-022's commit field, and SPEC-028's three questions.

## What Isn't Built Yet

- **M4 Task 5:** the `/admin` page and its footer link (T-041, part 3), in progress in another session.
- **M4 Task 6:** the privacy notice checked against the site's real requests (AC9, D17).
- **M4 Task 7:** the M4 gate run (M4.G), Max's step, after the final whole-branch review.
- **T-053:** triage of the 28 open deferred minors (fix, schedule or close each).
- **Shipping MedCPT:** needs its own decision spec first (deferred minor m1).
- **Public answer:** its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4.

## Tracker Problems to Fix

1. **`check-committed` fails on HEAD (`b907a46`):** the two committed admin tests that call real `git` (`tests/admin/deploys.test.ts`, `tests/admin/results.test.ts`) fail in the check's clean copy, which has no `.git`. The check is the pre-push gate, so it blocks a clean push until the tests or the check handle a missing repository. It is not in the issue log or the deferred-minors list yet; deferred minor M4-T3b is related (CI's no-commit case tested with a fake git only).
2. **M4 progress is invisible in the tracker:** 4 of the plan's 7 tasks are committed, but T-040 and T-041 stay `todo` until their parts finish, so the figure shows M4 at 0%.
3. **SPEC-027 sits under a signed-off milestone:** its 11 tasks are in M3, and its gate result is a decision row, not a gate task.
4. **STALE NOTE, SPEC-017:** its Status row still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
5. **ISSUE-022 `commit:` field is empty:** closed in `8055237`; the field waits for Max's hash.
6. **SPEC-028's three open questions have no task.**
7. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **Uncommitted work is not counted:** the admin page (Task 5) is in the working tree of another session; this status describes `b907a46` only.
- **The weekly workflow has not run on GitHub yet:** its tests are unit tests of the workflow file.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds run only in Max's terminal:** Turbopack can't bind a port in the sandbox (ISSUE-001).
- **Push state not checked:** the local `origin/main` ref may be stale.

## Next Steps

1. **Another session (now):** finish and commit M4 Task 5, the `/admin` page.
2. **Max with Claude:** make `check-committed` pass on HEAD: the two git-calling admin tests need a repository in the check's copy, or a fake git. Record it in the issue log first.
3. **Max:** push once the check passes, then watch the first `search-eval.yml` run and the Pages deploy.
4. **Claude, then Max:** M4 Task 6 (privacy notice against real requests), the final review with T-053's triage, then Max's M4 gate run (Task 7).
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 hash and SPEC-028's three questions.
