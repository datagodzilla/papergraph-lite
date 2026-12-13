# SPEC-030 Answer Scores, Code Summary, Pages and Page Aids Implementation Plan
*Created: 2026-12-13 12:21 EST*

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The answer panel shows each quote's scores, a summary written by code above the quotes and a score table below them; results come 10 to a page; the search page gains floating scroll buttons and three example questions.

**Architecture:**
- **Findings.** A pure `answerFindings(claims)` in `web/lib/answer/findings.ts` reads scores from each quoted sentence on its own. `runAnswer` attaches the result to the answered outcome. A pure `answerSummary(findings, papersListed)` in `web/lib/answer/summary.ts` turns it into fixed sentences. The panel renders both, behind `answerMetricsShown()`.
- **Pages.** `OkResults` owns the page number, keyed by search, order and filters, so any of those changing returns to page 1. A pure `pageSlice` and a `Pager` component live in `web/components/results/pager.tsx`.
- **Page aids.** `ScrollButtons` (`web/components/scroll-buttons.tsx`) and the example buttons in `SearchForm` mount only inside `ResultsScreen`, so only the search page has them.

**Tech Stack:** TypeScript, Next.js 16 static export, React 19, Vitest (jsdom tests use `createRoot` and `act`, as in `web/tests/answer-panel.test.ts`), Playwright.

**Spec:** `docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md` (accepted, Max 2026-12-13). It changes SPEC-011 D3 (answer only), SPEC-023, and SPEC-001 R7 and R8.

## Global Constraints

**How work is done:**
- Agents don't run git. Each commit step gives Max the file list and the message, and Max commits.
- Test first: write the test, run it, see it fail for the right reason, then write the code.
- Never lower a threshold, or skip or weaken a test. The only existing assertions whose expected text changes are the two summary-line strings in `web/tests/rank/results-order.test.ts` (Task 4), because SPEC-030 D5 and S1 change that line.
- A problem that takes more than one attempt gets an issue-log entry (`/issue-log open`), written in the session that saw it.
- Run web commands from `web/`. Unit tests: `npx vitest run <file>`. In the sandbox, `next build` and the static server can't bind ports (ISSUE-001), so Max runs the builds and the browser tests (`NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e`, then `npm run e2e`).
- Don't touch `SHOW_METRICS`, `metricsShown()`, `SHOW_ANSWER`, `RETMAX`, `selectEvidence`, ranking, the answer checks, the CSP or the allowlist.

**Public repository:** tests and fixtures stay synthetic (PMIDs `90000001` onward, titles marked "(synthetic)"). Never save abstracts, titles, keys, email addresses or local paths.

**Values (copied from SPEC-030):**
- Switch: `export const SHOW_ANSWER_METRICS: boolean = true;` and `answerMetricsShown()` returns `answerShown() && SHOW_ANSWER_METRICS`.
- `export const PAGE_SIZE = 10;`
- Summary label: "Summary written by code from the scores in the quoted sentences, not by the AI model."
- Summary templates, in order: (1) "The model quoted {q} sentence(s) from {p} of the {N} paper(s) listed." (2) per group, in kind order AUC, hazard ratio, odds ratio, risk ratio, sample size, follow-up: "One quoted sentence reports {a/an} {name} of {value}." / "{k} quoted sentences report {a/an} {name} of {value}." when all values are equal, else "… report(s) {a/an} {name}, from {low} to {high}." (3) "One quoted sentence reports no score." / "{m} quoted sentences report no score." (4) with two or more groups: "Each kind of score is reported separately, and none are combined." With no scores at all, (2) to (4) become "None of the quoted sentences reports a score."
- Prose names: "an AUC", "a hazard ratio", "an odds ratio", "a risk ratio", "a sample size", "a follow-up". Follow-up values carry their unit ("9.4 years", "from 1 to 3 years").
- No-score chip: "No score in this sentence". Table columns: "Score", "Quotes reporting it", "Range". Table note: "Counts and ranges only, from the quoted sentences. Scores of different kinds or papers are never combined, and no direction or effect is stated."
- Pager: "Showing {from}–{to} of {shown}", "‹ Previous", "Page {n} of {pages}", "Next ›" (en dash in the range). Summary line: "{order} · {count} papers found · showing {from}–{to} of {shown}".
- Scroll buttons: aria-labels "Back to top" and "Go to bottom"; "Back to top" shows when `scrollY > 0.6 × innerHeight`; "Go to bottom" hides when `scrollY + innerHeight ≥ scrollHeight − innerHeight`; `behavior` is `"auto"` under `(prefers-reduced-motion: reduce)`, else `"smooth"`.
- Example label: "Try an example:". `EXAMPLE_QUESTIONS`, in this order: "How well does the LACE index predict hospital readmission compared with machine learning models?", "Does vitamin D supplementation reduce fracture risk in older adults?", "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?"
- Words the summary never contains (AC4): reduce, increase, lower, higher, improve, worse, benefit, harm, protect, effect, significant, associated, cause, risk of, better.

