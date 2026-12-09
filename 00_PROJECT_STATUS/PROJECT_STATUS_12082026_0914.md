# PaperGraph Lite: Project Status
*Created: 2026-12-08 09:14 EST*

**Bottom line:** **M2 is under way: answer checks (T-021, in review), evidence selection, the prompt and the model interface are committed, and the build stops after Task 3 for Max's browser-model choice. Max accepted SPEC-013 (ACCEPT-SPEC-013-20261208), which closes the M1-metrics gate as not passed and moves T-019 to a new last phase, M5 "Metrics (new approach)". M1 now shows 22 of 22 points, and the overall figure stays 55.4%. Metrics stay hidden on the live site.** The tracker is AMBER at 55.4% (31 of 56 points, 17 of 30 tasks, 2 of 6 gates). This status describes `7d40199`.

![Vertical milestone line, 55.4% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12082026_0914.png)

*Figure 1. The pointer marks M2, the milestone being built (passed explicitly; no M2 task is done yet, so the tracker's own pointer would stay on M1). M1 is now complete at 22 of 22 points because SPEC-013 D3 moved the M1-metrics gate (T-019, 2 points) to M5. The label "M5 Metrics" is the phase "Metrics (new approach)", trimmed. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 09:13 on 2026-12-08.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-08.

| Module | Goal | Exit gate | State (2026-12-08) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2 |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1). Search 9 of 10. Released 2026-12-06 (DECISION-RELEASE-1-20261206). Complete with search only (SPEC-013 D2) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | **In progress: plan Tasks 1 and 2 committed (`cac568a`, `2a677e6`, follow-up `7d40199`); T-021 in review. Gate not run** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces **closed as not passed** (0.897 / 0.603, GATE-M1-METRICS-FAIL-20261208; SPEC-013 D1). T-019 blocked |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. A gate task (`M0.G` to `M4.G`, and T-019 for the metrics gate) in `tasks.yaml` carries it; the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and a failed gate stays open. The goals and gates are restated from SPEC-001 §6 and §7, SPEC-011 and SPEC-013, and the State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M2:** no M2 gate run yet. Task 1 (T-021, the citation, grounding, number and output checks, AC11) was built and reviewed twice, then the percent-range follow-up (`50%–60%` was read as a negative 60) landed in `7d40199`. Task 2 (`2a677e6`) added evidence selection, the prompt builder and the model interface with `@mlc-ai/web-llm` 0.2.89 pinned in `web/package.json`. Task 3, the browser model trial, is being built by the M2 session (uncommitted files under `web/e2e/model-trial/` and `web/tests/`). It stops for Max's model choice, which goes in SPEC-014.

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

**Search is public with metrics off, the metrics gate is closed as not passed and moved to M5, and M2 is two plan tasks in.**

- **Tracker:** AMBER, because T-019 is blocked. 55.4% of points (31 of 56), 17 of 30 tasks done, 2 in progress (T-020 in progress, T-021 in review), 1 blocked (T-019). 2 of 6 gates passed (M0, M1); the sixth gate is the new M5 exit gate.
- **Evidence:** 0 DRIFT, 2 READY (T-021, in review and waiting for Max; T-020, a false READY, see Tracker Problems to Fix). T-019 is now `pending`, no longer a false READY: its new evidence `decision:GATE-M5-METRICS-PASS` holds only once Max signs off an M5 gate.
- **Forecast:** not reliable. It says 2026-12-08 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `7d40199` (2026-12-08 09:13 EST). CI passed on `3e8bfb5` (run 48077726101); CI for `2a677e6` and `7d40199` was not checked in this sync.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics stay hidden (SPEC-011, SPEC-013 D4). M2 adds an opt-in cited answer; later milestones add a MeSH-to-OMOP file (standard `concept_id` values), an `/admin` page and, in M5, metrics through a new approach.
- **How it gets built:** spec first, then failing tests, then code, in build mode. For M2, one fresh subagent per plan task and a fresh reviewer before the next (APPROVAL-M2-PLAN-20261208). One fixed LangGraph.js graph runs in the browser; WebLLM will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Live at https://datagodzilla.github.io/papergraph-lite/ since 2026-12-07. Not re-checked from the sandbox in this sync |
| M1 release scope | Signed off with metrics off: guards, PubMed client and parser, highlights, criteria and study type, results screen and table, diagnostics and privacy notice, scoring scripts, study types and readable missing titles (T-024) |
| Answer checks (T-021, M2 Task 1) | Citation, grounding, number and output checks in `web/lib/answer/checks.ts` and the output guard, with tests; percent ranges fixed in `7d40199`. In review, not yet done |
| Evidence selection, prompt and model interface (M2 Task 2) | `select.ts`, `prompt.ts` and `model.ts` in `web/lib/answer/`, with tests, committed in `2a677e6`. Not wired into the page yet; no model has been chosen |
| Metric extraction | Code and tests kept; development sets 0.968/0.784 and 1.000/0.786. Gate closed as not passed (0.897/0.603). Not shown to visitors |
| `SHOW_METRICS` switch | `false` in `web/lib/config.ts` (line 31); `tests/config.test.ts` passes |
| Gold data | `eval/questions.json` (10), `eval/relevance.json` (48 ratings), and three metric label sets, all now development sets (SPEC-013 D7) |
| Fast checks | `scripts/check_committed.sh` on exactly `7d40199`: unit tests 839 of 839 (27 files), typecheck and lint clean, pytest 98 passed and 3 skipped |
| Issue log | 16 entries in `00_LOGS/`: 5 resolved, 11 at `workaround` |
| Cited answer on the page, ranking model, OMOP file, admin, metrics | Not built (M2 to M5) |

