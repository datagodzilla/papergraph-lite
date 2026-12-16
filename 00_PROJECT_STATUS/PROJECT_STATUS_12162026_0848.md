# PaperGraph Lite: Project Status
*Created: 2026-12-16 08:48 EST*

**Bottom line:** **The build is complete for this release. M5's metrics gate is closed as not passed (SPEC-034, ACCEPT-SPEC-034-20261216), and every other task is done.** SPEC-033's learned scorer missed its development bar in every held-out rotation (recall 0.345, 0.500 and 0.483 against 0.75), so Max stopped it (DEV-STOP-SPEC-033-20261216) and then closed the gate. Key study numbers (R4) aren't delivered in this release, `SHOW_METRICS` stays `false`, the thresholds and the test4 freeze are unchanged, and two ways to reopen are parked (ISSUE-032). The real defect found along the way is fixed: the scripted test model and its hooks are now kept out of the public build, and a post-build check enforces it (T-068, `b43247c`). The tracker reads 97.6% (82 of 84 points), 49 of 50 tasks and 5 of 6 gates; the one open task is the closed gate T-019. HEAD is `f707320` (T-019's evidence now names ACCEPT-SPEC-034-20261216); GitHub `main` is at `880d7ee`, deployed by CI run 49811813832, and the live bundle no longer contains the test hooks.

![Vertical milestone line, 97.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%.](00_IMAGES/milestones_12162026_0848.png)

*Figure 1. The pointer is at M5, the only milestone not at 100%. M5 shows 78% (7 of 9 points): T-055, T-056, T-057, T-059, T-061, T-062 and T-068 are done. The 2 missing points are T-019, the metrics gate, closed as not passed under SPEC-034 D1; it stays `blocked` because the tracker counts a gate as passed only when it is `done`. T-063 to T-067 were removed (SPEC-034 D2). Points come from `00_PROJECT_TRACKER/tasks.yaml` at `f707320`, refreshed at 08:48 EST and again after `f707320` on 2026-12-16.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-16.

| Module | Goal | Exit gate | State (2026-12-16 08:48) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216). The gate never ran: SPEC-033's development runs missed their bar (DEV-STOP-SPEC-033-20261216). Test4 frozen (`a6ae418`) and unseen; R4 not delivered in this release; reopening needs a new spec (SPEC-034 D7) |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml` a gate task carries it: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, closed. SPEC-034 ends it with a recorded result rather than an open task list:

- **Why the gate can't be reached now** (ISSUE-032, `workaround`): the scorer was right whenever it kept a value in two of three rotations, but found less than half of the labelled values. Held out, precision was 1.000, 1.000 and 0.933, and recall 0.345, 0.500 and 0.483, against the bar of 0.97 and 0.75. The dev1 rotation can't pass under the D4 threshold rule: `or` and `rr` have too few training labels when dev1 is held out, which caps its recall at 0.741.
- **What SPEC-034 decided:**
  - D1: T-019 is closed as not passed; R4 isn't delivered in this release; `SHOW_METRICS` stays `false`; the thresholds and the test4 freeze stand.
  - D2: T-063 to T-067 are removed. The M5 plan stops after Task 5.
  - D3: the SPEC-033 code stays in the repository with its tests, unwired. The app keeps the placeholder weights; the trained weights are kept in `eval/results/` (`6eb9c8a`).
  - D4: the test-hook fix became T-068 and is done (`b43247c`).
- **Parked ways to reopen:** D5, balanced 5-fold by paper (every fold trains on at least 10 labels of each kind), and D6, more labelled development abstracts (at least 30 labels across 15 papers for `or`, `rr` and `follow_up`). Reopening needs a new decision spec that keeps the thresholds and the test4 freeze (D7).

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

