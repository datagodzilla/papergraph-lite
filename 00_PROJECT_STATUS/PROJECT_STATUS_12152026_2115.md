# PaperGraph Lite: Project Status
*Created: 2026-12-15 21:15 EST*

**Bottom line:** **M5 changed approach today: model labelling stopped short of its bar, and a learned scorer replaced it. Three of the new plan's nine tasks are committed.** SPEC-031's development runs ended in DEV-STOP. After two prompt changes, the best set reached precision 0.352 and recall 0.543, against the bar of 0.97 and 0.75. Max then accepted SPEC-033 (ACCEPT-SPEC-033-20261215). It uses one logistic regression per kind over features of code's number candidates. Plan Tasks 1 to 3 are committed (`656ab8e`, `6fed14e`, `c2cf8fa`), each reviewed with no Critical or Important findings. The tracker reads 89.8% (79 of 88 points), 46 of 54 tasks and 5 of 6 gates. GitHub `main` is at `656ab8e`, where CI run 49698119065 passed and deployed. Local `main` has three more commits, not yet pushed. The gate thresholds are unchanged (precision 0.95, recall 0.70 on test4), and `SHOW_METRICS` stays `false`.

![Vertical milestone line, 89.8% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 31%.](00_IMAGES/milestones_12152026_2115.png)

*Figure 1. The pointer is at M5, the only open milestone. M5 shows 31% (4 of 13 points): SPEC-031's T-055, T-056, T-057 and T-059 are done. SPEC-033's T-061 to T-067 and the gate task T-019 are still open. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 21:08 EST on 2026-12-15.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-15.

