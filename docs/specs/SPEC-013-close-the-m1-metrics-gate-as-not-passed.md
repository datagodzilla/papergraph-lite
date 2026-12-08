# SPEC-013: Close the M1-metrics gate as not passed, and move metrics to their own milestone
*Created: 2026-12-08 08:57 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-08)**: "accept SPEC-013 as written" (ACCEPT-SPEC-013-20261208) |
| Changes | SPEC-011 D2 (the M1-metrics gate); SPEC-001 §6 (the Metrics (M1) row stops being an M1 condition; its thresholds stay), §7 (the M1 row drops "metrics"), R4 (deferred); `00_PROJECT_TRACKER/tasks.yaml` (a new phase M5 and T-019's phase) |
| Milestone | M1 (closing it) and M5 (new) |

## Context

SPEC-011 split M1 into two gates. The M1 exit gate (search, with metrics off) was signed off on 2026-12-04. The
M1-metrics gate (T-019) ran once on the third fresh set, frozen by sha256 (labels `0368c1f6…`, PMID list
`724a275f…`), and failed: precision 0.897 (70 of 78) and recall 0.603 (70 of 116), against 0.95 and 0.70
(GATE-M1-METRICS-FAIL-20261208). Max then parked it (DECISION-PARK-T019-20261208). It's the third fresh set to
fail while each fix round raised the development-set scores.

The gate ran before the two independent reviews of the rules finished (ISSUE-014 rows 19 to 21), although SPEC-011 D7
asks for a clean review first. A diagnostic re-score at 13:57 UTC with the reviewed rules (`29978ae`) gave the
same 78 values and the same scores, so the order made no difference.

T-019 is worth 2 of M1's 24 points and can't become `done`, so M1 reads 92% even though everything M1 ships is
built and released. The tracker has no "closed, not passed" status.

## Grilled

| Question | Answer |
|---|---|
| Does this lower a threshold? | No. 0.95 and 0.70 stay for any future metrics gate, and the failed result stays on record |
| Why not run a fourth set now? | Three fresh sets failed in a row. The misses are sentence forms the rules don't cover, so another fix round would more likely fit the development sets again than generalise. Max rejected that path for now in the park decision |
| Why a new phase and not a new tracker status? | A phase needs no tracker schema change. A status such as `closed_unpassed` would have to be supported by the tracker tool, the dashboard and the matrix generator |
| Does the overall percent change? | No. T-019's 2 points stay in the total and stay not done. Only M1's own percent changes, to 100% |
| Is the metric code removed? | No. It stays in the repository with its tests, behind `SHOW_METRICS = false`, as development code for the next approach to compare against |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Close the gate as not passed and move T-019 to a new M5 "Metrics" phase (recommended) | M1 reads complete honestly; the failure stays on record; metrics have a clear home for later | One new phase in the tracker and the milestone figures |
| B. Add a tracker status `closed_unpassed` | T-019 stays in M1's history | Needs a schema change in the tracker tool, dashboard and matrix |
| C. Keep T-019 parked in M1 | No change | M1 reads 92% indefinitely, though nothing more is planned for it |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The M1-metrics gate is closed as not passed.** Its result stays GATE-M1-METRICS-FAIL-20261208. It is never recorded as passed, and its thresholds don't change | Closing it ends the attempt without rewriting the result |
| D2 | **M1 is complete with search only:** search, cards, highlights, study type, the comparison table and diagnostics, with metrics off (SPEC-011 D1). SPEC-001 §7's M1 row no longer includes metrics | That is what M1 built, gated and released |
| D3 | **A new phase, M5 "Metrics (new approach)", with gate "M5 exit gate", is added after M4.** T-019 moves to M5, keeps status `blocked`, and its blocker names SPEC-013. Its points stay in the overall total | M1's percent counts only M1's work; the overall percent stays honest |
| D4 | **`SHOW_METRICS` stays `false`** (SPEC-011 D3, unchanged). R4 is deferred to M5. The metric code and tests stay in the repository | Visitors see no unchecked number; the next approach can be compared against the current one |
| D5 | **Metrics resume only through a new spec for a different extraction approach** in M5. Its gate keeps SPEC-001 §6's thresholds (0.95 and 0.70 on at least 30 abstracts), on a fresh set picked and frozen before any rule change, labelled blind by Max, and run once after a clean review (SPEC-010 D2 and D3, SPEC-011 D6 and D7) | The lessons of three failed sets carry forward |
| D6 | **The 13:57 UTC run on the third set is a diagnostic, not a gate run.** `eval/results/score-metrics-2026-12-08T13-57-00Z.json` is committed with a decision row saying so | No one should read it later as a second attempt |
| D7 | **The third set becomes a development set,** like the first two (SPEC-011 D6). Its labels and PMID list stay frozen as they are | Its misses have been seen, so it can't be a fair test again |

## Consequences

- **Gets better:** M1 reads 100% and its record matches what shipped; metrics have a home and a clear way back.
- **Gets worse / trade-offs accepted:** the milestone figures gain an M5 node at 0%; R4 is not delivered in M1.
- **Effect on the ship threshold (SPEC-001 §6):** none. The Metrics row moves to M5 unchanged.
- **Diagrams to refresh:** the milestone figures (next progress sync) and the traceability matrix.
- **Rollback:** move T-019 back to M1 and remove the M5 phase; revert this spec's rows.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | The tracker shows M1 at 100% (22 of 22 points) and M5 with T-019 `blocked`; the overall percent is unchanged by the move | `bash ~/.claude/skills/project-tracker/scripts/run.sh status --json` before and after |
| AC2 | The traceability matrix and the summary hub build with the new phase, and their checks pass | `.venv/bin/python -m pytest tests/test_traceability_matrix.py`, `scripts/project_summary.py --check` |
| AC3 | `SHOW_METRICS` is still `false` | `web/tests/config.test.ts` (unchanged) |
| AC4 | `decisions.md` has the SPEC-013 acceptance row and the D6 diagnostic row, and the 13:57 score file is committed | review of the commit |

## For a non-technical reader

The first milestone, live search, is finished and public. Reading numbers such as hazard ratios out of abstracts
didn't reach its accuracy target on three separate tests, so we're closing that attempt as failed instead of
leaving it half-open. The site keeps working without those numbers. They'll come back later, under their own
milestone, with a different method and the same accuracy target.

## What I learned

*For Max to fill in.*

## Out of scope

- The new extraction approach itself (a later spec in M5).
- Any change to the thresholds or to the frozen label files.
