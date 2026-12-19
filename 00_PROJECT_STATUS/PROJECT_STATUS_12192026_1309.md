# PaperGraph Lite: Project Status
*Created: 2026-12-19 13:09 EST*

**Bottom line:** **PaperGraph Lite is concluded. Max closed release 1 as final (DECISION-CLOSE-RELEASE-1-20261219), so the live site as deployed from `87c2ac0` is the finished product, and no build work is planned.**
- **Final record:** 92.6% (88 of 95 points), 51 of 53 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT.
- **Accepted residuals:** two tasks stay open by decision. T-019, the metrics gate, stays closed as not passed. T-069, MedCPT on the public site, stays parked.
- **After closure:** any later change, including a dependency or security update, needs a new decision row first.

![Vertical milestone line, 92.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Site design 100%; Later Parked for a later date 0%.](00_IMAGES/milestones_12192026_1309.png)

*Figure 1. The final milestone line. The pointer is at M5, the last milestone with a gate. M5 shows 78% (7 of 9 points), because T-019, the metrics gate, was closed as not passed (SPEC-034 D1) and kept closed at closure. "Site design" holds T-070 (SPEC-036) and T-071 (SPEC-037), 6 of 6 points. "Later" holds parked T-069 at 0 of 5 points. Both residuals stay in the denominator by Max's choice. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `3446abe`, refreshed at 13:09 EST on 2026-12-19; they're unchanged since 11:18.*

**Modules and exit gates:** each module's goal, exit gate and final state at closure on 2026-12-19.

| Module | Goal | Exit gate | State at closure (2026-12-19 13:09) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). On the public site since 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off. Shipping it stays parked as T-069 (SPEC-035) |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216), **kept closed** (DECISION-M5-STAYS-CLOSED-20261217) and **accepted as a residual at closure** (DECISION-CLOSE-RELEASE-1-20261219). Test4 frozen (`a6ae418`) and unseen |
| Site design (after the gates) | Site work shipped after M0 to M4 were signed off: T-070 (SPEC-036), T-071 (SPEC-037) | None; each task's evidence is its spec, Max's accept decision, its tests and CI | T-070 and T-071 done 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219) |
| Later (backlog) | Work parked for a later date (T-069) | None; each task gets its gate when it's picked up | T-069 todo, not started. Accepted as a residual at closure |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml`, a gate task carries each gate: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is the final snapshot; `decisions.md` is the source of truth.

**Current module:** none. The project is closed. M5 is the last gated milestone, and it was closed as not passed. No build task is open, and the two open tracker items are residuals the closure decision accepts.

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

**The project is concluded: five of six gates passed, the sixth (metrics) was closed as not passed, and Max closed release 1 as final. The records match the code.**

- **Closure decision:** DECISION-CLOSE-RELEASE-1-20261219. Max approved it as written at about 13:08 EST on 2026-12-19. It is in `00_PROJECT_TRACKER/decisions.md`, to be committed with this sync.
- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 stays `proposed`. The closure decision says this status reflects the open baseline and the closed gate, not unfinished work.
  - 92.6% of points (88 of 95) and 51 of 53 tasks done (96.2%); 0 in progress, 1 blocked (T-019), 1 to do (T-069, parked).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
