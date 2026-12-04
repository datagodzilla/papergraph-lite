# SPEC-010: Fix the metric rules on the first 30 abstracts, and score the M1 gate on 30 new ones
*Created: 2026-12-04 04:40 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-04)**. Max chose option 1 (DECISION-METRICS-DEVSET-20261204), then said "SPEC-010 accepted" |
| Changes | SPEC-001 §6, the Metrics (M1) row: which 30 abstracts the gate is scored on. The thresholds don't change. `web/lib/evidence/metrics.ts` |
| Milestone | M1, before the M1 gate |

## Context

Max scored the M1 metric check on 2026-12-04 against the 30 abstracts in `eval/metric_labels.json`. Precision was 0.897 (61 of 68 shown values correct) and recall was 0.530 (61 of 115 labelled values found). The thresholds are 0.95 and 0.70 ([ISSUE-014](../../00_LOGS/ISSUE-014_metrics-eval-misses-half-the-labelled-values_12042026.md)). The search check passed with 9 of 10.

The rules have to change. Once they are changed by looking at these 30 abstracts, the same 30 can no longer show whether the rules work on abstracts they haven't seen. Re-scoring them would measure how well the rules fit these 30, not the gate.

To find out why values were missed, Claude read the sentences behind the 54 misses and 7 wrong values. The 30 dev abstracts were fetched into the session scratchpad, never the repository; `metric_labels.json` was not opened. The misses fall into a few shapes, listed in D4 to D9. Every example in this spec and in its tests is a synthetic sentence written for the purpose, not abstract text.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. The 30 become a development set; the gate is scored on 30 new abstracts Max labels** (Max's choice) | The gate measures abstracts the rules have never seen | Max labels 30 more abstracts |
| B. Fix the rules, then re-score the same 30 | No new labelling | The rules are fitted to the test. A pass would prove little |
| C. Lower the thresholds | No work | SPEC-001 §6: a wrong number does more harm than a missing one. Rejected by Max |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The 30 abstracts in `eval/metric_labels.json` are the development set.** They stay in the repository with their labels unchanged. Their score is reported as a diagnostic after the fix, never as the gate | Max may label more by the same procedure later, but this set no longer counts for the gate |
| D2 | **The 30 test PMIDs are picked by a fixed rule and frozen before any change to `metrics.ts`.** The source is the saved search run `eval/results/score-search-2026-12-04T02-46-54Z.json` (the app's own results for the 10 eval questions). For Q01 to Q10 in order, walk each question's PMIDs in their saved order. Skip any PMID in the development set, or already picked. Keep a PMID only if PubMed returns it for `<pmid>[uid] AND hasabstract AND (ratio[tiab] OR AUC[tiab] OR AUROC[tiab] OR "area under"[tiab] OR "C statistic"[tiab] OR "C-index"[tiab] OR "follow-up"[tiab])`. Take the first 3 kept per question, which gives 30. A script, `web/scripts/pick-test-pmids.ts`, does this and writes `eval/metric_test_pmids.json`: `{ source, query, questions: [{ id, pmids[] }], pmids[] }`, PMIDs only. The script reads only the `pmid` fields of `metric_labels.json` and prints only PMIDs | The papers are ones the app really shows. The filter keeps out abstracts with nothing to measure. Freezing first means the rule fix can't be fitted to the test set |
| D3 | **Max labels the 30 test abstracts** in `eval/metric_labels_test.json`, with the same schema as `metric_labels.json` (eval/schema.md), **without seeing what the app finds**. Claude never opens the test abstracts or the test labels. The gate is `npm run score:metrics -- --labels ../eval/metric_labels_test.json`, with thresholds 0.95 and 0.70 and at least 30 abstracts | The `--labels` option already exists, so the scorer doesn't change |
| D4 | **Sample size: thousands written with a space.** `INT` also reads groups of three digits separated by a space, a thin space (U+2009) or a narrow no-break space (U+202F): `18 016`, `1 472 819`. `n = 281 320` reads 281320, never 281 | 4 missed sizes, and the cause of 4 wrong values |
| D5 | **Sample size: wording.** (a) Up to three words may sit between the number and the people word (`2,310 newly diagnosed adult patients`), provided none is a number and none ends the clause. (b) More cues before the number: `consisted of`, `of the` at a sentence start, `with`, `data from`, `among`, `in total`. (c) `<n> million` and `<n.n> million` before a people word read as whole numbers (2.4 million → 2400000). (d) After a cued size, `and <n> <people word>` in the same sentence is also a size. (e) The people words for sample size add `people`, `recipients`, `users`, `cases`, `women`, `men`, kept in `metrics.ts` and not in `criteria.ts`'s `GROUP_WORDS`, which other code uses | 9 missed sizes |
| D6 | **Sample size: breakdowns aren't sizes.** Two shapes are left out. (a) `n =` values inside a parenthesis that follows a cued size in the same sentence, which are subgroup sizes. (b) Three or more `n =` values in one sentence with no people word before any of them, a count per item. A single `(n = 412)` and `n=1,204 and N = 80` still count, as the existing tests require | All 7 wrong values |
| D7 | **Ratios and AUC: a bracketed short name between the name and the value.** `odds ratio [OR] 1.31`, `risk ratio (RR) = 0.77`, `adjusted hazard ratio [aHR], 0.64`, and the AUC form `curve (AUC) was 0.88`. `subhazard ratio`, `sHR` and `aSHR` count as `hr`. Intervals may also be written in square brackets (`[95% CI 1.10-1.52]`, `[CI, 0.70 to 0.91]`) or as `95% CI [1.01, 1.42]` | 8 missed values |
| D8 | **Several values after one name.** (a) After a named value, further values in the same sentence count as the same kind when each one has a valid interval and they are joined by `,`, `;`, `and` or `or`, with short labels in between (`for model B`, `T2:`). (b) A plural or distant name (`hazard ratios for the three groups were`, `C statistics were`, `the AUROC in external testing decreased to`) works the same way: every value needs a valid interval, so a reference `1.00` without one is left out. (c) AUC values in such a list may have no interval if they meet the AUC rules (two or more decimals, 0.5 to 1), as `AUC_SECOND` already allows after `vs`. (d) Across sentences: when an abstract names one ratio kind and writes it as `(<v>; <lo>-<hi>)`, later sentences of the same abstract written the same way count as that kind. They don't if a different ratio kind is named in between | 28 missed values (17 HR, 11 AUC). Every ratio value still needs a valid interval, so precision comes first |
| D9 | **Follow-up wording.** `followed for a median of 6.2 years` and `followed up for 18 months` count, and so does `a mean 9-month follow-up`. `minimum` and `maximum` stay excluded, as now | 2 missed values |
| D10 | **Tests first, synthetic only.** Each of D4 to D9 gets failing Vitest cases in `web/tests/evidence/metrics.test.ts` before code. No sentence from any abstract goes into a test or a fixture. Every existing test stays as it is | House rule: no abstract text in the public repository |

## Consequences

- **Gets better:** the gate tells Max whether the rules work on abstracts they weren't built from. The rules read the common forms the first 30 showed.
- **Gets worse:**
  - Max labels 30 more abstracts.
  - The rules get more complex, and each new shape is a new way to read a wrong value. D6 and D8's interval rule are there to hold precision.
- **Ship threshold (SPEC-001 §6):** the thresholds don't change. The M1 metrics row is now scored on `metric_labels_test.json`. If the test set fails, the misses are reported, but changing the rules after looking at them makes those 30 a development set too. A third set would then need a new decision spec.
- **Known misses left** (3 of the 54; D4 to D9 cover the other 51):
  - One hazard ratio not yet traced to its sentence.
  - A size given with no people word (`and 52,400 in the validation cohort`).
  - `up to 12.9 years` read as follow-up. Max labelled one such maximum; the rules keep `maximum` excluded. Max decides whether that label stays.
- **Tracker:** this work needs a task in M1 (Max adds it, or approves the project-tracker agent adding it).
- **Rollback:** revert `metrics.ts` and its tests. The development and test files stay.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `pick-test-pmids` follows D2 on a fake search run and a fake PubMed (no network): Q order, saved order, dev PMIDs and duplicates skipped, filter applied, 3 per question, and only PMIDs in the output file | `web/tests/evals/pick-test-pmids.test.ts` |
| AC2 | `n = 41 207` → 41207. `A total of 9 004 participants` → 9004. `n = 41 207` never gives 41 | `web/tests/evidence/metrics.test.ts` |
| AC3 | `A total of 3 120 new statin users were included (drug A, n = 1 400; drug B, n = 1 720)` → only n 3120 | same |
| AC4 | `Common predictors were age (n = 14), sex (n = 9) and smoking (n = 7)` → no n. `(n = 412)` and `n=1,204 and N = 80` still give 412, and 1204 and 80 | same |
| AC5 | D5's wordings give their size: `2,310 newly diagnosed adult patients were enrolled`, `The cohort consisted of 845 patients`, `Of the 5120 study participants, …`, `The study included 2.4 million people`, `trials with 12,004 patients and 30,551 controls were included` (12004, and 30551 via `and … <people word>`) | same |
| AC6 | D7: `odds ratio [OR] 1.31; 95% CI 1.10-1.52` → or 1.31 with its interval. `risk ratio (RR) = 0.77, 95% CI [0.65, 0.91]` → rr 0.77. `adjusted subhazard ratio [aSHR] 0·61, 95% CI 0·44-0·85` → hr 0.61. `curve (AUC) was 0.88` → auc 0.88 | same |
| AC7 | D8: `hazard ratios across groups were 1.00, 1.18 (95% CI 1.02-1.37) and 1.52 (95% CI 1.30-1.78)` → hr 1.18 and 1.52, not 1.00. `C statistics were 0.74 (95% CI 0.72-0.76) for score A and 0.69 (95% CI 0.67-0.71) for score B` → both. `AUC was 0.81 in development and 0.76 in validation` → both | same |
| AC8 | D8(d): a three-sentence fake abstract (`HR, 1.42; 95% CI, 1.20-1.68` in sentence 1, `(1.25; 1.05-1.49)` in sentences 2 and 3) → three hr values. The same with an `OR` named in sentence 2 → the sentence-3 value isn't hr | same |
| AC9 | D9: `followed for a median of 6.2 years` → follow_up 6.2 years. `a mean 9-month follow-up period` → 9 months. `maximum follow-up of 10 years` → nothing | same |
| AC10 | Precision guards still hold: `HR 72 bpm`, `OR 1.2 mg/day` and a list value without an interval after a ratio give nothing new. All existing metric tests pass unchanged | same, and the full Vitest suite |
| AC11 | After the fix, the development score is reported as a diagnostic (Max's terminal or the sandbox workaround in ISSUE-011). The gate is reported only from `metric_labels_test.json` | the result files in `eval/results/` |

## For a non-technical reader

The app reads numbers such as hazard ratios and sample sizes from abstracts, and on Max's first 30 test abstracts it found only half of them. We'll improve the rules using those 30 papers. Then, so the test stays fair, we'll check the improved rules on 30 different papers that Max labels without seeing what the app finds. The pass marks stay where they were. It costs Max one more labelling session, and it means a pass will actually show that the app works.

## What I learned

*For Max to fill in.*

## Out of scope

- Changing thresholds, the scorer, or the labels in `metric_labels.json`.
- Reading values from tables, figures or full text.
- Any change to the search check, which passed.

## Amendment, 2026-12-04: round-robin to 30 (Max)

*Added 2026-12-04 04:54 EST.* D2 as accepted can't produce 30 PMIDs. Q02's saved search returned 3 papers, and only 2 of them pass the filter, so "3 per question" would stop with exit 2. Max chose round-robin (DECISION-METRICS-ROUNDROBIN-20261204).

| # | Decision | Why |
|---|---|---|
| D2a | **Replaces D2's "take the first 3 kept per question".** The picker takes rank 1 from Q01 to Q10 in order, then rank 2, then rank 3, and so on, until 30 PMIDs are kept. "Rank" is a PMID's place in its question's saved list. A PMID that is in the development set, already picked, or fails the filter is skipped, and the question offers its next PMID in the same round, so each round takes the next kept PMID from each question. A question with no PMIDs left is passed over. Fewer than 30 in total gives exit 2 and no file. The rest of D2 stands: the source file, the filter, frozen before any `metrics.ts` change. The output keeps `questions: [{ id, pmids[] }]` and `pmids[]` (in pick order), and writes `"order": "round-robin"` and `"total": 30` in place of `perQuestion`. `--per-question` becomes `--total` (default 30) | One rule with no special case. It is the same as "3 each" whenever every question can give 3. Here Q02 gives 2 and Q01 gives a 4th |
| AC1a | AC1 now tests D2a: the round order across questions, a short question passed over, skips that don't use up a round, exactly `--total` PMIDs, and exit 2 below `--total` | `web/tests/evals/pick-test-pmids.test.ts` |

## Amendment, 2026-12-04: test labels drafted by Claude, one time only (Max)

*Added 2026-12-04 05:42 EST.* Max confirmed in the build session that the 30 test abstracts were labelled by a separate Claude session at his request (DECISION-METRICS-TESTLABELS-EXCEPTION-20261204). Session 84 then converted the worksheet into `eval/metric_labels_test.json`: 30 PMIDs in the frozen order and 126 values.

| # | Decision | Why |
|---|---|---|
| D3a | **One-time exception to D3.** The M1 test labels were drafted by a Claude session (not the session that writes `metrics.ts`) at Max's request, and Max approved them on 2026-12-04. The standing rule, "Max labels; Claude never opens the test abstracts", stays for any later set. A search of every tool call in the build session and its subagents found no read of the worksheet, its results file, the test labels or the test abstracts | Max's choice. The gate result has to say who labelled it |
| D3b | **The test labels follow the development set's conventions, settled before any score is seen.** The development labels count each separately reported study population as a size: development and validation cohorts, and the compared groups. They don't count per-arm or per-item breakdowns of a total. They count both median and maximum follow-up. The five open points in the labeller's notes are brought into line before scoring: per-group counts (34003220), pairs and samples (42935909, 37072172), synthetic dataset sizes (36289292), a percent AUC (40312753), and "5 years and 1 month" (35687080). The development set has no precedent for the percent AUC or the pairs, so Max rules those two. Each change is listed in the decision row | Conventions chosen after seeing a score would be fitting the gate. Chosen before, they keep the test honest |
| — | **Known limit.** The labelling session knew SPEC-010's rules (its notes name D6(b)), so the labels aren't fully independent of the rules. The gate report states this | Honesty about what the gate measures |

## Outcome, 2026-12-04: the test set failed the gate

*Added 2026-12-04 06:51 EST.* The official gate run (`eval/results/score-metrics-2026-12-04T11-22-46Z.json`, 11:22Z) scored the round-2 rules against `eval/metric_labels_test.json`. Precision was 0.943 (82 of 87) and recall 0.651 (82 of 126), so the gate **failed** (GATE-M1-METRICS-FAIL-20261204). Per this spec's Consequences, the test set is now a development set. Max accepted [SPEC-011](SPEC-011-publish-search-with-metrics-off.md): metrics are switched off for the M1 release, and they get their own gate on a third set.
