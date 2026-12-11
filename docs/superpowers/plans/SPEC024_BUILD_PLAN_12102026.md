# SPEC-024 Implementation Plan: The Search Keeps the Question's Topic
*Created: 2026-12-10 20:39 EST*

**Status: approved (Max, 2026-12-10, APPROVE-SPEC024-PLAN-20261210), with ruling R1.** Execution: in this session, then one independent review of the whole change.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The PubMed query keeps the question's disease and drug phrases, and background sentences no longer reach the model's evidence.

**Architecture:** `buildQueries` in `web/lib/pubmed/query.ts` turns the question into phrases and caps them, using a new framing-word list for the query only. `selectEvidence` in `web/lib/answer/select.ts` skips sentences under background-type section labels in both passes. The graph, the model, the answer checks and the budgets' values are unchanged.

**Tech Stack:** TypeScript, Vitest 5.1.2, Next.js 16.4.6 static export (unchanged).

**Spec:** `docs/specs/SPEC-024-the-search-keeps-the-questions-topic.md` (accepted, ACCEPT-SPEC-024-20261210). It changes SPEC-007 D1 and D2.

## Global Constraints

- Values that stay: `MAX_QUERY_TERMS` = 6 and `MAX_QUERY_TRIES` = 3 in `web/lib/config.ts`. Only the unit of `MAX_QUERY_TERMS` changes, to phrases.
- `STOP_WORDS`, `QUESTION_WORDS`, `tokenize` and `askedWords` don't change. `FRAMING_WORDS` is used by `buildQueries` only (SPEC-024 D2, AC5).
- An edited query is sent as written (SPEC-007 D4). `eval/questions.json` doesn't change (SPEC-007 D5).
- Tests and fixtures stay synthetic, apart from the questions and topic words already in `eval/`. No abstract text in the repo.
- Never weaken an existing test to get green. A test changes only where the spec changed its expected value, and the plan names each one.
- Agents don't run git. Each "Commit" step means: stop, list the files, and give Max the message.
- **Ruling R1 (spec is silent; needs Max's OK with this plan):** a phrase longer than 6 words is cut to its first 6. While more than one phrase remains, a fallback drops the last phrase. Once one phrase remains, a fallback drops that phrase's last word, as SPEC-007 did. This keeps keyword-style questions such as Q04 (one 6-word phrase) and SPEC-007's 19-term case working as before. Without it, a single long phrase would have no fallback.

## Review Focus

1. **A question that is all keywords** (no stop words, one long phrase), such as Q04: it must still get 3 queries, dropping words from the end (R1). Owned by Task 1.
2. **Unbalanced or empty parentheses**, such as "(FIT" or "()": no crash, and no text after an unclosed "(" is lost. Owned by Task 1.
3. **A hyphen at a word's edge**, such as "-based" or "follow-", or a dash used as punctuation ("sepsis - adults"): it splits like punctuation and never joins. Owned by Task 1.
4. **A section label in another case or with trailing punctuation** ("BACKGROUND:", "Background and Aims"): it is skipped by its first word. Owned by Task 2.
5. **A paper with only background sentences**: it gives no evidence, and the next paper's sentences fill the slots (the fill pass doesn't stop early). Owned by Task 2.

---

### Task 1: Phrase-Based Query Terms (SPEC-024 D1, D2, D3, D6; AC1 to AC5)

**Files:**
- Modify: `web/lib/pubmed/query.ts` (add `FRAMING_WORDS` and `queryPhrases`; rewrite `buildQueries`; update its doc comment to cite SPEC-024)
- Create: `eval/questions_query_check.json`
- Modify: `web/tests/pubmed/query.test.ts`
- Modify: `web/tests/answer/checks.test.ts` (AC5 only)