| Module | Goal | Exit gate | State (2026-12-15 21:15) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show. Now through SPEC-033: code lists every number, and a learned scorer per kind picks which to keep (T-019, T-061 to T-067; SPEC-031's T-055 to T-057 and T-059 are done) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7). The gate runs only after every development set reaches precision 0.97 and recall 0.75, held out | **In progress, gate not run.** SPEC-031 stopped (DEV-STOP-SPEC-031-20261215). SPEC-033 accepted (ACCEPT-SPEC-033-20261215). Plan Tasks 1 to 3 committed (`656ab8e`, `6fed14e`, `c2cf8fa`), Task 4 being built. Test4 PMID list frozen (`a6ae418`); blind labels not yet written (T-066) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031 and SPEC-033. In `tasks.yaml` a gate task carries it: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5. The build follows `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (9 tasks), run by subagents in another session. Its ledger is `.superpowers/sdd/M5_BUILD_PLAN_12152026/progress.md`.

- **Done:** Task 1 (space-grouped numbers and millions, `656ab8e`), Task 2 (44 binary features per candidate, `6fed14e`) and Task 3 (a deterministic trainer with out-of-fold thresholds, `c2cf8fa`). Each passed review with no Critical or Important findings; Task 3's review ran on Opus because its threshold logic decides the gate.
- **In progress:** Task 4, the picker and the shared checks. Its files are in the working tree, not committed.
- **Plan change:** on 2026-12-15 21:04 EST Max added Step 6 to plan Task 8. It fixes the carried leak of `__loadSharedModel` and `createScriptedModel` into the public bundle, with a post-build check on `out/`. That code is inert on the live site.
- **No gate run is pending.** The gate is plan Task 9 (T-067, then T-019). It needs the training run (Task 5), the held-out development runs passing their bar (Task 7) and Max's blind labels (T-066).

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

**Five of six gates have passed. M5 switched from model labelling to a learned scorer, three of its nine plan tasks are committed, and no metric has been scored with the new approach yet.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 89.8% of points (79 of 88) and 46 of 54 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 9 points (T-019, 2 points; T-061 to T-067, 1 point each).
- **Evidence:** 0 DRIFT, 0 READY, 46 checks pass, 1 pending (T-019).
- **Forecast:** the tool prints 2026-12-15, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `c2cf8fa` (plan Task 3, committed 2026-12-15). Max chose to sync at `50bbe2e`, but Task 3 was committed before this run started, so `c2cf8fa` is the sync point. GitHub `main` is at `656ab8e`; `6fed14e`, `50bbe2e` and `c2cf8fa` are local only.
- **CI and deploy:** CI run 49698119065 on `656ab8e` passed with its deploy. Runs 49693396580 (`d8323ff`) and 49551659115 (`8a9ae33`) passed too. The search eval run 49693783356 passed after Max re-added the LangSmith secret.
- **Checks run at `c2cf8fa`** (`check_committed.sh`, a clean copy of HEAD):
  - vitest: 1,682 of 1,682 passed in 80 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:**
  - the files this sync writes;
  - the M5 session's Task 4 files (`metric-scorer.ts`, `metric-scorer-hash.ts`, `metric-checks.ts` and two tests) and its `.gitignore` change;
  - the marketing session's `marketing/blog/README.md`;
  - `eval/results/score-search-2026-12-13T23-03-38Z.json`, which is kept local on purpose (`79ccb77`).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
  - SPEC-033's scorer is trained in Max's terminal on the 90 development abstracts. The weights are committed, but no abstract text is saved.
- **Outputs:**
  - A static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with:
    - ranked article cards in pages of 10, with citation counts and scroll buttons;
    - three example questions;
    - study-type labels and a comparison table;
    - local diagnostics and a privacy notice;
    - the `/admin` page.
  - `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`, and `METRIC_LABEL_TIMEOUT_S` is `null`. So abstract metrics, the answer and MedCPT ranking don't appear on the public site.
- **How it gets built:**
  - Spec first, then failing tests, then code.
  - Each task gets a fresh reviewer, and each milestone or fix wave gets a whole-branch review.
  - One fixed LangGraph.js graph runs in the browser:
    - Code builds the query, filters the evidence and writes the summary from fixed templates.
    - WebLLM only picks which of the offered sentences to quote.
    - Under SPEC-033, metrics need no model: code lists the numbers, a fixed set of weights scores them, and code checks every pick.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last deployed from `656ab8e` (CI run 49698119065, passed) |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Scores and the summary are written by code. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or by hand. Run 49693783356 passed with the re-added Actions secret |
| `/admin` page (SPEC-029) | A static page built from committed results: search, answers, rank and metrics sections, the checks text, deploy history and a public-page notice |
| Pre-push check | `check_committed.sh` passes at `c2cf8fa` |
| M5 metrics (SPEC-033 D1 to D4) | `listCandidates` now reads space-grouped numbers and `million`/`billion` (`656ab8e`). Every candidate gets 44 binary features (`6fed14e`). A deterministic trainer fits one L2-regularised logistic regression per kind and sets each threshold from out-of-fold scores (`c2cf8fa`). Tested on synthetic data only; no weights are trained yet and nothing is wired to the page |
| SPEC-031 labelling | Built and tested, then stopped by DEV-STOP. Its code stays in the repository, unwired |
| Issue log | 30 entries: 15 resolved, 15 at `workaround`. ISSUE-030 (the model failed to load once) is at `workaround` (`5b3ee84`): it loaded on the next three runs, and the error now names WebLLM's cause |
| Blog | Both PubIntelligence posts are live at www.clinicalaiinsider.com/blog/ (blog repo `1698ad5`) |

## How Far We've Come

- **Since the 08:07 status** (HEAD `820da3f`):
  - `8a9ae33`: the 08:07 progress sync.
  - `d8323ff`: T-055, T-056 and T-057 recorded done with commit evidence; T-019's title names the fourth test set.
  - `5b3ee84`: ISSUE-030 set to `workaround`; a model load failure now keeps WebLLM's error.
  - `f7ff0e7`: SPEC-031 prompt changes 1 (short IDs) and 2 (stricter labelling rules).
  - `5299076`: the scored development runs, DEV-STOP and the acceptance of SPEC-033.
  - `656ab8e`, `6fed14e`, `c2cf8fa`: SPEC-033 plan Tasks 1 to 3.
  - `50bbe2e`: tracker decision. T-059 is done, T-058 and T-060 are removed as superseded, and plan Task 8 fixes the hook leak.
- **SPEC-031's development runs, scored** (precision / recall on dev1, dev2, dev3):

  | Prompt | dev1 | dev2 | dev3 |
  |---|---|---|---|
  | Original | 0.667 / 0.017 | 0.409 / 0.071 | 0.273 / 0.078 |
  | Change 1 | 0.259 / 0.500 | 0.210 / 0.437 | 0.341 / 0.483 |
  | Change 2 | 0.280 / 0.647 | 0.215 / 0.492 | 0.352 / 0.543 |

  Code listed 317 of the 358 labelled values as candidates, so the recall ceiling is above 0.75. The model's labelling was the limit, not the number finder. Max stopped under SPEC-031 D5 rather than spend change 3.
- **Five new decisions** in `decisions.md`, all approved by Max on 2026-12-15: PROMPT-CHANGE-1, PROMPT-CHANGE-2, DEV-STOP-SPEC-031, ACCEPT-SPEC-033 and DECISION-SPEC-031-TRACKER-TASKS.
- **CI and deploy** passed on every pushed commit, the last at `656ab8e`.
- **Earlier, still current:** the test4 PMID list is frozen (`a6ae418`), and test4 stays unseen by any extractor.

## What Isn't Built Yet

- **M5 plan Task 4:** the picker, the shared checks and placeholder weights. It is being built now.
- **M5 plan Task 5:** the training and held-out run (`npm run train:metric-scorer`, in Max's terminal). Training time on real data isn't measured yet.
- **M5 plan Tasks 6 to 8:**
  - `score:metrics` extracts with the scorer (Task 6).
  - The held-out development runs and the stop rule (Task 7). Every development set must reach precision 0.97 and recall 0.75 when scored by a scorer trained on the other two, with at most three changes.
  - Metrics on the page from the scorer, plus the hook-leak fix in Step 6 (Task 8).
- **Blind labels for test4:** Max labels them before the gate run (T-066).
- **M5 plan Task 9:** the review and the one gate run (T-067, then T-019). This needs Max.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.

## Tracker Problems to Fix

1. **STALE NOTE, T-061:** it is `todo`, but three of the four plan tasks it covers are committed and reviewed (`656ab8e`, `6fed14e`, `c2cf8fa`), and Task 4 is being built. It can be recorded done once Task 4 is committed. Until then it could read `in_progress`.
2. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

The 08:07 items (T-055, T-056 and T-057 evidence, T-019's title and where Task 7W is recorded) were fixed in `d8323ff`.

## Known Limits

- **The scorer hasn't scored a real abstract yet.** Tasks 1 to 3 are tested on synthetic data, and the weights are trained only in Task 5.
- **Training data is small:** 90 development abstracts in three sets of 30, the same sets SPEC-031's prompt was tuned on. Each held-out set is scored by a scorer trained on the other 60. The `metric_labels_test3.json` rotation is the honest check, because the old patterns were never tuned on it (SPEC-033 D5).
- **The hook leak is still in the public bundle:** `__loadSharedModel` and `createScriptedModel` ship but are inert, because the switch that turns them on is never set in the public build. Plan Task 8 Step 6 removes them.
- **Owner commands and pushes can miss** (ISSUE-029). First pushes missed several times on 2026-12-14 and 2026-12-15, so check GitHub `main` after each push.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max:** push `6fed14e`, `50bbe2e` and `c2cf8fa`, then check that GitHub `main` matches.
2. **M5 session, with Max's commit:** finish plan Task 4 (the picker and shared checks), then Task 5's training script.
3. **Max:** run the training and held-out run (Task 5) and the held-out development runs (Task 7) in a terminal. The gate stays closed until every development set reaches precision 0.97 and recall 0.75.
4. **Max:** label test4 blind (T-066) before the gate run.
5. **Max, with the M5 session:** plan Task 8 (metrics on the page and the hook-leak fix), then the Task 9 review and the one gate run (T-067, then T-019).
