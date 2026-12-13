# PaperGraph Lite: Project Status
*Created: 2026-12-12 19:02 EST*

**Bottom line:** **The MedCPT retry on WebGPU (SPEC-027) is 7 of 11 tasks in, with every code change for shipping the switch committed and reviewed, and the tracker reads 82.2%: lower than at 16:08 only because SPEC-027 added 17 points of work.** The rest is measuring: the live run record (T-049, in progress), a rating sheet of new pairs (T-050), then two steps that need Max, pinning the half-precision file and setting the load limit (T-051), and rating, scoring and the gate (T-052). The thresholds are unchanged and `SHOW_MEDCPT` stays `false` until a passing result is recorded.

- **SPEC-027 so far:** fp16 export (`1f344ca`), load budget and crash recovery (`e5e425c`), WebGPU-only switch (`8c676cb`), scorer on WebGPU with warm-up (`a5d229a`), worker guard (`5d80c0d`), results-screen fixes (`3f857bd`) and the build-output check (`77cfa21`), with amendment A1 for the asyncify runtime files (`49fdc11`).
- **Also new:** SPEC-028 hooks that block agent pushes and merges (`308fab3`), the architecture design spec with three figures (`23c127b`) and an Architecture tab in the summary hub (`a7c64d5`).
- **Tests:** `check-committed: OK (3fa9874)`, 152 passed and 4 skipped. vitest 1,329 of 1,329, and `tsc` and eslint clean.
- **Not pushed yet:** 14 commits, from `e5e425c` to `3fa9874`. The public site still runs the SPEC-024 search, with the answer, MedCPT and metrics off.

![Vertical milestone line, 82.2% complete overall, pointer at M3 Better ranking and concepts. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 75%; M4 Admin 0%; M5 Metrics 0%.](00_IMAGES/milestones_12122026_1902.png)

*Figure 1. The pointer marks M3. Its gate passed at about 16:03 EST, and SPEC-027's 11 tasks (T-042 to T-052) were then added under M3, so M3 reads 75% (18 of 24 points). M4 hasn't started. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 19:01 EST on 2026-12-12.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-12.

| Module | Goal | Exit gate | State (2026-12-12 19:02) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0). The test-first gaps in Tasks 1 and 2 were listed as open; not re-checked here |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | Signed off 2026-12-04 (Max, GATE-M1), with search at 9 of 10. Re-checked on the SPEC-024 search: 10 of 10 (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all the checks, at least 7 of 10 questions get an answer on two live runs, and Max finds no unsupported claims (SPEC-001 §6, DECISION-ISSUE019-FIX-20261209). AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is still its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results. The OMOP file is published only after the licence decision. AC15 and AC16. For the retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers after loading (SPEC-027 D6) | **Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212): switch not shipped, file kept local. SPEC-027 retry: 7 of 11 tasks done, T-049 in progress, T-051 and T-052 need Max. Its result isn't in yet** |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run. No build plan yet |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set picked and frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-001 §6) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011 and SPEC-013. In `tasks.yaml`, a gate task carries it: `M0.G` to `M4.G`, and T-019 for the metrics gate. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The goals and gates are restated from SPEC-001 and its decision specs. The State column is a snapshot; `decisions.md` is the source of truth.

**Current work, SPEC-027 in M3:** the M3 gate is signed off, so the current work is the retry. Each done task passed its task review; minor findings go to the SPEC-027 final review.

