# PaperGraph Lite: Project Status
*Created: 2026-12-13 17:19 EST*

**Bottom line:** **The M4 gate is signed off (SIGNOFF-M4-20261213), and SPEC-030 is built, deployed and signed off (SIGNOFF-SPEC-030-20261213). The tracker reads 96.1% (74 of 77 points), with gates M0 to M4 passed.** The weekly search workflow has now run once, started by hand (run 49144866757); after Max rated 6 new top-5 papers, the re-score found a relevant paper in the top 5 for 10 of 10 questions, which passes. The SPEC-030 documentation follow-ups are done: a new answer-flow figure (Figure 4) and user manual 0.5 (`aadde64`). ISSUE-026 is resolved (`e12d049`; its record, `b468b73`). Two tasks are left: T-053, Max's triage of 58 open deferred minor findings, and T-019, the metrics gate, blocked until a new approach spec in M5. Everything is pushed: GitHub's `main` is at `aadde64`.

![Vertical milestone line, 96.1% complete overall, pointer at M4 Admin. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 89%; M5 Metrics 0%.](00_IMAGES/milestones_12132026_1623.png)

*Figure 1. The pointer marks M4, the furthest milestone with progress. M4's gate is signed off. The one point still open there is T-053, the deferred-minor triage. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 17:18 EST on 2026-12-13; they haven't changed since 16:23, so this is the 16:23 figure.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 17:19) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | **Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). First weekly search run passed 10 of 10 after re-score (`58e633f`). T-053 (triage) still open** |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013 and SPEC-029. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M4 is signed off. Max's words: "M4 gate signed off, start Task 1". The record re-ran AC18 and the privacy-notice tests (2 files, 77 tests passed at `c6ac5ba`); AC17's browser test ran on Max's machine. SPEC-030 was built after the gate, as SPEC-030 D8 required, and Max signed it off at about 15:07 EST: "AC14 reviewed, 0 wrong values, sign off SPEC-030". No gate run is pending; M5 waits for a new approach spec.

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

**Five of six gates have passed and SPEC-030 is live; what's left is a triage task and the M5 metrics work.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 96.1% of points (74 of 77) and 41 of 43 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: T-053 in M4 (1 point) and T-019 in M5 (2 points).
- **Evidence:** 0 DRIFT, 0 READY, 41 checks pass, 1 pending (T-019).
- **Forecast:** the tool prints 2026-12-13, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `aadde64`, the answer-flow figure and user manual commit, plus `b468b73` (17:24 EST), which records ISSUE-026's fix hash. GitHub's `main` was at `aadde64` when checked through the GitHub API at 17:17 EST; `b468b73` is local only.
- **CI and deploy:** Max reported that the run on `116f602` passed and deployed, and that the public site shows pages of 10 and the example questions. The sandbox can't query GitHub Actions (`gh` fails a certificate check), so no run ID is recorded here.
- **Checks run at `aadde64`** (17:20 EST):
  - vitest: 1,497 of 1,497 passed in 67 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 156 passed, 1 skipped, 1 deselected.
- **Working tree:** clean apart from this run's own files (the refreshed tracker dashboard and this status file).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and traces every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
- **Outputs:**
  - A static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with ranked article cards in pages of 10, scroll buttons, three example questions, study-type labels, a comparison table, local diagnostics, a privacy notice and the `/admin` page.
  - `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`, so the answer, its scores and its summary don't appear on the public site.
- **How it gets built:**
  - Spec first, then failing tests, then code.
  - Each task gets a fresh reviewer, and each milestone gets a whole-branch review before its gate.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and, since SPEC-030, writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions. Metrics, answer and MedCPT are hidden. Deployed with `116f602` (Max reported the deploy passed) |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported). SPEC-030 adds the scores shown in the quotes, a score table and a summary written by code. Max's AC14 review found 0 wrong values on the 10 eval questions. Off on the public site |
| Results pages and page aids (SPEC-030 D5 to D7) | Pages of 10 with a pager at the top and bottom, floating scroll buttons, and three example questions below the submit button. Tested at widths of 320, 768 and 1280 and with the keyboard |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | Run script, LangSmith upload and `search-eval.yml` (Mondays 06:00 UTC, or started by hand). First run 49144866757, started by hand on 2026-12-13: 10 of 10 returned, 6 top-5 papers unrated, so incomplete. Max rated them and the re-score (`eval/results/score-search-2026-12-13T21-37-51Z-rescore.json`) passed: 10 of 10 hits at 5, target 8 of 10 (`58e633f`). Whether the run's LangSmith upload ran isn't recorded in these files |
| `/admin` page (SPEC-029) | A static page from committed results: search, answers, rank and metrics sections, the checks text, deploy history (14 lines in `eval/deploys.json`) and a public-page notice |
| Pre-push check | `check_committed.sh` makes its clean copy as a shared clone, so the tests that read git history run (`fc84cb8`, ISSUE-025 resolved). The ISSUE-025 regression test now replays `c357e21`, whose admin lookup is batched, so it no longer times out (`e12d049`, ISSUE-026 resolved) |
| Deferred minors | `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`: 67 rows, 58 open (21 of them from SPEC-030). T-053 triages them |
| Issue log | 26 entries: 13 resolved, 13 at `workaround`, none open |
| Architecture and user docs (SPEC-030) | Figure 4, `docs/architecture/figures/fig-4-answer-flow.html`, shows `runAnswer` with the findings and summary written by code after `output_guard`; `MULTI_AGENT_WORKFLOW.md` links it. User manual 0.5 covers pages of 10, the scroll buttons, the example questions and the new count line (`aadde64`) |
| Metrics v2 | Not built (M5) |

