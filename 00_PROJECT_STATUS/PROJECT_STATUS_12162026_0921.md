# PaperGraph Lite: Project Status
*Created: 2026-12-16 09:21 EST*

**Bottom line:** **The build is complete for this release, and every record now agrees with the code at `ae405aa`, which is on GitHub `main`.** M5's metrics gate is closed as not passed (SPEC-034, ACCEPT-SPEC-034-20261216); every other task is done. The tracker reads 97.6% (82 of 84 points), 49 of 50 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT: the closed gate T-019 no longer shows as READY (`ae405aa`). The test-hook fix (T-068, `b43247c`) is deployed, and a check of the live site at 09:07 EST found no test hooks in any of its 13 JavaScript chunks (`c891c87`). The traceability matrix now shows the closed gate in red instead of "In progress" (`8f6a959`). Key study numbers (R4) stay off in this release, and two ways to reopen are parked (ISSUE-032).

![Vertical milestone line, 97.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%.](00_IMAGES/milestones_12162026_0921.png)

*Figure 1. The pointer is at M5, the only milestone not at 100%. M5 shows 78% (7 of 9 points): T-055, T-056, T-057, T-059, T-061, T-062 and T-068 are done. The 2 missing points are T-019, the metrics gate, closed as not passed under SPEC-034 D1; it stays `blocked` because the tracker counts a gate as passed only when it is `done`. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `ae405aa`, refreshed at 09:19 EST on 2026-12-16.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-16.

| Module | Goal | Exit gate | State (2026-12-16 09:21) |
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

**Five of six gates have passed, and the sixth, metrics, is closed as not passed by Max's decision. No build task is open, and the records match the code.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 97.6% of points (82 of 84) and 49 of 50 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: T-019, 2 points, which stays open by design (SPEC-034 D1).
- **Evidence:** 0 DRIFT, 0 READY. T-019's evidence was removed in `ae405aa` (evidence proves a task done, and this gate did not pass); its closure stays in its blocker text, SPEC-034 D1 and `decisions.md`.
- **Forecast:** the tool prints 2026-12-16; baseline v1 has no finish date, so it isn't meaningful.
- **This status describes:** `ae405aa` (2026-12-16 09:18). GitHub `main` is at `ae405aa`, checked through the GitHub connector; local and remote match.
- **CI and deploy:**
  - Run 49811466495 on `b43247c` passed and deployed at 13:50:18 UTC.
  - Run 49811813832 on `880d7ee` passed and deployed at 13:52:07 UTC.
  - CI for `f707320` to `ae405aa` isn't recorded: the sandbox can't reach GitHub Actions. These commits change records, the matrix generator and `.gitignore`, not the site's code.
- **Live site:** checked at 09:07 EST (`c891c87`). Home and `/admin/` return 200; none of their 13 JavaScript chunks contains `__loadSharedModel`, `createScriptedModel`, the scripted labels or a test flag name, and two control strings were found.
- **Checks run in this session** (09:12 to 09:18 EST):
  - vitest: 1,729 of 1,729 passed in 84 files; `tsc --noEmit` and eslint: clean (at `695c82b`; the site's code hasn't changed since `b43247c`);
  - pytest: 162 passed, 1 skipped, 1 deselected (at `ae405aa`).
- **Working tree:** clean apart from the files this sync writes.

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
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts. Abstract metrics, the answer and MedCPT are hidden. Last confirmed deploy: `880d7ee` (CI run 49811813832, 13:52:07 UTC) |
| Public build without test hooks (T-068) | The scripted test model loads only through a literal-guarded dynamic import, and `scripts/check-no-test-hooks.mjs out` runs after `build` (`b43247c`). Max's `build:e2e` passed with it, CI deployed it, and the live check at 09:07 EST found no hooks (`c891c87`) |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or by hand |
| `/admin` page (SPEC-029) | A static page built from committed results |
| Progress records | Status, documentation, README, build log, architecture spec, matrix and hub are synced in this run. The matrix shows M0 to M4 green and M5 red ("Closed as not passed" maps to red since `8f6a959`) |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, deterministic trainer, `pickMetrics` and the training script, all with tests (`656ab8e` to `7f7f68d`). Unwired; the app keeps placeholder weights |
| Issue log | 32 entries: 16 resolved, 16 at `workaround`, 0 open. ISSUE-032 parks the metrics options |

## How Far We've Come

- **Since the 08:48 status** (HEAD `f707320`):
  - `63b6659`: the 08:19 and 08:48 progress syncs committed; the 08:19 files kept as the dated record.
  - `0e9076d`: build log notes that `f707320` is on `main`; hub regenerated.
  - `8f6a959`: the traceability matrix colours a gate closed as not passed (or failed) red, not "In progress"; 6 new tests.
  - `d8cac88` (marketing session): LinkedIn post drafts kept out of the repository.
  - `c891c87`: live bundle check passed; build log updated.
  - `695c82b` (another session): the 2026-12-13 weekly search result kept local on purpose.
  - `ae405aa`: T-019 no longer shows as READY; a dated correction under DEV-STOP-SPEC-033-20261216 fixes the run order (`12-58-21Z` is the first run, `13-02-12Z` the second).
- **Every push landed:** GitHub `main` was checked after each one, ending at `ae405aa`.
- **Earlier, still current:** SPEC-034 closed the metrics gate (`fa0cbe5`); T-068 fixed the test-hook leak (`b43247c`); the test4 PMID list stays frozen (`a6ae418`) and unseen.

## What Isn't Built Yet

- **Key study numbers on the page (R4):** not in this release (SPEC-034 D1). Reopening needs a new decision spec under D7, choosing the balanced folds (D5), more labels (D6) or both.
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.
- **Nothing else is open in the tracker.**

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.
2. **CI for `f707320` to `ae405aa` isn't recorded.** Max can paste `gh run list --limit 8` to close it.

Fixed since the 08:48 status: T-019's false READY and the DEV-STOP run-order wording (`ae405aa`), and `f707320` is on GitHub. The 08:19 files are kept as the dated record (`63b6659`).

## Known Limits

- **No key study numbers in this release.** The scorer missed its bar on real labels (held-out recall 0.345 to 0.500 against 0.75), and the gate is closed.
- **Training data is small and unevenly spread:** 90 development abstracts in three sets of 30, with very few `or`, `rr` and `follow_up` labels in some sets. That's what D5 and D6 address.
- **A possible label typo** is noted, not changed: dev3 PMID 40924423 has `follow_up` 112.9 years (ISSUE-032).
- **Pushes often miss the first time** (ISSUE-029): check GitHub `main` after each push.
- **CI is slower than the owner's Mac** (ISSUE-031): time real-data tests before pushing them.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).
- **Architecture Figure 3** may need a re-draw: its CI card doesn't show the post-build test-hook check.

## Next Steps

1. **Max:** commit this sync, push, and check GitHub `main`.
2. **Max, optional:** paste `gh run list --limit 8` to record CI for `f707320` to `ae405aa`.
3. **Max, when ready:** decide whether to reopen metrics by a new spec (SPEC-034 D7), and whether to ship MedCPT or the public answer.
4. **Optional:** re-draw architecture Figure 3 with the post-build check.
