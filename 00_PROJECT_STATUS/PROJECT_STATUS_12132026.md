# PaperGraph Lite: Project Status
*Created: 2026-12-13 07:41 EST*

**Bottom line:** **The MedCPT retry on WebGPU (SPEC-027) is finished and passed its gate, and the tracker reads 90.4%. M0 to M3 are done; what is left is M4 (admin page and scheduled evals, no plan yet) and the parked M5 metrics work.** On Max's Mac, MedCPT in half precision on WebGPU ranked better than PubMed's order (nDCG@10 0.896 against 0.806, +0.090 where the gate needs +0.05). It ranked 50 papers in a median of 10.7 s, under the 15 s limit (RESULT-SPEC027-MEDCPT-20261213). `SHOW_MEDCPT` stays `false`: turning it on needs its own decision spec, because the final review found that the switch's code follows the eval-build flag, not `SHOW_MEDCPT`.

- **SPEC-027 since the last status:** the rating sheet of new pairs and the merge (`50d7469`), the pinned fp16 model revision (`b7fd7e3`), the 300 s load budget from a measured 70.3 s cold load, amendment A2 (`7e69288`), the scored result (`d1101fe`) and the tracker update (`b2dd1cf`). SPEC-027 was signed off by Max on 2026-12-13.
- **Final whole-branch review (opus):** ready to ship the code with `SHOW_MEDCPT` off. It found 0 Critical, 0 Important and 8 Minor findings, listed under Tracker Problems to Fix.
- **Tests:** `check-committed: OK (b2dd1cf)`: vitest 1,336 of 1,336, `tsc` and eslint clean, and pytest 152 passed, 4 skipped. Max's `npm run build` passed with the build-output check.
- **Not pushed yet:** 19 commits, from `e5e425c` to `b2dd1cf`. The public site still runs the SPEC-024 search, with the answer, MedCPT and metrics off.

![Vertical milestone line, 90.4% complete overall, pointer at M3 Better ranking and concepts. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12132026.png)

