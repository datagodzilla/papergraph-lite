# PaperGraph Lite: Project Status
*Created: 2026-12-02 21:23 EST*

**Bottom line:** **M1 Live search is built and reviewed in code: plan Tasks 4 to 11 passed their agent reviews, SPEC-007 and SPEC-008 are in, and Max's question set and 30 metric labels are committed. What's left before the M1 gate is getting the committed tree complete and green, then the scoring run on Max's Mac.** The tracker is still GREEN at 18.8% (9 of 48 points, 6 of 26 tasks, 1 of 5 gates), because tasks in review earn no points until Max reviews them at the M1 gate. This status describes `8b74647` (2026-12-02 21:21), which is pushed. `main` was red on CI for three pushes (`757b9bf`, `12354ca`, `dc8d676`) because commits left files out; `d690d7d` added them, and `make check-committed` passes on `8b74647`. A second gap remains: the home page that shows the results screen (`web/app/page.tsx`) and its network-test change are still uncommitted.

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12022026.png)

*Figure 1. The pointer marks M1, the current milestone. M0 is at 100% (9 of 9 points). M1 shows 0 of 16 points: T-011 to T-016 are in review and T-010 is in progress, and they earn points only when Max marks them done. M2 is at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-02.

| Module | Goal | Exit gate | State (2026-12-02) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2, and `check:css` (Max is fixing it himself, DECISION-CHECKCSS-SELF-20261202) |
| **M1 Live search** | Search, cards, highlights, metrics, table and diagnostics: the first working app (T-010 to T-016) | M1 thresholds in SPEC-001 §6, AC3 to AC10. Then Max decides on the first public release | **In progress, 0 of 16 points: T-011 to T-016 in review (plan Tasks 4 to 11 passed their agent reviews); T-010 in progress (questions and labels committed, relevance ratings to come). Gate not run** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7. A gate task (`M0.G` to `M4.G`) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7, and the State column is a snapshot.

**Current milestone, M1:** its gate hasn't been run. The build ledger records the final M1 review cycle as complete (one fix wave and a clean re-review). The gate needs, in order: the committed tree complete and green on CI, `check:css` fixed, then plan Task 11 Step 5 on Max's Mac (`score:search`, Max's 0 to 2 ratings of each question's top 5, then `score:metrics`). The thresholds are fixed in SPEC-001 §6: all 10 questions return results and at least 8 have a relevant paper in the top 5, and metric precision at least 0.95 and recall at least 0.70 on the 30 labelled abstracts. A count-only check on 2026-12-02 found 4 of the 10 questions returned no papers under the old query rule; SPEC-007 (first query capped at 6 terms, `2494ef0`) brought all 10 to at least 3 results in the same check. Scoring waits for SPEC-007 to be green on CI, because a failed run can't be repeated on the same questions.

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

**M1's code and gold data are done and reviewed, but the committed tree is still missing the page that shows them, so the M1 gate can't be scored yet.**

- **Tracker:** GREEN. 18.8% of points (9 of 48), 6 of 26 tasks done, 7 in progress or review (T-010 to T-016), 0 blocked. 1 of 5 gates passed (M0).
- **Evidence:** the refresh at 21:22 found 0 DRIFT and 2 READY tasks (T-010, T-011). See Tracker Problems to Fix.
- **Forecast:** not reliable. It says 2026-12-01 with 39 points left, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `8b74647` (2026-12-02 21:21), pushed to `origin/main`. CI run 47019000086 for it **failed at the browser tests** (the `python` job and every other `web` step passed). The public API doesn't name the failing test; the likely cause is Tracker Problem 1.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows which papers match her question and what they report, with every value traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Requests name the tool and carry no email or key (SPEC-004), and each has a 15 s limit (SPEC-005). Tests and fixtures are synthetic (SPEC-002 D7). No patient data.
- **Outputs:** a static Next.js site under `/papergraph-lite/`, with ranked article cards, a comparison table (cards only on phones), local diagnostics and a privacy notice. Later milestones add an opt-in cited answer, a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents build one plan task at a time with an agent review after each. One fixed LangGraph.js graph runs in the browser; WebLLM (M2) will only write the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans, signs off every gate and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side retrieval with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| CI | `python`, `web` and a `main`-only deploy job that stays off until `PAGES_ENABLED` is set. Red on `757b9bf`, `12354ca` and `dc8d676` (missing files). `8b74647` (run 47019000086): lint, typecheck, unit tests and build pass; browser tests fail |
| Input and scope guards (T-011, in review) | `web/lib/guards/`, with SPEC-008's extra personal words (`9229655`) |
| PubMed query rules, client and parser (T-012, in review) | `web/lib/pubmed/`. First query capped at 6 terms (SPEC-007, `2494ef0`); 15 s limit and 1 s retry backoff (SPEC-005, `d690d7d`); `tool=papergraph-lite` with no email or key (SPEC-004) |
| Evidence, highlights, metrics and study type (T-013, in review) | `web/lib/evidence/`. Duplicate `n` within a sentence is dropped (DECISION-DEDUP-N-20261202) |
| Results screen, graph and citation counts (T-014, in review) | `web/components/results/`, `web/lib/graph.ts` and `web/lib/icite.ts` are committed (`e069d7d`, `d690d7d`), but the home page that renders them isn't (see Tracker Problems) |
| Diagnostics and privacy notice (T-015, in review) | `web/lib/diagnostics.ts` and the notice components, committed in `e069d7d` |
| Scoring scripts (T-016, in review) | `score:search` and `score:metrics` with `tsx` 4.23.15 (DECISION-TS-RUNNER-20261202), `eval/schema.md`. In the sandbox they need `node --import tsx` (ISSUE-011); on Max's Mac `npm run` should work |
| M1 gold data (T-010, in progress) | `eval/questions.json`: 10 questions by Max (`757b9bf`, 2026-12-01 21:09, before any scoring). `eval/metric_labels.json`: 30 abstracts and 115 values, 6 abstracts with none (`12354ca`, `dc8d676`). `eval/relevance.json`: not yet |
| Fast checks | Re-run at 21:22 on the working tree: unit tests 446 of 448 (the 2 failures are the uncommitted `check-css.test.ts`), typecheck and lint clean, pytest 92 passed. `make check-committed` on `8b74647`: OK |
| Summary hub and traceability matrix | `make summary` builds both (SPEC-003) |
| Issue log | 11 entries in `00_LOGS/`: 2 resolved, 9 at `workaround` |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4) |

