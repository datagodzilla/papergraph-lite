# PaperGraph Lite: Project Status
*Created: 2026-12-19 11:18 EST*

**Bottom line:** **SPEC-037 is live: paper cards now show authors, DOI, MeSH terms, Cite and Copy PMID, and the sidebar has a year chart and narrow-down filters. The tracker counts it, with SPEC-036, in a new "Site design" phase, and reads 92.6%.**
- **SPEC-037:** Max approved it at about 10:56 EST (ACCEPT-SPEC-037-20261219), `d9656c2` built it, and the live site served it from 11:15 EST. It reads more fields from the PubMed record the site already fetches; nothing new leaves the browser, and the model never sees the new fields.
- **Tracker:** a new phase, "Site design (after the gates)", holds T-070 (SPEC-036) and T-071 (SPEC-037), each 3 points and done (DECISION-POST-GATE-SITE-PHASE-20261219). M1 is back to the 22 points its gate covered. 92.6% (88 of 95 points), 51 of 53 tasks, 5 of 6 gates, 0 READY and 0 DRIFT.
- **Git:** GitHub `main` is at `3e26b16`. The tracker changes, the decision record and a `.gitignore` line aren't committed yet.

![Vertical milestone line, 92.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Site design 100%; Later Parked for a later date 0%.](00_IMAGES/milestones_12192026_1118.png)

*Figure 1. The pointer is at M5, the last milestone with a gate. M5 shows 78% (7 of 9 points), because T-019, the metrics gate, stays closed as not passed (SPEC-034 D1; kept by Max on 2026-12-17 and again on 2026-12-19). "Site design" is the new phase for site work shipped after the gates: T-070 (SPEC-036) and T-071 (SPEC-037), 6 of 6 points. "Later" holds parked T-069 at 0 of 5 points, which Max chose to keep counting. Points come from `00_PROJECT_TRACKER/tasks.yaml` as changed after `3e26b16`, refreshed at 11:18 EST on 2026-12-19.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-19.

| Module | Goal | Exit gate | State (2026-12-19 11:18) |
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

**Current module:** M5, closed, with no build task open. The two phases without gates hold finished site work (Site design) and parked work (Later). The only open tracker item is T-069, which waits for Max.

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

