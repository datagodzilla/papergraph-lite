# PaperGraph Lite: Project Status
*Created: 2026-12-04 09:10 EST*

**Bottom line:** **M1 search passed its gate threshold (9 of 10 questions), and the metric gate failed on its frozen test set (precision 0.943, recall 0.651, against 0.95 and 0.70). Max split them under SPEC-011: search ships with metrics off, and metrics get their own M1-metrics gate on a third set that Max labels. The `SHOW_METRICS` switch is committed, CI is green on it (`c3fc2b7`, run 47350059692), and Max has marked T-010, T-014, T-015, T-016 and T-018 done, so the M1 release gate now waits only on Max: his own check of the non-metric ACs, his review of T-013, then his sign-off.** The tracker is GREEN at 42.6% (23 of 54 points, 13 of 29 tasks, 1 of 6 gates). This status describes `c3fc2b7` (2026-12-04), which is pushed.

![Vertical milestone line, 42.6% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 64%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12042026_0925.png)

*Figure 1. The pointer marks M1, the current milestone. M0 is at 100% (9 of 9 points). M1 shows 14 of 22 points: T-010, T-011, T-012, T-014, T-015, T-016 and T-018 are done; T-013 is in review, T-017 is in progress, and T-019 and M1.G are to do, and none of them earn points until they are marked done. M2 is at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-04.

