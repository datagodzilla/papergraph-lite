# PaperGraph Lite: Project Status
*Created: 2026-12-14 20:40 EST*

**Bottom line:** **M5 has started: Max accepted SPEC-031 (metrics from model labels) on 2026-12-14, and plan Tasks 1 to 4 are committed, with Task 5 under way in another session.** The tracker reads 90.4% (75 of 83 points), 42 of 49 tasks, with gates M0 to M4 passed. The percent fell from 97.4% because the six new M5 tasks (T-055 to T-060) added 6 points; nothing went backwards. The fourth metric test set's PMID list is frozen (`a6ae418`), and its blind labels are still owed. SPEC-032 (a prose summary by the model) closed without being built after its offline replay failed. ISSUE-028 is resolved. ISSUE-027 was reopened at 20:41 EST (`a665440`, committed during this sync): no weekly run has ever uploaded to LangSmith from CI, because the key was saved as an Actions variable, not a secret. Local `main` is at `d83ba10`, one commit ahead of GitHub (`2b91d24`).

![Vertical milestone line, 90.4% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 0%.](00_IMAGES/milestones_12142026_2040.png)

*Figure 1. The pointer is set to M5, where the work now is: SPEC-031's plan Tasks 1 to 4 are committed, but none of M5's 8 points (T-019, T-055 to T-060) is recorded done yet, so it shows 0%. Points come from `00_PROJECT_TRACKER/tasks.yaml` as refreshed at 20:39 EST on 2026-12-14.*

**Modules and exit gates:** each module's goal, exit gate and state on 2026-12-14.

| Module | Goal | Exit gate | State (2026-12-14 20:40) |
|---|---|---|---|
| **M0 Foundation** | Static site shell, test setup and CI workflows (T-000 to T-004) | AC1 and AC2. CI's commands pass on Max's Mac | Signed off 2026-12-01 (Max, GATE-M0) |
| **M1 Live search** | Search, cards, highlights, criteria, table and diagnostics, published with metrics off (T-010 to T-016, T-018, T-024) | At least 8 of 10 questions with a relevant paper in the top 5 (SPEC-001 §6), and AC3 to AC6 and AC8 to AC10 with metrics off (SPEC-011 D1) | Signed off 2026-12-04 (Max, GATE-M1), search 9 of 10; 10 of 10 on the SPEC-024 search (`c58586d`) |
| **M2 Cited answer** | WebLLM model test, graph, checks and LangSmith evals (T-020 to T-023) | Every answer shown passes all checks, at least 7 of 10 questions answered on two live runs, and Max finds no unsupported claims. AC11 to AC14 | Signed off 2026-12-11 (Max, SIGNOFF-M2-20261211). The public answer is its own decision (SPEC-019 D1) |
| **M3 Better ranking and concepts** | MedCPT experiment and OMOP file (T-030 to T-032), then the WebGPU retry (T-042 to T-052, SPEC-027) | MedCPT switch decided from the results; OMOP file published only after the licence decision; AC15 and AC16. Retry: nDCG@10 at least 0.05 above PubMed's order and a median of at most 15 s for 50 papers (SPEC-027 D6) | Signed off 2026-12-12 (Max, SIGNOFF-M3-20261212). SPEC-027 retry passed 2026-12-13 (+0.090, 10.7 s); switch stays off |
| **M4 Admin** | `/admin` page from committed results, weekly live search evals and deploy history (T-040, T-041, T-053; SPEC-029), plus SPEC-030 (T-054) | AC17 and AC18 pass, and the privacy notice matches the site's real requests | Signed off 2026-12-13 12:58 EST (Max, SIGNOFF-M4-20261213). All tasks done (`e1effa9`) |
| **M5 Metrics (new approach)** | Metric extraction good enough to show, through SPEC-031: code lists every number, the model labels it, code checks every label (T-019, T-055 to T-060) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh set frozen before any rule change and labelled blind by Max (SPEC-013 D5, SPEC-031 D6 and D7) | **In progress, gate not run. SPEC-031 accepted 2026-12-14 19:29 EST (ACCEPT-SPEC-031-20261214). Plan Tasks 1 to 4 committed (`687102b`, `6cade92`, `4c2e266`, `d83ba10`); Task 5 under way, uncommitted. Test set 4 PMID list frozen 20:03 EST (`a6ae418`); blind labels not yet written** |

