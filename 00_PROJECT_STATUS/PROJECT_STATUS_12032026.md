# PaperGraph Lite: Project Status
*Created: 2026-12-03 17:11 EST*

**Bottom line:** **M1 Live search is fully committed: the reviewed search page, SPEC-006, ISSUE-011 and the `check:css` fix all reached `main` today, and every committed `web/` file now matches the reviewed tree. But CI is still red at the browser tests, which have never passed on M1 code, so the M1 gate is blocked until that failure is read and fixed. Scoring (plan Task 11 Step 5) waits for a green run.** The tracker is GREEN at 18.8% (9 of 48 points, 6 of 26 tasks, 1 of 5 gates), because tasks in review earn no points until Max reviews them at the M1 gate. This status describes `6208fdb` (2026-12-03), which is pushed.

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12032026.png)

*Figure 1. The pointer marks M1, the current milestone. M0 is at 100% (9 of 9 points). M1 shows 0 of 16 points: T-011 to T-016 are in review and T-010 is in progress, and they earn points only when Max marks them done. M2 is at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-03.

| Module | Goal | Exit gate | State (2026-12-03) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Still open from its list: the test-first gaps in Tasks 1 and 2. `check:css` is fixed (`a3d245c`, ISSUE-012) |
| **M1 Live search** | Search, cards, highlights, metrics, table and diagnostics: the first working app (T-010 to T-016) | M1 thresholds in SPEC-001 §6, AC3 to AC10. Then Max decides on the first public release | **In progress, 0 of 16 points: T-011 to T-016 in review (plan Tasks 4 to 11 passed their agent reviews); T-010 in progress (relevance ratings to come). CI browser tests red. Gate not run** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7. A gate task (`M0.G` to `M4.G`) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7, and the State column is a snapshot.

**Current milestone, M1:** its gate hasn't been run. CI run 47212136732 on `7fc5db7` and run 47214345590 on `6208fdb` both passed the `python` job and every `web` step through the build and `check:css`, then failed at **Browser tests**. A comparison of all 98 tracked `web/` and `.github/` files with `6208fdb` found them identical to the working tree, so missing files are ruled out this time. The failing test isn't known: the log needs a GitHub sign-in, and `gh` fails its certificate check in the sandbox (ISSUE-008). The M1 browser tests (`results`, `guards`, `network`, `notice`) have only ever run on CI, because Playwright can't run in the sandbox. After CI is green, the gate needs plan Task 11 Step 5 on Max's Mac: `score:search`, Max's 0 to 2 ratings of each question's top 5, then `score:metrics`, against SPEC-001 §6 (all 10 questions return results and at least 8 have a relevant paper in the top 5; metric precision at least 0.95 and recall at least 0.70 on the 30 labelled abstracts).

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

**All M1 code is committed and reviewed, but CI's browser tests fail on it, so the M1 gate can't be scored yet.**

- **Tracker:** GREEN. 18.8% of points (9 of 48), 6 of 26 tasks done, 7 in progress or review (T-010 to T-016), 0 blocked. 1 of 5 gates passed (M0).
- **Evidence:** the refresh at 17:08 found 0 DRIFT and 2 READY tasks (T-010, T-011). See Tracker Problems to Fix.
- **Forecast:** not reliable. It says 2026-12-01 with 39 points left, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `6208fdb` (2026-12-03), pushed to `origin/main`. CI run 47214345590 for it **failed at the browser tests**; every other step passed.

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
| CI | `python`, `web` and a `main`-only deploy job that stays off until `PAGES_ENABLED` is set. `7fc5db7` (run 47212136732) and `6208fdb` (run 47214345590): `python` passes; `web` passes install, lint, typecheck, unit tests, build and `check:css`, then **fails at the browser tests**. Deploy skipped |
| Committed tree | All 98 tracked `web/` and `.github/` files match the reviewed working tree at `6208fdb`. Only `web/tests/evals/templates.test.ts` (with `eval/templates/`) is untracked |
| Input and scope guards (T-011, in review) | `web/lib/guards/`, with SPEC-008's extra personal words (`9229655`) |
| PubMed query rules, client and parser (T-012, in review) | `web/lib/pubmed/`. First query capped at 6 terms (SPEC-007, `2494ef0`); 15 s limit and 1 s retry backoff (SPEC-005, `d690d7d`); `tool=papergraph-lite` with no email or key (SPEC-004) |
| Evidence, highlights, metrics and study type (T-013, in review) | `web/lib/evidence/`. Duplicate `n` within a sentence is dropped (DECISION-DEDUP-N-20261202) |
| Results screen, graph and citation counts (T-014, in review) | `web/components/results/`, `web/lib/graph.ts`, `web/lib/icite.ts`, and since `7fc5db7` the home page `web/app/page.tsx` that renders them |
| Diagnostics and privacy notice (T-015, in review) | `web/lib/diagnostics.ts` and the notice components (`e069d7d`) |
| Scoring scripts (T-016, in review) | `score:search` and `score:metrics` with `tsx` 4.23.15 (DECISION-TS-RUNNER-20261202), `eval/schema.md`. In the sandbox they need `node --import tsx` (ISSUE-011) |
| M1 gold data (T-010, in progress) | `eval/questions.json`: 10 questions by Max (`757b9bf`). `eval/metric_labels.json`: 30 abstracts (`12354ca`, `dc8d676`). `eval/relevance.json`: not yet |
| `check:css` | Fixed in `a3d245c`: Tailwind no longer scans `scripts/`, `tests/` or `e2e/`, and the check requires only classes the pages use. Its regression test is committed and runs on CI (ISSUE-012, resolved) |
| `make check-committed` | Runs lint, typecheck, unit tests and pytest on the committed tree and lists uncommitted files (`8b74647`, extended in `cf2e90e`). It doesn't run the build or browser tests |
| Fast checks | Re-run at 17:12 on the working tree: unit tests 448 of 448 (17 files), typecheck and lint clean, pytest 93 passed |
| Summary hub and traceability matrix | `make summary` builds both (SPEC-003) |
| Issue log | 12 entries in `00_LOGS/`: 3 resolved, 9 at `workaround` |
| Cited answer, ranking model, OMOP file, admin | Not built (M2 to M4) |

