# PaperGraph Lite: Project Status
*Created: 2026-12-10 00:32 EST*

**Bottom line:** **The public site is search-only and CI is green again, but the cited answer missed its gate on both runs.** `c17830e` hides the privacy notice's model paragraph while the answer is off. CI passed on it, Max turned deploys back on, and ISSUE-020 is resolved (`7c8d910`). Max then ran the two M2 gate runs on `main` after `c17830e`, with SPEC-018 and SPEC-020 in place. They answered 3 of 10 and 2 of 10, against 7 of 10 on both. The diagnosis found 72 of the 75 held-back words in the evidence. Max accepted SPEC-021, which drops ungrounded claims instead of holding back the whole answer. `5acc0f6` builds it and commits both gate-run summaries, but it isn't pushed and no live run has tested it. The tracker is AMBER at 58.9% (33 of 56 points, 18 of 30 tasks, 2 of 6 gates). This status describes `5acc0f6`.

![Vertical milestone line, 58.9% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 18%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12092026.png)

*Figure 1. The pointer marks M2, the milestone being built. Points haven't changed since the 2026-12-09 statuses, and the figure re-drawn on 2026-12-10 was identical, so this status reuses that image. M2 shows 2 of 11 points: T-020 is done, while T-021, T-022 and T-023 count 0 until Max's done decisions. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 00:30 on 2026-12-10.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-10.