A gate is a milestone's "done when" from SPEC-001 §7, as changed by SPEC-011, SPEC-013, SPEC-029 and SPEC-031. In `tasks.yaml` a gate task carries it (`M0.G` to `M4.G`, and T-019 for metrics); the project has no `reports/gates/` folder. A gate passes only when Max signs it off in `00_PROJECT_TRACKER/decisions.md`, and a failed gate stays open. The State column is a snapshot; `decisions.md` is the source of truth.

**Current module:** M5. The build follows `docs/superpowers/plans/M5_BUILD_PLAN_12142026.md` (8 tasks) through subagent-driven development in another session, with its ledger in `.superpowers/sdd/M5_BUILD_PLAN_12142026/progress.md`. Tasks 1 to 4 are committed: the development-PMID exclusion pin and the M5 tasks (`687102b`), candidate listing (`6cade92`, D1), the closed-choice label request and its parser (`4c2e266`, D2), and labelling one paper with a check on every label (`d83ba10`, D3 and D9). Task 5 (metrics on the visible page, from the model only) is being implemented now; its changes to `web/lib/config.ts`, `web/scripts/build-metrics-on.mjs` and two test files are uncommitted. No gate run is pending: the gate run is plan Task 8 (T-060, then T-019), after the development runs and Max's blind labels.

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

**Five of six gates have passed; M5 is being built on SPEC-031, with half of its plan's tasks committed and none of its tracker tasks recorded done yet.**

- **Tracker:** AMBER, because T-019 is blocked and baseline v1 is still `proposed`.
  - 90.4% of points (75 of 83) and 42 of 49 tasks done; 0 in progress, 1 blocked (T-019).
  - 5 of 6 gates passed (M0, M1, M2, M3, M4).
  - Left: M5, 8 points (T-019, 2 points; T-055 to T-060, 1 point each).
- **Evidence:** 0 DRIFT, 0 READY, 42 checks pass, 1 pending (T-019).
- **Forecast:** the tool prints 2026-12-13, but it isn't meaningful: baseline v1 has no finish date.
- **This status describes:** `d83ba10`, plan Task 4. GitHub's `main` is at `2b91d24` (from `origin/main` in the local clone, not re-fetched), so `d83ba10` isn't pushed yet.
- **CI and deploy:** not checked in this run. The sandbox couldn't reach the GitHub Actions API (certificate check failed), so runs since `de64c79` aren't recorded here.
- **Checks run at `d83ba10`** (`check_committed.sh`, a clean copy of HEAD, 20:39 EST):
  - vitest: 1,584 of 1,584 passed in 73 files;
  - `tsc --noEmit` and eslint: clean;
  - pytest: 152 passed, 5 skipped, 1 deselected.
- **Working tree:** two sets of uncommitted changes. This session's documentation edits: `README.md`, the architecture spec, Figure 3, the three `marketing/blog/` files and one word in the 18:41 status. The M5 session's Task 5 work: `web/lib/config.ts`, `web/scripts/build-metrics-on.mjs`, `web/tests/config.test.ts` and the untracked `web/tests/answer/shared-model.test.ts`. Also untracked: `eval/results/score-search-2026-12-13T23-03-38Z.json`.

## What the Project Is For

- **End goal:** a browser-only app that searches PubMed live for a research question. It shows the best-matched articles with highlighted evidence, and it can add a short cited answer made of sentences quoted from those articles.
- **Why it matters:** a user reviewing evidence before planning a study sees which papers match the question and can trace every value to a sentence in an abstract, with no server, no paid API and no keys on the site.
- **Inputs:**
  - Live public PubMed (NCBI E-utilities) and NIH iCite, called from the visitor's browser and allowlisted in `web/lib/config.ts`.
  - The answer and MedCPT models load only in test and eval builds.
  - Tests and fixtures are synthetic (SPEC-002 D7). There is no patient data.
