# PaperGraph Lite: Project Status
*Created: 2026-12-12 16:08 EST*

**Bottom line:** **M3 passed: Max signed off the ranking-and-concepts gate on 2026-12-12 (SIGNOFF-M3-20261212), so M0 to M3 are done and the tracker is at 87.5%.** M3 ended with two "no" decisions, both recorded from the evidence. MedCPT ranked papers better than PubMed's own order, but it was far too slow in the browser, so it isn't shipped. The MeSH-to-OMOP file is built only on Max's machine and isn't published, because the SNOMED part has no written licence OK.

- **MedCPT:** nDCG@10 0.900 against PubMed's 0.820 (+0.080, margin 0.05 met), but a median of about 119 s to rank 50 papers against a 15 s limit (RESULT-T030-MEDCPT-20261212).
- **OMOP file:** stays in the gitignored `data/local/` (SPEC-026). The builder now refuses any other path inside the repository (`178a232`).
- **Tests:** AC15 and AC16 pass. On `c6bc439` the full suites pass: vitest 1,256 of 1,256, pytest 147 passed.
- **Public site:** runs the SPEC-024 search since the 15:52 EST deploy. The answer, MedCPT and metrics stay off.
- **Next, in Max's words:** "sign off M3 first, then MedCPT on WebGPU". That needs a decision spec before any code.

![Vertical milestone line, 87.5% complete overall, pointer at M3 Better ranking and concepts. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12122026.png)

*Figure 1. The pointer marks M3, the furthest milestone with progress; its gate passed at about 16:03 EST. The next work Max named, MedCPT on WebGPU, follows on from M3 but has no tracker task yet, and M4 hasn't started. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 16:07 EST on 2026-12-12.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-12.

| Module | Goal | Exit gate | State (2026-12-12 16:08) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0). The test-first gaps in Tasks 1 and 2 were listed as open; not re-checked here |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1), with search at 9 of 10. Re-checked on the SPEC-024 search: 10 of 10 (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer on two live runs, and Max finds no unsupported claims (SPEC-001 §6, DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). Final review done (`057b4f6`), T-021 and T-022 done (`d0bb3ae`). The public answer is still its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. The OMOP file is published only after the licence decision. AC15 and AC16 | **Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). Switch not shipped; file kept local. Open: known limit K1 and 14 deferred Minor findings** |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run. No build plan yet |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 and its decision specs. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module, M3:** the gate evidence, as recorded in SIGNOFF-M3-20261212 and re-run for this status:

| Check | Target | Result | Where |
|---|---|---|---|
| MedCPT ranking quality, `score-rank-2026-12-12T18-41-07Z` | at least +0.05 nDCG@10 over PubMed's order | +0.080 (0.900 against 0.820; better on 7 of 10, tied on 2, worse on 1) | `ce9a3c4` |
| MedCPT speed, same run | median at most 15,000 ms for 50 papers | 119,158.5 ms: missed, so **switch not shipped** | `ce9a3c4`, `240c4e1` |
| OMOP publishing | a licence decision | Keep the file local (option A, SPEC-026) | `240c4e1` |
| OMOP live build (SPEC-026 D3) | builds and validates | 31,110 descriptor codes, 8,072 mapped, 7,978 distinct target IDs; `live_db` test passed | Max's terminal; `b98a2a2` |
| AC15, `web/tests/rank/medcpt.test.ts` | pass | 17 of 17 | re-run on `178a232` |
| AC16, `tests/test_mesh_omop.py` | pass | 29 passed, `live_db` deselected | re-run on `178a232` |
| Final whole-branch review (`057b4f6..fe0f551`) | no open Critical or Important | 0 Critical; I2 fixed test-first (`178a232`); I1 recorded as known limit K1 at Max's choice; 14 Minor deferred | `178a232` |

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

**M0 to M3 are signed off and everything is pushed. The public site runs the new search; the answer passed its gate but stays off, MedCPT was tested and not shipped, and the OMOP file stays local.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 87.5% of points (49 of 56) and 26 of 30 tasks done.
  - 0 in progress and 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