**Five of six gates have passed. The sixth, metrics, stays closed by Max's decision. SPEC-037 is live and tracked, and no build task is open.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 92.6% of points (88 of 95) and 51 of 53 tasks done (96.2%); 0 in progress, 1 blocked (T-019), 1 to do (T-069, parked).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
- **Evidence:** 0 DRIFT, 0 READY, 51 tasks with evidence that still holds.
- **Forecast:** the tool prints 2026-12-19. Baseline v1 has no finish date, so the forecast isn't meaningful.
- **This status describes:** `3e26b16` (2026-12-19 11:10), plus uncommitted tracker changes: the Site phase, T-070 moved there, T-071 added, DECISION-POST-GATE-SITE-PHASE-20261219 and `.claude/launch.json` added to `.gitignore`. The GitHub API at about 11:14 EST showed `main` at `3e26b16`, with `d9656c2` under it.
- **CI and deploy:** the run ID wasn't read (`gh` can't verify GitHub's certificate inside the sandbox). The deploy is confirmed on the site itself: the home page's last-modified time is 16:15:01 GMT (11:15 EST), after `3e26b16`.
- **Live site check** (curl at about 11:15 EST, 11 JavaScript chunks from the home page): "Copy PMID", the AMA style and "MeSH" are present, so SPEC-037 is served; "Colour theme" is present; `__loadSharedModel` and `createScriptedModel` appear 0 times.
- **Checks run in this session** (at `3e26b16`):
  - vitest: 1,890 of 1,890 passed in 89 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 162 passed, 1 skipped, 1 deselected.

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
| Public site | The SPEC-024 search with pages of 10, example questions, iCite citation counts and the opt-in cited answer, in the SPEC-036 design with the SPEC-037 details and filters. Card metrics and MedCPT are hidden. Deployed at 11:15 EST from `3e26b16` (run ID not read) |
| Paper details (SPEC-037, T-071) | **Live since the 11:15 EST deploy.** Author line, `year;volume(issue):pages`, DOI link, "· iCite", MeSH terms with major topics starred, Cite in AMA, APA and NLM built by code in `web/lib/cite.ts`, and Copy PMID with a fallback when the clipboard refuses. Missing fields are left out, never guessed. A test pins that the new fields never reach the model (D2) |
| Narrow-down filters (SPEC-037) | "Results by year" chart of the loaded papers (up to 100, labelled as such), study-type checkboxes with counts, "Hide retracted papers" off by default, and Clear filters for all of them |
| Design and themes (SPEC-036, T-070) | Live since `f8d88c3`. Light and dark palettes with WCAG contrast of at least 4.5:1 tested for the listed text pairs, bundled Geist fonts (`geist` 1.10.0), a labelled Light/Dark switch and three columns from `xl` |
| Cited answer on the public site | On since `608526a`. Up to 4 quoted sentences, each checked and cited. The model (about 1.8 GB) downloads only after a click. CI's `privacy-requests.spec.ts` confirms no model host is contacted before the click |
| Cited answer quality (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build`. The live bundle at 11:15 EST has no `__loadSharedModel` or `createScriptedModel` |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site; shipping it is parked as T-069 |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand. `/admin` tags only MedCPT and metrics as off |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, trainer, `pickMetrics` and the training script, all with tests. Not wired into the app; M5 stays closed |
| Issue log | 33 entries: 17 resolved, 16 at `workaround`, 0 open. Unchanged since the last status |

## How Far We've Come

- **Since the 2026-12-19 10:22 status** (HEAD `dfa2e12`):
  - `d9656c2` builds SPEC-037 test-first: 21 files, new tests for the citation formatter, paper actions, year chart, parser fields and the display-only rule. The study-type tests were rewritten to pin the new checkboxes, with the same filtering cases plus new ones; no test was skipped or weakened.
  - `3e26b16` commits the 10:22 sync.
  - Not yet committed: DECISION-POST-GATE-SITE-PHASE-20261219 and the tracker changes it names (Site phase, T-070 moved from M1, T-071 added), and `.claude/launch.json` in `.gitignore`.
- **Push state:** `dfa2e12`, `d9656c2` and `3e26b16` are on GitHub `main`.
- **Earlier, still current:** SPEC-036 is live (`f8d88c3`), SPEC-035 is parked as T-069 (`a5f857c`), the answer is on (`608526a`), SPEC-034 closed the metrics gate (`fa0cbe5`), and T-068 keeps test hooks out of the build (`b43247c`).

## What Isn't Built Yet

- **Shipping MedCPT (T-069, SPEC-035):** parked. It waits for Max to work through SPEC-035's open questions and accept or amend it.
- **Key study numbers on cards (R4), including sample size:** not in this release (SPEC-034 D1), and Max decided not to reopen them. A later release can reopen them by a new spec under SPEC-034 D7.
- **The remaining board extras:** free full text badge and filter, more sort orders, a Cards/Table toggle, a show/hide toggle, clicking a year bar to filter and hover-linking quote chips to cards. Each needs its own decision (SPEC-037, Out of scope).

## Tracker Problems to Fix

1. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

Resolved since the 10:22 status, by Max's decisions on 2026-12-19 (DECISION-POST-GATE-SITE-PHASE-20261219): T-070 no longer sits in M1 after its gate, SPEC-037 has its tracker task, and parked T-069 keeps counting by choice. READY 0, DRIFT 0, STALE NOTE 0 in `tasks.yaml`.

## Known Limits

- **No CI run ID was read** for `d9656c2` or `3e26b16`. The deploy at 11:15 EST is confirmed from the live site.
- **SPEC-037's browser tests ran only in CI:** the sandbox can't bind a port (ISSUE-001). The `d9656c2` commit records a manual check of the built site with a live search.
- **The live site was checked with curl,** not a browser: the strings are in the served JavaScript, but no person has clicked Cite or the filters on the live site in this session.
- **The live answer hasn't been run on the live site by a person.** CI's browser tests use a scripted model. A real answer needs WebGPU and a download of about 1.8 GB.
- **The answer's quality evidence is from M2:** two runs of 10 questions, and one review of 35 quotes.
- **Architecture figures may need a re-draw:** they show the answer off and the page before SPEC-036 and SPEC-037.

## Next Steps

1. **Max:** commit and push the tracker changes with this sync's records, and check GitHub `main`.
2. **Max, optional:** try the live site in a browser: Cite, Copy PMID, the year chart and the filters, and a live answer in a WebGPU browser.
3. **Max, optional:** paste `gh run list --limit 3` so the CI run IDs for `d9656c2` and `3e26b16` can be recorded.
4. **Max, when ready:** pick up T-069 and work through SPEC-035.
