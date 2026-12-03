# PaperGraph Lite: Project Status
*Created: 2026-12-01 21:07 EST*

**Bottom line:** **M1 Live search is well under way: plan Tasks 4 to 8 passed their agent reviews and are committed (T-011, T-012 and T-013, all in review for Max), and Task 9 is next.** The tracker is still GREEN at 18.8% (9 of 48 points, 6 of 26 tasks, 1 of 5 gates), because tasks in review earn no points until Max reviews them at the M1 gate. This status describes `62d337c` (2026-12-01 21:03). The unit suite has 292 of 294 tests passing. The 2 failures come from a new, uncommitted regression test for `check:css`, which is a deliberate red step whose fix Max is writing. Typecheck, lint and the 88 Python tests pass. The repository is on GitHub and CI has run there, but the site isn't deployed.

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12012026_2057.png)

*Figure 1. The pointer marks M1, the current milestone. M0 is at 100% (9 of 9 points). M1 shows 0 of 16 points: its three tasks in review earn their 8 points only when Max marks them done. M2 is at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-01.

| Module | Goal | Exit gate | State (2026-12-01) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Of its open items, the D10 pins and `web/next-env.d.ts` are now settled. Still open: the test-first gaps in Tasks 1 and 2, and `check:css` (fix in progress) |
| **M1 Live search** | Search, cards, highlights, metrics, table and diagnostics: the first working app (T-010 to T-016) | M1 thresholds in SPEC-001 §6, AC3 to AC10. Then Max decides on the first public release | **In progress, 0 of 16 points: T-011, T-012 and T-013 are in review (plan Tasks 4 to 8 committed); T-010 and T-014 to T-016 are to do. Gate not run** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7. A gate task (`M0.G` to `M4.G`) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate, and the next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7, and the State column is a snapshot.

**Current milestone, M1:** its gate hasn't been run. Plan Tasks 4 to 8 are committed: guards (`d1958c6`), query rules (`22a11bc`), the PubMed client and parser (`58ac128`), evidence sentences and highlights (`8ddf90e`), and metrics and study type (`62d337c`). Task 9 (graph, results screen and citation counts) comes next, and two specs accepted today change it: SPEC-005 (a 15 s request time limit and 1 s retry backoff) and SPEC-006 (ship LangGraph without LangSmith's client, and scan the site for real keys). The gate also needs Max's 10 questions and labels for 30 abstracts (T-010).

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

**M1 is half built in code and committed through Task 8, but no M1 task is done in the tracker yet.**

- **Tracker:** GREEN. 18.8% of points (9 of 48), 6 of 26 tasks done, 3 in review (T-011, T-012, T-013), 0 blocked. 1 of 5 gates passed (M0).
- **Evidence:** the refresh at 21:06 found 0 DRIFT (the 4 false alarms from 20:14 are fixed) and 1 READY task, T-011. See Tracker Problems to Fix.
- **Forecast:** not reliable. It says 2026-12-01 with 39 points left, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `62d337c` (2026-12-01 21:03), plus the uncommitted work listed under How Far We've Come. The sync started at `b004c08`, and another session committed SPEC-005 and plan Tasks 5 to 8 while it ran.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows her which papers match her question and what they found, with every claim traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Tests and fixtures are synthetic (SPEC-002 D7). The app uses no patient data.
- **Outputs:** a static Next.js site under `/papergraph-lite/`, with ranked article cards, a comparison table and an opt-in short answer that cites PMIDs. Later milestones add a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents work one plan task at a time with an agent review after each (superpowers subagent-driven development). One fixed LangGraph.js graph runs in the browser, and WebLLM only writes the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans and deletions, signs off every gate, and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side RAG with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Static site shell | Next.js static export with the CSP tag moved before anything loads. `allowedFetch` is limited to NCBI and iCite |
| CI | `.github/workflows/ci.yml` with `python`, `web` and a `main`-only deploy job that stays off until `PAGES_ENABLED` is set. Passed on GitHub at `d1958c6` (run 46788038671), which also ran the default build (ISSUE-001 resolved). Later pushes not checked in this sync |
| Input and scope guards (T-011, in review) | `web/lib/guards/` with 74 tests, committed in `d1958c6` |
| PubMed query rules, client and parser (T-012, in review) | `web/lib/pubmed/`, committed in `22a11bc` and `58ac128`. Sends `tool=papergraph-lite` with no email or key (SPEC-004). The AC20 browser check isn't run on a fresh build yet |
| Evidence, highlights, metrics and study type (T-013, in review) | `web/lib/evidence/`, committed in `8ddf90e` and `62d337c` |
| Fast checks | Re-run at 21:06: `npm --prefix web test` 292 of 294 (the 2 failures are the uncommitted `check-css.test.ts`), typecheck and lint clean, `.venv/bin/python -m pytest -q` 88 passed |
| Summary hub and traceability matrix | `make summary` builds both (SPEC-003). The Build workflow tab reads MISSING, because template row V2-12 isn't in this project |
| Issue log | 10 entries in `00_LOGS/`: 2 resolved (ISSUE-001, ISSUE-010), 8 at `workaround` |
| Results screen, graph, answers, ranking, admin | Not built |

