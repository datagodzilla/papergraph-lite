# PaperGraph Lite: Project Status
*Created: 2026-12-19 09:05 EST*

**Bottom line:** **The site now has the SPEC-036 classic design in light and dark. It's live, CI passed, and every record agrees with `2384e77`, which is on GitHub `main`.**
- **The redesign:** Max approved SPEC-036 on 2026-12-18 (ACCEPT-SPEC-036-20261218), and `f8d88c3` shipped it. It changes only the look of the page: the palette, the bundled Geist fonts, the Light/Dark switch, the header, the "How it works" strip, three columns on wide screens and restyled cards. The graph, checks, allowlist, CSP and thresholds are unchanged.
- **MedCPT on the public site:** SPEC-035 is written but parked, as tracker task T-069 (`a5f857c`). No work has started on it.
- **Tracker:** 92.1% (82 of 89 points), 49 of 51 tasks and 5 of 6 gates, with 0 READY and 0 DRIFT. The drop from 97.6% isn't lost work. It's the 5 points of parked T-069 joining the count.

![Vertical milestone line, 92.1% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Later Parked for a later date 0%.](00_IMAGES/milestones_12192026_0905.png)

*Figure 1. The pointer is at M5, the last real milestone. M5 shows 78% (7 of 9 points), because T-019, the metrics gate, stays closed (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217). The new "Later" node is the backlog phase that `a5f857c` added for T-069, at 0% of 5 points. SPEC-036 has no tracker task, so the redesign doesn't move the figure. Points come from `00_PROJECT_TRACKER/tasks.yaml` at `2384e77`, refreshed at 09:05 EST on 2026-12-19.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-19.

| Module | Goal | Exit gate | State (2026-12-19 09:05) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). On the public site since 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off. Shipping it is parked as T-069 (SPEC-035) |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show (T-019; SPEC-031's T-055 to T-057 and T-059; SPEC-033's T-061 and T-062; T-068) | Precision at least 0.95 and recall at least 0.70 on test4, frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-033 D6 and D7) | **Closed as not passed** (Max, ACCEPT-SPEC-034-20261216) and **kept closed** (DECISION-M5-STAYS-CLOSED-20261217). Test4 frozen (`a6ae418`) and unseen |
| Later (backlog) | Work parked for a later date (T-069) | None; each task gets its gate when it's picked up | T-069 todo, owner Max. Not started |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029, SPEC-031, SPEC-033 and SPEC-034. In `tasks.yaml`, a gate task carries each gate: `M0.G` to `M4.G`, and T-019 for metrics. The project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5, closed, with no build task open. SPEC-036 was a presentation change approved outside the milestones, with no gate of its own. Its evidence is its tests, CI and Max's approval (ACCEPT-SPEC-036-20261218). The only open tracker item is T-069, which waits for Max.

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

**Five of six gates have passed. The sixth, metrics, stays closed by Max's decision. The public site has the new design, and no build task is open.**

- **Tracker:** AMBER, because T-019 is `blocked` (closed as not passed) and baseline v1 is still `proposed`.
  - 92.1% of points (82 of 89) and 49 of 51 tasks done; 0 in progress, 1 blocked (T-019), 1 to do (T-069, parked).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
- **Evidence:** 0 DRIFT, 0 READY, 49 tasks with evidence that still holds.
- **Forecast:** the tool prints 2026-12-16. Baseline v1 has no finish date, so the forecast isn't meaningful.
- **This status describes:** `2384e77` (2026-12-19 08:54). The GitHub API showed `main` at `2384e77`, with `a5f857c` and `f8d88c3` under it, so local and remote match.
- **CI and deploy:** Max reported that CI passed on `2384e77`. This session couldn't read the run, because `gh` can't verify GitHub's certificate inside the sandbox, so the run ID isn't recorded here.
- **Live site:** checked at about 09:05 EST in the in-app browser:
  - the new header with "PaperGraph Lite" and the links How it works, Privacy and Eval scores;
  - the "Colour theme" switch and the "How it works" strip;
  - Geist Sans loaded from the site itself;
  - `connect-src` in the CSP unchanged: NCBI E-utilities, iCite, Hugging Face, `raw.githubusercontent.com` and `us.aws.cdn.hf.co`.
