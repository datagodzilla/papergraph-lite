# PaperGraph Lite: Project Status
*Created: 2026-12-14 21:01 EST*

**Bottom line:** **M5 plan Task 5 is committed (`3280e10`): the cards now take metrics only from the model's labels, behind a switch that stays off on the public site. Task 6 (the live metric run) followed at 21:04 EST as `680ca42`, during this sync.** The tracker still reads 90.4% (75 of 83 points), 42 of 49 tasks, with gates M0 to M4 passed, because no M5 task is recorded done yet; T-055 and T-056 now have commit evidence and are waiting for the project-tracker agent. Everything is pushed: GitHub `main` is at `57e07cf`, and its CI run passed all three jobs, including the deploy. The two PubIntelligence blog posts are live without the fictional user. ISSUE-027 is resolved again (`63c855e`, 21:09 EST): Max saved the key as an Actions secret, and run 49443660058's upload step logged "Uploaded 10 examples". The old repository variable still holds the key in plain text and should be deleted.

![Vertical milestone line, 90.4% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 0%.](00_IMAGES/milestones_12142026_2101.png)

*Figure 1. The pointer is set to M5, where the work is: plan Tasks 1 to 5 are committed, but none of M5's 8 points (T-019, T-055 to T-060) is recorded done yet, so it shows 0%. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 21:00 EST on 2026-12-14.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-14.

