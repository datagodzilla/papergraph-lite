# eval/templates/

Blank gold-set files for T-010, the M1 gate's input from Max (SPEC-001 §6). The formats follow plan Task 11
in `docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md`, and `web/tests/evals/templates.test.ts` checks that
these templates keep them.

Copy each file up to `eval/` and fill in the copy, not the template:

| Template | Copy to | You fill in | When |
| -- | -- | -- | -- |
| `questions.json` | `eval/questions.json` | `question` for Q01 to Q10. Ten new questions; none from PaperGraph's `evals/` | **Before** seeing any results |
| `metric_labels.json` | `eval/metric_labels.json` | For 30 abstracts you choose: `pmid`, and each metric as `{ "kind", "value", "unit" }`. A paper with no metrics keeps `[]` | **Without** seeing what the app finds |
| `relevance.json` | `eval/relevance.json` | `{ "questionId", "pmid", "rating" }` rows, rating 0 (not relevant), 1 or 2 (relevant) | After `score:search` lists the unrated top-5 papers |

Rules:

- **PMIDs and values only.** Never paste abstract text, titles or sentences into these files. The repository is public.
- **Metric kinds** are the ones the app extracts, defined in `web/lib/evidence/metrics.ts` (at the time of writing `auc`, `or`, `hr`, `rr`, `n` and `follow_up`). `unit` is `null` unless the value has one, such as a follow-up time.
- **Thresholds are fixed** in SPEC-001 §6: all 10 questions return results and at least 8 have a relevant paper in the top 5, and metric precision ≥ 0.95 and recall ≥ 0.70 on the 30 abstracts. If a score misses, fix the cause and test on **new** questions or labels.
