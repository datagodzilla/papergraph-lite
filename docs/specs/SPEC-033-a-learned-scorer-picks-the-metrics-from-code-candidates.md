# SPEC-033: A Learned Scorer Picks the Metrics From the Numbers Code Finds
*Created: 2026-12-15 20:34 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-15)**: "accept SPEC-033, write the M5 build plan" (ACCEPT-SPEC-033-20261215). Drafted the same day at Max's request ("go with the learned scorer, draft SPEC-033"), after DEV-STOP-SPEC-031-20261215. Max's goal: "higher recall without losing the old patterns' precision" |
| Changes | SPEC-031 D2, D4, D5 and D9 (the browser model no longer labels metrics; the development bar is measured on held-out sets; no labelling budget is needed); SPEC-031 D1 (the candidate finder reads two more number forms); SPEC-013 D5 (this is the different approach it asks for); SPEC-011 D3 (`SHOW_METRICS` may turn on only after this spec's gate passes); SPEC-001 R4, §6 (Metrics row, thresholds unchanged) |
| Milestone | M5, "Metrics (new approach)": T-019 and the tasks this spec adds |

<!-- toc -->
## Contents

- [Context](#context)
- [Grilled](#grilled)
- [Options considered](#options-considered)
- [Decisions](#decisions)
- [Consequences](#consequences)
- [Acceptance criteria → tests](#acceptance-criteria--tests)
- [For a non-technical reader](#for-a-non-technical-reader)
- [What I learned](#what-i-learned)
- [Out of scope](#out-of-scope)

<!-- /toc -->

## Context

Two approaches have failed the metrics gate's bar, and they failed on opposite sides:

| Approach | Where it was measured | Precision | Recall | Record |
|---|---|---|---|---|
| Hand-written patterns (`web/lib/evidence/metrics.ts`) | Third fresh set, the M1 gate run | 0.897 | 0.603 | GATE-M1-METRICS-FAIL-20261208 |
| Browser model labels code's candidates (SPEC-031) | Development sets, prompt change 2 | 0.215 to 0.352 | 0.492 to 0.647 | DEV-STOP-SPEC-031-20261215 |

The patterns are nearly precise enough and lose recall on sentence forms they don't cover. On the third set they missed 22 of 37 `n`, 12 of 34 `auc` and 11 of 42 `hr` values (`eval/results/score-metrics-2026-12-08T13-57-00Z.json`). SPEC-031 showed that the code half of its design works: `listCandidates` lists 317 of the 358 labelled development values (89%), every `hr`, `or`, `rr` and `follow_up` included. The model half doesn't: a 3B model labelled counts and whole numbers as ratios and ignored instructions to leave them out.

This spec keeps the candidate finder and replaces the model with a small statistical scorer that learns, from the 90 labelled development abstracts, which candidates are metrics. It runs as plain code in every visitor's browser. The goal is recall above the patterns' 0.603 with precision at or above their 0.897, measured against the unchanged gate bar of 0.95 and 0.70.

## Grilled

| Question | Answer (proposed; Max to confirm or change) |
|---|---|
| Isn't this a fourth round of patterns? | No. The patterns decide by hand-written rules about sentence forms. The scorer decides by weights learned from labelled examples, over simple features of every candidate. The old patterns become one input feature among many, not the decision (SPEC-013 D5) |
| SPEC-031 rejected a trained model because the 90 abstracts "must stay development data". Why is this different? | SPEC-031's option B was a token-classification network: a new model file, a training pipeline and far more data than 358 labels. This is a logistic regression over about 50 hand-chosen features per kind, trained in the repository by a short script, small enough to learn from 358 labels. The 90 abstracts stay development data: they train and tune the scorer, and the fresh set (test4) is never seen before the gate |
| How do we know it isn't just memorising 90 abstracts? | The development bar is measured held-out: train on two of the three development sets, score the third, three times (D5). A scorer that only memorises fails the set it didn't see. SPEC-031's bar was in-sample, so this is stricter |
| Does it need the model, WebGPU or a download? | No. Features and weights are plain TypeScript and a small JSON file in the site bundle. Every visitor gets metrics once they are turned on |
| Can a learned weight file leak abstract text into the public repository? | The weight file holds only feature names from fixed word lists and numbers. A test fails if it holds any other string (AC5). The training script keeps fetched abstracts in memory and writes no text |
| What if the scorer finds a value the text doesn't contain? | It can't. It only keeps or drops candidates, and every candidate's value is parsed from the source text (SPEC-031 D1 and D3 carry over) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Learned scorer over code's candidates (recommended, chosen by Max 2026-12-15)** | Goes straight at the `n` and `auc` misses; works for every visitor with no download; values always come from the text; the old patterns' precision is kept as a strong feature; trains and runs deterministically | 358 labels is a small training set; the feature list and training script are new code to own and explain |
| B. Patterns first, the browser model as a yes/no checker for leftovers | Reuses SPEC-031's model plumbing | Still rests on the 3B model that failed SPEC-031; visitors without WebGPU get pattern recall only, which already failed |
| C. More pattern rules for the missed forms | Smallest change | A fourth fix round of the approach SPEC-013 D5 closed |
| D. A larger browser model under SPEC-031 D8 | Might label better | About 5 GB for visitors; the 3B model was close to random at this task, so the bet is poor |
| E. Close M5 as not passed | Nothing to build | R4 and T-019 stay undelivered |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The candidate finder reads two more number forms.** `listCandidates` (SPEC-031 D1) also reads numbers grouped with spaces or thin spaces (`527 226`) and numbers followed by `million` or `billion` (`37.1 million` → 37100000, with `raw` covering both words). Every other D1 rule stays. The SPEC-031 candidate check is re-run on the development sets and its new coverage per kind is recorded before training | 36 labelled `n` values were never candidates, and no scorer can pick a number that isn't listed |
| D2 | **Features are computed by code for each candidate.** For each of the six kinds, a fixed feature list in a new `web/lib/evidence/metric-features.ts`: measure words of that kind in the same sentence before the number, bucketed by token distance (0 to 1, 2 to 4, 5 to 10, more than 10), from lists that start from `metrics.ts`'s names plus population words (patients, participants, adults, children, women, men, individuals, enrolled, included, cohort) and follow-up words; the word right after the number (a population noun, a duration word, `events`, `deaths`, `cases`, `per`); shape (has a decimal, decimal places, an interval read, thousands grouping, value bins below 1, 1 to 10, 10 to 1000, 1000 and above); and whether `extractMetrics` read this value with this kind. Features are binary. Candidates come from the same `splitSentences(record)` sentences `extractMetrics` reads (title and abstract as the splitter gives them today). The exact list is pinned by the weight file's feature names | Simple, explainable signals that cover the sentence forms the patterns missed ("89,546 adults were enrolled", "discriminated well (0.85)") |
| D3 | **One logistic regression per kind, trained in the repository.** `npm run train:metric-scorer` (Max's terminal, it fetches PubMed) fetches the 90 development abstracts, builds candidates and features, and marks a candidate positive for a kind when its paper's labels hold that kind with that value, using the scorer's matching rule (pmid, kind, value). Every candidate that matches is positive, so a value written twice in one paper gives two positives; a number labelled as one kind is a negative for the other kinds (Claude's call: it mirrors how `score:metrics` matches). It fits each kind with L2-regularised logistic regression by batch gradient descent from zero weights, for a fixed number of steps, in TypeScript with no new dependency. The same inputs give a byte-identical `web/lib/evidence/metric-scorer-weights.json`. The final weights are trained on all 90 abstracts; the held-out runs of D5 train on two sets | Deterministic, small, no new library; the training step is auditable and repeatable |
| D4 | **Picking and checking.** A candidate takes, among the kinds whose score clears their own threshold, the kind with the largest score divided by its threshold; if none clears, it is not a metric. Each kind's threshold is set from training data only, never from the set being scored: out-of-fold scores from a 5-fold split of the training papers (by paper) give the lowest score at which precision stays at or above 0.98. A kind for which no score reaches 0.98, or that has fewer than 10 positives in the training papers, never fires, and the run reports which kinds fired; recall is still counted over all six kinds, as `score:metrics` always does (Claude's calls: out-of-fold so the threshold isn't set on fitted scores; switching a kind off can only cost recall, never move a threshold). SPEC-031 D3's checks then apply unchanged (`auc` in 0 to 1, ratios above 0 and inside their interval, `n` a whole number with no interval, `follow_up` needs a duration word, a repeated value kept once per paper) | The threshold is the precision dial; the hard checks are a floor that doesn't depend on learning |
| D5 | **A held-out development bar, with a stop rule.** The bar keeps SPEC-031 D5's numbers: precision ≥ 0.97 and recall ≥ 0.75. It is met when each development set, scored by a scorer trained on the other two, reaches both. One scored held-out run is all three rotations together. The feature list, the threshold rule and the regularisation may change at most three times in total after the first scored held-out run. The `metric_labels_test3.json` rotation is the honest check of the `extractMetrics` feature: the patterns were tuned on the other two sets but never on that one, so a scorer that over-trusts the patterns fails there. If the bar isn't met, write DEV-STOP-SPEC-033-<date>, and M5 stops for Max's decision with test4 unseen | Held-out scores are what a fresh set will look like; the cap stops an endless tuning round, as in SPEC-031 |
| D6 | **The fresh set is test4, already frozen.** `eval/metric_test4_pmids.json` (sha256 `cab64f47784f3d4e5602f00bce94db59e4e53a9766f4d8a7dce85f37b3978c8c`, FREEZE-METRIC-PMIDS-TEST4-20261214) was picked before SPEC-031's prompt work, excludes the 90 development PMIDs, and no extractor has run on it. Max labels it blind into `eval/metric_labels_test4.json`, and that file's sha256 gets its own row before the gate. No one runs the candidate finder, the features or the scorer on these PMIDs until the gate run | SPEC-013 D5 and SPEC-010 D2 and D3: the test can't influence the approach. Re-picking would spend 30 more labels for no gain |
| D7 | **The gate run uses the existing scorer.** `score:metrics` gains the scorer as its extractor (it already fetches the records and extracts with the app's own code), and records the weight file's sha256 beside the label and PMID hashes. After a clean independent review of the code and the final weights, Max runs it once on test4: `npm run score:metrics -- --labels ../eval/metric_labels_test4.json --pmids ../eval/metric_test4_pmids.json`. Pass is precision ≥ 0.95 and recall ≥ 0.70 on at least 30 abstracts (SPEC-001 §6). A fail is recorded, not re-run. No browser or Playwright run is needed | Same thresholds, same scorer, one run; a code-only extractor can be scored in Node |
| D8 | **What the page shows.** When `SHOW_METRICS` is on, metric values come only from the scorer (D4), for every paper, with no model and no wait. SPEC-031 D4 (metrics only from the model) is withdrawn, and the metric-card states that depend on the model (waiting, WebGPU needed) are removed. `extractMetrics`' own output is never shown | Values that haven't passed the gate never reach visitors; metrics no longer depend on the model |
| D9 | **SPEC-031's labelling code is unwired, not deleted.** `label-prompt.ts`, `label-metrics.ts`, the metrics-eval hook and `METRIC_LABEL_TIMEOUT_S` (still `null`) stay in the repository with their tests, as the record SPEC-031's scores point to. Nothing on the page or in `score:metrics` calls them. Removing them is a later decision | Keeps the failed approach reproducible, as SPEC-013 kept the patterns |
| D10 | **Metrics stay off until the gate passes.** `SHOW_METRICS` stays `false` through the build. It turns on only by a decision row after a passed gate and Max's review of the run | Visitors see no number that hasn't passed the gate (SPEC-011) |

## Consequences

- **Gets better:** recall can rise on the forms the patterns missed, while the patterns' precise reads count as a strong signal. Metrics need no model, so every visitor gets them once on, with no wait. Scoring runs in Node, so the gate needs no browser.
- **Gets worse / trade-offs accepted:** a weight file is harder to read than a rule, so each feature needs a test and a plain name. 358 labels may not be enough; D5's held-out bar finds that out before test4 is spent. Training needs Max's terminal, because the sandbox can't reach PubMed (ISSUE-016).
- **Effect on the ship threshold (SPEC-001 §6):** none. The Metrics row keeps 0.95 and 0.70 on at least 30 abstracts.
- **Diagrams to refresh (`/archify`):** the architecture figure's "label metrics" step (SPEC-031) becomes "score metrics" in plain code, with no model call. Flagged for a re-draw after the build.
- **Rollback:** `SHOW_METRICS` stays `false`. Reverting the `score:metrics` extractor change restores the pattern baseline.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `listCandidates` reads `527 226` (space and thin-space grouping) and `37.1 million` / `2 billion` as single candidates with the right value and `raw`, and every SPEC-031 AC1 case still passes | `web/tests/evidence/candidates.test.ts` |
| AC2 | Each feature in D2 fires on a synthetic sentence written to trigger it and stays off on a near-miss sentence; the feature vector of a candidate is the same on every run | `web/tests/evidence/metric-features.test.ts` |
| AC3 | Training on a small synthetic labelled fixture gives byte-identical weights on two runs, separates its positive and negative examples, sets each threshold from out-of-fold scores of the training papers only, and switches off a kind with too few positives | `web/tests/evidence/train-metric-scorer.test.ts` |
| AC4 | The scorer picks at most one kind per candidate, drops candidates below threshold, and every SPEC-031 D3 check still drops the label it should | `web/tests/evidence/metric-scorer.test.ts` |
| AC5 | `metric-scorer-weights.json` holds only known feature names, the six kinds and numbers; any other string fails the test | `web/tests/evidence/metric-scorer-weights.test.ts` |
| AC6 | `score:metrics` extracts with the scorer, records the weight file's sha256, and never reports `extractMetrics`' values as the score | `web/tests/evals/scoring.test.ts` |
| AC7 | The held-out development runs meet D5 (each set ≥ 0.97 and ≥ 0.75) within three changes, recorded in committed score files and a decision row | `eval/results/score-metrics-*.json`, `decisions.md` |
| AC8 | The gate run meets precision ≥ 0.95 and recall ≥ 0.70 on 30 abstracts, recording the weight, label and PMID sha256 | `npm run score:metrics` on test4 (Max's terminal) |
| AC9 | With `SHOW_METRICS` false nothing shows; with it on (test build), values come only from the scorer and no card waits for the model | `web/tests/results-pages.test.ts`, `web/e2e/metrics-off.spec.ts` |
| AC10 | The gate run's printed sha256 of the test4 PMID list matches FREEZE-METRIC-PMIDS-TEST4-20261214 (recorded before any training), and that of the test4 labels matches its own row, recorded before the gate run. Max may label test4 at any time before the gate, as long as no scorer output for those PMIDs exists | the run's sha256 output compared with the decision rows |

## For a non-technical reader

PaperGraph Lite still can't show key numbers from a study, such as how many patients it had or how well a test predicted, because both earlier methods failed their test. Hand-written rules were accurate but missed too many numbers; the small AI model in the browser found more but labelled far too many wrongly. This plan keeps the part that worked, code that finds every number in the summary, and adds a small scoring formula, learned from 90 summaries the project owner already labelled, that decides which numbers are real results. It needs no AI download and costs nothing. Before anyone sees a number, the method must pass the same test as before, on 30 fresh summaries the owner labels without seeing what the app finds.

## What I learned

*For Max to write after the gate.*

## Out of scope

- Diagnostic-accuracy kinds (sensitivity, specificity, predictive values). A later spec once this gate passes.
- Deleting SPEC-031's labelling code (D9).
- Any change to the label rules in `eval/schema.md`, the scorer's matching rules or the thresholds.
- A neural or token-classification model, and any model download.
