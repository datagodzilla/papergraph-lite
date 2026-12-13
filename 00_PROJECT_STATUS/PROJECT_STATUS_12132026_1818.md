# PaperGraph Lite: Project Status
*Created: 2026-12-13 18:18 EST*

**Bottom line:** **The T-053 fix wave is committed, pushed and green in CI (`73d2f07`, run 49175475942), so the deferred-minor triage is done in substance; the tracker still reads 96.1% (74 of 77 points) because T-053 waits for the tracker agent to record it.** Max approved the triage of all 58 open rows: 10 fixed in the wave, plus S30-F2, which the pager fix also settles; 7 closed with reasons; the rest scheduled for the MedCPT ship spec, the next OMOP file work or a later polish loop. SPEC-027 amendment A2 (load budget 300 s) now has its decision row (AMEND-SPEC-027-A2-20261213), which closes m7. ISSUE-027 explains why the first weekly run didn't reach LangSmith: no `LANGSMITH_API_KEY` secret. Max added it, and a second weekly run (49176218032) uploaded 10 examples. Everything is pushed: GitHub's `main` is at `3cd1611`.

![Vertical milestone line, 96.1% complete overall, pointer at M4 Admin. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 89%; M5 Metrics 0%.](00_IMAGES/milestones_12132026_1623.png)

*Figure 1. The pointer marks M4, the furthest milestone with progress. M4's gate is signed off; its one open point is T-053, whose evidence now holds but which the tracker hasn't recorded (see Tracker Problems to Fix). Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 18:15 EST on 2026-12-13; they haven't changed since 16:23, so this is the 16:23 figure.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-13.

| Module | Goal | Exit gate | State (2026-12-13 18:18) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off; A2 load budget accepted 2026-12-13 |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | **Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). T-053 fix wave green in CI (`73d2f07`); T-053 not yet recorded done** |
| M5 Metrics (new approach) | Metric extraction good enough to show, through a new approach spec (T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5) | Not run. The M1-metrics gate it replaces closed as not passed (0.897 / 0.603) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013 and SPEC-029. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M4 is signed off; no gate run is pending. T-053 isn't part of M4's gate, but it is M4's last open point. Its evidence: Max's triage choices ("Apply as proposed", 2026-12-13), every one of the 58 then-open rows now carries an action or a closing reason, and the 11 fix-wave rows read "fixed `73d2f07`" (`de64c79`). The wave passed a whole-branch review (one Important finding and one regression fixed test-first; 5 Minor findings added to the list), and CI run 49175475942 passed, including the Playwright suite. M5 waits for a new approach spec.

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

**Five of six gates have passed and the deferred-minor triage is done in substance; what's left on the tracker is recording T-053 and the M5 metrics work.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 96.1% of points (74 of 77) and 41 of 43 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: T-053 in M4 (1 point, evidence now holds) and T-019 in M5 (2 points).
- **Evidence:** the refresh reports 0 DRIFT, 0 READY, 41 checks pass, 1 pending (T-019). T-053 has no evidence check in `tasks.yaml`, so the refresh can't see that it is ready; this status counts it as 1 READY.
- **Forecast:** the tool prints 2026-12-13, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `3cd1611` (18:13 EST), ISSUE-027's record. GitHub's `main` was at `3cd1611` when checked through the GitHub API at 18:19 EST, and the local branch has nothing ahead of `origin/main`.
- **CI and deploy:** run 49175475942 on `73d2f07` passed python, web (build and Playwright) and deploy; run 49176320471 on `de64c79` passed all three. The search eval run 49176218032 (started by hand on `73d2f07`) passed.
- **Checks run at `3cd1611`** (18:16 EST):
  - vitest: 1,507 of 1,507 passed in 68 files;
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
  - Each task gets a fresh reviewer, and each milestone or fix wave gets a whole-branch review.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions. Metrics, answer and MedCPT are hidden. Deployed by CI run 49176320471 on `de64c79` |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported). SPEC-030 adds the scores shown in the quotes, a score table (now with a screen-reader caption) and a summary written by code. Off on the public site |