*Figure 1. The pointer stays on M3, the furthest milestone with progress: M3 reads 100% (24 of 24 points) now that SPEC-027's last tasks are done. M4 hasn't started and has no build plan. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 07:41 EST on 2026-12-13.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 07:41) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0). The test-first gaps in Tasks 1 and 2 were listed as open; not re-checked here |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1), with search at 9 of 10. Re-checked on the SPEC-024 search: 10 of 10 (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer on two live runs, and Max finds no unsupported claims (SPEC-001 §6, DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is still its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results. The OMOP file is published only after the licence decision. AC15 and AC16. For the retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers after loading (SPEC-027 D6) | **Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (RESULT-SPEC027-MEDCPT-20261213): +0.090 nDCG@10, 10.7 s median. Switch stays off; SPEC-027 signed off by Max 2026-12-13** |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run. No spec or build plan yet |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 and its decision specs. The State column is a snapshot; `decisions.md` is the source of truth.

**Latest gate result, SPEC-027 in M3:** run `rank-run-2026-12-13T00-42-31Z` (cold load 70,328 ms on an Apple metal-3 adapter, 10 of 10 questions ranked, only the 4 allowlisted origins reached), scored at 12:21 UTC in `eval/results/score-rank-2026-12-13T12-21-49Z.json`. nDCG@10 MedCPT 0.896 against PubMed 0.806 (target at least +0.05); median 10,665 ms for 50 papers (target at most 15,000 ms); copy check in the same order; 0 unrated pairs, after Max rated 11 new pairs blind (138 ratings in all). The same run set the 300 s load budget, so the verdict and the budget come from one measurement. Nothing is owed for this gate: Max wrote the RESULT row and signed off SPEC-027.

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

**M0 to M3 are done and the MedCPT retry passed its gate with the switch kept off; M4 is next and has no plan, and 19 commits wait for Max to push.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 90.4% of points (66 of 73) and 37 of 41 tasks done.
  - 0 in progress and 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
  - Left: T-040, T-041 and M4.G (5 points), and T-019 (2 points).
- **Evidence:** 0 DRIFT and 0 READY; 37 tasks' evidence checks out and 1 is pending (T-019).
- **Forecast:** not meaningful. It says 2026-12-13 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `b2dd1cf` (2026-12-13 07:40 EST). `origin/main` is at `1f344ca`, so 19 commits are unpushed. `origin/main` is an ancestor of HEAD, so no pushed commit was rewritten.
- **Uncommitted at 07:41:**
  - the 12 December 19:02 progress sync's output (status file, milestone images, project documentation, ETL log, README, summary hub and matrix), never committed;
  - the MedCPT relabel in the user manual and 4 marketing files, from the marketing session.
- **Checks run for this status:** `make check-committed` on `b2dd1cf`: OK. vitest 1,336 of 1,336 in 55 files, `tsc --noEmit` and eslint clean, pytest 152 passed, 4 skipped, 1 deselected.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and can add a short cited answer, made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model and the MedCPT ranking model load only in test and eval builds (SPEC-019, SPEC-025, SPEC-027). The MedCPT model is fetched from Hugging Face at a pinned commit (`df98c97…`).
  - The local OMOP build reads the `ohdsi_learning` vocabulary as `omop_agent_ro` on Max's machine only (SPEC-026).
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table, local diagnostics and a privacy notice. Metrics, the answer and MedCPT ranking stay hidden (`SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`). The public build carries no MedCPT worker and no ONNX runtime files, and a test checks that (`77cfa21`). The MeSH-to-OMOP file stays in the gitignored `data/local/`.
- **How it gets built:** spec first, then failing tests, then code, in build mode, with a fresh reviewer for each task and a whole-branch review before each gate. One fixed LangGraph.js graph runs in the browser. Code builds the query and filters the evidence. WebLLM only picks which of the offered sentences to quote, and code checks every pick.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, rates ranking pairs and reviews answers, decides releases, runs every git command and controls deploys. Agents never push, deploy, lower a threshold or weaken a test. Since SPEC-028, Claude Code hooks block agent pushes and merges as a backstop.
- **Who uses the result:** visitors to the public demo, presenters using the user manual and marketing kit, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search, live since the 15:52 EST deploy on 2026-12-12. Metrics, answer and MedCPT all hidden. The 19 unpushed commits would change the results summary text (`3f857bd`); MedCPT stays off |
| Search (SPEC-024) | Builds the query from the question's topic phrases, tries up to 3 queries, and uses the first that finds a paper. The M1 search check scored 10 of 10 on it (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate: runs answered 10 and 9 of 10, and Max found 0 of 35 quotes unsupported. Off on the public site (`SHOW_ANSWER = false`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers, cold load 70.3 s for a 219 MB fp16 model, load budget 300 s. Shows only on a `shader-f16` WebGPU adapter. Not on the public site (`SHOW_MEDCPT = false`) |
| MedCPT ranking, first test (T-030) | Ranked better (nDCG@10 0.900 against 0.820) but took about 119 s on CPU WebAssembly. Superseded by SPEC-027 |
| Rating workflow (SPEC-027 D5) | The rating sheet lists only unrated pairs, and `rank:merge` adds new ratings without overwriting real ones. `eval/rank_relevance.json` holds 138 ratings |
| MeSH-to-OMOP builder (T-032) | `make omop-file` writes integer IDs only, no names, to `data/local/`. Max's live build mapped 8,072 of 31,110 descriptor codes |
| Agent push block (SPEC-028) | Two PreToolUse hooks in `.claude/settings.json` block `git … push` and GitHub connector writes; `scripts/test_agent_hooks.sh` covers AC1 to AC5 |
| Architecture records | The architecture design spec with figures 1 to 3 (`23c127b`), shown in the Architecture tab of the summary hub (`a7c64d5`) |
| User manual and marketing kit | Committed text says MedCPT is "Tested, not shipped". The relabel to "In testing, not on the public site" is written but not committed; neither reflects the passing retry yet |
| Issue log | 24 entries: 11 resolved, 13 at `workaround`, 0 open. ISSUE-023 gained 4 checks on 2026-12-13; the Node `fetch` failure in Max's terminal is still unexplained |
| Admin page, scheduled evals, metrics v2 | Not built (M4, M5) |

## How Far We've Come

- **Gates and sign-offs:** SPEC-027 passed its gate (RESULT-SPEC027-MEDCPT-20261213, 2026-12-13 07:39 EST) and Max signed SPEC-027 off. No new milestone gate: M3 was already signed off.
- **Committed since the last status (19:02, at `3fa9874`):** 5 commits, from `50d7469` to `b2dd1cf`.
  - T-050: rating sheet of new pairs and `rank:merge` (`50d7469`).
  - T-051: fp16 revision pin (`b7fd7e3`), then the load budget from two cold-load runs and amendment A2 (`7e69288`).
  - T-052: 11 new ratings, the PASS score file and the ISSUE-023 update (`d1101fe`).
  - Tracker: the RESULT row and T-049 to T-052 done (`b2dd1cf`).
- **Decisions since the last status:** RESULT-SPEC027-MEDCPT-20261213 (written for Max at his instruction, "add your draft as my RESULT row"). Amendment A2 is in SPEC-027 itself but has no ACCEPT row (final-review minor m7).
- **Last status's open items:**
  - **Closed:** T-049 now has evidence (`87fe001`, `3fa9874`), and T-050 to T-052 are done. The SPEC-027 measurement is complete.
  - **Still open:** where SPEC-027's gate lives in the tracker, a tracked home for the deferred minors, SPEC-017's status, ISSUE-022's commit field, SPEC-028's three questions and the M4 build plan.

## What Isn't Built Yet

- **Shipping MedCPT:** a passing result now exists, but turning the switch on is not a one-line change. The model import, the build-output check and the ONNX runtime copy all key off the eval-build flag, so it needs its own decision spec and code (final-review minor m1). Turning it on and deploying are Max's steps.
- **M4:** the scheduled live search evals (T-040), the public `/admin` page (T-041) and the M4 gate (AC17, AC18, privacy notice against the site's real requests). No spec or build plan yet.
- **Public answer:** turning it on is its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **SPEC-028 open questions for Max:** whether `git stash push` should stay blocked, whether to block `create_branch`, `create_pull_request` and `create_repository`, and whether the hook test runs in CI.
- **User manual and marketing:** none of them yet says the WebGPU retry passed.
- **Carried over, not re-checked in this sync:** the SPEC-024 minors and removing the retired checks; the open M0 test-first gaps (Tasks 1 and 2); the "Types I and II" false refusal (SPEC-008); SPEC-011's component diagram; the metric known limits in ISSUE-014.

## Tracker Problems to Fix

1. **SPEC-027 sits under a signed-off milestone:** its 11 tasks are in phase M3, and its gate result is a decision row, not a gate task such as `M3.G2`. The figure and the matrix can't show the retry as its own gate.
2. **Deferred minors now live only in this file:** the M3 and SPEC-027 build workspaces in `.superpowers/sdd/` were deleted after Max signed off SPEC-027, so these findings have no other record in the repository. They need a tracked home (tasks, an issue, or a spec section).
   - **From M3:** M9 (the sheet-folder guard compares path strings), M10 (the OMOP builder doesn't check its role), M11 (the descriptor pattern accepts a trailing newline and non-ASCII digits), M13 (rounding differs between Python and TypeScript).
   - **From the SPEC-027 final review:** m1 (turning MedCPT on needs a decision spec and code, see above); m2 (a scoring failure that isn't a worker crash, such as a lost GPU device or a hung session, leaves the broken scorer cached until the page reloads); m3 (an abandoned ranking still holds the worker queue, older than SPEC-027); m4 (no download size or progress for the 219 MB, up to 300 s load); m5 (the worker guard skips the final-address check for `no-cors` requests, and its comment omits dynamic `import()`); m6 (two stale comments in `config.ts`); m7 (amendment A2 has no ACCEPT row); m8 (closed: the evidence is now committed and the build passed).
   - **From SPEC-027 Task 1:** a failed fp16 conversion leaves its file in `build/onnx/`; the reviewer kept it Minor because the site loads the model by pinned commit.
3. **STALE NOTE, SPEC-017:** its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
4. **ISSUE-022 `commit:` field is empty:** the issue was closed in `8055237`, but the field stays empty until Max gives the hash.
5. **SPEC-028's three open questions have no task:** see What Isn't Built Yet.
6. **The 12 December 19:02 sync was never committed:** its status file, images and doc edits are still in the working tree. This sync builds on them.
7. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **MedCPT's speed was measured on one machine:** Max's Mac with an Apple metal-3 adapter. Other GPUs, and GPU memory with WebLLM also loaded, were not measured. The load budget is 4 times one cold load, rounded up to 30 s.
- **WebGPU limits who could use the switch:** it shows only with a `shader-f16` adapter. Other browsers keep PubMed's order with no message (SPEC-027 D2).
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind. Ratings carry over between runs.
- **Real builds run only in Max's terminal:** Turbopack can't bind a port in the sandbox (the ISSUE-001 cause), so the build-output check on fresh builds was confirmed by Max, not in this session.
- **The sandbox's Node `fetch` needs a proxy preload:** the rating sheet was made in the sandbox with ISSUE-023's workaround after Max's terminal run failed for an unknown reason.
- **The OMOP counts describe one vocabulary release:** MeSH "2026 Release" and Athena "v5.0 29-AUG-26". Descriptor codes only.
- **Small answer samples:** the M2 gate rests on three runs of 10 questions and one reviewer's judgement of 35 quotes.
- **PubMed results move:** search scores describe one day's results.
- **Deploys weren't checked:** the GitHub API can't be reached from the sandbox.

## Next Steps

1. **Max:** commit the 19:02 sync output and this sync together, run the MedCPT relabel commit, then push the 19 commits in one push.
2. **Max:** decide whether MedCPT should ship. If yes, it needs a decision spec covering m1 (and probably m2 and m4) before any code.
3. **Max with Claude:** write the M4 spec and build plan (T-040, T-041, M4.G) so M4 can start.
4. **Max:** give the deferred minors in Tracker Problems item 2 a tracked home, and decide where SPEC-027's gate sits in the tracker.
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 hash, SPEC-028's three questions and an ACCEPT row for amendment A2.