**Five of six gates have passed, and the sixth, metrics, is closed as not passed by Max's decision. No build task is open.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 97.6% of points (82 of 84) and 49 of 50 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: T-019, 2 points, which stays open by design (SPEC-034 D1).
- **Evidence:** 0 DRIFT, 1 READY (T-019), 49 checks pass, 0 pending. The READY is a false signal; see Tracker Problems to Fix, item 1.
- **Forecast:** the tool prints 2026-12-16; baseline v1 has no finish date, so it isn't meaningful.
- **This status describes:** `f707320` (2026-12-16 08:52), which changes only T-019's evidence, on top of `880d7ee` (T-068 recorded done, 08:47). GitHub `main` is at `880d7ee`; `f707320` isn't pushed yet.
- **CI and deploy:**
  - Run 49802710071 on `565eeba` passed and deployed at 13:05:31 UTC.
  - Run 49804671967 on `6eb9c8a` passed and deployed at 13:14:56 UTC.
  - Run 49811466495 on `b43247c` passed and deployed at 13:50:18 UTC.
  - Run 49811813832 on `880d7ee` passed and deployed at 13:52:07 UTC.
- **Checks run at `b43247c`** (`check_committed.sh`, a clean copy; `880d7ee` and `f707320` change only `tasks.yaml`):
  - vitest: 1,729 of 1,729 passed in 84 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
  - Max's `npm run build:e2e` passed with the new `check-no-test-hooks` step (T-068 note).
