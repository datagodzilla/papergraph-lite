# PaperGraph Lite: Project Status
*Created: 2026-12-05 23:05 EST*

**Bottom line:** **M1 is signed off. Max passed the M1 gate on 2026-12-04 at 09:41: search with metrics off, 9 of 10 questions with a relevant paper in the top 5, and CI green. The first public release is now Max's decision, and a read-only secret scan of all 44 commits found nothing to fix. Metrics stay hidden until their own gate passes. The third test set is picked and frozen, and Max's labels for it are the next step.** The tracker is GREEN at 50.0% (27 of 54 points, 15 of 29 tasks, 2 of 6 gates). This status describes `d82f3ee`, which is pushed and green on CI.

![Vertical milestone line, 50.0% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 82%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12052026.png)

*Figure 1. The pointer marks M1. Its release gate is signed off, but the M1-metrics work (T-017 in progress, T-019 to do) is still counted under M1 in the tracker, so M1 shows 18 of 22 points. M0 is at 100% (9 of 9), M2 at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-05.

| Module | Goal | Exit gate | State (2026-12-05) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2 |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018) | Search threshold in SPEC-001 §6 (at least 8 of 10 questions with a relevant paper in the top 5), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1). Then Max decides on the first public release | **Signed off 2026-12-04 09:41 EST (Max, `decisions.md` GATE-M1). Search 9 of 10. First public release not yet decided; `PAGES_ENABLED` is off** |
| **M1-metrics** | Metric extraction good enough to show (T-017, T-019) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a third set Max labels, with PMIDs and labels frozen by sha256 before one run (SPEC-011 D2, D6, D7) | **Third set picked and frozen (FREEZE-METRIC-TESTSET3-20261204, 30 PMIDs, sha256 `724a275f…18d1`). Max's labels, the N2 and "type 2 diabetes" fixes and the one gate run, pending. Failed earlier on the SPEC-010 test set (0.943 and 0.651), which is now a development set** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011. A gate task (`M0.G` to `M4.G`, and T-019 for M1-metrics) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7 and SPEC-011, and the State column is a snapshot.

**Current work, M1-metrics:** the picker gained a repeatable `--exclude-pmids` option, test-first (`83d210d`), so it skips the 30 development labels and the 30 PMIDs of the second set. Max ran it in their own terminal at 09:38 on 2026-12-04, because the sandbox can't reach PubMed (ISSUE-016, at `workaround`). The 30 picked PMIDs have 0 overlap with the second set. By SPEC-011 D6 Max labels them, and only then do the N2 and "type 2 diabetes" fixes start in `web/lib/evidence/`, tests first. The label file is frozen by sha256 before the single gate run (D7). `SHOW_METRICS` stays `false` until that run passes.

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

**M1 is done for search: Max signed off the gate, and the release decision is next. Metrics have their own gate, waiting on Max's labels.**

- **Tracker:** GREEN. 50.0% of points (27 of 54), 15 of 29 tasks done, 1 in progress (T-017), 0 blocked. 2 of 6 gates passed (M0, M1). The sixth gate is M1-metrics (T-019).
- **Evidence:** the refresh at 23:02 on 2026-12-05 found 0 DRIFT, 0 READY and 15 tasks with evidence that holds.
- **Forecast:** not reliable. It still says 2026-12-04, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `d82f3ee` (2026-12-04), pushed to `origin/main`. CI run 47357031352 for it passed `python` and `web`; deploy was skipped because `PAGES_ENABLED` is off. `83d210d` was pushed with it, so CI ran only on `d82f3ee`.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site under `/papergraph-lite/`, with ranked article cards, a comparison table (cards only on phones), local diagnostics and a privacy notice. Sample sizes and effect sizes stay hidden until M1-metrics passes (SPEC-011). Later milestones add an opt-in cited answer, a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents build one plan task at a time with an agent review after each. One fixed LangGraph.js graph runs in the browser; WebLLM (M2) will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate, labels gold data, decides releases and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| CI | `d82f3ee` (run 47357031352) and `8218429` (run 47355693788): `python` and `web` pass, including both builds and the browser tests. Deploy skipped (`PAGES_ENABLED` off) |
| Search threshold | 9 of 10 questions with a relevant paper in the top 5, on Max's 48 ratings (`eval/relevance.json`). The M1 gate's evidence |
| M1 release scope | Signed off with metrics off: guards, PubMed client and parser, highlights, criteria and study type, results screen and table, diagnostics and privacy notice, scoring scripts (T-010 to T-016, T-018 done) |
| Metric extraction | Round-2 rules committed as the extractor of record (`a264d38`). On the SPEC-010 test set, now a development set: precision 0.943, recall 0.651. Not shown to visitors |
| `SHOW_METRICS` switch | `false` in `web/lib/config.ts`. Cards have no metrics section, and the table drops Sample size and Metrics |
| Test-PMID picker | Skips any number of earlier frozen sets with `--exclude-pmids` (`83d210d`). Runs only in Max's terminal (ISSUE-016) |
| Gold data | `eval/questions.json` (10), `eval/relevance.json` (48 ratings), two 30-abstract development label files, `eval/metric_test_pmids.json` (30) and the frozen third set `eval/metric_test3_pmids.json` (30, not yet labelled) |
| Fast checks | Re-run at 23:04 on 2026-12-05: unit tests 664 of 664 (22 files), typecheck and lint clean, pytest 101 passed |
| Secret scan | Read-only pattern scan of all 44 commits on 2026-12-05: no keys, tokens, private keys, `.env` files or private email addresses. One false positive (bundled library code in `dashboard.html`) and one test-only fake path. Not a gitleaks run |
| Issue log | 16 entries in `00_LOGS/`: 5 resolved, 11 at `workaround` |
| Summary hub | Eight tabs, including Build workflow and Lessons learnt |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4) |

