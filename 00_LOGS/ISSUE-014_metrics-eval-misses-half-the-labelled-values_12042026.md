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
| 12 | The fixes move the scores on both development sets (2026-12-07, Max's terminal, rules at `6429b73`) | `npm run score:metrics` (`score-metrics-2026-12-07T11-09-25Z.json`, labels sha256 `f69468e3…`) and `npm run score:metrics -- --labels ../eval/metric_labels_test.json` (`score-metrics-2026-12-07T11-09-42Z.json`, labels sha256 `6639242a…`); found values compared one by one with the 2026-12-04 runs (scores only) | First set: precision 0.968 (90/93), recall 0.783 (90/115), against 0.897 / 0.530 on 2026-12-04; the rules were fitted to this set, so it is not gate evidence. Second set: precision 0.943 (82/87), recall 0.651 (82/126), the same values found as the 11:22Z run, 0 added and 0 lost. The 2026-12-06 sentence shapes don't occur in it. Still wrong there: 4 sample sizes in two abstracts and 1 AUC. Most of the 44 misses are sample sizes, many large (7,000,000 and 5,400,000 among them), then AUC lists, RRs and follow-up | Ruled out for the second set: the Dec 6 fixes don't move it. It is the only set no rule has been fitted to since it was scored, so it predicts a third-set FAIL |
| 13 | The second set's 5 wrong values and 44 misses come from a few sentence shapes (2026-12-07) | Max saved the 30 records to the session scratchpad; offline `score:metrics --records-xml` reproduced 0.943 / 0.651; a scratchpad script printed only the sentences holding each value (nothing saved in the repository) | Wrong: 4 arm counts, `A (n = …) vs B (n = …)`, whose sum equals the labelled total found elsewhere in the same abstract (P1); 1 AUC written only as a range across studies, `AUC 0.60-0.99` (P2). Missed: `Of N patients` (2); millions (2); `k studies (n = …)` lists (6); follow-up wording (4); ratio names such as `incidence rate ratio` and `relative risk at 19.5 years` (3); an AUC written as a percentage, `59.1%` (1, the label is right); AUC wording with words between name and value (4); one-off sample-size wording (17); AUC lists after model names (5) | Ruled in. Max chose P1 and P2 for this round (DECISION-M1METRICS-SET2-ROUND-20261207). Regression rows in `web/tests/evidence/metrics.test.ts` ("Set-2 fixes P1", "Set-2 fixes P2"): `6 failed \| 7 passed \| 279 skipped (292)` before the fix |
| 14 | P1 and P2 remove the 5 wrong values and nothing else (2026-12-07) | Max's editor saves weren't reaching `metrics.ts` again (unchanged since 2026-12-06 14:55, empty `git diff`), so at Max's request ("just fix it") Claude added `dropArmCounts` after the loop in `extractMetrics` (P1) and a range check in `findAuc` (P2). Then `-t "Set-2 fixes"`, the full suite, `tsc`, `eslint`, and an offline second-set re-score from the scratchpad records, compared value by value with `score-metrics-2026-12-07T11-09-42Z.json` | `13 passed \| 279 skipped (292)`; full suite `711 passed (711)`; `tsc --noEmit` and `eslint .` exit 0. Second set: precision 1.0 (82/82), recall 0.651 (82/126); removed exactly the 4 arm counts and the AUC 0.6, added nothing. The first set was not re-scored (its records aren't in the scratchpad) | Ruled in for precision. Recall still below 0.70 on the second set |
| 15 | Shapes A to F are missed for rule reasons that made-up sentences reproduce (2026-12-07; Max chose the recall round A to F) | Probed made-up sentences for each shape with `extractMetrics`, read `findN`, `N_EQ`, `RATIOS`, the follow-up regexes and the SPEC-010 D6 tests, then ran `-t "Set-2 fixes [A-F]:"` | Every target sentence gives nothing today. A: `CUE_BEFORE` knows `of the` at a sentence start but not `Of <n>`. B: `N_EQ` reads only whole numbers, and `more than` breaks the cue. C: SPEC-010 D6(b) drops three or more `n =` with no people word before them, which also drops pooled sizes after `<k> studies`. D: the follow-up rules need `follow-up` or `followed` next to the number. E: `RATIOS` has no `rate ratio`, and `at 10 years` sits between the name and the value. F: `END` refuses a `%` after an AUC. `12 failed \| 7 passed \| 292 skipped (311)`: the 7 guard rows pass | Ruled in |
| 16 | Fixes A to F lift second-set recall without new wrong values (2026-12-07) | First-set baseline with P1/P2 by Max (`score-metrics-2026-12-07T11-24-21Z.json`): same values as the 11:09:25Z run, 0 added, 0 lost. Then Claude ("just fix it") added: `Of` without `the` in `CUE_BEFORE` (A); millions in `N_EQ` and a `QUALIFIER`/`STUDIES_AND` strip before the cue (B); `STUDY_COUNT_BEFORE` exempting pooled sizes from D6(b) (C); `AFTER_MEDIAN`, `DURING`, `FOLLOW_UP_IQR` (D); rate ratios as `rr` and `AT_TIME` between a ratio name and its value (E); `AUC_PERCENT` (F). Then the full suite, `tsc`, `eslint` and an offline second-set re-score | Full suite `1 failed \| 729 passed`: the SPEC-010 C1 row `HR 1.20 (1.05-1.37); IRR, 1.30 (1.10-1.50)` now also gave rr 1.30. Max decided IRR is rr (DECISION-IRR-IS-RR-20261207) and that row's expectation was updated; then `730 passed (730)`, `tsc --noEmit` and `eslint .` exit 0. Second set: precision 1.0 (100/100), recall 0.794 (100/126), 18 values added, 0 lost, 0 wrong. These rules are now fitted to the second set, so it is no longer a forecast | Ruled in on the development sets. The first set still has to be re-scored with A to F; the gate is the third set |
| 17 | The A to F rules cost set 1 one duplicate follow-up; the duplicate is fixed, and one IRR is left for Max (2026-12-07) | Claude re-scored set 1 offline (records fetched with curl, because Node's fetch ignores the sandbox proxy; output kept in the scratchpad, not `eval/results`), compared it value by value with `score-metrics-2026-12-07T11-24-21Z.json`, and traced the two new values with `extractMetrics` | Before the fix: precision 0.947 (90/95), recall 0.783, 0 values lost. Two new wrong values. (1) `33989535` follow_up 6.5 years came out twice from one `After a median follow-up of …` phrase, because fix D's `AFTER_MEDIAN` and the old `FOLLOW_UP` both match it. In: a fix D regression. Fixed ("just fix it" for this issue): the six follow-up patterns get the `d` flag, and `findFollowUp` takes each number once, keyed by its position. The rows in `Set-2 fixes D: one value per follow-up (regression: double match)` failed 2 of 3 before and pass 3 of 3 after; full suite `733 passed (733)`; `tsc` and `eslint` exit 0. (2) `39976940` rr 1.32 comes from `meta-analysis IRR, 1.32`, which DECISION-IRR-IS-RR-20261207 counts as rr, but the set-1 labels don't list it (set 2 does label rate ratios as rr). Not a rule bug. Labels unchanged, waiting on Max. After the fix: set 1 precision 0.957 (90/94), recall 0.783; set 2 unchanged at 1.0 (100/100), 0.794 (100/126) |
| 18 | With the IRR labelled, set 1 is back to its baseline precision, and recall is slightly up (2026-12-07; Max chose DECISION-SET1-IRR-LABEL-20261207) | Claude added `rr 1.32` to 39976940 in `eval/metric_labels.json` (sha256 `f69468e3…` → `492416ae…`, recorded in decisions.md), added the IRR rule to `eval/schema.md`, and re-scored set 1 offline | precision 0.968 (91/94), recall 0.784 (91/116). The labels sha in the result is `492416ae`. The only wrong values left are the 3 parked sample sizes (39976940 n 810390 and 43620; 40526425 n 808000). Python suite `101 passed`. Status stays workaround: the T-019 gate run on the third set is still to come |
| 19 | The rules fitted to sets 1 and 2 don't reach the gate on the fresh third set (2026-12-08) | Max labelled the third set blind; Claude brought the labels to `eval/schema.md` with a script that read only the labels file (DECISION-TEST3-LABEL-RULES-20261208, FREEZE-METRIC-LABELS-TEST3-20261208); Max ran the one gate run | precision 0.897 (70/78), recall 0.603 (70/116), FAIL (GATE-M1-METRICS-FAIL-20261208). Sample sizes are the largest gap (found 15 of 37); then AUC (22 of 34), including integer percentages such as `85%`, which fix F doesn't read; then hr (31 of 42), 8 of them in one paper. The 8 wrong values are 3 small sizes (2, 4, 650), 3 follow-ups that weren't labelled, 1 hr and 1 auc. The fresh-set scores so far are 0.897 / 0.530, 0.943 / 0.651 and 0.897 / 0.603: each round of fixes raised the dev-set scores but not the fresh-set ones. Hypothesis, not yet tested: the rules fit each dev set's wording, and fresh abstracts bring new wording. Not traced: the third-set abstracts stay closed until Max decides |
| 20 | The independent review finds the set-2 rules broader than their tests (2026-12-08; T-017 done-when, Max chose "Finish it as written") | A fresh reviewer agent read the uncommitted metrics diff (no abstracts, synthetic probes only); Claude re-ran its main probes | Changes requested. Reproduced: `Relapse occurred after a median of 8.0 months.` gives follow_up 8 months (AFTER_MEDIAN reads time-to-event); `The AUC was 72.4% higher in the fed state.` gives auc 0.724; `The AUCs were 0.60-0.99 across studies.` gives auc 0.6 and `(AUC 60.5%-89.9%)` gives auc 0.605 (P2 misses the plural and percent paths); `In 14 studies (n = 4000), predictors were age (n = 14), sex (n = 9) and smoking (n = 7).` gives all four (fix C exempts the whole list); equal arms `(n = 300) vs (n = 300)` under a total of 600 keep n 300 (P1 runs after the same-sentence dedupe); `heart rate ratio was 1.25` gives rr 1.25. Also noted: P1 may drop sizes the frozen third-set labels count as separate populations (FREEZE-METRIC-LABELS-TEST3-20261208). Metrics stay off (SPEC-011 D3), so no visitor sees these values |
| 21 | The six review findings are fixed test-first; set 1 is unchanged and set 2 trades one value (2026-12-08; Max chose "Fix all six now") | 16 refused or guard rows in `Review fixes 1` to `6` (13 failed before the fix); then the fixes: AFTER_MEDIAN needs `follow-up` mid-sentence, with a separate opening-phrase pattern (1); a percent AUC refuses a change or share word or a dash and number after the `%`, and reads a `95% CI` interval (2, and the reviewer's smaller point 7a); `take()` refuses an AUC range on every path (3); with no people word, a study count keeps only the `n =` entries it leads, plus later `, 59 (n = …` repeats (4; the repeat row was added after the set-2 re-score lost three pooled sizes in 34003220, failed, then passed); P1 reads each sentence's sizes before the same-sentence dedupe (5); `heart`, `pulse`, `respiratory` and `breathing` rate ratios aren't rr (6). One earlier guard row (`After a median of 4.2 years in arm A …`) failed when the opening pattern required a comma; the comma requirement was dropped instead of changing the test | Suite `750 passed (750)`; `tsc` and `eslint` exit 0; all seven reviewer probes give the expected output. Offline dev re-scores (scratchpad): set 1 0.968 (91/94), 0.784, no value added or lost; set 2 1.000 (99/99), 0.786 (99/126). The one value lost is a second follow_up 5.9 in 42670961, written mid-sentence as `at a median of 5.9 years`, the shape fix 1 refuses. A second independent review is next |
| 22 | Second independent review: Approved with nits (2026-12-08) | A fresh reviewer agent read the new diff, mutation-checked each fix (each `Review fixes N` block fails with its fix removed) and probed with synthetic sentences; Claude re-ran the main nits | No serious finding left. Reproduced nits: (1) fix 4's bare-count lead is too broad: `… age 65 (n = 14), stage 3 (n = 9) and grade 2 (n = 7).` after `14 studies (n = 4000)` gives all four sizes; (2) `heart-rate ratio` (hyphen) and `glomerular filtration rate ratio` still give rr; (3) the `vs` path keeps a range's first value: `AUC 0.81 vs 0.72-0.75` gives auc 0.72; (4) `The AUC was 72.4% reduced …` gives auc 0.724. Not reproduced here, reported by the reviewer: (5) a contrived case where fix 5 drops one fact written twice; (6) an opening `At a median of 3 days, patients were extubated.` is still read as follow-up, a known limit of fix 1; (7) the study-count checks slice from the sentence start (quadratic, 120 ms on a 6,000-character sentence); (8) no test for a range in the middle of an AUC list. Waiting on Max's choice of nits |
| 23 | Nit 1 fixed; the other nits are known limits (2026-12-08; Max chose nit 1 only) | Two rows in `Review fixes 4` (`age 65 (n = 14)` …, and a years list) failed first; then a bare count leads an entry only after `,` `;` or `and`, after the first study-count entry, and never as a year | Suite `752 passed (752)`; `tsc` and `eslint` exit 0; offline dev re-scores unchanged: set 1 0.968 (91/94), 0.784; set 2 1.000 (99/99), 0.786. Known limits, not fixed (Max's choice): `heart-rate ratio` (hyphen) and `glomerular filtration rate ratio` give rr (nit 2); `AUC 0.81 vs 0.72-0.75` keeps 0.72 (nit 3); `AUC 72.4% reduced` gives 0.724 (nit 4); a contrived fact-twice case in fix 5 (nit 5); an opening `At a median of 3 days, …` is read as follow-up (nit 6); quadratic study-count checks (nit 7); no mid-list range test (nit 8). Metrics stay off (SPEC-011 D3) |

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