## How Far We've Come

- **Decided by Max since the 10:47 status:**
  - ACCEPT-SPEC-030-20261213;
  - GATE-M4 and SIGNOFF-M4-20261213 (12:58 EST);
  - SIGNOFF-SPEC-030-20261213 (about 15:07 EST).
- **Committed since `322dc14`:** 9 commits.
  - `98229c6`: the 10:47 progress sync.
  - `fc84cb8`: the ISSUE-025 fix.
  - `c71b60e`: the privacy-notice host test (SPEC-029 D17).
  - `c357e21` and `a0eb63f`: the M4 final-review fixes and their deferred minors.
  - `ee51f03`: SPEC-030 and its build plan.
  - `c6ac5ba`: the SPEC-030 code, 30 files.
  - `116f602` and `cbb7543`: the M4 and SPEC-030 sign-off records.
- **SPEC-030 reviews:**
  - Each of the six tasks passed its spec and quality review. Tasks 3, 4 and 5 needed fix rounds.
  - The whole-branch review found 1 Critical, 2 Important and 5 Minor findings, all fixed in one wave and confirmed by a re-review. The Critical one: the live harnesses read only page 1.
- **Tracker:** T-040, T-041 and M4.G are now done, with evidence. T-054 (SPEC-030, 3 points) was added as done.
- **Since the 16:23 status:** `58e633f`, the first weekly search run, rated and re-scored, 10 of 10 (SPEC-029 D5), from another session; `09eff64`, the 16:23 progress sync. Max pushed both, and `cbb7543` before them; the sync commit's first push didn't reach GitHub, the second did.
- **Since the 16:48 status:** `8754319`, the 16:48 sync; `e12d049`, the ISSUE-026 fix (another session); `aadde64`, Figure 4, `MULTI_AGENT_WORKFLOW.md` and user manual 0.5. Max pushed all three; the first push of `aadde64` didn't reach GitHub, the second did. Then `b468b73`, ISSUE-026's `commit:` field (another session), not yet pushed.
- **Last status's open items:**
  - ISSUE-026 is resolved.
  - The answer-flow diagram and the user manual update are done. S30-T4d (a MedCPT reorder jumps to page 1) stays on the deferred list; the manual leaves it out because MedCPT isn't on the public site.

## What Isn't Built Yet

- **T-053:** Max triages the 58 open deferred minors (fix, schedule or close each row).
- **SPEC-030 follow-ups:** SPEC-030's "What I learned" section, which Max writes. New user-manual screenshots showing the pager (the current ones are from 12 December).
- **Weekly eval on GitHub:** the workflow runs; the first scheduled Monday run hasn't happened yet. Whether `LANGSMITH_API_KEY` is set and the upload ran isn't checked here.
- **Shipping MedCPT:** needs its own decision spec first (deferred minor m1).
- **Public answer:** its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, on a fresh set, with thresholds unchanged.

## Tracker Problems to Fix

1. **STALE NOTE, SPEC-017:** its Status row still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
2. **The `commit:` field is empty in ISSUE-022 and ISSUE-025:** they were fixed in `8055237` and `fc84cb8`; the fields wait for Max's hash. ISSUE-026's was filled in `b468b73`.
3. **SPEC-028's three open questions have no task.**
4. **T-054's size and phase were the tracker agent's call:** one 3-point task under M4. Max can ask to split it.
5. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The SPEC-030 answer view has been seen only in eval builds,** because `SHOW_ANSWER` is false on the public site. AC14 rests on Max's review of 10 questions.
- **The weekly workflow has run once, by hand:** its score needed a human re-score for 6 newly seen papers, so a weekly run can come back incomplete until those are rated.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).
- **Figure 4 passed Archify's automated checks but not its browser check,** which the sandbox blocks, and no one has looked at it yet.

## Next Steps

1. **Max:** triage the deferred minors (T-053), starting with the 21 `S30-*` rows.
2. **Max:** write SPEC-030's "What I learned" section, and run Figure 4's browser check (`node ~/.claude/skills/archify/bin/archify.mjs browser-check docs/architecture/figures/fig-4-answer-flow.html`).
3. **Max:** confirm whether run 49144866757 uploaded to LangSmith, and watch the first scheduled Monday run.
4. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 and ISSUE-025 hashes, and SPEC-028's three questions.