- **Evidence:** 0 DRIFT and 0 READY.
- **Forecast:** not meaningful. It says 2026-12-12 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `c6bc439` (2026-12-12 16:06 EST). `origin/main` is also at `c6bc439`, so nothing is unpushed.
- **Deploy:** the live site was rebuilt at 20:52 GMT (15:52 EST) after the `75457aa` push. The later pushes (`33df61c`, `c6bc439`) change only tracker and docs files, and their deploy runs weren't checked: the GitHub API can't be reached from the sandbox.
- **Checks run for this status, on `c6bc439`:**
  - vitest: 1,256 of 1,256.
  - `tsc --noEmit`: clean.
  - eslint: clean.
  - pytest: 147 passed, 1 skipped (`live_db` deselected).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and can add a short cited answer, made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model, Llama-3.2-3B-Instruct-q4f16_1-MLC, and the MedCPT ranking model load only in test and eval builds (SPEC-019, SPEC-025).
  - The local OMOP build reads the `ohdsi_learning` vocabulary as `omop_agent_ro` on Max's machine only (SPEC-026).
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table (cards only on phones), local diagnostics and a privacy notice. Metrics, the answer and MedCPT ranking stay hidden (`SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`). The MeSH-to-OMOP file (integer `concept_id` values, no names) is written only to the gitignored `data/local/` and is never published. M4 adds an `/admin` page and scheduled search evals.
- **How it gets built:** spec first, then failing tests, then code, in build mode, with a fresh reviewer for each change and a whole-branch review before each gate. One fixed LangGraph.js graph runs in the browser. Code builds the query and filters the evidence. WebLLM only picks which of the offered sentences to quote, and code checks every pick.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data and reviews answers, decides releases, runs every git command and controls deploys. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, presenters using the user manual and marketing kit, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Search with the SPEC-024 query rules, live since the 15:52 EST deploy on 2026-12-12. Metrics, answer and MedCPT all hidden |
| Search (SPEC-024) | Builds the query from the question's topic phrases, tries up to 3 queries, and uses the first that finds a paper (`MIN_RESULTS` = 1). The M1 search check scored 10 of 10 on it (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate: runs answered 10 and 9 of 10, and Max found 0 of 35 quotes unsupported. Off on the public site (`SHOW_ANSWER = false`) |
| Answer checks and graph (T-021, T-022) | Done (`d0bb3ae`) after the M2 final review. Citations open their sentence, and superscripts are kept as `^` and `_` (`057b4f6`) |
| MedCPT ranking (T-030) | Built in a Web Worker behind a test-only flag, with PubMed's order as the fallback (AC15, 17 of 17). Tested and **not shipped**: too slow (about 119 s against 15 s) |
| MeSH-to-OMOP builder (T-032) | `make omop-file` writes integer IDs only, no names, to `data/local/`; it refuses other paths in the repository (AC16, 29 passed). Max's live build mapped 8,072 of 31,110 descriptor codes |
| Metric extraction | Code and tests kept. Gate closed as not passed (0.897 / 0.603). Hidden (`SHOW_METRICS = false`) |
| User manual and marketing kit | Match the live site and the M3 results (`75457aa`): MedCPT "Tested, not shipped", no concept-links claim |
| Issue log | 23 entries: 10 resolved, 13 at `workaround`, 0 open |
| Admin page, scheduled evals, metrics v2 | Not built (M4, M5) |

## How Far We've Come

- **Gates:** Max signed off M3 on 2026-12-12 at about 16:03 EST (SIGNOFF-M3-20261212, with a `### GATE-M3 signed off` heading). The evidence is in the M3 table above.
- **Committed since the last status (2026-12-11 20:58, at `7b3eb4e`):** 20 commits, from `37cc51b` to `c6bc439`, all pushed.
  - M2 closeout: the sync and the GATE-M2 heading (`37cc51b`, `0bd4b8a`), the final-review fixes (`057b4f6`), and T-021 and T-022 done (`d0bb3ae`).
  - M3 setup: the M3 plan and SPEC-025 (`25eee4f`), with amendments A1 to A3 for the ONNX runtime, the Web Worker and the eval-only budget.
  - MedCPT: ranking core and switch (`e92a468`), copy check and live spec (`0fca269`), Web Worker and live run (`106f1ab`), eval budget (`8055237`), rating sheet and scores (`e690292`), and Max's blind ratings and the result (`ce9a3c4`).
  - OMOP: SPEC-026 and the decision (`240c4e1`), the builder (`fe0f551`), the live counts (`b98a2a2`) and the output-path fix (`178a232`).
  - Records: T-030 to T-032 done (`33df61c`) and the M3 gate (`c6bc439`).
  - Docs from the marketing session: manual and screenshots for SPEC-024 (`beceaff`), marketing status (`9068b3d`) and the M3 results in manual and marketing (`75457aa`).
