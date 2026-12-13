# PaperGraph Lite: Project Status
*Created: 2026-12-13 07:49 EST*

**Bottom line:** **Everything is committed and pushed: GitHub `main` is at `0bf495a`, the tracker reads 90.4%, and M0 to M3 are done. What is left is M4 (admin page and scheduled evals, no plan yet) and the parked M5 metrics work.** Since the 07:41 status, two docs-only commits landed and Max pushed all 21 waiting commits. The user manual and the marketing kit now say MedCPT "passed its test on 13 December 2026, not on the public site" (`e7b7a2d`), and the 07:41 progress sync is committed (`0bf495a`). MedCPT on WebGPU passed its gate (RESULT-SPEC027-MEDCPT-20261213: nDCG@10 +0.090, median 10.7 s for 50 papers), and `SHOW_MEDCPT` stays `false` until its own decision spec.

![Vertical milestone line, 90.4% complete overall, pointer at M3 Better ranking and concepts. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12132026_0749.png)

*Figure 1. The pointer stays on M3, the furthest milestone with progress, at 100% (24 of 24 points). M4 hasn't started and has no build plan. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 07:49 EST on 2026-12-13; nothing in the tracker changed since 07:41.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 07:49) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers after loading (SPEC-027 D6) | **Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s) and Max signed SPEC-027 off. Switch stays off** |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run. No spec or build plan yet |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 and its decision specs; the State column is a snapshot, and `decisions.md` is the source of truth.

**Latest gate result:** unchanged since 07:41. SPEC-027's run `rank-run-2026-12-13T00-42-31Z`, scored in `eval/results/score-rank-2026-12-13T12-21-49Z.json`, gave nDCG@10 0.896 against 0.806 and a median of 10,665 ms for 50 papers. Nothing is owed for this gate.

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

**M0 to M3 are done, the MedCPT retry passed with the switch kept off, and nothing is waiting to be committed or pushed; M4 is next and has no plan.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 90.4% of points (66 of 73) and 37 of 41 tasks done; 0 in progress, 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
  - Left: T-040, T-041 and M4.G (5 points), and T-019 (2 points).
- **Evidence:** 0 DRIFT and 0 READY; 37 tasks check out and 1 is pending (T-019).
- **Forecast:** not meaningful. It says 2026-12-13 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `0bf495a` (2026-12-13 07:48 EST). GitHub `main` is also at `0bf495a`, checked through the GitHub connector, so 0 commits are unpushed.
- **Working tree:** clean apart from `00_PROJECT_TRACKER/dashboard.html`, which this status's tracker refresh re-rendered.
- **Checks run for this status:** `check-committed: OK (0bf495a)`: vitest 1,336 of 1,336 in 55 files, `tsc` and eslint clean, pytest 152 passed, 4 skipped, 1 deselected.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and traces every value to a sentence in an abstract, with no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. The answer model and the MedCPT model load only in test and eval builds; MedCPT comes from Hugging Face at a pinned commit. Tests and fixtures are synthetic (SPEC-002 D7), and there is no patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with ranked article cards, study-type labels, a comparison table, local diagnostics and a privacy notice. `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`. The MeSH-to-OMOP file stays in the gitignored `data/local/`.
- **How it gets built:** spec first, then failing tests, then code, with a fresh reviewer per task and a whole-branch review before each gate. One fixed LangGraph.js graph runs in the browser; code builds the query and filters the evidence, and WebLLM only picks which offered sentences to quote.
- **Who decides:** Max accepts specs, signs off every gate, labels gold data, rates ranking pairs, reviews answers, decides releases, runs every git command and controls deploys. Agents never push, deploy, lower a threshold or weaken a test; since SPEC-028, hooks block agent pushes and merges.
- **Who uses the result:** visitors to the public demo, presenters using the user manual and marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search, with metrics, answer and MedCPT hidden. The 21 commits pushed this morning include the results summary text change (`3f857bd`). Whether that deploy ran was not checked |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases; the M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate: runs answered 10 and 9 of 10, and Max found 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers, cold load 70.3 s for a 219 MB fp16 model, load budget 300 s. Not on the public site |
| Rating workflow (SPEC-027 D5) | The sheet lists only unrated pairs and `rank:merge` adds new ratings; `eval/rank_relevance.json` holds 138 ratings |
| MeSH-to-OMOP builder (T-032) | `make omop-file` writes integer IDs only to `data/local/`; Max's live build mapped 8,072 of 31,110 descriptor codes |
| Agent push block (SPEC-028) | Two PreToolUse hooks block `git … push` and GitHub connector writes; `scripts/test_agent_hooks.sh` covers AC1 to AC5 |
| User manual and marketing kit | Committed in `e7b7a2d`: the user manual (v0.4), white paper, brand guide and two pamphlets label MedCPT "Passed, not live" (passed its test on 13 December 2026, speed measured on one computer) |
| Progress records | The 19:02 and 07:41 status files, README, project documentation, ETL log, matrix and hub are committed (`e7b7a2d`, `0bf495a`) |
| Issue log | 24 entries: 11 resolved, 13 at `workaround`, 0 open |
| Admin page, scheduled evals, metrics v2 | Not built (M4, M5) |

