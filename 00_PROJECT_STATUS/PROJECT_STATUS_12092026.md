# PaperGraph Lite: Project Status
*Created: 2026-12-09 22:30 EST*

**Bottom line:** **M2 has a working cited answer, but it doesn't pass its gate yet. Max chose Llama-3.2-3B (SPEC-014), and the answer panel, the live answer eval and a first ISSUE-019 fix are committed. The live eval answers 2 to 4 of 10 questions, and the gate needs at least 7 of 10 on two runs. The grounding check holds back most answers. Max chose "Prove it first", so the eval now records the words grounding held back on (SPEC-017 D3, `0455109`), and Max decides the grounding rule after one more run.** The tracker is AMBER at 58.9% (33 of 56 points, 18 of 30 tasks, 2 of 6 gates). This status describes `0455109`. Eight commits are not pushed yet.

![Vertical milestone line, 58.9% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 18%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12092026.png)

*Figure 1. The pointer marks M2, the milestone being built. It is set explicitly, but it falls where the tracker's own pointer would. M2 shows 2 of 11 points because only T-020 is done; T-021 and T-022 are in review and count 0 until Max's done decision. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 22:29 on 2026-12-09.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-09.

| Module | Goal | Exit gate | State (2026-12-09) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). The test-first gaps in Tasks 1 and 2 are still open |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1). Search 9 of 10. Released 2026-12-06 (DECISION-RELEASE-1-20261206). Complete with search only (SPEC-013 D2) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer, and Max finds no unsupported claims (SPEC-001 §6). The 7 of 10 must hold on two live runs (DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | **In progress. T-020 done (SPEC-014). T-021 and T-022 in review. The live eval (T-023) is committed, and it now records the words grounding held back on (SPEC-017 D3). Gate not run: the best eval so far answered 4 of 10** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces **closed as not passed** (0.897 / 0.603, GATE-M1-METRICS-FAIL-20261208). T-019 blocked |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max writes a `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 §6 and §7, SPEC-011, SPEC-013 and DECISION-ISSUE019-FIX-20261209. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M2:** no gate run yet. Live answer eval runs so far (summaries in `eval/results/`, all committed by `0455109`):

| Run (UTC) | Answered | Held back by grounding | Other |
|---|---|---|---|
| 12-09 19:30 | 3 of 10 | 3 | 2 no answer, 1 not enough evidence |
| 12-09 21:54 | 2 of 10 | 4 | 3 no answer, 1 not enough evidence |
| 12-09 22:49 | 2 of 10 | 7 | 1 held back by citation |
| 12-09 23:18 | 4 of 10 | 6 | none |
| 12-10 01:37 | 4 of 10 | 6 | none |

The ISSUE-019 fix (`440618a`) removed the unreadable drafts with JSON-schema decoding. Grounding is now the only thing holding answers back. A sixth run's full answers file (03:21 UTC) has no summary; full answers files are gitignored. SPEC-017 (proposed, committed in `0455109`) would loosen the grounding rule (D1). Max held D1, D2 and D4 back until the missing-word evidence is in (DECISION-PROVE-IT-FIRST-20261209). D3 is committed in `0455109`. It records the missing words for each held-back question in memory, and the summary leaves them out. The next live run is the evidence Max asked for.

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

**Search is public with metrics off. The cited answer is built and on the page. Its live eval answers too few questions for the M2 gate.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 58.9% of points (33 of 56) and 18 of 30 tasks done.
  - 2 tasks in review (T-021, T-022) and 1 blocked (T-019).
  - 2 of 6 gates passed (M0, M1).
- **Evidence:** 0 DRIFT and 2 READY (T-021 and T-022, both in review and waiting for Max's done decision).
- **Forecast:** not reliable. It says 2026-12-09 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `0455109` (2026-12-09 22:32 EST). Max committed it during this sync, so the sync moved from `440618a` to it.
  - `main` is 8 commits ahead of `origin/main` (`1194ca1` to `0455109` are not pushed), so CI has not run on them. CI passed on the pushed head `a17043b` (run 48209810031).
  - `scripts/check_committed.sh 0455109` reports 1 failure in 1,049 unit tests, and 98 pytest tests passed with 3 skipped. See Tracker Problems to Fix, item 1: the failing test passes in the repository (11 of 11).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and adds a short cited answer, written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model, Llama-3.2-3B-Instruct-q4f16_1-MLC, loads from the hosts that SPEC-014 and SPEC-015 allow.
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/.
  - It has ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics stay hidden (SPEC-011, SPEC-013 D4).
  - M2 adds an opt-in cited answer. Later milestones add a MeSH-to-OMOP file (standard `concept_id` values), an `/admin` page and, in M5, metrics through a new approach.
- **How it gets built:** spec first, then failing tests, then code, in build mode. For M2, each plan task gets a fresh subagent and then a fresh reviewer (APPROVAL-M2-PLAN-20261208). One fixed LangGraph.js graph runs in the browser. WebLLM only writes the answer from the sentences chosen for it, and code checks every claim.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Live at https://datagodzilla.github.io/papergraph-lite/ since 2026-12-07, with search only. Not re-checked from the sandbox in this sync. The M2 commits aren't pushed or deployed |
| M1 release scope | Signed off with metrics off: guards, PubMed client and parser, highlights, criteria and study type, results screen and table, diagnostics, privacy notice, scoring scripts, study types and readable missing titles |
| Answer model (T-020, done) | Llama-3.2-3B-Instruct-q4f16_1-MLC, chosen by Max from a 4-model trial (ACCEPT-SPEC-014-20261209). The content security policy allows WebAssembly (SPEC-015) |
| Answer checks (T-021, in review) | Citation, grounding, number and output checks in `web/lib/answer/checks.ts`, with follow-ups for percent ranges (`7d40199`) and a minus sign glued to a percent (`22f1b7c`) |
| Graph and answer panel (T-022, in review) | `runAnswer` (`2338c8f`) and the answer panel with a cited answer, one shared model and fixed messages (`bc2ecfd`, SPEC-016). Fixes from `6d94fcc`: the button wraps at 375 px, the privacy notice lists every model host, and a fake-model guard |
| Live answer eval (T-023 code) | `0290582`: per-question results and a committed summary, plus the LangSmith payload. JSON-schema decoding and retry fixes in `440618a`. Missing-word capture for grounding hold-backs in `0455109` (SPEC-017 D3). Best result so far is 4 of 10 answered |
| Metric extraction | Code and tests kept. Gate closed as not passed (0.897 / 0.603). Not shown to visitors (`SHOW_METRICS` is `false`) |
| Fast checks on `0455109` | Unit tests: 1,048 of 1,049 in the clean copy (the one failure is explained in Tracker Problems to Fix, item 1). Pytest: 98 passed, 3 skipped. Lint and typecheck clean (no failure line from either) |
| Issue log | 19 entries in `00_LOGS/`: 6 resolved, 12 at `workaround`, 1 open (ISSUE-019) |
| Ranking model, OMOP file, admin, metrics | Not built (M3 to M5) |

## How Far We've Come

- **Committed since the last status (2026-12-08 09:14, at `7d40199`):** 12 commits, from `22f1b7c` to `0455109`.
  - `22f1b7c`: the minus-before-percent fix (T-021).
  - `2338c8f`, `48b7554`: `runAnswer` (T-022, M2 Task 4) and the model trial through it (T-020).
  - `3608830`, `a17043b`: the 09:14 progress records, ISSUE-017 and refreshed tracker notes.
  - `1194ca1`, `5b044b2`, `64b39ef`: the model trial survives a lost page (ISSUE-017 workaround), 4-model results, the Llama-3.2-3B pin and the WebAssembly CSP change, and T-020 done.
  - `bc2ecfd`, `6d94fcc`: the answer panel (T-022, SPEC-016) and its fixes (ISSUE-018, resolved).
  - `0290582`, `440618a`: the live answer eval (T-023) and the ISSUE-019 fix.
  - `0455109`: SPEC-017 (proposed) and its D3 missing-word capture, three more eval summaries, and two decision rows.
- **Gates:** none passed or run.
- **Decisions committed since the last status:**
  - ACCEPT-SPEC-014-20261209 (the model), ACCEPT-SPEC-015-20261209 (WebAssembly in the CSP) and ACCEPT-SPEC-016-20261209 (the "not enough evidence" message).
  - DECISION-ISSUE019-FIX-20261209: JSON-schema decoding, a prompt and retry fix, and the 7 of 10 threshold must hold on two runs.
  - DECISION-LANGSMITH-UPLOADS-20261209 (LangSmith uploads approved) and DECISION-PROVE-IT-FIRST-20261209 (SPEC-017 D1 held until the missing words are in).
  - DECISION-PARK-T019-20261208 and DECISION-MAX-ANSWER-TOKENS-20261208.

## What Isn't Built Yet

- **M2 (T-021 to T-023, M2.G):**
  - Max runs the live eval once on `0455109`, reads the missing words, and then decides SPEC-017 D1 or records that the gate is not met.
  - The M2 gate needs two live runs at 7 of 10 or better, and Max's review of every shown answer.
  - The final whole-branch review of M2 is still owed.
- **M5 (T-019):** waits for a new approach spec, after M4 in phase order (DECISION-PARK-T019-20261208).
- **M3 and M4:** MedCPT, the OMOP file (T-031 needs Max's licence decision) and `/admin`.
- **Carried over:**
  - the open M0 test-first gaps (Tasks 1 and 2);
  - the "Types I and II" false refusal (SPEC-008);
  - SPEC-011's component diagram;
  - the metric known limits in ISSUE-014 (nits 2 to 8).

## Tracker Problems to Fix

1. **`check_committed.sh` fails on a correct commit.** `tests/evals/answers-guards.test.ts` ("ignores a full answers file") runs `git check-ignore`. The script tests a `git archive` copy with no `.git` folder, so git exits 128 and the test fails. The same test passes in the repository (11 of 11), and the committed `.gitignore` has the rule. Until the test or the script is fixed, Max's pre-push check will fail on every commit, because it uses `make check-committed`. The same failure shows on `440618a` and `0455109`. The M2 session owns the test and has been told. `scripts/check_committed.sh` is off limits to agents.
2. **READY, T-021 and T-022:** both are in review with their evidence holding, and they wait for Max's done decision. The final M2 whole-branch review is still listed in both notes.
3. **STALE NOTE, T-022:** `next_action` still lists the two pre-deploy minors (CDN host in the privacy notice, fake-model guard), and `6d94fcc` fixed both.
4. **STALE NOTE, T-023:** status `todo` with no evidence, but its eval code is committed (`0290582`, `440618a`, `0455109`) and has run 5 times. It should be `in_progress` with that evidence.
5. **Unpushed commits:** 8 commits after `a17043b` (`1194ca1` to `0455109`) aren't on `origin/main`, so CI hasn't checked them.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The answer rate is too low for the gate:** 2 to 4 of 10. Runs at temperature 0 still differ on some questions, which is why the gate needs two runs.
- **Answer quality isn't judged yet:** no shown answer has been reviewed by Max. The "no unsupported claims" part of the gate is still open.
- **Browser runs happen only on Max's Mac:** the model trial and the live eval need a real browser with WebGPU, so their results come only from Max's terminal.
- **Not checked in this sync:** the live site, and CI for the 8 unpushed commits. Node in the sandbox can't reach PubMed.
- **Search score:** it covers 10 questions and one day's PubMed results, and live results change.
- **Metrics:** the metric rules failed on three fresh sets. A return needs a new approach and a fresh set (SPEC-013 D5).
- **Issue log:** 12 of the 19 entries are still at `workaround`.

## Next Steps

1. **M2 session:** fix the `answers-guards` test so it passes in `check_committed.sh`'s copy (item 1 above).
2. **Max:** commit this sync's records, then push, so CI runs on the 8 unpushed commits. Until item 1 is fixed, `make check-committed` fails on that one test, so check CI's result after the push.
3. **Max:** run the live answer eval once on `0455109`, read the missing words, then decide SPEC-017 D1 or record that the M2 gate is not met.
4. **Project-tracker agent:** with Max's go-ahead, set T-023 to `in_progress` with `0290582`, `440618a` and `0455109` as evidence, and refresh the stale note on T-022.
5. **Max, later:** the T-021 and T-022 done decisions after the final M2 review, and the M5 approach spec after M4.
