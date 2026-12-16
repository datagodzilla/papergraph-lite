# M5 Metrics From a Learned Scorer Implementation Plan
*Created: 2026-12-15 20:39 EST*

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Metrics on result cards come from the numbers code finds, picked by a small logistic-regression scorer trained on the 90 development abstracts, and pass one gate run on the frozen test4 set at the unchanged thresholds (T-019).

**Architecture:**
- **Candidates and features.** `candidates.ts` (SPEC-031) lists every number and gains two number forms. A new `metric-features.ts` turns each candidate into a list of active binary feature names.
- **Scorer.** A pure trainer (`train-metric-scorer.ts`) fits one logistic regression per kind and sets thresholds from out-of-fold scores. A pure picker (`metric-scorer.ts`) applies the committed `metric-scorer-weights.json` and the SPEC-031 D3 checks, and returns `Metric[]`.
- **Runs.** `npm run train:metric-scorer` (Max's terminal) fetches the development abstracts, prints candidate coverage, scores the three held-out rotations into result files, and writes the final weights. `score:metrics` extracts with the scorer for the gate. The results page calls the picker directly, with no model.

**Tech Stack:** TypeScript, Next.js 16 static export, React 19, Vitest, Playwright, `tsx`. No new dependency.

**Spec:** `docs/specs/SPEC-033-a-learned-scorer-picks-the-metrics-from-code-candidates.md` (accepted, Max 2026-12-15, ACCEPT-SPEC-033-20261215). It changes SPEC-031 D1, D2, D4, D5 and D9. Read SPEC-031 D1 and D3, SPEC-013 D5 and `eval/schema.md` too.

<!-- toc -->
## Contents

- [Global Constraints](#global-constraints)
- [Review Focus](#review-focus)
- [Plan Rulings](#plan-rulings)
- [Carried From SPEC-031's Plan](#carried-from-spec-031s-plan)
  - [Task 1: Read two more number forms and add the M5 tasks (D1, AC1)](#task-1-read-two-more-number-forms-and-add-the-m5-tasks-d1-ac1)
  - [Task 2: Features for each candidate (D2, AC2)](#task-2-features-for-each-candidate-d2-ac2)
  - [Task 3: The trainer (D3, D4 thresholds, AC3)](#task-3-the-trainer-d3-d4-thresholds-ac3)
  - [Task 4: The picker, the shared checks and the placeholder weights (D4, AC4, AC5)](#task-4-the-picker-the-shared-checks-and-the-placeholder-weights-d4-ac4-ac5)
  - [Task 5: The training and held-out run (D1 coverage, D3, D5, R5)](#task-5-the-training-and-held-out-run-d1-coverage-d3-d5-r5)
  - [Task 6: `score:metrics` extracts with the scorer (D7, AC6, R3)](#task-6-scoremetrics-extracts-with-the-scorer-d7-ac6-r3)
  - [Task 7: Development runs and the stop rule (D1, D5, AC7)](#task-7-development-runs-and-the-stop-rule-d1-d5-ac7)
  - [Task 8: Metrics on the page from the scorer (D8, D9, D10, AC9, R4)](#task-8-metrics-on-the-page-from-the-scorer-d8-d9-d10-ac9-r4)
  - [Task 9: Review, then the one gate run (D6, D7, D10, AC8, AC10, T-019)](#task-9-review-then-the-one-gate-run-d6-d7-d10-ac8-ac10-t-019)

<!-- /toc -->

## Global Constraints

**How work is done:**
- Agents don't run git. Each commit step gives Max the file list and the message, and Max commits.
- Test first: write the test, run it, see it fail for the right reason, then write the code.
- Never lower a threshold, or skip or weaken a test. Where a test's setup must change, its assertions stay word for word (Plan Rulings R3, R4).
- A problem that takes more than one attempt gets an issue-log entry (`/issue-log open`), written in the session that saw it.
- Run web commands from `web/`. In the sandbox, `next build`, the static server, Playwright and PubMed can't be reached (ISSUE-001, ISSUE-016), so Max runs builds, browser tests, training and the gate. Max runs scripts as `npm run <script>`; agents run TypeScript only through Vitest.

**Public repository and data:**
- Tests and fixtures stay synthetic. Never save abstracts, titles, sentences, keys, email addresses or local paths. Result and weight files hold PMIDs, kinds, values, units, feature names, numbers and hashes only.
- No new address: the allowlist in `web/lib/config.ts` and the content security policy don't change.
- No extractor, feature code or scorer runs on the PMIDs in `eval/metric_test4_pmids.json` before Task 9's gate run.

**Values (copied from SPEC-033, SPEC-031 D3 and SPEC-001 §6):**
- Kinds: exactly `auc`, `or`, `hr`, `rr`, `n`, `follow_up`. Units: `null`, or `"days"`, `"months"`, `"years"` for `follow_up` only.
- Checks after picking: `auc` 0 ≤ v ≤ 1; `or`, `hr`, `rr` v > 0 and, with an interval, low ≤ v ≤ high; `n` a whole number ≥ 1, no decimal point in its text, no interval; `follow_up` needs a duration word, which gives the unit. A repeated value is kept once per paper.
- Training constants (in `train-metric-scorer.ts`; after the first scored held-out run each change counts against the D5 cap): `STEPS = 2000`, `LEARNING_RATE = 0.5`, `L2 = 0.01`, `FOLDS = 5`, `PRECISION_FLOOR = 0.98`, `MIN_POSITIVES = 10`, weights rounded to 6 decimal places.
- Development sets: `eval/metric_labels.json` (dev1), `eval/metric_labels_test.json` (dev2), `eval/metric_labels_test3.json` (dev3).
- Development bar (D5): each held-out rotation reaches precision ≥ 0.97 and recall ≥ 0.75; at most three changes in total after the first scored held-out run; one run is all three rotations.
- Gate (D7): precision ≥ 0.95 and recall ≥ 0.70 on at least 30 abstracts, one run, `score:metrics` matching rules unchanged.
- test4: `eval/metric_test4_pmids.json`, sha256 `cab64f47784f3d4e5602f00bce94db59e4e53a9766f4d8a7dce85f37b3978c8c`; labels `eval/metric_labels_test4.json`.
- `SHOW_METRICS` stays `false` throughout this plan. `METRIC_LABEL_TIMEOUT_S` stays `null`.

## Review Focus

1. **A paper with no sentences, or no candidates.** `pickMetrics` returns `[]` and nothing throws. Pinned in Task 4.
2. **A kind switched off (`threshold: null`).** It never fires, however high its score. Pinned in Task 4.
3. **The same value written in two sentences of one paper.** One metric is returned. Pinned in Task 4.
4. **The untrained placeholder weights (Task 4) reach the page.** No metric is shown, and nothing throws. Pinned in Task 4.
5. **The trainer is pointed at test4** (a labels path containing `test4`, or a PMID in `metric_test4_pmids.json`). It exits 3 before fetching anything. Pinned in Task 5.

## Plan Rulings

- **R1, one feature vocabulary for all six kinds.** D2's per-kind lists are one shared list of names, where cue and pattern features carry their kind (`cue:hr:d0-1`, `pattern:auc`). Each kind's regression has its own weights over the whole list. Same features, simpler code.
- **R2, the checks move to one module.** SPEC-031's `kindCheck` moves from `label-metrics.ts` to a new `metric-checks.ts`, so the picker and the unwired labelling code share it. `label-metrics.test.ts` doesn't change.
- **R3, the baseline stays runnable.** `score:metrics` defaults to the scorer (D7). `--extractor patterns` runs `extractMetrics` and writes the file fields it always wrote. The tests that pin the baseline (`tests/evals/metrics-switch.test.ts` and the baseline cases in `tests/evals/scoring.test.ts`) pass `extractor: "patterns"`, and their assertions don't change.
- **R4, the model-dependent card states go (D8).** `MetricsState` keeps only the states that can still happen. Tests that assert the removed texts ("Metrics need a browser with WebGPU", the waiting text) are replaced by tests asserting those texts never appear and metrics show without a model. Each replaced test is listed in Task 8's report.
- **R5, the training run is the development run.** One `train:metric-scorer` run prints coverage, writes the three held-out result files and the final weights. Each tuning round is one run.

## Carried From SPEC-031's Plan

- **Hook leak:** `__loadSharedModel` and `createScriptedModel` ship in the public bundle (inert at runtime). This isn't in SPEC-033. Max chose on 2026-12-15 to fix it in Task 8 (Step 6), before the gate (DECISION-SPEC-031-TRACKER-TASKS-20261215).
- **Answer-panel chips:** SPEC-030's chips still use `extractMetrics` (`SHOW_ANSWER = false`). This is unchanged and still Max's decision before either flag turns on.

---

### Task 1: Read two more number forms and add the M5 tasks (D1, AC1)

**Files:**
- Modify: `web/lib/evidence/candidates.ts`, `00_PROJECT_TRACKER/tasks.yaml`
- Test: `web/tests/evidence/candidates.test.ts`

**Interfaces:**
- Produces: `listCandidates(sentence: EvidenceSentence): Candidate[]`, signature and `Candidate` shape unchanged.

- [ ] **Step 1: Write the failing tests** (synthetic sentences):
  - `reads space and thin-space grouped numbers (SPEC-033 D1)`: "527 226 adults" and "527 226 adults" each give one candidate, value 527226, `raw` "527 226" / "527 226", `hasDecimal` false.
  - `reads million and billion (SPEC-033 D1)`: "37.1 million people" gives value 37100000 with `raw` "37.1 million" and `hasDecimal` true; "2 billion" gives 2000000000.
  - `space grouping rule`: a space-grouped number is a first group of 1 to 3 digits followed by groups of exactly 3 digits. "45 1200 patients" gives two candidates (45 and 1200). "45 120 patients" gives one candidate, 45120: a known, accepted limit (rare in abstracts; it is only a candidate, and the scorer and checks still judge it). "in 2019 120 patients" gives 120 only, because the year rule runs first.
- [ ] **Step 2: Run them.** `npx vitest run tests/evidence/candidates.test.ts`. Expected: the new tests FAIL; every existing test passes.
- [ ] **Step 3: Extend `NUMBER`** in `candidates.ts` with the space and thin-space grouping (`\d{1,3}(?:[   ]\d{3})+`, tried before the plain form), strip those spaces when parsing, and after a number accept `\s+(million|billion)\b` into `raw` and multiply the value.
- [ ] **Step 4: Run all evidence tests.** `npx vitest run tests/evidence/`. Expected: PASS.
- [ ] **Step 5: Add the M5 tasks to `tasks.yaml`** (status `todo`, phase `M5`): T-061 Tasks 1 to 4 (Claude), T-062 training script (Claude), T-063 `score:metrics` scorer (Claude), T-064 development runs (Max and Claude), T-065 metrics on the page (Claude), T-066 test4 labelled blind (Max), T-067 the gate run (Max). Set T-019's `next_action` to "Resume at T-067 (SPEC-033 D7)". Leave T-055 to T-060 as they are. Run `bash ~/.claude/skills/project-tracker/scripts/run.sh status` before and after, and expect 7 more tasks than before.
- [ ] **Step 6: Commit (Max).** Files: `candidates.ts`, `candidates.test.ts`, `tasks.yaml`, `docs/specs/SPEC-033-*.md`, this plan, `00_PROJECT_TRACKER/decisions.md`. Message: `feat(metrics): candidates read space-grouped numbers and millions (SPEC-033 D1)`.

### Task 2: Features for each candidate (D2, AC2)

**Files:**
- Create: `web/lib/evidence/metric-features.ts`
- Test: `web/tests/evidence/metric-features.test.ts`

**Interfaces:**
- Consumes: `listCandidates`; `extractMetrics(sentences: EvidenceSentence[]): Metric[]` from `metrics.ts`.
- Produces:
  ```ts
  export type MetricKind = Metric["kind"];
  export const KINDS: readonly MetricKind[]; // ["auc","or","hr","rr","n","follow_up"]
  export const FEATURE_NAMES: readonly string[]; // the full vocabulary, sorted
  export interface FeaturedCandidate { candidate: Candidate; features: string[] } // active names, sorted, each in FEATURE_NAMES
  export function paperFeatures(sentences: EvidenceSentence[]): FeaturedCandidate[];
  ```

- [ ] **Step 1: Write the failing tests**, one per feature family, each with a near-miss sentence where the feature stays off:
  - `cue words by kind and distance`: "HR 0.79" fires `cue:hr:d0-1`; "the hazard ratio for death was 0.79" fires `cue:hr:d5-10`; "OR 1.2" doesn't fire any `cue:hr:*`.
  - `population words`: "89,546 adults were enrolled" fires `after:population` and `cue:n:*` from "enrolled" only if it is before the number (it isn't here; assert `cue:n:*` is off and `after:population` on).
  - `word after the number`: "12 deaths" fires `after:outcome`; "4.2 years" fires `after:duration`; "5 per 1000" fires `after:per`.
  - `shape`: "0.85" fires `shape:decimal`, `shape:dp2`, `shape:lt1`; "89,546" fires `shape:grouped`, `shape:ge1000`; "0.79 (95% CI 0.72-0.87)" fires `shape:interval`.
  - `pattern hit`: a sentence `extractMetrics` reads as HR 0.79 fires `pattern:hr` on that candidate and on no other candidate of the sentence.
  - `vocabulary`: every active name of every test is in `FEATURE_NAMES`, and two calls on the same sentences give equal output.
- [ ] **Step 2: Run them.** `npx vitest run tests/evidence/metric-features.test.ts`. Expected: FAIL, "Failed to resolve import @/lib/evidence/metric-features".
- [ ] **Step 3: Implement.** Cue lists per kind start from `metrics.ts`'s names (`NAME_WORD`, `AUC_NAME` spellings) plus, for `n`, patients, participants, adults, children, women, men, individuals, enrolled, included, cohort, and, for `follow_up`, follow-up, followed, median follow-up. Distance is counted in word tokens between the end of the cue and the number, bucketed `d0-1`, `d2-4`, `d5-10`, `d11+`; only cues before the number in the same sentence count. Shape bins: `lt1`, `1to10`, `10to1000`, `ge1000`; `dp1`, `dp2`, `dp3+`. Pattern hits match by `sentenceId` and value.
- [ ] **Step 4: Run all evidence tests.** Expected: PASS.
- [ ] **Step 5: Commit (Max).** Files: `metric-features.ts`, its test. Message: `feat(metrics): binary features for each number candidate (SPEC-033 D2)`.

### Task 3: The trainer (D3, D4 thresholds, AC3)

**Files:**
- Create: `web/lib/evidence/train-metric-scorer.ts`
- Test: `web/tests/evidence/train-metric-scorer.test.ts`

**Interfaces:**
- Consumes: `FeaturedCandidate`, `KINDS`, `FEATURE_NAMES`.
- Produces:
  ```ts
  export interface KindModel { bias: number; weights: number[]; threshold: number | null } // weights align with features
  export interface ScorerWeights { version: 1; features: string[]; kinds: Record<MetricKind, KindModel> }
  export interface TrainingPaper { pmid: string; items: { features: string[]; positive: MetricKind[] }[] }
  export function labelPaper(pmid: string, featured: FeaturedCandidate[], labels: { kind: MetricKind; value: number }[]): TrainingPaper;
  export function trainScorer(papers: TrainingPaper[]): ScorerWeights;
  export function scoreOf(model: KindModel, features: string[], vocab: string[]): number; // sigmoid
  ```

- [ ] **Step 1: Write the failing tests** on a synthetic fixture of 20 papers (features written by hand, no text):
  - `labelPaper marks every matching candidate positive`: two candidates with value 0.79 and a label `hr 0.79` are both positive for `hr` and negative for the other kinds.
  - `is deterministic`: `JSON.stringify(trainScorer(p))` is identical on two calls, and every number has at most 6 decimal places.
  - `separates the fixture`: on the training papers, every positive `hr` item scores above every negative.
  - `sets each threshold from out-of-fold scores`: with one paper whose features appear nowhere else, its fold's out-of-fold score differs from its in-sample score, and the threshold equals the value computed by hand from the out-of-fold scores (lowest t where precision ≥ 0.98 at t and at every higher candidate threshold).
  - `switches off a thin kind`: a kind with 9 positives gets `threshold: null`; with 10 it gets a number.
- [ ] **Step 2: Run them.** Expected: FAIL, unresolved import.
- [ ] **Step 3: Implement.** Batch gradient descent on log loss plus `L2 × ‖w‖²` (bias not regularised), from zero weights, for `STEPS` steps at `LEARNING_RATE`. Folds: sort papers by PMID, paper i goes to fold `i % FOLDS`. Out-of-fold scores come from a model trained on the other folds with the same constants. Round weights, bias and thresholds to 6 decimal places.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit (Max).** Files: `train-metric-scorer.ts`, its test. Message: `feat(metrics): deterministic logistic-regression trainer with out-of-fold thresholds (SPEC-033 D3, D4)`.

### Task 4: The picker, the shared checks and the placeholder weights (D4, AC4, AC5)

**Files:**
- Create: `web/lib/evidence/metric-checks.ts`, `web/lib/evidence/metric-scorer.ts`, `web/lib/evidence/metric-scorer-weights.json`
- Modify: `web/lib/evidence/label-metrics.ts` (import `kindCheck`)
- Test: `web/tests/evidence/metric-scorer.test.ts`, `web/tests/evidence/metric-scorer-weights.test.ts`

**Interfaces:**
- Consumes: `paperFeatures`, `ScorerWeights`, `scoreOf`.
- Produces:
  ```ts
  // metric-checks.ts
  export type DropReason = "unknown_id" | "contradicted" | "auc_range" | "ratio_range" | "n_not_whole" | "follow_up_no_unit";
  export function kindCheck(kind: MetricKind, c: Candidate): DropReason | null;
  // metric-scorer.ts
  export function pickMetrics(sentences: EvidenceSentence[], weights?: ScorerWeights): Metric[]; // default: the committed JSON
  export function weightsSha256(weights: ScorerWeights): string;
  ```

- [ ] **Step 1: Write the failing tests:**
  - `picks the kind furthest above its threshold`: hand-written weights where `hr` scores 0.9 against threshold 0.6 and `or` 0.95 against 0.9 pick `hr`.
  - `drops a candidate below every threshold`, `a kind with threshold null never fires` (Review Focus 2).
  - `applies the SPEC-031 D3 checks`: a picked `auc` of 1.4 and a picked `n` with a decimal are dropped.
  - `keeps a repeated value once per paper` (Review Focus 3) and `returns [] for no sentences or no candidates` (Review Focus 1).
  - `follow_up takes its unit from the duration word`.
  - `the committed placeholder picks nothing` (Review Focus 4): with the default weights, a sentence "HR 0.79 (95% CI 0.72-0.87)" gives `[]`.
  - In `metric-scorer-weights.test.ts`: `holds only known names, the six kinds and numbers` (AC5): `features` equals `FEATURE_NAMES`, `kinds` has exactly the six keys, every other leaf is a number or null; a copy with an extra string field fails the check function the test uses.
- [ ] **Step 2: Run them.** Expected: FAIL, unresolved imports.
- [ ] **Step 3: Implement.** Move `kindCheck` and `DropReason` to `metric-checks.ts` and re-export `DropReason` from `label-metrics.ts` so its callers compile unchanged. Write the placeholder JSON: `features` = `FEATURE_NAMES`, every kind `{ bias: 0, weights: [0, …], threshold: null }`. `weightsSha256` hashes `JSON.stringify(weights)`.
- [ ] **Step 4: Run all evidence tests, including `label-metrics.test.ts` unchanged.** Expected: PASS.
- [ ] **Step 5: Commit (Max).** Files: the three new files, `label-metrics.ts`, both tests. Message: `feat(metrics): pick metrics with the learned scorer and the shared checks (SPEC-033 D4)`.

### Task 5: The training and held-out run (D1 coverage, D3, D5, R5)

**Files:**
- Create: `web/lib/train-run.ts`, `web/scripts/train-metric-scorer.ts`
- Modify: `web/package.json` (script `"train:metric-scorer": "tsx scripts/train-metric-scorer.ts"`)
- Test: `web/tests/evals/train-run.test.ts`

**Interfaces:**
- Consumes: `RunDeps`, `CliOutcome`, `FsLike` from `scoring-run.ts`; `parseLabels`, `scoreMetrics`, `buildMetricsResult` from `scoring.ts`; `splitSentences`; Tasks 2 to 4.
- Produces: `runTrainMetricScorer(opts: { labelsPaths: [string, string, string]; test4PmidsPath: string; outDir: string; weightsPath: string }, deps: RunDeps): Promise<CliOutcome>`.
  - Exit codes: 0 every rotation meets the D5 bar; 1 bar missed (weights still written); 3 invalid input, a test4 overlap, or PubMed unreachable (nothing written).
  - Writes three files `train-metrics-heldout-<dev1|dev2|dev3>-<stamp>.json` (renamed from `score-metrics-heldout-` so the admin page, which reads every `score-metrics-*` file, ignores them; ledger ruling 2026-12-16). Each holds the `buildMetricsResult` fields plus `source: "heldout"`, `heldOut`, `trainedOn`, `weightsSha256` (of the rotation's weights), `labelsSha256` and a `coverage` block per kind (labelled, listed as candidate).
  - Writes the final weights trained on all three sets to `weightsPath`, and prints its sha256.

- [ ] **Step 1: Write the failing tests** with a fake client returning synthetic records:
  - `refuses test4` (Review Focus 5): a labels path containing `test4`, or a dev label PMID found in the test4 list, gives exit 3, no fetch call and no file.
  - `writes three held-out files and the weights`: file names, `heldOut`/`trainedOn` pairs, and that no saved string is longer than 64 characters (no text).
  - `scores each rotation with weights trained on the other two`: a fixture where one set's only `hr` cue appears nowhere else gives that rotation's `hr` recall 0.
  - `reports coverage per kind` and `exit 1 when a rotation misses 0.97 / 0.75, exit 0 when all meet it`.
  - `PubMed unreachable is exit 3 and writes nothing`.
- [ ] **Step 2: Run them.** `npx vitest run tests/evals/train-run.test.ts`. Expected: FAIL, unresolved import.
- [ ] **Step 3: Implement** `train-run.ts` and the thin script (defaults: the three development label files, `../eval/metric_test4_pmids.json`, `../eval/results`, `lib/evidence/metric-scorer-weights.json`), following `score-metrics.ts` and `nodeDeps()`.
- [ ] **Step 4: Run the full suite.** `npx vitest run`, `npx tsc --noEmit`, `npx eslint .`. Expected: all clean.
- [ ] **Step 5: Commit (Max).** Files: `train-run.ts`, the script, `package.json`, the test. Message: `feat(eval): train the metric scorer and score three held-out rotations (SPEC-033 D3, D5)`.

### Task 6: `score:metrics` extracts with the scorer (D7, AC6, R3)

**Files:**
- Modify: `web/lib/scoring-run.ts`, `web/scripts/score-metrics.ts`
- Test: `web/tests/evals/scoring.test.ts`, `web/tests/evals/metrics-switch.test.ts`

**Interfaces:**
- Produces: `runMetricsScoring` gains `extractor?: "scorer" | "patterns"` (default `"scorer"`); the CLI gains `--extractor`. A scorer run's file adds `source: "scorer"` and `weightsSha256`; a patterns run's file is unchanged.

- [ ] **Step 1: Write the failing tests** in `scoring.test.ts`: `extracts with the scorer by default and records the weights sha256` (inject weights through the fake deps or a module mock); `--extractor patterns writes the baseline file unchanged`; `never reports extractMetrics' values in a scorer run` (a fixture where the two disagree). Change the existing baseline tests' calls to pass `extractor: "patterns"`, assertions untouched (R3).
- [ ] **Step 2: Run them.** Expected: the new tests FAIL; the baseline tests pass.
- [ ] **Step 3: Implement.** `foundFrom` takes the extractor; `--found` mode is unchanged.
- [ ] **Step 4: Run the full suite.** Expected: PASS.
- [ ] **Step 5: Commit (Max).** Files: both source files, both tests. Message: `feat(eval): score:metrics extracts with the learned scorer, patterns kept as baseline (SPEC-033 D7)`.

### Task 7: Development runs and the stop rule (D1, D5, AC7)

- [ ] **Step 1: Max runs the first scored run** from `web/`: `npm run train:metric-scorer`. Paste the output. Claude reads the three held-out files (PMIDs, kinds and values only) and records coverage and the rotation scores in the ledger.
- [ ] **Step 2: Tune within the cap.** If any rotation misses 0.97 / 0.75, Claude proposes one change (feature list, threshold rule or regularisation), writes a decision row `DECISION-METRIC-SCORER-CHANGE-<n>-<date>` with the before numbers and what changes, makes the change test-first, and Max re-runs. At most three changes in total.
- [ ] **Step 3: Apply the stop rule.** When every rotation meets the bar, write `DEV-PASS-SPEC-033-<date>` with the three rotations' scores, the final weights' sha256 and the result file names. If the third change still misses, write `DEV-STOP-SPEC-033-<date>`, leave test4 unseen, and stop for Max. Never run Task 9 after a stop.
- [ ] **Step 4: Commit (Max).** Files: the held-out result files, `metric-scorer-weights.json`, `decisions.md`, and any changed source and tests. Message: `eval(metrics): SPEC-033 held-out development runs (<pass or stop>)`.

### Task 8: Metrics on the page from the scorer (D8, D9, D10, AC9, R4)

**Files:**
- Modify: `web/components/results/results-screen.tsx`, `web/components/results/article-card.tsx`, `web/components/results/results-table.tsx`
- Delete from use: `web/components/results/use-page-metrics.ts` (the file stays, unwired, D9)
- Test: `web/tests/results-pages.test.ts`, the article-card and results-table tests that assert metric states, `web/e2e/metrics-off.spec.ts`
- Hook leak (Step 6): modify `web/lib/answer/shared-model.ts` and the `build` script in `web/package.json`; create `web/scripts/check-no-test-hooks.mjs`; test `web/tests/answer/shared-model-hooks.test.ts`

**Interfaces:**
- Consumes: `pickMetrics(sentences)`.

- [ ] **Step 1: Write the failing tests:** `shows metrics from the scorer with no model loaded` (metrics on through the test flag, a module-mocked weights file that picks "HR 0.79"); `never shows the WebGPU or waiting text`; `shows no metrics with SHOW_METRICS false`. Replace the removed-state tests as R4 says and list them in the task report.
- [ ] **Step 2: Run them.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** `results-screen.tsx` computes each visible article's metrics with `pickMetrics(a.sentences)` in a `useMemo` when `metricsEnabled()`; drop the `usePageMetrics` call and the `no_webgpu`/`unavailable`/`waiting` states. `SHOW_METRICS` stays `false`.
- [ ] **Step 4: Run the full suite, tsc and eslint.** Expected: clean. Then Max runs `npm run build:e2e && npx playwright test` and pastes the tail.
- [ ] **Step 5: Commit (Max).** Files: the components and tests. Message: `feat(results): metrics come from the learned scorer, no model needed (SPEC-033 D8)`.
- [ ] **Step 6: Hook leak (Max, 2026-12-15), test first.**
  - Failing tests in `web/tests/answer/shared-model-hooks.test.ts`:
    - `shared-model.ts has no static import of the test model`: its source never matches `import ... from "@/components/answer/test-model"`.
    - `the test model loads only behind the literal flag check`: the only import of `test-model` is a dynamic `import()` inside a branch whose condition is the literal `process.env.NEXT_PUBLIC_TEST_FAKE_MODEL === "1"`, so Next inlines it and drops the branch. A call to `fakeModelEnabled()` is not enough. The `__loadSharedModel` assignment sits behind the same literal check.
    - `check-no-test-hooks fails on a build folder holding a test hook`: synthetic temp folders. One whose `.js` file contains `__loadSharedModel` makes the check exit non-zero and name the file. A clean one exits 0. An empty or missing folder exits non-zero, so the check can't pass on nothing.
  - Run them. Expected: the first two FAIL against today's `shared-model.ts:3` and `:62`, and the third FAILs because the script doesn't exist.
  - Implement. Load the scripted model with `await import(...)` inside the literal-guarded branch. Write `scripts/check-no-test-hooks.mjs <dir>`: it scans `<dir>/**/*.js` for `__loadSharedModel` and for one distinctive string literal from `test-model.ts` that minifying keeps. It also checks that the `NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S`, `NEXT_PUBLIC_TEST_SHOW_ANSWER` and `NEXT_PUBLIC_TEST_SHOW_METRICS` names don't appear. Append `&& node scripts/check-no-test-hooks.mjs out` to `build`, after the MedCPT check. Only the public `out/` is checked, never the test build folders.
  - Run the full suite, tsc and eslint. Expected: clean. Max runs `npm run build` and pastes the tail; it must end without a hook error. If a flag name is still in `out/`, record it in the report: the fix is the same literal guard. Don't loosen the check.
  - Commit (Max). Files: `shared-model.ts`, `package.json`, the script, the test. Message: `fix(build): test-model hooks stay out of the public bundle (SPEC-031 carried finding)`.

### Task 9: Review, then the one gate run (D6, D7, D10, AC8, AC10, T-019)

- [ ] **Step 1: Independent review** of the whole branch since BASE (the commit before Task 1), on the most capable model, with this plan's Review Focus and the carried findings. Fix Critical and Important findings test-first before Step 3.
- [ ] **Step 2: Max labels test4 blind** into `eval/metric_labels_test4.json` from `eval/templates/metric_labels.json`, by `eval/schema.md`'s rules, with no scorer output for those PMIDs. Claude adds `FREEZE-METRIC-LABELS-TEST4-<date>` with the file's sha256. This can happen any time after Task 1, but before Step 3.
- [ ] **Step 3: Max runs the gate once** from `web/`: `npm run score:metrics -- --labels ../eval/metric_labels_test4.json --pmids ../eval/metric_test4_pmids.json`. Expected: the printed PMID sha256 is `cab64f47784f3d4e5602f00bce94db59e4e53a9766f4d8a7dce85f37b3978c8c`, the labels sha256 matches its row, and the weights sha256 matches DEV-PASS-SPEC-033.
- [ ] **Step 4: Record the result.** Claude writes `GATE-M5-METRICS-<PASS|FAIL>-<date>` with the scores and hashes. A fail is recorded, not re-run. `SHOW_METRICS` stays `false`; turning it on is Max's separate decision row after reviewing the run.
- [ ] **Step 5: Commit (Max).** Files: the labels file, the gate result file, `decisions.md`. Message: `eval(metrics): M5 metrics gate on test4 (<pass or fail>)`.