| Task | What | State | Evidence |
|---|---|---|---|
| T-042 | fp16 export in the converter (D1) | Done | `1f344ca`; Max's local convert run passed all 4 copy-check queries at 16:42 EST |
| T-043 | Shared loader with the load budget, and crash recovery (D3, settles K1 once the budget is set; M7) | Done | `e5e425c` |
| T-044 | The switch shows only with a `shader-f16` WebGPU adapter (D2) | Done | `8c676cb` |
| T-045 | The scorer on WebGPU, with warm-up and a closed runtime path (D1 to D4) | Done | `a5d229a` |
| T-046 | The worker's guard (M4) | Done | `5d80c0d` |
| T-047 | Results screen and switch fixes (M1, M2, M3, M6, M12) | Done | `3f857bd` |
| T-048 | Build-output check (M8), with amendment A1 | Done | `77cfa21`, `49fdc11`; Max's public and eval builds pass the check |
| T-049 | The live spec records the adapter, the cold load time and the origins (D5, M5) | In progress | Code committed in `87fe001`; the task isn't marked done |
| T-050 | A rating sheet of new pairs only, and merging new ratings (D5) | To do | The M3 session had uncommitted changes in `web/lib/rank/` at 19:02 |
| T-051 | Pin the fp16 file, measure the cold load, set the budget (D1, D3) | To do, needs Max | — |
| T-052 | Rate, score and gate (D5, D6) | To do, needs Max | — |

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

**M0 to M3 are signed off, the MedCPT retry has every code change for shipping the switch committed and is moving to measurement, and 14 commits wait for Max to push.**

- **Tracker:** AMBER, because T-019 is blocked.
  - 82.2% of points (60 of 73) and 33 of 41 tasks done.
  - 1 in progress (T-049) and 1 blocked (T-019).
  - 4 of 6 gates passed (M0, M1, M2, M3).
- **Evidence:** 0 DRIFT and 0 READY; 33 tasks' evidence checks out and 1 is pending.
- **Why the percent fell from 87.5%:** SPEC-027 added 11 tasks and 17 points. 11 of those points are done, so the work moved forward while the share went down.
- **Forecast:** not meaningful. It says 2026-12-12 because baseline v1 is only proposed and has no finish date.
- **This status describes:** `3fa9874` (2026-12-12 19:00 EST). `origin/main` is at `1f344ca`, so 14 commits are unpushed. No commit you had already pushed was rewritten: `origin/main` is an ancestor of HEAD.
- **Uncommitted at 19:02:**
  - the MedCPT relabel in the user manual and 4 marketing files, written by the marketing session, with its commit script ready;
  - the M3 session's T-050 work in `web/lib/rank/`, `eval/schema.md` and `web/package.json`.
- **Checks run for this status:**
  - `check-committed` on `3fa9874`: OK, 152 passed, 4 skipped.
  - vitest: 1,329 of 1,329, run on the working tree, which includes the M3 session's uncommitted T-050 edits.
  - `tsc --noEmit` and eslint: clean, on the same working tree.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence and can add a short cited answer, made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, and traces every value to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005).
  - The answer model and the MedCPT ranking model load only in test and eval builds (SPEC-019, SPEC-025, SPEC-027).
  - The local OMOP build reads the `ohdsi_learning` vocabulary as `omop_agent_ro` on Max's machine only (SPEC-026).
  - Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, study-type labels, a comparison table, local diagnostics and a privacy notice. Metrics, the answer and MedCPT ranking stay hidden (`SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`). The public build carries no MedCPT worker and no ONNX runtime files, and a test checks that (`77cfa21`). The MeSH-to-OMOP file stays in the gitignored `data/local/`.