**Interfaces:**
- Produces: `export const FRAMING_WORDS: ReadonlySet<string>`; `export function queryPhrases(question: string): string[][]` (each phrase is its list of words, before the cap); `buildQueries(question: string): string[]`, same signature as now.
- Consumes: `STOP_WORDS`, `QUESTION_WORDS`, `MAX_QUERY_TERMS`, `MAX_QUERY_TRIES`.

- [ ] **Step 1: Create `eval/questions_query_check.json`**, shaped `{ "questions": [{ "id", "question", "topic": string[] }] }`, holding F01 to F06 exactly as in SPEC-024's fresh-question table (question text and topic words verbatim).

- [ ] **Step 2: Write the failing tests** in `web/tests/pubmed/query.test.ts`, in a new `describe("buildQueries: SPEC-024 phrases", …)` block:

```ts
it("AC1: stop, question and framing words and punctuation split phrases; a hyphen joins", () => {
  expect(queryPhrases("Which papers used machine learning to predict 30-day readmission in heart failure patients?"))
    .toEqual([["machine", "learning"], ["30", "day", "readmission"], ["heart", "failure"]]);
  expect(queryPhrases("CHA2DS2-VASc, ATRIA or GARFIELD-AF")).toEqual([["cha2ds2", "vasc"], ["atria"], ["garfield", "af"]]);
});
it("AC1: leaves out parenthesised text and one-character phrases", () => {
  expect(buildQueries("What's the sensitivity of fecal immunochemical testing (FIT)?")[0]).toBe("fecal immunochemical testing");
  expect(queryPhrases("a, b and c d")).toEqual([["c", "d"]]);
});
it("AC2: keeps at most 6 phrases; fallbacks drop the last phrase", () => {
  expect(buildQueries("Do SGLT2 inhibitors reduce heart failure hospitalization in patients with type 2 diabetes?")).toEqual([
    "sglt2 inhibitors heart failure hospitalization type 2 diabetes",
    "sglt2 inhibitors heart failure hospitalization",
    "sglt2 inhibitors",
  ]);
  expect(buildQueries("one, two, three, four, five, six, seven, eight")).toEqual([
    "one two three four five six", "one two three four five", "one two three four",
  ]);
});
it("R1: a phrase longer than 6 words is cut to 6; a lone phrase falls back word by word", () => {
  expect(buildQueries("machine learning mortality COPD exacerbation AUC")).toEqual([
    "machine learning mortality copd exacerbation auc",
    "machine learning mortality copd exacerbation",
    "machine learning mortality copd",
  ]);
});
it("Review Focus: unbalanced parentheses and edge hyphens never crash or join", () => {
  expect(buildQueries("sepsis (FIT")[0]).toBe("sepsis fit");   // an unclosed "(" drops nothing
  expect(buildQueries("sepsis () shock")[0]).toBe("sepsis shock");
  expect(queryPhrases("sepsis - adults -based follow- up")).toEqual([["sepsis"], ["based"], ["follow"], ["up"]]);
});
it("AC3: each of Max's questions keeps its topic words in the first query", () => { /* TOPIC table below */ });
it("AC4: each fresh question keeps its topic words in the first query", () => { /* reads eval/questions_query_check.json */ });
it("AC5-side: FRAMING_WORDS is separate from QUESTION_WORDS", () => {
  for (const w of ["existing", "risk", "data", "did"]) expect(QUESTION_WORDS.has(w)).toBe(false);
  expect(FRAMING_WORDS.has("existing")).toBe(true);
});
```

`TOPIC` for AC3 holds Max's accepted words. Each word must appear as a whole word in `buildQueries(question)[0]`, read from `eval/questions.json` (repo root, as `web/tests/evals/templates.test.ts` loads it):

| Q | Topic words |
| -- | -- |
| Q01 | chronic, kidney, disease, type, 2, diabetes |
| Q02 | cha2ds2, vasc, atria, garfield, af |
| Q03 | sepsis, machine, learning |
| Q04 | copd, mortality |
| Q05 | diabetic, retinopathy, semaglutide |
| Q06 | bariatric, surgery, cancers |
| Q07 | apixaban, rivaroxaban, atrial, fibrillation |
| Q08 | statin, dementia |
| Q09 | fecal, immunochemical, colorectal, cancer |
| Q10 | naion, semaglutide |

