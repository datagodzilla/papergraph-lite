# PaperGraph Lite: Project Status
*Created: 2026-12-16 04:33 EST*

**Bottom line:** **M5's learned scorer is built through its training script. Five of the plan's nine tasks are committed, and the first scored held-out run hasn't produced results yet.** Plan Task 4 (the picker, the shared checks and placeholder weights, `8e913bb`) and Task 5 (`npm run train:metric-scorer` and the three held-out rotations, `7f7f68d`) joined Tasks 1 to 3. Each passed review with no open Critical or Important findings. The tracker reads 90.9% (80 of 88 points), 47 of 54 tasks and 5 of 6 gates, with T-061 now recorded done (uncommitted). A CI timeout in the trainer's test (ISSUE-031) blocked one deploy. It was fixed in `5b06c3d` and is now resolved with real CI evidence. GitHub `main` matches local at `16a23bd`, and CI run 49744288815 passed and deployed. The gate thresholds are unchanged (precision 0.95, recall 0.70 on test4), and `SHOW_METRICS` stays `false`.

![Vertical milestone line, 90.9% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 38%.](00_IMAGES/milestones_12162026_0433.png)

*Figure 1. The pointer is at M5, the only open milestone. M5 shows 38% (5 of 13 points): SPEC-031's T-055, T-056, T-057 and T-059 are done, and so is SPEC-033's T-061. T-062 to T-067 and the gate task T-019 are still open. Points come from `00_PROJECT_TRACKER/tasks.yaml` (with the uncommitted T-061 edit) as refreshed at 04:33 EST on 2026-12-16.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-16.