- **Working tree:**
  - the files this sync writes, and the 08:19 sync's files, which this sync supersedes (see Tracker Problems to Fix);
  - the marketing session's `.gitignore` line (LinkedIn drafts kept out of the repository) and `marketing/blog/README.md`;
  - `eval/results/score-search-2026-12-13T23-03-38Z.json`, which is kept local on purpose (`79ccb77`).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
  - The SPEC-033 training run used the 90 development abstracts in Max's terminal. Its result files hold PMIDs, metric values and counts only; no abstract text is saved.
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
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence. Key study numbers on the page are out of this release (SPEC-034 D1).

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last deployed from `880d7ee` (CI run 49811813832, passed, 13:52:07 UTC). Home and `/admin/` return 200 and the CSP `connect-src` is unchanged |
| Public build without test hooks (T-068) | `shared-model.ts` loads the scripted test model only through a literal-guarded dynamic import, and `scripts/check-no-test-hooks.mjs out` runs after `build` and fails it while `__loadSharedModel` or `createScriptedModel` is in `out/` (`b43247c`). Max's `npm run build:e2e` passed with the check, and CI built and deployed it. The live bundle has no `__loadSharedModel`, `createScriptedModel`, `__papergraphMetricsEval` or `pickMetrics` |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or by hand. Run 49693783356 passed with the re-added Actions secret |
| `/admin` page (SPEC-029) | A static page built from committed results. It ignores the `train-metrics-heldout-*` files, and a test pins that |
| Pre-push check | `check_committed.sh` passes at `b43247c` |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, 44 features, deterministic trainer, `pickMetrics` with shared checks, and the training and held-out script, all with tests (`656ab8e` to `7f7f68d`). Unwired; the app keeps placeholder weights. A starting point for a reopening spec |
| Issue log | 32 entries: 16 resolved, 16 at `workaround`. ISSUE-032 (the metrics gate can't be reached with the current labels) was opened at 08:32 EST and parked by SPEC-034 |
| Lessons pages | Both pages have a "Parked for a Later Date" section for the metrics options (`fa0cbe5`), and the coach's project map has an ISSUE-032 row |
| Blog | Both PubIntelligence posts are live at www.clinicalaiinsider.com/blog/ (blog repo `1698ad5`) |

## How Far We've Come

- **Since the 04:33 status** (HEAD `16a23bd`):
  - `bd39b6d` and `565eeba`: T-061 and T-062 recorded done, with Max's approval.
  - `35bb064`: the 04:33 progress sync.
  - `fa3bae0`: DEV-STOP-SPEC-033-20261216 and the six held-out result files.
  - `6eb9c8a`: the trained weights kept as a record; the app keeps the placeholder.
  - `fa0cbe5`: SPEC-034 accepted; ISSUE-032 opened; T-063 to T-067 removed and T-068 added; lessons and the coach map updated.
  - `b43247c`: T-068, the test-hook fix, built test-first (vitest 1,729 of 1,729).
  - `880d7ee`: T-068 recorded done after Max's `build:e2e` passed (pushed and deployed).
  - `f707320`: T-019's evidence names ACCEPT-SPEC-034-20261216 instead of a pass row that never existed (local, not yet pushed).
- **New decisions:** DEV-STOP-SPEC-033-20261216 (08:05 EST) and ACCEPT-SPEC-034-20261216.
- **The 08:19 sync** at `6eb9c8a` was written but not committed; SPEC-034 landed 23 minutes later, so this status replaces it.
- **Pushes:** `565eeba` and `fa3bae0` each needed a second push (ISSUE-029).
- **Earlier, still current:** SPEC-031 stopped (DEV-STOP-SPEC-031-20261215); the test4 PMID list is frozen (`a6ae418`), and test4 stays unseen by any extractor.

## What Isn't Built Yet

- **Key study numbers on the page (R4):** not in this release (SPEC-034 D1). Reopening needs a new decision spec under D7, choosing the balanced folds (D5), more labels (D6) or both.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.
- **Nothing else is open in the tracker.**

## Tracker Problems to Fix

1. **READY, T-019 (don't record it):** since `f707320`, T-019's evidence points at ACCEPT-SPEC-034-20261216, which exists, so the tracker reports T-019 as READY. But SPEC-034 D1 keeps T-019 `blocked` on purpose: the tracker counts a gate task as passed only when it is `done`, and this gate did not pass. Recording it done would turn the metrics gate green and make the tracker 100%. The fix (an evidence kind or note the tracker doesn't treat as "holds", or a tracker rule for closed-not-passed gates) belongs to the M5 session.
2. **The 08:19 sync's files are superseded:** `PROJECT_STATUS_12162026_0819.md` and its `milestones_12162026_0819` images describe `6eb9c8a` and say M5 waits for a decision. Keep them as the dated record or delete them before committing; the README, documentation, build log, architecture spec, matrix and hub are re-synced in this run.
3. **Record wording, `decisions.md`:** DEV-STOP-SPEC-033-20261216 calls the `…12-58-21Z` files "a second run", but 12:58 UTC was the first run. The numbers are right; the fix goes through the M5 session.
4. **`f707320` isn't on GitHub yet.**
5. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

The 08:19 items on T-063 to T-067 and T-019's note are fixed by `fa0cbe5`: the tasks are removed, and T-019's note now says "None in this release. Parked (ISSUE-032)".

## Known Limits

- **No key study numbers in this release.** The scorer missed its bar on real labels (held-out recall 0.345 to 0.500 against 0.75), and the gate is closed.
- **Training data is small and unevenly spread:** 90 development abstracts in three sets of 30, with very few `or`, `rr` and `follow_up` labels in some sets. That's what caps dev1's recall, and what D5 and D6 address.
- **A possible label typo** is noted, not changed: dev3 PMID 40924423 has `follow_up` 112.9 years.
- **Pushes often miss the first time** (ISSUE-029): check GitHub `main` after each push.
- **CI is slower than the owner's Mac** (ISSUE-031): time real-data tests before pushing them.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).

## Next Steps

1. **Max:** push `f707320` and this sync's commit, then check GitHub `main`.
2. **M5 session, with Max's approval:** stop T-019 showing as READY without marking it done (Tracker Problems to Fix, item 1).
3. **M5 session:** correct the run-order wording in DEV-STOP-SPEC-033-20261216.
4. **Max, when ready:** decide whether to reopen metrics by a new spec (SPEC-034 D7), and whether to ship MedCPT or the public answer.
