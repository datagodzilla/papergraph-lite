# PaperGraph Lite: Project Status
*Created: 2026-12-17 20:32 EST*

**Bottom line:** **The cited answer is now live on the public site, opt-in, and every record agrees with `ce3505f`, which is on GitHub `main`.**
- **The answer:** Max accepted DECISION-SHOW-ANSWER-ON-20261217, and `608526a` set `SHOW_ANSWER` to `true`. The "Short answer" panel and its button now show after a search. The model downloads only after the visitor clicks.
- **CI:** the first run failed one out-of-date browser test, so that deploy was skipped. The fix (`b1e59b8`, ISSUE-033) passed CI and deployed at 20:27 EST.
- **M5:** Max also decided that M5 stays closed in this release (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`).
- **Tracker:** unchanged at 97.6% (82 of 84 points), 49 of 50 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT.

![Vertical milestone line, 97.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%.](00_IMAGES/milestones_12172026_2032.png)

*Figure 1. The pointer is at M5, the only milestone not at 100%. M5 shows 78% (7 of 9 points). The 2 missing points belong to T-019, the metrics gate, which SPEC-034 D1 closed as not passed and DECISION-M5-STAYS-CLOSED-20261217 keeps closed. Turning the answer on finishes M2's outcome but isn't a tracker task, so the figure doesn't change. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `ce3505f`, refreshed at 20:32 EST on 2026-12-17.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-17.

| Module | Goal | Exit gate | State (2026-12-17 20:32) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). **On the public site since 2026-12-17** (DECISION-SHOW-ANSWER-ON-20261217, `608526a`; first deploy `b1e59b8`) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216) and **kept closed** (DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`). Test4 frozen (`a6ae418`) and unseen; R4 not delivered in this release |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml`, a gate task carries each gate: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, closed. On 2026-12-17 Max answered both questions it had left open:
- **Metrics:** not reopened. No spec under SPEC-034 D7 is written. D5 (balanced folds) and D6 (more labels) stay parked in ISSUE-032.
- **The public answer:** on. DECISION-SHOW-ANSWER-ON-20261217 names what SPEC-019 D1 requires:
  - both M2 gate runs, 10 of 10 and 9 of 10;
  - Max's review, with 0 of 35 quotes unsupported.

  The rollback is setting `SHOW_ANSWER` back to `false`, with its own decision row.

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

**Five of six gates have passed. The sixth, metrics, stays closed by Max's decision. The public site now offers the cited answer, and no build task is open.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 97.6% of points (82 of 84) and 49 of 50 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
- **Evidence:** 0 DRIFT, 0 READY.
- **Forecast:** the tool prints 2026-12-16. Baseline v1 has no finish date, so the forecast isn't meaningful.
- **This status describes:** `ce3505f` (2026-12-17 20:29). At 20:31 EST, `git ls-remote` showed GitHub `main` at `ce3505f`, so local and remote match.
- **CI and deploy:**
  - Run 50199496781 on `608526a` failed at "Browser tests". `e2e/admin.spec.ts:50` still expected the answer's "Off on the site" tag on `/admin`. It failed in both browser projects (2 failed, 85 passed), and the deploy was skipped.
  - Run 50200844917 on `b1e59b8` passed and deployed at 01:27:15 UTC (20:27 EST). This was the first deploy with the answer on.
  - Run 50201745657 on `ce3505f` passed and deployed at 01:34:52 UTC (20:34 EST).
- **Live site:** checked at 20:35 EST with `curl`, not a browser:
  - Home and `/admin/` return 200, and `connect-src` in the CSP is unchanged.
  - The 12 JavaScript chunks (1,834,849 bytes, up from 1,814,098) carry the "Write a short answer" button, the "Short answer" panel, "Built with Llama" and the model ID.
  - The home page's privacy notice names Hugging Face.
  - `/admin` shows "Off on the site" tags only on MedCPT ranking and metrics.
  - No test hooks, metrics-eval hook or `pickMetrics` appear.
- **Checks run in this session** (20:32 to 20:38 EST, at `ce3505f`):
  - vitest: 1,733 of 1,733 passed in 84 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 162 passed, 1 skipped, 1 deselected.
- **Working tree:** clean apart from today's tracker refresh and the files this sync writes.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and on request it adds a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every quoted sentence to an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Model weights from Hugging Face. They load only after the visitor clicks for an answer.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/:
  - ranked article cards in pages of 10, with citation counts;
  - example questions, study-type labels and a comparison table;
  - the opt-in cited answer, with its summary and score chips;
  - local diagnostics, a privacy notice and the `/admin` page.

  `SHOW_ANSWER` is `true`, while `SHOW_METRICS` and `SHOW_MEDCPT` are `false`. So card metrics and MedCPT ranking don't appear.
- **How it gets built:**
  - Spec first, then failing tests, then code. Each task gets a fresh reviewer.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote, and the page shows them word for word.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:**
  - clinical decisions, patient data, and MIMIC or other credentialed data;
  - storing or redistributing article text;
  - SNOMED-derived mappings without a licence;
  - answers without retrieved evidence;
  - key study numbers on cards in this release (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217).

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, plus iCite citation counts and the opt-in cited answer. Card metrics and MedCPT are hidden. Last deploy: `ce3505f` (CI run 50201745657, 01:34:52 UTC) |
| Cited answer on the public site | **On since `608526a`, first deployed with `b1e59b8`.** Up to 4 quoted sentences, each checked and cited. The model (about 1.8 GB) downloads only after a click. CI's `privacy-requests.spec.ts` confirms no model host is contacted before the click |
| Cited answer quality (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build`. The bundle was still clean after the `ce3505f` deploy |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand. `/admin` tags only MedCPT and metrics as off |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, trainer, `pickMetrics` and the training script, all with tests. Not wired into the app; M5 stays closed |
| Issue log | 33 entries: 17 resolved, 16 at `workaround`, 0 open. ISSUE-033 (the stale admin browser test) was resolved in `b1e59b8` |

