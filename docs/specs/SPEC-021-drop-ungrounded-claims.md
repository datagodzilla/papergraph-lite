# SPEC-021: Drop Ungrounded Claims Instead of Holding Back the Whole Answer
*Created: 2026-12-10 00:25 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-10)**: "Accept, build it" (ACCEPT-SPEC-021-20261210) |
| Changes | How the grounding check acts on a failed claim (`web/lib/graph.ts` verify node), the answered outcome, the answer panel and the live eval record. The grounding rule, the other checks, the budgets and the gate stay as they are |
| Milestone | M2 |
| Issue | [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), row 21 |

## Context

The two M2 gate runs with SPEC-018 and SPEC-020 answered 3 of 10 and 2 of 10. The gate needs at least 7 of 10 in
each run (`answers-2026-12-10T05-09-43Z.json`, `answers-summary-2026-12-10T05-18-52Z.json`). Grounding held back
13 of the 15 answers that reached the checks. The evidence was not the problem: 72 of the 75 held-back words are in at
least one of the 8 sentences the model got (ISSUE-019 row 21).

The 3B model restates the question in a claim and cites a sentence that holds only part of it. This happens even
after the SPEC-020 retry names the right sentences. Today one such claim holds back the whole answer, including
claims that passed. Max chose "Drop ungrounded claims" (2026-12-10, about 00:24 EST).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Drop each claim that fails grounding and show the rest** (Max's choice) | No unsupported claim is shown. Small change. Uses the claims the model got right | The answer can be partial, and "answered" now includes partial answers |
| B. Extractive answer: the model only picks sentence IDs, and the page quotes them | Grounding cannot fail | The answer is no longer a written summary. Changes the SPEC-001 answer design |
| C. A larger browser model (8B) | May cite better | A 4 to 5 GB download; ISSUE-017 load failures; needs a new model trial |
| D. Loosen the grounding rule | — | Weakens a guardrail. Rejected |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Grounding is judged per claim.** After the citation check passes, every claim with a grounding gap (`groundingGaps`, unchanged) is dropped. The claims left go on to the number check and the output guard | Each shown claim still passes the same rule. One bad claim no longer hides the good ones |
| D2 | **A grounding retry happens only when no claim is left.** It uses the SPEC-020 retry lines for all gaps. If no claim is left after the last attempt, the outcome is `held_back` with check `grounding` and `missingWords`, as now | The retry stays for the case it can help. `MAX_SYNTH_ATTEMPTS` = 2, so there is never a third call |
| D3 | **The number check and the output guard see only the kept claims.** A dropped claim can't cause a number hold-back | Dropped text is never shown, so it has nothing to fail |
| D4 | **The citation check is unchanged and still covers every claim.** A bad or missing sentence ID in any claim fails the attempt, as now | Citation errors mean the model broke the format, not that one claim drifted |
| D5 | **The answered outcome records what was dropped:** `droppedClaims` (a count, 0 when none) and, when it is above 0, `missingWords` from the dropped claims. Both are in memory only. The answer-eval build exposes them as `data-dropped-claims` and `data-held-back-words` on the answer (the SPEC-017 D3 hook). The public build exposes neither | Max's review and the eval can see how partial each answer is |
| D6 | **The panel says when it left something out.** Under the answer, when `droppedClaims` > 0: `Left out 1 statement its sources did not support.` or `Left out N statements its sources did not support.` | The visitor knows the answer is partial, and why |
| D7 | **The live eval keeps the count.** `e2e/answers-live` records `droppedClaims` (and `missingWords`) for answered questions. `eval:answers` prints `dropped N` on each answered line and adds `answeredWithDrops` to `counts`. No question or claim text is added to the summary | The gate result shows how many answers are partial |
| D8 | **Nothing else changes:** the grounding rule, `groundingRetryLine` (SPEC-020), evidence selection (SPEC-018), the citation and number checks, the output guard, `MAX_SYNTH_ATTEMPTS`, `SHOW_ANSWER` (off, SPEC-019) and the gate (at least 7 of 10 in two runs, 0 unsupported claims in Max's review) | One change at a time |

## Consequences

- **Gets better:** answers that had one drifting claim are now shown, without that claim.
- **Gets worse / trade-offs accepted:**
  - An answer can be partial. It may drop the claim that answered the question most directly and keep a narrower one.
  - "Answered" now includes partial answers, so the gate count alone says less. D5 and D7 make the partial answers visible. Max's review of `eval/answer_review.json` is where "does this still answer the question" gets judged.
- **Effect on the ship threshold (SPEC-001 §6):** the thresholds are unchanged, but what counts as answered changes as described above. Max decides whether the review needs a rule for partial answers, for example a minimum of kept claims. That decision is not made here.
- **Rollback:** restore the whole-answer hold-back in the verify node. The record fields can stay.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A draft with one grounded and one ungrounded claim is answered with the grounded claim only, `droppedClaims` 1, that claim's `missingWords`, and one model call | `web/tests/graph.test.ts` |
| AC2 | When every claim fails grounding on the first attempt, the second call's prompt holds the SPEC-020 retry line. A second draft with one grounded claim is answered | `graph.test.ts` |
| AC3 | When every claim fails grounding on both attempts, the outcome is `held_back` / `grounding` with `missingWords`, and there is never a third call | `graph.test.ts` |
| AC4 | A dropped claim with a number its sentences lack does not cause a number hold-back. A kept claim with one still does, and its retry line names it by its place in the full draft (review fix) | `graph.test.ts`, `web/tests/answer/checks.test.ts` |
| AC5 | A bad sentence ID in any claim still fails the attempt as a citation problem, even when the other claims are grounded | `graph.test.ts` |
| AC6 | The panel shows the D6 line, singular and plural, only when `droppedClaims` > 0. The data attributes appear only in the answer-eval build | `web/tests/answer-panel.test.ts` |
| AC7 | The eval record keeps `droppedClaims` and `missingWords` for answered questions. The summary prints `dropped N` and counts `answeredWithDrops`, with no question or claim text added | `web/tests/evals/answer-steps.test.ts` (and the summary shape in `answers-guards.test.ts`) |

## For a Non-Technical Reader

The small model often writes four good sentences and one that goes beyond its sources. Until now, that one bad
sentence hid the whole answer. Now the app removes only that sentence, shows the rest with their sources, and says
how many it left out. The rule for what counts as supported is the same as before.

## What I Learned

*For Max to fill in.*

## Out of Scope

- Changing the grounding rule, the retry text, the number of attempts or the gate thresholds.
- A rule for how partial an answer may be. If Max wants one, it gets its own decision.
- Turning the answer on in the public build (SPEC-019).
