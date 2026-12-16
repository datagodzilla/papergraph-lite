# PaperGraph Lite: Project Status
*Created: 2026-12-16 08:19 EST*

**Bottom line:** **M5 has stopped for Max's decision. SPEC-033's first scored held-out run missed the development bar in every rotation, and Max chose "Stop now under D5" (DEV-STOP-SPEC-033-20261216, 08:05 EST).** Precision held (1.000, 1.000 and 0.933), but recall was 0.345, 0.500 and 0.483 against the bar of 0.97 and 0.75. The dev1 rotation can't reach 0.75 under the D4 threshold rule: recall is capped at 0.741, because `or` and `rr` have too few training labels to fire when dev1 is held out. No change was spent. Plan Tasks 6 to 9 aren't built, the gate isn't run, test4 stays unseen and `SHOW_METRICS` stays `false`. The tracker reads 92.0% (81 of 88 points), 48 of 54 tasks and 5 of 6 gates, with T-062 recorded done (`565eeba`). The result files and the trained weights are committed as a record (`fa3bae0`, `6eb9c8a`); the app keeps the placeholder weights. GitHub `main` matches local at `6eb9c8a`, and CI run 49804671967 passed and deployed.

![Vertical milestone line, 92.0% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 46%.](00_IMAGES/milestones_12162026_0819.png)

*Figure 1. The pointer is at M5, the only open milestone. M5 shows 46% (6 of 13 points): SPEC-031's T-055, T-056, T-057 and T-059 are done, and so are SPEC-033's T-061 and T-062. T-063 to T-067 and the gate task T-019 are still open, and under DEV-STOP-SPEC-033-20261216 none of them runs until Max decides. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 08:19 EST on 2026-12-16.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-16.

