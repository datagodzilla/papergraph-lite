# PaperGraph Lite: Project Status
*Created: 2026-12-01 20:15 EST*

**Bottom line:** **M0 Foundation is signed off, and M1 Live search has started: its first task, the input and scope guards (T-011), is waiting for Max's review.** Max signed off M0.G at 19:53 EST (`### GATE-M0 signed off` in `decisions.md`). The tracker is GREEN at 18.8% (9 of 48 points, 6 of 26 tasks, 1 of 5 gates); T-011 earns its 2 points only when it is done. The fast checks pass when re-run at 20:21: 121 of 121 unit tests (74 of them the new guard tests), typecheck and lint, and 88 Python tests. The M0 close-out records, the `npm audit fix` lockfile, the summary-hub port (SPEC-003) and the guard code are not committed yet. Nothing is deployed, and CI has never run on GitHub because there is no repository yet.

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](00_IMAGES/milestones_12012026.png)

*Figure 1. The pointer marks M1, the current milestone, because M0 is signed off. M0 is at 100% (9 of 9 points). M1 is at 0 of 16 points, M2 at 0 of 11, M3 at 0 of 7 and M4 at 0 of 5. T-011 is in review and earns no points until it is done. Points come from `00_PROJECT_TRACKER/tasks.yaml`.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-01.

| Module | Goal | Exit gate | State (2026-12-01) |
| -- | -- | -- | -- |
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, `decisions.md` GATE-M0). Open after sign-off: SPEC-002 D10 pins, test-first gaps in Tasks 1 and 2, `check:css`, `web/next-env.d.ts` in `.gitignore`, the AC2 `LANGSMITH` scan before Task 9. CI not run on GitHub |
| **M1 Live search** | Search, cards, highlights, metrics, table and diagnostics: the first working app (T-010 to T-016) | M1 thresholds in SPEC-001 §6, AC3 to AC10. Then Max decides on the first public release | **In progress, 0 of 16 points: T-011 (guards) is in review after passing its agent reviews; the rest is to do. Gate not run** |
| M2 Cited answer | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | M2 thresholds in SPEC-001 §6, AC11 to AC14 | Not run |
| M3 Better ranking and concepts | MedCPT experiment and OMOP file (T-030 to T-032) | MedCPT switch decided from the results. OMOP file published only after the licence decision. AC15 and AC16 | Not run |
| M4 Admin | `/admin` page, live search evals and deploy history (T-040, T-041) | AC17 and AC18, and the privacy notice checked against the site's real requests | Not run |

A gate is a milestone's "done when" from SPEC-001 §7. A gate task (`M0.G` to `M4.G`) in `tasks.yaml` carries it, and the project has no `reports/gates/` folder. Only Max's `### GATE-M<n> signed off` line in `00_PROJECT_TRACKER/decisions.md` passes a gate. The next milestone can't close before it. The goals and gates are restated from SPEC-001 §6 and §7, and the State column is a snapshot.

**Current milestone, M1:** its gate hasn't been run. The plan builds it in Tasks 4 to 11: guards, query rules, the PubMed client and parser, highlights, metrics, the results screen, diagnostics, and the scoring scripts. The gate needs two things only Max can supply: 10 new questions, and labels for 30 abstracts (T-010). SPEC-004, accepted today, adds R25 and AC19 to AC21 to Tasks 6 and 10.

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

**M0 is signed off, and M1 has started with T-011 in review. The sign-off records, the hub port and the guard code are waiting to be committed.**

