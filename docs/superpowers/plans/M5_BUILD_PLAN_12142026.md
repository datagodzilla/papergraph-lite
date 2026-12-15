# M5 Metrics From Model Labels Implementation Plan
*Created: 2026-12-14 19:32 EST*

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Metrics on result cards come from numbers that code finds in the abstract and the in-browser model labels, scored once on a fresh frozen set against the unchanged thresholds (T-019).

**Architecture:**
- **Candidates and labels.** `web/lib/evidence/candidates.ts` lists every number in a sentence. `web/lib/evidence/label-prompt.ts` builds the closed-choice request and parses the reply. `web/lib/evidence/label-metrics.ts` runs one model call per paper, checks each label and returns `Metric[]` whose values come from the text.
- **On the page.** The answer model instance moves to `web/lib/answer/shared-model.ts` so the answer panel and the result cards share one load. A hook labels only the papers on the visible page, after the visitor has loaded the model. The graph stops calling the rule extractor for cards.
- **Scoring.** A test-only build exposes a window hook; a live Playwright spec on Max's machine runs it on a labelled set and writes a found-values file; `score:metrics --found` scores that file with the unchanged rules.

**Tech Stack:** TypeScript, Next.js 16 static export, React 19, Vitest, Playwright, WebLLM (`@mlc-ai/web-llm`, already pinned), `tsx`.

**Spec:** `docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md` (accepted, Max 2026-12-14, ACCEPT-SPEC-031-20261214). It changes SPEC-013 D5, SPEC-011 D3, SPEC-023 D1 and SPEC-001 R4, §5, §6. Read SPEC-013 D5 and `eval/schema.md` too.

<!-- toc -->
## Contents

