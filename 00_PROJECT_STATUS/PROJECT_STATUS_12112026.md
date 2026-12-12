# PaperGraph Lite: Project Status
*Created: 2026-12-11 20:58 EST*

**Bottom line:** **M2 passed: Max signed off the cited-answer gate on 2026-12-11 (SIGNOFF-M2-20261211).** Two changes did it. The answer now quotes the sentences the model picks, word for word (SPEC-023). And code now filters what the model can pick from: the search keeps the question's topic phrases, and background sentences are left out (SPEC-024).

- **Answer runs:** the two gate runs answered 10 and 9 of 10 questions. A third run on the same build answered 10.
- **Review:** Max found 0 unsupported quotes out of 35.
- **Tests:** AC11 to AC14 pass.
- **Not live yet:** the answer stays off the public site until its own decision (SPEC-019 D1). The 7 commits since `origin/main`, including the SPEC-024 code, aren't pushed.

![Vertical milestone line, 64.3% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 45%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12112026.png)

*Figure 1. The pointer marks M2. Its gate has passed, but closing it out is the current work. M2 shows 5 of 11 points: T-020, T-023 and M2.G are done, and T-021 and T-022 count 0 until Max's done decisions. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 20:55 on 2026-12-11.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-11.

| Module | Goal | Exit gate | State (2026-12-11 20:58) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0). The test-first gaps in Tasks 1 and 2 are still open |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1), with search at 9 of 10. Re-checked on the SPEC-024 search: 10 of 10 (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer, and Max finds no unsupported claims (SPEC-001 §6). The 7 of 10 must hold on two live runs (DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | **Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). Still open: T-021 and T-022 in review, the final M2 whole-branch review, and the public answer (SPEC-019 D1)** |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 and its decision specs. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M2:** the gate evidence, all on the SPEC-024 code (`8f5b3cc`, `204398c`), with the model Llama-3.2-3B-Instruct-q4f16_1-MLC:

| Check | Target | Result | Where |
|---|---|---|---|
| Gate run 1, `answers-2026-12-12T01-18-17Z` | at least 7 of 10 | 10 of 10 | `cd075ab` |
| Gate run 2, `answers-2026-12-12T01-26-00Z` | at least 7 of 10 | 9 of 10 (Q10 `search_failed`) | `cd075ab` |
| Extra run, `answers-2026-12-12T01-22-23Z` (included at Max's choice) | none | 10 of 10 | `cd075ab` |
| Max's quote review (SPEC-023 D9) | 0 unsupported | 0 of 35 | `eval/answer_review_spec024.json` |
| AC11, AC12, AC14 | pass | 129 of 129 in the three named test files | Claude, in the sandbox |
| AC13, `e2e/answer.spec.ts` | pass | passed, on builds dated 2026-12-11 20:50 | Max's terminal; `.last-run.json` |

For comparison, the SPEC-023 gate runs met the count but failed the review, with 24 of 38 quotes unsupported (REVIEW-M2-ANSWERS-SPEC023-20261210).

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

**M0, M1 and M2 are signed off. The answer works in test builds and passed its gate, but it isn't live, and the code behind it isn't pushed.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 64.3% of points (36 of 56) and 20 of 30 tasks done.
  - 2 tasks in review (T-021, T-022) and 1 blocked (T-019).
  - 3 of 6 gates passed (M0, M1, M2).
- **Evidence:** 0 DRIFT and 2 READY (T-021, T-022).
- **Forecast:** not meaningful. It says 2026-12-11 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `7b3eb4e` (2026-12-11 20:55 EST). `origin/main` is at `ed43d64`, so 7 commits aren't pushed and CI hasn't run on them. GitHub couldn't be reached from the sandbox, so CI and deploy state weren't checked in this sync.
- **Checks run for this status:**
  - vitest: 1,135 of 1,135.
  - `tsc --noEmit`: clean.
  - eslint: clean.
  - pytest: 101 passed.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and adds a short cited answer, made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model, Llama-3.2-3B-Instruct-q4f16_1-MLC, loads only in test and eval builds until the answer is turned on (SPEC-019).
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics stay hidden (SPEC-011, SPEC-013 D4) and so does the answer (SPEC-019). Later milestones add a MeSH-to-OMOP file (standard `concept_id` values), an `/admin` page and, in M5, metrics through a new approach.
- **How it gets built:** spec first, then failing tests, then code, in build mode, with a fresh reviewer for each change. One fixed LangGraph.js graph runs in the browser. Code builds the query and filters the evidence. WebLLM only picks which of the offered sentences to quote, and code checks every pick.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data and reviews answers, decides releases, runs every git command and controls deploys. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Search only. Its last pushed commit is `ed43d64`, so the live search still uses the query builder from before SPEC-024. The deploy state wasn't checked in this sync |
| Search (SPEC-024, committed) | Builds the query from the question's topic phrases. If a query finds nothing, it tries up to 3 queries in all, and uses the first that finds a paper (`MIN_RESULTS` = 1). All 16 check questions found papers on topic (AC7). The M1 search check scored 10 of 10 |
| Cited answer (SPEC-023 and SPEC-024) | The model picks sentence IDs, and the page quotes those sentences word for word. Background-labelled sentences are never offered (D4). Gate runs answered 10 and 9 of 10, and Max found 0 of 35 quotes unsupported |
| Answer switch (SPEC-019) | `SHOW_ANSWER = false`, and the CI browser guard checks that `out/` has no answer panel. Test and eval builds turn the answer on |
| Answer checks and graph (T-021, T-022, review) | Citation, grounding, number and output checks in `web/lib/answer/checks.ts`; `runAnswer` with its limits; the answer panel. AC11 to AC13 pass |
| Live answer eval (T-023, done) | Per-question results, committed summaries without article text, and LangSmith upload only when the key is exported |
| Sentence splitter (ISSUE-021, resolved) | One quote holds one sentence, including abstracts whose reference numbers run into the next word |
| Metric extraction | Code and tests kept. Gate closed as not passed (0.897 / 0.603). Hidden (`SHOW_METRICS` false) |
| Issue log | 21 entries: 9 resolved (now including ISSUE-019 and ISSUE-021), 12 at `workaround`, 0 open |
| Ranking model, OMOP file, admin, metrics | Not built (M3 to M5) |

## How Far We've Come

- **Gates:** Max signed off M2 on 2026-12-11 at about 20:52 EST (SIGNOFF-M2-20261211). The evidence is in the M2 table above.
- **Committed since the last status (2026-12-10 00:32, at `5acc0f6`):** 15 commits, from `8e47955` to `7b3eb4e`.
  - `75a6885`: SPEC-023, the answer quotes the sentences the model picks.
  - `b871c3a`: the ISSUE-021 splitter fix.
  - `8f5b3cc`, `204398c`: SPEC-024, topic phrases in the query and no background sentences, built test-first, with one fresh Opus review of the whole change.
  - `b1663a4`: SPEC-024 spec, plan, amendment A1 and ISSUE-019 rows.
  - `c58586d`: Max's 33 new relevance ratings and the M1 re-score (10 of 10).
  - `cd075ab`: the three answer-run summaries and Max's review (0 of 35).
  - `7b3eb4e`: the M2 sign-off records, with ISSUE-019 resolved.
  - Also: the 2026-12-10 progress sync (`8e47955`), coach-skill figures (`f2bd497`), and five marketing-kit and user-manual commits from another session (`c798231` to `ed43d64`).
- **Approach changes on the way to the pass:**
  - SPEC-022 grounded claims in their whole paper. It passed the count but let claims borrow results from other topics, so it was reverted the same day.
  - SPEC-023 removed reworded claims.
  - SPEC-024 fixed the model's inputs.
- **Decisions since the last status:** 13 entries, from RELEASE-SPEC-017-D1-20261210 to SIGNOFF-M2-20261211. They include ACCEPT-SPEC-022, ACCEPT-SPEC-023, ACCEPT-SPEC-024, AMEND-SPEC-024-MIN-RESULTS and REVERT-SPEC-022-D2.

## What Isn't Built Yet

- **M2 closeout:**
  - **Push:** Max pushes the 7 commits and checks that CI passes on the SPEC-024 code.
  - **Final review:** the final M2 whole-branch review (from the M2 plan) never ran. Several minors were parked for it.
  - **Done decisions:** after that review, Max's done decisions on T-021 and T-022.
  - **Public answer:** turning the answer on is its own step, at Max's choice. It needs a decision row, `SHOW_ANSWER` changed test-first and SPEC-019 D5's guard updated. The inert answer code in the public bundle (SPEC-019 Minor 4) goes with it.
  - **Cleanup:** the four SPEC-024 minors and removing the retired checks, both parked until after sign-off.
- **M3:** MedCPT (T-030), the OMOP publishing decision (T-031, Max's licence call) and the MeSH-to-OMOP builder (T-032).
- **M4:** `/admin`, live search evals and deploy history.
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **Carried over:**
  - the open M0 test-first gaps (Tasks 1 and 2);
  - the "Types I and II" false refusal (SPEC-008);
  - SPEC-011's component diagram;
  - the metric known limits in ISSUE-014.

## Tracker Problems to Fix

1. **READY, T-021 and T-022:** in review, and their evidence holds. Both wait for the final M2 whole-branch review and Max's done decision.
2. **M2.G is done while two M2 tasks are in review:** `M2.G` depends only on T-020 and T-023, so the tracker allowed it. M2 shows 45% even though its gate has passed.
3. **The sign-off heading differs from M0 and M1:** those were recorded as `### GATE-M0 signed off` and `### GATE-M1 signed off`. M2's entry is `## SIGNOFF-M2-20261211`. Anyone searching `decisions.md` for "GATE-M2" won't find it.
4. **STALE NOTE, SPEC-017:** its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
5. **ISSUE-019 `commit:` field is empty:** it stays empty until Max gives the hash, by the issue-log rule.
6. **Earlier failing gate runs never recorded:** the 2026-12-10 05:09 and 05:18 runs (3 and 2 of 10) have no gate entry. SIGNOFF-M2 names the runs that count, so this is history, not an open gate.
7. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **Small samples:** the gate rests on three runs of 10 questions each and on one reviewer's judgement of 35 quotes. A different question set could do worse.
- **Thin searches:** Q02 found 1 paper and Q10 found 2. With `MIN_RESULTS` = 1, such a question can come back "not enough evidence", as SPEC-024 D5 accepts.
- **Live search failures still happen:** gate run 2 lost Q10 to `search_failed`.
- **PubMed results move:** between the 02:06 and 10:10 UTC searches on 2026-12-11, the top 5 changed for 6 of 10 questions. Search scores describe one day's results.
- **Browser runs happen only on Max's Mac:** the live eval and the browser tests need a real browser, so results come from Max's terminal and CI.
- **Metrics:** the metric rules failed on three fresh sets. A return needs a new approach and a fresh set (SPEC-013 D5).

## Next Steps

1. **Max:** push the 7 commits and check that CI passes on `7b3eb4e`.
2. **Claude, then Max:** run the final M2 whole-branch review (one fresh reviewer, with the parked minors). Then Max decides whether T-021 and T-022 are done.
3. **Max:** give the ISSUE-019 commit hash and say whether M2's sign-off should also carry a `### GATE-M2 signed off` heading, like M0 and M1.
4. **Max, then Claude:** start the public-answer step when ready (SPEC-019 D1).
5. **Max:** decide SPEC-017's status, then the T-031 licence question that opens M3.