- **Tracker:** GREEN. 18.8% of points (9 of 48), 6 of 26 tasks, 1 in review (T-011), 0 blocked. 1 of 5 gates passed (M0).
- **Evidence:** the refresh at 20:14 found 0 READY tasks. It also found 4 DRIFT tasks (T-001, T-003, T-004 and M0.G), which are false alarms: see Tracker Problems to Fix. The other session moved T-011 to `review` at 20:20, after that refresh.
- **Forecast:** not reliable. It says 2026-12-01 with 39 points left, because baseline v1 is only proposed and has no finish date.
- **This status describes:** `0f03166` (2026-12-01 20:17), plus the uncommitted work listed under How Far We've Come. The sync started at `151b94f`. `0f03166` adds only a draft OHDSI forum question about publishing the OMOP file.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.
- **Why it matters:** Dana, a clinical data scientist, reviews evidence before planning a study. The app shows her which papers match her question and what they found, with every claim traced to a sentence in an abstract. It needs no server, no paid API and no keys.
- **Inputs:** live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`. Tests and fixtures are synthetic (SPEC-002 D7). The app uses no patient data.
- **Outputs:** a static Next.js site under `/papergraph-lite/`, with ranked article cards, a comparison table and an opt-in short answer that cites PMIDs. Later milestones add a MeSH-to-OMOP file (standard `concept_id` values) and an `/admin` page.
- **How it gets built:** spec first, then failing tests, then code, in build mode. Claude Code agents work one task at a time with a review after each (superpowers subagent-driven development). One fixed LangGraph.js graph runs in the browser, and WebLLM only writes the answer from sentences chosen for it.
- **Who decides:** Max accepts specs, approves plans and deletions, signs off every gate, and runs every git command. Agents never commit, push, deploy, lower a threshold or weaken a test.
- **Who uses the result:** visitors to the public demo, and Max's portfolio as a worked example of browser-side RAG with checks.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, and answers with no retrieved evidence.

## What Works Today

| Capability | Current state |
| -- | -- |
| Static site shell | Next.js 16.4.6 static export with the CSP tag moved before anything loads. `allowedFetch` is limited to NCBI and iCite. 16 unit tests pass. The 5 browser tests last read "passed" at 19:34 |
| CI | `.github/workflows/ci.yml` has `python` and `web` jobs and a deploy job limited to `main` and `PAGES_ENABLED`. Actions are pinned to commit hashes. 31 workflow tests pass. Never run on GitHub |
| Input and scope guards (T-011, in review) | `web/lib/guards/` with 74 tests. They pass, and Max hasn't reviewed them. The end-to-end AC9 check (no requests) comes with the UI wiring |
| Fast checks | Re-run at 20:21: `npm --prefix web test` 121 of 121 (5 files), typecheck and lint clean. `.venv/bin/python -m pytest -q` 88 passed at 20:14 (Python 3.14.7) |
| Summary hub and traceability matrix | `make summary` builds both from the records (SPEC-003, ported from `_TEMPLATE`). The Python tests cover them. Uncommitted |
| Issue log | 9 entries in `00_LOGS/`, all at `workaround` |
| Search, answers, ranking, admin | Not built |

## How Far We've Come

- **M0 signed off:** Max, 2026-12-01 19:53 EST, "M0.G signed off." The evidence was: three plan tasks passed agent review after one fix round each, unit tests 47 of 47, typecheck and lint, the webpack build and CSP move, the issue-log test 5 of 5, and `.last-run.json` "passed". Max's own check output wasn't pasted, so it isn't evidence here.
- **Decisions since the last status (19:03):**
  - SPEC-003 accepted: port the hub generator to `_TEMPLATE`, then adopt it here. The port exists in `_TEMPLATE`.
  - SPEC-003 D2(c): three matrix rules accepted.
  - SPEC-004 accepted: E-utilities requests send `tool=papergraph-lite` and no email or key, and every page carries a data notice.
  - DECISION-AUDIT-20261201 was carried out: the lockfile now has `cross-spawn` 7.1.2. The audit couldn't be re-run in the sandbox.
- **Committed since the last status:** `151b94f`, with the OMOP-file and repository licence briefs and SPEC-004. `0f03166` adds a draft OHDSI forum question on publishing the OMOP file.
- **M1 started:** plan Task 4 (T-011, input and scope guards) passed its agent reviews and is in review for Max. It includes ruling R14: only survival and prognos* need a personal word.
- **Uncommitted:** `tasks.yaml` and `decisions.md` (the M0 sign-off, T-011's review), `web/package-lock.json` (audit fix), `requirements-dev.txt` (PyYAML and markdown-it-py for the hub), `Makefile`, `scripts/`, the hub tests and fixtures, SPEC-003, ISSUE-009, `web/next-env.d.ts`, `web/lib/guards/` and `web/tests/guards/`.

## What Isn't Built Yet

- **The rest of M1:** query rules, the PubMed client and parser, highlights, metrics, the results screen, diagnostics, and the scoring scripts. T-010 (questions and labels) is Max's, and the M1 gate depends on it.
- **M2 to M4:** the browser model, answer checks, graph, LangSmith evals, MedCPT, the OMOP file and `/admin`. T-020 (model choice) and T-031 (OMOP licence) need Max's decisions. The licence brief for T-031 is written.
- **The public repository and deployment:** Max creates the repository, pushes, and sets `PAGES_ENABLED`. This follows the M1 gate and a secret scan.

## Tracker Problems to Fix

1. **DRIFT on T-001, T-003, T-004 and M0.G (false alarms):** their evidence reads `GATE-M0 signed off 2026-12-01`, but `decisions.md` has `### GATE-M0 signed off` with the date on the next line. The tracker looks for the exact text, so the check fails even though the sign-off is recorded. The fix is a `tasks.yaml` evidence change through the project-tracker agent, with Max's OK. Until then every refresh shows 4 DRIFT.
2. **T-011 is in `review` with no evidence entries:** its note cites 74 guard tests and 121 of 121 unit tests, which this sync confirmed at 20:21. Neither is recorded as evidence, and the code isn't committed.
3. **The forecast isn't meaningful:** baseline v1 is `proposed` with no finish date.
4. **Earlier records out of date:** the 19:03 status file and the README Status still say work is stopped at the M0 gate. `RESTART_GUIDE_12012026.md` is still linked from the README as "Start here".

## Known Limits

- CI has never run on GitHub, and pytest hasn't run on Python 3.11 (CI's version). The local `.venv` is Python 3.14.7.
- The default (Turbopack) build has only a workaround (ISSUE-001). The browser-test result comes from `.last-run.json`, not from output Max pasted.
- `npm audit` couldn't be re-run after the fix, because the sandbox blocks the registry. The fix's effect is checked only by the `cross-spawn` version in the lockfile.
- `check:css` can pass on the text of its own script.
- The 9 issue-log entries are workarounds, and none is resolved.

## Next Steps

1. **Max:** commit the M0 close-out work (sign-off records, audit-fix lockfile, the hub port with its tests and SPEC-003, and ISSUE-009). The guard code (T-011) should go in a separate M1 commit after Max reviews it.
2. **Fix the DRIFT evidence text** through the project-tracker agent, with Max's OK. Then refresh the tracker.
3. **Max:** decide the SPEC-002 D10 pins (`@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1, `@types/node` `^22`).
4. **Max:** review T-011, the input and scope guards. Then Task 5, the query rules, follows.
5. **Max:** write the 10 questions and label 30 abstracts (T-010) so the M1 gate can be scored.