- **How it gets built:** spec first, then failing tests, then code, in build mode, with a fresh reviewer for each task and a whole-branch review before each gate. One fixed LangGraph.js graph runs in the browser. Code builds the query and filters the evidence. WebLLM only picks which of the offered sentences to quote, and code checks every pick.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data and reviews answers, decides releases, runs every git command and controls deploys. Agents never push, deploy, lower a threshold or weaken a test. Since SPEC-028, Claude Code hooks block agent pushes and merges as a backstop.
- **Who uses the result:** visitors to the public demo, presenters using the user manual and marketing kit, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search, live since the 15:52 EST deploy on 2026-12-12. Metrics, answer and MedCPT all hidden. The 14 unpushed commits would change the results summary text (`3f857bd`); MedCPT stays off |
| Search (SPEC-024) | Builds the query from the question's topic phrases, tries up to 3 queries, and uses the first that finds a paper. The M1 search check scored 10 of 10 on it (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024) | Passed its gate: runs answered 10 and 9 of 10, and Max found 0 of 35 quotes unsupported. Off on the public site (`SHOW_ANSWER = false`) |
| MedCPT ranking, first test (T-030) | Ranked better (nDCG@10 0.900 against 0.820) but took about 119 s against 15 s, on CPU WebAssembly. Not shipped |
| MedCPT on WebGPU (SPEC-027) | Built in the eval build only: fp16 model, the switch only on a `shader-f16` adapter, a load budget with warm-up and crash recovery, a guarded worker, and a build-output check. Not yet measured, and the load budget isn't set yet (T-051) |
| MeSH-to-OMOP builder (T-032) | `make omop-file` writes integer IDs only, no names, to `data/local/`. Max's live build mapped 8,072 of 31,110 descriptor codes |
| Agent push block (SPEC-028) | Two PreToolUse hooks in `.claude/settings.json` block `git … push` and GitHub connector writes; `scripts/test_agent_hooks.sh` covers AC1 to AC5 |
| Architecture records | The architecture design spec with figures 1 to 3 (`23c127b`), shown in a new Architecture tab of the summary hub (`a7c64d5`) |
| User manual and marketing kit | Committed text says MedCPT is "Tested, not shipped". The relabel to "In testing, not on the public site" is written but not committed |
| Issue log | 24 entries: 11 resolved, 13 at `workaround`, 0 open. ISSUE-024 closed in `49fdc11` |
| Admin page, scheduled evals, metrics v2 | Not built (M4, M5) |

## How Far We've Come

- **Gates:** no new gate since M3 (SIGNOFF-M3-20261212, about 16:03 EST).
- **Committed since the last status (16:08, at `c6bc439`):** 18 commits, from `9261e82` to `3fa9874`.
  - Records: the M3 gate run (`9261e82`) and the 16:08 progress sync (`9fd4411`).
  - SPEC-027: the spec and its plan (`f3944d7`), Tasks 1 to 7 (`1f344ca`, `e5e425c`, `8c676cb`, `a5d229a`, `5d80c0d`, `3f857bd`, `77cfa21`), amendment A1 and ISSUE-024 (`49fdc11`), the live-run record code (`87fe001`), and tracker updates (`2cea08c`, `3fa9874`).
  - SPEC-028 hooks (`308fab3`).
  - Architecture spec and hub tab (`23c127b`, `a7c64d5`), and the coach session record (`276cf1b`).
- **Decisions since the last status:** ACCEPT-SPEC-027-20261212, PROPOSE-SPEC-028-20261212, ACCEPT-SPEC-028-20261212 (about 18:11 EST) and AMEND-SPEC-027-A1-20261212 (18:33 EST).
- **Last status's open items:**
  - **Closed:** MedCPT on WebGPU now has a decision spec (SPEC-027) and tracker tasks (T-042 to T-052).
  - **Partly closed:** 9 of the deferred M3 Minor findings (M1 to M8 and M12) were taken into SPEC-027 D4, with T-043 to T-049 covering them. See Tracker Problems to Fix for the rest.
  - **Still open:** SPEC-017's status, ISSUE-022's commit field and the M4 build plan.

## What Isn't Built Yet

