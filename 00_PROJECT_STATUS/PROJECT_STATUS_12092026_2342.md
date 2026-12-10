# PaperGraph Lite: Project Status
*Created: 2026-12-09 23:42 EST*

**Bottom line:** **The cited answer is back off the public site, and the M2 gate is still far away.** The 22:53 push deployed the answer by mistake (ISSUE-020). Max rolled the site back to search only at 04:01 UTC and turned deploys off, and SPEC-019 (`add75fa`) now keeps the answer off every deployed build with a `SHOW_ANSWER` switch. On M2, the evidence fix (SPEC-018, `ac71f24`) didn't help: its one live run answered 1 of 10. A diagnosis then found that the evidence already holds 33 of the 35 held-back words, so the model cites the wrong sentence. SPEC-020 (`09f3691`) tells the retry where each word is, and no live run has tested it yet. The tracker is AMBER at 58.9% (33 of 56 points, 18 of 30 tasks, 2 of 6 gates). This status describes `09f3691`.

![Vertical milestone line, 58.9% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 18%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12092026.png)

*Figure 1. The pointer marks M2, the milestone being built. Points haven't changed since the 2026-12-09 22:30 status, so this figure reuses its image. M2 shows 2 of 11 points: T-020 is done, while T-021, T-022 and T-023 count 0 until Max's done decisions. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 23:43 on 2026-12-09.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-09.

