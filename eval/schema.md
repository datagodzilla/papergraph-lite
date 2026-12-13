# Gold-set and result file formats
*Created: 2026-12-02 15:15 EST*

The formats read and written by `npm run score:search` and `npm run score:metrics` (run from `web/`).
SPEC-001 §6 sets the thresholds. The blank templates are in `templates/`. Every file holds ids, PMIDs and
values only. Never put abstract text, titles or sentences in any of them: the repository is public.

## Files Max writes

| File | Shape | Rules |
| -- | -- | -- |
| `questions.json` | `{ "id": "Q01", "question": "..." }[]` | Exactly ten entries (any other number is invalid input, exit 3). The question text must not be blank. Ids are unique. Written **before** any results are seen |
| `relevance.json` | `{ "questionId": "Q01", "pmid": "123", "rating": 0 \| 1 \| 2 }[]` | PMID is a digit string. 0 is not relevant; 1 and 2 count as relevant. The same pair rated twice with different ratings is an error. Optional until the first run has listed the unrated papers. **It belongs to one question set**: when you replace the questions (for example after a failed set), clear it or re-key it, because ratings of old questions with the same ids Q01 to Q10 would be wrong for the new ones |
| `metric_labels.json` | `{ "pmid": "123", "metrics": { "kind", "value", "unit" }[] }[]` | Thirty entries, each PMID once, none blank. `kind` is `auc`, `or`, `hr`, `rr`, `n` or `follow_up`. Incidence rate ratios, rate ratios and `IRR`/`aIRR` are labelled `rr` (DECISION-IRR-IS-RR-20261207). `n` is the total size of each population studied (a cohort, a trial, a development or a validation set); the sizes of arms, exposure groups or subgroups inside it are not labelled (DECISION-TEST3-LABEL-RULES-20261208). `value` is a JSON number. `unit` is `null`, or `"days"`, `"months"`, `"years"` for `follow_up`. A paper with no metrics keeps `[]`. Written **without** seeing what the app finds |

## Files the scripts write: `eval/results/`

Each run writes `<script>-<YYYY-MM-DDTHH-MM-SSZ>.json` (a re-score adds `-rescore`). They hold the date, the
PubMed query, PMIDs, metric kinds, values and units, and the scores. Titles, abstracts and sentences are never saved.

| Field | In | Meaning |
| -- | -- | -- |
| `script`, `date`, `threshold` | both | Which script, when (ISO), and the SPEC-001 §6 numbers used |
| `source` | search | The file name (no folder) of the saved file a re-score used, or `null` for a live run |
| `questionSet` | search | `{ ids, fingerprint }`: the question ids and a SHA-256 over the ids and question texts. A hash, not the text. `--from` exits 3 unless the current `questions.json` has the same ids and fingerprint |
| `runs[]` | search | `{ questionId, status: "ok" \| "stopped" \| "error", query, pmids }`, PMIDs in the order the app shows them |
| `score` | search | `total, returned, failed, hitAt5, unrated[], complete, pass, reasons[]` |
| `found[]` | metrics | `{ pmid, kind, value, unit }` for each value the app showed for a labelled paper |
| `missingPmids` | metrics | Labelled PMIDs PubMed did not return |
| `score` | metrics | `precision, recall, correct, found, labelled, papers, ignored, wrongShown[], missed[], complete, pass, reasons[]` |

## Scoring rules

- **Search:** a question hits when a top-5 paper is rated 1 or 2. A search that stopped, failed or found nothing is a failure. Any unrated top-5 paper makes the result incomplete. The set is exactly 10 questions: 9 or 11 is invalid input (exit 3), and a saved run of another size is refused.
- **Metrics:** a shown value is correct only when PMID, kind, value and unit all match a label, and each label matches once (a value shown twice is correct once). Values are equal when they are the same number, within 1e-9 of float noise. Values shown for papers that are not labelled are counted as `ignored`, not scored. Precision is `null` when nothing was found and recall is `null` when nothing is labelled; neither is a pass. Fewer than 30 labelled abstracts is not a pass.
- **Repeated facts:** a fact written twice in one sentence (for example `1,234 patients (n = 1234)`) is labelled once, and the app shows it once, as the first in text order.
- **Exit codes:** 0 pass, 1 threshold missed, 2 incomplete, 3 invalid input or an internal error (nothing is scored and no file is written).
  - `score:search`: a PubMed outage or timeout on a question is a failed search, so it is saved and counts toward exit 1 (or 2 when papers are also unrated). It is not exit 3. A bug in our own code is exit 3 with no file.
  - `score:metrics`: PubMed unreachable while fetching the labelled abstracts is exit 3 and writes no file, because nothing can be scored without the records. A labelled PMID that PubMed does not return is exit 2.

