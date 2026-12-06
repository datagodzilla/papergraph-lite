---
id: ISSUE-014
title: The metrics eval misses half the labelled values
created: 2026-12-04 04:35 EST
status: workaround
milestone: M1
area: eval
workflow_step: eval-harness
task: none
spec: SPEC-010, SPEC-011
command: npm run score:metrics
resolved:
commit:
pinned_by:
concepts:
  - precision and recall
  - rule-based extraction
  - development set versus test set
---

# ISSUE-014: The Metrics Eval Misses Half the Labelled Values

The M1 metric gate fails: the app's rules find 53% of the values in Max's 30 labelled abstracts, and 90% of the values it shows are correct.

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

Max ran Step 5's metric scoring on 2026-12-04, with the 30 abstracts labelled in `eval/metric_labels.json`. The gate in SPEC-001 §6 needs precision of at least 0.95 and recall of at least 0.70. The scorer exited 1. The excerpt below is from `eval/results/score-metrics-2026-12-04T09-29-41Z.json`:

```text
"threshold": {"abstracts": 30, "precision": 0.95, "recall": 0.7}
"papers": 30, "labelled": 115, "found": 68, "correct": 61, "ignored": 0,
"precision": 0.8970588235294118, "recall": 0.5304347826086957, "complete": true,
"reasons": ["precision 0.897 is below 0.95", "recall 0.530 is below 0.7"]
```

The 54 missed values, by kind:

```text
  22 hr
  14 n
  12 auc
   3 follow_up
   2 rr
   1 or
```

All 7 values shown wrongly are sample sizes (`n`), in two abstracts: 36315950 shows 281, 61, 12 and 172, and 39543648 shows 28, 12 and 11. The missed sample sizes run from 67 to 37,100,000. Eight of the 14 are 100,000 or more, and 370 and 67 are among them.

The search scoring from the same session passes: `score-search-2026-12-04T09-29-28Z-rescore.json` gives `hitAt5` 9 of 10 against a threshold of 8.

Session 13-papergraph-lite-84 saw this first and sent the evidence. This session checked it against the two result files. Neither file holds abstract text.

## Predict First

Answer these before you scroll:

1. Precision is 0.90 but recall is 0.53. What does that pair tell you about whether the rules are too loose or too strict?
2. All 7 wrong values are sample sizes in two abstracts, and both abstracts' real sample sizes were missed. How could a missed total and wrongly shown subgroup counts have one cause?
3. If you change the rules until these 30 abstracts pass, why can they no longer tell you whether the gate is met?

## Explanation

The rules in `web/lib/evidence/metrics.ts` are strict on purpose: a value is kept only when it sits right after a name the rules know, joined by `,` `:` `=` `of` `was` or a space. Low recall means many values are written in shapes the rules don't accept. Precision fails only on sample size. There, a number before a group word counts when a cue such as "enrolled" or "a total of" is next to it, which can pick up subgroup counts when the total is written another way.