## How Far We've Come

- **Committed since the last status (08:40 today, at `0c89710`):** 4 commits, from `29978ae` to `7d40199`.
  - `29978ae`: the 08:40 progress records.
  - `cac568a`: M2 Task 1, the answer checks (T-021, AC11).
  - `3e8bfb5`: SPEC-013, its two decision rows, the 13:57 diagnostic score file and the tracker move of T-019 to M5. CI passed.
  - `2a677e6`: M2 Task 2, evidence selection, prompt and model interface, and T-021 set to review.
  - `7d40199`: the percent-range fix in the number check (T-021).
- **Gates:** none passed or run. The M1-metrics gate is closed as not passed and its task moved to M5 (SPEC-013 D1, D3); thresholds are unchanged.
- **Decisions since the last status:** ACCEPT-SPEC-013-20261208, and the SPEC-013 D6 row that records the 13:57 UTC run as a diagnostic (same result as the 13:09 gate run), not a gate run.
- **Tracker:** new phase M5 "Metrics (new approach)" with gate "M5 exit gate"; T-019 moved there, still blocked, with evidence `decision:GATE-M5-METRICS-PASS` added so it no longer reads READY. T-021 moved to review with evidence `cac568a` and `7d40199`, and T-020 to in progress with evidence `2a677e6` (both Max's choices, applied in this sync).

## What Isn't Built Yet

- **M2 (T-020, T-022, T-023, M2.G):** Task 3, the browser model trial (being built), then the stop for Max's model choice in SPEC-014 (T-020); Task 4 `runAnswer` (T-022); Task 5 the answer panel and browser tests (T-022); Task 6 the LangSmith payload and evals (T-023); Task 7 the M2 gate (stops for Max). The final whole-branch review of M2 is still owed.
- **M5 (T-019):** waits for a new approach spec, after M4 in phase order (Max parked it until then, 2026-12-08). Diagnostic-accuracy kinds stay noted as a future idea.
- **M3 and M4:** MedCPT, the OMOP file (T-031 needs Max's licence decision) and `/admin`.
- **Carried over:** the open M0 test-first gaps (Tasks 1 and 2), the "Types I and II" false refusal (SPEC-008), SPEC-011's component diagram, and the metric known limits in ISSUE-014 (nits 2 to 8, shapes G to I).

## Tracker Problems to Fix

1. **READY, T-021:** in review with its evidence `cac568a` holding, and the percent-range follow-up is now committed (`7d40199`). It waits for Max's done decision; the final M2 whole-branch review is still listed in its note.
2. **STALE NOTE, T-021:** `next_action` still lists the percent-range fix as open; it landed in `7d40199`.
3. **False READY, T-020:** now in progress (Max's choice in this sync), and its only evidence, `2a677e6`, holds, so the tracker calls it READY. It can't be done before Max runs the model trial and records the choice in SPEC-014.
4. **STALE NOTE, T-017:** status is done, but `next_action` still says "Left for done: Max re-scores both dev sets". Both re-scores exist (`eval/results/score-metrics-2026-12-08T13-34-17Z.json` and `…13-34-24Z.json`). Carried from the 08:40 status.
5. **STALE NOTE, T-024:** status is done, but `next_action` still says "Set to done with the git evidence once Max commits SPEC-012". Carried from the 08:40 status.
6. **Uncommitted tracker edits:** `tasks.yaml` (T-019's new evidence, T-020 in progress, T-021's second evidence), `tracker.md`, `dashboard.html` and `snapshots.csv` (this refresh).
7. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The metric rules failed on three fresh sets, and all three are now development sets. Any return of metrics needs a new approach and a fresh set (SPEC-013 D5).
- Known metric misses are logged, not fixed: ISSUE-014 nits 2 to 8, shapes G to I, three wrong set-1 sizes.
- No browser model has been tried yet; the model trial and its browser tests can't run in the sandbox, so their results will come only from CI or Max's terminal.
- The live site and CI for `2a677e6` and `7d40199` weren't checked in this sync; Node in the sandbox can't reach PubMed.
- The search score covers 10 questions and one day's PubMed results; live results change.
- 11 of the 16 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** commit this sync's records and the T-019, T-020 and T-021 tracker edits, and push.
2. **M2 session:** finish Task 3 (model trial), then stop for **Max's** browser model choice in SPEC-014 (T-020).
3. **Max:** decide T-021's done once the M2 reviews are clean.
4. **Project-tracker agent:** refresh the stale notes on T-017, T-021 and T-024 (with Max's go-ahead).
5. **Max, later:** the M5 approach spec, after M4.
