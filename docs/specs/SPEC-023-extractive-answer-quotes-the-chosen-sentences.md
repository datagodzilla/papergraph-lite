# SPEC-023: The Answer Quotes the Sentences the Model Picks
*Created: 2026-12-10 08:30 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-10)**: "Accept, build it" (ACCEPT-SPEC-023-20261210). Max chose the extractive option the same morning ("go with A") |
| Changes | SPEC-001 R13, R14 and R15, the check table in §5, and the M2 review rule in §6, for answers only. The prompt and reply shape (`web/lib/answer/prompt.ts`), the verify node (`web/lib/graph.ts`), the answer panel, the eval payload, and one new budget in `web/lib/config.ts`. Search, evidence selection, the model, `MAX_SYNTH_ATTEMPTS` and the gate's numbers stay as they are |
| Milestone | M2 |
| Issue | [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), rows 23 to 30 |

## Context

The M2 gate needs at least 7 of 10 questions answered in two runs, and 0 unsupported claims in Max's review.

- **Sentence-level grounding** (SPEC-021 with SPEC-017 D1) answered 6, 6, 5, 5, 6 and 6 of 10.
- **Paper-level grounding** (SPEC-022) answered 10 and 7 of 10, but let through at least 6 unsupported claims. The model took a subject from a paper's title and attached it to a result from another sentence (ISSUE-019 row 29). It was reverted (REVERT-SPEC-022-D2-20261210).
- **Even sentence-level grounding leaked.** In run 2, Q10 claimed the hazard ratio was low, citing a sentence that reports an absolute rate. A word-matching check can't catch a claim that misreads a number.

Tuning the checks only trades answers for false claims. The weak link is the 3B model rewording evidence. If the model only **picks** sentences, and the page shows them word for word, no reworded claim exists to be wrong.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Extractive: the model picks sentence IDs; the page quotes those sentences** (Max's choice) | No model-written text reaches the visitor, so a claim can't misstate its source. A smaller reply makes the answer faster. Most of today's hold-backs (grounding on rewording) can't happen | Answers read as quotes, not prose. Relevance is now the risk: a quote can be accurate but off the question |
| B. A larger browser model | Keeps prose answers | Bigger download, slower load, no guarantee it rewords more faithfully. Needs a model-change spec and a new trial |
| C. Gate decision by Max | Fastest | Doesn't fix the misattribution risk. Changing the gate is Max's call alone |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **The model picks; it doesn't write.** The reply is `{"status": "answered" \| "not_enough_evidence", "sentence_ids": ["..."]}`, listing the most direct sentence first. `DRAFT_SCHEMA`, `parseDraft` and `SYSTEM_PROMPT` change to this shape. The prompt asks for the sentences that state the asked method, outcome or fact itself (the SPEC-001 wording kept from today's prompt), and for `not_enough_evidence` when none do | The model does the one thing code can't: judge which sentences answer the question |
| D2 | **Shown text comes from the evidence, never from the reply.** Each quote is the `EvidenceSentence.text` of a picked ID, taken by code. Any other field in the reply is ignored | The guarantee that makes this option worth having |
| D3 | **New budget: `MAX_QUOTED_SENTENCES` = 4** in `web/lib/config.ts`. IDs are de-duplicated and checked in the model's order, and the first 4 that pass are shown | Keeps the answer short. The evidence holds at most 8 sentences (`MAX_ANSWER_SENTENCES`) |
| D4 | **Citation check, per ID.** A picked ID must be in the evidence given to the model. An unknown ID is dropped, and the rest are kept. If no ID is left, the answer is held back on `citation`, with its `citationProblems` (SPEC-022 D7) | A made-up ID shows nothing false once it is dropped. One bad ID shouldn't sink good picks |
| D5 | **Relevance check, per sentence; replaces grounding in the answer path.** A picked sentence is kept only if it contains at least one of the question's asked words (`askedWords`, same stem rule), **or** its paper's title does (Question 1 below). If none is left, the answer is held back on the new check `relevance`, with the text "Answer held back: relevance check" | A floor against off-topic picks. It can't prove relevance; Max's review does that (D9) |
| D6 | **The output guard runs on each quote.** A quote with an identifier pattern or advice wording (for example "recommended") is dropped. If none is left, the answer is held back on `output`, as today | An abstract may say "we recommend…". The visitor must not see it as the app's advice |
| D7 | **The number check and grounding leave the answer path.** A quoted number is the source's number. `checkNumbers`, `groundingGaps`, `groundingRetryLine` and their tests stay in `checks.ts`, unused, until M2 is signed off. A cleanup then removes them | Rollback stays a small revert. No test is deleted while the change is unproven |
| D8 | **How the answer looks.** Code writes a fixed lead line, then the quotes in the model's order. Each quote is shown in quotation marks with its paper's title and its `[sentence id]` link. The label (R15) becomes **"Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice."** (Question 3) | Each quote carries the context it needs, and the label says what the model did |
| D9 | **Max's review counts each quote as one claim.** A quote is **unsupported** if it doesn't state something about what the question asks: off topic, or misleading without its paper's context. The gate's numbers are unchanged: at least 7 of 10 answered in two runs, and 0 unsupported. `eval/answer_review.json` keeps its `unsupported claims: <n>` line per question (Question 2) | The review asks the question that is still open: did the model pick the right sentences? |
| D10 | **Eval privacy (R24, AC14).** A quote is abstract text, so the LangSmith payload sends sentence IDs only, with no claim text. The gitignored results file and the committed summary hold IDs, statuses and counts only. The local review sheet is rebuilt from PubMed on Max's machine and never committed | An extractive answer would otherwise put abstracts in the upload |
| D11 | **Retry notes** (`MAX_SYNTH_ATTEMPTS` = 2, unchanged). An unreadable reply, or a reply with no ID left, is retried once. The notes become: citation, "Pick only sentence_id values from the sentences above."; relevance, "Pick sentences that state the asked method, outcome or fact." The SPEC-020 grounding retry line is retired with grounding | The retry feedback must match what the model now does |
| D12 | **Nothing else changes:** search, evidence selection (SPEC-018), the model (SPEC-014), `MAX_ANSWER_TOKENS`, `ANSWER_TIMEOUT_S`, the input guard, `SHOW_ANSWER` (off until the gate, SPEC-019) and the gate's numbers | One change at a time |