| Module | Goal | Exit gate | State (2026-12-16 04:33) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show, through SPEC-033: code lists every number, and a learned scorer per kind picks which to keep (T-019, T-061 to T-067; SPEC-031's T-055 to T-057 and T-059 are done) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7). The gate runs only after every development set reaches precision 0.97 and recall 0.75, held out | **In progress, gate not run.** Plan Tasks 1 to 5 committed (`656ab8e`, `6fed14e`, `c2cf8fa`, `8e913bb`, `7f7f68d`). The first scored held-out run hasn't produced results yet. Test4 PMID list frozen (`a6ae418`); blind labels not yet written (T-066) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031 and SPEC-033. In `tasks.yaml` a gate task carries it: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5. The build follows `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (9 tasks), run by subagents in another session. Its ledger is `.superpowers/sdd/M5_BUILD_PLAN_12152026/progress.md`.

- **Task 4 (`8e913bb`):**
  - `pickMetrics` in a browser-safe `web/lib/evidence/metric-scorer.ts`, with a test that pins it to import no Node module.
  - The SPEC-031 checks moved into `metric-checks.ts`.
  - A Node-only weights hash in `metric-scorer-hash.ts`, and placeholder weights in `metric-scorer-weights.json`.
  - Review approved it with no Critical or Important findings.
- **Task 5 (`7f7f68d`):**
  - `npm run train:metric-scorer` trains on the 90 development abstracts and writes the weights.
  - It scores each development set with a scorer trained on the other two, writing `train-metrics-heldout-<set>-<stamp>.json`.
  - The Opus review found one Important issue: the plan's file name would have been read by the `/admin` loader, and a null score could break the site build. The files were renamed, a test pins it, and the re-review passed.
- **Held-out run:** the ledger says Max is running `npm run train:metric-scorer`, the first scored held-out run. No `train-metrics-heldout-*` file exists yet, and the weights are still the placeholder.
- **No gate run is pending.** The gate is plan Task 9 (T-067, then T-019). It needs Task 6 (`score:metrics` with the scorer), the development runs passing their bar (Task 7), Task 8 (metrics on the page and the hook-leak fix) and Max's blind labels (T-066).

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

**Five of six gates have passed. M5's scorer is built through training (plan Tasks 1 to 5), and its first held-out score is the next number that matters.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 90.9% of points (80 of 88) and 47 of 54 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 8 points (T-019, 2 points; T-062 to T-067, 1 point each).
  - T-061 was recorded done at 02:36 EST with Max's approval. That edit to `tasks.yaml` isn't committed yet.
- **Evidence:** 0 DRIFT, 0 READY, 47 checks pass, 1 pending (T-019).
- **Forecast:** the tool prints 2026-12-15, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `16a23bd` (the ISSUE-031 correction, 2026-12-16 02:29), plus the uncommitted T-061 tracker edit. GitHub `main` is at `16a23bd`.
- **CI and deploy:**
  - Run 49728997556 on `4a9f17b` failed at the unit tests (ISSUE-031), so its deploy was skipped.
  - Run 49731534477 on `6f0f127` passed and deployed at 06:07:09 UTC.
  - Run 49744288815 on `16a23bd` passed and deployed at 07:34:09 UTC.
- **Checks run at `16a23bd`** (`check_committed.sh`, a clean copy of HEAD):
  - vitest: 1,712 of 1,712 passed in 83 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:**
  - the files this sync writes;
  - the T-061 edit in `00_PROJECT_TRACKER/tasks.yaml`;
  - the marketing session's `.gitignore` line (LinkedIn drafts kept out of the repository) and `marketing/blog/README.md`;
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
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last deployed from `16a23bd` (CI run 49744288815, passed) |
| Live site checks (`6f0f127` deploy) | Returns 200. The CSP `connect-src` is unchanged. There's no `__papergraphMetricsEval` and no scorer in the public bundle. `__loadSharedModel` is still there but inert, until plan Task 8 Step 6 removes it |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or by hand. Run 49693783356 passed with the re-added Actions secret |
| `/admin` page (SPEC-029) | A static page built from committed results. Since `7f7f68d` it ignores the held-out training files, and a test pins that |
| Pre-push check | `check_committed.sh` passes at `16a23bd` |
| M5 metrics (SPEC-033 D1 to D5) | The finder reads more number forms (`656ab8e`). There are 44 binary features (`6fed14e`) and a deterministic trainer with out-of-fold thresholds (`c2cf8fa`). `pickMetrics` and the shared checks with placeholder weights came in `8e913bb`, and the training and held-out script in `7f7f68d`. Tested on synthetic data. Not yet trained on real labels, and not wired to the page |
| Issue log | 31 entries: 16 resolved, 15 at `workaround`. ISSUE-031 (CI unit tests time out on the trainer's out-of-fold test) was opened, fixed and resolved on 2026-12-16 |
| Blog | Both PubIntelligence posts are live at www.clinicalaiinsider.com/blog/ (blog repo `1698ad5`) |

## How Far We've Come

- **Since the 21:15 status** (HEAD `c2cf8fa`):
  - `8e913bb`: plan Task 4 (the picker, the shared checks and placeholder weights).
  - `4a9f17b`: the 21:15 progress sync.
  - `27f1a0b`: ISSUE-031 opened after CI run 49728997556 failed on `4a9f17b`.
  - `5b06c3d`: the fix. The out-of-fold test trains once per fold, making 6 training calls instead of 22. Locally it dropped from 2,389 ms to 662 ms, with every assertion and tolerance unchanged.
  - `7f7f68d`: plan Task 5 (training and the three held-out rotations).
  - `6f0f127` and `16a23bd`: ISSUE-031 resolved, then corrected. The first close cited a CI pass that hadn't run yet; the real pass is run 49731534477.
- **CI and deploy:** after the one failure on `4a9f17b`, both later runs passed and deployed.
- **No new decisions** in `decisions.md` since ACCEPT-SPEC-033 and DECISION-SPEC-031-TRACKER-TASKS (2026-12-15).
- **Earlier, still current:** SPEC-031 stopped (DEV-STOP-SPEC-031-20261215); the test4 PMID list is frozen (`a6ae418`), and test4 stays unseen by any extractor.

## What Isn't Built Yet

- **The first scored held-out run (Task 5's output):** `npm run train:metric-scorer` in Max's terminal. It writes the trained weights and the three `train-metrics-heldout-*` files. Its numbers decide whether development changes are needed.
- **M5 plan Task 6:** `score:metrics` extracts with the scorer.
- **M5 plan Task 7:** the development runs and the stop rule. Every development set must reach precision 0.97 and recall 0.75 held out, with at most three changes after the first scored held-out run.
- **M5 plan Task 8:** metrics on the page from the scorer, plus the hook-leak fix in Step 6.
- **Blind labels for test4:** Max labels them before the gate run (T-066).
- **M5 plan Task 9:** the review and the one gate run (T-067, then T-019). This needs Max.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.

## Tracker Problems to Fix

1. **STALE NOTE, T-062 ("SPEC-033 training script"):** it is `todo`, but plan Task 5, the training script, is committed (`7f7f68d`) and its review passed. If T-062 means the script, it can be recorded with that evidence. If it means a scored run, it waits for the held-out results.
2. **Uncommitted tracker edit:** T-061 is recorded done in the working tree only. Until it's committed, the tracker numbers in this status are ahead of `16a23bd` by one point.
3. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

The 21:15 item (T-061 still `todo`) is fixed by item 2's edit.

## Known Limits

- **The scorer hasn't scored a real abstract yet.** Tasks 1 to 5 are tested on synthetic data. The committed weights are placeholders until the first training run.
- **Training data is small:** 90 development abstracts in three sets of 30, the same sets SPEC-031's prompt was tuned on. Each held-out set is scored by a scorer trained on the other 60. The `metric_labels_test3.json` rotation is the honest check, because the old patterns were never tuned on it (SPEC-033 D5).
- **The hook leak is still in the public bundle:** `__loadSharedModel` and `createScriptedModel` ship but are inert. Plan Task 8 Step 6 removes them.
- **Pushes often miss the first time** (ISSUE-029). All three pushes on 2026-12-16 needed a second try, so check GitHub `main` after each push.
- **CI is slower than the owner's Mac:** a test that passed locally in 2.4 s timed out at 5 s in CI (ISSUE-031). Training tests on real data in Tasks 5 to 7 should be timed before they're pushed.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max:** commit the T-061 tracker edit, then check that GitHub `main` matches after the push.
2. **Max:** finish the first scored held-out run (`npm run train:metric-scorer`), then commit the weights and the three held-out files.
3. **M5 session, with Max's commit:** plan Task 6 (`score:metrics` with the scorer), then Task 7's development runs and the stop rule.
4. **Max:** label test4 blind (T-066) before the gate run.
5. **Max, with the M5 session:** plan Task 8 (metrics on the page and the hook-leak fix), then the Task 9 review and the one gate run (T-067, then T-019).