## How Far We've Come

- **Committed since the last status (2026-12-01 21:07, at `62d337c`):** 10 commits, `757b9bf` to `8b74647`. They add Max's question set and metric labels (T-010), plan Task 10 (diagnostics and privacy notice), Task 11 (scoring scripts), the M1 final-review fixes, the files missing from the SPEC-005 and Task 9 commits, SPEC-007, SPEC-008 and `make check-committed`.
- **Plan Tasks 9 to 11:** each passed its agent reviews (Tasks 9 and 10 after two fix rounds). The final M1 review cycle is complete (build ledger).
- **Decisions since the last status:** ACCEPT-SPEC-007-20261202 (cap the first query at 6 terms), ACCEPT-SPEC-008-20261202 and AMEND-SPEC-008-20261202 (personal words, with "I" exceptions such as "I-131"), AMEND-SPEC-006-OPTION-B-20261201 ("Keep Langsmith": leaving the package out broke LangGraph), DECISION-COUNT-CHECK-20261202, DECISION-TS-RUNNER-20261202, DECISION-DEDUP-N-20261202, DECISION-PHONE-CARDS-20261202, DECISION-CHECKCSS-SELF-20261202 and DECISION-AC20-LOCATION-20261201. Rows for SPEC-005 and SPEC-006 are now in `decisions.md`.
- **Red `main` found and fixed:** CI failed on three pushes because commits left out the SPEC-005 client code and six Task 9 files. `d690d7d` added exactly those 7 files, and `make check-committed` (new, with 4 regression tests) now runs CI's fast checks on the committed tree before a push.
- **Fixed since the last status's problem list:** the decision log now has rows for SPEC-005 and SPEC-006.

## What Isn't Built Yet

- **Before the M1 gate:** commit `web/app/page.tsx` (it renders the results screen) together with its `web/e2e/network.spec.ts` change (SPEC-006 option B drops the `LANGSMITH` needle). Fix `check:css` (Max). Then plan Task 11 Step 5 on Max's Mac, and Max's relevance ratings into `eval/relevance.json`.
- **Still uncommitted:** SPEC-006, `.gitignore` (DECISION-NEXTENV), `eval/templates/` with `web/tests/evals/templates.test.ts`, ISSUE-011, the tracker and decision records, and the 2026-12-01 21:07 sync's README, documentation and ETL-log edits.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Deployment:** `PAGES_ENABLED` is off. Turning it on follows the M1 gate and a secret scan.

## Tracker Problems to Fix

1. **The committed home page is still the M0 shell.** `web/app/page.tsx` was last committed in `7d98631`; the version that renders `ResultsScreen` exists only in the working tree, with the matching `web/e2e/network.spec.ts` change. T-014 is in review, but its screen isn't reachable in the committed site. `make check-committed` can't catch this, because it skips the browser tests; CI's browser tests failed on `8b74647` (run 47019000086), which fits this gap: the committed `e2e/results.spec.ts` expects the results screen. The log needs a sign-in to confirm the failing test.
2. **READY, T-010:** the tracker's evidence for it (`eval/questions.json` and a commit link) holds, but the task isn't finished: the relevance ratings come after `score:search`. Its evidence entries should name all three files, so READY means done.
3. **READY, T-011:** its evidence holds, and it stays in `review` until Max reviews it at the M1 gate. Only Max can say it's done.
4. **STALE NOTE, T-012 to T-016:** all in `review` with no evidence entries, although their code is committed (`22a11bc`, `58ac128`, `8ddf90e`, `62d337c`, `e069d7d`, `f6794f4`, `ba2b0be`, `d690d7d`, `2494ef0`, `9229655`). They can't turn green after Max's review without evidence.
5. **Accepted spec not committed:** SPEC-006 is accepted and amended in `decisions.md`, but the spec file is untracked.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The unit suite is red locally until the `check:css` fix lands (2 failing tests, uncommitted). CI is unaffected.
- No scoring run has happened, so no M1 threshold has been measured. The count-only check reported counts only, no papers.
- `make check-committed` covers lint, typecheck and unit tests, not the production build or the browser tests.
- `npm audit` couldn't be re-run in the sandbox. 9 of the 11 issue-log entries are still at `workaround`.

## Next Steps

1. **Max, with the build session:** commit `web/app/page.tsx` and `web/e2e/network.spec.ts` (and SPEC-006), run `make check-committed`, push, and confirm CI is green including the browser tests.
2. **Max:** finish the `check:css` fix and commit it with `web/tests/check-css.test.ts`.
3. **Max:** run plan Task 11 Step 5 in your terminal (`score:search`, rate the top 5 papers into `eval/relevance.json`, run again on the saved PMIDs, then `score:metrics`), and commit the results.
4. **Project-tracker agent:** add commit evidence to T-012 to T-016, and name all three gold files in T-010's evidence.
5. **Max:** review T-010 to T-016 and decide the M1 gate.