## How Far We've Come

- **Committed since the last status (2026-12-02 21:23, at `8b74647`):** 4 commits.
  - `a3d245c`: the `check:css` fix with its regression test and ISSUE-012.
  - `7fc5db7`: the reviewed search page, the network test, SPEC-006 and ISSUE-011, which closes the gap that had made the committed home page the M0 shell.
  - `cf2e90e`: `make check-committed` now also runs pytest and lists every uncommitted file.
  - `6208fdb`: the 2026-12-02 progress-sync records.
- **Fixed since the last status's problem list:**
  - Problem 1: the committed home page is now the reviewed search page.
  - Problem 5: SPEC-006 is committed.
  - `check:css` is fixed.
- **Decisions since the last status:** DECISION-CHECKCSS-FIX-20261203, Max's "just fix it". It replaces DECISION-CHECKCSS-SELF-20261202.
- **Found:** the M1 browser tests fail on CI even with the full tree committed. That is the first CI run of these tests against the complete M1 code.

## What Isn't Built Yet

- **Before the M1 gate:**
  1. Read the failing browser test from run 47214345590 and fix it.
  2. Get CI green, including the deploy-artifact step.
  3. Run plan Task 11 Step 5 on Max's Mac, with Max's relevance ratings going into `eval/relevance.json`.
  4. Try three live questions and run the secret scan.
  5. Max decides the test-first gaps (Tasks 1, 2 and 11) and the "Types I and II" false refusal.
- **Still uncommitted:** `eval/templates/` with `web/tests/evals/templates.test.ts`, and the `.gitignore` line for `web/next-env.d.ts` (DECISION-NEXTENV-20261201). CI doesn't depend on either.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Deployment:** `PAGES_ENABLED` is off. Turning it on follows the M1 gate and a secret scan.

## Tracker Problems to Fix

1. **CI is red at the browser tests on `7fc5db7` and `6208fdb`.** The tracker shows T-014 and T-015 in review with no CI evidence, so it doesn't reflect that their browser tests fail. The failing test is unknown until the log is read (`gh run view 47214345590 --log-failed` in Max's terminal).
2. **READY, T-010:** the tracker's evidence for it (`eval/questions.json` and a commit link) holds, but the task isn't finished: the relevance ratings come after `score:search`. Its evidence entries should name all three gold files, so READY means done.
3. **READY, T-011:** its evidence holds, and it stays in `review` until Max reviews it at the M1 gate. Only Max can say it's done.
4. **STALE NOTE, T-012 to T-016:** all in `review` with no evidence entries, although their code is committed. They can't turn green after Max's review without evidence.
5. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The browser tests can't run in the sandbox, and no agent has seen them pass on M1 code. Their results come only from CI or Max's terminal.
- No scoring run has happened, so no M1 threshold has been measured.
- `make check-committed` covers lint, typecheck, unit tests and pytest, not the production build or the browser tests.
- The Turbopack build can't run in the sandbox (ISSUE-001); CI's build step passes.
- 9 of the 12 issue-log entries are still at `workaround`.

## Next Steps

1. **Max:** run `gh run view 47214345590 -R datagodzilla/papergraph-lite --log-failed` (or `npx playwright test` in `web/`) and paste the failing test to the build session.
2. **Build session:** diagnose that failure, fix it test-first, and give Max one commit. Then confirm CI green.
3. **Max:** run plan Task 11 Step 5 in your terminal (`score:search`, rate the top 5 papers into `eval/relevance.json`, run again on the saved PMIDs, then `score:metrics`), and commit the results.
4. **Project-tracker agent:** add commit evidence to T-012 to T-016, and name all three gold files in T-010's evidence.
5. **Max:** review T-010 to T-016 and decide the M1 gate.
