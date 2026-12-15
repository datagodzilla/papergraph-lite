# PaperGraph Lite: Project Status
*Created: 2026-12-15 08:07 EST*

**Bottom line:** **M5 has six plan tasks committed, plus an inserted display task, but the live metric runs that decide the rest haven't started.** Task 6 (the live metric run hook, `680ca42`) and an inserted Task 7W (cards say when metrics are waiting, unreadable or need WebGPU, `45c7106`) are committed. The tracker still reads 90.4% (75 of 83 points) and 42 of 49 tasks, with gates M0 to M4 passed, because no M5 task is recorded done yet. T-055, T-056 and T-057 have commit evidence and are waiting for the project-tracker agent. GitHub `main` is at `45c7106`, and CI run 49546688660 passed all three jobs, including the deploy. Local `main` is one commit ahead with `820da3f` (ISSUE-029 at `workaround`), not yet pushed. Task 7's Step 1 has started but is stalled: the first live run (dev1, 2026-12-14) stopped at 21:29 EST with `ModelError: load_failed` and wrote no results file (ISSUE-030, open, not yet committed), so no dev set has a `metrics-found` file to score.

![Vertical milestone line, 90.4% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 0%.](00_IMAGES/milestones_12152026_0807.png)

*Figure 1. The pointer is set to M5, where the work is. Plan Tasks 1 to 6 and Task 7W are committed, but none of M5's 8 points (T-019, T-055 to T-060) is recorded done yet, so M5 shows 0%. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 08:06 EST on 2026-12-15.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-15.

| Module | Goal | Exit gate | State (2026-12-15 08:07) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show, through SPEC-031: code lists every number, the model labels it, code checks every label (T-019, T-055 to T-060) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-031 D6 and D7) | **In progress, gate not run.** SPEC-031 accepted 2026-12-14 19:29 EST (ACCEPT-SPEC-031-20261214). Plan Tasks 1 to 6 committed (`687102b`, `6cade92`, `4c2e266`, `d83ba10`, `3280e10`, `680ca42`), plus Task 7W (`45c7106`, DECISION-METRICS-WAITING-TEXT-20261214). Test set 4 PMID list frozen 20:03 EST (`a6ae418`); blind labels not yet written; the first live run (dev1) stopped at model load (ISSUE-030, open) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029 and SPEC-031. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5. The build follows `docs/superpowers/plans/M5_BUILD_PLAN_12142026.md` (8 tasks) through subagent-driven development in another session, with its ledger in `.superpowers/sdd/M5_BUILD_PLAN_12142026/progress.md`. Task 6 (`680ca42`) passed re-review after one fix round. The fix moved the eval hook behind a literal-guarded dynamic import with a guard test, and Max's build showed no `__papergraphMetricsEval` in the public `out/`. Max inserted Task 7W at 21:14 EST ("add the waiting text before Task 8") and approved a fifth state for browsers without WebGPU. Its two reviews approved it with no Critical or Important findings. It passed 1,650 tests and was committed as `45c7106` at 08:03 EST. It is display only: labelling, checks, scoring and the gate are unchanged, and `SHOW_METRICS` stays `false`. Task 7 has started, and its Step 1 (three live runs and their scoring, in Max's terminal) is stalled. The dev1 run, started after the 21:07 EST metrics eval build on 2026-12-14, stopped at 21:29 with `ModelError: load_failed` and wrote no file. The M5 session opened ISSUE-030 at 08:09 EST today (`open`, not committed), and `eval/results/` holds no `metrics-found-*` file. No gate run is pending. The gate run is plan Task 8 (T-060, then T-019), after the development runs and Max's blind labels.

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

