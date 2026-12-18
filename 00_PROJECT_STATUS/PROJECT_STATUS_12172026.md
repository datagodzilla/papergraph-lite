# PaperGraph Lite: Project Status
*Created: 2026-12-17 19:17 EST*

**Bottom line:** **Nothing in the build has changed since the 09:21 status of 2026-12-16. The only change is a label correction in the eval data, and every record now agrees with `d01819f`, which is on GitHub `main`.** The tracker reads 97.6% (82 of 84 points), 49 of 50 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT. M5's metrics gate stays closed as not passed (SPEC-034). The two commits since then:
- `6456d2a` commits the 09:21 sync.
- `d01819f` corrects one development paper's labels from its abstract (DECISION-DEV3-LABEL-FIX-20261216). The follow-up for PMID 40924423 is 112.9 months, not years, and two group sizes are removed under the totals rule. No recorded result changes.

CI for every commit from `f707320` to `ae405aa` is now recorded as passed. CI run 50190864308 on `d01819f` passed and deployed at 19:20 EST. A live check at 19:24 EST found the site clean.

![Vertical milestone line, 97.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%.](00_IMAGES/milestones_12172026.png)

*Figure 1. The pointer is at M5, the only milestone not at 100%. M5 shows 78% (7 of 9 points): T-055, T-056, T-057, T-059, T-061, T-062 and T-068 are done. The 2 missing points belong to T-019, the metrics gate, which SPEC-034 D1 closed as not passed. It stays `blocked` because the tracker counts a gate as passed only when it is `done`. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `d01819f`, refreshed at 19:17 EST on 2026-12-17.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-17.

| Module | Goal | Exit gate | State (2026-12-17 19:17) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216). The gate never ran: SPEC-033's development runs missed their bar (DEV-STOP-SPEC-033-20261216). Test4 frozen (`a6ae418`) and unseen; R4 not delivered in this release; reopening needs a new spec (SPEC-034 D7) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml`, a gate task carries each gate: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, closed with a recorded result, as on 2026-12-16 (ISSUE-032, `workaround`):
- **Held-out results:** precision was 1.000, 1.000 and 0.933, and recall 0.345, 0.500 and 0.483. The development bar was 0.97 precision and 0.75 recall.
- **What SPEC-034 decided:** D1 closed the gate; D2 removed T-063 to T-067; D3 kept the SPEC-033 code unwired with placeholder weights; D4 made the test-hook fix into T-068, which is done.
- **Parked ways to reopen:** D5, balanced 5-fold by paper, and D6, more labelled abstracts. Either needs a new spec (D7). Any reopening will use the dev3 labels as corrected in `d01819f`.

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

**Five of six gates have passed. The sixth, metrics, is closed as not passed by Max's decision. No build task is open, and the records match the code.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 97.6% of points (82 of 84) and 49 of 50 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: T-019, 2 points, which stays open by design (SPEC-034 D1).
- **Evidence:** 0 DRIFT, 0 READY. The refresh at 19:17 EST on 2026-12-17 matches the one from 2026-12-16.
- **Forecast:** the tool prints 2026-12-16. Baseline v1 has no finish date, so the forecast isn't meaningful.
- **This status describes:** `d01819f` (2026-12-17 19:16). At 19:17 EST, `git ls-remote` showed GitHub `main` at `d01819f`, so local and remote match. Max pushed `6456d2a` and `d01819f` together, and the first push landed.
- **CI and deploy:**
  - Runs for `f707320` to `ae405aa` all passed: 49813565175, 49814966135, 49815537073, 49816085803, 49816870306 and 49817953423. The last, on `ae405aa`, deployed at 14:22:46 UTC on 2026-12-16. These results were read from the GitHub Actions API on 2026-12-17.
  - Run 50190864308 on `d01819f` passed: python, web and deploy. The deploy finished at 00:20:52 UTC on 2026-12-18 (19:20 EST). The commit changes an eval labels file and records, not the site's code.
- **Live site:** checked at 19:24 EST, after the `d01819f` deploy:
  - Home and `/admin/` return 200 (last-modified 00:20:46 GMT on 2026-12-18), and `connect-src` in the CSP is unchanged.
  - The 12 JavaScript chunks (1.8 MB) contain none of `__papergraphMetricsEval`, `__loadSharedModel`, `createScriptedModel`, `pickMetrics` or `runAnswer`.
