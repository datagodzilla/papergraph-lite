# PaperGraph Lite: Project Status
*Created: 2026-12-08 08:40 EST*

**Bottom line:** **M1 is finished as far as it will go for now, and M2 is next. The M1-metrics gate failed on the third fresh set (precision 0.897, recall 0.603 against 0.95 and 0.70, GATE-M1-METRICS-FAIL-20261208), so Max parked T-019 and chose "go to M2" (DECISION-PARK-T019-20261208). Metrics stay hidden on the live site. T-024 (more study types, readable missing titles) and T-017 (metric rule fixes) are done, and Max approved the 7-task M2 build plan (APPROVAL-M2-PLAN-20261208). No M2 code exists yet.** The tracker is AMBER at 55.4% (31 of 56 points, 17 of 30 tasks, 2 of 6 gates). This status describes `0c89710`.

![Vertical milestone line, 55.4% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 92%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12082026.png)

*Figure 1. The pointer marks M1, the furthest milestone with progress. M1 shows 22 of 24 points because the parked M1-metrics gate (T-019, 2 points) is still counted under it. M2 is the next milestone (plan approved, no task started). Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 08:40 on 2026-12-08.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-08.

| Module | Goal | Exit gate | State (2026-12-08) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2 |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1). Search 9 of 10. Released 2026-12-06 (DECISION-RELEASE-1-20261206). T-024 added after sign-off and done 2026-12-08 (DECISION-T024-DONE-20261208) |
| **M1-metrics** | Metric extraction good enough to show (T-017, T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a third set Max labels, with PMIDs and labels frozen by sha256 before one run (SPEC-011 D2, D6, D7) | **Gate failed: precision 0.897 (target 0.95), recall 0.603 (target 0.70)**, run 2026-12-08T13:09Z. Parked by Max (DECISION-PARK-T019-20261208); T-019 blocked. Thresholds unchanged |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | **Not run. Build plan approved 2026-12-08 (APPROVAL-M2-PLAN-20261208)** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011. A gate task (`M0.G` to `M4.G`, and T-019 for M1-metrics) in `tasks.yaml` carries it; the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and a failed gate stays open in its module. The goals and gates are restated from SPEC-001 §6 and §7 and SPEC-011, and the State column is a snapshot; `decisions.md` is the source of truth.

**Latest gate run, M1-metrics:** Max ran the one gate run at 13:09Z on 2026-12-08 (`eval/results/score-metrics-2026-12-08T13-09-24Z.json`) on the third set, with the labels frozen first (FREEZE-METRIC-LABELS-TEST3-20261208, labels sha256 `0368c1f6…`, PMIDs sha256 `724a275f…`). Precision was 0.897 (70 of 78) and recall 0.603 (70 of 116). By kind: n 15 of 37, auc 22 of 34, hr 31 of 42, or 2 of 2, follow-up 0 of 1. This is the third fresh set to fail (earlier 0.897/0.530 and 0.943/0.651), while each fix round raised the development-set scores. Max parked the gate: no more rule rounds or label sets until a new decision on the extraction approach. Later, after the two independent reviews, T-017's fixes (`8e46e89`) re-scored the development sets at 0.968/0.784 (set 1) and 1.000/0.786 (set 2); those are development numbers, not gate evidence.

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

**Search is public with metrics off, metrics are parked after a failed gate, and M2 is planned but not started.**

- **Tracker:** AMBER (was GREEN on 2026-12-06), because T-019 is blocked. 55.4% of points (31 of 56), 17 of 30 tasks done, 0 in progress, 1 blocked (T-019). 2 of 6 gates passed (M0, M1). T-024 added 2 points to M1 since the last status.
- **Evidence:** 17 tasks ok, 0 DRIFT, 1 READY (T-019, a false READY; see Tracker Problems to Fix).
- **Forecast:** not reliable. It says 2026-12-08 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `0c89710` (2026-12-08 08:36 EST). The local `origin/main` ref is at `d22dfbb`, so `2e1adef`, `8e46e89` and `0c89710` look unpushed; the sandbox can't reach the GitHub API to confirm CI or the push.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics stay hidden (SPEC-011). M2 adds an opt-in cited answer; later milestones add a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. For M2, one fresh subagent per plan task and a fresh reviewer before the next (APPROVAL-M2-PLAN-20261208). One fixed LangGraph.js graph runs in the browser; WebLLM will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Live at https://datagodzilla.github.io/papergraph-lite/ since 2026-12-07. Not re-checked from the sandbox in this sync |
| M1 release scope | Signed off with metrics off: guards, PubMed client and parser, highlights, criteria and study type, results screen and table, diagnostics and privacy notice, scoring scripts |
| Study types and titles (T-024, SPEC-012) | Observational studies, guidelines and commentary are labelled; a missing English title shows a readable placeholder. Committed in `d22dfbb` |
| Metric extraction | Rules after T-017 (`8e46e89`): development sets 0.968/0.784 and 1.000/0.786. Third-set gate run (before `8e46e89`): 0.897/0.603, failed. Not shown to visitors |
| `SHOW_METRICS` switch | `false` in `web/lib/config.ts` (line 31) |
| Gold data | `eval/questions.json` (10), `eval/relevance.json` (48 ratings), two development label files, and the third set frozen with its labels (`eval/metric_labels_test3.json`, 116 values) |
| Fast checks | Re-run at 08:40 on 2026-12-08: unit tests 752 of 752 (22 files), typecheck clean, lint clean, pytest 101 passed |
| Issue log | 16 entries in `00_LOGS/`: 5 resolved, 11 at `workaround` (ISSUE-014 still `workaround`, rows 17 to 23 added) |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4). M2 plan approved |