**Plan clarifications of SPEC-030:**
- D2 names `answerFindings(claims, sentencesById)`. Each `VerifiedClaim`'s one citation already is its `EvidenceSentence` (SPEC-023 D2), so the signature is `answerFindings(claims)`.
- AC9 (a quote link opens the paper's page) is tested in a jsdom test of `OkResults` (`web/tests/results-pages.test.ts`), not in `e2e/answer.spec.ts`: the scripted browser model always picks the first evidence sentence, so a browser test can't aim it at page 3.
- With one page of results, the pager is not shown; the summary line still reads "showing 1–{n} of {n}". (SPEC-030 doesn't say; Claude's call.)
- The two pagers are `<nav>`s labelled "Result pages, top" and "Result pages, bottom", so screen readers can tell them apart. (Claude's call.)

## Review Focus

1. **Result counts at a page boundary** (exactly 10, exactly 11, 0 after filters). 10 shows one page and no pager; 11 shows "Page 1 of 2"; 0 shows "No paper matches these filters." and no pager. Pinned in Task 4.
2. **Citation counts arriving while page 3 is open.** The page stays at 3 (S2). A page number past the end, after the list shrinks, is clamped to the last page. Pinned in Task 4.
3. **A quote whose paper a filter hides and that sits on page 2.** The link clears the filters and opens page 2. Pinned in Task 4 (with AC9).
4. **One quote with two hazard ratios, or follow-up in months and in years.** The quote counts once; the range spans both values; months and years are two groups, never converted. Pinned in Tasks 1 and 2.
5. **Clicking an example while a search runs, or after typing.** The buttons are disabled during a search. A click replaces the typed text with the example. Pinned in Task 6.

---

### Task 1: Score findings and the answer-only switch (D1, D2, S3, S4, S7; AC1, AC2)

**Files:**
- Create: `web/lib/answer/findings.ts`, `web/tests/answer/findings.test.ts`
- Modify: `web/lib/config.ts` (switch and helper, next to `SHOW_ANSWER`), `web/components/results/metric-text.ts` (export the value formatter), `web/lib/graph.ts` (the answered outcome and its final return), `web/tests/config.test.ts`, `web/tests/graph.test.ts`

**Interfaces:**
- Produces:
  - `formatMetricValue(m: Pick<Metric, "kind" | "value" | "unit">): string` in `metric-text.ts`. It gives the value text `metricLabel` uses today: `toLocaleString("en-US")` for `n`, `String(value)` otherwise, then `" " + unit` when there is one. `metricLabel` is rewritten to use it, and its output is unchanged.
  - In `findings.ts`:
    ```ts
    export interface QuoteFindings { sentenceId: string; pmid: string; metrics: Metric[] }
    export interface FindingGroup { kind: Metric["kind"]; unit: Metric["unit"]; quotes: number; low: number; high: number }
    export interface AnswerFindings { quotes: QuoteFindings[]; groups: FindingGroup[] }
    export const KIND_ORDER: Metric["kind"][] = ["auc", "hr", "or", "rr", "n", "follow_up"];
    export function answerFindings(claims: VerifiedClaim[]): AnswerFindings;
    ```
  - `AnswerOutcome`'s `"answered"` member gains `findings: AnswerFindings`, set in `runAnswer`'s final return as `answerFindings(claims)`.
  - `SHOW_ANSWER_METRICS` and `answerMetricsShown(): boolean` in `config.ts`.

- [ ] **Step 1: Write the failing tests** in `web/tests/answer/findings.test.ts`, with synthetic `VerifiedClaim`s (one `EvidenceSentence` citation each):
  - `it("reads each quoted sentence on its own (AC1)")`: take a two-sentence carry case from `web/tests/evidence/metrics.test.ts`. Assert `extractMetrics([a, b])` reports a value on `b`, and `answerFindings` on claims `[a, b]` reports no metric for `b`'s quote.
  - `it("counts a quote once per kind and spans every value (AC2, S3)")`: one quote "HR 0.7 (95% CI 0.6-0.8) in men and HR 0.9 (95% CI 0.8-1.0) in women" → one `hr` group, `{ quotes: 1, low: 0.7, high: 0.9 }`.
  - `it("uses point values, never interval bounds, and never sums (AC2)")`: quotes HR 0.79 (0.72–0.87) and HR 0.85 (0.80–0.91) → `{ quotes: 2, low: 0.79, high: 0.85 }`.
  - `it("groups follow-up by unit and never converts (S3)")`: quotes with follow-up 6 months and 2 years → two `follow_up` groups, months before years.
  - `it("orders groups AUC, HR, OR, RR, n, follow-up")`, and `it("lists a quote with no score with an empty metrics list")`.
  - In `web/tests/config.test.ts`: `answerMetricsShown()` is false when `answerShown()` is false and true with `NEXT_PUBLIC_TEST_SHOW_ANSWER=1` (use `vi.stubEnv`, as the file's existing flag tests do).
  - In `web/tests/graph.test.ts`: an answered `runAnswer` with a scripted pick of a synthetic sentence "HR was 0.79 (95% CI 0.72-0.87)." returns `findings.groups` `[{ kind: "hr", unit: null, quotes: 1, low: 0.79, high: 0.79 }]`.
- [ ] **Step 2: Run them and see them fail.** `npx vitest run tests/answer/findings.test.ts tests/config.test.ts tests/graph.test.ts`. Expected: findings.ts not found, `answerMetricsShown` not exported, `findings` undefined.
- [ ] **Step 3: Implement** the interfaces above. Call `extractMetrics([sentence])` once per claim on `claim.citations[0]`. Group key: `kind` (plus `unit` for `follow_up`; unit order days, months, years).
- [ ] **Step 4: Run them and see them pass**, then the whole suite (`npx vitest run`) to confirm `metricLabel`'s tests are unchanged.
- [ ] **Step 5: Commit** (Max): `web/lib/answer/findings.ts web/tests/answer/findings.test.ts web/lib/config.ts web/components/results/metric-text.ts web/lib/graph.ts web/tests/config.test.ts web/tests/graph.test.ts`, message `feat(answer): score findings read from each quoted sentence, answer-only switch (SPEC-030 D1 D2)`.

### Task 2: Summary written by code (D3, S1, S3; AC3, AC4)

**Files:**
- Create: `web/lib/answer/summary.ts`, `web/tests/answer/summary.test.ts`

**Interfaces:**
- Consumes: `AnswerFindings`, `KIND_ORDER` (Task 1), `formatMetricValue` (Task 1).
- Produces: `export const SUMMARY_LABEL: string` (the spec's label) and `export function answerSummary(f: AnswerFindings, papersListed: number): string` (sentences joined by one space).

- [ ] **Step 1: Write the failing tests.** Exact strings, for findings built by hand:
  - Four quotes from four papers, 64 listed: HR 0.79; sample size 412000 with follow-up 9.4 years; OR 0.81; no score →
    `"The model quoted 4 sentences from 4 of the 64 papers listed. One quoted sentence reports a hazard ratio of 0.79. One quoted sentence reports an odds ratio of 0.81. One quoted sentence reports a sample size of 412,000. One quoted sentence reports a follow-up of 9.4 years. One quoted sentence reports no score. Each kind of score is reported separately, and none are combined."`
  - Two quotes from one paper, 12 listed, HR 0.79 and 0.85 → `"The model quoted 2 sentences from 1 of the 12 papers listed. 2 quoted sentences report a hazard ratio, from 0.79 to 0.85."`
  - Two quotes, both HR 0.79, 12 listed → ends `"2 quoted sentences report a hazard ratio of 0.79."`
  - One quote with HR 0.7 and 0.9, 5 listed → `"The model quoted 1 sentence from 1 of the 5 papers listed. One quoted sentence reports a hazard ratio, from 0.7 to 0.9."`
  - Follow-up 1 year and 3 years in two quotes → contains `"2 quoted sentences report a follow-up, from 1 to 3 years."`
  - Follow-up 6 months and 2 years → contains both one-quote sentences and the closing "Each kind…" sentence.
  - One quote with no score, 1 listed → `"The model quoted 1 sentence from 1 of the 1 paper listed. None of the quoted sentences reports a score."`
  - Three no-score quotes alongside one AUC 0.71 → contains `"One quoted sentence reports an AUC of 0.71. 3 quoted sentences report no score."` and no closing sentence.
  - `it("never states a direction or an effect (AC4)")`: for every non-empty subset of the six kinds, build findings with one quote per kind and assert the lower-cased summary contains none of the AC4 words.
- [ ] **Step 2: Run and see them fail.** `npx vitest run tests/answer/summary.test.ts`. Expected: module not found.
- [ ] **Step 3: Implement** `answerSummary` from the Global Constraints templates. A range uses `formatMetricValue` for each end; for follow-up, the unit is written once, after the high end.
- [ ] **Step 4: Run and see them pass.**
- [ ] **Step 5: Commit** (Max): `web/lib/answer/summary.ts web/tests/answer/summary.test.ts`, message `feat(answer): summary written by code from fixed templates (SPEC-030 D3)`.

### Task 3: The answer panel shows the summary, chips and table (D3, D4; AC5, AC6)

**Files:**
- Create: `web/components/answer/answer-findings.tsx`
- Modify: `web/components/answer/answer-panel.tsx` (the answered branch of the outcome view), `web/tests/answer-panel.test.ts`, `web/e2e/answer.spec.ts`

**Interfaces:**
- Consumes: `outcome.findings` (Task 1), `SUMMARY_LABEL` and `answerSummary` (Task 2), `metricLabel`, `NAMES` (export it from `metric-text.ts` for the table's Score column; follow-up shows as "Follow-up (years)" and so on), `answerMetricsShown()`.
- Produces: `FindingsSummary({ findings, papersListed })`, `ScoreChips({ metrics })` and `ScoreTable({ groups })` in `answer-findings.tsx`.

- [ ] **Step 1: Write the failing tests** in `web/tests/answer-panel.test.ts`, rendering an answered outcome with findings for two quotes (HR 0.79 (0.72 to 0.87); no score) and 2 articles:
  - `it("orders summary label, summary, label, lead, quotes with chips, table (AC5)")`: the text positions in the panel's `textContent` increase in that order. The first quote's item contains "Hazard ratio 0.79 (0.72 to 0.87)", the second's contains "No score in this sentence", and the table has the headers "Score", "Quotes reporting it", "Range" and the note.
  - `it("shows quotes only when answer metrics are off (AC6)")`: with `@/lib/config` mocked so `answerMetricsShown` returns false, the panel has `ANSWER_LABEL`, the quotes, no `SUMMARY_LABEL`, no chip and no table.
  - `it("cards still show no scores while metrics are off (AC6)")`: in the same file or `web/tests/results-components.test.ts`, with answer metrics on and `metricsShown()` false, an `ArticleCard` for a sentence with "AUC was 0.71." shows no "AUC 0.71".
  - In `web/e2e/answer.spec.ts`'s AC13 test, after the label check: the answer contains `SUMMARY_LABEL` and "The model quoted 1 sentence from 1 of the 2 papers listed."
- [ ] **Step 2: Run the unit tests and see them fail.** `npx vitest run tests/answer-panel.test.ts`.
- [ ] **Step 3: Implement** the three components and place them in the answered branch: summary block above `ANSWER_LABEL`, chips at the end of each quote's `<li>` (looked up by sentence ID in `findings.quotes`), table after the `<ul>`. Wrap all three in `answerMetricsShown()`.
- [ ] **Step 4: Run and see them pass**, then `npx vitest run`.
- [ ] **Step 5: Commit** (Max): `web/components/answer/answer-findings.tsx web/components/answer/answer-panel.tsx web/components/results/metric-text.ts web/tests/answer-panel.test.ts web/e2e/answer.spec.ts` (plus `web/tests/results-components.test.ts` if used), message `feat(answer): summary, score chips and score table in the answer panel (SPEC-030 D3 D4)`.

### Task 4: Pages of 10 (D5, S1, S2; AC8, AC9, AC10)

**Files:**
- Create: `web/components/results/pager.tsx`, `web/tests/results-pages.test.ts`, `web/e2e/pages.spec.ts`
- Modify: `web/lib/config.ts` (`PAGE_SIZE`), `web/components/results/results-screen.tsx` (`OkResults`), `web/tests/rank/results-order.test.ts` (the two summary strings)

**Interfaces:**
- Produces:
  - `pageSlice<T>(items: T[], page: number, size: number): { items: T[]; page: number; pages: number; from: number; to: number }` (page clamped to 1…pages; `from`/`to` are 1-based; empty input gives `pages: 1, from: 0, to: 0`).
  - `Pager({ page, pages, from, to, total, onPage, label })`, rendering nothing when `pages === 1`.
- Behaviour in `OkResults`: page state `{ key: string; page: number }`, where `key` joins the search key that `RankedResults` already uses, the current `order` and `JSON.stringify(filters)`. A different key reads as page 1. Inside `render`, keep the ordered list in a ref so `onCitation` can find the page holding the sentence's paper in the unfiltered order. Then clear filters, set that page under the no-filter key, and scroll once the sentence renders (the existing `reveal` effect). The anchor's `onClick` in the panel already calls `onCitation` whenever the target isn't in the DOM, which includes "on another page".

- [ ] **Step 1: Write the failing tests** in `web/tests/results-pages.test.ts` (jsdom, rendering `OkResults` with synthetic articles and a fake scorer, as `web/tests/rank/results-order.test.ts` does):
  - `pageSlice` cases: 64 items page 1 → 10 items, `pages: 7, from: 1, to: 10`; page 7 → 4 items, `from: 61, to: 64`; page 9 → clamped to 7; 10 items → `pages: 1`; 11 → `pages: 2`; 0 → `pages: 1, from: 0, to: 0`.
  - `it("shows 10 cards and 10 table rows with a pager top and bottom (AC8)")`: 64 articles → 10 cards, 10 rows, two navs, each with "Showing 1–10 of 64" and "Page 1 of 7"; "‹ Previous" disabled. "Next ›" shows PMIDs 11–20. On page 7, "Next ›" is disabled.
  - `it("returns to page 1 on a filter change, an order change and a new search (AC8, S2)")`.
  - `it("keeps the page when citation counts arrive (S2)")`: rerender page 3 with the same articles plus `citationCount` values → still "Page 3 of 7".
  - `it("10 results show no pager; 0 after filters show no pager")`.
  - `it("a quote link opens the page holding its paper, clearing filters (AC9)")`: mock `@/components/answer/answer-panel` with a button that calls `props.onCitation("90000025:1")`, stub `NEXT_PUBLIC_TEST_SHOW_ANSWER=1`, set a filter, click it → page 3 is open, filters are cleared, and the card for `90000025` is in the DOM.
  - `it("the answer reads every result, whatever page is open (AC10)")`: the mocked panel records `props.articles.length` as 64 while page 2 is open.
  - Update `results-order.test.ts`: `"… · showing 3 of 3"` becomes `"… · showing 1–3 of 3"` in both places.
  - `web/e2e/pages.spec.ts` (runs in metrics-off and metrics-on): fake esearch, efetch and iCite with 25 synthetic papers, using the route pattern of `web/e2e/answer.spec.ts`. Check "Showing 1–10 of 25", "Next ›" → "Showing 11–20 of 25", and that a filter change returns to "Showing 1–".
- [ ] **Step 2: Run the unit tests and see them fail.** `npx vitest run tests/results-pages.test.ts tests/rank/results-order.test.ts`.
- [ ] **Step 3: Implement** `pager.tsx`, `PAGE_SIZE`, and the `OkResults` changes. The summary line uses `from`, `to` and the filtered count.
- [ ] **Step 4: Run and see them pass**, then `npx vitest run`.
- [ ] **Step 5: Commit** (Max): `web/components/results/pager.tsx web/lib/config.ts web/components/results/results-screen.tsx web/tests/results-pages.test.ts web/tests/rank/results-order.test.ts web/e2e/pages.spec.ts`, message `feat(results): pages of 10 with a pager top and bottom; quote links open the paper's page (SPEC-030 D5)`.

### Task 5: Floating scroll buttons (D6; AC11)

**Files:**
- Create: `web/components/scroll-buttons.tsx`, `web/tests/scroll-buttons.test.ts`
- Modify: `web/components/results/results-screen.tsx` (render `<ScrollButtons />` once, inside `ResultsScreen`), `web/e2e/pages.spec.ts`

**Interfaces:**
- Produces: `ScrollButtons()`, two `<button type="button">`s in a `position: fixed` wrapper on the right edge, centred vertically (`right-4 top-1/2 -translate-y-1/2`), with a visible focus ring. A hidden button isn't rendered, so it can't take focus. Visibility updates on `scroll` and `resize` (passive listeners, removed on unmount).

- [ ] **Step 1: Write the failing tests** in `web/tests/scroll-buttons.test.ts` (jsdom; set `innerHeight`, `scrollY` and `document.documentElement.scrollHeight`, then dispatch `scroll`; stub `window.scrollTo` and `matchMedia`):
  - At the top of a long page: no "Back to top"; "Go to bottom" shown.
  - After `scrollY = 0.61 × innerHeight`: "Back to top" shown.
  - Within one window height of the bottom: no "Go to bottom".
  - A page no taller than two windows, at the top: neither button.
  - Clicks call `scrollTo({ top: 0, behavior: "smooth" })` and `scrollTo({ top: scrollHeight, behavior: "smooth" })`; under reduced motion, `behavior: "auto"`.
  - In `web/e2e/pages.spec.ts`: with 25 papers, scroll down → "Back to top" is visible and its box doesn't overlap the bottom pager; pressing Enter on it (after Tab) brings `scrollY` to 0; "Go to bottom" reaches the page end. Neither button shows on `/admin/`.
- [ ] **Step 2: Run and see them fail.** `npx vitest run tests/scroll-buttons.test.ts`.
- [ ] **Step 3: Implement** `ScrollButtons` and mount it.
- [ ] **Step 4: Run and see them pass.**
- [ ] **Step 5: Commit** (Max): `web/components/scroll-buttons.tsx web/tests/scroll-buttons.test.ts web/components/results/results-screen.tsx web/e2e/pages.spec.ts`, message `feat(page): floating back-to-top and go-to-bottom buttons on the search page (SPEC-030 D6)`.

### Task 6: Three example questions (D7, S5, S6; AC12)

**Files:**
- Modify: `web/lib/config.ts` (`EXAMPLE_QUESTIONS`), `web/components/results/search-form.tsx`, `web/components/results/results-screen.tsx`, `web/tests/config.test.ts`, `web/tests/results-components.test.ts`, `web/e2e/pages.spec.ts`

**Interfaces:**
- Produces: `export const EXAMPLE_QUESTIONS: readonly string[]` (the three questions, in order). `SearchForm` gains `onExample: (question: string) => void` and `busy: boolean`. It renders "Try an example:" and one button per example, below the privacy notice and above the submit button, disabled while `busy`. `ResultsScreen` passes `busy` and `onExample={(q) => { setQuestion(q); start({ question: q }); }}`.

- [ ] **Step 1: Write the failing tests:**
  - `web/tests/config.test.ts`: `EXAMPLE_QUESTIONS` has length 3, equals the three strings in order, and each passes `checkInput(q).ok === true` and `checkScope(q).inScope === true`.
  - `web/tests/results-components.test.ts`: `SearchForm` renders three buttons with the example text under "Try an example:". A click calls `onExample` with that text. With `busy`, all three are disabled.
  - `web/e2e/pages.spec.ts`: type "something else", click the vitamin D example → the box holds the example text and a search request is made (the faked esearch route sees it), and the results appear.
- [ ] **Step 2: Run and see them fail.** `npx vitest run tests/config.test.ts tests/results-components.test.ts`.
- [ ] **Step 3: Implement** as above.
- [ ] **Step 4: Run and see them pass**, then `npx vitest run`.
- [ ] **Step 5: Commit** (Max): `web/lib/config.ts web/components/results/search-form.tsx web/components/results/results-screen.tsx web/tests/config.test.ts web/tests/results-components.test.ts web/e2e/pages.spec.ts`, message `feat(search): three example questions under the search box (SPEC-030 D7)`.

### Task 7: Checks, builds and Max's review (AC7, AC13, AC14)

**Files:** none new. Records only after Max's words.

- [ ] **Step 1: Unit suite and type check (Claude).** `npx vitest run` and `npx tsc --noEmit`, both clean; quote the tails.
- [ ] **Step 2: Builds and browser tests (Max).** From `web/`: `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e`, then `npm run e2e`. Expected: all projects pass, including `metrics-off.spec.ts` unchanged (AC7) and `network.spec.ts` and `privacy-requests.spec.ts` unchanged (AC13). Then `arch -arm64 bash scripts/check_committed.sh HEAD` from the repo root.
- [ ] **Step 3: AC14 review (Max).** `npm run build:answers-eval`, then serve it with `PORT=3199 SERVE_DIR=out-answers-eval node scripts/serve-static.mjs` and open it in Chrome with WebGPU. For each of the 10 questions in `eval/questions.json`, get an answer and check every chip, table row and summary sentence against its quote. Pass: 0 wrong values, labels or attributions. Max states the result; Claude drafts the decisions row (`SIGNOFF-SPEC030-<date>`) for Max's approval.
- [ ] **Step 4: Records (Claude, after Max's sign-off).** Update `00_PROJECT_TRACKER/` (tasks for SPEC-030, with evidence), `00_PROJECT_STATUS/` and `00_DOCUMENTS/` in one pass. Flag the answer-flow diagram ("findings, by code" after `output_guard`) and the user manual (pages, scroll buttons, examples) as follow-ups.
