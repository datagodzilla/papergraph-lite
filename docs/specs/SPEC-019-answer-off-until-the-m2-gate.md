# SPEC-019: The Answer Stays Off the Public Site Until the M2 Gate Passes
*Created: 2026-12-09 22:59 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: "Accept, build it" (ACCEPT-SPEC-019-20261209) |
| Changes | SPEC-001 §6 (how "every M2 threshold to add the answer" is enforced), R13 to R15 display, AC12 and AC13 test builds. Follows SPEC-011's pattern for `SHOW_METRICS` |
| Milestone | M2 |
| Issue | [ISSUE-020](../../00_LOGS/ISSUE-020_cited-answer-went-live-before-the-m2-gate_12092026.md) |

## Context

On 2026-12-09, Max pushed `main` (`1194ca1..9b6ec1e`), and CI run 48467822263 deployed the opt-in cited answer
to the public site. The M2 gate was still open at 3 of 10 answered, with no answer reviewed. SPEC-001 §6
allows the answer only after "every M2 threshold". Nothing in the build enforced that.
`web/components/results/results-screen.tsx:190` mounts `<AnswerPanel>` on every build. M1 had a switch
for metrics (`SHOW_METRICS`, SPEC-011 D3), but M2 has none.

Max chose "Roll back, then add a switch" (relayed from the M0/M1 session, about 22:58 EST). Max re-runs
the search-only deploy (CI run 48209810031, `a17043b`) and sets `PAGES_ENABLED` to `false`. Deploys come
back once this spec is built.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. A build-time switch, `SHOW_ANSWER = false`, as SPEC-011 did for metrics** (recommended) | One place to turn the answer on, with evidence. Work on M2 keeps going on `main`. Same pattern Max already knows | One more test-only build flag |
| B. Keep deploys off (`PAGES_ENABLED` false) until M2 passes | No code | Search fixes can't ship while M2 is open. Relies on a repository setting that nothing tests |
| C. Build M2 on a branch, merge only after the gate | No switch | Long-lived branch, and the next merge of anything else risks the same leak |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **`SHOW_ANSWER: boolean = false` in `web/lib/config.ts`.** It changes only by a decision row that names both passing M2 gate runs (at least 7 of 10 each, DECISION-ISSUE019-FIX-20261209) and Max's review of the answers with 0 unsupported claims | SPEC-001 §6: the answer ships only after every M2 threshold |
| D2 | **`answerShown()` in `config.ts` is the one place that reads the test-only flag `NEXT_PUBLIC_TEST_SHOW_ANSWER=1`.** It returns `SHOW_ANSWER \|\| flag`. Never set the flag for a deployed build | Same shape as `metricsShown()` |
| D3 | **With the answer off, `results-screen.tsx` doesn't render `<AnswerPanel>`.** No answer button and no model download. The page doesn't say anything about an answer | Nothing a visitor can trigger loads the model |
| D4 | **The test builds turn it on.** `scripts/build-fake-model.mjs` (for `e2e/answer.spec.ts`) and `scripts/build-answers-eval.mjs` (for the live gate runs) set `NEXT_PUBLIC_TEST_SHOW_ANSWER=1`. `out-metrics-on/` and `out/` don't | The answer tests and the gate keep running on the real panel |
| D5 | **A CI guard on the deployed build.** The browser tests that run against `out/` (the `metrics-off` project) check that the results page has no answer panel or answer button. A unit test checks that `ci.yml` and the build scripts set the flag only for the two test builds. A deployed build with the answer on then fails CI before the deploy job | The leak happened because no test looked at what ships |
| D6 | **The graph, checks, model wiring and the live eval stay as they are.** `runAnswer` and its tests don't read the switch | M2 work continues, and the gate measures the same code that will ship |

## Consequences

- **Gets better:** the answer can't reach a visitor until the gate and Max's review say so. Search fixes can be deployed again.
- **Gets worse / trade-offs accepted:** one more test-only flag to keep out of deployed builds (D5 tests it).
- **Effect on the ship threshold (SPEC-001 §6):** unchanged; this spec enforces it.
- **Rollback:** set `SHOW_ANSWER` to `true` with its own decision row (D1).
- **Tracker:** a task for the switch in M2. Max adds it, or approves the project-tracker agent adding it.
- **Diagrams to refresh (`/archify`):** the component diagram, to show the switch on the results screen.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `SHOW_ANSWER` is exported from `config.ts` and is `false`. `answerShown()` is `false` without the flag and `true` with it | `web/tests/config.test.ts` |
| AC2 | With the answer off, the results screen renders no answer panel and no answer button. With it on, it renders the panel as today | component test for `results-screen.tsx` |
| AC3 | The deployed build `out/` has no answer panel on the results page | `e2e/metrics-off.spec.ts` (or a new spec in the `metrics-off` project) |
| AC4 | `e2e/answer.spec.ts` and the live eval run unchanged against builds with the flag set | existing tests, plus a check in `web/tests/evals/answers-guards.test.ts` that both build scripts set it |
| AC5 | Only `build-fake-model.mjs` and `build-answers-eval.mjs` set `NEXT_PUBLIC_TEST_SHOW_ANSWER`; `ci.yml` never sets it for the `build` step that makes `out/` | `web/tests/workflows.test.ts` |

## For a Non-Technical Reader

The cited answer appeared on the public site before it passed its test. We're taking it down and adding
an off switch, the same kind that already keeps unchecked paper numbers off the site. The switch stays off
until the answer passes its test twice and Max has read the answers. A check in the build fails if the
public site ever has the answer while the switch is off.

## What I Learned

*For Max to fill in.*

## Out of Scope

- The GitHub steps (re-running CI 48209810031, setting `PAGES_ENABLED`): Max does them.
- Any change to the M2 gate or its thresholds.