- **SPEC-027 measurement:** T-049 (in progress), T-050, then T-051 and T-052, both of which need Max: upload and pin the fp16 file, measure one cold load and set `MEDCPT_LOAD_TIMEOUT_S` (amendment A2), then rate the new pairs blind, score and decide. If the fp16 file fails, the work stops for Max (ACCEPT-SPEC-027-20261212).
- **Shipping MedCPT:** only after a decision row names a passing `score-rank` result (SPEC-027 D6). Turning on `SHOW_MEDCPT` and deploying are Max's steps.
- **M4:** the scheduled live search evals (T-040), the public `/admin` page (T-041) and the M4 gate (AC17, AC18, privacy notice against the site's real requests). No M4 build plan yet.
- **Public answer:** turning it on is its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, after M4 (DECISION-PARK-T019-20261208).
- **SPEC-028 open questions for Max:** whether `git stash push` should stay blocked, whether to block `create_branch`, `create_pull_request` and `create_repository`, and whether the hook test runs in CI.
- **Carried over, not re-checked in this sync:**
  - the SPEC-024 minors and removing the retired checks;
  - the open M0 test-first gaps (Tasks 1 and 2);
  - the "Types I and II" false refusal (SPEC-008);
  - SPEC-011's component diagram;
  - the metric known limits in ISSUE-014.

## Tracker Problems to Fix

1. **SPEC-027 sits under a signed-off milestone:** its 11 tasks are in phase M3, whose gate passed at 16:03. So the figure and the matrix show M3 at 75% with a passed gate, and SPEC-027's own gate (T-052) has no gate task such as `M3.G2`. A separate phase or a named retry gate would make the state readable.
2. **4 deferred M3 Minor findings still live only in a gitignored folder:** the M3 ledger in `.superpowers/sdd/` lists 13 deferred findings plus M14, which was already resolved. The 16:08 status said 14, but 13 is right. SPEC-027 D4 took in M1 to M8 and M12. That leaves M9 (the sheet-folder guard compares path strings), M10 (the OMOP builder doesn't check its role), M11 (the descriptor pattern accepts a trailing newline and non-ASCII digits) and M13 (rounding differs between Python and TypeScript). A clean checkout would lose them.
3. **T-049's code is committed but the task has no evidence:** `87fe001` is the T-049 commit, but the task has no evidence entry yet, so the tracker can't flag it READY. It probably waits for the live run in Max's terminal.
4. **STALE NOTE, SPEC-017:** its status line still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
5. **ISSUE-022 `commit:` field is empty:** the issue was closed in `8055237`, but the field stays empty until Max gives the hash.
6. **SPEC-028's three open questions have no task:** see What Isn't Built Yet.
7. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **MedCPT on WebGPU is not measured yet:** the first test's 119 s was CPU WebAssembly with an 8-bit model. No speed or quality claim for the WebGPU version can be made until T-052.
- **WebGPU limits who could use the switch:** it shows only with a `shader-f16` adapter. Other browsers keep PubMed's order with no message (SPEC-027 D2).
- **Real builds run only in Max's terminal:** Turbopack can't bind a port in the sandbox (the ISSUE-001 cause), so the build-output check on fresh builds was confirmed by Max, not in this session.
- **Ranking quality rests on one rater:** Max rated 127 papers for 10 questions, blind. T-050 adds only new pairs, so the earlier ratings carry over.
- **The OMOP counts describe one vocabulary release:** MeSH "2026 Release" and Athena "v5.0 29-AUG-26". Descriptor codes only.
- **Small answer samples:** the M2 gate rests on three runs of 10 questions and one reviewer's judgement of 35 quotes.
- **PubMed results move:** search scores describe one day's results.
- **Deploys weren't checked:** the GitHub API can't be reached from the sandbox.

## Next Steps

1. **Max:** run the MedCPT relabel commit script, then push the 14 commits (plus the relabel) in one push, as decided earlier today.
2. **Claude, M3 session:** finish T-049 and T-050, then hand T-051 to Max.
3. **Max:** T-051, uploading and pinning the fp16 file, then one cold load, so the load budget can be set (amendment A2). Then T-052: rate, score and decide.
4. **Max:** decide where SPEC-027's gate lives in the tracker, and give the 4 remaining deferred Minor findings (M9, M10, M11, M13) a tracked home.
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 hash and SPEC-028's three open questions.
