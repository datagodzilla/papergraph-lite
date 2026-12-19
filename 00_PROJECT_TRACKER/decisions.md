# Decision Log

*Created: 2026-12-01*

One line per decision, linking its spec (`docs/specs/SPEC-NNN-*.md`). Record gate sign-offs as
`### GATE-<id> signed off`, with date and evidence.

| Spec | Date | Decision |
|---|---|---|
| [SPEC-000](../docs/specs/SPEC-000-template-baseline.md) | 2026-12-01 (inherited) | Template baseline B1 to B10: issue log, spec and tests first, default architecture, budgets, models, memory, data rules, cast, living documents, mode |
| [SPEC-001](../docs/specs/SPEC-001-project.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPECS-20261201):** project spec (R1 to R24, AC1 to AC18) |
| [SPEC-002](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPECS-20261201):** browser-only stack (D1 to D13) |
| Chat | 2026-11-30 and 2026-12-01 | Max chose live PubMed, a browser-only site, a public repository with GitHub Actions and WebLLM (option A). Max then said to "go with the recommended options" and build the repository from `_TEMPLATE` with the available code and spec. This didn't accept SPEC-001 or SPEC-002, which were written afterwards |
| [M0 and M1 plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) | 2026-12-01 | **Approved by Max (APPROVAL-PLAN-20261201):** 11 tasks, built with superpowers:subagent-driven-development: one agent per task, tests first, and a review after each task. Work only in this folder, and agents don't run git. Max gets the exact commands for anything the sandbox blocks, and sees the exact list before any template files are deleted. Stop at the M0 gate for Max's sign-off |
| Chat | 2026-12-01 | Max ended the December 5 pause for Lite, so the build starts now |
| [SPEC-002 D10](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Waiting for Max:** pins for the three D10 `<pin>` packages, from what npm reported on 2026-12-01: `@langchain/core` 1.5.1 (the latest; `@langchain/langgraph` 1.7.5 needs `^1.3.4`; Node 20 or later), `jsdom` 29.1.1 (the newest release whose engines field, `^20.19.0 \|\| ^22.13.0 \|\| >=24`, fits Node 22.19; 30.1.x and 31.x need Node 22.22.2 or later; `vitest` 5.1.2 treats jsdom as an optional `*` peer), `yaml` 2.9.1 (the latest; Node 14.6 or later). Also: `@types/node` moved from `^20` to `^22` because `vitest` 5.1.2 needs `^22 \|\| >=24`. Installed together on Node 22.19 with 6 unit tests passing, but not checked on CI's Node version |
| [SPEC-002 D12](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Approved by Max (APPROVAL-DELETE-20261201):** "Yes, delete the 21 files and update both READMEs." The 21 files: `papergraph_lite/` (`__init__.py`, `agents.py`, `config.py`, `graph.py`, `guards.py`, `llm.py`, `memory.py`, `observability.py`, `orchestrator.py`, `tools.py`); `tests/` (`test_agents.py`, `test_graph.py`, `test_guards.py`, `test_orchestrator.py`, `test_tools.py`, `conftest.py`, `fakes.py`); `samples/thomas_riordan_endocrinology_2018.txt`; `data/concepts.csv`; `requirements-graph.txt`; `requirements-llm.txt`. Max also approved replacing the template text in `eval/README.md` and `00_LOGS/README.md`, which the plan didn't list |
| Chat | 2026-12-01 | **Max (DECISION-AUDIT-20261201):** "Apply it after M0 sign-off." Run `npm audit fix` (no `--force`) in `web/` after M0.G is signed off, as its own step, then rerun the checks. `npm audit` on 2026-12-01 found 11 issues: 1 critical (`cross-spawn` 7.0.6, Windows only) and 10 moderate (`minimatch` and the packages that bring it in). All are build-time tools, and none appears in the built site. The dry run changes 38 lockfile versions, `next` and `react` not among them |
| Chat | 2026-12-01 | **Max (DECISION-HUB-20261201):** "Port the summary generator to _TEMPLATE after M0 sign-off." Move PaperGraph's summary-hub generator (`scripts/project_summary.py`, template row V2-1) into `60_MINUTE_PROJECTS/_TEMPLATE/`, then use it here to make `00_PROJECT_STATUS/PROJECT_SUMMARY.html`. This is outside this folder, so it's its own task after M0.G and after the `npm audit fix`. PaperGraph is only read: its files aren't edited and its commands aren't run. Until then, a hand-made, private summary page stands in |
| Chat | 2026-12-01 | **Max (DECISION-HUB-SCOPE-20261201):** the move to `_TEMPLATE` covers template row V2-1 plus a Makefile with `summary` and `traceability` targets: `project_summary.py`, `traceability_matrix.py`, their tests and `markdown-it-py`. V2-2's `test`/`eval` targets, V2-4 and V2-12 (the Archify workflow page) are left out, so the build-workflow tab shows MISSING. Order: the move first, then M1 Task 4 |
| [SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPEC003-20261201):** "SPEC-003 accepted." The summary hub generator moves to `_TEMPLATE` (V2-1 + Makefile), ported with D2's four changes, and Lite adopts it from there |
| [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) | 2026-12-01 | **Accepted by Max (ACCEPT-SPEC-004-20261201):** every E-utilities request sends `tool=papergraph-lite` and never `email` or `api_key` (D1). A data-notice footer with NLM's attribution and NCBI's policies link appears on every page (D2). Adds R25 and AC19 to AC21, built in plan Tasks 6 and 10. Max confirmed it to the build session in his own words: "Yes, I accepted SPEC-004" |
| [SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md) D2(c) | 2026-12-01 | **Max (APPROVAL-SPEC003-RULES-20261201):** accepted three rules added to SPEC-003: (1) SPEC-000, the template baseline, isn't listed as a decision spec; (2) "ACx to ACy" counts as every AC in the range, with a cap; (3) a `Loop` cell of `1` matches phase `M1` or `L1`. All three are in `scripts/traceability_matrix.py`, with tests |
| [Repository licence brief](../docs/briefs/REPO_LICENCE_BRIEF_12012026.md) | 2026-12-01 | **Max (DECISION-LICENCE-20261201):** the repository is licensed under **Apache-2.0**, with `datagodzilla` as the copyright holder. This settles SPEC-001 §10 open question 3, following the brief's recommendation. One licence covers the whole repository, with no separate docs licence. `NOTICE` carries NLM's attribution and the NCBI disclaimer link for live PubMed data (SPEC-004 D2). Evidence: commit `6fbe7f5` ("chore: add Apache-2.0 licence and NOTICE"), which Max made, and his request to record it here. The OMOP file's licence (T-031, M3) is a separate decision and still open |
| [SPEC-002 D10](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Approved by Max (APPROVAL-D10-PINS-20261201):** "Accept all four." The pins waiting above are approved as installed: `@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1, and `@types/node` `^22`. The open point, CI's Node version, is settled: CI passed on GitHub with Node 22 at `d1958c6` (run 46788038671, recorded in ISSUE-001). No package changed |
| Chat | 2026-12-01 | **Max (DECISION-NEXTENV-20261201):** "Add to .gitignore." `web/next-env.d.ts` is generated by Next.js on every build, so it's ignored (`/web/next-env.d.ts`), as `create-next-app` does by default. This closes the M0 sign-off's open item |
| [SPEC-005](../docs/specs/SPEC-005-pubmed-request-timeout-and-backoff.md) | 2026-12-01 | **Accepted by Max (ACCEPT-SPEC-005-20261201):** each PubMed and iCite request is cancelled after `REQUEST_TIMEOUT_S` = 15 s; after a 429, wait `RETRY_BACKOFF_MS` = 1000 ms before the one retry; no automatic retry on a timeout; a visitor's own cancel stays an `AbortError`. Adds AC22 to AC25. Max confirmed it to the build session directly |
| [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) AC20 | 2026-12-01 | **Max (DECISION-AC20-LOCATION-20261201):** AC20's no-email check stays in `web/e2e/network.spec.ts`, beside the AC2 key scan, not in `tests/allowlist.test.ts` as SPEC-004's table says (controller ruling R15). It runs with the browser tests |
| [SPEC-006](../docs/specs/SPEC-006-no-langsmith-client-in-the-site.md) | 2026-12-01 | **Accepted by Max (option A, ACCEPT-SPEC-006-20261201):** leave the `langsmith` package out of the site's bundle (webpack and Turbopack aliases), and change AC2's scan to real keys plus a `LANGCHAIN_BASE_URL` marker for the client. Eval traces stay in LangSmith's own web UI, with no local trace page. Settles ruling R2 before Task 9 |
| [SPEC-006](../docs/specs/SPEC-006-no-langsmith-client-in-the-site.md) amendment | 2026-12-01 | **Max (AMEND-SPEC-006-OPTION-B-20261201):** "Keep Langsmith." Leaving `langsmith` out broke LangGraph (D4 fired: `isTraceableFunction is not a function`). Max chose option B over a no-op stub: no alias, the inactive LangSmith client ships, and AC2 scans for real keys and email addresses only (no `LANGSMITH` text check, no `LANGCHAIN_BASE_URL` marker). No tracing code (D3) stays |
| [M0 and M1 plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) Task 11 | 2026-12-02 | **Max (DECISION-TS-RUNNER-20261202):** the M1 scoring scripts run with `tsx` 4.23.15, pinned exactly as a dev dependency in `web/package.json`. It's the latest release (September 2026, Node 18 or later), it reads the `@/` alias from `tsconfig`, and it never ships to visitors. Not chosen: Vitest as a runner, or Node's built-in type stripping |
| Chat | 2026-12-02 | **Max (DECISION-DEDUP-N-20261202):** "App drops the duplicate." Within one sentence, the app keeps only one `n` metric when the same number appears twice (for example "a total of 1,234 patients (n = 1234)"). Max labels each fact once. Raised by the final M1 review (I1), before the Step 5 labelled scoring |
| Chat | 2026-12-02 | **Max (DECISION-COUNT-CHECK-20261202):** "Count-only check first." Before the first `score:search` run, each of the 10 questions' queries runs live, and only the number of papers PubMed reports per query is recorded, never which papers. Max then keeps the SPEC-001 §5 query rule or changes it in a decision spec (SPEC-007). Raised by the final M1 review (I4): the first queries have 5 to 19 terms |
| [SPEC-007](../docs/specs/SPEC-007-cap-the-first-query-at-6-terms.md) | 2026-12-02 | **Accepted by Max (ACCEPT-SPEC-007-20261202):** "Cap at 6 terms." The first PubMed query keeps at most `MAX_QUERY_TERMS` = 6 key terms, and the fallbacks are unchanged. In a count-only check, all 10 frozen questions return results (the smallest count is 3); under SPEC-001 §5 as written, 4 returned 0 |
| [SPEC-008](../docs/specs/SPEC-008-more-personal-words-in-the-scope-guard.md) | 2026-12-02 | **Accepted by Max (ACCEPT-SPEC-008-20261202):** "I, our, us, not we." The scope guard's personal words gain "our", lowercase "us" and upper-case "I" (not after type, phase, grade, stage or class). "we", "you" and "your" are left out |
| Chat (fix-it round) | 2026-12-02 | **Max (DECISION-PHONE-CARDS-20261202):** "Cards only on phones." Below 768 px, the comparison table is hidden and the cards carry the same facts and filters (R7, AC8) |
| Chat (fix-it round) | 2026-12-02 | **Max (DECISION-CHECKCSS-SELF-20261202):** "I'll finish it myself." Max fixes `check:css` in `web/scripts/check-css.mjs` and `web/app/globals.css`, against the failing tests in `web/tests/check-css.test.ts`. Agents don't touch those three files. Needed before the next push |
| [SPEC-008](../docs/specs/SPEC-008-more-personal-words-in-the-scope-guard.md) amendment | 2026-12-02 | **Max (AMEND-SPEC-008-20261202):** "Tighten now." "I" isn't personal when it's joined to a hyphen, slash or digit ("I-131", "I/O", "I-II"), or after type(s), phase(s), grade(s), stage(s), class(es) or NYHA, joined by a space or a hyphen |
| Chat | 2026-12-03 | **Max (DECISION-CHECKCSS-FIX-20261203):** "just fix it". Replaces DECISION-CHECKCSS-SELF-20261202: Claude fixes `check:css`. `globals.css` keeps `scripts/`, `tests/` and `e2e/` out of Tailwind's scan; `check-css.mjs` requires only `.flex{` and `.w-full{`, which the pages use. `tests/check-css.test.ts` is unchanged ([ISSUE-012](../00_LOGS/ISSUE-012_check-css-passes-on-its-own-text_12032026.md)) |
| [SPEC-009](../docs/specs/SPEC-009-hub-shows-points-per-milestone.md) | 2026-12-03 | **Accepted by Max (ACCEPT-SPEC-009-20261203):** "SPEC-009 accepted." Each hub milestone card shows `<done> done · <review> in review · <rest> to do, of <total> points` (gate task included; done counts only `done` tasks), and the Overview's task box is labelled project-wide with a project points box. Built in `_TEMPLATE` first, tests first, then copied to Lite byte-identical. Max also said: don't mark points until tasks are really done |
| Chat | 2026-12-04 | **Max (DECISION-METRICS-DEVSET-20261204):** confirmed option 1 for the failing M1 metric gate (precision 0.897, recall 0.530; [ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md)). The 30 labelled abstracts become a development set; the gate is scored on 30 new abstracts Max labels; thresholds stay 0.95 / 0.70. Rejected: re-scoring the same 30, lowering thresholds. Also chosen: "Just fix it" (build mode) for `metrics.ts`, test-first with synthetic sentences; Claude fetches the 30 dev abstracts into the session scratchpad (never the repository) to read the sentences behind the missed values, without opening `eval/metric_labels.json`; the 30 test PMIDs are picked by a fixed rule written in SPEC-010 and frozen before any rule change. SPEC-010 drafted for acceptance |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-04 | **Accepted by Max (ACCEPT-SPEC-010-20261204):** "SPEC-010 accepted." The 30 labelled abstracts are the development set; the M1 metric gate is scored on 30 test PMIDs picked by D2's fixed rule and frozen before any `metrics.ts` change, labelled blind by Max in `eval/metric_labels_test.json`, scored with `--labels`; thresholds 0.95 / 0.70 unchanged. Rule fixes D4 to D9, tests first with synthetic sentences. Maximum follow-up stays excluded (the dev label of 12.9 years stays a known miss) |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-04 | **Max (DECISION-METRICS-ROUNDROBIN-20261204):** "Round-robin to 30". D2's 3-per-question rule can't reach 30 (Q02's saved search has 3 papers, 2 pass the filter). D2a: take rank 1 from Q01..Q10, then rank 2, and so on, skipping dev, duplicate and filtered PMIDs, until 30. Rejected: 3 each with fill from the next question; accepting 29 (SPEC-001 §6 needs 30) |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-04 | **Test set frozen (FREEZE-METRIC-TESTSET-20261204):** Max ran `npm run pick:test-pmids` at 04:58 EST (exit 0, 30 PMIDs, round-robin per D2a). `eval/metric_test_pmids.json` sha256 `b60fdba48ced6532ecd3341a2f7df38ed794cb5e3815af4f8e2125e195a264c7`. Recorded at 04:59 EST, before any change to `web/lib/evidence/metrics.ts` (last modified 2026-12-02 15:44). The file must not change; Max labels these 30 blind in `eval/metric_labels_test.json` |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-04 | **Max (DECISION-METRICS-TESTLABELS-EXCEPTION-20261204):** confirmed in the build session ("Yes, record the exception"; relayed first by session 84 as Max's words "make an exception for this time about the golden rule"). The 30 test labels in `eval/metric_labels_test.json` (126 values; converted by session 84 from a worksheet a separate Claude session filled at Max's request) are the M1 gate labels, one time only (SPEC-010 D3a). Max also chose "Match the dev conventions": the 5 open labelling points are brought into line with the development set before any score is seen (D3b); the percent AUC and the pairs need Max's ruling (no dev precedent). Build-session check: no tool call in the build session or its subagents read the worksheet, its results file, the test labels or the test abstracts. Known limit: the labeller knew SPEC-010's rules |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-04 | **M1 metric gate FAILED on the frozen test set (GATE-M1-METRICS-FAIL-20261204):** official run `eval/results/score-metrics-2026-12-04T11-22-46Z.json` (11:22Z): precision 0.943 (82/87), recall 0.651 (82/126) against 0.95 / 0.70; same as the earlier 10:39Z run. PMID list sha256 `b60fdba4…`, labels `eval/metric_labels_test.json` sha256 `6639242a…` at the run. Results committed in `e206755`; the round-2 rules that produced them were uncommitted at the time (SPEC-011 D5a). Under SPEC-010 the test set is now a development set |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Accepted by Max (ACCEPT-SPEC-011-20261204):** "accept SPEC-011 as written" (session 84), confirmed in the build session: "SPEC-011 accepted". Option A: the M1 release gate is search + AC3–AC6 and AC8–AC10 with metrics off; metrics get their own M1-metrics gate (thresholds unchanged) on a third set Max labels, frozen by sha256 for PMIDs and labels before one gate run (D6, D7). `SHOW_METRICS = false` in `web/lib/config.ts`. D5a: SPEC-010's round-2 `metrics.ts` and tests are committed as they are, as the extractor of record; N2 and the "type 2 diabetes" precision bug stay open in ISSUE-014 |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Max (DECISION-METRICS-E2E-SWITCHON-20261204):** "Second test build" for AC6. CI builds the site twice: the normal build (`SHOW_METRICS` false) is the one tested with the new switch-off checks and the one deployed; a test-only build with metrics on runs today's metric browser tests unchanged. A test-only build flag turns metrics on, and the switch-off checks on the deployed build fail if it is set there. `SHOW_METRICS` in `web/lib/config.ts` stays `false` |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Max (DECISION-TRACKER-SPEC011-TASKS-20261204):** "Agent adds both". The project-tracker agent adds two M1 tasks, status todo: the `SHOW_METRICS` switch (SPEC-011 AC1 to AC7) and the M1-metrics gate (SPEC-011 D2, D6, D7). No points count until done |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Max (DECISION-M1G-DEPS-20261204):** "Move T-017 to T-019": M1.G depends on T-010, T-016 and T-018 (search plus the metrics-off switch, D1); T-017 stays a dependency of T-019 only. T-010 "Keep as is": stays on M1.G, judged on its search evidence; the metric labels count as dev-set work under T-019. "Yes, add M1-metrics gate": T-019 is shown as its own gate, M1-metrics, status todo (D2) |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Max (DECISION-M1-PICKFIRST-20261204):** "Pick and freeze first". Under D6 the third set is picked and frozen before any `metrics.ts` change; the picker gains a repeatable `--exclude-pmids` option (test-first, reviewed) so it can skip the second set as well as the development labels. The N2 and "type 2 diabetes" fixes wait until the freeze is committed |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-04 | **Third set frozen (FREEZE-METRIC-TESTSET3-20261204):** Max ran `npm run pick:test-pmids -- --exclude-pmids ../eval/metric_test_pmids.json --out ../eval/metric_test3_pmids.json` in their own terminal at 09:38 EST (the sandbox can't reach PubMed, [ISSUE-016](../00_LOGS/ISSUE-016_picker-cannot-reach-pubmed-from-the-sandbox_12042026.md)). 30 PMIDs, round-robin per SPEC-010 D2a, skipping the 30 development labels and the 30 PMIDs of `metric_test_pmids.json`; 0 overlap with the second set. `eval/metric_test3_pmids.json` sha256 `724a275f31a0805e92028d869335fa37a15f024ba3349999735d4821167c18d1`. Recorded at 09:41 EST; `web/lib/evidence/metrics.ts` last committed 06:52 EST, unchanged since (D6). The file must not change; Max labels these 30 blind, and the labels file is frozen by sha256 before the one M1-metrics gate run (D7) |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-06 | **Max (DECISION-M1METRICS-ROUND-20261206), fix-it round in the build session:** "Explain, then you fix": Max changes `web/lib/evidence/metrics.ts` until the 5 regression rows in `web/tests/evidence/metrics.test.ts` ("M1-metrics fixes", [ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md)) pass; Claude explains and reviews. "Records now, tests later": the progress-sync records went in alone (`940939a`); the test rows and ISSUE-014 are committed with the fix. "Fix rules first, then label": the rules are fixed on synthetic sentences and the 60 development abstracts before Max reads any of the 30 abstracts in `eval/metric_test3_pmids.json`, so the third set stays blind. "Park it": `120 patients with 2 prior admissions were included.` (n 2) stays out of this round |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-06 | **Max (DECISION-RELEASE-1-20261206), fix-it round 7 in session 84, about 14:51 EST, confirmed to the build session at 21:15 EST:** "Release now" (options were now, after the M1-metrics gate, or after M2). First public release of search only, with `SHOW_METRICS=false` (SPEC-011 D3), after the clean 2026-12-05 secret scan. Max, as owner, set the Pages source to GitHub Actions and the repository variable `PAGES_ENABLED=true`. Evidence: `940939a` deployed to the `github-pages` environment at 2026-12-07 01:56:40 UTC (CI 47683058411, attempt 2); `6429b73` deployed at 02:00:37 UTC (CI 47695306965, attempt 2, success); https://datagodzilla.github.io/papergraph-lite/ returns HTTP 200. Metrics stay off until T-019 passes |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-07 | **Max (DECISION-M1METRICS-SET2-ROUND-20261207), fix-it round in the build session:** the dev re-scores at `6429b73` gave the first set 0.968 / 0.783 (fitted, not gate evidence) and the second set 0.943 / 0.651, unchanged from 2026-12-04 ([ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md) row 12). "Fix round on set 2 first": the second set is the development set for one more round before the third set is labelled, accepting that it stops being an honest forecast. "I'll run it": Max fetched the second set's 30 records into the session scratchpad (never the repository; ISSUE-016). "Explain, then you fix". Scope "P1, P2: precision" only: arm counts that add up to a total found in the same abstract are breakdowns (P1), and an AUC written only as a range is not a value (P2). Not taken this round: shapes A to I (recall). With P1 and P2 alone the second set is expected to reach precision 1.0 but stay at recall 0.651 |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-07 | **Max (DECISION-IRR-IS-RR-20261207), fix-it round in the build session:** "IRR is rr; update the row". An incidence rate ratio (`IRR`, `aIRR`, `rate ratio`, `incidence rate ratio`) is read as `rr`, matching Max's second-set labels ("incidence rate ratio, 0.74" labelled `rr`). This changes one expectation in the SPEC-010 fix C1 tests: `HR 1.20 (1.05-1.37); IRR, 1.30 (1.10-1.50)` now gives hr 1.20 and rr 1.30, not hr 1.20 alone. The C1 property the row guards still holds: the HR list does not continue into 1.30. Same round: Max chose "Recall round A–F" and "Just fix it" (editor saves weren't reaching `metrics.ts`) ([ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md) rows 15 and 16) |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-07 | **Max (DECISION-SET1-IRR-LABEL-20261207), fix-it round in the build session:** "Add rr 1.32; record it" and "Add the IRR line". The set-1 re-score with the A to F rules showed that `eval/metric_labels.json` doesn't label `meta-analysis IRR, 1.32` in PMID 39976940, while set 2 labels rate ratios as `rr`. Following DECISION-IRR-IS-RR-20261207, Claude added `{kind: rr, value: 1.32}` to that entry. Set 1 is a development set, so no gate changes. sha256 of `eval/metric_labels.json`: before `f69468e3df919e1e3eb8cc595a10fb1de217ce3b9c26658fd370ce6e01453e05`, after `492416ae746fd96f979303882dc647d8c9b9c85e6111f3d5da62454f5a49d621`. Same round: `eval/schema.md` now says incidence rate ratios, rate ratios and IRR/aIRR are labelled `rr`, so the blind third-set labels follow the same rule. The third set (`eval/metric_test3_pmids.json`, FREEZE-METRIC-TESTSET3-20261204) is unchanged ([ISSUE-014](../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md) rows 17 and 18) |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-08 | **Max (DECISION-TEST3-LABEL-RULES-20261208), fix-it round in the build session, after labelling the third set blind:** (1) "I script it; you review": Claude brings `eval/metric_labels_test3.json` to `eval/schema.md` with a script that reads only the labels file (two JSON commas, kind synonyms such as `adjusted hazard ratio` → `hr`, strings → numbers, an AUC in % → a fraction); the file changes only after Max approves the change table. (2) "Drop; note as future idea": kinds the app doesn't extract (sensitivity, specificity, PPV/NPV, incidence rates, cumulative incidence, risk differences, O/E, PLR/NLR/DOR, precision/recall) are left out of the gate labels; diagnostic-accuracy kinds are noted on T-019 as a possible later spec. (3) "Totals only": `n` is the total of each population studied, never arm or subgroup sizes, matching how sets 1 and 2 were labelled; the rule is in `eval/schema.md`. (4) "You check them": Max settles the doubtful values from the abstracts (34762106, 40924423, 39809585, 38920326, the repeated values, and the papers with several sizes). Nothing has been scored on the third set; its PMIDs (`724a275f…`) are unchanged. Thresholds stay 0.95 / 0.70 |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-08 08:05 EST | **Max (FREEZE-METRIC-LABELS-TEST3-20261208), fix-it round in the build session:** the third-set labels are final. Max settled the flagged rows from the abstracts: 34762106 hr 0.12; 40924423 follow-up 112.9 years as read in the abstract; 39809585's AUC range left out (paper left with `[]`); 38920326 SROC 0.82 left out (not an AUC; "Leave it out"); the values repeated in 40023651, 41487303, 39836390 and 43009248 are separate results under different conditions, so both stay; and "All checked: separate populations": every sample size in 40023651, 38179233, 41487303, 30571400, 40924423 and 35945489 is its own studied population under the totals rule (in 40924423, 269470 = 263657 + 5813 is taken as a coincidence). Claude applied DECISION-TEST3-LABEL-RULES-20261208 with a script that read only the labels file; `parseLabels` loads 30 papers and 116 values (auc 34, hr 42, n 37, or 2, follow_up 1). sha256 of `eval/metric_labels_test3.json`: `0368c1f62e65dd4bd9bf4e1566ae4b2c212e41e90f23d248100c2d3f14fdce18`. Third-set PMIDs unchanged (`724a275f31a0805e92028d869335fa37a15f024ba3349999735d4821167c18d1`). Nothing has been scored on the third set. Next is the one T-019 gate run, thresholds 0.95 / 0.70 |
| [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | 2026-12-08 | **T-019 M1-metrics gate FAILED on the third set (GATE-M1-METRICS-FAIL-20261208):** the one gate run, by Max, `eval/results/score-metrics-2026-12-08T13-09-24Z.json` (13:09Z): precision 0.897 (70/78), recall 0.603 (70/116) against 0.95 / 0.70. Labels sha256 `0368c1f6…` and PMID list `724a275f…`, both as frozen. By kind: n found 15 of 37 (3 wrong shown), auc 22 of 34 (1 wrong), hr 31 of 42 (1 wrong), or 2 of 2, follow_up 0 of 1 (3 wrong shown). Every label missed in 32583471, 40886713 and 42636993. Rules at the run: the uncommitted set-2 rounds (P1, P2, A to F and the follow-up double-match fix; 733 tests passing). The gate is not passed, `SHOW_METRICS` stays `false`, and no M2 task depends on T-019. What happens next is Max's decision |
| [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) | 2026-12-08 | **Max (DECISION-PARK-T019-20261208), fix-it round in the build session:** "Park T-019; go to M2". After GATE-M1-METRICS-FAIL-20261208 (the third fresh set to fail while each fix round raised the dev-set scores), no more rule-fix rounds or new label sets for now. T-019 is set to blocked with that reason. The M1-metrics gate stays open and unpassed (no threshold change), `SHOW_METRICS` stays `false` (SPEC-011 D3), and the site keeps shipping search with metrics off. Metrics resume only through a new decision on the extraction approach. M2 (T-020 to T-023) is next; none of its tasks depends on T-019. Rejected for now: another fix round on the third set with a fourth labelled set (SPEC-010's default path), and a new-approach spec before M2 |
| [SPEC-012](../docs/specs/SPEC-012-more-study-types-and-readable-missing-titles.md) | 2026-12-08 | **Max (DECISION-T024-DONE-20261208), fix-it round in the build session:** "Yes, mark it done" for T-024: the independent review approved it with nits, and nit 1 is done and mutation-checked. T-024's done-when also needs the commit (git evidence), so it moves to done once Max commits SPEC-012 and its code and tests. Same round: "Finish it as written" for T-017 (independent review of the metric rule fixes plus Max's dev re-scores saved in `eval/results/`), "Write the M2 plan first" (an M2 build plan for Max's approval before any M2 code), and "Delete them" for the ten untracked 2026-12-04 milestone drafts nothing linked to |
| [SPEC-001](../docs/specs/SPEC-001-project.md) | 2026-12-08 | **Max (APPROVAL-M2-PLAN-20261208), fix-it round in the build session:** "Approve as written" for [`M2_BUILD_PLAN_12082026.md`](../docs/superpowers/plans/M2_BUILD_PLAN_12082026.md) (7 tasks; stops for Max's model choice after Task 3 and at the M2 gate). "Evidence cap and reply cap" (DECISION-MAX-ANSWER-TOKENS-20261208): `MAX_ANSWER_TOKENS` (1,500) caps the evidence block the model reads, estimated as characters ÷ 4, and the same number caps the reply; no new budget. "Subagent-driven" execution: a fresh subagent per task and a fresh reviewer before the next task. Same round, for T-017: "Fix all six now" (ISSUE-014 row 20), test-first in the 'just fix it' mode of this issue, then a second independent review and Max's two dev re-scores |
| [SPEC-012](../docs/specs/SPEC-012-more-study-types-and-readable-missing-titles.md) | 2026-12-07 | **Accepted by Max (ACCEPT-SPEC-012-20261207), session 84:** "accept SPEC-012 as written". The five Grilled answers stand as recommended: a specific MeSH design beats "Observational Study"; guidelines and commentary are checked before every other rule; trial phases count as "Clinical trial"; case reports stay unlabelled for now; a missing English title shows the original-language title, else "Title not available in English". Same day, fix-it rounds in session 84: "Build mode" (built by the build session as T-024), M2 (T-020) starts after SPEC-012, and "Two commits": SPEC-012 is committed apart from the Set-2 metrics round |
| [SPEC-013](../docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md) | 2026-12-08 | **Accepted by Max (ACCEPT-SPEC-013-20261208):** "accept SPEC-013 as written" (relayed by session 1c, confirmed by Max in the build session: "Yes, accepted; do it"). The M1-metrics gate (T-019) is closed as not passed with SPEC-001 §6 thresholds unchanged (D1); M1 is complete with search only (D2); a new phase M5 "Metrics (new approach)" with gate "M5 exit gate" follows M4, and T-019 moves there, still blocked, its points kept in the total (D3); `SHOW_METRICS` stays `false` (D4); metrics resume only through a new approach spec on a fresh set with the same thresholds (D5); the third set becomes a development set (D7) |
| [SPEC-014](../docs/specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md) | 2026-12-09 | **Accepted by Max (ACCEPT-SPEC-014-20261209):** "Accept as written". Max chose Llama-3.2-3B from the 4-model trial (`eval/results/model-trial-2026-12-09T13-01-05Z.json`: 4 of 6 right, all readable, misses were declines). `ANSWER_MODEL_ID` `Llama-3.2-3B-Instruct-q4f16_1-MLC` from web-llm 0.2.89 (D1); `ANSWER_MODEL_DOWNLOAD_MB` 1800 (D2); `ALLOWED_ORIGINS` gains exactly huggingface.co, raw.githubusercontent.com and us.aws.cdn.hf.co (D3); "Built with Llama" and Meta's Notice per the Llama 3.2 Community License (D4); no new guardrail for the Acceptable Use Policy (D5); the EU clause covers only multimodal models (D6). SPEC-001 §6 thresholds unchanged |
| [SPEC-015](../docs/specs/SPEC-015-allow-webassembly-for-the-answer-model.md) | 2026-12-09 | **Accepted by Max (ACCEPT-SPEC-015-20261209):** "Accept as written". The content security policy's `script-src` becomes exactly `'self' 'unsafe-inline' 'wasm-unsafe-eval'` so WebLLM can compile the model's `.wasm` library; `'unsafe-eval'` stays out (D1). Task 5's live run must load the model under this policy; any further widening needs a new decision (D2) |
| [SPEC-016](../docs/specs/SPEC-016-message-for-not-enough-evidence.md) | 2026-12-09 | **Accepted by Max (ACCEPT-SPEC-016-20261209):** chose "Not enough evidence in these abstracts to answer." and the SPEC-016 route. The `not_enough_evidence` outcome shows exactly that text and no claim text; results stay (D1). SPEC-001 §6 unchanged |
| [SPEC-013](../docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md) | 2026-12-08 | **The 13:57 UTC run is a diagnostic, not a gate run (SPEC-013 D6):** `eval/results/score-metrics-2026-12-08T13-57-00Z.json` (precision 0.897, 70/78; recall 0.603, 70/116; pass false) repeats the gate run on the same frozen labels (sha256 `0368c1f6…`) and PMID list (`724a275f…`) and gives the same result. It is committed for the record only; the gate result stays GATE-M1-METRICS-FAIL-20261208 (13:09Z) |
| [SPEC-014](../docs/specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md) | 2026-12-09 | **Max (DECISION-ISSUE019-FIX-20261209), fix-it round in the build session, about 17:30 EST:** after live run 2 (2/10 answered: 4 held back by grounding, 3 unreadable, 1 not enough evidence; [ISSUE-019](../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md)), Max chose the three recommended options. (1) "JSON-schema decoding": `generate` passes WebLLM's `response_format` `{type: "json_object", schema: DRAFT_SCHEMA}`; the model, its settings and every check are unchanged, so no spec. (2) "Prompt + retry fix": the system prompt tells the model to word each claim the way its cited sentence does, a retry shows the model its previous claims, and diagnostics code each retried attempt `retry_<check>`; the grounding check is unchanged. (3) "Two runs, both ≥7/10": the M2 gate's answer threshold must hold on two live eval runs, not one, because run 1 and run 2 differed on 3 questions at temperature 0 |
| [M2 plan](../docs/superpowers/plans/M2_BUILD_PLAN_12082026.md) Open Decision 2 | 2026-12-09 | **Max (DECISION-LANGSMITH-UPLOADS-20261209), fix-it round in the build session, about 22:20 EST:** "Yes, record it." Max set `LANGSMITH_API_KEY` deliberately and approves the answer-eval uploads to the LangSmith dataset `papergraph-lite-questions`; the first upload ran with live run 3 (`answers-2026-12-10T01-37-49Z.json`). Open Decision 2 (plan limits for 10 questions × a few runs) is closed on Max's word |
| [SPEC-017](../docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md) | 2026-12-09 | **Closed 2026-12-13** (CLOSE-SPEC-017-20261213). Was **Waiting for Max:** proposed after live run 3 (4/10, all 6 misses grounding; Max chose "Spec + capture words"). Grounding ignores framing words (except direction words), a fixed function-word list and one-character tokens; the live eval records the words that still fail, through a test-only build; gate thresholds unchanged. **Max (DECISION-PROVE-IT-FIRST-20261209), relayed from the M0/M1 session:** "Prove it first stands; tell the M2 session." Only D3 (record the words grounding named) is built; one live run; then Max decides the rule. D1 stays held |
| [SPEC-018](../docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md) | 2026-12-09 | **Max (DECISION-DIAGNOSE-FIRST-20261209), relayed from the M0/M1 session, about 22:50 EST:** "Diagnose first, D1 held (Recommended)". **Accepted by Max (ACCEPT-SPEC-018-20261209), 2026-12-09 about 22:51 EST:** "Accept SPEC-018, build it." SPEC-018, from that diagnosis: `select_evidence` picks sentences that cover the question's content words from all results, within the existing limits; search, checks and gate unchanged; SPEC-017 D1 stays held |

### GATE-M0 signed off

**2026-12-01 19:53 EST, by Max:** "M0.G signed off." Evidence at sign-off:
- All three plan tasks passed their agent reviews, each after one fix round.
- Unit tests 47/47, typecheck and lint, run by Claude in the sandbox.
- Webpack build, CSP move and `check:css`, run by the Task 1 agent.
- Issue-log test 5/5 in the project's `.venv`.
- `web/test-results/.last-run.json` read `"status": "passed"` at 19:34. Max's own check output wasn't pasted to Claude.

Still open after sign-off (the sign-off doesn't answer these):
- the SPEC-002 D10 package pins
- the test-first gaps in Tasks 1 and 2
- `check:css`
- `web/next-env.d.ts` in `.gitignore`
- LangGraph and the AC2 `LANGSMITH` scan, before Task 9

CI hasn't run on GitHub.

### GATE-M1 signed off

**2026-12-04 09:41 EST, by Max:** "Sign off after the push" (chosen in the build session's fix-it round, on the condition that the day's two commits were pushed and CI passed; both held at 09:40). Gate as defined by SPEC-011 D1: the search threshold plus AC3–AC6 and AC8–AC10 with metrics off. Evidence at sign-off:
- Search: `eval/results/score-search-2026-12-04T09-29-28Z-rescore.json`, hitAt5 9/10 against the threshold of 8.
- Dependencies done on Max's words: T-010, T-016 and T-018 (DECISION-M1G-DEPS-20261204).
- CI on GitHub: run 47350059692 (the SPEC-011 switch and the ISSUE-015 fix) and run 47355693788 (head `8218429`), both with `web` and `python` passing; `deploy` skipped because `PAGES_ENABLED` is off.
- T-013 "Done as built" (Max, same round): the highlights, criteria and study type stand as built; metric value quality belongs to T-019 and ISSUE-014.

Still open after sign-off (the sign-off doesn't answer these):
- The M1-metrics gate (T-019): third set frozen (FREEZE-METRIC-TESTSET3-20261204), labels, the N2 and "type 2 diabetes" fixes, then one gate run. `SHOW_METRICS` stays `false` until it passes.
- T-017.
- ~~The first public release: deployment (`PAGES_ENABLED`) stays off until Max decides.~~ Superseded 2026-12-06 by DECISION-RELEASE-1-20261206.

### GATE-M2 signed off

**2026-12-11 about 20:52 EST, by Max:** "Sign off M2" (fix-it round in the SPEC-024 session). The full evidence is in SIGNOFF-M2-20261211 below:
- Answers: gate runs `answers-2026-12-12T01-18-17Z` (10 of 10) and `answers-2026-12-12T01-26-00Z` (9 of 10), against at least 7 of 10 in two runs; a third run on the same build, `01-22-23Z`, answered 10 of 10 and was included at Max's choice (`cd075ab`).
- Max's review: 0 of 35 quotes unsupported (`eval/answer_review_spec024.json`).
- AC11 to AC14 pass; M1's search re-check on the SPEC-024 code is 10 of 10 (`c58586d`).

Still open after sign-off (the sign-off doesn't answer these):
- The final M2 whole-branch review, then Max's done decisions on T-021 and T-022.
- Turning the answer on for the public site (SPEC-019 D1), as its own step.
- Pushing the SPEC-024 commits and CI on them.

### GATE-M3 signed off

**2026-12-12 about 16:03 EST, by Max:** "sign off M3 first, then MedCPT on WebGPU". The full evidence is in SIGNOFF-M3-20261212 below:
- MedCPT decision recorded: RESULT-T030-MEDCPT-20261212 (FAIL on speed, switch not shipped); SPEC-025 known limit K1 (KNOWN-LIMIT-SPEC-025-K1-20261212).
- OMOP publishing decision recorded: DECISION-OMOP-FILE-20261212 (SPEC-026, keep the file local), re-checked by RESULT-T032-OMOP-COUNTS-20261212.
- AC15 and AC16 pass; final whole-branch review fixed (`178a232`).

Still open after sign-off (the sign-off doesn't answer these):
- MedCPT on WebGPU, Max's next step: a new decision spec before any code; thresholds unchanged.
- 14 deferred Minor findings from the M3 final review.

### GATE-M4 signed off

**2026-12-13 12:58 EST, by Max:** "M4 gate signed off, start Task 1" (SPEC-030 session; recorded at 14:24 EST from Max's "yes add the M4 sign-off row"). The full record is in SIGNOFF-M4-20261213 below:
- Gate M4.G: AC17 and AC18 pass, and the privacy notice matches the site's real requests (SPEC-001 §7).
- M4 build (SPEC-029): `/admin` from committed results (`322dc14`), privacy-notice host test (`c71b60e`), M4 final-review fixes (`c357e21`, closed in `a0eb63f`).

Still open after sign-off (the sign-off doesn't answer these):
- `tasks.yaml` still shows T-040, T-041 and M4.G as `todo`; the project tracker records them with evidence.
- T-053: triage the deferred minor findings.
- `LANGSMITH_API_KEY` for the weekly search eval stays unset until Max checks LangSmith's plan limits (SPEC-029 open question 4).

## ACCEPT-SPEC-019-20261209: the answer stays off the public site until the M2 gate passes

**Accepted by Max, 2026-12-09 about 23:00 EST:** "Accept, build it." [SPEC-019](../docs/specs/SPEC-019-answer-off-until-the-m2-gate.md), from [ISSUE-020](../00_LOGS/ISSUE-020_cited-answer-went-live-before-the-m2-gate_12092026.md): CI run 48467822263 deployed the cited answer while the M2 gate was open. Max's earlier choice, relayed from the M0/M1 session: "Roll back, then add a switch". Max re-runs the search-only deploy and sets `PAGES_ENABLED` to `false`; deploys come back once SPEC-019 is built and committed. `SHOW_ANSWER = false` in `web/lib/config.ts`; it turns on only by a decision row naming both passing M2 gate runs and Max's review with 0 unsupported claims.

## ACCEPT-SPEC-020-20261209: the grounding retry names the sentences that hold each missing word

**Accepted by Max, 2026-12-09 about 23:09 EST:** "Accept, build it." [SPEC-020](../docs/specs/SPEC-020-grounding-retry-names-the-sentences.md), from ISSUE-019 row 19: in the first SPEC-018 run (1 of 10), 33 of the 35 held-back words were in the evidence the model got, but its claims cited sentences without them. Max chose "Retry names the sentences" over code-side citation repair, a prompt-only change and SPEC-017 D1. The grounding rule, `MAX_SYNTH_ATTEMPTS` = 2 and the M2 gate are unchanged.

## ACCEPT-SPEC-021-20261210: drop ungrounded claims instead of holding back the whole answer

**Accepted by Max, 2026-12-10 about 00:27 EST:** "Accept, build it." [SPEC-021](../docs/specs/SPEC-021-drop-ungrounded-claims.md), from ISSUE-019 row 21: the two gate runs with SPEC-018 and SPEC-020 answered 3 of 10 and 2 of 10, and 72 of the 75 held-back words were in the evidence. Max chose "Drop ungrounded claims" over an extractive answer and a larger browser model. Each claim that fails grounding is dropped and the rest are shown with a note of how many were left out. The grounding rule, the retry text, `MAX_SYNTH_ATTEMPTS` = 2 and the gate thresholds are unchanged; "answered" now includes partial answers, which Max's review judges.

## RELEASE-SPEC-017-D1-20261210: grounding ignores framing and function words

**Chosen by Max, 2026-12-10 about 05:30 EST:** "Release D1 + near-miss spec (Recommended)". The evidence D1 was held for (Max: "Prove it first stands") is in: ISSUE-019 row 23 recorded four SPEC-021 runs (6, 6, 5 and 5 of 10) and the words each grounding hold-back named. [SPEC-017](../docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md) D1 is built as written: (a) `QUESTION_WORDS` except the direction words `reduce reduces improve improves better best good`, (b) the fixed list `GROUNDING_IGNORED`, (c) one-character tokens are not counted as asked. D2 and D4 hold, read against today's code: the citation, number and output checks, the retry text, SPEC-021's per-claim drop, `MAX_SYNTH_ATTEMPTS` = 2, the model, the prompt, every budget and the gate thresholds are unchanged. Two follow-ons:
- `GROUNDING_IGNORED` moves from `web/lib/answer/select.ts` to `web/lib/answer/checks.ts`; `select.ts` imports it. It is still defined once, now used by both, so SPEC-018 D3's "used here only" no longer applies.
- The `groundingGaps` test in `web/tests/answer/checks.test.ts` that pinned "have" and "been" as named words (SPEC-017 D3, written while D1 was held) is changed to content words, because D1 is the rule change it was holding back. Its purpose, listing per failing claim the lower-case words, stays tested.

The near-miss half is not built: rebuilding the evidence showed that `hospitalized`, `nonvalvular`, `gi`, `related` and `average-risk` are each present, in the same form, in at least one evidence sentence. A token-normalisation spec would change nothing; the next step goes back to Max.

## ACCEPT-SPEC-022-20261210: topic words may be grounded in the cited paper

**Accepted by Max, 2026-12-10 about 07:21 EST:** "Accept, build it." [SPEC-022](../docs/specs/SPEC-022-topic-words-grounded-in-the-cited-paper.md), from ISSUE-019 row 25: with SPEC-017 D1 the gate runs answered 6 and 6 of 10, and the topic words that held answers back are in the cited papers' titles or abstracts but not in the cited sentence. Max chose "Paper-level topic grounding" over a prompt change and a gate decision. Topic words may be grounded in any cited paper's title or abstract; direction words, negations and numbers stay sentence-level; words from uncited papers never count. The eval build records citation hold-back problems (D7). Evidence selection, the prompt, the model, SPEC-021's per-claim drop, `MAX_SYNTH_ATTEMPTS` = 2, `SHOW_ANSWER` and the gate thresholds are unchanged.

Build note (2026-12-10, about 07:26 EST): in `web/tests/graph.test.ts`, the SPEC-021 block's fixture `TWO` had the word "asthma" in sentence 2 of the same paper the ungrounded claim cites. Under SPEC-022 D2 that claim is grounded by its paper. The fixture now puts that sentence in a second paper (`90000002:1`), so the claim still lacks the word in every paper it cites. Every SPEC-021 assertion is unchanged apart from the sentence ID it names.

## AMEND-SPEC-022-D1-20261210: a fixed list of direction and comparison words stays tied to the cited sentence

**Chosen by Max, 2026-12-10 about 07:28 EST:** "Add a fixed direction list (Recommended)". The SPEC-022 review found that only the seven SPEC-017 direction words and five negations stayed sentence-level. Other direction words (`lower`, `increased`, `worsening`) could be grounded by a paper's title, so "surgery gave lower cancer incidence" could pass against a sentence reporting no association. SPEC-022 D1 is amended: the words in `COMPARISON_WORDS` in `web/lib/answer/checks.ts`, matched by stem, must be in a cited sentence, like direction words and negations. The list is `lower higher increase decrease reduce improve worse worsen worsening better best good drop dropped rise rose fewer more less greater smaller superior inferior`. It is the proposed list plus three inflections (`worsen`, `dropped`, `rose`), added because the stem rule doesn't reach them. `DIRECTION_WORDS` (SPEC-017 D1(a)) is unchanged. Everything else in SPEC-022 stands.

Review notes on the SPEC-022 build (2026-12-10):
- The sentence-level words are a fixed set of stems (`SENTENCE_STEMS`). Before, they were taken from the question's own spelling, which let "reduces" be grounded by the paper when the question said "reduced". The token `non` now shares the stem of `none` and is checked at sentence level, which is stricter.
- A citation problem line with characters outside the plain set is recorded as `claim N: problem not recorded (unexpected characters)`, not dropped.
- SPEC-022 AC7 names `answers-guards.test.ts`; the summary-shape check for it is in `web/tests/evals/answer-steps.test.ts`.

## REVERT-SPEC-022-D2-20261210: grounding goes back to the cited sentence

**Chosen by Max, 2026-12-10 about 08:30 EST:** "Revert to sentence-level". The SPEC-022 gate runs (`answers-2026-12-10T12-40-51Z`, `13-15-16Z`) answered 10 and 7 of 10, but Claude's pre-screen (ISSUE-019 row 29) found at least 6 unsupported claims that only the paper-level rule let through, including FIT credited with another stool test's sensitivity and specificity figures. Reverted: SPEC-022 D1 to D6 and AMEND-SPEC-022-D1 (`paperTexts`, the papers argument to `groundingGaps`, `NEGATION_WORDS`, `COMPARISON_WORDS`). Grounding is again the SPEC-017 D1 rule against the cited sentences only. Kept: SPEC-022 D7 (citation hold-backs record their problem lines in the answer-eval build) and the ISSUE-019 row 27 search-step recording. The SPEC-021 graph fixture returns to its original one-paper form. Those two gate runs do not count toward the M2 gate.

## CHOOSE-EXTRACTIVE-ANSWER-20261210: draft an extractive answer spec

**Chosen by Max, 2026-12-10 about 08:28 EST:** "go with A, draft the extractive answer spec". Of three ways forward after the SPEC-022 revert (an extractive answer, a larger browser model, or a gate decision), Max chose the extractive answer: the model picks sentence IDs and the page quotes those sentences word for word. Claude drafted [SPEC-023](../docs/specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md), status **proposed**. It is not accepted, and no code is written until Max accepts it and answers its four questions (relevance rule, review unit, label wording, quote cap).

Max's answers to SPEC-023's questions (2026-12-10): relevance passes on the sentence or its paper's title (D5); a quote is unsupported when it doesn't state something about what the question asks (D9); the label is "Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice." (D8); at most 4 quotes (D3). SPEC-023 is still **proposed** until Max accepts it.

## ACCEPT-SPEC-023-20261210: the answer quotes the sentences the model picks

**Accepted by Max, 2026-12-10 about 08:32 EST:** "Accept, build it". SPEC-023 D1 to D12 stand with Max's four answers above. The build follows the project's order: failing tests for AC1 to AC10, then code, then an independent review. Claude stops before the gate runs; Max commits and runs them.

Review notes on the SPEC-023 build (2026-12-10):
- **Important, fixed:** a citation problem line echoed the model's unknown ID as written, so prose the model wrote into `sentence_ids` could reach `data-citation-problems`, the results file and the console (D10). The line now echoes an ID only in the `<pmid>:<n>` form; otherwise it reads "pick N is not a sentence in this search". A regression test in `web/tests/answer/checks.test.ts` failed first.
- **Not in the spec, built this way:** a question with no asked words can't be judged for relevance, so every found pick is kept (D5 is silent on this). Picks past the cap of 4 passed every check, so they don't count toward "Left out N".

## REVIEW-M2-ANSWERS-SPEC023-20261210: 24 of 38 quotes unsupported

**Recorded by Max, 2026-12-10:** Max reviewed the 38 distinct quotes from the SPEC-023 gate runs (`answers-2026-12-10T13-54-14Z`, `14-06-05Z`) under SPEC-023 D9 and recorded the counts in `eval/answer_review.json`: 24 unsupported; only Q06 has none. The answer count is met (10 of 10 twice), but the review half of the M2 gate is not. The gate stays open. Max also flagged a quote that held four sentences, fixed as ISSUE-021.

## CHOOSE-QUERY-FIX-20261210: fix the query and leave background sentences out

**Chosen by Max, 2026-12-10:** "Code filters first", then, after Claude showed that the search drops the question's topic (Q03 never searched "sepsis"), "A: fix query + no background" and the term rule "Word list + phrases". Not chosen: a paper-level MeSH filter, a PubMed-guided term rule, a larger model. Max asked Claude to draft fresh questions and write the spec.

## ACCEPT-SPEC-024-20261210: the search keeps the question's topic

**Accepted by Max, 2026-12-10 about 20:37 EST:** "Accept, plan the build". Max's answers to SPEC-024's questions: the AC3 topic words as listed; accept D4's trade (6 unsupported quotes out for 1 good one); no minimum result count (D5). Next: the implementation plan for Max's review, then failing tests, code and an independent review. The M1 search check is re-run and Max rates the new top-5 papers before the M2 gate runs.

## APPROVE-SPEC024-PLAN-20261210: the SPEC-024 build plan, with ruling R1

**Approved by Max, 2026-12-10 about 20:40 EST:** "Approve with R1" and "In this session + final review". The plan is `docs/superpowers/plans/SPEC024_BUILD_PLAN_12102026.md`. Ruling R1 fills a gap in SPEC-024: a phrase longer than 6 words is cut to its first 6; while more than one phrase remains, a fallback drops the last phrase; once one remains, a fallback drops its last word, as SPEC-007 did. Claude builds Tasks 1 and 2 test-first in this session; one independent review on the most capable model checks the whole change; Max runs Task 3's live checks.

## AMEND-SPEC-024-MIN-RESULTS-20261210: MIN_RESULTS becomes 1

**Decided by Max, 2026-12-10 about 20:51 EST:** "Set MIN_RESULTS to 1". The final review of the SPEC-024 build found that `client.search` still stopped only at `MIN_RESULTS` = 10 and otherwise kept the query with the most results, so a topic-complete first query with 1 to 9 papers lost to a broader fallback. SPEC-024 D5 ("no minimum… as now") had been accepted on the wrong belief that no minimum existed. Amendment A1 in SPEC-024 changes the SPEC-001 §5 budget `MIN_RESULTS` from 10 to 1; the client tests that pinned the 10-paper stop change as spec-changed values.

## SIGNOFF-M2-20261211: the M2 gate passes

**Signed off by Max, 2026-12-11 about 20:52 EST:** "Sign off M2". The evidence, on the SPEC-024 code (`8f5b3cc`, `204398c`, with the ISSUE-021 fix `b871c3a`):

- **Answers (SPEC-001 §6, at least 7 of 10 in two runs):** gate runs `answers-2026-12-12T01-18-17Z` (10 of 10) and `answers-2026-12-12T01-26-00Z` (9 of 10, Q10 `failed:search_failed`). A third run on the same build, `answers-2026-12-12T01-22-23Z` (10 of 10), was included in the review and the record at Max's choice. Summaries committed in `cd075ab`.
- **Max's review (0 unsupported, SPEC-023 D9):** 35 distinct quotes from the three runs, 0 unsupported, in `eval/answer_review_spec024.json` (`cd075ab`). The SPEC-023 review (`eval/answer_review.json`, 24 of 38) is unchanged.
- **AC11 to AC14:** `tests/answer/checks.test.ts`, `tests/graph.test.ts` and `tests/evals/payload.test.ts` 129 of 129; `e2e/answer.spec.ts` passed on builds dated 2026-12-11 20:50; full unit suite 1135 of 1135.
- **M1 still holds after the search change (AC8):** 10 of 10 return results and 10 of 10 have a relevant paper in the top 5 (`c58586d`).

ISSUE-019 is resolved. **Not decided here:** the public site keeps `SHOW_ANSWER = false` (SPEC-019 D1). Max chose to turn the answer on as a separate step, with its own decision row, the switch changed test-first and SPEC-019 D5's guard updated.

## APPROVE-M3-PLAN-20261211: the M3 build plan, run in this session

**Approved by Max, 2026-12-11 about 21:10 EST:** "Native, start Task 1". The plan is `docs/superpowers/plans/M3_BUILD_PLAN_12112026.md` (9 tasks: SPEC-025, the ranking core, the switch, the copy check and live run, blind ratings and the score, the OMOP publishing decision, the OMOP builder, OMOP IDs on cards if published, and the M3 gate). Claude builds each task test-first in this session; one independent review on the most capable model checks the whole branch at the end. Same fix-it round: Max pushes the 9 unpushed commits and checks CI now; the public answer (SPEC-019 D1) stays parked until the final M2 review's fixes are in; Critical and Important findings from that review are fixed in build mode.

## PROPOSE-SPEC-025-20261211: the M3 setup, waiting for Max

**Proposed by Claude, 2026-12-11 21:11 EST, not yet accepted:** [SPEC-025](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md) sets our own ONNX conversion of NCBI's MedCPT at the pinned revision, hosted under Max's Hugging Face account (D1); transformers.js 4.3.2 loaded only after the switch is turned on (D2); hosts measured with a cold cache (D3); a new budget `RANK_TIMEOUT_S` = 60 (D4); the scorer input and tie rule (D5); development-only Python for conversion (D6); 20 synthetic copy-check pairs (D7); the blind rating protocol, with Max choosing re-rate-all or reuse (D8); `SHOW_MEDCPT = false` and the three label texts (D9); and the OMOP builder's tools in `requirements-omop.txt` (D10). No code is written until Max accepts it.

## ACCEPT-SPEC-025-20261211: the M3 setup

**Accepted by Max, 2026-12-11 about 21:14 EST:** "Accept as written" for [SPEC-025](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md). For D8 Max chose "Re-rate everything": every paper in either order's top 10 is rated again, blind, including papers rated in M1. SPEC-001 §6 thresholds unchanged. Same round, for the final M2 review: citation links show the quoted sentence on its card ("Quoted in the answer") and jump to it (Important 1); superscripts and subscripts are written with a caret and an underscore, for example `10^9/L` and `CO_2` (Important 3).

## PROPOSE-SPEC-025-A1-20261211: the ONNX runtime comes from the site itself, waiting for Max

**Proposed by Claude, 2026-12-11 23:07 EST, not yet accepted:** [SPEC-025 amendment A1](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md). By default transformers.js 4.3.2 downloads the ONNX runtime files from `cdn.jsdelivr.net`, which isn't allowlisted, so every MedCPT run would fall back. A1 serves those files from the site's own `/ort/` folder, copied in from the locked `onnxruntime-web` package, and only in the MedCPT eval build (`scripts/build-medcpt-eval.mjs`; `/web/public/ort/` gitignored). It adds no host. The public build is unchanged while `SHOW_MEDCPT = false`. Task 3 code already does this; if Max rejects A1, the alternative is to allowlist jsDelivr by amendment.

## ACCEPT-SPEC-025-A1-20261212: the ONNX runtime comes from the site itself

**Accepted by Max, 2026-12-12 about 00:02 EST:** "accept A1" for [SPEC-025 amendment A1](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md). The MedCPT eval build serves the ONNX runtime files from its own `/ort/` folder; no host is added. Code in `e92a468`. Same message: Tasks 2 and 3 committed, e2e passed, start Task 4.

## ACCEPT-SPEC-025-A2-20261212: MedCPT scores in a Web Worker

**Accepted by Max, 2026-12-12 about 08:47 EST:** "Accept A2" for [SPEC-025 amendment A2](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md), after choosing "move scoring into a Web Worker" for [ISSUE-022](../00_LOGS/ISSUE-022_medcpt-ranks-past-the-60-second-budget-and-still-shows-its-order_12122026.md). Scoring moves to a same-origin module worker; inside it a fetch guard enforces `ALLOWED_ORIGINS` (the `<meta>` content security policy doesn't reach workers). No host added; the D4 budget, `RERANK_TOP` and `MEDCPT_MAX_TOKENS` are unchanged and get their own decision after a live run with the worker.

## ACCEPT-SPEC-025-A3-20261212: a longer ranking budget in the eval build only

**Accepted by Max, 2026-12-12 about 11:46 EST:** "Accept A3" for [SPEC-025 amendment A3](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md), after choosing "longer eval-only budget". The two live runs with the worker (`rank-run-2026-12-12T13-58-05Z`, `T16-24-04Z`) scored about 2.4 s per paper, so 5 of 10 questions fell back at 60 s. The MedCPT eval build gets `EVAL_RANK_TIMEOUT_S` = 180 behind `NEXT_PUBLIC_TEST_MEDCPT=1`; `RANK_TIMEOUT_S` stays 60 everywhere else. A question that still falls back counts as PubMed's order in the D8 rating. The site's budget is set only if MedCPT passes, by a further amendment.

## RESULT-T030-MEDCPT-20261212: MedCPT experiment fails on speed; switch not shipped

**Result, 2026-12-12 13:41 EST:** Max rated all 127 papers blind ("scored"), and [`eval/results/score-rank-2026-12-12T18-41-07Z.json`](../eval/results/score-rank-2026-12-12T18-41-07Z.json) gives **FAIL**, reason `speed` only, on run `rank-run-2026-12-12T16-50-16Z` (SPEC-025 A3 eval budget, 180 s). nDCG@10: MedCPT 0.9002, PubMed 0.8203, difference **+0.080** (needs at least +0.05: met; better on 7 of 10 questions, tied on 2, worse on Q04). Median time to rank 50 papers: **119,158.5 ms** (needs at most 15,000: missed by about 8 times; CPU WebAssembly, 8-bit model, in a Web Worker). Copy check: same order on 4 of 4. Ratings in `eval/rank_relevance.json` (sha256 `f612b236…f310`).

**Outcome (SPEC-025 D9):** **switch not shipped.** `SHOW_MEDCPT` stays `false`, and the code stays behind the test-only flag. MedCPT's order is better by more than the margin, but it is far too slow on this setup. Any faster attempt (for example WebGPU, a smaller model, fewer tokens or fewer papers) would need a new decision spec and a new run; none is decided here.

## DECISION-OMOP-FILE-20261212: the MeSH-to-OMOP file stays local (option A)

**Decided by Max, 2026-12-12 about 13:43 EST (T-031):** "A: keep it local", with "No answer / not posted" for the written OK from OHDSI or SNOMED International. Option A of the [OMOP file licence brief](../docs/briefs/OMOP_FILE_LICENCE_BRIEF_12012026.md). The file is built only to the gitignored `data/local/` and never published, and the site gets no OMOP feature, so M3 Task 8 is skipped. Written up as [SPEC-026](../docs/specs/SPEC-026-omop-file-stays-local.md). A written OK would reopen this with a new decision spec (option B or the full file).

## RESULT-T032-OMOP-COUNTS-20261212: the live build re-checks the brief (SPEC-026 D3)

**Result, 2026-12-12 15:41 EST:** Max ran `make omop-file` (commit fe0f551) as `omop_agent_ro` and saved the output to the gitignored `data/local/omop_counts.txt`; the `live_db` test passed (1 passed). Versions: MeSH "2026 Release", vocabulary "v5.0 29-AUG-26", the same release the [OMOP file licence brief](../docs/briefs/OMOP_FILE_LICENCE_BRIEF_12012026.md) counted. The file passes `validate_file` and holds no names.

| Measure | Live build (descriptors only) | Brief (Athena download, all MeSH) |
| -- | -- | -- |
| Descriptor codes (D + digits) | 31,110 | 31,130 (D…) |
| Codes with a valid "Maps to" | 8,072 | 14,310, supplementary concepts included |
| Distinct target IDs | 7,978 | not counted (14,324 rows) |
| SNOMED | 5,787 IDs (72.5%) | 8,696 rows (~61%) |
| RxNorm | 2,186 IDs (27.4%) | 5,619 rows (~39%) |
| OMOP Genomic, HCPCS, RxNorm Extension | 3, 1, 1 | 4, 1, 1 rows |

**Reading:** the descriptor count agrees to 20 codes (0.06%); the brief counted every `D…` code, the builder only valid concepts with `D` and digits, which likely explains the gap. The mapped counts differ by design: SPEC-025 D10 keeps descriptors only, while the brief's 14,310 includes supplementary concepts. The builder counts distinct IDs and the brief counted rows, so the vocabulary shares compare only roughly; without the supplementary concepts the file leans further towards SNOMED. Nothing here changes SPEC-026: the file stays local, and SNOMED IDs are most of it.

## KNOWN-LIMIT-SPEC-025-K1-20261212: a stuck MedCPT download never falls back; blocks shipping the switch

**Decided by Max, 2026-12-12 about 15:57 EST:** "Known limit in SPEC-025" for M3 final review finding I1. `RANK_TIMEOUT_S` counts only after the model loads (SPEC-025 D4), so a stalled 110 MB download leaves "Ranking with MedCPT…" on screen and never shows the fallback label. No visitor sees it, because `SHOW_MEDCPT` is `false`. Recorded as [SPEC-025 known limit K1](../docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md): turning the switch on needs a later decision spec with a load budget, a test and a retry. No budget changed.

## SIGNOFF-M3-20261212: the M3 gate passes

**Signed off by Max, 2026-12-12 about 16:03 EST** ("sign off M3 first, then MedCPT on WebGPU"). Gate M3.G: the MedCPT and OMOP publishing decisions are recorded, and AC15 and AC16 pass.

| Check | Result |
| -- | -- |
| AC15 (`web/tests/rank/medcpt.test.ts`) | 17/17 at `fe0f551` and after `178a232` |
| AC16 (`tests/test_mesh_omop.py`) | 23 passed at `fe0f551`, 29 after `178a232`; Max's `live_db` run passed |
| Full suites after `178a232` | vitest 1256/1256, tsc 0, eslint 0, pytest 147 passed, 1 skipped |
| MedCPT result | `score-rank-2026-12-12T18-41-07Z`: FAIL (speed); switch not shipped (RESULT-T030-MEDCPT-20261212) |
| OMOP decision | DECISION-OMOP-FILE-20261212 (SPEC-026); counts RESULT-T032-OMOP-COUNTS-20261212 |
| Final whole-branch review (`057b4f6..fe0f551`) | 0 Critical; I2 fixed test-first, I1 recorded as SPEC-025 K1 by Max's choice; 14 Minor deferred |

## ACCEPT-SPEC-027-20261212: MedCPT runs on WebGPU in half precision, with a load limit

**Accepted by Max, 2026-12-12:** "approve SPEC-027, write the plan". [SPEC-027](../docs/specs/SPEC-027-medcpt-on-webgpu.md): an fp16 model file on WebGPU (no switch without WebGPU and `shader-f16`), `MEDCPT_LOAD_TIMEOUT_S` measured then set (settles SPEC-025 K1), warm-up counts as loading, the switch-only M3 review findings fixed, then a new copy check, ranking run, ratings of new pairs and `score:rank`. If the fp16 file fails, the work stops for Max. Thresholds unchanged; `SHOW_MEDCPT` stays `false` until a passing result is recorded.

## PROPOSE-SPEC-028-20261212: Claude Code hooks block pushes and merges, waiting for Max

**Proposed by Claude, 2026-12-12 17:10 EST, not yet accepted:** [SPEC-028](../docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md) records two PreToolUse hooks in the committed project `.claude/settings.json` that enforce CLAUDE.md's "Agents don't run git" for pushes and merges. A Bash rule exits 2 on any command containing `git … push`, including compound commands and `-C`/`-c` forms, and blocks every call when `jq` is missing, so it fails closed (D1); a connector rule always blocks `push_files`, `create_or_update_file`, `delete_file` and `merge_pull_request` on the GitHub connector (D2). Both apply to every Claude Code session in the repository and can be reviewed or turned off with `/hooks` (D3). They are a backstop, not a security boundary: aliases, scripts and Max's own pushes aren't covered, and CLAUDE.md stays the rule (D4). The hooks were built first at Max's direct request; this spec records what the code does now. The evidence is manual pipe tests and live checks; `scripts/test_agent_hooks.sh` is to be written after acceptance. Open for Max: `git stash push` over-blocking, whether to block `create_branch`, `create_pull_request` and `create_repository`, and whether the hook tests run in CI. No app requirement or budget changes.

## ACCEPT-SPEC-028-20261212: Claude Code hooks block pushes and merges

**Accepted by Max, 2026-12-12 about 18:11 EST:** "accept SPEC-028 and write the hook test script" for [SPEC-028](../docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md), as written: the Bash rule that blocks `git … push` and fails closed when `jq` is missing (D1), the GitHub connector rule for `push_files`, `create_or_update_file`, `delete_file` and `merge_pull_request` (D2), both in the committed `.claude/settings.json` (D3), as a backstop rather than a security boundary (D4). AC1 to AC5 are covered by `scripts/test_agent_hooks.sh`. Still open for Max: `git stash push` over-blocking, whether to block `create_branch`, `create_pull_request` and `create_repository`, and whether the hook test runs in CI. No app requirement, threshold or budget changes.

## AMEND-SPEC-027-A1-20261212: the WebGPU runtime files are the asyncify build

**Accepted by Max, 2026-12-12 18:33 EST** ("Amend D4 to asyncify"): [SPEC-027](../docs/specs/SPEC-027-medcpt-on-webgpu.md) amendment A1 corrects D4 (M8). The switch build may hold only `ort-wasm-simd-threaded.asyncify.*`, the files transformers.js's `onnxruntime-web/webgpu` bundle loads, not the jsep files the spec named (ISSUE-024). The check stays just as strict; the public-build rule is unchanged. Max runs the real builds in his terminal, because Turbopack can't bind a port in the sandbox (the ISSUE-001 cause). The plan's load-budget amendment becomes A2.

## RESULT-SPEC027-MEDCPT-20261213: MedCPT fp16 on WebGPU passes the ranking gate; the switch stays off

**Result, recorded by Max 2026-12-13 07:39 EST** ("add your draft as my RESULT row"): run `rank-run-2026-12-13T00-42-31Z`, scored in [`eval/results/score-rank-2026-12-13T12-21-49Z.json`](../eval/results/score-rank-2026-12-13T12-21-49Z.json) (commit `d1101fe`), gives **PASS** under [SPEC-027](../docs/specs/SPEC-027-medcpt-on-webgpu.md) D6. nDCG@10: MedCPT 0.896, PubMed 0.806, difference **+0.090** (needs at least +0.05). Median ranking time **10.7 s** for 50 papers (needs at most 15 s). Max's `npm run build` passed.

**Outcome:** `SHOW_MEDCPT` stays `false`. Turning it on needs its own decision spec, because the model import, the build check and the runtime copy follow the eval-build flag, not `SHOW_MEDCPT` (SPEC-027 final review, finding m1).

## ACCEPT-SPEC-029-20261213: the admin page is built from committed results; the weekly search eval keeps its result as a run file

**Accepted by Max, 2026-12-13** ("approve SPEC-029, write the M4 build plan"; recorded at 09:25 EST from Max's "add your draft as my ACCEPT row"). [SPEC-029](../docs/specs/SPEC-029-admin-page-from-committed-results.md): `/admin` is a static page built from the committed files in `eval/results/` and `eval/deploys.json`, showing public fields only (dates, commits, scores, verdicts, counts). Every kind appears whatever its switch, failures included, tagged "Off on the site" (Max: "Show all, labelled"). A new workflow, `search-eval.yml`, runs the live search weekly and on manual start (no push or pull-request trigger; changes SPEC-001 §6). Only its upload step reads `LANGSMITH_API_KEY`, to the dataset `papergraph-lite-search`, and the run keeps its result as an artifact that Max commits. The key is optional and added only after Max checks LangSmith's plan limits (open question 4). `workflows.test.ts` gets one narrow, tested exception for that step. Thresholds unchanged. Plan: [M4_BUILD_PLAN_12132026](../docs/superpowers/plans/M4_BUILD_PLAN_12132026.md).

## ACCEPT-SPEC-030-20261213: the answer shows the scores in its quotes and a summary written by code; results come in pages of 10, with scroll buttons and example questions

**Accepted by Max, 2026-12-13** ("approve SPEC-030, write the build plan"; recorded at 12:33 EST from Max's "add the ACCEPT row draft first"). [SPEC-030](../docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md): a scratch experiment found a model-written summary unsafe (3B: 13 of 35 sentences supported, 16 unsupported; 8B: 17 of 34 supported, 11 unsupported; graded by Claude, not re-graded by Max), so the answer panel instead gets a summary built by code from fixed templates (counts and ranges only, no direction or effect words, never a combined value), a score chip under each quote and a score table. Scores are read from each quoted sentence on its own, behind a new `SHOW_ANSWER_METRICS` switch (true), and appear only where the answer does; `SHOW_METRICS` stays false for cards and the table (one answer-only exception to SPEC-011 D3), and T-019 stays open. Results show 10 per page (`PAGE_SIZE`), with a pager above and below; the answer still reads every result, and `RETMAX` is unchanged. The search page gains floating "Back to top" and "Go to bottom" buttons and three example questions. `SHOW_ANSWER` stays false, so the public site shows pages, scroll buttons and examples but no answer. Sign-off needs Max's review of the scores for the 10 eval questions with 0 wrong values (AC14). Built after M4's gate sign-off (D8). Thresholds unchanged. Plan: [SPEC030_BUILD_PLAN_12132026](../docs/superpowers/plans/SPEC030_BUILD_PLAN_12132026.md).

## SIGNOFF-M4-20261213: the M4 gate passes

**Signed off by Max, 2026-12-13 12:58 EST** ("M4 gate signed off, start Task 1"; recorded at 14:24 EST from Max's "yes add the M4 sign-off row"). Gate M4.G: AC17 and AC18 pass, and the privacy notice matches the site's real requests. Max's words are the sign-off; the checks below were re-run when this row was written, as a record, not as the gate run.

| Check | Result |
| -- | -- |
| AC18 (`web/tests/workflows.test.ts`) and the privacy notice (`web/tests/privacy-notice.test.ts`) | 2 files, 77 tests passed at `c6ac5ba` (re-run 2026-12-13 14:24 EST) |
| AC17 (`web/e2e/admin.spec.ts`) | Browser test, run on Max's machine; the sandbox can't run it |
| M4 build (SPEC-029) | `/admin` from committed results `322dc14`; privacy-notice host test `c71b60e`; final-review fixes `c357e21`, closed in `a0eb63f` |

## SIGNOFF-SPEC-030-20261213: answer scores, a summary written by code, pages of 10, scroll buttons and example questions

**Signed off by Max, 2026-12-13 about 15:07 EST:** "AC14 reviewed, 0 wrong values, sign off SPEC-030". [SPEC-030](../docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md), built from [SPEC030_BUILD_PLAN_12132026](../docs/superpowers/plans/SPEC030_BUILD_PLAN_12132026.md).

| Check | Result |
| -- | -- |
| AC14, Max's review of the scores for the 10 eval questions | 0 wrong values (Max, answers-eval build) |
| Unit tests and types at `c6ac5ba` | vitest 67 files, 1,497 tests passed; tsc 0 |
| Browser tests | `build:e2e` and `e2e` passed on Max's machine before `c6ac5ba` was committed; `check_committed.sh` passed |
| Reviews | Each of Tasks 1–6 passed its spec and quality review (Tasks 3, 4 and 5 after fix rounds); the whole-branch review passed after one fix wave (live harnesses count across pages, examples below the submit button, the bottom pager returns to the top, "1 year") |
| Deploy | `116f602` pushed; CI deploy passed; the public site shows pages and examples, and no answer or scores (`SHOW_ANSWER` false) |

Still open after sign-off: 21 deferred Minor findings, listed as `S30-*` in [DEFERRED_MINORS_12132026](DEFERRED_MINORS_12132026.md) for T-053; SPEC-030's "What I learned" section, which Max writes; the answer-flow diagram ("findings, by code" after `output_guard`) and the user manual (pages, scroll buttons, examples) as follow-ups. Turning the answer on for the public site stays its own decision (SPEC-019 D1). Thresholds unchanged.

## AMEND-SPEC-027-A2-20261213: the MedCPT load budget is 300 s

**Accepted by Max, 2026-12-13 17:52 EST** ("I'll accept A2; you draft the row", T-053 triage; "yes, add the A2 row and close m7"): [SPEC-027](../docs/specs/SPEC-027-medcpt-on-webgpu.md) amendment A2 sets `MEDCPT_LOAD_TIMEOUT_S` to **300** (was `null`), by D3's rule `ceil(4 x 70.328 / 30) x 30` on the slower of the two measured cold loads (`loadMs` 70328 in `eval/results/rank-run-2026-12-13T00-42-31Z.json`; the earlier run's 63796 would give 270 s). `web/lib/config.ts` already holds 300. `SHOW_MEDCPT` stays `false` (D6); thresholds and the host list are unchanged. Closes deferred minor m7.

## AMEND-SPEC-029-A1-20261213: a skipped LangSmith upload shows as a warning on the run

**Accepted by Max, 2026-12-13 18:53 EST** ("Warn, stay green", fix-it round): [SPEC-029](../docs/specs/SPEC-029-admin-page-from-committed-results.md) amendment A1. When the weekly search eval runs in GitHub Actions without `LANGSMITH_API_KEY`, the upload still skips with exit 0, and now also prints a `::warning` annotation and a job-summary line. D4, D8, the workflow file and the thresholds are unchanged. Resolves ISSUE-027's remaining item once built.

## CLOSE-SPEC-017-20261213: SPEC-017 is closed

**Closed by Max, 2026-12-13 18:53 EST** ("Draft a closing row", fix-it round): [SPEC-017](../docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md) is closed. D1 is built as written (RELEASE-SPEC-017-D1-20261210). D3 is built: the live eval records the question words each grounding hold-back names. D2 (one change at a time while D1 was measured) and D4 (gate runs on `out-answers-eval/`) were overtaken: SPEC-023 changed the answer to quoting the sentences the model picks, and the M2 gate passed on that design (SIGNOFF-M2-20261211). No code, threshold or budget changes.

## SETTLE-SPEC-028-QUESTIONS-20261213: today's hook behaviour stands

**Chosen by Max, 2026-12-13 18:53 EST** ("Accept today's behaviour", fix-it round): the three open questions in [SPEC-028](../docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md) are settled as the hooks work now. (1) The Bash rule may block `git stash push` by mistake; that false positive is accepted. (2) `create_branch`, `create_pull_request` and `create_repository` stay allowed on the GitHub connector, because they don't change existing code on a branch. (3) `scripts/test_agent_hooks.sh` stays a local check and doesn't run in CI. No hook, test or workflow changes.

## ACCEPT-SPEC-031-20261214: metrics come from numbers code finds and the browser model labels

**Accepted by Max, 2026-12-14 19:29 EST** ("accept SPEC-031 and write the M5 build plan"): [SPEC-031](../docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md) is the new extraction approach SPEC-013 D5 requires for M5. Code lists every number in a paper's evidence sentences (D1); the pinned answer model only labels candidate IDs with one of the six kinds (D2); code checks each label and takes the value from the text (D3). Metrics show only from the model, for the visible page, once loaded (D4). Prompt tuning on the 90 development abstracts is capped at three changes and must reach precision ≥ 0.97 and recall ≥ 0.75 on each development set before the gate (D5). A fresh set of 30 PMIDs is picked and its sha256 recorded before prompt work, then labelled blind by Max (D6). The gate runs once, live on Max's machine, with SPEC-001 §6 thresholds unchanged (0.95 and 0.70 on at least 30 abstracts) (D7). No new model, host or cost (D8); `METRIC_LABEL_TIMEOUT_S` stays `null` until measured (D9); `SHOW_METRICS` stays `false` until the gate passes (D10). Unblocks the path to T-019; T-019 itself stays `blocked` until the M5 plan's gate task.

## ACCEPT-SPEC-032-20261214: the browser model may write a short prose summary of the quotes, shown only where a stricter check passes

**Accepted by Max, 2026-12-14 19:32 EST** ("accept SPEC-031, run the offline replay"; Option A). Drafted as SPEC-031 and renumbered [SPEC-032](../docs/specs/SPEC-032-a-prose-summary-by-the-model-only-after-a-stricter-check-passes.md) because another session's SPEC-031 was accepted first. This reverses SPEC-030 D3's out-of-scope line and narrows SPEC-023 D1/D2: the model may write at most 3 sentences about the quotes on the page, each checked by six rules (`checkSummary`), with the code summary kept as the fallback behind a new switch `SHOW_ANSWER_PROSE`. First step (D1): an offline replay of the check on the 69 sentences graded in SPEC-030's test. It passes only if 0 of the 27 unsupported get through and at least 15 of the 30 supported do. If it fails, the build stops and Max chooses between Options B and D. `SHOW_ANSWER` stays false, so the public site shows nothing new. Sign-off (D8) needs Max's grading of every prose sentence from two runs of the 10 eval questions, with 0 unsupported. Thresholds unchanged.

## FREEZE-METRIC-PMIDS-TEST4-20261214: the fourth metric test set's PMID list is frozen

**Frozen by Max, 2026-12-14 20:03 EST** (ran the picker, then "here's the test4 hash"): [SPEC-031](../docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md) D6. `eval/metric_test4_pmids.json`, written by `pick:test-pmids` at 20:00 EST from `score-search-2026-12-04T02-46-54Z.json` with the development labels and both earlier test lists excluded, holds 30 unique PMIDs and none of the 90 development PMIDs. Its sha256 is **`cab64f47784f3d4e5602f00bce94db59e4e53a9766f4d8a7dce85f37b3978c8c`**. It was recorded before any SPEC-031 prompt work (Task 3). No extractor runs on these PMIDs until the gate run (D7). Max labels them blind into `eval/metric_labels_test4.json`, whose sha256 gets its own row.

## CLOSE-SPEC-032-20261214: no model-written summary; the summary written by code stays

**Chosen by Max, 2026-12-14** ("stop here and keep the code summary"; Option D). [SPEC-032](../docs/specs/SPEC-032-a-prose-summary-by-the-model-only-after-a-stricter-check-passes.md)'s offline replay (D1) failed. With rule 4 as written, 5 of the 27 unsupported sentences passed (bar 0), and 22 of the 30 supported passed (bar at least 15). The cited-sentences-only variant V1 still let 1 unsupported sentence through. Nothing was built for the site: SPEC-023 D1/D2, SPEC-030 D3 and the `CLAUDE.md` rule that the model writes no text stand unchanged, and `SHOW_ANSWER_PROSE` was never added. ACCEPT-SPEC-032-20261214 above is closed by this row. Thresholds unchanged.

## DECISION-METRICS-WAITING-TEXT-20261214: a card says when its metrics are waiting or couldn't be read, not "Not stated"

**Chosen by Max, 2026-12-14 21:14 EST** ("add the waiting text before Task 8"; option A). Under [SPEC-031](../docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md) D4, a paper's metrics arrive only after the visitor loads the model and the paper has been labelled. Until then, cards and the comparison table said "Not stated in the abstract", which reads as the paper reporting nothing. Now, wherever metrics are shown: before the model is loaded the text is "Load the model to see metrics"; while a paper waits its turn it is "Reading the numbers…"; a paper whose labelling call timed out, failed or got an unreadable reply says "Couldn't read the numbers"; and "Not stated in the abstract" means the paper was labelled and nothing passed the checks. Display only: labelling, the checks, the score and the gate are unchanged, and `SHOW_METRICS` stays `false` (D10). Built as a small task before the M5 gate run (plan Task 8) so the final review covers it.

**Added by Max, 2026-12-14** ("yes, add the WebGPU state"): in a browser without WebGPU the model can never load, so instead of "Load the model to see metrics" cards and the table say "Metrics need a browser with WebGPU", using the same WebGPU check as the answer panel.

## DECISION-METRICS-PROMPT-CHANGE-1-20261215: the label prompt shows short IDs (c1, c2, ...), SPEC-031 D5 change 1 of 3

**Approved by Max, 2026-12-15 08:36 EST** ("yes, run dev2 and dev3 first, then short IDs"). The first dev1 runs (three on 2026-12-15, prompt sha256 `5255f52f946a8b7c06d51a69626d48cb573cf7d80e8ea7169b47afa9d5652dec`) labelled 30 abstracts each, but 55 of 58 labels named an ID that was not a candidate (`unknown_id`), so 3 numbers were kept. Each prompt line began with the sentence ID (`<pmid>:<n>: `) and each marker held the long candidate ID (`[[<pmid>:<n>#<k>: number]]`), and the 3B model did not copy those back. Change 1: the prompt marks candidates as `[[c1: number]]`, `[[c2: number]]`, ... in text order across the paper (`promptIds` in `web/lib/evidence/label-prompt.ts`), sends each sentence without its ID, and the system prompt says "The IDs are c1, c2, c3 and so on." `labelMetrics` maps each reply ID back to its candidate; any other ID, a long one included, is still dropped as `unknown_id`, and dropped labels name the candidate's own ID. D1's candidate IDs (`<sentenceId>#<k>`) are unchanged: only what the model sees changes, and values still come from the source text (D2, D3). New prompt sha256 `5980f1dc8c211e9aec4238443a7c045b34f8fd6b4256a276928b96669092026f`. Per D5, dev2 and dev3 run first with the original prompt, so the first scored run covers all three sets; change 1 is scored on all three after that. Thresholds, the kinds and the gate are unchanged.

## DECISION-METRICS-PROMPT-CHANGE-2-20261215: the label prompt tells the model to leave most numbers out, SPEC-031 D5 change 2 of 3

**Approved by Max, 2026-12-15** ("write prompt change 2"). Change 1 (sha256 `5980f1dc8c211e9aec4238443a7c045b34f8fd6b4256a276928b96669092026f`) ended the unknown IDs but labelled almost every number: dev1 precision 0.259 / recall 0.500, dev2 0.210 / 0.437, dev3 0.341 / 0.483 (`eval/results/score-metrics-2026-12-15T14-14-4[3-5]Z.json`). Across the three sets the wrong values were n 195, rr 127 (109 of them whole numbers), auc 115, or 35; the misses were hr 87, n 58, auc 25. Change 2 adds to the system prompt: most marked numbers are none of the six kinds; label a number only when its own sentence names its measure right before it, or, for n, says it is the whole population studied; if unsure, leave it out; n is never a count of events, deaths, cases or people with an outcome; a ratio or an AUC is almost never a whole number; and the abbreviations OR, aOR, HR and aHR. The short IDs, the checks (D3), the kinds and the thresholds are unchanged. New prompt sha256 `867b8f1c659ce515bdbe50ee390b68e6ba0ad4f0c6c394a0bcbc9a6d6cd8b7f1`. If change 2 does not at least roughly double precision on the three sets, the recommendation is to stop under D5 rather than spend change 3; that choice is Max's.

## DEV-STOP-SPEC-031-20261215: the development runs miss the D5 bar, M5 stops for Max's decision

**Approved by Max, 2026-12-15** ("Stop per D5", chosen when asked after change 2 was scored). SPEC-031 D5 lets the gate run only if every development set reaches precision ≥ 0.97 and recall ≥ 0.75 with at most three prompt changes. After the first scored run and two changes, no set is near the bar:

| Prompt (sha256) | dev1 P / R | dev2 P / R | dev3 P / R | Score files |
|---|---|---|---|---|
| Original (`5255f52f…`) | 0.667 / 0.017 | 0.409 / 0.071 | 0.273 / 0.078 | `eval/results/score-metrics-2026-12-15T13-52-0[0-3]Z.json` |
| Change 1 (`5980f1dc…`) | 0.259 / 0.500 | 0.210 / 0.437 | 0.341 / 0.483 | `eval/results/score-metrics-2026-12-15T14-14-4[3-5]Z.json` |
| Change 2 (`867b8f1c…`) | 0.280 / 0.647 | 0.215 / 0.492 | 0.352 / 0.543 | `eval/results/score-metrics-2026-12-16T01-19-4{0,2,3}Z.json` |

Change 2 told the model to leave out numbers it was unsure of; it labelled more (268, 288 and 179 values against 224, 262 and 164). Its wrong values across the three sets were n 216, rr 114, or 102 and auc 88, and 144 of them were whole numbers labelled as ratios or AUCs. A check on the development sets showed code lists 317 of the 358 labelled values as candidates (every hr, or, rr and follow_up; 76 of 81 auc; 72 of 108 n), so the recall ceiling on each set is above 0.75 and the model's labelling, not the number finder, is the limit. Change 3 is not spent: one prompt change would have to raise precision by about 0.6.

Under D5 and the M5 plan (Task 7 Step 3): the gate (D7, Task 8) is not run, `eval/metric_test4_pmids.json` stays unseen by any extractor, `SHOW_METRICS` stays `false` (D10) and `METRIC_LABEL_TIMEOUT_S` stays `null` (D9; Amendment A1 is not written). R4 and T-019 stay undelivered. The next step is Max's: close M5 as not passed, or approve a new approach by decision spec (for example a code-only finder for measures named right before their number or a different model under D8). The thresholds don't change.

## ACCEPT-SPEC-033-20261215: a learned scorer picks the metrics from code's candidates

**Accepted by Max, 2026-12-15** ("accept SPEC-033, write the M5 build plan"). [SPEC-033](../docs/specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md) replaces SPEC-031's browser-model labelling with one L2-regularised logistic regression per kind over binary features of the candidates `listCandidates` lists (which also gains space-grouped numbers and `million`/`billion`). The weights are trained deterministically on the 90 development abstracts by `npm run train:metric-scorer` in Max's terminal; no abstract text is saved. The development bar keeps SPEC-031 D5's numbers (precision ≥ 0.97, recall ≥ 0.75), now held out: each development set scored by a scorer trained on the other two, with at most three changes after the first scored held-out run. The gate is one `score:metrics` run on test4 (PMID list frozen in FREEZE-METRIC-PMIDS-TEST4-20261214, sha256 `cab64f47…`; labels hashed in their own row before the gate) at 0.95 / 0.70. `SHOW_METRICS` stays `false` until the gate passes. SPEC-031's labelling code stays in the repository, unwired. Thresholds unchanged.

## DECISION-SPEC-031-TRACKER-TASKS-20261215: T-059 recorded done, T-058 and T-060 removed as superseded; the hook leak is fixed in M5 plan Task 8

**Approved by Max, 2026-12-15 21:04 EST** (both proposals relayed from another session; Max chose "Yes, apply it" and "Yes, in Task 8"). In `00_PROJECT_TRACKER/tasks.yaml`, T-059 (SPEC-031 development runs) is done, with evidence f7ff0e7 and 5299076. Its runs were scored and ended in DEV-STOP-SPEC-031-20261215, and its dependency on T-058 is dropped. T-058 (SPEC-031 D6 test4 labels) and T-060 (SPEC-031 D7 gate) are removed because SPEC-033 supersedes them. T-066 says it replaces T-058, and T-067 says it replaces T-060. This overrides "Leave T-055 to T-060 as they are" in Task 1 Step 5 of the M5 SPEC-033 plan for T-058 to T-060 only. The tracker goes from 45 of 56 tasks done to 46 of 54. The freeze of the test4 PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214) still stands.

The carried SPEC-031 finding that `__loadSharedModel` and `createScriptedModel` ship in the public bundle is fixed in Task 8 Step 6 of `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md`, before the gate. Step 6 adds a post-build check on `out/` that fails while either hook is present, then a literal-guarded dynamic import. Thresholds, the gate and `SHOW_METRICS` are unchanged.

## DEV-STOP-SPEC-033-20261216: the first held-out run misses the D5 bar, M5 stops for Max's decision

**Approved by Max, 2026-12-16 08:05 EST** ("Stop now under D5", chosen when asked after the first scored held-out run). SPEC-033 D5 sets the bar at precision ≥ 0.97 and recall ≥ 0.75 for every development set, each scored by a scorer trained on the other two, with at most three changes after the first scored held-out run. The first run (`npm run train:metric-scorer`, Max's terminal, exit 1) missed it in every rotation:

| Held out | Trained on | Precision | Recall | Correct / found / labelled | Kinds fired | Rotation weights sha256 |
|---|---|---|---|---|---|---|
| dev1 | dev2 + dev3 | 1.000 | 0.345 | 40 / 40 / 116 | auc, hr, n | `ccab5b3a…` |
| dev2 | dev1 + dev3 | 1.000 | 0.500 | 63 / 63 / 126 | auc, or, hr, rr, n | `865bc439…` |
| dev3 | dev1 + dev2 | 0.933 | 0.483 | 56 / 60 / 116 | all six | `600fba2e…` |

Score files: `eval/results/train-metrics-heldout-<dev1|dev2|dev3>-2026-12-16T13-02-12Z.json`. A second run, `…-2026-12-16T12-58-21Z.json`, is identical apart from its date, so training is deterministic on real data. The final weights, trained on all 90 abstracts, have sha256 `33612f71401e39fc7acd632ab7cd8a9bfbf171bcac4a742a99a2035f420e0e5d`. They are kept as a record in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json` (Max's choice, 2026-12-16). `web/lib/evidence/metric-scorer-weights.json` stays the untrained placeholder, so weights that failed the bar are not the app's default and the Task 4 placeholder tests stay as they are.

Recall by kind (found / labelled): dev1 auc 8/19, or 0/11, hr 21/41, rr 0/13, n 11/26, follow_up 0/6; dev2 auc 13/28, or 1/1, hr 37/38, rr 5/5, n 7/45, follow_up 0/9; dev3 auc 17/34, or 2/2, hr 30/42, n 7/37, follow_up 0/1. The candidate finder is not the limit: it lists 116 of 116, 125 of 126 and 112 of 116 labelled values. The scorer is. Its largest weight is 1.2, and with a 0.98 precision floor per kind the thresholds stop early, so recall is below the patterns' 0.603.

The bar cannot be met in the dev1 rotation under the D4 threshold rule. The dev2 and dev3 sets hold 3 `or` and 5 `rr` labels, below `MIN_POSITIVES` (10), so those kinds never fire when dev1 is held out, and `follow_up` did not fire either. That leaves 30 of dev1's 116 labels unreachable, and caps its recall at 86 / 116 = 0.741. If a change made `follow_up` fire, dev1 would still need 87 of its 92 reachable values. The cause is how the labels are spread across the sets, so none of the three allowed changes (features, threshold rule, regularisation) is spent.

Under D5 and the M5 plan (Task 7 Step 3), Tasks 6 to 9 are not built or run. The gate (D7) is not run, `eval/metric_test4_pmids.json` stays unseen by any extractor, and `SHOW_METRICS` stays `false`. R4 and T-019 stay undelivered. The next step is Max's: close M5 as not passed, or approve a new approach by decision spec. The thresholds don't change. A possible label typo is noted for Max, not changed: dev3 PMID 40924423 has `follow_up` 112.9 years.

**Correction, 2026-12-16 (Max, fix-it-prompt):** the run order above is reversed. `…-2026-12-16T12-58-21Z.json` is the first run and `…-2026-12-16T13-02-12Z.json` the second; the two are identical apart from their date, so the numbers in this entry are unchanged.

## ACCEPT-SPEC-034-20261216: the metrics gate is closed as not passed, with two ways to reopen parked

**Accepted by Max, 2026-12-16** ("document both into a spec about the issue along with the above table in the response and add to lessons learnt for something to pickup on a later date … Move on and complete rest of the tasks"). [SPEC-034](../docs/specs/SPEC-034-metrics-gate-closed-with-two-ways-to-reopen.md) follows DEV-STOP-SPEC-033-20261216 and makes these changes:

- **T-019 is closed as not passed.** It stays `blocked`, because the tracker counts a gate task as passed only when it is `done`. R4 is not delivered in this release.
- **Metrics stay off and the rules stand.** `SHOW_METRICS` stays `false`, the thresholds are unchanged, and the test4 PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214) stays frozen and unseen.
- **T-063 to T-067 are removed as superseded.** The M5 build plan stops after Task 5.
- **The SPEC-033 code stays in the repository, unwired.** The app keeps the placeholder weights.
- **The test-hook fix becomes its own task, T-068.** It was plan Task 8 Step 6 and is built now.

Two ways to reopen are parked, recorded in [ISSUE-032](../00_LOGS/ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md) and the lessons pages:

- **D5, balanced 5-fold by paper:** every fold trains on at least 10 labels of each kind.
- **D6, more labelled development abstracts:** label until `or`, `rr` and `follow_up` each have at least 30 labels across at least 15 papers.

Reopening needs a new spec (D7). The tracker goes from 48 of 54 tasks done to 48 of 50, with T-068 in progress.

## DECISION-DEV3-LABEL-FIX-20261216: PMID 40924423's dev3 labels corrected from the abstract (follow-up unit, two group sizes)

**Approved by Max, 2026-12-16 09:21 EST** ("yes, write the decision row and fix the labels", after the label typo noted in DEV-STOP-SPEC-033-20261216 was checked against the abstract). Two labels of PMID 40924423 in `eval/metric_labels_test3.json` (dev3 since SPEC-013 D7) disagree with its abstract, which reads "Median (IQR) follow-up time was 112.9 (79.5-145.4) months" and "Among 269 470 veterans, 263 657 were enrolled in the WMP and 5813 underwent bariatric surgery":

| Label | Was | Now | Why |
|---|---|---|---|
| `follow_up` | 112.9, `"years"` | 112.9, `"months"` | The abstract gives months |
| `n` | 263657 and 5813 | removed | They are the two exposure groups that make up the 269 470 cohort, so `eval/schema.md`'s totals rule (DECISION-TEST3-LABEL-RULES-20261208 (3)) leaves them out. 269470 stays |

This reverses two rulings in FREEZE-METRIC-LABELS-TEST3-20261208, which recorded the follow-up as "112.9 years as read in the abstract" and took 269470 = 263657 + 5813 as a coincidence. Every other label of this paper matches the abstract (hr 0.21, 0.41, 0.49, 0.43, 0.6; n 269470). Claude changed only these three values, with a script that read only the labels file and kept its formatting byte for byte; the file still meets `eval/schema.md`: 30 papers, 114 values (auc 34, hr 42, n 35, or 2, follow_up 1; was 116 with n 37). sha256 of `eval/metric_labels_test3.json`: `d0cbb9f5ebb39e379f56464c2d492a7cf01d5708a53f0973f6dd99733aa3d383` (was `0368c1f62e65dd4bd9bf4e1566ae4b2c212e41e90f23d248100c2d3f14fdce18`).

No recorded result changes. The SPEC-031 and SPEC-033 development runs and the files in `eval/results/` were scored on the old file and keep its sha256; `follow_up` fired in no rotation, and SPEC-034 already closed the M5 gate as not passed. Thresholds, the test4 freeze and `SHOW_METRICS` (`false`) are unchanged. The corrected labels apply to any reopening under SPEC-034 D5 or D6.

## DECISION-M5-STAYS-CLOSED-20261217: metrics are not reopened in this release

**Decided by Max, 2026-12-17 19:58 EST** ("leave M5 closed", answering whether to reopen metrics by a new spec under SPEC-034 D7). M5 stays closed as ACCEPT-SPEC-034-20261216 left it:

- **No reopening spec is written.** Neither D5 (balanced 5-fold by paper) nor D6 (more labelled development abstracts) is started in this release.
- **Nothing in the tracker changes.** T-019 stays `blocked`, closed as not passed; the tracker stays at 49 of 50 tasks done. R4 is not delivered in this release.
- **The rules stand.** `SHOW_METRICS` stays `false`, the thresholds are unchanged, and the test4 PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214) stays frozen and unseen.

This closes the open question; it doesn't remove the way back. D5 and D6 stay parked in [ISSUE-032](../00_LOGS/ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md), and a later release can still reopen metrics by a new spec under SPEC-034 D7, using the dev3 labels as corrected in DECISION-DEV3-LABEL-FIX-20261216. Shipping MedCPT and shipping the public answer remain separate decisions, each needing its own decision spec.

## DECISION-SHOW-ANSWER-ON-20261217: the cited answer goes on for the public site (SPEC-019 D1)

**Accepted by Max, 2026-12-17 about 20:10 EST:** "Accept, write commit" (fix-it round). Proposed by Claude at 20:01 EST. Earlier in the round Max chose "Draft turn-on" in the fix-it round of 2026-12-17 ("Nothing goes live until you approve and push"). SPEC-019 D1 lets `SHOW_ANSWER` change only by a decision row naming both passing M2 gate runs and Max's review with 0 unsupported claims. From SIGNOFF-M2-20261211:

- **Gate runs (at least 7 of 10 in two runs):** `answers-2026-12-12T01-18-17Z` (10 of 10) and `answers-2026-12-12T01-26-00Z` (9 of 10), summaries in `cd075ab`.
- **Max's review:** 0 of 35 quotes unsupported (`eval/answer_review_spec024.json`, `cd075ab`).

The other items left open at sign-off are closed: T-021 and T-022 are done, and the final M2 review's Important 1 and 3 are fixed in `057b4f6` (chosen in ACCEPT-SPEC-025-20261211).

**What changes:**

- `SHOW_ANSWER = true` in `web/lib/config.ts`. `answerShown()` is unchanged, so setting the switch back to `false` is the rollback, with its own decision row.
- **The answer stays opt-in (SPEC-002 D4).** The results page shows the "Short answer" panel and its button. The model (about 1.8 GB) downloads only after the visitor clicks, and the privacy notice names the model hosts.
- **The scores come with it.** SPEC-030 D1 ties `SHOW_ANSWER_METRICS` (`true`) to `answerShown()`, so the panel also shows the summary written by code, the score chips and the score table, all taken from the quoted sentences. This is not the card metrics that SPEC-034 closed: `SHOW_METRICS` stays `false`, and cards and the comparison table show no scores.

**Tests changed, each replaced by a check of the new state, none skipped:**

| Test | Was | Now |
|---|---|---|
| `tests/config.test.ts` (SPEC-019 AC1) | `SHOW_ANSWER` is the literal `false`; `answerShown()` is false without the flag | The literal is `true`; `answerShown()` is true without the flag. New source checks pin `SHOW_ANSWER \|\| flag` and `answerShown() && SHOW_ANSWER_METRICS`, so a rollback still removes the answer and its scores |
| `tests/answer-slot.test.ts` (SPEC-019 AC2) | Off state through the unset flag | Off state (rollback) through a mock of `answerShown()`, plus a new test that the panel renders without the flag |
| `tests/privacy-notice.test.ts` | Off state through the unset flag | Off state through a mock, plus a new test that the notice names every model host, the size and "Built with Llama" without the flag |
| `tests/answer-panel.test.ts` (SPEC-030 AC6) | Scores off through the unset flag | Scores off through the existing `SHOW_ANSWER_METRICS` mock, on the public build without the flag |
| `e2e/metrics-off.spec.ts` (SPEC-019 AC3, D5) | The deployed build has no answer panel or button | The deployed build has the panel, its button and the model notice |
| `e2e/privacy-requests.spec.ts` | With the answer off, no model host is contacted | Before the button is clicked, no model host is contacted, and the notice names them |

SPEC-019 D4 and AC5 are unchanged: only the two test builds set `NEXT_PUBLIC_TEST_SHOW_ANSWER`, and `tests/workflows.test.ts` still checks that.

**Evidence before acceptance:** the full unit suite is 84 files, 1733 tests passed. `tsc --noEmit` and ESLint on the changed files are clean. The build and Playwright can't run in the sandbox (ISSUE-001: local ports blocked), so CI's `npm run build` and `npm run e2e` on the pushed commit are the browser check. No live answer run has been made on today's code; the M2 gate ran on the SPEC-024 code, and SPEC-030 added the scores and the summary written by code afterwards (signed off 2026-12-13).

**Follow-up, 2026-12-17 20:21 EST ([ISSUE-033](../00_LOGS/ISSUE-033_ci-browser-test-still-expects-answer-off-tag-on-admin-page_12172026.md)):** CI run 50199496781 on `608526a` failed one browser test, `e2e/admin.spec.ts` "switched-off kinds carry Off on the site", which still listed `answers` as switched off; the deploy was skipped and the site stayed at `4456cbc`. The admin page is right: its answer section drops the tag because `SHOW_ANSWER` is `true`. The test now checks that `rank` and `metrics` carry the tag and that `answers` and `search` carry none. The other 85 browser tests passed, including both changed guards.

## ACCEPT-SPEC-036-20261218: the site takes the classic theme design, in light and dark

**Accepted by Max, 2026-12-18 about 07:45 EST:** "Approve SPEC-036". Before that, Max chose the full redesign now, Geist bundled with the site and the labelled Light/Dark switch (answers to Claude's questions, 07:36 EST). The design is the "Classic · light and dark themes" board on the design canvas, with the palette of the React Bits Pro Arclight template (colour values only; no template code, copy or assets).

**What changes ([SPEC-036](../docs/specs/SPEC-036-the-site-takes-the-classic-theme-design.md) D1–D11):** the palette in `web/app/globals.css` for both themes, Geist and Geist Mono from the `geist` package (1.10.0, OFL-1.1, exact pin), the labelled switch replacing the unused icon toggle, a new header and hero, the "How it works" strip, three columns from `xl` (filters, results, answer), restyled cards, table, filters and query box, the answer panel dark in both themes, and the "Why trust it" card. The graph, checks, allowlist, CSP, budgets and thresholds are unchanged. Every list in the board that needs new PubMed data or new behaviour waits for its own decision (SPEC-036, Out of scope).

**One wording change from D11:** the trust card's link reads "See the eval scores", not "Eval scores and deploys", so the home page keeps one link with that name for `e2e/admin.spec.ts`.

**Evidence before acceptance of the build:** the full unit suite is 86 files, 1833 tests passed (new: `tests/theme.test.ts`, `tests/run-strip.test.ts`, and SPEC-036 blocks in `tests/results-components.test.ts` and `tests/answer-panel.test.ts`). `tsc --noEmit` and ESLint are clean. `npm run build` stops in the sandbox because Turbopack's CSS step binds a local port (ISSUE-001); `next build --webpack` with `NEXT_PUBLIC_BASE_PATH=/papergraph-lite` passes, and so do `csp-first`, `check-medcpt-output`, `check-no-test-hooks` and `check:css`. The font files ship under `/papergraph-lite/_next/static/media/`. Playwright can't reach a local server from the sandbox, so CI's `npm run build` and `npm run e2e` on the pushed commit are the browser check, including the new header test in `e2e/static.spec.ts`. A manual check in the in-app browser at 1440 px and 375 px, in both themes, showed the layout, a live search, the scripted answer, Geist loaded, no console errors and no sideways scroll.

## ACCEPT-SPEC-037-20261219: paper details and narrow-down filters from the PubMed record the site already fetches

**Accepted by Max, 2026-12-19 about 10:56 EST:** "Approve SPEC-037", as written. Proposed by Claude at 10:54 EST, after a Playwright check of the live site that found the board's card details, MeSH row, Cite, Copy PMID, year chart and narrow-down filters missing.

**What changes ([SPEC-037](../docs/specs/SPEC-037-paper-details-and-narrow-down-filters.md) D1–D11):** the parser reads authors, volume, issue, pages, DOI and each MeSH term's major-topic flag from the efetch response the site already gets; the card shows the author line, `year;volume(issue):pages`, the DOI link, "· iCite", the MeSH row, a Cite panel (AMA, APA, NLM) and Copy PMID; the sidebar gets a year chart of the loaded papers, study-type checkboxes with counts and "Hide retracted papers" (off by default). The three choices in the proposal stand: all three citation styles, a display-only year chart, hide retracted off. No new request, address, CSP or privacy-notice change; the new fields never reach the model, the checks or the ranking (D2).

## DECISION-POST-GATE-SITE-PHASE-20261219: site design work after the gates gets its own tracker phase

**Decided by Max, 2026-12-19 about 11:16 EST** (fix-it round, recommended options chosen):

- **New phase "Site design (after the gates)",** with no gate. It holds site work that ships after M0 to M4 were signed off and that no milestone gate covers.
- **T-070 (SPEC-036) moves from M1 to the new phase,** so M1 goes back to the work its 2026-12-04 gate covered (22 points).
- **T-071 records SPEC-037 as done** in the new phase, with evidence `d9656c2`, the SPEC-037 file and ACCEPT-SPEC-037-20261219. The live site carries it: the deploy at 11:15 EST (last-modified 16:15:01 GMT) serves Copy PMID, the AMA style and MeSH terms.
- **Parked work keeps counting.** T-069 stays at 5 points in "Later", so the backlog stays visible and percent complete stays below 100%.
- **T-019 stays `blocked`,** closed as not passed (Max, 2026-12-19, reaffirming DECISION-M5-STAYS-CLOSED-20261217).
- **`.claude/launch.json` is gitignored:** it is local preview-server config.

## DECISION-CLOSE-RELEASE-1-20261219: release 1 is final and the project is concluded

**Decided by Max, 2026-12-19 about 13:08 EST:** "Approve as written", accepting the draft Claude proposed at 13:06 EST. Before that, Max answered Claude's questions with "Close release 1 as final", "Keep both, final 92.6%" and, for the closeout, "Closure decision + final status". The site live at https://datagodzilla.github.io/papergraph-lite/ is the finished product of this project. Its code is as of `d9656c2` (SPEC-037), and it was deployed by CI run 50516715532 on `87c2ac0`.

**What release 1 delivers:** live PubMed search with iCite metrics and ranking (M1, M3), the cited short answer written by the model in the visitor's browser, opt-in and checked (M2, DECISION-SHOW-ANSWER-ON-20261217), the admin page (M4), and the site design and paper details added after the gates (SPEC-036, SPEC-037). Gates M0 to M4 are signed off.

**The two open tasks stay in the tracker as accepted residuals,** so the final record reads 92.6% (88 of 95 points), 51 of 53 tasks, 5 of 6 gates:

- **T-019, the M5 metrics gate:** stays `blocked`, closed as not passed (ACCEPT-SPEC-034-20261216, DECISION-M5-STAYS-CLOSED-20261217). R4 is not delivered. `SHOW_METRICS` stays `false`, and the thresholds and the test4 freeze (FREEZE-METRIC-PMIDS-TEST4-20261214) are unchanged.
- **T-069, MedCPT ranking on the public site (SPEC-035):** stays `todo` in "Later", not started. `SHOW_MEDCPT` stays `false`.

**After closure:**

- **No new build work is planned.** The site stays deployed as it is.
- **Any later change needs a new decision row first.** That includes a dependency or security update, reopening metrics (SPEC-034 D7, with the dev3 labels as corrected in DECISION-DEV3-LABEL-FIX-20261216) and shipping MedCPT (SPEC-035). A new release would start from such a decision.
- **Baseline v1 stays `proposed`,** so the tracker keeps reading AMBER. That status reflects the open baseline and the closed gate, not unfinished work.
- **The 16 issue-log entries at `workaround` stay as they are.** Each one already says what remains.