**Five of six gates have passed. M5 has six of its plan's eight tasks and Task 7W committed, none of its tracker tasks recorded done yet, and the first live metric run stopped while loading the model (ISSUE-030).**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 90.4% of points (75 of 83) and 42 of 49 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 8 points (T-019, 2 points; T-055 to T-060, 1 point each).
- **Evidence:** 0 DRIFT, 0 READY, 42 checks pass, 1 pending (T-019). T-055, T-056 and T-057 have no evidence entries, so the tracker can't flag them as READY; see Tracker Problems to Fix.
- **Forecast:** the tool prints 2026-12-13, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `820da3f` (ISSUE-029, 08:05 EST), on top of `45c7106` (Task 7W). GitHub `main` is at `45c7106`; `820da3f` is local only, one commit ahead.
- **CI and deploy:** CI run 49546688660 on `45c7106` passed its python, web and deploy jobs (deploy finished 13:08:10 UTC), read from the public Actions API. The runs on `63c855e` and `cbb8be6` passed too.
- **Checks run at `820da3f`** (`check_committed.sh`, a clean copy of HEAD, 08:06 EST):
  - vitest: 1,650 of 1,650 passed in 78 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:** the files this sync writes; the M5 session's new ISSUE-030 entry and its row in `00_LOGS/README.md` (uncommitted); and `eval/results/score-search-2026-12-13T23-03-38Z.json`, which is kept local on purpose (`79ccb77`).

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
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, and iCite citation counts. Abstract metrics, answer and MedCPT are hidden. Last deployed from `45c7106` (CI run 49546688660, passed) |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported), with scores and a summary written by code. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Load budget 300 s. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml`, Mondays 06:00 UTC or by hand. Run 49443660058 uploaded 10 examples to LangSmith from the Actions secret (ISSUE-027 resolved, `63c855e`) |
| `/admin` page (SPEC-029) | A static page from committed results: search, answers, rank and metrics sections, the checks text, deploy history and a public-page notice |
| Pre-push check | `check_committed.sh` passes at `820da3f` |
| M5 metrics (SPEC-031 D1 to D4, D7, D9, D10) | Code lists every number as a candidate; one closed-choice label request per paper; every label checked; the cards and table take metrics only from those labels, for the visible page, through one shared model (`3280e10`). Cards and the table now say which state each paper is in: needs WebGPU, load the model, reading, couldn't read, or not stated (`45c7106`). A separate eval build runs the real model over a PMID list, and `score:metrics --found` scores its output (`680ca42`). Tested with a scripted model on synthetic data; the first live run stopped at model load (ISSUE-030, open), and it is off in the public build |
| Issue log | 29 committed entries: 15 resolved, 14 at `workaround`. ISSUE-029 (owner commands run from the wrong folder) is at `workaround` (`820da3f`, not pushed). ISSUE-030 (the live metrics run stops with `ModelError: load_failed`) was opened at 08:09 EST, `open`, not committed |
| Blog | Both PubIntelligence posts live at www.clinicalaiinsider.com/blog/ with a floating contents sidebar, a figure viewer and numbered captions (blog repo `1698ad5`, Pages deploy passed) |

## How Far We've Come

- **Since the 21:01 status** (HEAD `57e07cf`):
  - `680ca42`: plan Task 6. The live metric run hook, its own eval build and `score:metrics --found`. Its review passed after one fix round, and the public build has no hook (Max's grep).
  - `63c855e`: ISSUE-027 closed again; the weekly search run uploads from CI.
  - `cbb8be6`: the 21:01 progress sync.
  - `9e7dd63`: the README lists About the Name in its contents.
  - `45c7106`: Task 7W, inserted by Max (DECISION-METRICS-WAITING-TEXT-20261214, with the WebGPU state added at Max's request). Two reviews approved it.
  - `820da3f`: ISSUE-029 set to `workaround`: run owner commands with the project root prefix, in a second terminal tab.
  - CI and deploy passed on every pushed commit, the last at `45c7106`.
- **One new decision** in `decisions.md`: DECISION-METRICS-WAITING-TEXT-20261214 (display only).
- **Earlier, still current:** SPEC-031 accepted (2026-12-14 19:29 EST), SPEC-032 accepted and then closed (Option D), and test set 4's PMID list frozen (`a6ae418`).

## What Isn't Built Yet

- **M5 plan Task 7:** three live development runs, then their scoring with `score:metrics --found` (Step 1, Max's terminal), followed by any prompt or timeout changes and SPEC-031's timeout amendment. Task 7 also measures how long an answer can wait behind a label call. The first run (dev1) stopped at model load (ISSUE-030, open), so that comes first.
- **M5 plan Task 8:** the review and the one gate run (T-060, then T-019). This needs Max.
- **Blind labels for test set 4:** `eval/metric_labels_test4.json` doesn't exist yet. Max labels it blind before the gate run (T-058).
- **The old `LANGSMITH_API_KEY` repository variable:** if not yet deleted, it still holds the key unencrypted beside the new secret. Max deletes it and considers rotating the key. This status couldn't check repository variables.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.

## Tracker Problems to Fix

1. **STALE NOTE, T-055:** it is `todo` with no evidence, but plan Tasks 2 to 4, which it covers, are committed and reviewed (`6cade92`, `4c2e266`, `d83ba10`). The project-tracker agent should record it with that evidence.
2. **STALE NOTE, T-056:** it is `todo` with no evidence, but plan Task 5 is committed (`3280e10`). Its review passed after one fix round, and Max reported the browser tests passed.
3. **STALE NOTE, T-057:** it is `todo` with no evidence, but plan Task 6 is committed (`680ca42`), its review passed after one fix round, and CI passed on it.
4. **STALE NOTE, T-019:** its title still says "a third test set … (SPEC-011 D2, D6, D7)". SPEC-031 D6 moved the gate to the fourth test set, `eval/metric_test4_pmids.json`. Its `next_action` ("Resume at T-060") is current.
5. **Untracked work, Task 7W:** `45c7106` has no tracker task. It is display only and doesn't change the gate, so it needs either a small task row or a note under T-056; that is Max's choice.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **SPEC-031 labelling hasn't labelled anything with a live model yet.** Tasks 1 to 6 and 7W are tested with a scripted model on synthetic data; the first live run (dev1) stopped while loading the model (ISSUE-030).
- **The answer can wait behind one label call** when both run on the page (ruling T5-R8). This is recorded for SPEC-031's timeout amendment, and Task 7 measures it.
- **Owner commands can miss** when they run from the wrong folder (ISSUE-029). Three commits needed a rerun on 2026-12-14, so check `git log -1` after each.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max:** push `820da3f`, then check that GitHub `main` matches.
2. **Max, with the M5 session:** find why the model won't load in the live run (ISSUE-030), then Task 7's Step 1, the three live metric runs and their scoring, then the timeout amendment.
3. **Project-tracker agent, with Max's go-ahead:** record T-055, T-056 and T-057 with their commit evidence, fix T-019's title, and decide where Task 7W is recorded.
4. **Max:** label test set 4 blind into `eval/metric_labels_test4.json` (T-058) before the gate run, and delete the `LANGSMITH_API_KEY` repository variable if it is still there.
5. **Max, with the M5 session:** the plan Task 8 review and the one gate run (T-060, then T-019).