- **Checks run in this session** (at `2384e77`):
  - vitest: 1,833 of 1,833 passed in 86 files;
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
  - ranked article cards in pages of 10, with citation counts, a citation bar and sentence ID chips;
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
  - key study numbers on cards in this release (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217);
  - the board's extras that need new PubMed data or behaviour, such as authors, DOI, MeSH chips, a Cite panel or a Cards/Table toggle (SPEC-036, Out of scope).

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with pages of 10, scroll buttons and example questions, iCite citation counts and the opt-in cited answer, now in the SPEC-036 design. Card metrics and MedCPT are hidden. Last deploy: `2384e77` (CI passed, per Max) |
| Design and themes (SPEC-036) | **Live since `f8d88c3`.** Light and dark palettes, with WCAG contrast of at least 4.5:1 tested for the listed text pairs in both themes. Geist and Geist Mono are bundled (`geist` 1.10.0, OFL-1.1), so there's no outside font request. The labelled switch follows the system setting by default |
| Layout | Three columns from the `xl` breakpoint: filters, results and a sticky answer column that scrolls on its own. Phones get one column with the answer first. Checked by hand at 1440 px and 375 px, in both themes, with no sideways scroll |
| Cited answer on the public site | On since `608526a`. Up to 4 quoted sentences, each checked and cited. The model (about 1.8 GB) downloads only after a click. CI's `privacy-requests.spec.ts` confirms no model host is contacted before the click |
| Cited answer quality (SPEC-023, SPEC-024, SPEC-030) | Passed its gate: 10 and 9 of 10 questions answered, 0 of 35 quotes unsupported (SIGNOFF-M2-20261211) |
| Public build without test hooks (T-068) | `scripts/check-no-test-hooks.mjs out` runs after `build`. A webpack build of `2384e77`'s code was clean in this session |
| Search (SPEC-024) | Up to 3 queries built from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, and a median of 10.7 s for 50 papers. Not on the public site; shipping it is parked as T-069 |
| Weekly search eval and `/admin` (SPEC-029) | `search-eval.yml` runs Mondays at 06:00 UTC or when started by hand. `/admin` tags only MedCPT and metrics as off |
| M5 metrics code (SPEC-033, kept under SPEC-034 D3) | Finder, features, trainer, `pickMetrics` and the training script, all with tests. Not wired into the app; M5 stays closed |
| Issue log | 33 entries: 17 resolved, 16 at `workaround`, 0 open. Unchanged since the last status |

## How Far We've Come

- **Since the 2026-12-17 20:32 status** (HEAD `ce3505f`):
  - `438c323` commits the 20:32 sync.
  - `f8d88c3` ships SPEC-036 test-first: new tests for the palette, contrast, fonts, switch, strip, card and answer panel, and a header test in `e2e/static.spec.ts`. 32 files changed, and no test was skipped or weakened.
  - `a5f857c` parks SPEC-035 as T-069 and adds the "Later" phase to the tracker.
  - `2384e77` points the coach skill at the plugin's diagram kit path.
- **Every push landed:** GitHub `main` is at `2384e77`.
- **Earlier, still current:** the answer is on (`608526a`), SPEC-034 closed the metrics gate (`fa0cbe5`), and T-068 keeps test hooks out of the build (`b43247c`).

## What Isn't Built Yet

- **Shipping MedCPT (T-069, SPEC-035):** parked. It waits for Max to work through SPEC-035's open questions and accept or amend it.
- **Key study numbers on cards (R4):** not in this release (SPEC-034 D1), and Max decided not to reopen them. A later release can reopen them by a new spec under SPEC-034 D7.
- **The design board's extras:** authors, DOI, MeSH chips, a Cite panel, more sorts, a year histogram and a Cards/Table toggle. Each needs its own decision (SPEC-036, Out of scope).

## Tracker Problems to Fix

1. **SPEC-036 has no tracker task.** The redesign is shipped, decided and tested, but `tasks.yaml` has no task for it, so the tracker doesn't show the work. The project's tracker agent could record a done task with evidence `f8d88c3` and ACCEPT-SPEC-036-20261218, if Max wants it tracked.
2. **The parked backlog counts against percent complete.** T-069's 5 points dropped the figure from 97.6% to 92.1% with no change in done work. Either keep it and read the drop this way, or leave parked work out of the points.
3. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date.

## Known Limits

- **The CI run for `2384e77` wasn't read in this session:** CI passing comes from Max's report, and the run ID isn't recorded. The live site's new design was checked directly.
- **Browser tests weren't run locally:** the sandbox can't bind a port (ISSUE-001). CI's run is the evidence for the new header and theme test.
- **The sandbox builds used webpack,** because Turbopack's CSS step binds a local port. CI uses the normal build.
- **The live answer hasn't been run on the live site by a person.** CI's browser tests use a scripted model. A real answer needs WebGPU and a download of about 1.8 GB.
- **The answer's quality evidence is from M2:** two runs of 10 questions, and one review of 35 quotes.
- **Architecture figures may need a re-draw:** they show the answer off and the old page layout.

## Next Steps

1. **Max:** commit this sync, push, and check GitHub `main`.
2. **Max, optional:** decide whether to record SPEC-036 as a tracker task, and whether parked work should count in the points.
3. **Max, optional:** try a live answer in a WebGPU browser in both themes.
4. **Max, when ready:** pick up T-069 and work through SPEC-035.