- **Outputs:**
  - A static Next.js site at https://datagodzilla.github.io/papergraph-lite/ with ranked article cards in pages of 10, citation counts, scroll buttons, three example questions, study-type labels, a comparison table, local diagnostics, a privacy notice and the `/admin` page.
  - `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` are all `false`, so abstract metrics, the answer and MedCPT ranking don't appear on the public site.
- **How it gets built:**
  - Spec first, then failing tests, then code.
  - Each task gets a fresh reviewer, and each milestone or fix wave gets a whole-branch review.
  - One fixed LangGraph.js graph runs in the browser. Code builds the query, filters the evidence and writes the summary from fixed templates. WebLLM only picks which of the offered sentences to quote. Under SPEC-031, it will also label numbers that code has already found, and code checks every label.
- **Who decides:**
  - Max accepts specs, signs off every gate, labels gold data, reviews answers, decides releases, runs every git command and controls deploys.
  - Agents never push, deploy, lower a threshold or weaken a test. Hooks block agent pushes and merges (SPEC-028).
- **Who uses the result:** visitors to the public demo, readers of the README and the two blog posts, presenters using the user manual and the marketing kit, and Max's portfolio.
- **Out of scope:** clinical decisions, patient data, MIMIC or other credentialed data, storing or redistributing article text, publishing SNOMED-derived mappings without a licence, and answers without retrieved evidence.

## What Works Today

