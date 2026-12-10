# SPEC-020: The Grounding Retry Names the Sentences That Hold Each Missing Word
*Created: 2026-12-09 23:08 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: "Accept, build it" (ACCEPT-SPEC-020-20261209) |
| Changes | The grounding retry message (`web/lib/answer/checks.ts`, `web/lib/graph.ts` verify node). Nothing in SPEC-001's thresholds, the grounding rule or the budgets |
| Milestone | M2 |
| Issue | [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), rows 18 and 19 |

## Context

The first live run with SPEC-018 answered 1 of 10, with 7 held back by grounding (`answers-summary-2026-12-10T03-58-53Z.json`).
Rebuilding each held-back question's evidence with the app's own code showed that **33 of the 35 held-back words
were in the 8 sentences the model got**, most of them in several (ISSUE-019 row 19). The model uses the right words
but cites sentences that don't contain them. On the retry, it is told only "claim 2 says 'copd' but its cited
sentence does not", not where "copd" is. Max chose "Retry names the sentences" (2026-12-09, about 23:07 EST).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. The retry names, for each missing word, the evidence sentences that contain it** (Max's choice) | The model chooses its citations again, from the same evidence. The check is unchanged | Uses the one retry; a model that ignores the hint still fails |
| B. Code adds those sentences to the claim's citations itself | Largest effect | The model never chose them. A claim could pass a check meant to catch it. Rejected |
| C. A stricter system prompt only | No logic | Earlier prompt-only changes moved little |
| D. SPEC-017 D1 (ignore framing words) | Small change | Only 3 of the 35 held-back words are framing words |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **On a grounding retry, each problem line names where each missing word is.** For a claim with gaps the line reads: `claim N says 'w1', 'w2' but its cited sentence does not; 'w1' is in ID, ID; 'w2' is in none of the sentences above, so leave it out`. A word counts as "in" a sentence by the grounding check's own rule (the same `tokenize` and `stem`) | The model can fix the citation instead of guessing |
| D2 | **IDs come only from this answer's evidence**, in evidence order, **at most 3 per word** | Nothing from outside the search; the retry prompt stays short |
| D3 | **`groundingGaps`, `groundingProblem`, `checkGrounding` and the grounding rule are unchanged.** The eval still records the same held-back words. A new function builds the retry line | The guardrail and the SPEC-017 D3 record stay exactly as they are |
| D4 | **Nothing else changes:** `MAX_SYNTH_ATTEMPTS` = 2, the citation, number and output checks and their retry lines, evidence selection (SPEC-018), the gate | One change at a time, so the next live run measures this one |

## Consequences

- **Gets better:** a retry can turn a mis-cited claim into a grounded one.
- **Gets worse / trade-offs accepted:** the retry prompt grows by a few IDs per missing word.
- **Effect on the ship threshold (SPEC-001 §6):** none; the gate is unchanged.
- **Rollback:** use `groundingProblem` again in the verify node.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | The retry line for a gap names each missing word's evidence IDs, in evidence order, using the stem rule (for example "deaths" in a claim matches a sentence with "death") | `web/tests/answer/checks.test.ts` |
| AC2 | At most 3 IDs per word, even when more sentences contain it | `checks.test.ts` |
| AC3 | A word in none of the evidence sentences gets "is in none of the sentences above, so leave it out" | `checks.test.ts` |
| AC4 | Every ID named is from the evidence passed in | `checks.test.ts` |
| AC5 | On a grounding failure, the second model call's prompt holds the new line with the right ID. `groundingGaps`, `checkGrounding` and the held-back words in the outcome are unchanged, and there is never a third call | `web/tests/graph.test.ts` |

## For a Non-Technical Reader

The model often picks the right facts but points to the wrong sentence as its source, so the answer is held back.
When that happens, the app now tells it which sentences do contain each word, and lets it try once more. The
check itself is no looser: every word the answer uses must still be in a sentence it cites.

## What I Learned

*For Max to fill in.*

## Out of Scope

- Changing the grounding rule, the number of attempts or the gate.
- Any change to evidence selection.
