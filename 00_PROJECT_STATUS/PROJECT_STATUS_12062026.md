# PaperGraph Lite: Project Status
*Created: 2026-12-06 21:04 EST*

**Bottom line:** **PaperGraph Lite is live. Max chose "Release now" on 2026-12-06, turned on GitHub Pages and `PAGES_ENABLED`, and the site at https://datagodzilla.github.io/papergraph-lite/ now serves `6429b73`, with search on and metrics hidden. The same day the three sample-size rule fixes from ISSUE-014 went in, test-first (`6429b73`, 8 of 8 regression rows, 672 of 672 unit tests). The M1-metrics gate now waits on Max's blind labels for the 30 frozen abstracts and one gate run.** The tracker is GREEN at 50.0% (27 of 54 points, 15 of 29 tasks, 2 of 6 gates). This status describes `6429b73`, which is pushed, green on CI and deployed.

![Vertical milestone line, 50.0% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 82%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12062026.png)

*Figure 1. The pointer marks M1. Its release gate is signed off and the release is out, but the M1-metrics work (T-017 in progress, T-019 to do) is still counted under M1 in the tracker, so M1 shows 18 of 22 points. M0 is at 100% (9 of 9), M2 at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml` as the build session refreshed it at 15:06 on 2026-12-06; this sync didn't refresh it again.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-06.

| Module | Goal | Exit gate | State (2026-12-06) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2 |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | **Signed off 2026-12-04 09:41 EST (Max, `decisions.md` GATE-M1). Search 9 of 10. First public release decided by Max on 2026-12-06 ("Release now") and deployed: `940939a` at 01:56 UTC and `6429b73` at 02:00 UTC on 2026-12-07. Not yet recorded in `decisions.md`** |
| **M1-metrics** | Metric extraction good enough to show (T-017, T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a third set Max labels, with PMIDs and labels frozen by sha256 before one run (SPEC-011 D2, D6, D7) | **Third set frozen (30 PMIDs, sha256 `724a275f…18d1`). The sample-size rule fixes are committed (`6429b73`, DECISION-M1METRICS-ROUND-20261206). Max's blind labels, their sha256 freeze and the one gate run are pending. Failed earlier on the SPEC-010 test set (0.943 and 0.651), which is now a development set** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011. A gate task (`M0.G` to `M4.G`, and T-019 for M1-metrics) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7 and SPEC-011, and the State column is a snapshot.

**Current work, M1-metrics:** under DECISION-M1METRICS-ROUND-20261206 ("Fix rules first, then label") the rules were fixed on made-up sentences and the 60 development abstracts before Max reads any of the 30 frozen abstracts. `6429b73` fixes three causes: singular `-s` disease words such as `diabetes` no longer count as plurals, a short `with <condition>` phrase may come before the enrolment cue, and a number right after `type`, `stage`, `grade`, `class` or `phase` is a label, not a size. The 5 regression rows that failed before now pass, the 3 guard rows stay green, and CI run 47695306965 passed. One case is parked: `120 patients with 2 prior admissions were included.` still reads n 2. A labels file, `eval/metric_labels_test3.json`, is in the working tree, uncommitted and not frozen; this sync didn't open it. `SHOW_METRICS` stays `false` until the gate run passes.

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

**Search is public. Metrics stay hidden until Max's labels and one gate run decide them.**

- **Tracker:** GREEN. 50.0% of points (27 of 54), 15 of 29 tasks done, 1 in progress (T-017), 0 blocked. 2 of 6 gates passed (M0, M1). The sixth gate is M1-metrics (T-019).
- **Evidence:** the build session's refresh at 15:06 on 2026-12-06 is current to `6429b73`. It added `6429b73` as evidence on T-019. That edit to `tasks.yaml` and the re-rendered tracker files are uncommitted and belong to the build session.
- **Forecast:** not reliable. It still says 2026-12-04, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `6429b73` (2026-12-06 15:04 EST), pushed to `origin/main`. CI run 47695306965 passed `python`, `web` and, on its second attempt, `deploy`.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site at https://datagodzilla.github.io/papergraph-lite/, with ranked article cards, a comparison table (cards only on phones), local diagnostics and a privacy notice. Sample sizes and effect sizes stay hidden until M1-metrics passes (SPEC-011). Later milestones add an opt-in cited answer, a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents build one plan task at a time with an agent review after each. One fixed LangGraph.js graph runs in the browser; WebLLM (M2) will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | Live at https://datagodzilla.github.io/papergraph-lite/ (HTTP 200), deployed from `6429b73` at 02:00 UTC on 2026-12-07. Checked from the sandbox: page title, the privacy notice ("Please don't enter patient information."), and a content security policy that allows connections only to the site, `eutils.ncbi.nlm.nih.gov` and `icite.od.nih.gov`. No metrics on the page. A live search wasn't run from here |
| Deployment | Pages source set to GitHub Actions and `PAGES_ENABLED=true` (Max, 2026-12-06). Every push to `main` now deploys after `python` and `web` pass |
| CI | `6429b73` (run 47695306965) and `940939a` (run 47683058411): `python`, `web` and `deploy` pass |
| Search threshold | 9 of 10 questions with a relevant paper in the top 5, on Max's 48 ratings (`eval/relevance.json`). The M1 gate's evidence |
| M1 release scope | Signed off with metrics off: guards, PubMed client and parser, highlights, criteria and study type, results screen and table, diagnostics and privacy notice, scoring scripts (T-010 to T-016, T-018 done) |
| Metric extraction | Round-2 rules plus the three ISSUE-014 fixes (`6429b73`). On the SPEC-010 test set, now a development set, before these fixes: precision 0.943, recall 0.651. Not re-measured since, and not shown to visitors |
| `SHOW_METRICS` switch | `false` in `web/lib/config.ts`. Cards have no metrics section, and the table drops Sample size and Metrics |
| Gold data | `eval/questions.json` (10), `eval/relevance.json` (48 ratings), two 30-abstract development label files, `eval/metric_test_pmids.json` (30) and the frozen third set `eval/metric_test3_pmids.json` (30). Labels for the third set not yet committed or frozen |
| Fast checks | Re-run at 21:00 on 2026-12-06: unit tests 672 of 672 (22 files), typecheck and lint clean, pytest 101 passed |
| Issue log | 16 entries in `00_LOGS/`: 5 resolved, 11 at `workaround` |
| Summary hub | Eight tabs, including Build workflow and Lessons learnt |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4) |

## How Far We've Come

- **Committed since the last status (2026-12-05 23:05, at `d82f3ee`):** 2 commits.
  - `940939a`: the 2026-12-05 progress records.
  - `6429b73`: the three sample-size fixes in `web/lib/evidence/metrics.ts`, 8 regression rows in `web/tests/evidence/metrics.test.ts`, ISSUE-014 updated (still `workaround`) and DECISION-M1METRICS-ROUND-20261206.
- **Release:** Max chose "Release now" on 2026-12-06, after the 2026-12-05 secret scan. Max set the Pages source and `PAGES_ENABLED` and re-ran CI: `940939a` deployed at 01:56 UTC and `6429b73` at 02:00 UTC on 2026-12-07.
- **Decisions since the last status:** DECISION-M1METRICS-ROUND-20261206 (explain, then Max fixes; records before tests; fix rules before labelling; park the "2 prior admissions" case). The release decision isn't recorded yet.
- **Gates:** none changed. M0 and M1 stay signed off; M1-metrics is not run.

## What Isn't Built Yet

- **M1-metrics (T-017, T-019):** Max labels the 30 frozen abstracts blind, the labels file's sha256 goes in `decisions.md`, and Max runs the one gate run against 0.95 and 0.70.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Carried over:** the open M0 test-first gaps (Tasks 1 and 2), the "Types I and II" false refusal (SPEC-008), SPEC-011's component diagram showing the switch on the `extract` node (`/archify`), and the parked "2 prior admissions" sample-size case.

## Tracker Problems to Fix

1. **The release decision isn't recorded.** `decisions.md` still says deployment "stays off until Max decides" (line 84). Max's "Release now" of 2026-12-06 and the two deploys need an entry; `decisions.md` belongs to the build session's tracker work.
2. **STALE NOTE, T-017 and T-019:** `6429b73` fixes the metric rules, which is T-017's work ("metric rules fixed on the dev set"), but the build session recorded it as evidence on T-019. T-017 still has no evidence entries.
3. **README Status said "Nothing is deployed yet"** until this sync; the site has been live since 2026-12-07 01:56 UTC.
4. **The M1 milestone still counts the M1-metrics tasks,** so M1 reads 82% after its gate was signed off and the release went out. This is how SPEC-011 set up the tracker, not an error.
5. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- No metric number has yet been measured on labels Max made; the fixes in `6429b73` were checked on made-up sentences only.
- The live site was checked for its page, notice and security policy, not with a live PubMed search; the sandbox can't reach PubMed.
- The browser tests and the picker can't run in the sandbox; their results come only from CI or Max's terminal.
- `make check-committed` covers lint, typecheck, unit tests and pytest, not the production build or the browser tests.
- The search score covers 10 questions and one day's PubMed results; live results change.
- 11 of the 16 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** run one live search on https://datagodzilla.github.io/papergraph-lite/ and confirm results, highlights and no metrics.
2. **Build session:** record the release decision and the two deploys in `decisions.md`, and commit its tracker refresh.
3. **Max:** finish the blind labels for the 30 abstracts in `eval/metric_test3_pmids.json`, record the labels file's sha256 in `decisions.md`, then run the M1-metrics gate once.
4. **Max:** commit this sync's records.
5. **Max:** choose the browser model for M2 (T-020) when M2 starts.
