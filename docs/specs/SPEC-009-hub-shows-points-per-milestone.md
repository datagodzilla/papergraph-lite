# SPEC-009: The summary hub shows each milestone's points, and labels the project-wide task counts
*Created: 2026-12-03 18:18 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-03)**. Max chose option A, then asked for D7 (show in-review points) |
| Changes | SPEC-003 D1 and D4 (what the hub's Overview and the traceability matrix show); `_TEMPLATE` row V2-1 |
| Milestone | Between M1's build and the M1 gate. Tooling only: it doesn't change the app or any threshold |

## Context

The milestone figure in the status file and ETL log counts **points** from `tasks.yaml`. It reads "M1 Live search 0% (0 of 16 points)".

The summary hub counts **tasks**, leaving out gate tasks. Its M1 card reads "0 completed · 7 in progress · 0 not completed · 0% of 7", so 16 never appears outside the card's State text.

The Overview's top row also shows "5 · 7 · 9 tasks completed · in progress · not completed" right beside "current milestone: M1 Live search". Those are project-wide totals of non-gate tasks, but they read as M1's.

Max asked on 2026-12-03 why the hub doesn't show 0 of 16 for M1. The same code is in `_TEMPLATE/{{cookiecutter.project_slug}}/scripts/` (byte-identical to Lite's), so every generated project has the problem.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Add each milestone's points to its card, and label the top row as project-wide** | The hub matches the milestone figure. Nobody misreads the top row | A template change and a Lite copy, with tests |
| B. Relabel the top row only | Smallest change | The hub still never shows "0 of 16 points", so it and the figure keep disagreeing |
| C. Change nothing; explain the difference in the status caption | No code | Every reader of every generated project has to learn the difference |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Each milestone card shows its points** on its own line, under the task counts: `<done> of <total> points`. `<total>` is the sum of `points` over all of the milestone's tasks, gate task included. `<done>` is the sum over tasks with status `done`. The line appears in the hub's Overview cards and in the traceability matrix's milestone cards, both drawn by `traceability_matrix._counts` | These are the same rules `tracker_to_spec.py` uses for the milestone figure, so "0 of 16 points" matches it exactly |
| D2 | **Task counts don't change.** They still leave out gate tasks | The task bar shows work, and the gate is shown by the card's colour and State |
| D3 | **The top row says it's project-wide.** The third box's label becomes `tasks in the whole project: completed · in progress · not completed (gates not counted)`. A fourth box shows `<done> of <total> points in the whole project`, with the same rules as D1 | The row sits next to "current milestone", so it needs to say it isn't that milestone's |
| D4 | **A milestone with no points recorded** (total 0) shows `points not recorded` instead of `0 of 0 points` | Older trackers may not record points |
| D5 | **Template first, then Lite** (SPEC-003 D1 and D4). Change `_TEMPLATE/{{cookiecutter.project_slug}}/`, tests first, run the bake test (`_TEMPLATE/tests/test_bake.py`), then copy the changed files from the template into Lite. Lite's copies stay byte-identical to the template's. Add a dated line to template row V2-1 in `_TEMPLATE/README.md` | Workspace rule: proven tooling goes through `_TEMPLATE` |
| D6 | **No Jinja markers** (`{{`, `}}`, `{%`) in any changed template file, as SPEC-003 D2(d) requires | The template renders every file with Jinja |
| D7 | **The points line also shows work in review** (added 2026-12-03 at Max's request). D1's line becomes `<done> done · <review> in review · <rest> to do, of <total> points`, where `<review>` sums the points of tasks with status `review` and `<rest>` is everything else (`todo`, `in_progress`, `blocked`). All three parts always appear, even when zero. The done part still counts only `done` tasks, so the milestone's percent, colour and the tracker's numbers don't change. D3's fourth box uses the same split for the whole project | Finished work waiting for Max's review becomes visible, without counting it as done before Max says so. "Done" keeps one meaning across the hub, the tracker and the milestone figure |

## Consequences

- **Gets better:**
  - The hub and the milestone figure agree.
  - The top row can't be misread as the current milestone's counts.
  - Every new project gets the fix.
- **Gets worse:** each card is one line longer. The test fixtures need points on their tasks.
- **Ship threshold (SPEC-001 §6):** no effect. The app, its tests and its thresholds don't change.
- **Diagrams to refresh:** none. `PROJECT_SUMMARY.html` and `TRACEABILITY_MATRIX.html` are re-generated after the change.
- **Rollback:** revert the two scripts and their tests in the template and in Lite.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A milestone whose tasks have points 2, 3 and a gate task of 1, with the 2-point task `done`, the 3-point task in `review` and the gate `todo`, shows `2 done · 3 in review · 1 to do, of 6 points`, and its task counts still leave out the gate | `tests/test_traceability_matrix.py` (new test on `_counts` with a fixture milestone) |
| AC2 | A milestone whose tasks record no points shows `points not recorded` | `tests/test_traceability_matrix.py` |
| AC3 | The hub's Overview has a card for each milestone with its points line, and the top row's task box is labelled project-wide, with a fourth box giving the project's points | `tests/test_project_summary.py` |
| AC4 | Lite's real hub shows `0 done · 13 in review · 3 to do, of 16 points` for M1 and `9 done · 0 in review · 0 to do, of 9 points` for M0, with the tracker as it stands on 2026-12-03 | `tests/test_project_summary.py::test_real_project_renders_and_has_a_make_target` (extended) |
| AC5 | A freshly generated project passes its own tests, and no changed template file holds `{{`, `}}` or `{%` | `_TEMPLATE/tests/test_bake.py` |
| AC6 | Lite's two scripts and two test files are byte-identical to the template's | a `cmp` of each pair, quoted in the task report |
| AC7 | Moving a task from `review` to `done` moves its points from the in-review part to the done part, and the milestone's percent and colour change only then | `tests/test_traceability_matrix.py` |

## For a non-technical reader

The project's summary page now shows, for each milestone, how many points of work are finished, the same numbers the milestone picture uses, and how many are built but still waiting for Max's review. The project-wide figures at the top now say they cover the whole project. The page and the picture can no longer seem to disagree. Nothing in the website changes.

## What I learned

*For Max to fill in.*

## Out of scope

- Changing how points are assigned in `tasks.yaml`, or the tracker's own dashboard.
- Showing in-review points in the milestone figure. It's drawn by the global `project-status-update` skill (`render_milestones.py`), not by this project or the template. It keeps showing done points, which match the hub's done part.
- The missing build-workflow tab (`--check` FAIL); Max hasn't decided on that yet.
- Any app code under `web/`.