| Capability | Current state |
|---|---|
| Public site | The SPEC-024 search with SPEC-030's pages of 10, scroll buttons and example questions, and iCite citation counts. Abstract metrics, answer and MedCPT are hidden. Last deploy not re-checked in this run |
| Search (SPEC-024) | Up to 3 queries from the question's topic phrases. The M1 search check scored 10 of 10 (`c58586d`) |
| Cited answer (SPEC-023, SPEC-024, SPEC-030) | Passed its gate (10 and 9 of 10 answered, 0 of 35 quotes unsupported), with scores and a summary written by code. Off on the public site |
| MedCPT ranking on WebGPU (SPEC-027) | Passed in the eval build: nDCG@10 0.896 against 0.806, median 10.7 s for 50 papers. Load budget 300 s. Not on the public site |
| Weekly search eval (SPEC-029) | `search-eval.yml`, Mondays 06:00 UTC or by hand. Run 2 (49176218032) is rated and re-scored (`79ccb77`). Since `57bba6d` a skipped LangSmith upload prints a warning on the run (SPEC-029 A1). No run has uploaded from CI yet: ISSUE-027 is open again (`a665440`) |
| Pages deploy | Since `061e0fb` deploys queue instead of failing when two pushes land close together (ISSUE-028) |
| `/admin` page (SPEC-029) | A static page from committed results: search, answers, rank and metrics sections, the checks text, deploy history and a public-page notice |
| Pre-push check | `check_committed.sh` passes at `d83ba10` |
| M5 metrics building blocks (SPEC-031 D1 to D3, D9) | Code lists every number in a sentence as a candidate; a closed-choice label request and its parser; labelling one paper's candidates with a check on every label. Unit-tested on synthetic fixtures; not wired to the page and not run against a live model yet |
| Issue log | 28 entries: 14 resolved, 13 at `workaround`, 1 open (ISSUE-027, reopened in `a665440` after this status's HEAD) |
| Metrics on the page | Not built (M5 plan Task 5, in progress) |

## How Far We've Come

- **Decided by Max since the 18:41 status** (`decisions.md`):
  - 2026-12-13 18:53 EST: SPEC-029 amendment A1 ("Warn, stay green"); SPEC-017 closed; SPEC-028's three open questions settled as the hooks work now.
  - 2026-12-14 19:29 EST: SPEC-031 accepted as M5's new approach, with the M5 build plan.
  - 2026-12-14 19:32 EST: SPEC-032 accepted for an offline replay, then closed the same evening, "stop here and keep the code summary" (Option D), after the replay failed.
  - 2026-12-14 20:03 EST: the fourth metric test set's PMID list frozen (SPEC-031 D6).
- **Committed since `e1effa9`:** 13 commits, the last 12 after the 18:41 status. The main ones:
  - `57bba6d`: the upload warning (it marked ISSUE-027 resolved; `a665440` reopened it), SPEC-017 closed, SPEC-028 settled, and the ISSUE-022 and ISSUE-025 hashes. This clears four of the 18:41 status's five tracker problems.
  - `79ccb77`: weekly run 2 rated and re-scored; `4e8366f`: SPEC-030's "What I learned", in Max's words.
  - `710f414`: blog drafts and links to the two live PubIntelligence posts.
  - `e953205`, `687102b`, `6cade92`, `a6ae418`, `4c2e266`, `d83ba10`: SPEC-031 accepted and plan Tasks 1 to 4.
  - `061e0fb`: the deploy queue fix (ISSUE-028); `2b91d24`: SPEC-032 closed.
- **Documentation, uncommitted:** this session restructured `README.md` (no spec numbers, no fictional user, a section on the name and one on MeSH), corrected iCite to live in the architecture spec, regenerated Figure 3 (all four archify checks passed, the browser check run by Max), and removed the fictional user from both blog posts and their published copies in the blog repo.

## What Isn't Built Yet

- **M5 plan Tasks 5 to 8:** metrics on the visible page from the model only (Task 5, in progress), the live metric run and `score:metrics --found` (Task 6), development runs and the timeout amendment (Task 7), and the review and the one gate run (Task 8: T-060, then T-019). The M5 session owns Tasks 5 to 7; Task 8's gate needs Max.
- **Blind labels for test set 4:** `eval/metric_labels_test4.json` doesn't exist yet. Max labels it blind before the gate run (T-058, plan Task 1 Step 5).
- **Shipping MedCPT and the public answer:** each is its own decision, at Max's choice.
- **Pushes:** `d83ba10` isn't on GitHub, and the blog repo's two edited posts need Max's commit and push to go live.

## Tracker Problems to Fix

1. **STALE NOTE, T-055:** it is `todo` with no evidence, but plan Tasks 2 to 4, which it covers, are committed (`6cade92`, `4c2e266`, `d83ba10`). The project-tracker agent should record its progress, or completion, with that evidence once the M5 session's reviews pass.
2. **STALE NOTE, T-019:** its title still says "a third test set … (SPEC-011 D2, D6, D7)". SPEC-031 D6 moved the gate to the fourth test set, `eval/metric_test4_pmids.json`. Its `next_action` ("Resume at T-060") is current.
3. **The forecast isn't meaningful:** baseline v1 is `proposed` and has no finish date. This carries over from the 18:41 status; it's the only one of that status's five problems still open.

## Known Limits

- **The M5 building blocks have run only on synthetic fixtures.** No live model run of SPEC-031's labelling has happened yet; that's Task 6.
- **This status reflects HEAD only.** The M5 session's Task 5 changes were mid-edit when this ran, so they aren't counted.
- **CI and deploy state weren't checked,** because the sandbox couldn't reach the GitHub Actions API.
- **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
- **Ranking quality rests on one rater:** Max rated 138 pairs for 10 questions, blind.
- **Real builds and browser tests run only in Max's terminal or CI:** the sandbox can't bind a port (ISSUE-001).
- **The SPEC-030 answer view has been seen only in eval builds,** because `SHOW_ANSWER` is false on the public site.

## Next Steps

1. **Max, on GitHub, first:** add `LANGSMITH_API_KEY` as an Actions **secret**, delete the repository variable of that name (variables aren't encrypted or masked), consider rotating the key, then start `search-eval.yml` by hand and close ISSUE-027 from its upload-step log.
2. **M5 session:** finish plan Task 5 with its review, then Tasks 6 and 7; the project-tracker agent records T-055 to T-057 with commit evidence as they pass.
3. **Max:** label test set 4 blind into `eval/metric_labels_test4.json` (T-058) before the gate run.
4. **Max:** commit this session's documentation changes, push `main` (`d83ba10` and after), and push the blog repo's two posts.
5. **Max:** check the CI and deploy runs since `de64c79`, which this run couldn't see.
6. **Max, with the M5 session:** the plan Task 8 review and the one gate run (T-060, then T-019).
