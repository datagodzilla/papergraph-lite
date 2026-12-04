# SPEC-011: Publish search with metrics off, and give metrics their own gate
*Created: 2026-12-04 06:26 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-04)**: "accept SPEC-011 as written" (ACCEPT-SPEC-011-20261204) |
| Changes | SPEC-001 §6 (Ship threshold, Metrics (M1) row), §7 (M1 row), R4, R7, AC7, AC8. SPEC-010 (what happens after its test set failed) |
| Milestone | M1 |

## Context

The M1 metric gate failed on the frozen SPEC-010 test set: precision 0.943 (82 of 87) and recall 0.651
(82 of 126), against 0.95 and 0.70. The official run, at 11:22Z, gave the same result as the early run at 10:39Z, with `metrics.ts`
unchanged in between (`eval/results/score-metrics-2026-12-04T11-22-46Z.json`; the result files are in commit `e206755`, and the rules that produced them were still uncommitted, see D5a). The search
gate passed with 9 of 10 (`score-search-2026-12-04T09-29-28Z-rescore.json`). SPEC-001 §6 publishes search
only when **every** M1 threshold passes, so the passing search is blocked by the failing metrics. Max chose
to split them (option A, 2026-12-04).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Publish search with metrics off; metrics get their own gate** (Max's choice) | The part that passed can ship. No threshold changes. No number the gate hasn't cleared reaches a visitor | The first public release has no metrics. Sample size and metrics leave the table |
| B. Third round now, M1 stays whole | One release with everything | Another fix-and-label cycle before anything ships |
| C. Lower the thresholds | Ships everything now | SPEC-001 §6: a wrong number does more harm than a missing one. Rejected |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The M1 release gate is the search threshold plus AC3 to AC6 and AC8 to AC10, with metrics off.** No guardrail test may fail, as before. Max still signs off M1 and decides the first public release (SPEC-001 §7) | Search passed its gate. Metrics haven't, and they are a separate feature |
| D2 | **Metrics get their own gate, "M1-metrics"**, with SPEC-001 §6's thresholds unchanged (0.95 and 0.70 on at least 30 abstracts). It is scored only on a fresh set, as below | Splitting the gate must not lower it |
| D3 | **A build-time switch, `SHOW_METRICS`, in `web/lib/config.ts`, set to `false`.** Like the budgets, it changes only by decision. It turns on only with a decision row that names a passing M1-metrics result file | One place to turn the feature on, with evidence |
| D4 | **With `SHOW_METRICS` false:** the `extract` node in `lib/graph.ts` doesn't call `extractMetrics`, and each article carries `metrics: []`. Cards have no metrics section, and never say "Not stated in the abstract" about metrics, because that would claim something we didn't check. The comparison table drops the Sample size and Metrics columns. It keeps year, study type and citations, and its study-type and year filters | No unchecked number reaches a visitor, and nothing on the page says a value is absent |
| D5 | **The extractor and the scorer stay.** `lib/evidence/metrics.ts`, its tests and `npm run score:metrics` keep working whatever the switch says. The scorer calls `extractMetrics` directly, not through the graph | Work toward M1-metrics continues |
| D5a | **The extractor of record is SPEC-010's round-2 rules, committed as they are** (Max, 2026-12-04). These are the working-tree `metrics.ts` and `metrics.test.ts` that produced the 10:39Z and 11:22Z results. Commit `e206755` still holds the rules from before SPEC-010. The round-2 rules go into git unchanged, so the failing result can be reproduced from a commit. Their open review findings are recorded in ISSUE-014 and fixed in the M1-metrics round, not before the commit: N2 ("500 diabetes mellitus patients" gives no size) and a precision bug ("312 type 2 diabetes patients" gives n 2). With `SHOW_METRICS` false, neither reaches a visitor | Evidence has to match the code in git. Reverting would leave the committed results describing code that isn't in the repository |
| D6 | **The SPEC-010 test set is now a development set.** Its per-value misses have been seen, so 60 abstracts are now development data: `metric_labels.json` and `metric_labels_test.json`. A third set is picked by SPEC-010's D2 and D2a rule, skipping all 60, and frozen before any rule change. By the standing rule, Max labels it (SPEC-010 D3; the D3a exception was one time only) | SPEC-010's Consequences: rules changed after seeing a set's misses make that set a development set |
| D7 | **Before any gate run, both the PMID list and the label file are frozen by sha256 in `decisions.md`.** The gate is run once, after the rule review is clean. The run must report both hashes | On 2026-12-04, the gate ran before the label decisions and the review were finished (the 10:39Z run). A recorded label hash makes "decided before scoring" checkable |

## Consequences

- **Gets better:**
  - The search the gate passed can be published.
  - No number reaches visitors until it clears 0.95 and 0.70 on abstracts the rules haven't seen.
- **Gets worse / trade-offs accepted:**
  - The first release has no metrics, so Dana compares papers without sample sizes or effect sizes.
  - Another labelling round, done by Max, is needed before metrics appear.
- **Effect on the ship threshold (SPEC-001 §6):**
  - "Every M1 threshold to publish search" now reads "the search threshold, AC3 to AC6 and AC8 to AC10 to publish search with metrics off".
  - Metrics follow when M1-metrics passes.
  - M2 doesn't depend on the extractor: the answer's number check works on the cited sentences (R14).
- **Diagrams to refresh (`/archify`):** the component diagram, to show the switch on the `extract` node and the table columns.
- **Rollback:** set `SHOW_METRICS` back to `true`, which needs its own decision row.
- **Tracker:** a task for the switch in M1, and a task for M1-metrics. Max adds them, or approves the project-tracker agent adding them.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `SHOW_METRICS` is exported from `web/lib/config.ts` and is `false` | `web/tests/config.test.ts` (or the existing config test) |
| AC2 | With the switch off, `extract` returns `metrics: []` for every article and never calls `extractMetrics` | `web/tests/graph.test.ts` |
| AC3 | With the switch off, no card has a metrics section or the text "Not stated in the abstract" for metrics. Highlights, criteria and study type still show | component test, and `e2e/results.spec.ts` |
| AC4 | With the switch off, the table has no Sample size or Metrics column, and cards, table and filters still agree (the rest of AC8) | `e2e/results.spec.ts` |
| AC5 | `npm run score:metrics` gives the same results whatever the switch says | `web/tests/evals/` scoring test |
| AC6 | With the switch on, today's metric display tests pass unchanged. They run with the switch on, so none is deleted or loosened | the existing metric UI and e2e tests |
| AC7 | A gate run prints the sha256 of the PMID list and of the label file (D7) | scoring test |

## For a non-technical reader

The app's search passed its test, but reading numbers out of abstracts didn't. On new papers it showed
about one wrong number in 17 and missed a third of them. Rather than hold everything back, we'll publish
the search now and leave the numbers out until they pass the same test, on a fresh set of papers, with
the bar unchanged. Visitors get a working search sooner and never see a number we haven't checked.

## What I learned

*For Max to fill in.*

## Out of scope

- Any change to the thresholds or the scorer's rules, and any change to `metrics.ts` beyond committing round 2 as it is (D5a).
- Deciding when the first public release happens: that stays Max's M1 sign-off.