## How Far We've Come

- **Committed since the last status (2026-12-04 09:25, at `c3fc2b7`):** 4 commits.
  - `09ff000`: M1 task sign-offs recorded, ISSUE-015 closed, the Build workflow page added.
  - `8218429`: the 2026-12-04 progress records.
  - `83d210d`: the picker skips earlier frozen sets, and the third metric test set is frozen.
  - `d82f3ee`: the M1 gate and T-013 signed off, the third-set freeze recorded, ISSUE-016 logged.
- **Gates:** **M1 signed off by Max on 2026-12-04 at 09:41 EST** ("Sign off after the push", GATE-M1 in `decisions.md`), after T-013 was accepted as "Done as built".
- **Decisions since the last status:** DECISION-M1-PICKFIRST-20261204 (pick and freeze the third set before any `metrics.ts` change) and FREEZE-METRIC-TESTSET3-20261204.
- **Fixed since the last status's problem list:** T-013 now has evidence (CI runs 47350059692 and 47355693788) and is done.

## What Isn't Built Yet

- **The first public release (Max):** decide whether to turn on `PAGES_ENABLED`. The repository is already public; GitHub Pages is off.
- **M1-metrics (T-017, T-019):** Max labels the 30 frozen abstracts; then the N2 fix ("500 diabetes mellitus patients" gives no size) and the precision fix ("312 type 2 diabetes patients" gives n 2) from ISSUE-014, tests first; then the label file is frozen by sha256 and the gate is run once.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Carried over:** the open M0 test-first gaps (Tasks 1 and 2), the "Types I and II" false refusal (SPEC-008), and SPEC-011's component diagram showing the switch on the `extract` node (`/archify`).

## Tracker Problems to Fix

1. **STALE NOTE, T-017:** in progress with no evidence entries; its round-2 rules are committed in `a264d38`.
2. **The M1 milestone still counts the M1-metrics tasks,** so M1 reads 82% after its gate was signed off. This is how SPEC-011 set up the tracker (T-017 and T-019 sit under M1), not an error, but the figure can read as "M1 unfinished".
3. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The M1-metrics gate needs Max's labels; no metric number has yet been measured on labels Max made.
- The browser tests and the picker can't run in the sandbox; their results come only from CI or Max's terminal.
- `make check-committed` covers lint, typecheck, unit tests and pytest, not the production build or the browser tests.
- The search score covers 10 questions and one day's PubMed results; live results change.
- The secret scan used patterns, not a dedicated scanner such as gitleaks.
- 11 of the 16 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** decide the first public release (`PAGES_ENABLED`). Optionally run `gitleaks detect` first as a second scan.
2. **Max:** label the 30 abstracts in `eval/metric_test3_pmids.json` (SPEC-011 D6).
3. **Build session:** after the labels, the N2 and "type 2 diabetes" fixes, tests first; then freeze the label file and run the M1-metrics gate once.
4. **Max:** commit this sync's records.
5. **Max:** choose the browser model for M2 (T-020) when M2 starts.