*Added 2026-12-05 (fix-it session).* The two findings left open by SPEC-011 D5a, plus one new miss, come from three parts of the sample-size rule that don't know about disease names. A number inside a name (`type 2`, `stage 3`) is read as a size, because the label words guard only the thousands rule. A singular disease name ending in `-s` (`diabetes`) looks like a counted plural to the gap check added in fix C2, so `500 diabetes mellitus patients` is refused. And the `were included` cue has to come straight after the people word, so `312 patients with type 2 diabetes were included` has no cue. Approach steps 6 to 10 show each one.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The peer's counts are right | `jq` over the two result files (kinds, values and scores only) | The counts, the misses by kind and the 7 wrong values all match | Ruled in |
| 2 | Large sample sizes are missed because the rules can't read thousands separators | Read `INT` in `metrics.ts` | `INT` already reads `527,226`. Not yet ruled out: a space or thin space as separator, or "37.1 million". Small sizes (370, 67) are missed too, so separators can't be the whole cause | Open |
| 3 | Some ratio and AUC shapes aren't accepted | Read `RATIOS`, `CONNECT` and `AUC_SECOND` in `metrics.ts` | Shapes the rules don't accept: a bracketed abbreviation between name and value (`hazard ratio [HR], 0.79`), plurals (`HRs`, `AUCs`), and more than one value after one name (`HRs of 1.86, 2.15 and 1.69`). `AUC_SECOND` reads only one value after `vs` | Possible; not yet checked against the missed sentences |
| 4 | Trace each miss to its sentence | Fetched the 20 dev abstracts with misses or wrong values into the session scratchpad (never the repository) and printed only the sentences holding those values | Sample size: thousands written with a space (`n = 281 320` read as 281: all 7 wrong values come from that and from `n =` counts per predictor); words between the number and the people word; cues the rules don't know (`consisted of`, `Of the`, `with`, `million`). Ratios and AUC: a bracketed short name before the value (`[OR]`, `(RR) =`, `[aHR],`), intervals in square brackets, values listed after one name or a plural name, and bare `(v; lo-hi)` values in later sentences. Follow-up: `followed for a median of`, `4-month follow-up`. 51 of the 54 misses fall into these shapes | Ruled in; listed as D4 to D9 in [SPEC-010](../docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) |
| 5 | The round-2 rules meet the gate on the frozen test set | Official `score:metrics --labels ../eval/metric_labels_test.json` run, 11:22Z (`score-metrics-2026-12-04T11-22-46Z.json`, scores only) | Precision 0.943 (82/87), recall 0.651 (82/126): both below 0.95 / 0.70. Better than the dev run (0.897 / 0.530), but a FAIL. Open review findings at the time: N2 ("500 diabetes mellitus patients" gives no size) and a precision bug ("312 type 2 diabetes patients" gives n 2) | Ruled out for M1; [SPEC-011](../docs/specs/SPEC-011-publish-search-with-metrics-off.md) splits metrics into their own gate |
| 6 | The two open findings still reproduce on the committed rules (2026-12-05, fix-it session) | `extractMetrics` on made-up sentences, run from a session scratchpad script with `node --import tsx` | `Type 2 diabetes patients were enrolled.` gives n 2 (raw `2 diabetes patients`); `A total of 312 type 2 diabetes patients were included.` gives n 2, not 312; `We enrolled 500 diabetes mellitus patients.` gives nothing; `We enrolled 500 patients with diabetes mellitus.` gives n 500 | Ruled in: both findings are live |
| 7 | The `2` in `type 2` is read as a size because nothing marks it as a label | Read `N_GROUP`, `TIME_WORD` and `SIZE_WORD` in `metrics.ts`; tried `Stage 3 cancer patients were enrolled.` | `TIME_WORD` (which lists `stage`) only stops a number after it being read as the first group of a thousands number; nothing stops it being a size. `Stage 3 cancer patients were enrolled.` gives n 3, the same bug. For `312 type 2 diabetes`, `SIZE_WORD` must start with a letter, so the digit in the gap stops 312 from matching and the regex falls through to `2 diabetes patients`, cued by `were included` | Ruled in |
| 8 | N2 is the plural-noun gap check (fix C2) misreading `diabetes` | Compared `We enrolled 500 diabetes patients.` (n 500), `500 diabetes mellitus patients` (nothing) and `500 diabetic mellitus patients` (n 500) | `gapOk` checks every gap word except the last against `PLURAL_NOUN`; `diabetes` ends in `-es`, and `NOT_PLURAL` exempts only `-ss`, `-us` and `-is`, so it is taken as a counted plural noun and the gap is refused. With `diabetes` as the last gap word it is never checked, which is why the one-word gap works | Ruled in |
| 9 | A `with <condition>` phrase hides the enrolment cue (new miss, found 2026-12-05) | `312 patients were included.` against `312 patients with type 2 diabetes were included.` | The first gives n 312, the second nothing: `CUE_AFTER` must start right after the people word, and there is no cue before the number | Ruled in |
| 10 | The regression rows fail for these reasons before any fix | `npx vitest run tests/evidence/metrics.test.ts -t "M1-metrics fixes"` in `web/` | `Tests  5 failed \| 3 passed \| 253 skipped (261)`: the 5 bug rows fail; the 3 guard rows (`25 physicians prospectively recruited patients.` nothing, `We enrolled 500 patients with diabetes mellitus.` n 500, `312 patients with type 2 diabetes had higher HbA1c.` nothing) pass | Ruled in. Parked as a separate rule: `120 patients with 2 prior admissions were included.` gives n 2, because `admissions` is a group word |
| 11 | The three causes in rows 8, 9 and the "type 2" precision bug are the whole story | Fixed one cause at a time in `web/lib/evidence/metrics.ts`, re-running the same command after each (2026-12-06) | Cause 1, `SINGULAR_S` list in `gapOk`: `4 failed \| 4 passed`. Cause 2, optional `with <phrase>` in `CUE_AFTER`: `3 failed \| 5 passed`. Cause 3, `LABEL_BEFORE` skip in `findN` and `LABEL_PAIR` in `SIZE_WORDS`: `8 passed \| 253 skipped (261)`. Full suite `672 passed (672)`, `tsc --noEmit` and `eslint .` exit 0 | Ruled in: all 5 bug rows pass, the 3 guard rows stay green |