## How Far We've Come

- **Gates and sign-offs:** none new since 07:41. SPEC-027 passed (RESULT-SPEC027-MEDCPT-20261213) and Max signed it off; M3 was already signed off.
- **Committed since the last status (07:41, at `b2dd1cf`):** 2 docs-only commits.
  - `e7b7a2d`: the MedCPT "Passed, not live" relabel in 5 customer-facing files, and the 19:02 status record with its images.
  - `0bf495a`: the 07:41 progress sync (status file, images, README, project documentation, ETL log, matrix, hub, dashboard).
- **Pushed:** all 21 commits from `e5e425c` to `0bf495a`; GitHub `main` moved from `1f344ca` to `0bf495a`.
- **Last status's open items:** closed are the commit and push (Next Steps 1) and "none of the marketing says the retry passed". Still open: where SPEC-027's gate lives in the tracker, a tracked home for the deferred minors, SPEC-017's status, ISSUE-022's commit field, SPEC-028's three questions, an ACCEPT row for amendment A2, and the M4 build plan.

## What Isn't Built Yet

- **Shipping MedCPT:** turning the switch on needs its own decision spec and code, because the model import, the build-output check and the ONNX runtime copy follow the eval-build flag, not `SHOW_MEDCPT` (final-review minor m1). Turning it on and deploying are Max's steps.
- **M4:** the scheduled live search evals (T-040), the public `/admin` page (T-041) and the M4 gate (AC17, AC18, privacy notice against real requests). No spec or build plan yet.
- **Public answer:** its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **SPEC-028 open questions for Max:** whether `git stash push` stays blocked, whether to block `create_branch`, `create_pull_request` and `create_repository`, and whether the hook test runs in CI.
- **Carried over, not re-checked here:** the SPEC-024 minors, the open M0 test-first gaps, the "Types I and II" false refusal (SPEC-008), SPEC-011's component diagram, and the metric limits in ISSUE-014.

## Tracker Problems to Fix

1. **SPEC-027 sits under a signed-off milestone:** its 11 tasks are in phase M3, and its gate result is a decision row, not a gate task such as `M3.G2`. The figure and the matrix can't show the retry as its own gate.
2. **Deferred minors have no tracked home:** they are recorded only in the committed 07:41 status file (`PROJECT_STATUS_12132026.md`, Tracker Problems item 2): M9, M10, M11 and M13 from M3, and m1 to m7 from the SPEC-027 final review. They need tasks, an issue or a spec section.
3. **STALE NOTE, SPEC-017:** its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
4. **ISSUE-022 `commit:` field is empty:** closed in `8055237`; the field waits for Max's hash.
5. **SPEC-028's three open questions and amendment A2's missing ACCEPT row have no task.**
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **MedCPT's speed was measured on one machine:** Max's Mac with an Apple metal-3 adapter. Other GPUs, and GPU memory with WebLLM also loaded, were not measured.
- **WebGPU limits who could use the switch:** it shows only with a `shader-f16` adapter; other browsers keep PubMed's order (SPEC-027 D2).
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds run only in Max's terminal:** Turbopack can't bind a port in the sandbox (ISSUE-001), so fresh builds were confirmed by Max, not here.
- **Small answer samples:** the M2 gate rests on three runs of 10 questions and one reviewer's judgement of 35 quotes.
- **PubMed results move:** search scores describe one day's results.
- **The deploy after this morning's push wasn't checked:** the connector shows the commits on `main`, but not the Pages workflow run.

## Next Steps

1. **Max:** check that the Pages deploy for `0bf495a` passed (the Actions tab), since the push carried `3f857bd`'s results summary change to the public build.
2. **Max:** decide whether MedCPT should ship. If yes, it needs a decision spec covering m1 (and probably m2 and m4) before any code.
3. **Max with Claude:** write the M4 spec and build plan (T-040, T-041, M4.G) so M4 can start.
4. **Max:** give the deferred minors a tracked home, and decide where SPEC-027's gate sits in the tracker.
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 hash, SPEC-028's three questions and an ACCEPT row for amendment A2.