## MedCPT experiment files (M3, SPEC-025)

| File | Written by | Shape |
| -- | -- | -- |
| `medcpt_pairs.json` | Claude, by hand | `{ spec, synthetic: true, model: { repo, revision }, queries: { id, text, passages: { id, text }[] }[] }`. Exactly 4 queries of 5 passages; the passages are synthetic sentences under 400 characters, never abstract text (`tests/test_medcpt_pairs.py`). Passage order in the file means nothing |
| `medcpt_reference_scores.json` | `tools/medcpt/reference_scores.py` (Max) | `{ spec, model: { repo, revision }, generatedAt, versions, scores: { <passage id>: logit } }`, NCBI's PyTorch logits, unrounded. The revision must match the pairs file |
| `results/rank-run-<stamp>.json` | `web/e2e/medcpt-live/copy-and-run.spec.ts` (Max) | `{ spec, script, date, model: { repo, revision, dtype }, copyCheck: { pass, queries: { queryId, same, referenceOrder, browserOrder }[] }, origins, blocked: { origin, directive }[], modelBytes, rankTimeoutS, gpuAdapter: { vendor, architecture } | null, loadMs: number | null, cold, runs: { questionId, status, query, searchedAt, pubmedTop, medcptOrder, rankMs }[] }`. `rankTimeoutS` is the ranking budget of the build that was served (SPEC-025 A3; runs before A3 don't have it). `gpuAdapter` is the adapter Chrome reports to the page (`navigator.gpu.requestAdapter().info`), not necessarily the one the worker used (`null` when none could be read), `loadMs` is the first scoring call's time in ms (download, init, warm-up and one pair) and is used for the D3 budget only from a run with `cold: true`, and `cold` is true when `MEDCPT_COLD=1` cleared the Chrome profile first (SPEC-027 D5; earlier runs don't have these three). Ids, PMIDs, the PubMed query, times and origins only |
| `rank_relevance.json` | Max, from the filled-in `rank_ratings_template.json` that `npm run rank:sheet` writes to the session scratchpad (`rank:sheet` leaves out pairs already in this file, `--rated <file>`, which must exist: pass a file holding `[]` for a sheet of every pair; `npm run rank:merge -- --from <template>` appends the new ratings, SPEC-027 D5) | `{ "questionId": "Q01", "pmid": "123", "rating": 0 \| 1 \| 2 \| null }[]`. Max's blind M3 ratings (SPEC-025 D8): every paper in either order's top 10, re-rated without M1's ratings, so it is kept apart from `relevance.json` (a re-rated pair could differ from its M1 rating, which that file treats as an error). `null` means not rated yet. The same pair rated twice differently is an error. Ids and ratings only; the sheet with the abstracts never enters the repository |
| `results/score-rank-<stamp>.json` | `npm run score:rank` | `{ spec, script, date, from, runDate, rankTimeoutS, inputs: { runSha256, ratingsSha256 }, thresholds: { ndcgMargin, speedMedianMs, ratedTop }, copyCheck, perQuestion: { questionId, papers, fellBack, ndcgPubmed, ndcgMedcpt }[], meanPubmed, meanMedcpt, difference, questionsScored, medianMs50, medianMsAll, papersPerQuestion, unrated, searchFailed, malformed, verdict, reasons }`. nDCG@10's ideal comes from every rated paper listed for the question. A question that fell back counts as PubMed's order (SPEC-025 A3); a failed search or a malformed order makes the result `INCOMPLETE` |

**Copy-check rule (SPEC-025 D5, D7):** scores are rounded to 4 decimals and sorted highest first; equal rounded scores keep the file order. A query passes when the browser's order of its 5 passages equals the reference order, and the check passes when all 4 do.