## How Far We've Come

- **M0 signed off:** Max, 2026-12-01 19:53 EST, "M0.G signed off."
- **Committed since the last status (20:13, at `0f03166`):** 12 commits, `6fbe7f5` to `62d337c`. They add the Apache-2.0 licence and NOTICE, the `npm audit fix` lockfile, the summary hub (SPEC-003), the M0 sign-off records, the guards (T-011), the licence decision and lessons pairs, SPEC-005, and plan Tasks 5 to 8.
- **Decisions since the last status:**
  - DECISION-LICENCE-20261201: the repository is licensed Apache-2.0.
  - APPROVAL-D10-PINS-20261201: Max accepted all four SPEC-002 D10 pins (`@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1, `@types/node` `^22`). Uncommitted.
  - DECISION-NEXTENV-20261201: `web/next-env.d.ts` goes in `.gitignore`. Uncommitted.
  - SPEC-005 accepted by Max (ACCEPT-SPEC-005-20261201, per its header) and committed in `15b1c81`.
  - SPEC-006 accepted by Max (per its header), still untracked.
- **Plan Tasks 4 to 8:** each passed its agent reviews. Tasks 4 and 8 needed one fix round; Tasks 5, 6 and 7 passed their first review (build ledger).
- **Issues closed:** ISSUE-001 resolved with CI's default build, ISSUE-010 resolved with a fixed fake clock.
- **Uncommitted:** `.gitignore`, the tracker records (`tasks.yaml`, `decisions.md`, `tracker.md`, `dashboard.html`, `snapshots.csv`), `web/lib/pubmed/client.ts`, SPEC-006, `eval/templates/` and `web/tests/evals/` (T-010 templates), `web/tests/check-css.test.ts`, and this sync's files.

## What Isn't Built Yet

- **The rest of M1:** Task 9 (graph, results screen and citation counts, with SPEC-005's time limit and SPEC-006's bundler settings), Task 10 (diagnostics and the privacy notice) and Task 11 (scoring scripts). The M1 gate also needs T-010, Max's 10 questions and 30 labelled abstracts; its templates exist but are uncommitted.
- **M2 to M4:** the browser model, answer checks, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions.
- **Deployment:** the repository exists on GitHub, but `PAGES_ENABLED` is off. Turning it on follows the M1 gate and a secret scan.

## Tracker Problems to Fix

1. **READY, T-011:** its evidence (CI run 46788038671) holds, but it stays in `review` because its note waits for Max's review at the M1 gate. Only Max can say it's done, and then the project-tracker agent records it.
2. **STALE NOTE, T-012 and T-013:** both are in `review` with no evidence entries, although their code is committed (`22a11bc`, `58ac128`, `8ddf90e`, `62d337c`). Without evidence, they can't turn green even after Max's review.
3. **STALE NOTE, T-013:** its note cites 279 of 279 unit tests. The suite now runs 294 tests, with 292 passing.
4. **Decision log missing two specs:** SPEC-005 and SPEC-006 both say Max accepted them, but `decisions.md` has no row for either. Every other accepted spec has one.
5. **Records still say there's no repository:** the README Status and the project documentation say Max still has to create the repository, but it exists and CI has run there.
6. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.

## Known Limits

- The unit suite is red locally until the `check:css` fix lands (2 failing tests, uncommitted). CI is unaffected, because the test isn't committed.
- The browser tests last read "passed" at 19:34. The AC20 network check hasn't run on a fresh build.
- Only the CI run at `d1958c6` was checked. The runs for `15b1c81` and the Task 5 to 8 commits weren't checked in this sync.
- SPEC-006 exists because a test build found `LANGSMITH` text in the built site (controller ruling R2). Until Task 9 applies it, AC2's scan is still open.
- `npm audit` couldn't be re-run in the sandbox. 8 of the 10 issue-log entries are still at workaround.

## Next Steps

1. **Max:** finish the `check:css` fix (`web/scripts/check-css.mjs` and `web/app/globals.css`) so the unit suite is green, then commit it with its test.
2. **Max:** commit the tracker and decision records, SPEC-006, the T-010 templates and `web/lib/pubmed/client.ts`. Add `decisions.md` rows for SPEC-005 and SPEC-006.
3. **Max:** say whether T-011 is done. Have the project-tracker agent add commit evidence to T-012 and T-013.
4. **Build session:** plan Task 9 under SPEC-005 and SPEC-006, then Tasks 10 and 11.
5. **Max:** write the 10 questions and label 30 abstracts (T-010) so the M1 gate can be scored.