| Results pages and page aids (SPEC-030 D5 to D7) | Pages of 10 with a pager at the top and bottom, floating scroll buttons and three example questions. Since `73d2f07` the top pager shows a focus ring after a bottom-pager click (WCAG 2.4.7), only the top pager takes focus, and an empty filter result reads "none shown" |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Load budget 300 s (A2, accepted). Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml`, Mondays 06:00 UTC or started by hand, now with a 15-minute job timeout. Run 1 (49144866757) re-scored to 10 of 10 (`58e633f`) but skipped its LangSmith upload (no secret, ISSUE-027). Run 2 (49176218032, by hand, 23:02 UTC) passed and uploaded 10 examples; its score artifact isn't committed yet |
| `/admin` page (SPEC-029) | A static page from committed results: search, answers, rank and metrics sections, the checks text, deploy history and a public-page notice. Since `73d2f07` a search row also names searches that stopped, failed or returned no papers, and the CI run link has screen-reader text |
| Pre-push check | `check_committed.sh` makes its clean copy as a shared clone (ISSUE-025); its regression test replays `c357e21` (ISSUE-026) |
| Deferred minors | `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md`: 72 rows; 44 open (all with an action), 11 fixed in `73d2f07`, 17 closed |
| Issue log | 27 entries: 13 resolved, 14 at `workaround` (ISSUE-027 is the newest), none open |
| Architecture and user docs | Figure 4 (answer flow) and user manual 0.5 (`aadde64`) |
| Metrics v2 | Not built (M5) |

## How Far We've Come

- **Decided by Max since the 17:19 status:**
  - the T-053 triage, "Apply as proposed", with the fix wave in native mode and one review at the end;
  - AMEND-SPEC-027-A2-20261213 (17:52 EST): `MEDCPT_LOAD_TIMEOUT_S` = 300, closing m7.
- **Committed since `b468b73`:** 4 commits, all pushed.
  - `ecd1e48`: the 17:19 progress sync.
  - `73d2f07`: the T-053 fix wave, 19 files (10 deferred minors, S30-F2, and the A2 row). Max's first two attempts didn't commit (the multi-line paste didn't run); the third did.
  - `de64c79`: the 11 fix-wave rows marked fixed.
  - `3cd1611`: ISSUE-027, from another session.
- **T-053 fix wave review:** a fresh reviewer on the whole diff found 1 Important finding (the admin row gave no reason for a Fail caused by a search returning no papers) and 1 regression in the first pager fix (a ring on mouse clicks). Both were fixed test-first (4 tests failed before, pass after). The 5 Minor findings went to the list as T053-R2b, R4, R5, R6 and R7; R5 is closed with a note.
- **Weekly eval in LangSmith:** ISSUE-027 found that run 1 skipped its upload because the repository had no `LANGSMITH_API_KEY` secret. Max added the secret, uploaded run 1's score from the terminal, and run 2's step printed "Uploaded 10 examples". It stays at `workaround`: a missing secret still skips silently.
- **Last status's open items:** T-053 is done in substance. The Figure 4 browser check, SPEC-030's "What I learned" section and the small items in Tracker Problems to Fix are still open.

## What Isn't Built Yet

- **Recording T-053:** the tracker agent records it done, with `73d2f07`, `de64c79` and CI run 49175475942 as evidence.
- **Weekly run 2's score:** Max downloads the `score-search` artifact (kept until 2027-03-13), rates any new top-5 papers, re-scores and commits it (SPEC-029 D5).
- **A visible warning when the LangSmith key is missing:** ISSUE-027's remaining fix. It changes SPEC-029's skip-without-key rule, so it needs a decision spec first.
- **SPEC-030 follow-ups:** the "What I learned" section, which Max writes, and new user-manual screenshots showing the pager.
- **Shipping MedCPT:** needs its own decision spec first (m1 to m5, S27-T1 and S30-T4d wait for it).
- **Public answer:** its own step, at Max's choice (SPEC-019 D1).
- **M5 (T-019):** waits for a new approach spec, on a fresh set, with thresholds unchanged.

## Tracker Problems to Fix

1. **READY, T-053:** marked `todo`, but its evidence holds: every open row has an action or a closing reason, and the 11 fix-wave rows read fixed in `73d2f07`, green in CI run 49175475942. The project-tracker agent should record it, which would take the tracker to 97.4% (75 of 77 points). `tasks.yaml` has no evidence check for it, which is why the refresh reports 0 READY.
2. **STALE NOTE, SPEC-017:** its Status row still says D1, D2 and D4 are held, but RELEASE-SPEC-017-D1-20261210 released D1. It needs Max's closing decision.
3. **The `commit:` field is empty in ISSUE-022 and ISSUE-025:** they were fixed in `8055237` and `fc84cb8`; the fields wait for Max's hash.
4. **SPEC-028's three open questions have no task.**
5. **ISSUE-027's open question has no task:** whether to warn, or fail scheduled runs, when the LangSmith key is missing (needs a decision spec).
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The SPEC-030 answer view has been seen only in eval builds,** because `SHOW_ANSWER` is false on the public site.
- **A weekly run can come back incomplete** until Max rates the newly seen top-5 papers; run 2's artifact hasn't been looked at yet.
- **The LangSmith upload can still skip silently** if the secret is removed or renamed (ISSUE-027), and no test can check a GitHub secret.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001). The T-053 focus ring was confirmed by CI's Playwright run, not by eye.
- **Figure 4 passed Archify's automated checks but not its browser check,** and no one has looked at it yet.

## Next Steps

1. **Project-tracker agent, at Max's word:** record T-053 done with its evidence.
2. **Max:** download weekly run 2's `score-search` artifact, rate any new top-5 papers, re-score and commit it.
3. **Max:** decide whether a missing LangSmith key should warn or fail (ISSUE-027); if yes, Claude drafts the decision spec.
4. **Max:** write SPEC-030's "What I learned" section and run Figure 4's browser check (`node ~/.claude/skills/archify/bin/archify.mjs browser-check docs/architecture/figures/fig-4-answer-flow.html`).
5. **Max:** settle the small items: SPEC-017's status, the ISSUE-022 and ISSUE-025 hashes, and SPEC-028's three questions.
