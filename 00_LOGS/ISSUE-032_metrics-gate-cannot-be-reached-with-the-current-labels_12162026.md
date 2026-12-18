---
id: ISSUE-032
title: The learned metric scorer misses the development bar in every held-out rotation, so the metrics gate can't be reached
created: 2026-12-16 08:32 EST
status: workaround
milestone: M5
area: eval
workflow_step: eval-harness
task: T-019
spec: SPEC-034
command: npm run train:metric-scorer (from web/, Max's terminal)
resolved:
commit:
pinned_by:
concepts:
  - held-out evaluation by set vs by paper
  - class imbalance and minimum positives
  - recall ceiling from label spread
  - training data size for a learned model
---

# ISSUE-032: The Learned Metric Scorer Misses the Development Bar in Every Held-Out Rotation

The SPEC-033 scorer's first held-out run (M5) found every value it showed correctly in two of three rotations, but found less than half of the labelled values. The metrics gate (T-019) therefore can't be run. This entry is parked for a later date: SPEC-034 closes the gate as not passed and keeps two ways to reopen it.

<!-- toc -->
## Contents

- [Symptom](#symptom)
- [Predict First](#predict-first)
- [Explanation](#explanation)
- [Approach](#approach)
- [Root Cause](#root-cause)
- [Reasoning](#reasoning)
- [Resolution](#resolution)
- [Verification](#verification)
- [Takeaways](#takeaways)

<!-- /toc -->

## Symptom

`npm run train:metric-scorer` trains a scorer on two development sets and scores the third, three times; the SPEC-033 D5 bar is precision ≥ 0.97 and recall ≥ 0.75 in every rotation. Expected: at least recall above the old patterns' 0.603. What happened (exit 1):

```text
dev1 (trained on dev2 + dev3): precision 1.000, recall 0.345, missed (bar 0.97 / 0.75); kinds fired: auc, hr, n
dev2 (trained on dev1 + dev3): precision 1.000, recall 0.500, missed (bar 0.97 / 0.75); kinds fired: auc, or, hr, rr, n
dev3 (trained on dev1 + dev2): precision 0.933, recall 0.483, missed (bar 0.97 / 0.75); kinds fired: auc, or, hr, rr, n, follow_up
FAIL: a rotation missed the D5 bar
```

Before that, a first attempt at the run showed no output for about 1.5 hours, with nothing written (see Approach step 1).

## Predict First

Answer these before you scroll:

1. Precision is near perfect and recall is low. Is the problem more likely in the candidate finder (the numbers it lists) or in the scorer (which of them it picks)? What one count would tell you?
2. Only three kinds fired in the dev1 rotation, but all six in dev3's. What about the training data could switch a kind off?
3. If a kind can't fire, can any amount of tuning the features or weights still reach recall 0.75?

## Explanation

Each rotation trains one logistic regression per metric kind on the candidates of two development sets, then picks, for each candidate in the held-out set, the kind whose score clears its threshold by the most. Precision 1.000 means every value it showed was right; recall 0.345 means it showed only about a third of the values Max labelled. So it is very cautious: it says little, and what it says is right.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The silent first attempt is a slow trainer or a hung PubMed fetch | Timed `trainScorer` on synthetic data at real size (60 papers × 20–50 candidates); read the client's time limit and retry; ran the script in the sandbox with output to the scratchpad | One training takes 2.1–5.3 s, so the whole run takes 8–21 s; every request has a time limit and one retry; the sandbox run passed every input guard and stopped at the fetch in 1 s. The script prints only at the end, so a finished and an unstarted run look the same | Ruled out (the rerun finished in under a minute) |
| 2 | The runs are not reproducible | Compared the 07:58 and 08:02 result files, ignoring `date` | Identical | Ruled out |
| 3 | The candidate finder misses the labelled values | `coverage` in each result file | 116 of 116, 125 of 126, 112 of 116 labelled values were listed as candidates | Ruled out: the scorer is the limit |
| 4 | Recall is lost evenly across kinds | Counted found / labelled per kind from `missed` | dev1: or 0/11, rr 0/13, follow_up 0/6, n 11/26; dev2: n 7/45, follow_up 0/9; dev3: n 7/37, auc 17/34 | Ruled in: `n`, `follow_up` and kinds that didn't fire carry most of the loss |
| 5 | Some kinds can't fire in some rotations | Counted labels per kind per set; read `MIN_POSITIVES` (10) | `or` has 14 labels in 6 papers and `rr` 18 in 6, mostly in dev1. With dev1 held out, training has 3 `or` and 5 `rr`, so those kinds never fire; `follow_up` didn't fire either | Ruled in: dev1 recall is capped at 86 / 116 = 0.741, below 0.75, whatever the scorer does |
| 6 | The model is over-regularised | Read the final weights | Largest weight 1.2; the `or` model can't score above about 0.05; thresholds stop early under the 0.98 precision floor | Ruled in as a likely second cause; not tested (a change would spend one of D5's three) |
| 7 | 5-fold by paper removes the cap | Counted training labels per fold for folds by PMID order, then for balanced folds | By PMID order: fold 0 trains `rr` on 6, fold 4 `or` on 9 (cap returns). Balanced: `or` 10–12, `rr` 13–15, `follow_up` 12–13 | Balanced folds would remove the cap; but finding every `or` and `rr` value lifts recall only to about 0.53 |

## Root Cause

Two causes stack. First, the SPEC-033 D5 measurement can't be passed: holding out whole development sets leaves the rare kinds (`or`, `rr`, `follow_up`) with fewer than `MIN_POSITIVES` training labels in the dev1 rotation, which caps dev1's recall at 0.741. Second, 358 labels, with the rare kinds drawn from only 6 papers each, are too few for the scorer to learn `n`, `auc` and `follow_up` well enough. It reached 159 of 358 (0.444) across the rotations, even where its kinds fired.

## Reasoning

The options considered (the same table is in SPEC-034):

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Spend SPEC-033's three changes | Can't lift dev1 above 0.741, so it tunes toward an unreachable bar | No |
| A. Balanced 5-fold by paper | Removes the cap; about 0.53 recall before changes; low odds | Parked (SPEC-034 D5) |
| B. Label 30–60 more development abstracts | The real lever for a learned model; costs Max's time | Parked (SPEC-034 D6), ideally with A |
| C. Narrow the metric kinds | A product decision; must not be done to make the gate easier | No |
| D. Close T-019 as not passed now | Zero cost; metrics stay off, as since M1 | Yes (Max, 2026-12-16) |

## Resolution

Unblocked, not fixed. Per SPEC-034 (ACCEPT-SPEC-034-20261216):
- T-019 is closed as not passed.
- T-063 to T-067 are removed.
- `SHOW_METRICS` stays `false`.
- The SPEC-033 code and the trained weights (`eval/results/metric-scorer-weights-2026-12-16T13-02-12Z.json`) stay on record.
- The test4 PMID list stays frozen and unseen.

The records are DEV-STOP-SPEC-033-20261216 and the result files `eval/results/train-metrics-heldout-*-2026-12-16T1{2-58-21,3-02-12}Z.json`.

**What remains to fix:** a reopening spec (SPEC-034 D7) that picks way A, way B or both, then a development pass, then the one gate run. A label to check while there: dev3 PMID 40924423 has `follow_up` 112.9 years, possibly a typo for 12.9. *Update 2026-12-16 09:21 EST:* checked and fixed (DECISION-DEV3-LABEL-FIX-20261216). The abstract gives 112.9 **months**, so the unit is now `"months"`; its two exposure-group sizes (263657, 5813) were also removed under the totals rule. The dev3 labels' sha256 is now `d0cbb9f5…`.

## Verification

Not resolved, so there's no fix to verify. The parking is checked by the tracker (`bash ~/.claude/skills/project-tracker/scripts/run.sh status`: T-019 blocked and closed, no T-063 to T-067) and by `web/tests/evals/metrics-switch.test.ts` (`SHOW_METRICS` false).

## Takeaways

- **Concepts:** held-out by set vs by paper; class imbalance and a minimum-positives rule; a recall ceiling set by how labels are spread; training-set size for a learned model.
- **Recognise it faster:** before a held-out run, count each kind's training labels in every rotation. If any falls below the minimum-positives rule, the bar may be out of reach before the first run. Print progress from long-silent scripts, so a finished run and an unstarted one look different.
- **Notes to review:** [SPEC-034](../docs/specs/SPEC-034-metrics-gate-closed-with-two-ways-to-reopen.md), [SPEC-033 D4–D5](../docs/specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md), DEV-STOP-SPEC-033-20261216 in `00_PROJECT_TRACKER/decisions.md`.