- **Checks run in this session** (19:18 to 19:22 EST, at `d01819f`):
  - vitest: 1,729 of 1,729 passed in 84 files;
  - pytest: 162 passed, 1 skipped, 1 deselected;
  - earlier, at 19:14 before the commit, `web/tests/evals/metrics-live-set.test.ts`, which reads the labels file, passed 6 of 6.
- **Working tree:** clean apart from today's tracker refresh and the files this sync writes.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
  - The metric labels hold PMIDs, metric values and counts only; no abstract text is saved.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/:
  - ranked article cards in pages of 10, with citation counts;
  - example questions, study-type labels and a comparison table;
  - local diagnostics, a privacy notice and the `/admin` page.

  `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`, and `METRIC_LABEL_TIMEOUT_S` is `null`.
- **How it gets built:**
  - Spec first, then failing tests, then code. Each task gets a fresh reviewer.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:**
  - clinical decisions, patient data, and MIMIC or other credentialed data;
  - storing or redistributing article text;
  - SNOMED-derived mappings without a licence;
  - answers without retrieved evidence;
  - key study numbers on the page in this release (SPEC-034 D1).

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last confirmed deploy: `d01819f` (CI run 50190864308, 00:20:52 UTC on 2026-12-18) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build` (`b43247c`). The bundle was still clean after the `d01819f` deploy (live check, 19:24 EST) |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand; `/admin` is built from committed results |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, deterministic trainer, `pickMetrics` and the training script, all with tests. Not wired into the app; the app keeps placeholder weights |
| Development labels | dev3 (`eval/metric_labels_test3.json`): 30 papers and 114 values after the fix (auc 34, hr 42, n 35, or 2, follow_up 1); sha256 `d0cbb9f5…` (`d01819f`) |
| Issue log | 32 entries: 16 resolved, 16 at `workaround`, 0 open. ISSUE-032's open question about the label typo is answered |

## How Far We've Come

- **Since the 09:21 status** (HEAD `ae405aa`):
  - `6456d2a` commits the 09:21 sync: status, images, README, documentation, build log, architecture spec, matrix, hub and dashboard.
  - `d01819f` fixes the labels under DECISION-DEV3-LABEL-FIX-20261216, which Max approved at 09:21 EST on 2026-12-16. Checked against the abstract, the follow-up is 112.9 months, not years. 263657 and 5813 are the two exposure groups that make up the 269 470 cohort, so the totals rule leaves them out.
    - The recorded SPEC-031 and SPEC-033 runs keep the old file's sha256, and `follow_up` fired in no rotation, so no result changes.
    - The decision reverses two rulings in FREEZE-METRIC-LABELS-TEST3-20261208.
  - CI for `f707320` to `ae405aa` is now recorded as passed (six runs), and run 50190864308 on `d01819f` passed and deployed.
- **Every push landed:** GitHub `main` is at `d01819f`.
- **Earlier, still current:**
  - SPEC-034 closed the metrics gate (`fa0cbe5`).
  - T-068 fixed the test-hook leak (`b43247c`).
  - The test4 PMID list stays frozen (`a6ae418`) and unseen.

## What Isn't Built Yet

- **Key study numbers on the page (R4):** not in this release (SPEC-034 D1). Reopening needs a new decision spec under D7, choosing the balanced folds (D5), more labels (D6) or both.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.
- **Nothing else is open in the tracker.**

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.
Fixed since the 09:21 status:
- CI for `f707320` to `ae405aa` is recorded, and CI on `d01819f` passed.
- The dev3 label typo is checked and corrected (`d01819f`).
- `6456d2a` is on GitHub.

## Known Limits

- **No key study numbers in this release.** On real labels, the scorer missed its bar: held-out recall was 0.345 to 0.500, against 0.75. The gate is closed.
- **Training data is small and unevenly spread:** 90 development abstracts in three sets of 30, with very few `or`, `rr` and `follow_up` labels in some sets. D5 and D6 address this. The recorded runs used the dev3 file from before the fix.
- **Pushes sometimes miss the first time** (ISSUE-029): check GitHub `main` after each push. This time the first push landed.
- **CI is slower than the owner's Mac** (ISSUE-031): time real-data tests before pushing them.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).
- **Architecture Figure 3 may need a re-draw:** its CI card doesn't show the post-build test-hook check.

## Next Steps

1. **Max:** commit this sync, push, and check GitHub `main`.
2. **Max, when ready:** decide whether to reopen metrics with a new spec (SPEC-034 D7), and whether to ship MedCPT or the public answer.
3. **Optional:** re-draw architecture Figure 3 with the post-build check.