## Consequences

- **Gets better:**
  - No reworded or misattributed claim can reach the visitor.
  - Hold-backs on grounding and numbers end.
  - Replies are a few IDs long, so answers come faster.
- **Gets worse / trade-offs accepted:**
  - Answers read as a short list of quotes, not a summary.
  - A quote can be true but beside the point. Only the model's choice and Max's review guard against that.
  - A results sentence such as "Sensitivity was 79%." relies on the title shown beside it for its subject.
- **Expected effect, not promised:**
  - In the six sentence-level runs, 20 of the 26 misses were grounding hold-backs, 3 were citation hold-backs and 3 were failed searches. Grounding leaves the answer path, so the answered count should rise.
  - The misses this spec can't reach are Q02 (PubMed refused the fetch in the second run of each pair) and Q03 (only 1 of 7 papers mentions sepsis, a search problem). If both still miss, the gate needs all 8 others.
- **SPEC-001 and `CLAUDE.md` wording:** R13 to R15, the §5 check table and the line "The model only writes the answer from the sentences chosen for it" change once Max accepts this spec. `CLAUDE.md` is updated in the same change (as D12 of SPEC-002 did).
- **Rollback:** revert the prompt, the verify node and the panel. The old checks are still in `checks.ts` (D7).

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `parseDraft` reads the new shape and rejects the old shape and non-string IDs. `DRAFT_SCHEMA` matches it | `web/tests/answer/prompt.test.ts` |
| AC2 | Every shown quote's text equals its evidence sentence exactly, even when the reply carries other text | `web/tests/graph.test.ts` |
| AC3 | An unknown ID is dropped and the others are kept. All unknown means held back on `citation` with `citationProblems` | `graph.test.ts` |
| AC4 | A sentence failing the relevance rule is dropped. None left means held back on `relevance` | `web/tests/answer/checks.test.ts`, `graph.test.ts` |
| AC5 | More than 4 valid picks shows the first 4. A repeated ID is shown once | `graph.test.ts` |
| AC6 | A quote with advice wording or an identifier is dropped. None left means held back on `output` | `graph.test.ts` |
| AC7 | The panel shows the lead line, the new label, and each quote with its title and link. The public build exposes no eval attributes | `web/tests/answer-panel.test.ts`, `e2e/answer.spec.ts` |
| AC8 | The eval payload and the results file hold no sentence or claim text | `web/tests/evals/payload.test.ts`, `answers-guards.test.ts` |
| AC9 | The committed summary keeps its shape. `relevance` is a valid check name | `web/tests/evals/answer-steps.test.ts` |
| AC10 | The retry notes for citation and relevance are the D11 texts | `web/tests/answer/prompt.test.ts` |

## Questions for Max

**Answered by Max, 2026-12-10:** 1 sentence or title; 2 yes, that definition; 3 "Picked and quoted" (the D8 text); 4 a cap of 4. D3, D5, D8 and D9 stand as written.

1. **Relevance rule (D5):** may a quote pass on its paper's title, or must the sentence itself hold an asked word?
   - Sentence or title (recommended): keeps "Sensitivity was 79%." under a FIT title. Showing the title beside the quote supplies the context the rule allowed.
   - Sentence only: stricter, but it drops results sentences that don't repeat their subject. That was row 25's problem.
2. **Review unit (D9):** is "a quote that doesn't state something about what the question asks" the right meaning of "unsupported" for quotes?
3. **Label wording (D8):** is the new label text right?
4. **Cap (D3):** at most 4 quotes, or 3 or 5?

## For a Non-Technical Reader

Before, a small AI model read sentences from research summaries and wrote its own short answer. Sometimes it
mixed facts from two places and got the meaning wrong. Now the model only points at the sentences that best
answer the question, and the page shows those sentences exactly as the researchers wrote them, each with its
paper's title. The model can still point at the wrong sentence, so a person checks the test answers before
the feature is turned on.

## What I Learned

*For Max to fill in.*

## Out of Scope

- Q02's refused fetch and Q03's search relevance.
- The citation-anchor fix (answer links open only the sentences a card lists).
- Removing the retired checks (after the M2 sign-off, D7).
- A larger model (option B).
