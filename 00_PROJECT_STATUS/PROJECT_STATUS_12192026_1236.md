# PaperGraph Lite: Project Status
*Created: 2026-12-19 12:36 EST*

**Bottom line:** **Nothing on the site or in the tracker has changed since the 11:18 status. Two commits followed: the 11:18 sync itself, and a fix so the traceability matrix shows the finished Site design phase green. Every record now agrees with `87c2ac0`, which is on GitHub `main`.**
- **Tracker:** unchanged at 92.6% (88 of 95 points), 51 of 53 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT.
- **M5:** stays closed. Max reaffirmed it today; DECISION-M5-STAYS-CLOSED-20261217 stands, and no record changes.
- **CI:** every push since 11:18 passed and deployed, and the run for `3e26b16`, which the 11:18 status couldn't read, is now recorded. A live check at 12:36 EST found the bundle clean.

![Vertical milestone line, 92.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Site design 100%; Later Parked for a later date 0%.](00_IMAGES/milestones_12192026_1236.png)

*Figure 1. The pointer is at M5, the last milestone with a gate. M5 shows 78% (7 of 9 points), because T-019, the metrics gate, stays closed as not passed (SPEC-034 D1; kept by Max on 2026-12-17 and again on 2026-12-19). "Site design" holds T-070 (SPEC-036) and T-071 (SPEC-037), 6 of 6 points. "Later" holds parked T-069 at 0 of 5 points. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `87c2ac0`, refreshed at 12:29 EST on 2026-12-19.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-19.

| Module | Goal | Exit gate | State (2026-12-19 12:36) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). On the public site since 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off. Shipping it is parked as T-069 (SPEC-035) |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216) and **kept closed** (DECISION-M5-STAYS-CLOSED-20261217; reaffirmed 2026-12-19). Test4 frozen (`a6ae418`) and unseen |
| Site design (after the gates) | Site work shipped after M0 to M4 were signed off: T-070 (SPEC-036), T-071 (SPEC-037) | None; each task's evidence is its spec, Max's accept decision, its tests and CI | T-070 and T-071 done 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219) |
| Later (backlog) | Work parked for a later date (T-069) | None; each task gets its gate when it's picked up | T-069 todo, owner Max. Not started |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml`, a gate task carries each gate: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, closed, with no build task open; Max reaffirmed keeping it closed again on 2026-12-19, before this sync. The two phases without gates hold finished site work (Site design) and parked work (Later). The only open tracker item is T-069, which waits for Max.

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

**Five of six gates have passed. The sixth, metrics, stays closed by Max's decision. No build task is open, and the records match the code.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 92.6% of points (88 of 95) and 51 of 53 tasks done (96.2%); 0 in progress, 1 blocked (T-019), 1 to do (T-069, parked).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
- **Evidence:** 0 DRIFT, 0 READY. The refresh at 12:29 EST on 2026-12-19 matches the one at 11:18.
- **Forecast:** the tool prints 2026-12-19. Baseline v1 has no finish date, so the forecast isn't meaningful.
- **This status describes:** `87c2ac0` (2026-12-19 12:21). The GitHub connector showed `main` at `87c2ac0` at 12:27 EST, so local and remote match. The tree was clean.
- **CI and deploy** (read from the GitHub Actions API):
  - Run 50509366893 on `3e26b16`: python, web and deploy passed; the deploy finished at 16:15:07 UTC (11:15 EST). It built and deployed `d9656c2` (SPEC-037) too: the two were pushed together, so `d9656c2` has no run of its own.
  - Run 50516033575 on `aaa13e8`: passed and deployed at 17:19:05 UTC (12:19 EST).
  - Run 50516715532 on `87c2ac0`: passed and deployed at 17:25:04 UTC (12:25 EST).
- **Live site:** checked at 12:36 EST, after the `87c2ac0` deploy (page last-modified 17:25:01 GMT):
  - The home, `/admin/` and 404 pages and every chunk they load, 13 in all, were downloaded.
  - `web/scripts/check-no-test-hooks.mjs` found them clean: no `__loadSharedModel`, `createScriptedModel`, `0.71 (95% CI` or `NEXT_PUBLIC_TEST*`.
  - The controls `eutils.ncbi.nlm.nih.gov`, "Copy PMID" and "MeSH" are each present in 1 chunk, so the download held the real app code and SPEC-037 is served.
- **Checks run in this session** (12:29 to 12:33 EST, at `87c2ac0`):
  - vitest: 1,890 of 1,890 passed in 89 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 168 passed, 1 skipped, 1 deselected (6 more than at 11:18: the new matrix tests).

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and on request it adds a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question. They can trace every quoted sentence to an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - Model weights from Hugging Face. They load only after the visitor clicks for an answer.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/:
  - ranked article cards in pages of 10, with authors, `year;volume(issue):pages`, PMID, DOI link, citation counts and bar, sentence ID chips, MeSH terms with major topics, Cite (AMA, APA, NLM) and Copy PMID;
  - a sidebar with a "Results by year" chart, study-type checkboxes with counts, "Hide retracted papers" and Clear filters;
  - example questions, study-type labels and a comparison table;
  - the opt-in cited answer, with its summary, score chips and a "Why trust it" card;
  - a Light/Dark switch, the "How it works" strip, local diagnostics, a privacy notice and the `/admin` page.

  `SHOW_ANSWER` is `true`, while `SHOW_METRICS` and `SHOW_MEDCPT` are `false`. So card metrics and MedCPT ranking don't appear.