- [Global Constraints](#global-constraints)
- [Review Focus](#review-focus)
- [Plan Rulings](#plan-rulings)
- [Open Decision for Max](#open-decision-for-max)
  - [Task 1: Freeze the fresh test set and add the M5 tasks (D6, AC6)](#task-1-freeze-the-fresh-test-set-and-add-the-m5-tasks-d6-ac6)
  - [Task 2: List the candidates (D1, AC1)](#task-2-list-the-candidates-d1-ac1)
  - [Task 3: The label request and its parser (D2, D8, AC2)](#task-3-the-label-request-and-its-parser-d2-d8-ac2)
  - [Task 4: Label one paper and check every label (D3, D9, AC2, AC3)](#task-4-label-one-paper-and-check-every-label-d3-d9-ac2-ac3)
  - [Task 5: Metrics on the visible page, from the model only (D4, D10, AC4, AC5)](#task-5-metrics-on-the-visible-page-from-the-model-only-d4-d10-ac4-ac5)
  - [Task 6: The live metric run and `score:metrics --found` (D7, AC8, AC9)](#task-6-the-live-metric-run-and-scoremetrics---found-d7-ac8-ac9)
  - [Task 7: Development runs and the timeout amendment (D5, D9, AC7)](#task-7-development-runs-and-the-timeout-amendment-d5-d9-ac7)
  - [Task 8: Review, then the one gate run (D7, D10, AC8, T-019)](#task-8-review-then-the-one-gate-run-d7-d10-ac8-t-019)

<!-- /toc -->

## Global Constraints

**How work is done:**
- Agents don't run git. Each commit step gives Max the file list and the message, and Max commits.
- Test first: write the test, run it, see it fail for the right reason, then write the code.
- Never lower a threshold, or skip or weaken a test. Where a browser test's steps change (Task 5), its assertions stay word for word.
- A problem that takes more than one attempt gets an issue-log entry (`/issue-log open`), written in the session that saw it.
- Run web commands from `web/`. In the sandbox, `next build`, the static server and Playwright can't run (ISSUE-001), so Max runs builds, browser tests and live runs. Run Node scripts as `node --import tsx scripts/X.ts`.

**Public repository and data:**
- Tests and fixtures stay synthetic. Never save abstracts, titles, sentences, keys, email addresses or local paths. Result files hold PMIDs, kinds, values, units, IDs, timings and hashes only (`eval/schema.md`).
- No new address: the allowlist in `web/lib/config.ts` and the content security policy don't change (D8).

**Values (copied from SPEC-031 and SPEC-001 §6):**
- Kinds: exactly `auc`, `or`, `hr`, `rr`, `n`, `follow_up`. Units: `null`, or `"days"`, `"months"`, `"years"` for `follow_up` only.
- Candidate ID: `<sentenceId>#<k>`, `k` counting from 1 in text order within the sentence.
- Model reply: `{"labels": [{"id": "...", "kind": "..."}]}`. Temperature 0. Model: `ANSWER_MODEL_ID`, unchanged.
- Checks: `auc` 0 ≤ v ≤ 1; `or`, `hr`, `rr` v > 0 and, with an interval, low ≤ v ≤ high; `n` a whole number ≥ 1, no decimal point in its text, no interval; `follow_up` needs a duration word, which gives the unit.
- Development stop rule: each of the three development sets reaches precision ≥ 0.97 and recall ≥ 0.75; at most three prompt changes after the first scored run.
- Gate: precision ≥ 0.95 and recall ≥ 0.70 on at least 30 abstracts, one run, `score:metrics` rules unchanged.
- `METRIC_LABEL_TIMEOUT_S`: `null` until amended; then 4 × the slowest measured call, rounded up to the next 5 s.
- `SHOW_METRICS` stays `false` throughout this plan.
- Fresh set files: `eval/metric_test4_pmids.json`, `eval/metric_labels_test4.json`.

## Review Focus

1. **A sentence with no numbers, or a paper with no candidates.** No model call is made and the paper shows no metrics. Pinned in Task 4 ("makes no model call when there are no candidates").
2. **A reply that labels the same candidate twice with different kinds.** Neither label is kept, because the model contradicted itself. Pinned in Task 4.
3. **The visitor pages forward while labelling runs.** The late result for the old page is dropped, not shown on the new page. Pinned in Task 5 ("drops a result for a page that is no longer shown").
4. **A number with a thousands separator inside an interval, or a European decimal point (`0·85`).** It is read as one number with the right value. Pinned in Task 2.
5. **Marker text inside an abstract (`SENTENCES END`, a fake ID).** It is stripped before the request, as for answers, so it can't forge a candidate. Pinned in Task 3.

## Plan Rulings

- **R1, the rule extractor's other uses.** `extractMetrics` stays for the baseline score (`score:metrics` without `--found`) and for the answer panel's score chips (SPEC-030, not changed by SPEC-031). It stops feeding cards and the comparison table (D4). See the Open Decision.
- **R2, the token cap is not a budget.** The label call's `maxTokens` is `32 + 24 × candidates`, capped at 1024: enough for every candidate's ID and kind. It is a size, set in code beside the prompt, not a SPEC-001 §5 budget.
- **R3, measuring before the timeout exists.** While `METRIC_LABEL_TIMEOUT_S` is `null`, the site labels nothing, but the eval hook runs with an eval-only ceiling of 120 s per call so Task 7 can measure. The ceiling never reaches the public build: the hook exists only in the metrics-eval build.
- **R4, the metrics-on browser build.** Its cards now get metrics from the scripted test model. The card test's steps gain "load the model"; its assertions don't change.

## Open Decision for Max

**SPEC-030's answer-panel score chips still use the rule extractor.** SPEC-031 D4 says the old rules' values are never shown, but SPEC-030 D1 shows them in the answer panel, which is off on the public site (`SHOW_ANSWER = false`). This plan leaves the panel as SPEC-030 decided (R1). Before `SHOW_ANSWER` or `SHOW_METRICS` turns on, decide whether the panel's chips should also come from model labels. That would need an amendment to SPEC-030.

---

### Task 1: Freeze the fresh test set and add the M5 tasks (D6, AC6)

**Files:**
- Test: `web/tests/evals/pick-test-pmids.test.ts`
- Create (by Max's run): `eval/metric_test4_pmids.json`, then `eval/metric_labels_test4.json`
- Modify: `00_PROJECT_TRACKER/tasks.yaml`, `00_PROJECT_TRACKER/decisions.md`

**Interfaces:**
- Consumes: `runPickTestPmids({ searchPath, devLabelsPath, outPath, total, force, excludePmidsPaths }, deps)` as it is.
- Produces: the two frozen files and their sha256 values in `decisions.md`, read by Task 8.

- [ ] **Step 1: Write the failing test** in the `exclude files (SPEC-011 D6)` describe: `it("keeps out every PMID of the three development sets (SPEC-031 AC6)")`. Fake the dev labels with PMIDs A, the two exclude files with PMIDs B and C, and a saved search holding A, B, C and 30 others. Assert the written list has 30 PMIDs and none from A, B or C.
- [ ] **Step 2: Run it.** `npx vitest run tests/evals/pick-test-pmids.test.ts`. Expected: PASS at once, since `--exclude-pmids` already exists. This test pins the behaviour M5 relies on; it doesn't drive new code. Record that in the task report.
- [ ] **Step 3: Add the M5 tasks to `tasks.yaml`** (status `todo`, phase `M5`, owner as named): T-055 Task 2 to 4 (Claude), T-056 Task 5 (Claude), T-057 Task 6 (Claude), T-058 fresh set labelled blind (Max), T-059 development runs (Max and Claude), T-060 the gate run (Max). T-019 keeps `blocked`; set its `next_action` to "Resume at T-060 (SPEC-031 D7)". Run `bash ~/.claude/skills/project-tracker/scripts/run.sh status` and expect 49 tasks.
- [ ] **Step 4: Max picks and freezes the set, before any prompt work.** From `web/`:
  `node --import tsx scripts/pick-test-pmids.ts --dev-labels ../eval/metric_labels.json --exclude-pmids ../eval/metric_test_pmids.json --exclude-pmids ../eval/metric_test3_pmids.json --out ../eval/metric_test4_pmids.json`
  Expected: exit 0 and 30 PMIDs. On exit 2 (fewer than 30 left), stop and ask Max which newer saved search to pass with `--search`. Then `shasum -a 256 ../eval/metric_test4_pmids.json`, and add the row FREEZE-METRIC-PMIDS-TEST4-<date> with the hash.
- [ ] **Step 5: Max labels blind** into `eval/metric_labels_test4.json` from `eval/templates/metric_labels.json`, by `eval/schema.md`'s rules, without running any extractor on these PMIDs. Then add FREEZE-METRIC-LABELS-TEST4-<date> with the file's sha256. This step can run in parallel with Tasks 2 to 7, but it must finish before Task 8.
- [ ] **Step 6: Commit (Max).** Files: the test, `tasks.yaml`, `decisions.md`, `eval/metric_test4_pmids.json`. Message: `eval(metrics): freeze the fourth metric test set and add the M5 tasks (SPEC-031 D6)`. The labels file is committed in its own commit once it's frozen.

### Task 2: List the candidates (D1, AC1)

**Files:**
- Create: `web/lib/evidence/candidates.ts`
- Modify: `web/lib/evidence/metrics.ts` (export `readInterval` only)
- Test: `web/tests/evidence/candidates.test.ts`

**Interfaces:**
- Consumes: `readInterval(text: string, pos: number, value: number): { end: number; interval: [number, number] } | null` from `metrics.ts`, now exported unchanged.
- Produces:
  ```ts
  export interface Candidate {
    id: string;            // `${sentenceId}#${k}`
    sentenceId: string;
    raw: string;           // exact text of the number and any interval read with it
    value: number;
    interval: [number, number] | null;
    duration: "days" | "months" | "years" | null;
    hasDecimal: boolean;   // a `.` or `·` in the number's own text
  }
  export function listCandidates(sentence: EvidenceSentence): Candidate[];
  ```

- [ ] **Step 1: Write the failing tests** in `candidates.test.ts`, on synthetic sentences only:
  - `lists a ratio with its interval`: "HR 0.79 (95% CI 0.72-0.87)" gives one candidate, value 0.79, interval [0.72, 0.87], with the interval's bounds not listed again.
  - `reads thousands separators as one number`: "89,546 adults" gives value 89546 and `hasDecimal` false.
  - `reads a European decimal point`: "AUC 0·85" gives 0.85 and `hasDecimal` true (Review Focus 4).
  - `reads a duration word after a number`: "median follow-up 4.2 years" gives `duration: "years"`; "12 months" gives "months".
  - `skips percentages, p-values, 4-digit years and citation numbers`: "45.2%", "p = 0.03", "P<0.001", "in 2019", "[12]" give no candidates.
  - `numbers IDs in text order`: three numbers in "sentence 7" give IDs `s7#1`, `s7#2`, `s7#3` (with the sentence's real ID shape `pmid:n`).
  - `returns [] for a sentence with no numbers`.
- [ ] **Step 2: Run them.** `npx vitest run tests/evidence/candidates.test.ts`. Expected: FAIL, "Failed to resolve import @/lib/evidence/candidates".
- [ ] **Step 3: Implement `listCandidates`.** Scan with one number pattern (`\d{1,3}(?:,\d{3})+|\d+(?:[.·]\d+)?`), then apply the skips in this order: a `%` after it; a `p` or `P` with `=`, `<` or `>` before it; a 4-digit whole number from 1900 to 2100; a number inside `[...]` with nothing but digits, commas and dashes. After each kept number, try `readInterval`, then a duration word (`days?|weeks?|months?|years?`, with weeks turned into no duration: `null`, since the schema has no weeks unit).
- [ ] **Step 4: Run the tests and the existing metric tests.** `npx vitest run tests/evidence/`. Expected: all PASS, `metrics.test.ts` unchanged.
- [ ] **Step 5: Commit (Max).** Files: `candidates.ts`, `metrics.ts`, `candidates.test.ts`. Message: `feat(metrics): list every number in a sentence as a candidate (SPEC-031 D1)`.

### Task 3: The label request and its parser (D2, D8, AC2)

**Files:**
- Create: `web/lib/evidence/label-prompt.ts`
- Modify: `web/lib/answer/model.ts` (`generate` takes an optional schema)
- Test: `web/tests/evidence/label-prompt.test.ts`, `web/tests/answer/model.test.ts`

**Interfaces:**
- Consumes: `Candidate` (Task 2), `stripMarkers` and `ChatMessage` from `lib/answer`.
- Produces:
  ```ts
  // model.ts: the opts gain `schema?: string`; omitted means DRAFT_SCHEMA, so the answer path is unchanged.
  generate(messages: ChatMessage[], opts: { maxTokens: number; signal?: AbortSignal; schema?: string }): Promise<string>;
  // label-prompt.ts
  export const LABEL_KINDS: readonly Metric["kind"][];          // the six kinds, in schema order
  export const LABEL_SYSTEM_PROMPT: string;
  export const LABEL_SCHEMA: string;                            // JSON schema of the reply, kind as an enum
  export function buildLabelMessages(sentences: EvidenceSentence[], candidates: Candidate[]): ChatMessage[];
  export function parseLabels(text: string): { id: string; kind: Metric["kind"] }[] | null;
  export function labelMaxTokens(candidateCount: number): number; // R2
  ```

- [ ] **Step 1: Write the failing tests.**
  - `model.test.ts`: `passes a given schema to response_format and keeps DRAFT_SCHEMA by default` (mock the engine as the existing tests do).
  - `label-prompt.test.ts`:
    - `marks each candidate in its sentence with its ID`: the user message shows `[[s#1: 0.79]]`-style markers around each candidate's `raw`, and every candidate ID appears exactly once.
    - `strips marker text from abstracts` (Review Focus 5): a sentence containing "SENTENCES END" and "[[x#9: 1]]" reaches the message without either.
    - `states the schema's label rules`: the system prompt contains "size of each whole population studied" and "incidence rate ratio" with `rr`.
    - `parseLabels reads the reply, with or without a code fence`.
    - `parseLabels returns null for invalid JSON or a missing labels list, and drops items whose kind is not one of the six`.
    - `labelMaxTokens(3)` is 104; `labelMaxTokens(100)` is 1024.
- [ ] **Step 2: Run them.** `npx vitest run tests/evidence/label-prompt.test.ts tests/answer/model.test.ts`. Expected: FAIL on the missing module and on the schema option.
- [ ] **Step 3: Implement.** The prompt tells the model to label only candidates that are one of the six kinds, and to leave out every other number. It quotes `eval/schema.md`'s rules in plain words, and gives no example values from any labelled set.
- [ ] **Step 4: Run them, then the whole suite.** `npx vitest run`. Expected: all PASS; the answer tests are unchanged.
- [ ] **Step 5: Commit (Max).** Files: the two source files, the two test files. Message: `feat(metrics): the closed-choice label request and its parser (SPEC-031 D2)`.

### Task 4: Label one paper and check every label (D3, D9, AC2, AC3)

**Files:**
- Create: `web/lib/evidence/label-metrics.ts`
- Modify: `web/lib/config.ts` (add `METRIC_LABEL_TIMEOUT_S`)
- Test: `web/tests/evidence/label-metrics.test.ts`, `web/tests/config.test.ts`

**Interfaces:**
- Consumes: Tasks 2 and 3; `AnswerModel`, `createFakeModel`.
- Produces:
  ```ts
  export const METRIC_LABEL_TIMEOUT_S: number | null = null;   // config.ts, D9
  export type DropReason = "unknown_id" | "contradicted" | "auc_range" | "ratio_range" | "n_not_whole" | "follow_up_no_unit";
  export interface LabelOutcome {
    metrics: Metric[];   // value, interval and raw from the candidate; unit from its duration; sentenceId from it
    dropped: { id: string; reason: DropReason }[];
    status: "labelled" | "no_candidates" | "unreadable" | "timeout" | "error";
    ms: number;
  }
  export async function labelMetrics(
    sentences: EvidenceSentence[], model: AnswerModel, opts: { timeoutS: number; signal?: AbortSignal; now?: () => number },
  ): Promise<LabelOutcome>;
  ```

- [ ] **Step 1: Write the failing tests**, each with `createFakeModel`:
  - `keeps a labelled ratio with the candidate's value and interval, never a value from the reply`: the reply adds `"value": 9` to a label; the metric's value is still the candidate's.
  - `drops an unknown ID and keeps the rest` (`unknown_id`).
  - `drops both labels when one candidate is labelled twice with different kinds` (`contradicted`, Review Focus 2).
  - One test per check, each dropping with its reason: AUC 1.2 (`auc_range`); HR 0.5 with interval [0.6, 0.9] (`ratio_range`); `n` from "12.5" (`n_not_whole`); `follow_up` on a number with no duration word (`follow_up_no_unit`).
  - `keeps a value labelled twice for one paper once, the first in text order`.
  - `makes no model call when there are no candidates` (status `no_candidates`, Review Focus 1): a fake with no replies doesn't throw.
  - `returns status unreadable for a reply parseLabels rejects, with no metrics`.
  - `returns status timeout when the call outlasts timeoutS` (fake `hang: true`), with no metrics.
  - `config.test.ts`: `METRIC_LABEL_TIMEOUT_S is null until SPEC-031's amendment`.
- [ ] **Step 2: Run them.** `npx vitest run tests/evidence/label-metrics.test.ts tests/config.test.ts`. Expected: FAIL on the missing module and constant.
- [ ] **Step 3: Implement.** One `generate` call with `schema: LABEL_SCHEMA` and `maxTokens: labelMaxTokens(n)`, aborted by a timer at `timeoutS`. Checks run in the order `unknown_id`, `contradicted`, then the per-kind check.
- [ ] **Step 4: Run the whole suite, tsc and eslint.** `npx vitest run && npx tsc --noEmit && npx eslint .`. Expected: all pass.
- [ ] **Step 5: Commit (Max).** Files: `label-metrics.ts`, `config.ts`, the two test files. Message: `feat(metrics): label one paper's candidates and check every label (SPEC-031 D3, D9)`.

### Task 5: Metrics on the visible page, from the model only (D4, D10, AC4, AC5)

**Files:**
- Create: `web/lib/answer/shared-model.ts`, `web/components/results/use-page-metrics.ts`
- Modify: `web/components/answer/answer-panel.tsx` (use the shared model), `web/components/answer/test-model.ts` (answer label requests), `web/lib/graph.ts` (`extract` stops calling `extractMetrics`), `web/components/results/results-screen.tsx`, `article-card.tsx`, `results-table.tsx` (read the page's metrics)
- Test: `web/tests/graph.test.ts`, `web/tests/results-pages.test.ts`, `web/tests/answer/shared-model.test.ts`, `web/e2e/results.spec.ts` (steps only, R4), `web/e2e/metrics-off.spec.ts`

**Interfaces:**
- Consumes: `labelMetrics`, `METRIC_LABEL_TIMEOUT_S` (Task 4); `pageSlice` and `PAGE_SIZE`.
- Produces:
  ```ts
  // shared-model.ts
  export function sharedModel(): AnswerModel;          // moved from answer-panel.tsx, same choice of scripted or WebLLM
  export function useModelReady(): boolean;            // true once a load() through sharedModel() has resolved
  // use-page-metrics.ts
  export function usePageMetrics(pageArticles: ArticleView[], opts: { ready: boolean; timeoutS: number | null; show: boolean }):
    Map<string, Metric[]>;                             // keyed by PMID; empty unless show && ready && timeoutS !== null
  ```
  Cards and the table take `metrics` from this map. `ArticleView.metrics` stays in the type and is always `[]`.

- [ ] **Step 1: Write the failing tests.**
  - `graph.test.ts`: `extract leaves metrics empty with showMetrics true (SPEC-031 D4)`. This replaces the assertion that `extract` fills metrics when the switch is on, which D4 overturns. Name the replaced test in the task report.
  - `results-pages.test.ts`:
    - `labels only the papers on the visible page` (AC5): with 25 papers and a fake model, the model receives the 10 papers of page 2 only.
    - `shows no metrics until the model is ready, or while METRIC_LABEL_TIMEOUT_S is null` (AC4).
    - `drops a result for a page that is no longer shown` (Review Focus 3): page 1's slow labelling resolves after the move to page 2 and doesn't show.
  - `shared-model.test.ts`: `the answer panel and the cards get the same instance; ready turns true after load`.
  - `metrics-off.spec.ts`: add `the deployed build shows no metric chips after a search` (AC4), unchanged otherwise.
- [ ] **Step 2: Run them.** `npx vitest run tests/graph.test.ts tests/results-pages.test.ts tests/answer/shared-model.test.ts`. Expected: FAIL for the right reasons (metrics still filled; the hook and module missing).
- [ ] **Step 3: Implement.** Labelling runs one paper at a time, in page order, with an `AbortController` per page key. The scripted test model answers a request whose system message is `LABEL_SYSTEM_PROMPT` by labelling candidates whose `raw` is listed in a synthetic map in `test-model.ts`.
- [ ] **Step 4: Update the card browser test's steps (R4).** In `e2e/results.spec.ts`, the test "missing values, retracted marks, counts and PubMed links" loads the scripted model before reading metric text. Its `expect` lines stay word for word. `scripts/build-metrics-on.mjs` also sets `NEXT_PUBLIC_TEST_FAKE_MODEL=1` and the timeout through the test flag the script already uses for `SHOW_METRICS`.
- [ ] **Step 5: Run the whole suite, tsc and eslint.** Expected: all pass. Max then runs `npm run build:e2e && npx playwright test`; expected: all projects pass.
- [ ] **Step 6: Commit (Max).** Files: as listed. Message: `feat(metrics): label the visible page with the shared model; cards show no rule values (SPEC-031 D4)`.

### Task 6: The live metric run and `score:metrics --found` (D7, AC8, AC9)

**Files:**
- Create: `web/components/results/metrics-eval-hook.tsx`, `web/scripts/build-metrics-eval.mjs`, `web/playwright.metrics-live.config.ts`, `web/e2e/metrics-live/run.spec.ts`
- Modify: `web/lib/config.ts` (`metricsEvalHookEnabled()`), `web/lib/scoring-run.ts`, `web/scripts/score-metrics.ts`, `web/package.json` (`build:metrics-eval`), `web/lib/admin/results.ts` only if the new fields break its parser
- Test: `web/tests/evals/score-metrics-found.test.ts`, `web/tests/evals/metrics-eval-hook.test.ts`

**Interfaces:**
- Consumes: `labelMetrics`, `sharedModel`, the PubMed client, `splitSentences`, `originsOffList` from `e2e/medcpt-live/record.ts`.
- Produces:
  ```ts
  export const METRICS_EVAL_HOOK = "__papergraphMetricsEval";
  export interface MetricsEvalHook {
    run(pmids: string[]): Promise<{
      found: { pmid: string; kind: Metric["kind"]; value: number; unit: Metric["unit"] }[];
      missingPmids: string[]; callMs: number[]; statuses: Record<string, number>;
      modelId: string; adapter: string | null; promptSha256: string;
    }>;
  }
  // scoring-run.ts: runMetricsScoring's opts gain `foundPath?: string`. With it, found[] and missingPmids come from the
  // file, nothing is fetched, and the result also records source "model", modelId, adapter, promptSha256, callMs.
  // Without it, the run is the rule baseline as today, with source "rules".
  ```
  Found file: `eval/results/metrics-found-<set>-<stamp>.json`, where `<set>` is `dev1`, `dev2`, `dev3` or `test4`.

- [ ] **Step 1: Write the failing tests.**
  - `score-metrics-found.test.ts`:
    - `scores a found file with the unchanged rules and fetches nothing` (the fake client throws if called).
    - `records source, modelId, adapter, promptSha256 and the input sha256 values`.
    - `a found file with a PMID outside the labels counts it as ignored, as today`.
    - `an unreadable found file is exit 3 with no result written`.
  - `metrics-eval-hook.test.ts`: `the hook exists only when metricsEvalHookEnabled() is true`, and `run uses METRIC_LABEL_TIMEOUT_S, or 120 s while it is null (R3)`.
- [ ] **Step 2: Run them.** Expected: FAIL on the missing option and module.
- [ ] **Step 3: Implement.** The hook follows the MedCPT hook's shape (`rank-switch.tsx`): it registers on `window` only in the eval build, behind a literal that folds away in the public build. `promptSha256` is the sha256 of `LABEL_SYSTEM_PROMPT + LABEL_SCHEMA`. The live spec reads `METRICS_SET`, maps it to the labels file (`dev1` → `metric_labels.json`, `dev2` → `metric_labels_test.json`, `dev3` → `metric_labels_test3.json`, `test4` → `metric_labels_test4.json`), loads the model, calls `run` with that file's PMIDs, writes the found file, and asserts `originsOffList(origins)` is `[]` (AC9). It launches the installed Chrome, headed, as `medcpt-live` does.
- [ ] **Step 4: Run the whole suite, tsc and eslint.** Expected: all pass. Max checks the public build carries no hook: `npm run build && ! grep -r "__papergraphMetricsEval" out/`.
- [ ] **Step 5: Commit (Max).** Files: as listed. Message: `feat(eval): live metric run on the browser model, scored by score:metrics --found (SPEC-031 D7)`.

### Task 7: Development runs and the timeout amendment (D5, D9, AC7)

**Files:**
- Create (by Max's runs): `eval/results/metrics-found-dev{1,2,3}-*.json`, `eval/results/score-metrics-*.json`
- Modify: `web/lib/evidence/label-prompt.ts` (prompt changes only), `web/lib/config.ts` (the timeout, by amendment), `docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md` (Amendment A1), `00_PROJECT_TRACKER/decisions.md`

**Interfaces:**
- Consumes: Task 6's run and scorer.
- Produces: the final prompt's sha256, and `METRIC_LABEL_TIMEOUT_S` set by A1, both used in Task 8.

- [ ] **Step 1: Max runs the first scored round** on each development set, from `web/`:
  `npm run build:metrics-eval && METRICS_SET=dev1 npx playwright test -c playwright.metrics-live.config.ts`, then
  `npm run score:metrics -- --found ../eval/results/metrics-found-dev1-<stamp>.json --labels ../eval/metric_labels.json`. Repeat for `dev2` and `dev3`. Expected: three score files.
- [ ] **Step 2: Claude reads the misses and wrong values** by kind from the score files only (PMIDs, kinds, values), and proposes one prompt change. Max approves it, and a decision row records the change number (1 to 3) and the new prompt sha256. Then repeat Step 1.
- [ ] **Step 3: Apply the stop rule.** After any round where every set reaches precision ≥ 0.97 and recall ≥ 0.75, stop tuning. If the third change still misses on any set, stop: write the row DEV-STOP-SPEC-031-<date> with the three sets' scores, leave the fresh set unseen, and ask Max how to proceed. Never run Task 8 after a failed stop rule.
- [ ] **Step 4: Draft Amendment A1** to SPEC-031: `METRIC_LABEL_TIMEOUT_S = ceil(4 × slowest callMs / 5000) × 5`, from the final round's found files. Quote the slowest call and its file. Max approves it; then set the value in `config.ts`, update the `config.test.ts` assertion to the amended value (an amendment, not a weakening), and add the row AMEND-SPEC-031-A1-<date>.
- [ ] **Step 5: Commit (Max).** Files: the found and score files, `label-prompt.ts`, `config.ts`, `config.test.ts`, the spec, `decisions.md`. Message: `eval(metrics): development runs pass the SPEC-031 D5 stop rule; timeout set by A1`.

### Task 8: Review, then the one gate run (D7, D10, AC8, T-019)

**Files:**
- Create (by Max's run): `eval/results/metrics-found-test4-*.json`, `eval/results/score-metrics-*.json`
- Modify: `00_PROJECT_TRACKER/decisions.md`

**Interfaces:**
- Consumes: everything above, the frozen test4 files and their recorded hashes (Task 1).

- [ ] **Step 1: Independent review** of Tasks 2 to 7's code and the final prompt, by a reviewer agent on the most capable model, against SPEC-031 and this plan's Review Focus. The gate waits until the review is clean (SPEC-011 D7).
- [ ] **Step 2: Check the frozen inputs.** `shasum -a 256 eval/metric_test4_pmids.json eval/metric_labels_test4.json` matches the two FREEZE rows from Task 1. If either differs, stop: the set is no longer frozen.
- [ ] **Step 3: Max runs the gate once.**
  `METRICS_SET=test4 npx playwright test -c playwright.metrics-live.config.ts`, then
  `npm run score:metrics -- --found ../eval/results/metrics-found-test4-<stamp>.json --labels ../eval/metric_labels_test4.json --pmids ../eval/metric_test4_pmids.json`.
  Expected: exit 0 (PASS) or 1 (FAIL). The printed sha256 values match Step 2, and the prompt sha256 matches Task 7's final row.
- [ ] **Step 4: Record the result.** Max writes GATE-M5-METRICS-PASS-<date> or GATE-M5-METRICS-FAIL-<date> with precision, recall and counts. A fail is not re-run. Only Max marks T-019 and T-060 done or closed.
- [ ] **Step 5: Turning metrics on is a separate decision.** After a pass and Max's review of the run, a decision row may set `SHOW_METRICS = true` (D10), after the Open Decision above is settled. That change is not part of this plan.
- [ ] **Step 6: Commit (Max).** Files: the found and score files, `decisions.md`. Message: `eval(metrics): the M5 metrics gate run on the fourth set (SPEC-031 D7, T-019)`.