## How Far We've Come

- **Since the 19:42 status** (HEAD `86f2024`):
  - `4456cbc` commits the 19:42 sync. Its first pushes ran in another folder (ISSUE-029).
  - `31f7eae` records DECISION-M5-STAYS-CLOSED-20261217.
  - `608526a` turns the answer on under DECISION-SHOW-ANSWER-ON-20261217. Six test files were changed test-first, none skipped, and seven README lines were updated.
  - `b1e59b8` fixes `e2e/admin.spec.ts`, which still expected the answer to be off (ISSUE-033).
  - `366e520` and `ce3505f` close ISSUE-033 with its CI evidence.
- **Every push landed:** GitHub `main` is at `ce3505f`.
- **Earlier, still current:**
  - SPEC-034 closed the metrics gate (`fa0cbe5`).
  - T-068 keeps test hooks out of the build (`b43247c`).
  - The dev3 labels are corrected (`d01819f`).

## What Isn't Built Yet

- **Key study numbers on cards (R4):** not in this release (SPEC-034 D1), and Max decided not to reopen them (DECISION-M5-STAYS-CLOSED-20261217). A later release can reopen them by a new spec under SPEC-034 D7.
- **Shipping MedCPT:** its own decision, at Max's choice.
- **Nothing else is open in the tracker.**

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

No other problem found on 2026-12-17.

## Known Limits

- **The live answer hasn't been run on the live site by a person.** CI's browser tests use a scripted model, and this session's check reads only HTML and JavaScript. A real answer needs WebGPU and a download of about 1.8 GB.
- **The answer's quality evidence is from M2:** two runs of 10 questions, and one review of 35 quotes. Live questions outside that set aren't measured, apart from the weekly search eval, which doesn't score answers.
- **No key study numbers on cards in this release.** The scorer missed its bar on real labels, and Max kept the gate closed.
- **Pushes sometimes miss** (ISSUE-029): this session saw a push run in the wrong folder and a push run before its commit. Check GitHub `main` after each push.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).
- **Architecture Figures 2 and 3 may need a re-draw:** they show the answer off, and Figure 3's CI card doesn't show the post-build test-hook check.

## Next Steps

1. **Max:** commit this sync, push, and check GitHub `main`.
2. **Max, optional:** try a live answer in a WebGPU browser: search, click "Write a short answer", and check the quotes and their citations.
3. **Max, when ready:** decide whether to ship MedCPT.
4. **Optional:** re-draw architecture Figures 2 and 3 with the answer on and the post-build check.
