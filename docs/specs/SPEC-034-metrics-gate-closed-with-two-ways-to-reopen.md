# SPEC-034: The Metrics Gate Can't Be Passed With Today's Labels, So M5 Closes It and Parks Two Ways to Reopen
*Created: 2026-12-16 08:20 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-16)**: "document both into a spec about the issue along with the above table in the response and add to lessons learnt for something to pickup on a later date … Move on and complete rest of the tasks" (ACCEPT-SPEC-034-20261216). Follows DEV-STOP-SPEC-033-20261216 |
| Changes | SPEC-033 D6 to D8 (test4 is not labelled, the gate doesn't run, the page shows no scorer metrics); SPEC-001 R4 (not delivered in this release); SPEC-013 D5 (metrics reopen only by a new spec that cites this one); M5 plan `docs/superpowers/plans/M5_BUILD_PLAN_12152026.md` (halted after Task 5; Task 8 Step 6 moves to T-068) |
| Milestone | M5, "Metrics (new approach)": T-019 and T-063 to T-068 |
| Issue | [ISSUE-032](../../00_LOGS/ISSUE-032_metrics-gate-cannot-be-reached-with-the-current-labels_12162026.md) |

<!-- toc -->
## Contents

- [Context](#context)
- [What Each Remaining Task Needed](#what-each-remaining-task-needed)
- [Grilled](#grilled)
- [Options Considered](#options-considered)
- [Decisions](#decisions)
- [Consequences](#consequences)
- [Acceptance Criteria → Tests](#acceptance-criteria--tests)
- [For a Non-Technical Reader](#for-a-non-technical-reader)
- [What I Learned](#what-i-learned)
- [Out of Scope](#out-of-scope)

<!-- /toc -->

## Context

Two approaches to reading key study numbers from abstracts have now missed the development bar, so the metrics gate (T-019: precision ≥ 0.95, recall ≥ 0.70 on the frozen test4 set) has never been run:

| Approach | Spec | Where measured | Precision | Recall | Record |
|---|---|---|---|---|---|
| Hand-written patterns | SPEC-010, SPEC-013 | Third test set | 0.897 | 0.603 | GATE-M1-METRICS-FAIL-20261208 |
| Browser model labels code's candidates | SPEC-031 | Development sets, prompt change 2 | 0.215 to 0.352 | 0.492 to 0.647 | DEV-STOP-SPEC-031-20261215 |
| Learned scorer over code's candidates | SPEC-033 | Held out by set | 0.933 to 1.000 | 0.345 to 0.500 | DEV-STOP-SPEC-033-20261216 |

The SPEC-033 run showed two causes:

- **The measurement can't be passed.** SPEC-033 D5 holds out one whole development set at a time. The `or` and `rr` labels are concentrated in dev1: 14 `or` labels sit in 6 papers and 18 `rr` labels in 6 papers. So when dev1 is held out, training holds 3 `or` and 5 `rr` labels, below `MIN_POSITIVES` (10). Those kinds never fire, which caps dev1's recall at 0.741.
- **The scorer is short of data.** Across the three rotations it found 159 of the 358 labelled values (0.444): `n` 25 of 108, `auc` 38 of 81, `follow_up` 0 of 16. The candidate finder isn't the limit, because it lists 353 of the 358.

**The bottom line:** T-019 can't be *passed* today, and there is no shortcut that keeps the rules. Lowering 0.95 / 0.70, or reading test4 before the gate, are both ruled out. It can be *completed*, by closing it as not passed, which is what SPEC-013 did for the M1 metrics gate. Max chose to close it, record why, and park the two most promising ways to reopen it for a later date.

## What Each Remaining Task Needed

The state of every halted or blocked M5 task on 2026-12-16, and what this spec does with it:

| Task | What's wrong | Workaround | This spec |
|---|---|---|---|
| T-063 `score:metrics` with the scorer (plan Task 6) | Nothing in the code; it only serves a gate a stopped approach can't reach | Build it only after a development pass | Removed (D2); part of a reopening spec |
| T-064 development runs (plan Task 7) | The by-set rotation can't reach the bar (dev1 capped at 0.741) | Balanced 5-fold by paper (D5) | Removed (D2); first run is on record |
| T-065 metrics on the page (plan Task 8) | Halted with the rest; also held an unrelated fix in its Step 6 | Split Step 6 out | Removed (D2); Step 6 becomes T-068 (D4) |
| T-066 test4 labelled blind (Max) | Nothing; can be done any time before a gate | Wait for a development pass | Removed (D2); test4 stays frozen and unseen |
| T-067 the gate run (Max) | Needs T-064 to T-066 first | None, by design: one run after a pass | Removed (D2) |
| T-019 the metrics gate | Blocked since M1; no approach has passed development | A passing approach, or closing it as not passed | Closed as not passed (D1) |

## Grilled

| Question | Answer |
|---|---|
| Is there really no workaround for T-019? | No shortcut that keeps the rules. Lowering the thresholds or looking at test4 early would make the gate meaningless. The legitimate routes (D5, D6) need more work and still might not pass, so they're parked, not dropped |
| Why close it now instead of trying SPEC-033's three changes? | The dev1 rotation can't reach 0.75 under its own rules, whatever the changes do. Spending them would be tuning toward a bar that can't be met |
| Does closing it lose anything? | No. Metrics have been off since M1 (`SHOW_METRICS = false`). The SPEC-033 code, the result files, the trained weights and the test4 freeze all stay on record, so a later attempt starts where this one stopped |
| Which way to reopen is most likely to work? | More labels (D6), ideally measured with D5's folds. The scorer is short of data more than it's badly designed. Balanced folds alone reach at most about 0.53 recall before any change |

## Options Considered

| Option | What it changes | Odds and cost |
|---|---|---|
| **A. Balanced 5-fold by paper (SPEC-034 draft)** | How the development bar is measured | Low odds (about 0.53 recall before changes); four short runs, then M5 ends |
| **B. Label more development abstracts** | More training data. 358 labels is small, and `or`/`rr` come from only 6 papers each | The real lever for a learned scorer. Costs Max's time, perhaps 30–60 more abstracts, and needs its own spec |
| **C. Narrow what the metrics feature covers** | The R4 scope. For example, only `hr` and `n`, the kinds with the most examples | A product decision by spec. It must be justified on product grounds, not to make the gate easier |
| **D. Close T-019 as not passed now (chosen)** | Nothing more is built now | Zero cost. Metrics stay off (`SHOW_METRICS` false), as they have since M1. A and B are parked below |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **T-019 is closed as not passed.** Its status stays `blocked`, because the tracker counts a gate task as passed only when it is `done`, and this gate did not pass; its note says it is closed. R4 (key study numbers) is not delivered in this release. `SHOW_METRICS` stays `false`, and the thresholds don't change. The test4 PMID list (FREEZE-METRIC-PMIDS-TEST4-20261214, sha256 `cab64f47…`) stays frozen and unseen by any extractor, so a later gate can still use it | An honest end to M5 without weakening the gate |
| D2 | **T-063 to T-067 are removed as superseded,** as T-058 and T-060 were after the SPEC-031 stop. The M5 build plan stops after Task 5; its Tasks 6, 7, 8 (Steps 1 to 5) and 9 are not built | They only serve a gate this spec closes |
| D3 | **The SPEC-033 code stays in the repository, unwired.** `metric-features.ts`, `train-metric-scorer.ts`, `metric-scorer.ts`, `metric-checks.ts`, `train-run.ts` and `npm run train:metric-scorer` keep their tests. `metric-scorer-weights.json` stays the untrained placeholder; the trained weights are kept in `eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json`. Nothing on the page calls the scorer | A reopening starts from working, tested code (as SPEC-031 D9 kept its labelling code) |
| D4 | **The test-hook fix is split out as T-068 and done now.** Plan Task 8 Step 6 (the scripted test model and `__loadSharedModel` ship in the public bundle, inert at runtime) is about the answer model, not metrics. It is built test-first as written there: a literal-guarded dynamic import, and `scripts/check-no-test-hooks.mjs out` appended to `build` | A real defect in the public site shouldn't wait on a closed gate |
| D5 | **Parked way to reopen, A: balanced 5-fold by paper.** A fixed fold file (`eval/metric_dev_folds.json`, written by a deterministic rule that spreads the rarest kinds first, hashed before any run) splits the 90 development abstracts into 5 folds of 18. Every fold trains on at least 10 labels of each kind (checked on 2026-12-16: `or` 10–12, `rr` 13–15, `follow_up` 12–13; plain folds by PMID order leave 6 `rr` and 9 `or`, so they don't work). The bar is the pooled out-of-fold result at 0.97 / 0.75, plus dev3's slice at 0.95 / 0.70 as the check on the pattern features. The first run measures SPEC-033's scorer unchanged; then at most three changes; then DEV-PASS leads to the gate, or DEV-STOP ends the attempt | Removes the label-spread cap without changing the threshold rule |
| D6 | **Parked way to reopen, B: label more development abstracts.** Label new abstracts by `eval/schema.md`'s rules until `or`, `rr` and `follow_up` each have at least 30 labels across at least 15 papers. That's an estimated 30 to 60 abstracts, picked by a PubMed query written before labelling, never from test4, and frozen by sha256 like the other sets. Retrain, and measure with D5's folds | More examples is the lever a learned scorer responds to; 6 papers per rare kind is too few to learn from |
| D7 | **Reopening needs a new decision spec** that cites this one, picks D5, D6 or both, and keeps the thresholds and the test4 freeze. Until then metrics stay off | Keeps the next attempt pre-specified, as SPEC-013 D5 required |

## Consequences

- **Gets better:** M5 ends with an honest, recorded result, and nothing is left open. A real public-bundle defect gets fixed. The next attempt has a tested starting point, a known cause, and two designs ready.
- **Gets worse / trade-offs accepted:** the app ships without key study numbers. Visitors still see search results, highlighted evidence and the opt-in answer, but no extracted counts or ratios.
- **Effect on the ship threshold (SPEC-001 §6):** none. The Metrics row keeps 0.95 / 0.70, unmet and recorded as not passed.
- **Diagrams to refresh (`/archify`):** none. Metrics stay off.
- **Rollback:** reopen by a new spec under D7; T-063 to T-067 can be re-added from git history.

## Acceptance Criteria → Tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `tasks.yaml` validates: T-019 stays `blocked` with a closed-as-not-passed note, T-063 to T-067 are gone, T-068 exists | `bash ~/.claude/skills/project-tracker/scripts/run.sh status` |
| AC2 | `shared-model.ts` has no static import of the test model; the test model and `__loadSharedModel` sit behind the literal `process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1"` check | `web/tests/answer/shared-model-hooks.test.ts` |
| AC3 | `check-no-test-hooks.mjs` fails on a folder holding a hook, passes on a clean one, and fails on an empty or missing folder | `web/tests/answer/shared-model-hooks.test.ts` |
| AC4 | `npm run build` ends without a hook error (Max's terminal; the sandbox can't run `next build`) | Max's pasted build tail |
| AC5 | ISSUE-032 is in the issue log with this spec linked, and the lessons pages carry it as parked work | `tests/test_issue_log.py`, `00_LOGS/LESSONS/` |
| AC6 | `SHOW_METRICS` is still `false` and the thresholds are unchanged | `web/tests/evals/metrics-switch.test.ts` |

## For a Non-Technical Reader

PaperGraph Lite was meant to pull key numbers out of each study, such as how many patients took part or how strongly a treatment worked. Three methods have now been tried, and none was accurate and complete enough to pass the test set at the start. Rather than lower the bar, the project closes this feature for now and ships without it. The latest method mainly needs more worked examples to learn from, so the most promising way back is for the owner to label 30 to 60 more study summaries, then test it once more on the same untouched set. Nothing visitors see changes: these numbers were never switched on.

## What I Learned

*For Max to write.*

## Out of Scope

- Changing the pass marks, the label rules in `eval/schema.md` or the scorer's matching rule.
- Building D5 or D6 now. Each needs the reopening spec D7 asks for.
- Deleting the SPEC-031 or SPEC-033 code (D3).
- The answer-panel chips that still use `extractMetrics` (SPEC-030, behind `SHOW_ANSWER = false`). That stays Max's decision before the answer is switched on.