| Module | Goal | Exit gate | State (2026-12-10 00:32) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). The test-first gaps in Tasks 1 and 2 are still open |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1). Search 9 of 10. Released 2026-12-06 (DECISION-RELEASE-1-20261206). The live site deploys from `main` with the answer off |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer, and Max finds no unsupported claims (SPEC-001 §6). The 7 of 10 must hold on two live runs (DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | **In progress. T-020 done. T-021, T-022 and T-023 built, waiting for Max. Two gate runs answered 3 and 2 of 10, and no gate decision is recorded. SPEC-021 built (`5acc0f6`), not live-tested. The answer is off on the public site (SPEC-019)** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces **closed as not passed** (0.897 / 0.603, GATE-M1-METRICS-FAIL-20261208). T-019 blocked |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max writes a `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 §6 and §7, SPEC-011, SPEC-013 and DECISION-ISSUE019-FIX-20261209. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M2:** two gate runs, neither near the threshold. All live answer eval runs so far (model Llama-3.2-3B-Instruct-q4f16_1-MLC):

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
| 12-10 05:09, gate run 1 | `main` after `c17830e` (SPEC-018 + SPEC-020) | 3 of 10 | 5 | 2 search failed |
| 12-10 05:18, gate run 2 | `main` after `c17830e` (SPEC-018 + SPEC-020) | 2 of 10 | 8 | none |

Every row comes from a summary committed in `eval/results/`: the gate-run summaries in `5acc0f6`, and the 03:37 run that lost its page in `034c5ab`. ISSUE-019 row 21 records the gate runs.

The SPEC-020 retry rescued 2 answers in gate run 1 and 1 in gate run 2. Even so, 72 of the 75 held-back words were in at least one evidence sentence. That points to the model's claims, not the evidence. Max accepted SPEC-021 at about 00:27 (ACCEPT-SPEC-021-20261210, committed in `5acc0f6`). Each claim that fails grounding is dropped, and the rest are shown with a note of how many were left out. The grounding rule, the retry text, `MAX_SYNTH_ATTEMPTS` = 2 and the gate thresholds are unchanged. "Answered" now includes partial answers, which Max's review judges. The M2 session built it test-first, with an independent review and one fix (ISSUE-019 row 22): vitest 1,090 of 1,090, tsc and eslint clean.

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

**Search is live and CI is green. The cited answer missed both gate runs, and its next fix (SPEC-021) is committed but not pushed or live-tested.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 58.9% of points (33 of 56) and 18 of 30 tasks done.
  - 3 tasks in progress or review (T-021, T-022, T-023) and 1 blocked (T-019).
  - 2 of 6 gates passed (M0, M1).
- **Evidence:** 0 DRIFT and 3 READY (T-021, T-022, T-023). T-023's READY is false: it can't be done before the M2 gate passes.
- **Forecast:** not reliable. It says 2026-12-09 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `5acc0f6` (2026-12-10 00:34 EST), committed and not yet pushed (`origin/main` is `034c5ab`). CI hasn't run on it.
  - CI run 48475236216 on `c17830e` passed (python, web including the SPEC-019 browser guard). With `PAGES_ENABLED` back on, its re-runs deployed `c17830e` at 04:59 and 05:07 UTC.
  - CI run 48477217531 on `7c8d910` passed and deployed at 05:10 UTC. The live page has no "Built with Llama", "Short answer" or "Write a short answer", and does have the search-only "sent to PubMed" text (checked 2026-12-10 after the deploy).
  - CI run 48479832543 on `5526454` passed and deployed at 05:31 UTC. Run 48479939431 on `034c5ab` passed and deployed at 05:32 UTC.
  - `scripts/check_committed.sh` wasn't run on `5acc0f6` in this sync. ISSUE-019 row 22 records vitest 1,090 of 1,090, tsc and eslint clean for SPEC-021.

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
| Public site | Search only, deployed from `main` (latest deploy `034c5ab`, 05:32 UTC). `PAGES_ENABLED` is on again. The answer code ships switched off: the model's name appears once in the 10 JS files the page loads, and nothing on the page shows it (SPEC-019; Minor 4 in the review) |
| Answer switch (SPEC-019) | `SHOW_ANSWER = false` (`add75fa`). Since `c17830e`, the privacy notice's model paragraph appears only when the answer is on. The CI browser guard passes |
| Answer model (T-020, done) | Llama-3.2-3B-Instruct-q4f16_1-MLC (ACCEPT-SPEC-014-20261209). WebAssembly allowed (SPEC-015) |
| Answer checks (T-021, review) | Citation, grounding, number and output checks in `web/lib/answer/checks.ts`. The grounding retry names the sentence IDs that hold each missing word (SPEC-020, `09f3691`). Since `5acc0f6`, a claim that still fails grounding is dropped and the rest are shown with a note (SPEC-021) |
| Graph, evidence and panel (T-022, review) | `runAnswer`, the answer panel and fixed messages. Evidence selection first covers the question's content words (SPEC-018, `ac71f24`) |
| Live answer eval (T-023, in progress) | Per-question results, a summary, missing words for grounding hold-backs (SPEC-017 D3) and LangSmith upload when the key is exported. 10 complete runs, best 4 of 10; gate runs 3 and 2 of 10 |
| Study aids | The `papergraph-lite-coach` skill for Pass 2 study (`062bb01`) and a plain-language SPEC-018 note (`e1fac90`) |
| Metric extraction | Code and tests kept. Gate closed as not passed (0.897 / 0.603). Hidden (`SHOW_METRICS` false) |
| Issue log | 20 entries: 7 resolved (now including ISSUE-020), 12 at `workaround`, 1 open (ISSUE-019) |
| Ranking model, OMOP file, admin, metrics | Not built (M3 to M5) |

## How Far We've Come

- **Committed since the last status (2026-12-09 23:42, at `09f3691`):** 8 commits, from `c17830e` to `5acc0f6`.
  - `c17830e`: the privacy notice leaves out the model paragraph when the answer is off (SPEC-019 D3, ISSUE-020).
  - `3999d92`: the 23:42 progress records.
  - `7c8d910`: ISSUE-020 resolved, with the live page checked against GitHub's deployments.
  - `062bb01`: the `papergraph-lite-coach` study skill.
  - `e1fac90`: the SPEC-018 plain-language study note.
  - `5526454`: a model-trial comment that names what `selectEvidence` reads.
  - `034c5ab`: the seven model-trial results from 2026-12-09 and the 03:37 partial answers run.
  - `5acc0f6`: SPEC-021, drop ungrounded claims, with its decision row, ISSUE-019 rows 21 and 22, and both gate-run summaries. Not pushed.
- **Live site:** CI is green, deploys are back on, and every deploy since 04:59 UTC is search-only.
- **Gates:** the two M2 gate runs fell short (3 and 2 of 10). Max hasn't recorded a gate decision.
- **Decisions since the last status:** ACCEPT-SPEC-021-20261210.

## What Isn't Built Yet

- **M2 (T-021 to T-023, M2.G):**
  - SPEC-021 is built and reviewed (`5acc0f6`), but it isn't pushed and no live run has tested it.
  - Two gate runs at 7 of 10 or better, then Max's review of every shown answer, including partial ones (SPEC-021).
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
2. **False READY, T-023:** in progress, and its commits exist, so the tracker calls it READY. It can't be done before the M2 gate passes.
3. **No gate decision for two gate runs:** ISSUE-019 row 21 calls the 05:09 and 05:18 runs "the two gate runs", and both fell short, but `decisions.md` has no M2 gate entry for them.
4. **STALE NOTE, SPEC-017:** still "proposed" with D1, D2 and D4 held. D3 is built and SPEC-018, SPEC-020 and SPEC-021 took the other routes. It needs Max's closing decision.
5. **Inert answer code in the public bundle:** with `SHOW_ANSWER` false nothing renders or loads the answer, but its code ships. The SPEC-019 review parked it as Minor 4.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The answer rate is low and noisy:** 1 to 4 of 10 across ten runs at temperature 0. One run per change can't separate a fix from noise.
- **Search failures happen during live runs:** 3 of the last 5 complete runs had at least one `search_failed`, and one run lost its page. Both count against the gate.
- **Partial answers change what "answered" means:** under SPEC-021 an answer can omit claims, so Max's review has to judge whether what's left answers the question.
- **Answer quality isn't judged yet:** Max hasn't reviewed any shown answer.
- **Browser runs happen only on Max's Mac:** the live eval and the browser tests need a real browser, so results come from Max's terminal and CI.
- **Search score:** it covers 10 questions and one day's PubMed results, and live results change.
- **Metrics:** the metric rules failed on three fresh sets. A return needs a new approach and a fresh set (SPEC-013 D5).

## Next Steps

1. **Max:** push `5acc0f6` and check that CI passes on it.
2. **Max:** run two live gate runs on the SPEC-021 build (export the rotated LangSmith key), then review every shown answer, partial ones included.
3. **Max:** record an M2 gate decision for the 05:09 and 05:18 runs (not passed, 3 and 2 of 10), or say they were trials, so the records agree.
4. **Max, with the M2 session:** decide SPEC-017's status (D3 built; D1, D2 and D4 held).
5. **Max, later:** the T-021 to T-023 done decisions after the final M2 review, and the M5 approach spec after M4.
