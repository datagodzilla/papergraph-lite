# SPEC-022: Topic Words May Be Grounded in the Cited Paper
*Created: 2026-12-10 07:20 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-10)**: "Accept, build it" (ACCEPT-SPEC-022-20261210). **D1 to D6 and AMEND-SPEC-022-D1 reverted** the same day (REVERT-SPEC-022-D2-20261210); D7 stands |
| Changes | The grounding rule in `web/lib/answer/checks.ts` (`groundingGaps`, `groundingRetryLine`), the verify node's call in `web/lib/graph.ts`, and the answer-eval record of citation hold-backs. Evidence selection, the prompt, the model, the other checks, the budgets and the gate stay as they are |
| Milestone | M2 |
| Issue | [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), row 25 |

## Context

Six live runs since SPEC-021 answered 6, 6, 5, 5, 6 and 6 of 10. The gate needs at least 7 of 10 in two runs.
Releasing SPEC-017 D1 (framing and function words) made no visible difference (rows 23 and 25).

The words that still hold answers back are the question's topic words. ISSUE-019 row 25 rebuilt the evidence:

- **Q09 (FIT for colorectal cancer):** `fecal`, `immunochemical`, `fit`, `colorectal` and `cancer` are in the title or abstract of at least 5 of the 6 or 7 evidence papers. They appear in only 2 to 6 of the 8 evidence sentences.
- **Q02 (stroke scores in atrial fibrillation):** `atrial`, `fibrillation` and `stroke` are in every evidence paper's title.

A results sentence such as "Sensitivity was 79% (95% CI 69–86)." never repeats what was tested. The claim "FIT
sensitivity for colorectal cancer was 79%" is supported by the paper, but not by the one sentence it cites, so
grounding drops it. Max chose "Paper-level topic grounding" (2026-12-10, about 07:18 EST).

Q07 is now held back on the citation check in both runs. The eval doesn't record which citation problem it was.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Topic words may come from the cited paper's title or abstract; direction words, negations and numbers stay sentence-level** (Max's choice) | Matches how abstracts are written: the subject is in the title, the result is in a sentence. Likely rescues Q09 and perhaps Q02 | Narrows a guardrail. A claim can name a topic from elsewhere in the same paper |
| B. Prompt asks the model to cite the context sentence too | Keeps the rule | SPEC-020's retry already named the right sentences and the model did not follow; effect unknown |
| C. Any evidence sentence may ground any word | Simplest | Lets a claim join facts from two papers. Rejected |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Two kinds of asked word.** Of the words grounding checks (`askedWords`, SPEC-017 D1), the *sentence words* are `DIRECTION_WORDS` and the negations `no`, `not`, `without`, `never`, `none`. Every other asked word is a *topic word* | Direction and negation are where a claim can flip a finding; they must stay tied to the sentence |
| D2 | **A topic word is grounded if any cited paper contains it**, by the same stem rule, in its title or in any sentence of its abstract (`ArticleView.record.title` and `ArticleView.sentences`). A cited paper is a PMID of one of the claim's cited sentences, so only papers in this search count | The subject of a result is usually stated once, in the title or first sentence |
| D3 | **A sentence word is grounded only if one of the claim's cited sentences contains it**, as today | No change for the words that carry direction |
| D4 | **Numbers are unchanged:** `checkNumbers` still needs each number in a cited sentence | A number is the finding itself |
| D5 | **`groundingGaps` takes the papers** as a third argument, a map from PMID to that paper's title and abstract sentences, built once from `articles` in the verify node. Without the map (existing callers and tests), it behaves as today | One rule, one place; existing tests keep their meaning |
| D6 | **The retry line keeps its format.** For a topic word, the sentences named are still the evidence sentences holding the word (SPEC-020); a missing topic word now means no cited paper has it | The retry text was accepted in SPEC-020 |
| D7 | **The eval records citation hold-backs.** A `held_back` / `citation` outcome gains `citationProblems` (the problem lines of the last attempt, which hold claim numbers and sentence IDs, no question text). The answer-eval build exposes them as `data-citation-problems`; the public build does not. `e2e/answers-live` stores them in the gitignored results file and `eval:answers` prints them. The committed summary is unchanged | Q07's next miss will name its cause instead of needing a guess |
| D8 | **Nothing else changes:** evidence selection (SPEC-018), the prompt, the model, SPEC-021's per-claim drop, the citation check itself, the output guard, `MAX_SYNTH_ATTEMPTS` = 2, `SHOW_ANSWER` (off, SPEC-019) and the gate (at least 7 of 10 in two runs, 0 unsupported claims in Max's review) | One change at a time |

## Consequences

- **Gets better:** a claim that states a result and names its subject is kept when the subject is in the paper's title or abstract.
- **Gets worse / trade-offs accepted:**
  - A claim can name a topic word from another sentence of the same paper. If that topic is only background in the paper (for example a population the study excluded), the claim could attach the result to the wrong group. Max's review of each answer (0 unsupported claims) is the guard for this.
  - The sentence a reader opens may not mention the topic; the paper does.
- **Effect on the ship threshold (SPEC-001 §6):** none. The gate is rerun twice on the eval build.
- **Out of reach of this spec:** Q03 (only 1 of 7 papers mentions sepsis; a search problem) and Q02's `search_failed` in the second run of each pair. Both would need their own decision.
- **Rollback:** drop the third argument in the verify node; `groundingGaps` falls back to today's rule.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A claim whose topic word is in its cited paper's title, but not in the cited sentence, has no gap | `web/tests/answer/checks.test.ts`: SPEC-022 block |
| AC2 | The same with the word in another abstract sentence of the cited paper | Same block |
| AC3 | A topic word found only in a paper the claim does not cite still fails | Same block |
| AC4 | A direction word or negation found only elsewhere in the cited paper still fails | Same block |
| AC5 | Without the papers map, every existing grounding and retry-line test passes unchanged | `checks.test.ts` |
| AC6 | The verify node passes the papers: a draft like Q09 (topic in the title, result in the sentence) is answered with no dropped claim | `web/tests/graph.test.ts` |
| AC7 | A citation hold-back carries `citationProblems`; only the answer-eval build exposes them; the eval record keeps and prints them; the committed summary does not change shape | `graph.test.ts`, `web/tests/answer-panel.test.ts`, `web/tests/evals/answer-steps.test.ts`, `answers-guards.test.ts` |

## For a Non-Technical Reader

A research summary usually names its subject once, in the title, and then reports results in short sentences like
"Sensitivity was 79%." The checker used to demand that each statement's subject appear in the very sentence it
quoted, so correct statements were thrown away. Now the subject may come from the same paper's title or summary.
Words that say which way a result went ("lower", "not") and every number must still be in the quoted sentence.

## What I Learned

*For Max to fill in.*

## Out of Scope

- The Q03 search and the Q02 `search_failed` pattern.
- Grounding across papers.
- Changing the prompt, the model, the number of attempts or the gate.