| Module | Goal | Exit gate | State (2026-12-16 08:19) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show, through SPEC-033: code lists every number, and a learned scorer per kind picks which to keep (T-019, T-061 to T-067; SPEC-031's T-055 to T-057 and T-059 are done) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7). The gate runs only after every development set reaches precision 0.97 and recall 0.75, held out | **Stopped for Max's decision, gate not run** (DEV-STOP-SPEC-033-20261216, 08:05 EST). Plan Tasks 1 to 5 committed; the first held-out run missed the D5 bar in every rotation. Test4 PMID list frozen (`a6ae418`) and unseen; blind labels not written (T-066) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031 and SPEC-033. In `tasks.yaml` a gate task carries it: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, stopped. The build followed `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (9 tasks); its ledger (`.superpowers/sdd/M5_BUILD_PLAN_12152026/progress.md`) ends with "Tasks 6-9 not built; plan halted for Max's decision."

- **The held-out run** (`npm run train:metric-scorer`, Max's terminal, 08:02 EST, exit 1):

  | Held out | Trained on | Precision | Recall | Correct / found / labelled | Kinds fired |
  |---|---|---|---|---|---|
  | dev1 | dev2 + dev3 | 1.000 | 0.345 | 40 / 40 / 116 | auc, hr, n |
  | dev2 | dev1 + dev3 | 1.000 | 0.500 | 63 / 63 / 126 | auc, or, hr, rr, n |
  | dev3 | dev1 + dev2 | 0.933 | 0.483 | 56 / 60 / 116 | all six |

- **Where recall is lost:** the candidate finder lists 116 of 116, 125 of 126 and 112 of 116 labelled values, so it isn't the limit. The scorer is: its thresholds, set for a 0.98 precision floor per kind, stop early.
- **Why dev1 can't pass:** dev2 and dev3 hold 3 `or` and 5 `rr` labels, below `MIN_POSITIVES` (10), so those kinds never fire when dev1 is held out, and `follow_up` didn't fire either. That caps dev1's recall at 86 of 116 (0.741).
- **Deterministic:** the 12:58 and 13:02 UTC runs are identical apart from their dates. The final weights (all 90 abstracts) have sha256 `33612f71…` and are kept in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (`6eb9c8a`). `web/lib/evidence/metric-scorer-weights.json` is still the placeholder, so nothing fires.
- **No gate run is pending.** The next step is Max's: close M5 as not passed, or approve a new approach by decision spec. The thresholds don't change.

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

**Five of six gates have passed. M5's second approach (SPEC-033) is built through training but missed its development bar, and M5 now waits for Max's decision.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 92.0% of points (81 of 88) and 48 of 54 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 7 points (T-019, 2 points; T-063 to T-067, 1 point each).
- **Evidence:** 0 DRIFT, 0 READY, 48 checks pass, 1 pending (T-019).
- **Forecast:** the tool prints 2026-12-16, but it isn't meaningful: baseline v1 has no finish date, and M5's open tasks are halted.
- **This status describes:** `6eb9c8a` (the trained weights kept as a record, 2026-12-16 08:11). GitHub `main` is at `6eb9c8a`.
- **CI and deploy:**
  - Run 49777373686 on `35bb064` passed and deployed at 10:44:28 UTC.
  - Run 49802710071 on `565eeba` passed and deployed at 13:05:31 UTC.
  - Run 49804671967 on `6eb9c8a` passed and deployed at 13:14:56 UTC.
- **Checks run at `6eb9c8a`** (`check_committed.sh`, a clean copy of HEAD):
  - vitest: 1,712 of 1,712 passed in 83 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:**
  - the files this sync writes;
  - the marketing session's `.gitignore` line (LinkedIn drafts kept out of the repository) and `marketing/blog/README.md`;
  - `eval/results/score-search-2026-12-13T23-03-38Z.json`, which is kept local on purpose (`79ccb77`).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
  - SPEC-033's scorer was trained in Max's terminal on the 90 development abstracts. The result files hold PMIDs, metric values and counts only; no abstract text is saved.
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
    - Under SPEC-033, metrics would need no model: code lists the numbers, a fixed set of weights scores them, and code checks every pick.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last deployed from `6eb9c8a` (CI run 49804671967, passed) |
| Live site checks (`6eb9c8a` deploy) | Home and `/admin/` return 200, last modified 13:14:41 UTC. The CSP `connect-src` is unchanged. There's no `__papergraphMetricsEval` and no scorer (`pickMetrics`) in the public bundle. `__loadSharedModel` is still there but inert |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or by hand. Run 49693783356 passed with the re-added Actions secret |
| `/admin` page (SPEC-029) | A static page built from committed results. It ignores the `train-metrics-heldout-*` files, and a test pins that |
| Pre-push check | `check_committed.sh` passes at `6eb9c8a` |
| M5 metrics (SPEC-033 D1 to D5) | Finder, 44 features, deterministic trainer, `pickMetrics` with shared checks, and the training and held-out script are built and tested (`656ab8e` to `7f7f68d`). Trained once on real labels: precision 0.933 to 1.000, recall 0.345 to 0.500 held out, below the bar. Not wired to the page |
| Issue log | 31 entries: 16 resolved, 15 at `workaround`. No new issue since ISSUE-031 |
| Blog | Both PubIntelligence posts are live at www.clinicalaiinsider.com/blog/ (blog repo `1698ad5`) |

## How Far We've Come

- **Since the 04:33 status** (HEAD `16a23bd`):
  - `bd39b6d`: T-061 recorded done (SPEC-033 plan Tasks 1 to 4), with Max's approval.
  - `35bb064`: the 04:33 progress sync.
  - `565eeba`: T-062 recorded done with `7f7f68d` (plan Task 5, the training script), with Max's approval.
  - `fa3bae0`: DEV-STOP-SPEC-033-20261216 and the six held-out result files (two identical runs of three rotations).
  - `6eb9c8a`: the trained weights kept as a record in `eval/results/`; the app keeps the placeholder.
- **New decision:** DEV-STOP-SPEC-033-20261216, approved by Max at 08:05 EST ("Stop now under D5"). It records the held-out numbers, the recall by kind, the dev1 cap of 0.741 and that none of the three allowed changes was spent.
- **Pushes:** `565eeba` and `fa3bae0` each needed a second push (ISSUE-029); `35bb064` landed first try.
- **CI and deploy:** all three runs since the last status passed and deployed.
- **Earlier, still current:** SPEC-031 stopped (DEV-STOP-SPEC-031-20261215); the test4 PMID list is frozen (`a6ae418`), and test4 stays unseen by any extractor.

## What Isn't Built Yet

- **Max's decision on M5:** close it as not passed, or approve a new approach by decision spec. Every task below waits on it.
- **M5 plan Tasks 6 to 9** (T-063 to T-067): `score:metrics` with the scorer, the development runs, metrics on the page and the one gate run. Halted under DEV-STOP-SPEC-033-20261216.
- **Blind labels for test4** (T-066): only needed if a new approach reaches a gate run.
- **The hook-leak fix:** removing the inert `__loadSharedModel` and `createScriptedModel` from the public bundle was plan Task 8 Step 6, which won't run under the stop. It needs a home in whatever comes next.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.

## Tracker Problems to Fix

1. **STALE NOTE, T-063 to T-067:** each `next_action` still reads "M5 plan …" (for example "M5 plan score:metrics scorer"), but DEV-STOP-SPEC-033-20261216 halts the plan before Task 6. Once Max decides, the project tracker agent can update or remove them with that decision as evidence.
2. **STALE NOTE, T-019:** its `next_action` is "Resume at T-067 (SPEC-033 D7)", but T-067 won't run under the stop. The note should point at Max's M5 decision.
3. **Record wording, `decisions.md`:** DEV-STOP-SPEC-033-20261216 calls the `…12-58-21Z` files "a second run", but 12:58 UTC was the first run and 13:02 UTC the second. The numbers are right. That's the M5 session's entry, so the fix goes through it.
4. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

The 04:33 items are fixed: T-062 is recorded (`565eeba`) and T-061 is committed (`bd39b6d`).

## Known Limits

- **The scorer missed its bar on real labels.** Held-out recall was 0.345 to 0.500 against 0.75, with precision 0.933 to 1.000 against 0.97. The trained weights are a record only; nothing fires on the site.
- **Training data is small and unevenly spread:** 90 development abstracts in three sets of 30. Some kinds have very few labels in some sets (3 `or` and 5 `rr` across dev2 and dev3), which is what caps dev1's recall.
- **A possible label typo** is noted in the decision, not changed: dev3 PMID 40924423 has `follow_up` 112.9 years.
- **The hook leak is still in the public bundle:** `__loadSharedModel` and `createScriptedModel` ship but are inert.
- **Pushes often miss the first time** (ISSUE-029). Two of the three pushes since the last status needed a second try, so check GitHub `main` after each push.
- **CI is slower than the owner's Mac** (ISSUE-031): time real-data tests before pushing them.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max:** decide M5. Close it as not passed, or approve a new approach by decision spec. The thresholds stay as they are.
2. **Project tracker agent, after Max decides:** update T-063 to T-067 and T-019 to match the decision, with it as evidence.
3. **M5 session:** correct the run-order wording in DEV-STOP-SPEC-033-20261216 (12:58 was the first run).
4. **Max, with the next plan:** give the hook-leak fix (inert `__loadSharedModel` and `createScriptedModel`) a home, since plan Task 8 Step 6 won't run.