- **Last status's open items now closed:** the 7 commits are pushed, the M2 final review ran, T-021 and T-022 are done, ISSUE-019 has its hash, and M2 has a `GATE-M2` heading.
- **Decisions since the last status:** 12 entries, from APPROVE-M3-PLAN-20261211 to SIGNOFF-M3-20261212, including ACCEPT-SPEC-025 and A1 to A3, RESULT-T030-MEDCPT, DECISION-OMOP-FILE, RESULT-T032-OMOP-COUNTS and KNOWN-LIMIT-SPEC-025-K1.

## What Isn't Built Yet

- **MedCPT on WebGPU (Max named it next):** a faster attempt needs a new decision spec and a new timed run (RESULT-T030-MEDCPT-20261212). Shipping the switch also needs known limit K1 fixed: a load time limit, a test and a retry (KNOWN-LIMIT-SPEC-025-K1-20261212). No tracker task exists yet.
- **M4:** the scheduled live search evals (T-040), the public `/admin` page (T-041) and the M4 gate (AC17, AC18, privacy notice against the site's real requests). No M4 build plan yet.
- **Public answer:** turning it on is its own step, at Max's choice. It needs a decision row, `SHOW_ANSWER` changed test-first and SPEC-019 D5's guard updated.
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **Carried over, not re-checked in this sync:**
  - the 14 deferred Minor findings from the M3 review;
  - the SPEC-024 minors and removing the retired checks;
  - the open M0 test-first gaps (Tasks 1 and 2);
  - the "Types I and II" false refusal (SPEC-008);
  - SPEC-011's component diagram;
  - the metric known limits in ISSUE-014.

## Tracker Problems to Fix

1. **The next piece of work has no task:** Max named MedCPT on WebGPU as next, but `tasks.yaml` has no task for it and no milestone after M3 covers it. Progress on it won't show in the tracker until one is added.
2. **The 14 deferred Minor findings live only in a gitignored folder:** they're in the M3 review ledger under `.superpowers/sdd/`, which `.gitignore` excludes. A clean checkout or `git clean -fdx` would lose them. They need a tracked home, such as a decision row or an issue.
3. **STALE NOTE, SPEC-017:** its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
4. **ISSUE-022 `commit:` field is empty:** the issue was closed in `8055237`, but the field stays empty until Max gives the hash, by the issue-log rule.
5. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **MedCPT speed was measured on one setup:** CPU WebAssembly, an 8-bit model, in a Web Worker, on Max's Mac. WebGPU or a smaller model might differ, which is why a new run is needed before any switch.
- **Known limit K1:** if the MedCPT download stalls, the page never shows the fallback label. No visitor sees it while `SHOW_MEDCPT` is `false`.
- **Ranking quality rests on one rater:** Max rated 127 papers for 10 questions, blind. A different question set or rater could score differently.
- **The OMOP counts describe one vocabulary release:** MeSH "2026 Release" and Athena "v5.0 29-AUG-26". Descriptor codes only; supplementary concepts are left out by design (SPEC-025 D10).
- **Small answer samples:** the M2 gate rests on three runs of 10 questions and one reviewer's judgement of 35 quotes.
- **PubMed results move:** search scores describe one day's results.
- **Browser runs happen only on Max's Mac:** the live evals and browser tests need a real browser, so results come from Max's terminal and CI.

## Next Steps

1. **Max, then Claude:** start MedCPT on WebGPU with a decision spec (speed target, model, K1 fix) and a tracker task, before any code.
2. **Max:** give the 14 deferred M3 Minor findings a tracked home, so they survive outside the gitignored ledger.
3. **Claude, then Max:** draft the M4 build plan (scheduled search evals, then `/admin`) for Max's approval.
4. **Max:** decide SPEC-017's status, and give the ISSUE-022 commit hash.
5. **Max:** choose when to turn on the public answer (SPEC-019 D1), as its own decision.
