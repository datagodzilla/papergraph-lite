# SPEC-031: The Model Labels the Numbers That Code Finds
*Created: 2026-12-14 19:27 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-14)**: "accept SPEC-031 and write the M5 build plan" (ACCEPT-SPEC-031-20261214). Drafted the same day at Max's request ("lets start M5 tasks", "just dive in and propose an approach") |
| Changes | SPEC-013 D5 (this is the new approach it asks for); SPEC-011 D3 (`SHOW_METRICS` may turn on only after this spec's gate passes); SPEC-023 D1 (the answer model gets a second, closed-choice job); SPEC-001 R4, §5 (one new budget), §6 (Metrics row, thresholds unchanged) |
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

The rule-based extractor (`web/lib/evidence/metrics.ts`, 554 lines of patterns) failed the metrics gate on its third fresh set: precision 0.897 (70 of 78) and recall 0.603 (70 of 116), against 0.95 and 0.70 (GATE-M1-METRICS-FAIL-20261208). Recall is the gap, and it splits by kind as follows (`eval/results/score-metrics-2026-12-08T13-57-00Z.json` against `eval/metric_labels_test3.json`):

| Kind | Found of labelled | Missed |
|---|---|---|
| `n` (population size) | 15 of 37 | 22 |
| `auc` | 22 of 34 | 12 |
| `hr` | 31 of 42 | 11 |
| `or` | 2 of 2 | 0 |
| `follow_up` | 0 of 1 | 1 |

SPEC-013 closed the gate as not passed and allowed metrics back only through a different extraction approach, with the same thresholds, on a fresh set frozen before any change, labelled blind by Max and run once after a clean review (D5). The misses are sentence forms the patterns don't cover ("89,546 adults were enrolled", "the model discriminated well (0.85)"). Every fix round raised the development scores and then failed on a fresh set. Writing more patterns is the approach that failed.

The project already runs a model in the visitor's browser (`ANSWER_MODEL_ID`, Llama 3.2 3B through WebLLM), and SPEC-023 proved the safe way to use it: the model picks from a closed list and the page shows source text, never model-written text.

## Grilled

| Question | Answer (proposed; Max to confirm or change) |
|---|---|
| Can the model invent a number? | No. Code lists the numbers in the sentence; the model can only attach a kind to a candidate ID. The value shown is parsed by code from the source text. An unknown ID is dropped (D2, D3) |
| Isn't tuning a prompt on the development sets the same trap as tuning patterns? | It can be. Two limits guard against it: the fresh set is picked and frozen before any prompt work starts (D6), and the prompt may change at most three times on the development sets (D5). If the development scores don't clear a margin above the thresholds, the gate isn't run and no fresh set is spent |
| What happens for a visitor who doesn't load the model? | They see no metrics, as today. Values from the old patterns are never shown: they failed the gate (D4) |
| Is this a new model, host or paid service? | No. The same pinned model, the same download host, no key, no cost (D8) |
| How is a browser model scored by a Node script? | A live Playwright spec on Max's machine runs the real model on the labelled abstracts and writes the found values; `score:metrics` scores that file with its unchanged rules (D7) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Code finds every number, the browser model labels each one (recommended)** | Recall no longer depends on matching a sentence form: every number is a candidate. The value always comes from the text. Reuses the pinned model, its loader and the SPEC-023 safety pattern. No new host | Metrics need the 1.8 GB model, so they become opt-in like answers. Adds model time to a search. A 3B model's labelling accuracy is unknown until measured |
| B. A small token-classification model trained for these six kinds, run with transformers.js | Fast, could run without the big model | Needs training data the project doesn't have (90 labelled abstracts, which must stay development data); a new model file, a new pin and a training pipeline; most of a milestone before the first score |
| C. Narrow the kinds (for example drop `n`) and keep the patterns | Smallest change | Not a different approach (SPEC-013 D5); it moves the target instead of meeting it, so it would read as lowering the bar |
| D. Do nothing | Nothing to build | R4 stays undelivered; T-019 stays blocked for good |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Code lists the candidates.** For each evidence sentence, a new `listCandidates(sentence)` returns every number in it with an ID (`<sentenceId>#<k>`), its exact text, the parsed value, any interval written right after it (the four `INTERVALS` shapes kept from `metrics.ts`), and any duration word right after it (`days`, `months`, `years`). Percentages, p-values, years written as 4-digit dates and numbers inside a citation bracket are not candidates. Thousands separators (`89,546`) are read as one number | Recall now rests on finding numbers, which code does reliably, not on matching sentence forms |
| D2 | **The model labels; it doesn't write.** One call per paper sends the paper's evidence sentences with the candidate IDs marked, and asks for `{"labels": [{"id": "...", "kind": "auc" \| "or" \| "hr" \| "rr" \| "n" \| "follow_up"}]}`, listing only the candidates that are one of those six. The label rules in the prompt are the ones in `eval/schema.md` (for example `n` is the size of each whole population studied, not of an arm; incidence rate ratios are `rr`). Temperature 0. The reply is checked against a JSON schema | The model does the one part code couldn't: judge what a number means from its sentence |
| D3 | **Code checks every label before it is kept.** An ID not in the list is dropped. Then, per kind: `auc` between 0 and 1; `or`, `hr`, `rr` above 0, and if an interval was read, low ≤ value ≤ high; `n` a whole number of at least 1, with no decimal and no interval; `follow_up` needs a duration word, which gives its unit. A label that fails is dropped and counted in the run's diagnostics. A value labelled twice for one paper is kept once (the schema's repeated-facts rule) | A precision floor that doesn't depend on the model, and an answer to the old precision misses (doses, counts read as `n`) |
| D4 | **Metrics show only from the model.** When `SHOW_METRICS` is on, metrics appear for a paper only after the visitor has loaded the answer model, and only for the papers on the page being shown (`PAGE_SIZE`). The rule-based `extractMetrics` stays in the repository as the baseline the eval reports beside the new score, and is never shown | Values from the failed rules must not reach visitors. Labelling only the visible page keeps the wait short |
| D5 | **Development first, with a stop rule.** The prompt is written and tuned on the three development sets (`metric_labels.json`, `metric_labels_test.json`, `metric_labels_test3.json`; 90 abstracts). It may change at most three times after its first scored run. The gate is run only if every development set reaches precision ≥ 0.97 and recall ≥ 0.75 with the final prompt. If not, M5 stops for a decision by Max and the fresh set stays unseen | The margin protects against a prompt that only fits the sets it was tuned on; the cap stops an endless fix round |
| D6 | **A fresh test set, frozen first.** Before any prompt work, `npm run pick:test-pmids` picks 30 new PMIDs by its existing rule, excluding all 90 development PMIDs, into `eval/metric_test4_pmids.json`, and the sha256 of the file goes into `decisions.md`. Max labels them blind into `eval/metric_labels_test4.json` from the template, and that file's sha256 is recorded too. No one runs the extractor on these PMIDs until the gate run | SPEC-013 D5 and SPEC-010 D2 and D3: the test can't influence the approach |
| D7 | **The gate run.** After a clean independent review of the code and the final prompt, a live spec (`web/e2e/metrics-live/`, marked live, Max's terminal, installed Chrome, headed, WebGPU) runs the real model once on the 30 frozen abstracts and writes `found[]` in the existing results format, with the model ID, the GPU adapter and the prompt's sha256. `score:metrics` scores it with its rules unchanged. Pass is precision ≥ 0.95 and recall ≥ 0.70 on at least 30 abstracts (SPEC-001 §6). The run happens once; a fail is recorded, not re-run | Same thresholds, same scorer, one run: the gate means what it meant in M1 |
| D8 | **No new model, host or cost.** The model is `ANSWER_MODEL_ID` as pinned in `web/lib/config.ts`, loaded by the existing loader. The allowlist and content security policy don't change. Using another model needs its own decision spec | Keeps the change to one variable: the approach, not the model |
| D9 | **One new budget.** `METRIC_LABEL_TIMEOUT_S` in `web/lib/config.ts` limits one paper's labelling call. It stays `null` (labelling off) until the development runs have measured a typical call; then it is set to 4 times the slowest measured call, rounded up to the next 5 s, by amendment, as SPEC-027 A2 did for MedCPT. A paper whose call times out shows no metrics | Budgets change only by decision spec (project rule); measuring first avoids guessing |
| D10 | **Metrics stay off until the gate passes.** `SHOW_METRICS` stays `false` through M5's build. It turns on only by a decision row after a passed gate and Max's review of the run | Visitors see no number that hasn't passed the gate (SPEC-011) |

## Consequences

- **Gets better:** recall no longer depends on writing a pattern for every way an abstract can state a number. The shown value is always the source text. The model work reuses everything M2 and M3 built.
- **Gets worse / trade-offs accepted:** metrics become opt-in, behind the same model download as answers. A search with metrics takes longer, by one model call per paper on the page. The scoring run needs Max's machine with WebGPU.
- **Effect on the ship threshold (SPEC-001 §6):** none. The Metrics row keeps 0.95 and 0.70 on at least 30 abstracts.
- **Diagrams to refresh (`/archify`):** the architecture figure gains a "label metrics" step beside "answer" in the browser. Flagged for a re-draw after the build.
- **Rollback:** `SHOW_METRICS` stays `false`; `METRIC_LABEL_TIMEOUT_S = null` turns labelling off. The rule extractor is untouched.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `listCandidates` lists every number in synthetic sentences, with intervals, durations and thousands separators read, and skips percentages, p-values, 4-digit years and citation numbers | `web/tests/evidence/candidates.test.ts` |
| AC2 | A model reply with an unknown ID, an unknown kind or invalid JSON drops that label or the whole reply, and never shows a value not in the candidates | `web/tests/evidence/label-metrics.test.ts` (fake model) |
| AC3 | Each D3 check drops the label it should (AUC above 1, ratio outside its interval, `n` with a decimal, `follow_up` with no duration word), and a value labelled twice is kept once | `web/tests/evidence/label-metrics.test.ts` |
| AC4 | With the model not loaded, or `METRIC_LABEL_TIMEOUT_S` null, or a call timed out, no metrics show and the rule extractor's values never show | `web/tests/graph.test.ts`, `web/e2e/metrics-off.spec.ts` |
| AC5 | Only papers on the visible page are sent for labelling | `web/tests/results-pages.test.ts` |
| AC6 | The fresh PMID list excludes all 90 development PMIDs, and the gate run's printed sha256 of both test4 files matches the values recorded in `decisions.md` before prompt work began | `web/tests/evals/pick-test-pmids.test.ts` (exclusion); the run's sha256 output (SPEC-011 AC7) compared with the decision rows |
| AC7 | The development runs meet D5 (each set ≥ 0.97 and ≥ 0.75) with at most three prompt changes, recorded in committed score files | `eval/results/score-metrics-*.json` and the decision row |
| AC8 | The gate run meets precision ≥ 0.95 and recall ≥ 0.70 on 30 abstracts, recording model ID, adapter and prompt sha256 | `web/e2e/metrics-live/` (Max's terminal), then `npm run score:metrics` |
| AC9 | No new address appears in any live run's recorded origins | the existing allowlist assertion in the live specs |

## For a non-technical reader

PaperGraph Lite can't yet show key numbers, such as how many patients a study had or how well a model predicted, because its rules missed too many of them in testing. This plan stops writing more rules. Code finds every number in the summary, and the small AI model already in the visitor's browser only says what each number is; the number shown is always copied from the summary. It costs nothing and sends nothing anywhere new. Visitors who switch the model on would see the numbers. Before anyone sees them, the approach must pass the same test the old rules failed, on 30 fresh summaries that the project owner labels without seeing what the app finds.

## What I learned

*For Max to write after the gate.*

## Out of scope

- Diagnostic-accuracy kinds (sensitivity, specificity, predictive values), the future idea in DECISION-TEST3-LABEL-RULES-20261208. A later spec once this one's gate passes.
- Showing metrics without the model.
- Any change to the label rules in `eval/schema.md` or to the scorer.