| Module | Goal | Exit gate | State (2026-12-09 23:42) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). The test-first gaps in Tasks 1 and 2 are still open |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1). Search 9 of 10. Released 2026-12-06 (DECISION-RELEASE-1-20261206). The live site is the search-only `a17043b` build, redeployed 2026-12-10 04:01 UTC |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer, and Max finds no unsupported claims (SPEC-001 §6). The 7 of 10 must hold on two live runs (DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | **In progress. T-020 done. T-021, T-022 and T-023 built, waiting for Max. Gate not run: the best live run answered 4 of 10, the latest 1 of 10. The answer is switched off on the public site (SPEC-019)** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces **closed as not passed** (0.897 / 0.603, GATE-M1-METRICS-FAIL-20261208). T-019 blocked |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max writes a `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 §6 and §7, SPEC-011, SPEC-013 and DECISION-ISSUE019-FIX-20261209. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M2:** no gate run yet. All live answer eval runs so far (summaries in `eval/results/`, model Llama-3.2-3B-Instruct-q4f16_1-MLC):

| Run (UTC) | Code | Answered | Held back by grounding | Other |
|---|---|---|---|---|
| 12-09 19:30 | before `0290582` | 3 of 10 | 3 | 2 no answer, 1 not enough evidence |
| 12-09 21:54 | before `440618a` | 2 of 10 | 4 | 3 no answer, 1 not enough evidence |
| 12-09 22:49 | ISSUE-019 fix | 2 of 10 | 7 | 1 citation |
| 12-09 23:18 | ISSUE-019 fix | 4 of 10 | 6 | none |
| 12-10 01:37 | ISSUE-019 fix | 4 of 10 | 6 | none |
| 12-10 03:39 | `0455109` (missing words) | 3 of 10 | 4 | 2 citation, 1 search failed |
| 12-10 03:45 | `0455109` | 3 of 10 | 6 | 1 citation |
| 12-10 03:58 | SPEC-018 (`ac71f24`) | 1 of 10 | 7 | 1 citation, 1 search failed |

A run at 03:37 UTC stopped after one question when its page was lost (`failed:page_lost`); its summary is uncommitted. The "Code" column for the first five runs is the fix the run tested, as recorded in ISSUE-019.

Each step of ISSUE-019 ruled out a cause. The 03:39 run's missing words showed that SPEC-017 D1 would free only one question, so Max held D1 and chose "Diagnose first" (DECISION-DIAGNOSE-FIRST-20261209). SPEC-018 then made the evidence cover the question's content words, and its run answered fewer questions. The diagnosis of that run (ISSUE-019 row 19) found 33 of the 35 held-back words in at least one evidence sentence. That rules selection out and rules in the step where each claim picks its citation. SPEC-020 changes the retry message, naming the sentence IDs that hold each missing word. The next live run, on `09f3691`, tests that.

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

**The public site is search-only again. The switch that keeps the answer off failed its first CI run, so deploys stay off. The cited answer is built but far from its gate.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 58.9% of points (33 of 56) and 18 of 30 tasks done.
  - 3 tasks in progress or review (T-021, T-022, T-023) and 1 blocked (T-019).
  - 2 of 6 gates passed (M0, M1).
- **Evidence:** 0 DRIFT and 3 READY (T-021, T-022, T-023). T-023's READY is false: it can't be done before the M2 gate runs.
- **Forecast:** not reliable. It says 2026-12-09 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `09f3691` (2026-12-09 23:40 EST), pushed to `origin/main`.
  - `scripts/check_committed.sh 09f3691`: unit tests 1,073 of 1,073, lint and typecheck clean, pytest 98 passed with 3 skipped.
  - CI run 48473857266 on `09f3691` **failed**: python passed, and the web job failed at "Browser tests". The deploy job was skipped. It is the first CI run of `add75fa` (SPEC-019's browser guard), because `add75fa` and `09f3691` were pushed together. 1 of 52 browser tests failed: `e2e/metrics-off.spec.ts:141` found "Built with Llama" on the deployed page (expected 0, received 1). The text comes from the privacy notice (`web/components/privacy-notice.tsx:21`), which ignores `SHOW_ANSWER`; the panel and the button were correctly absent. Per SPEC-019 D3 the code is wrong, not the test. Nothing was deployed.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and adds a short cited answer, written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model, Llama-3.2-3B-Instruct-q4f16_1-MLC, loads from the hosts SPEC-014 and SPEC-015 allow, and only in test and eval builds until M2 passes (SPEC-019).
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics stay hidden (SPEC-011, SPEC-013 D4) and so does the answer (SPEC-019). Later milestones add a MeSH-to-OMOP file (standard `concept_id` values), an `/admin` page and, in M5, metrics through a new approach.
- **How it gets built:** spec first, then failing tests, then code, in build mode, with a fresh reviewer for each task. One fixed LangGraph.js graph runs in the browser. WebLLM only writes the answer from the sentences chosen for it, and code checks every claim.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases, runs every git command and controls deploys. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Search only, the `a17043b` build, redeployed 2026-12-10 04:01 UTC. None of its 9 JS chunks names the answer model (checked after the rollback). Deploys are off |
| Answer switch (SPEC-019) | `SHOW_ANSWER = false` in `web/lib/config.ts` (`add75fa`). Only the fake-model and answer-eval test builds turn it on. Its unit tests pass. In its first CI run (48473857266) the panel and the button were absent, but the privacy notice still says "Built with Llama" and names the model hosts, so the guard failed |
| Answer model (T-020, done) | Llama-3.2-3B-Instruct-q4f16_1-MLC (ACCEPT-SPEC-014-20261209). WebAssembly allowed (SPEC-015) |
| Answer checks (T-021, review) | Citation, grounding, number and output checks in `web/lib/answer/checks.ts`. Since `09f3691`, a grounding retry names the sentence IDs that hold each missing word (SPEC-020) |
| Graph, evidence and panel (T-022, review) | `runAnswer`, the answer panel and fixed messages. Since `ac71f24`, evidence selection first covers the question's content words (SPEC-018) |
| Live answer eval (T-023, in progress) | Per-question results, a committed summary, missing words for grounding hold-backs (SPEC-017 D3), and LangSmith upload when the key is exported (DECISION-LANGSMITH-UPLOADS-20261209). 8 complete runs, best 4 of 10 |
| Metric extraction | Code and tests kept. Gate closed as not passed (0.897 / 0.603). Hidden (`SHOW_METRICS` false) |
| Fast checks on `09f3691` | Unit tests 1,073 of 1,073 (38 files), lint and typecheck clean, pytest 98 passed and 3 skipped |
| Issue log | 20 entries: 6 resolved, 13 at `workaround` (now including ISSUE-020), 1 open (ISSUE-019) |
| Ranking model, OMOP file, admin, metrics | Not built (M3 to M5) |

## How Far We've Come

- **Committed since the last status (2026-12-09 22:30, at `0455109`):** 5 commits, from `9b6ec1e` to `09f3691`.
  - `9b6ec1e`: the 22:30 progress records.
  - `32ad1dd`: SPEC-018 proposed from the diagnosis, and the `answers-guards` test fixed to work without `.git`, so `make check-committed` passes again.
  - `ac71f24`: SPEC-018, evidence that covers the question's content words.
  - `add75fa`: SPEC-019, the `SHOW_ANSWER` switch, with ISSUE-020 and the CI guard.
  - `09f3691`: SPEC-020, a grounding retry that names where each missing word is.
- **Live site:** the 03:56 UTC deploy of `9b6ec1e` put the opt-in answer on the public site. Max re-ran CI run 48209810031 (`a17043b`), which redeployed search only at 04:01 UTC, then set `PAGES_ENABLED` to false (ISSUE-020).
- **Gates:** none passed or run.
- **Decisions since the last status:** DECISION-DIAGNOSE-FIRST-20261209 (SPEC-017 D1 held, diagnose first), ACCEPT-SPEC-018-20261209, ACCEPT-SPEC-019-20261209 and ACCEPT-SPEC-020-20261209.
- **Tracker:** T-023 moved to in progress with evidence `0290582`, `440618a` and `0455109`, and T-022's note refreshed. Both are Max's choices from the 23:45 fix-it round.

## What Isn't Built Yet

- **M2 (T-021 to T-023, M2.G):**
  - A live eval run on `09f3691` to measure SPEC-020.
  - Two gate runs at 7 of 10 or better, then Max's review of every shown answer.
  - The final whole-branch review of M2, then Max's done decisions on T-021 to T-023.
  - Turning the answer on (`SHOW_ANSWER` true) needs a decision row naming both passing gate runs and Max's review (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **M3 and M4:** MedCPT, the OMOP file (T-031 needs Max's licence decision) and `/admin`.
- **Carried over:**
  - the open M0 test-first gaps (Tasks 1 and 2);
  - the "Types I and II" false refusal (SPEC-008);
  - SPEC-011's component diagram;
  - the metric known limits in ISSUE-014 (nits 2 to 8).

## Tracker Problems to Fix

1. **READY, T-021 and T-022:** in review with their evidence holding. Both wait for the final M2 whole-branch review and Max's done decision.
2. **False READY, T-023:** in progress, and its three commits exist, so the tracker calls it READY. It can't be done before the M2 gate runs.
3. **CI fails on `09f3691`, and deploys are off:** run 48473857266 failed at "Browser tests". `PAGES_ENABLED` stays false: Max chose to turn deploys back on only after CI passes, and it hasn't. The failing guard is caused by the privacy notice's model paragraph, which must show only when the answer is on (SPEC-019 D3). The M2 session fixes it test-first.
4. **STALE NOTE, SPEC-017:** still "proposed" with D1, D2 and D4 held. The diagnosis moved the work to SPEC-018 and SPEC-020, and D3 is built. The spec needs Max's closing decision: accept D3 alone, withdraw D1, or keep holding it.
5. **Inert answer code in the public bundle:** with `SHOW_ANSWER` false, nothing renders or loads the answer, but its code still ships in the JS. The SPEC-019 review parked it as Minor 4.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The answer rate is low and noisy:** 1 to 4 of 10 across eight runs at temperature 0. One run per change can't separate a fix from run-to-run noise.
- **Search failures happen during live runs:** 2 of the last 3 complete runs had one `search_failed`, and one run lost its page. Both count against the gate.
- **Answer quality isn't judged yet:** Max hasn't reviewed any shown answer.
- **Browser runs happen only on Max's Mac:** the live eval and the browser tests need a real browser, so local results come from Max's terminal and CI.
- **Search score:** it covers 10 questions and one day's PubMed results, and live results change.
- **Metrics:** the metric rules failed on three fresh sets. A return needs a new approach and a fresh set (SPEC-013 D5).
- **Issue log:** 13 of the 20 entries are still at `workaround`.

## Next Steps

1. **M2 session:** show the privacy notice's model paragraph only when `answerShown()` is true, test-first. **Max** commits and pushes, and keeps `PAGES_ENABLED` false until CI is green, then turns it back on.
2. **Max:** run the live answer eval on `09f3691` to measure SPEC-020, and export the (rotated) LangSmith key for that run.
3. **Max, with the M2 session:** decide SPEC-017's status (D3 built; D1, D2 and D4 held).
4. **Max:** commit this sync's records, including the T-023 and T-022 tracker changes.
5. **Max, later:** the T-021 to T-023 done decisions after the final M2 review, and the M5 approach spec after M4.