## Root Cause

*To fill in.* It isn't proved until the missed values are traced to their sentences.

## Reasoning

*To fill in.* Max chose option 1 in session 84 (relayed, to be confirmed here): the 30 labelled abstracts become a development set, the rules are fixed test-first with synthetic sentences, and the gate is scored on 30 new abstracts that Max labels. The thresholds don't change. Rejected: re-scoring the same 30 (the rules would be fitted to them) and lowering the thresholds. This goes in a decision spec, not here.

## Resolution

*In progress (2026-12-04 06:51 EST).* SPEC-010's rule fixes went through two reviewed fix rounds; the round-2 rules are the extractor of record (SPEC-011 D5a) with two findings still open, N2 and the "type 2 diabetes" precision bug, to be fixed in the M1-metrics round. The M1 gate failed on the frozen test set (step 5). Max accepted SPEC-011: metrics are switched off (`SHOW_METRICS = false`) so search can ship, and metrics get their own gate on a third set Max labels. When the switch is built and merged this entry moves to `workaround`; it closes only when M1-metrics passes.

*Workaround in place (2026-12-04 09:06 EST).* The switch is merged and green: commits e7047ac (SPEC-011) and c3fc2b7 (ISSUE-015), GitHub Actions run 47350059692 passed, including the metrics-off browser checks against the deployed build. Search ships with metrics hidden. What remains is the M1-metrics round (T-019): fix N2 and the "type 2 diabetes" precision bug, score the third set Max labels, and close this entry only if precision is at least 0.95 and recall at least 0.70.

*M1-metrics fix round started (2026-12-05 23:04 EST).* The third set is frozen and committed, so the rule fixes may begin (DECISION-M1-PICKFIRST-20261204). Max chose to fix all three sample-size misses, in explain-then-you-fix mode: the failing regression rows are in `web/tests/evidence/metrics.test.ts` (describe "M1-metrics fixes: sample size around disease names (ISSUE-014)"), and Max changes `web/lib/evidence/metrics.ts` until they pass. The fixes use only made-up sentences and the 60 development abstracts, never the frozen third set. Status stays `workaround`: the entry closes only when T-019 meets 0.95 / 0.70 on the third set Max labels.

*Rule fixes in (2026-12-06 14:55 EST).* Max's editor saves weren't reaching the file, so at Max's request Claude applied the three fixes Max had been walked through (Approach row 11): singular `-s` disease words no longer count as plurals in the gap, a short `with <condition>` phrase may come before the enrolment cue, and a number right after `type`, `stage`, `grade`, `class` or `phase` is a label, not a size, while `312 type 2 diabetes patients` still reads 312. All 8 rows and the full suite pass. Not yet committed. Next: Max labels the 30 third-set abstracts blind, the labels file's sha256 goes in `decisions.md`, and Max runs the one gate run. Status stays `workaround` until T-019 meets 0.95 / 0.70.

## Verification

*Not checked.* Closing this needs the gate run on the 30 new abstracts, with precision at or above 0.95 and recall at or above 0.70.

## Takeaways

*To fill in when the issue closes.*