## How Far We've Come

- **Committed since the last status (2026-12-06, at `6429b73`):** 6 commits, from `225a1f4` to `0c89710`.
  - `225a1f4` and `7d18a51`: the 2026-12-06 progress records and the first public release decision.
  - `d22dfbb`: SPEC-012 and T-024 (study types and readable missing titles), with tests.
  - `2e1adef`: the third-set labels frozen, the gate fail and the park recorded, and the IRR and sample-size label rules.
  - `8e46e89`: the T-017 rule fixes after two independent reviews (ISSUE-014).
  - `0c89710`: the approved M2 build plan.
- **Gates:** M1-metrics failed on its one run and is parked (Max). M0 and M1 stay signed off. No gate was passed.
- **Tasks done (Max's own tracker commands, 2026-12-08):** T-024 (DECISION-T024-DONE-20261208, evidence `d22dfbb`) and T-017 (evidence `6429b73`, `8e46e89`). These tracker edits are uncommitted.
- **Decisions since the last status:** DECISION-M1METRICS-SET2-ROUND-20261207, DECISION-IRR-IS-RR-20261207, DECISION-SET1-IRR-LABEL-20261207, DECISION-TEST3-LABEL-RULES-20261208, FREEZE-METRIC-LABELS-TEST3-20261208, GATE-M1-METRICS-FAIL-20261208, DECISION-PARK-T019-20261208, DECISION-T024-DONE-20261208, APPROVAL-M2-PLAN-20261208 (with DECISION-MAX-ANSWER-TOKENS-20261208).

## What Isn't Built Yet

- **M2 (T-020 to T-023, M2.G):** the approved plan's order is Task 1 checks and output guard (T-021), Task 2 selection, prompt and `model.ts` with `@mlc-ai/web-llm` 0.2.89, Task 3 the model trial and SPEC-013 (stops for Max's model choice, T-020), Task 4 `runAnswer` (T-022), Task 5 the answer panel and browser tests (T-022), Task 6 LangSmith payload and evals (T-023), Task 7 the M2 gate (stops for Max).
- **M1-metrics (T-019):** parked. It resumes only through a new decision on the extraction approach. Diagnostic-accuracy kinds (sensitivity, specificity, PPV, NPV, likelihood ratios, SROC) are noted as a future idea.
- **M3 and M4:** MedCPT, the OMOP file (T-031 needs Max's licence decision) and `/admin`.
- **Carried over:** the open M0 test-first gaps (Tasks 1 and 2), the "Types I and II" false refusal (SPEC-008), SPEC-011's component diagram, and the metric known limits in ISSUE-014 (nits 2 to 8, shapes G to I).

## Tracker Problems to Fix

1. **False READY, T-019:** the refresh marks T-019 READY because its evidence files exist, but the evidence is a failed gate run. T-019 is correctly blocked; it must not be marked done. The tracker's evidence check can't read a FAIL result.
2. **STALE NOTE, T-017:** status is done, but `next_action` still says "Left for done: Max re-scores both dev sets". Both re-scores exist (`eval/results/score-metrics-2026-12-08T13-34-17Z.json` and `…13-34-24Z.json`).
3. **STALE NOTE, T-024:** status is done, but `next_action` still says "Set to done with the git evidence once Max commits SPEC-012".
4. **Uncommitted tracker edits:** `tasks.yaml`, `tracker.md`, `dashboard.html` and `snapshots.csv` hold Max's T-017 and T-024 done records and this refresh.
5. **Unpushed commits (unconfirmed):** the local `origin/main` ref is 3 commits behind `HEAD`. If it is current, the site still serves `d22dfbb` or earlier; metrics are hidden, so visitors see no difference.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The metric rules have failed on three fresh sets; development-set gains have not carried over. The `8e46e89` fixes have no fresh-set measurement, and the gate rules don't allow re-using the third set as gate evidence.
- Known metric misses are logged, not fixed: ISSUE-014 nits 2 to 8, shapes G to I, three wrong set-1 sizes.
- The live site and CI weren't checked in this sync; the sandbox can't reach the GitHub API (certificate error) or PubMed from Node.
- The browser tests and the picker can't run in the sandbox; their results come only from CI or Max's terminal.
- The search score covers 10 questions and one day's PubMed results; live results change.
- 11 of the 16 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** commit the tracker edits and this sync's records, then push the 3 local commits and confirm CI and the deploy pass.
2. **Build session:** start M2 Task 1 (T-021: checks and output guard), subagent-driven, tests first.
3. **Build session:** M2 Tasks 2 and 3, then stop for **Max's** browser model choice (T-020, SPEC-013).
4. **Project-tracker agent:** refresh the stale `next_action` notes on T-017 and T-024 (with Max's go-ahead).
5. **Max:** decide later whether metrics come back with a new extraction approach (a spec first).
