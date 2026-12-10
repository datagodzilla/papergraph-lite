# SPEC-018: The answer's evidence covers the question's content words
*Created: 2026-12-09 22:50 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: "Accept SPEC-018, build it" (ACCEPT-SPEC-018-20261209) |
| Changes | SPEC-001 §5 (`select_evidence`, R13) and the meaning of `ANSWER_PAPERS` in `web/lib/config.ts` |
| Milestone | M2 (Task 7, the M2 gate; ISSUE-019) |

## Context

The "prove it first" run (`answers-2026-12-10T03-39-05Z`, 3 of 10 answered, under SPEC-017 D3) recorded the words that grounding held back on. Max then chose "Diagnose first, D1 held".

The diagnosis rebuilt each question's evidence with the app's own search and selection code against live PubMed. See [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md) rows 15–16 for the counts.

- **The selected sentences miss most of what the question asks about.** The question's content words are its words minus stop words, framing words (`QUESTION_WORDS`), the SPEC-017 D1(b) function words and one-character tokens. The 8 selected sentences cover 5 of 16 of them for Q01, 5 of 13 for Q03, 9 of 12 for Q06, 8 of 12 for Q07 and 2 of 12 for Q10.
- **Why:** `select_evidence` takes the first-ranked sentence of each of the 8 top-ranked papers. Each paper's sentences are ranked by the search's highlight terms, and the search keeps only the first 6 kept words of the question and drops words from the end when results are few. So the topic often never ranks:
  - Q01's query stops before "kidney disease".
  - Q03's query dropped "sepsis" after it found 1 paper.
  - Q10 kept "link between".
- **What the model does:** it writes the question's topic into its claims anyway. The grounding or citation check then holds the answer back, which is correct, since those claims aren't supported by the sentences shown.
- **The evidence is in the results:** "kidney" is in 61 result sentences for Q01, but in only 2 sentences of its top 8 papers. "observational" is in 8 result sentences for Q06 and none of its top 8 papers.
- **The selection uses little of its budget:** about 390 to 530 of the 1,500-token budget.

A simulated selection is the evidence for this spec. It picks, from all results, the sentences that cover the most uncovered content words, at most `SENTENCES_PER_PAPER` per paper. It covers 15 of 16 (Q01), 12 of 13 (Q03), 12 of 12 (Q06, Q07, Q09) and 7 of 12 (Q10).

What it leaves uncovered is absent from every result: OMOP, OHDSI, network and DPP-4i for Q10, and "claims" for Q01. For those, a hold-back or "not enough evidence" is the right outcome.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Select evidence by question content-word coverage from all results | Answer side only, so search and the M1 gate are unchanged. Uses the budget already allowed. The simulation covers nearly every content word the results hold | Sentences can come from lower-ranked papers. A sentence can contain a word in another sense. The eval questions are also the design set (overfitting risk) |
| B. Change the search query (content words first, a smarter fallback) | Fixes the cause upstream, so results are on topic | Reopens the M1 search gate (signed off 2026-12-04). Larger change, and the fallback design is open |
| C. Loosen grounding (SPEC-017 D1) | Small | The simulation shows only Q07 released. It treats a symptom, and Max held it |
| D. Do nothing | No change | The M2 gate can't pass |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `selectEvidence(articles, question)` builds the evidence in two passes. **(1) Cover:** from every non-retracted result, repeatedly add the sentence that contains the most of the question's content stems not yet covered. Content stems are `tokenize(question)` minus `QUESTION_WORDS`, minus the SPEC-017 D1(b) list `GROUNDING_IGNORED`, minus one-character tokens, stemmed as in `checks.ts`. Ties go to the better-ranked paper, then the earlier sentence. Stop when no sentence adds a stem. **(2) Fill:** add the current round-robin picks (each paper's `top` sentences, best rank first). Both passes keep the existing limits: at most `SENTENCES_PER_PAPER` (3) per paper, `MAX_ANSWER_SENTENCES` (8) in all, and `MAX_ANSWER_TOKENS` (1,500) estimated as now. The prompt lists sentences in the order chosen | Puts the question's topic in front of the model whenever the results hold it, within the budgets SPEC-001 already set |
| D2 | `ANSWER_PAPERS` (8) bounds only the fill pass. The cover pass may use any result. R13 still holds: only sentences from this search | The topic sentences were in papers ranked 10 to 85 |
| D3 | `GROUNDING_IGNORED` is defined once, in `web/lib/answer/select.ts`, and used here only. Grounding is unchanged; SPEC-017 D1 stays held | One change at a time. Grounding is reconsidered after the gate runs |
| D4 | Search, the checks, the prompt, the model and every budget are unchanged. The gate is unchanged: two runs on `out-answers-eval/`, each with at least 7 of 10 answered, 0 unsupported claims in Max's review, and AC11 to AC14 | Measures D1 alone |

## Consequences

- **Gets better:** the model sees sentences about the asked topic, so claims about it can be grounded, and evidence use rises toward the existing budget.
- **Gets worse / trade-offs accepted:**
  - Evidence may come from papers ranked far down the list. A word match is not relevance, so Max's review of every answer stays the guard on meaning.
  - The prompt grows by up to about 1,000 tokens, which makes generation a little slower.
- **Effect on the ship threshold (SPEC-001 §6):** none. The M2 gate is rerun twice.
- **Diagrams to refresh (`/archify`):** none.
- **Rollback:** revert `selectEvidence` to round-robin only.
- **Recorded, not decided here:** the search query problem (the first 6 words in order, dropping from the end). It belongs to a later search spec, because changing it reopens the M1 gate.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A question whose topic word appears only in a paper ranked 20th gets a sentence with that word in its evidence | `web/tests/answer/select.test.ts`: SPEC-018 block |
| AC2 | The limits hold: never more than 8 sentences, 3 per paper, or 1,500 estimated tokens; retracted papers are never used | Same block, plus the existing select tests unchanged |
| AC3 | With no content word in any result, the evidence equals today's round-robin selection | Same block |
| AC4 | Framing words, `GROUNDING_IGNORED` words and one-character tokens never drive a cover pick | Same block |
| AC5 | Every evidence sentence comes from this search's results (R13) | Same block, and `web/tests/graph.test.ts` |

## For a non-technical reader

The short answer is written only from a few sentences picked out of the papers the search found. Until now, those sentences were picked by search rank alone, so they often missed the disease or outcome the question was about, even when other papers in the results discussed it. The model then wrote about the topic anyway, and the safety checks correctly blocked those answers.

This change picks sentences that cover what the question asks about, from anywhere in the results, within the same size limits. The safety checks don't change.

## What I learned

`<Max: two or three sentences in your own words, after the gate runs.>`

## Out of scope

- The search query builder (a later spec; it reopens M1).
- SPEC-017 D1 (held).
- Synonyms and abbreviations.