In `web/tests/answer/checks.test.ts`, add the AC5 test: `askedWords("Is existing data on the risk of sepsis associated with mortality?")` still contains `existing`, `data`, `risk`, `associated` and `mortality` (FRAMING_WORDS doesn't reach the answer checks).

- [ ] **Step 3: Update the tests whose expected values SPEC-024 changed**, and only these. Each gets a comment `// SPEC-024 changed SPEC-007's expected value`.

| Test (in `query.test.ts`) | New expected value |
| -- | -- |
| "drops stop words and question words, and splits 30-day" | `"machine learning 30 day readmission heart failure"` |
| "builds fallbacks that each drop one more term from the end" (LACE) | `["lace index hospital readmission machine learning", "lace index hospital readmission", "lace index"]` |
| "keeps digits and drops 'in', 'with' and 'patients'" | `"sglt2 inhibitors heart failure hospitalization type 2 diabetes"` |
| "counts terms after word removal, not raw words" | rename to "counts phrases after word removal"; first query `"alpha beta gamma delta epsilon zeta eta"` |

Every other existing case keeps its value under R1: the 19-term cap, "alpha beta gamma", "sepsis shock", "heart heart failure", the empty cases, NFKC, Sjögren and the LACE first query.

- [ ] **Step 4: Run and see them fail for the right reason.** From `web/`, run `npx vitest run tests/pubmed/query.test.ts tests/answer/checks.test.ts`. Expected: the new tests fail with `queryPhrases`/`FRAMING_WORDS` not exported, or with the old query strings. AC5 passes already (it guards against a regression).

- [ ] **Step 5: Implement it in `web/lib/pubmed/query.ts`.**
  - `FRAMING_WORDS` holds the SPEC-024 D2 list verbatim.
  - `queryPhrases`, in order: NFKC and lower case; remove each balanced `(…)` span; treat a hyphen as joining only when a letter or digit sits on both sides; read tokens as `[\p{L}\p{N}]+` words or single other characters. A non-word token, or a word in `STOP_WORDS`, `QUESTION_WORDS` or `FRAMING_WORDS`, ends the current phrase. Then drop phrases whose joined text is one character, and cut each phrase to `MAX_QUERY_TERMS` words (R1).
  - `buildQueries` takes the first `MAX_QUERY_TERMS` phrases, then builds up to `MAX_QUERY_TRIES` distinct queries, falling back as R1 says.

- [ ] **Step 6: Run the whole fast suite.** From `web/`: `npx vitest run`, then `npx tsc --noEmit` and `npx eslint lib/pubmed/query.ts tests/pubmed/query.test.ts tests/answer/checks.test.ts`. Expected: all green and no lint output. If a test outside Step 3's table fails, stop and report it; don't change it.

- [ ] **Step 7: Commit** (Max runs git): `web/lib/pubmed/query.ts`, `web/tests/pubmed/query.test.ts`, `web/tests/answer/checks.test.ts`, `eval/questions_query_check.json`. Message: `feat: the search keeps the question's topic phrases (SPEC-024 D1-D3, D6)`.

---

### Task 2: Background Sentences Stay Out of the Evidence (SPEC-024 D4; AC6)

**Files:**
- Modify: `web/lib/answer/select.ts`
- Modify: `web/tests/answer/select.test.ts`

**Interfaces:**
- Produces: `export const BACKGROUND_LABELS: ReadonlySet<string>`, holding background, introduction, purpose, objective, objectives, aim, aims, context, rationale; `export function isBackground(section: string | null): boolean`.
- Consumes: nothing from Task 1.

- [ ] **Step 1: Write the failing tests** in a new `describe("selectEvidence: SPEC-024 background", …)` block. Build sentences with explicit `section` values, using invented PMIDs and text:

```ts
it("isBackground reads the label's first word, in any case and with punctuation", () => {
  for (const l of ["Background", "BACKGROUND:", "Background and Aims", "Purpose", "Objectives", "Context", "Rationale"])
    expect(isBackground(l)).toBe(true);
  for (const l of [null, "Methods", "Results", "Topic", "Conclusions", "Unlabelled", "Methods and analysis"])
    expect(isBackground(l)).toBe(false);
});
it("AC6: the cover pass never returns a background sentence, even when it holds the most question words", () => { … });
it("AC6: the fill pass skips a background sentence in a paper's top sentences", () => { … });
it("AC6: unlabelled sentences and other labels are unaffected", () => { … });
it("Review Focus: a paper with only background sentences gives none, and later papers still fill the slots", () => { … });
```

Each `…` asserts on the returned IDs. A background sentence's ID is absent, and the sentence that would come after it is present.

- [ ] **Step 2: Run and see them fail.** `npx vitest run tests/answer/select.test.ts`. Expected: `isBackground` isn't exported, and the AC6 tests find the background ID in the output.

- [ ] **Step 3: Implement it.** Add `BACKGROUND_LABELS` and `isBackground`. The first word is the first `[\p{L}]+` run of the label, in lower case. In `selectEvidence`, leave background sentences out of the cover pass's candidates. In the fill pass, skip (`continue`) a background sentence in `paper.top`, so the round-robin moves on rather than stopping. Add SPEC-024 D4 to the function's doc comment.

- [ ] **Step 4: Run the fast suite, `tsc` and `eslint`** as in Task 1, Step 6. Expected: all green. The existing selection tests use `section: null`, so they're unaffected.

- [ ] **Step 5: Commit** (Max runs git): `web/lib/answer/select.ts`, `web/tests/answer/select.test.ts`. Message: `feat: background sentences stay out of the answer evidence (SPEC-024 D4)`.

---

### Task 3: Records and the Live Checks (AC7, AC8, AC9)

No product code. Claude prepares; Max runs the live steps.

- [ ] **Step 1: The count check (AC7), Max's terminal.** Claude gives a count-only script in the scratchpad that runs the new `buildQueries` for Q01 to Q10 and prints each query that returned papers, with its count. Expected: all 10 return results. The result goes in ISSUE-019 as a new row.
- [ ] **Step 2: The M1 search check (AC8).** Max runs `score-search`. Claude lists the new top-5 PMIDs not yet in `eval/relevance.json`, and Max rates them 0 to 2. Expected: at least 8 of 10 questions have a paper rated 1 or 2 in the top 5.
- [ ] **Step 3: The M2 runs (AC9), Max.** `npm run build:answers-eval`, then two live runs about 10 minutes apart. Claude builds a new review sheet outside the repo, and Max records the counts in a new `eval/answer_review.json` review (or a new file if Max prefers to keep the SPEC-023 review as it is). Expected: at least 7 of 10 answered in each run, and 0 unsupported.
- [ ] **Step 4: Records.** Claude adds an ISSUE-019 row per step, the ledger line, and the decisions-log entry when Max signs off. Max decides the gate.

## Self-Review Notes

- **Spec coverage:** every decision and check has a task.
  - D1 to D3 (AC1, AC2), D6 (AC4), AC3 and AC5: Task 1.
  - D4 (AC6): Task 2.
  - D5 (no minimum result count) needs no code: the current "first query with results" behaviour stands, and Task 1 doesn't add one.
  - AC7 to AC9: Task 3.
- **Highlights:** `highlightTerms` uses `buildQueries(query)[0]`, so the results page now highlights the new query's words. That follows from D1 to D3. No highlight test pins an old query string, and Task 1, Step 6 runs them all.
