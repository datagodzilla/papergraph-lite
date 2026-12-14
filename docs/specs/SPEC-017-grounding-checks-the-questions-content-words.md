# SPEC-017: The grounding check counts only the question's content words
*Created: 2026-12-09 22:24 EST*

| Field | Value |
|---|---|
| Status | **closed (Max, 2026-12-13)**: D1 and D3 built; D2 and D4 overtaken by SPEC-023 and SIGNOFF-M2-20261211 (CLOSE-SPEC-017-20261213). Was: proposed. **D1, D2 and D4 are held** until the word evidence is in: Max, "Prove it first stands" (typed in the M0/M1 session and relayed to the M2 session, 2026-12-09 about 22:35 EST). **D3 is being built on its own**, as the evidence step Max chose ("capture words" in the M2 session); after one run Max decides the rule |
| Changes | SPEC-001 §5 (grounding check, R14) and the M2 gate procedure (Task 7) |
| Milestone | M2 (Task 7, the M2 gate; ISSUE-019) |

## Context

The live answer eval answered 3, 2 and then 4 of 10 questions against the gate's 7 ([ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md)). In run 3 JSON-schema decoding removed every unreadable reply, and all 6 failures were the grounding check. 9 of 10 first drafts failed it, and the retry, which now shows the model its previous claims, recovered only 3.

`checkGrounding` treats every question word except `STOP_WORDS` as asked. That covers three kinds of words:
- **Framing words** the query builder already ignores (`QUESTION_WORDS`, such as well, models, compared, studies, there).
- **Function words** that neither list holds (have, been, much, between, like).
- **One-character tokens**, such as the `s` of "What's".

A claim such as "Models have been externally validated" is held back unless its cited sentence also says "have" and "been". 5 of the 6 held-back questions contain such words.

The eval doesn't record which words failed, so this is likely but not proven. Q04, a keyword query without such words, was also held back.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Drop framing words, a fixed function-word list and one-character tokens from the asked set; record the failing words in the eval | Targets the observed cause. Content, direction and negation words stay checked. The next run shows what still fails | Narrows a guardrail. A claim can now use those words freely |
| B. Record the failing words first, then decide | The spec rests on proof | Another 20-minute run before any fix |
| C. A third attempt (`MAX_SYNTH_ATTEMPTS` 3) | Check unchanged | The retry recovered 3 of 9; this alone is unlikely to reach 7 of 10 |
| D. Do nothing | No guardrail change | The M2 gate can't pass with this model |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | A question word counts as asked unless it is one of these: (a) a word in `QUESTION_WORDS`, except the direction words `reduce reduces improve improves better best good`; (b) a word in the new fixed list `GROUNDING_IGNORED` = `have has had having been being am will would shall should may might must here their them they it its we our you your i me my he she his her much many some each every all both either neither other such than then also very just between among about into via like`; (c) a token of one character. Stemming and every other part of the check are unchanged | These words frame or join the question; they are not the asked method, outcome or fact. Direction words and negations (`not`, `no`) stay checked, because "reduced" against a sentence saying "increased" is the error grounding exists to stop |
| D2 | The citation, number and output checks, `MAX_SYNTH_ATTEMPTS` (2), the model, the prompt and every budget are unchanged | One change at a time, so the next runs measure D1 alone |
| D3 | The live eval records, for each question held back by grounding, the question words the check named. The words reach the eval through a test-only build flag, `NEXT_PUBLIC_ANSWER_EVAL_HOOK=1`, built into `out-answers-eval/` like `out-fake-model/`. They are never saved in diagnostics or `localStorage`, and the deployed build (`out/`) leaves the hook out. They go into the gitignored results file and the `eval:answers` printout, not the committed summary, which stays free of question text (T-023) | Without the words, a fourth miss would again be a guess. The flag keeps the hook out of the site visitors use |
| D4 | The gate runs use `out-answers-eval/`. The thresholds are unchanged: two runs, each with at least 7 of 10 answered (DECISION-ISSUE019-FIX-20261209), every answer passing the checks, 0 unsupported claims in Max's review, and AC11 to AC14 | The eval build differs from `out/` only in the D3 hook |

## Consequences

- **Gets better:**
  - Claims can use ordinary English around the asked terms.
  - The next failure, if any, names its words.
- **Gets worse / trade-offs accepted:**
  - A claim may use a framing word ("studies", "models") or a function word that no cited sentence contains.
  - The number check still guards numbers, and Max's review of every answer (D4) guards meaning.
- **Effect on the ship threshold (SPEC-001 §6):** none. The M2 gate is rerun twice on the eval build.
- **Diagrams to refresh (`/archify`):** none.
- **Rollback:** revert the D1 change in `web/lib/answer/checks.ts`. The D3 hook is off unless its flag is set.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A claim using "have been", "studies" or "What's" (`s`) passes when its cited sentence has every content word of the question | `web/tests/answer/checks.test.ts`: SPEC-017 block |
| AC2 | A content word the cited sentence lacks still fails, and a direction word does too: question "Does X reduce Y?", claim "X reduces Y", sentence "X increased Y" → held back | Same block |
| AC3 | Every existing grounding test passes unchanged | `web/tests/answer/checks.test.ts` |
| AC4 | With the flag set, a held-back answer exposes the named words to the eval; without it, nothing is exposed, and diagnostics never hold them | `web/tests/answer-panel.test.ts`: SPEC-017 block |
| AC5 | `eval:answers` prints the words for each held-back question; the committed summary still holds no question text | `web/tests/evals/answer-steps.test.ts` |

## For a non-technical reader

Before an answer is shown, a check makes sure the answer only uses the question's key terms where the quoted research uses them too. The check was too strict: it also counted everyday words like "have" and "been". It held back answers that were otherwise supported, so the small model answered only 2 to 4 of 10 test questions.

This change makes the check look only at the words that carry meaning, including words like "reduce" and "not", which can flip a result. The test run will also record which words, if any, still block an answer. Nothing changes for visitors except that more checked answers get through.

## What I learned

`<Max: two or three sentences in your own words, after the gate runs.>`

## Out of scope

- Synonyms and abbreviations ("AUC" against "area under the curve"). If the D3 words show these behind the remaining misses, they need their own spec.
- A third attempt or a different model.