| Module | Goal | Exit gate | State (2026-12-04) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2 |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | **Search threshold passed (9 of 10). Metrics-off switch done (T-018, marked by Max 2026-12-04; CI run 47350059692 green). T-010, T-014, T-015 and T-016 done (Max 2026-12-04). Max's own check of the non-metric ACs, his review of T-013, and his sign-off, pending** |
| M1-metrics | Metric extraction good enough to show (T-017, T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a third set Max labels, with PMIDs and labels frozen by sha256 before one run (SPEC-011 D2, D6, D7) | Gate failed on the SPEC-010 test set: precision 0.943 (target 0.95), recall 0.651 (target 0.70). That set is now a development set. Third set not picked |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011. A gate task (`M0.G` to `M4.G`, and T-019 for M1-metrics) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7 and SPEC-011, and the State column is a snapshot.

**Current milestone, M1:** search was scored on Max's ratings in `eval/relevance.json` (48 ratings): 9 of 10 questions have a relevant paper in the top 5 (`eval/results/score-search-2026-12-04T09-29-28Z-rescore.json`, target 8 of 10). The metric gate's official run (`score-metrics-2026-12-04T11-22-46Z.json`) failed, and its result is recorded as GATE-M1-METRICS-FAIL-20261204, with the PMID and label hashes. Under SPEC-011, M1.G now depends on T-010, T-016 and T-018 only (DECISION-M1G-DEPS-20261204). T-018 is done: Max said "T-018 done" in the build session, and the tracker agent recorded it at 09:15 with `e7047ac`, `c3fc2b7` and CI run 47350059692, which passed every web step, including the browser tests on both the metrics-off build and the metrics-on test build. Still owed before sign-off: Max's own check of AC3 to AC6 and AC8 to AC10 with metrics off, his review of the tasks in review, a secret scan, and his decision on the first public release (`PAGES_ENABLED` stays off until then).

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

**M1 is split: search passed and is ready for Max's sign-off with metrics off, and metrics failed and move to their own gate.**

- **Tracker:** GREEN. 42.6% of points (23 of 54), 13 of 29 tasks done, 2 in progress or review (T-013, T-017), 0 blocked. 1 of 6 gates passed (M0). The sixth gate is the new M1-metrics gate (T-019).
- **Evidence:** the refresh at 09:08 found 0 DRIFT and 4 READY tasks (T-010, T-014, T-015, T-016). The tracker agent then recorded T-018, T-014, T-010, T-015 and T-016 done on Max's word, so no task is READY now, and the figures above are re-read after all five. See Tracker Problems to Fix.
- **Forecast:** not reliable. It says 2026-12-04 with 31 points left, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `c3fc2b7` (2026-12-04), pushed to `origin/main`. CI run 47350059692 for it passed `python` and `web`; deploy was skipped because `PAGES_ENABLED` is off. The working tree also holds the build session's uncommitted `00_LOGS/` edits, which close ISSUE-015 and update ISSUE-014.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site under `/papergraph-lite/`, with ranked article cards, a comparison table (cards only on phones), local diagnostics and a privacy notice. Sample sizes and effect sizes stay hidden until M1-metrics passes (SPEC-011). Later milestones add an opt-in cited answer, a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents build one plan task at a time with an agent review after each. One fixed LangGraph.js graph runs in the browser; WebLLM (M2) will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| CI | `c3fc2b7` (run 47350059692): `python` and `web` pass, including both builds and the browser tests on the metrics-off and metrics-on projects. Deploy skipped (`PAGES_ENABLED` off). `e7047ac` alone (run 47349618202) failed at unit tests; ISSUE-015 |
| Search threshold | 9 of 10 questions with a relevant paper in the top 5, on Max's 48 ratings (`eval/relevance.json`, `2909678`) |
| Metric extraction | Round-2 rules committed as the extractor of record (`a264d38`, SPEC-011 D5a). On the frozen test set: precision 0.943 (82 of 87), recall 0.651 (82 of 126). Not shown to visitors |
| `SHOW_METRICS` switch | `false` in `web/lib/config.ts`. With it off, the `extract` node skips `extractMetrics`, cards have no metrics section, and the table drops Sample size and Metrics. A test-only build flag turns metrics on for the metric browser tests (`e7047ac`, `c3fc2b7`). T-018 done |
| Guards, PubMed client and parser (T-011, T-012) | Done. `web/lib/guards/`, `web/lib/pubmed/` |
| Evidence, results screen, diagnostics, scoring (T-013 to T-016) | T-014, T-015 and T-016 done; T-013 in review. `web/lib/evidence/`, `web/components/results/`, `web/lib/graph.ts`, `web/lib/diagnostics.ts`, `score:search` and `score:metrics` |
| Gold data | `eval/questions.json` (10, Max), `eval/relevance.json` (48 ratings, Max), `eval/metric_labels.json` (30, dev set), `eval/metric_labels_test.json` (30, now dev set, one-time Claude labels under SPEC-010 D3a), `eval/metric_test_pmids.json` (30) |
| Fast checks | Re-run at 09:09 on the working tree: unit tests 653 of 653 (22 files), typecheck and lint clean, pytest 101 passed |
| `make check-committed` | Caught the `e7047ac` unit-test failure before its first push attempt, and passed on `c3fc2b7` before that push. It can't stop a bare `git push`, which is how `e7047ac` reached CI alone |
| Issue log | 15 entries in `00_LOGS/`: 5 resolved, 10 at `workaround` (counts include the build session's uncommitted edits) |
| Summary hub | Eight tabs, rebuilt with `make summary`. The build session added the Build workflow page (`00_PROJECT_STATUS/workflow/`, Archify), so `project_summary.py --check` now passes with 0 problems |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4) |

## How Far We've Come

- **Committed since the last status (2026-12-03 17:11, at `6208fdb`):** 9 commits.
  - `96dca34`: the hub shows points per milestone, including tasks in review (SPEC-009).
  - `15f478c`: the browser tests look for the app's alert inside `<main>`, after which CI passed on M1 code (run 47307774524 on `2909678`; ISSUE-013).
  - `2909678`: Max's relevance ratings; search passes 9 of 10, metrics fail on the development set (0.897 and 0.530).
  - `e206755`: the metric gate fails on the frozen SPEC-010 test set (0.943 and 0.651).
  - `a264d38`: the round-2 metric rules, the test-PMID picker, SPEC-010 and SPEC-011.
  - `ccf2db1` and `8a615f1`: the 2026-12-03 progress records, and the `.gitignore` line for `web/next-env.d.ts`.
  - `e7047ac` and `c3fc2b7`: the `SHOW_METRICS` switch with the second test build, and the CI command-list fix.
- **Decisions since the last status:** SPEC-010 accepted (development set, fresh test set, frozen by hash); DECISION-METRICS-ROUNDROBIN, DECISION-METRICS-TESTLABELS-EXCEPTION (one time only), GATE-M1-METRICS-FAIL; SPEC-011 accepted (ACCEPT-SPEC-011-20261204), with DECISION-METRICS-E2E-SWITCHON, DECISION-TRACKER-SPEC011-TASKS and DECISION-M1G-DEPS.
- **Fixed since the last status's problem list:** CI is green (problem 1); T-010's evidence names all three gold files and the scored results (problem 2); T-014 to T-016 now carry CI and commit evidence (problem 4, except T-013).

## What Isn't Built Yet

- **Before the M1 sign-off (Max):**
  1. Check AC3 to AC6 and AC8 to AC10 with metrics off, and review T-013.
  2. Run the secret scan, then decide the first public release, which turns on `PAGES_ENABLED`.
  3. Decide the open M0 test-first gaps (Tasks 1, 2 and 11) and the "Types I and II" false refusal.
- **M1-metrics (T-017, T-019):** fix N2 ("500 diabetes mellitus patients" gives no size) and the precision bug ("312 type 2 diabetes patients" gives n 2) from ISSUE-014, pick a third set skipping the 60 development abstracts, have Max label it, freeze PMIDs and labels by sha256, then run once.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Diagram:** SPEC-011 asks for the component diagram to show the switch on the `extract` node (`/archify`).

## Tracker Problems to Fix

1. **No READY tasks now.** The four READY at the 09:08 refresh (T-010, T-014, T-015, T-016) were marked done by Max and recorded with evidence by the tracker agent.
2. **STALE NOTE, T-013 and T-017:** no evidence entries. T-013's code is committed; T-017's round-2 rules are in `a264d38`. (T-018 had the same gap at the 09:08 refresh; the tracker agent added its evidence at 09:15.)
3. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The metric numbers are measured on 30 abstracts labelled once by Claude under a one-time exception, cross-checked by a second labeller (Dice 0.915). The next set must be Max's labels.
- The browser tests can't run in the sandbox; their results come only from CI or Max's terminal.
- `make check-committed` covers lint, typecheck, unit tests and pytest, not the production build or the browser tests.
- The search score covers 10 questions and one day's PubMed results; live results change.
- 10 of the 15 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** check AC3 to AC6 and AC8 to AC10 on the metrics-off build, review T-013, and decide the M1 sign-off.
2. **Max:** commit the build session's `00_LOGS/` and tracker edits and this sync's records.
3. **Project-tracker agent:** add evidence to T-013 and T-017, and record what Max signs off.
4. **Max:** run the secret scan and decide the first public release (`PAGES_ENABLED`).
5. **Build session:** start M1-metrics: fix N2 and the precision bug (ISSUE-014), then pick the third set for Max to label.