| Module | Goal | Exit gate | State (2026-12-14 21:01) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show, through SPEC-031: code lists every number, the model labels it, code checks every label (T-019, T-055 to T-060) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-031 D6 and D7) | **In progress, gate not run. SPEC-031 accepted 2026-12-14 19:29 EST (ACCEPT-SPEC-031-20261214). Plan Tasks 1 to 5 committed (`687102b`, `6cade92`, `4c2e266`, `d83ba10`, `3280e10`); Task 6 committed `680ca42` (21:04 EST, after this status's HEAD). Test set 4 PMID list frozen 20:03 EST (`a6ae418`); blind labels not yet written** |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029 and SPEC-031. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5. The build follows `docs/superpowers/plans/M5_BUILD_PLAN_12142026.md` (8 tasks) through subagent-driven development in another session, with its ledger in `.superpowers/sdd/M5_BUILD_PLAN_12142026/progress.md`. Task 5 (`3280e10`, D4 and D10) passed its review after one fix round: the label timer now starts when the call leaves the shared model's queue (ruling T5-R8). Before the commit, Max ran the browser tests (passed, by Max's report), and the ledger records that the built site has no `__loadSharedModel`. Task 6 (the live metric run and `score:metrics --found`) was implemented with 1,620 tests passing. Its first review found two Important issues: the eval hook could ship in the public build, and the test-4 guard was untested. Its first fix round (1,630 tests) passed re-review, and Task 6 was committed as `680ca42` at 21:04 EST, during this sync, after its review came back clean following one fix round; Max built the site and checked that the public `out/` has no `__papergraphMetricsEval` (ledger). Task 7 has started: its Step 1 is three live runs and their scoring, in Max's terminal. No gate run is pending: the gate run is plan Task 8 (T-060, then T-019), after the development runs and Max's blind labels.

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

**Five of six gates have passed; M5 is being built on SPEC-031, with five of its plan's eight tasks committed and none of its tracker tasks recorded done yet.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 90.4% of points (75 of 83) and 42 of 49 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 8 points (T-019, 2 points; T-055 to T-060, 1 point each).
- **Evidence:** 0 DRIFT, 0 READY, 42 checks pass, 1 pending (T-019). T-055 and T-056 have no evidence entries, so the tracker can't flag them as READY; see Tracker Problems to Fix.
- **Forecast:** the tool prints 2026-12-13, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `57e07cf`, the 20:40 progress sync, on top of `3280e10` (plan Task 5). GitHub `main` is at `57e07cf` (checked through the GitHub connector).
- **CI and deploy:** CI run 49442216910 on `57e07cf` passed its python, web and deploy jobs (deploy finished 01:57:28 UTC), read from the public Actions API. The runs on `2b91d24` and `d7c5ccb` passed too.
- **Checks run at `57e07cf`** (`check_committed.sh`, a clean copy of HEAD, 21:00 EST):
  - vitest: 1,600 of 1,600 passed in 74 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:** at 21:01 it held the M5 session's Task 6 work (9 modified files under `web/` plus `.gitignore`, and 9 untracked files); that work was committed as `680ca42` at 21:04 EST. Also untracked: `eval/results/score-search-2026-12-13T23-03-38Z.json`, kept local on purpose (`79ccb77`).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question and can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
- **Outputs:**
  - A static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with ranked article cards in pages of 10, citation counts, scroll buttons, three example questions, study-type labels, a comparison table, local diagnostics, a privacy notice and the `/admin` page.
  - `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`, and `METRIC_LABEL_TIMEOUT_S` is `null`, so abstract metrics, the answer, metric labelling and MedCPT ranking don't appear on the public site.
- **How it gets built:**
  - Spec first, then failing tests, then code.
  - Each task gets a fresh reviewer, and each milestone or fix wave gets a whole-branch review.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote. Under SPEC-031, it also labels numbers that code has already found, and code checks every label and takes every value from the text.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, and iCite citation counts. Abstract metrics, answer and MedCPT are hidden. Last deployed from `57e07cf` (CI run 49442216910, passed) |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported), with scores and a summary written by code. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Load budget 300 s. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml`, Mondays 06:00 UTC or by hand. Runs pass and are scored, and a skipped LangSmith upload prints a warning (SPEC-029 A1). Since the key became an Actions secret, run 49443660058 uploaded 10 examples to LangSmith (ISSUE-027 resolved, `63c855e`) |
| Pages deploy | Deploys queue instead of failing when two pushes land close together (`061e0fb`, ISSUE-028) |
| `/admin` page (SPEC-029) | A static page from committed results: search, answers, rank and metrics sections, the checks text, deploy history and a public-page notice |
| Pre-push check | `check_committed.sh` passes at `57e07cf` |
| M5 metrics (SPEC-031 D1 to D4, D9, D10) | Code lists every number as a candidate; one closed-choice label request per paper; every label checked; the cards and table take metrics only from those labels, for the visible page, through one shared model with calls run one at a time (`3280e10`). Unit- and browser-tested with a scripted model on synthetic data; not run against a live model yet, and off in the public build |
| Issue log | 28 committed entries: 15 resolved, 13 at `workaround` (ISSUE-027 closed again in `63c855e`). ISSUE-029 (owner commands run from the wrong folder) was opened at 21:06 EST in the M5 session and isn't committed yet |
| Blog | Both PubIntelligence posts live at www.clinicalaiinsider.com/blog/ without the fictional user (blog repo `8f51e07`, Pages run 49442570794 passed) |

## How Far We've Come

- **Since the 20:40 status** (HEAD `d83ba10`):
  - `3280e10`: plan Task 5. Labels for the visible page through a shared model, with no rule-extracted values on the cards (SPEC-031 D4). Its review passed after one fix round.
  - `d7c5ccb`, `a665440`: blog drafts cleaned of the persona, and ISSUE-027 reopened.
  - `57e07cf`: the 20:40 progress sync. Max fixed its commit message and pushed; GitHub `main` now matches the local clone.
  - The blog repo's cleaned posts were pushed (`8f51e07`) and are live.
  - The CI and deploy runs that the 20:40 status couldn't see have now been checked, and all passed.
- **No new decisions** in `decisions.md` since FREEZE-METRIC-PMIDS-TEST4-20261214 (20:03 EST) and CLOSE-SPEC-032-20261214.
- **Earlier today, still current:** SPEC-031 accepted (19:29 EST), SPEC-032 accepted for an offline replay and then closed (Option D), and test set 4's PMID list frozen (`a6ae418`).

## What Isn't Built Yet

- **M5 plan Tasks 6 to 8:** the live metric run and `score:metrics --found` (Task 6, committed `680ca42` after this status's HEAD), the development runs and the timeout amendment (Task 7, which also measures how long an answer can wait behind a label call), and the review and the one gate run (Task 8: T-060, then T-019). The M5 session owns Tasks 6 and 7; Task 8's gate needs Max.
- **Blind labels for test set 4:** `eval/metric_labels_test4.json` doesn't exist yet. Max labels it blind before the gate run (T-058).
- **The old `LANGSMITH_API_KEY` repository variable:** still exists beside the new secret, with the key unencrypted. Max deletes it and considers rotating the key.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.

## Tracker Problems to Fix

1. **STALE NOTE, T-055:** it is `todo` with no evidence, but plan Tasks 2 to 4, which it covers, are committed and reviewed (`6cade92`, `4c2e266`, `d83ba10`). The project-tracker agent should record it with that evidence.
2. **STALE NOTE, T-057:** it is `todo` with no evidence, but plan Task 6 is committed (`680ca42`, 21:04 EST) and its review passed after one fix round. The project-tracker agent should record it with that evidence.
3. **STALE NOTE, T-056:** it is `todo` with no evidence, but plan Task 5 is committed (`3280e10`). The ledger shows its review passed after one fix round, and Max reported the browser tests passed. The project-tracker agent should record it with that evidence.
4. **STALE NOTE, T-019:** its title still says "a third test set … (SPEC-011 D2, D6, D7)". SPEC-031 D6 moved the gate to the fourth test set, `eval/metric_test4_pmids.json`. Its `next_action` ("Resume at T-060") is current.
5. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **SPEC-031 labelling hasn't met a live model yet.** Tasks 1 to 5 are tested with a scripted model on synthetic data; the first live runs are Task 7's Step 1, with the hook Task 6 added (`680ca42`).
- **The answer can wait behind one label call** when both run on the page (ruling T5-R8). This is recorded for SPEC-031's timeout amendment, and Task 7 measures it.
- **This status reflects HEAD `57e07cf`.** Task 6 landed as `680ca42` while the sync was running; it is noted where it changes a statement, but the checks and tracker counts above are from `57e07cf`.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max, on GitHub:** delete the `LANGSMITH_API_KEY` repository variable (the secret now does the job; variables aren't encrypted or masked), and consider rotating the key.
2. **Max, with the M5 session:** Task 7's Step 1, the three live metric runs and their scoring, then the timeout amendment.
3. **Project-tracker agent, with Max's go-ahead:** record T-055, T-056 and T-057 with their commit evidence, and fix T-019's title.
4. **Max:** label test set 4 blind into `eval/metric_labels_test4.json` (T-058) before the gate run.
5. **Max, with the M5 session:** the plan Task 8 review and the one gate run (T-060, then T-019).