- **Evidence:** 0 DRIFT, 0 READY at the refresh at 13:09 EST on 2026-12-19.
- **Forecast:** the tool prints 2026-12-19. It isn't meaningful, because baseline v1 has no finish date.
- **This status describes:** `3446abe` (2026-12-19 13:02, the 12:36 sync's records) plus the closure decision. The GitHub connector showed `main` at `87c2ac0` at about 13:09 EST, so `3446abe` isn't pushed yet. Since `87c2ac0`, only record files have changed.
- **Last deploy:** CI run 50516715532 on `87c2ac0` passed and deployed at 17:25:04 UTC (12:25 EST). The live check at 12:36 EST found 13 JavaScript chunks with no test hooks, and SPEC-037 served. Record-only pushes after this redeploy the same site.
- **Checks** (12:29 to 12:33 EST, at `87c2ac0`; the code is unchanged since):
  - vitest: 1,890 of 1,890 passed in 89 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 168 passed, 1 skipped, 1 deselected.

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

  `SHOW_ANSWER` is `true`, while `SHOW_METRICS` and `SHOW_MEDCPT` are `false`. So card metrics and MedCPT ranking don't appear, and they stay off at closure.
- **How it was built:**
  - Spec first, then failing tests, then code. Each task got a fresh reviewer.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote, and the page shows them word for word.
- **Who decides:**
  - Max accepted the specs, signed off every gate, labelled gold data, decided the releases and the closure, and ran or approved every git command and deploy.
  - Agents never push, deploy, lower a threshold or weaken a test. After closure, any change needs a new decision row from Max first.
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:**
  - clinical decisions, patient data, and MIMIC or other credentialed data;
  - storing or redistributing article text;
  - SNOMED-derived mappings without a licence;
  - answers without retrieved evidence;
  - key study numbers on cards, including sample size (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217);
  - the remaining board extras: a free full text badge and filter, more sort orders, a Cards/Table toggle, a show/hide toggle, clicking a year bar to filter and hover-linking quote chips to cards (SPEC-037, Out of scope).

## What Works Today

| Capability | State at closure |
|---|---|
| Public site | The SPEC-024 search with pages of 10, example questions, iCite citation counts and the opt-in cited answer, in the SPEC-036 design with the SPEC-037 details and filters. Card metrics and MedCPT are hidden. Last deploy: `87c2ac0` (CI run 50516715532, 12:25 EST) |
| Paper details (SPEC-037, T-071) | Author line, `year;volume(issue):pages`, DOI link, MeSH terms with major topics starred, Cite in AMA, APA and NLM built by code in `web/lib/cite.ts`, and Copy PMID. Missing fields are left out, never guessed. A test pins that the new fields never reach the model (D2) |
| Narrow-down filters (SPEC-037) | "Results by year" chart of the loaded papers (up to 100, labelled as such), study-type checkboxes with counts, "Hide retracted papers" off by default, and Clear filters |
| Design and themes (SPEC-036, T-070) | Light and dark palettes with WCAG contrast of at least 4.5:1 tested for the listed text pairs, bundled Geist fonts, a labelled Light/Dark switch and three columns from `xl` |
| Cited answer on the public site | On since `608526a`. Up to 4 quoted sentences, each checked and cited. The model (about 1.8 GB) downloads only after a click |
| Cited answer quality (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build`. The live bundle at 12:36 EST is clean: 13 chunks, 0 markers |
| Traceability matrix | A phase with no gate takes its colour from its tasks (`87c2ac0`), so Site design shows green; gated milestones follow the status file, so M5 stays red. 74 matrix tests pass |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site; T-069 stays parked |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand. It keeps running after closure, because it is part of the deployed site's workflows |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, trainer, `pickMetrics` and the training script, all with tests. Not wired into the app |
| Issue log | 33 entries: 17 resolved, 16 at `workaround`, 0 open. The closure decision leaves the 16 as they are; each says what remains |

## How Far We've Come

- **The closure:** Max chose to close release 1 as final and keep both open tasks as accepted residuals (13:05 EST), then approved DECISION-CLOSE-RELEASE-1-20261219 as written (about 13:08 EST).
- **Since the 12:36 status:** `3446abe` commits that sync's records. Nothing else changed in git.
- **The whole project, 2026-12-01 to 2026-12-19:**
  - Gates M0 to M4 were signed off by Max between 2026-12-01 and 2026-12-13.
  - The site went public on 2026-12-06 with search only (DECISION-RELEASE-1-20261206). The cited answer was added on 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217), and the new design and paper details on 2026-12-19 (SPEC-036, SPEC-037).
  - Metrics took two approaches (SPEC-031, SPEC-033). Both missed the development bar, so SPEC-034 closed the gate as not passed with its thresholds and the test4 freeze intact.
  - 37 specs were written, 33 issues were logged with their dead ends, and lessons were captured in `00_LOGS/LESSONS/`.

## What Isn't Built Yet

The project is closed, so these aren't planned. Each would need a new decision first:

- **Shipping MedCPT (T-069, SPEC-035):** parked, with SPEC-035's open questions unanswered.
- **Key study numbers on cards (R4), including sample size:** not delivered (SPEC-034 D1). A new release could reopen them by a new spec under SPEC-034 D7, using the dev3 labels as corrected in DECISION-DEV3-LABEL-FIX-20261216. D5 and D6 stay parked in ISSUE-032.
- **The remaining board extras:** free full text badge and filter, more sort orders, a Cards/Table toggle, a show/hide toggle, clicking a year bar to filter and hover-linking quote chips to cards (SPEC-037, Out of scope).

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date. The closure decision keeps it `proposed`, so the tracker stays AMBER.

No other problem found on 2026-12-19.

## Known Limits

- **The live site was checked with curl,** not a browser: the strings are in the served JavaScript, but no person has clicked Cite or the filters, or run a live answer, on the live site in this session.
- **SPEC-037's browser tests ran only in CI:** the sandbox can't bind a port (ISSUE-001).
- **The answer's quality evidence is from M2:** two runs of 10 questions, and one review of 35 quotes.
- **The site depends on outside services:** PubMed, iCite and the model hosts. With no planned maintenance, a change on their side could break a feature, and fixing it needs a new decision.
- **Architecture figures may be out of date:** they show the answer off and the page before SPEC-036 and SPEC-037.

## Next Steps

1. **Max:** commit and push the closure records (`3446abe` is also waiting to be pushed), then check GitHub `main` and the CI run.
2. **Max, optional:** try the live site in a browser: Cite, Copy PMID, the year chart, the filters, and a live answer in a WebGPU browser.
3. **Max, optional:** tag the closed release, for example `v1.0`, from your terminal.
4. **Later, only by a new decision:** reopen metrics (SPEC-034 D7), ship MedCPT (SPEC-035), or apply a dependency or security update.