- **How it gets built:**
  - Spec first, then failing tests, then code. Each task gets a fresh reviewer.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote, and the page shows them word for word.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, decides releases, runs or approves every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:**
  - clinical decisions, patient data, and MIMIC or other credentialed data;
  - storing or redistributing article text;
  - SNOMED-derived mappings without a licence;
  - answers without retrieved evidence;
  - key study numbers on cards in this release, including sample size (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217);
  - the remaining board extras: a free full text badge and filter, more sort orders, a Cards/Table toggle, a show/hide toggle, clicking a year bar to filter and hover-linking quote chips to cards (SPEC-037, Out of scope).

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with pages of 10, example questions, iCite citation counts and the opt-in cited answer, in the SPEC-036 design with the SPEC-037 details and filters. Card metrics and MedCPT are hidden. Last deploy: `87c2ac0` (CI run 50516715532, 12:25 EST) |
| Paper details (SPEC-037, T-071) | Live since the 11:15 EST deploy (CI run 50509366893). Author line, `year;volume(issue):pages`, DOI link, MeSH terms with major topics starred, Cite in AMA, APA and NLM built by code in `web/lib/cite.ts`, and Copy PMID. Missing fields are left out, never guessed. A test pins that the new fields never reach the model (D2) |
| Narrow-down filters (SPEC-037) | "Results by year" chart of the loaded papers (up to 100, labelled as such), study-type checkboxes with counts, "Hide retracted papers" off by default, and Clear filters |
| Design and themes (SPEC-036, T-070) | Light and dark palettes with WCAG contrast of at least 4.5:1 tested for the listed text pairs, bundled Geist fonts, a labelled Light/Dark switch and three columns from `xl` |
| Cited answer on the public site | On since `608526a`. Up to 4 quoted sentences, each checked and cited. The model (about 1.8 GB) downloads only after a click |
| Cited answer quality (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build`. The live bundle at 12:36 EST is clean: 13 chunks, 0 markers |
| Traceability matrix | Since `87c2ac0`, a phase with no gate takes its colour from its tasks, so Site design shows green; gated milestones still follow the status file, so M5 stays red. 74 matrix tests pass |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site; shipping it is parked as T-069 |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, trainer, `pickMetrics` and the training script, all with tests. Not wired into the app; M5 stays closed |
| Issue log | 33 entries: 17 resolved, 16 at `workaround`, 0 open. Unchanged since the last status |

## How Far We've Come

- **Since the 11:18 status** (HEAD `3e26b16`, plus uncommitted tracker changes):
  - `aaa13e8` commits the 11:18 sync together with the tracker changes it described: the Site design phase, T-070 moved there, T-071 added, DECISION-POST-GATE-SITE-PHASE-20261219 and the `.gitignore` line.
  - `87c2ac0` fixes the matrix test-first: a phase with no gate now takes its colour from its own tasks, so the finished Site design phase turns green. It adds 6 test cases; the finished case failed first and passes now.
  - CI run IDs are recorded for `3e26b16`, `aaa13e8` and `87c2ac0`, all passed and deployed.
- **Max reaffirmed today that M5 stays closed.** It's the same decision as on 2026-12-17, so no new record was written.
- **Push state:** `aaa13e8` and `87c2ac0` are on GitHub `main`.
- **Earlier, still current:** SPEC-037 (`d9656c2`) and SPEC-036 (`f8d88c3`) are live, SPEC-035 is parked as T-069 (`a5f857c`), the answer is on (`608526a`), SPEC-034 closed the metrics gate (`fa0cbe5`), and T-068 keeps test hooks out of the build (`b43247c`).

## What Isn't Built Yet

- **Shipping MedCPT (T-069, SPEC-035):** parked. It waits for Max to work through SPEC-035's open questions and accept or amend it.
- **Key study numbers on cards (R4), including sample size:** not in this release (SPEC-034 D1). Max decided not to reopen them on 2026-12-17 and again today. A later release can reopen them by a new spec under SPEC-034 D7.
- **The remaining board extras:** free full text badge and filter, more sort orders, a Cards/Table toggle, a show/hide toggle, clicking a year bar to filter and hover-linking quote chips to cards. Each needs its own decision (SPEC-037, Out of scope).

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

No other problem found on 2026-12-19. Since the 11:18 status, the tracker changes are committed (`aaa13e8`) and the missing CI run IDs are recorded.

## Known Limits

- **The live site was checked with curl,** not a browser: the strings are in the served JavaScript, but no person has clicked Cite or the filters, or run a live answer, on the live site in this session.
- **SPEC-037's browser tests ran only in CI:** the sandbox can't bind a port (ISSUE-001).
- **The answer's quality evidence is from M2:** two runs of 10 questions, and one review of 35 quotes.
- **Architecture figures may need a re-draw:** they show the answer off and the page before SPEC-036 and SPEC-037.

## Next Steps

1. **Max:** commit and push this sync's records, and check GitHub `main`.
2. **Max, optional:** try the live site in a browser: Cite, Copy PMID, the year chart and the filters, and a live answer in a WebGPU browser.
3. **Max, when ready:** pick up T-069 and work through SPEC-035.
4. **Optional:** re-draw the architecture figures for the answer on and the SPEC-036 and SPEC-037 page.
