# SPEC-016: A fixed message when the abstracts don't answer the question
*Created: 2026-12-09 08:37 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: chose "Not enough evidence in these abstracts to answer." and the SPEC-016 route (ACCEPT-SPEC-016-20261209) |
| Changes | SPEC-001 §5 (fixed messages: one added) |
| Milestone | M2 (Task 5, the answer screen; T-022) |

## Context

`runAnswer` ends with `not_enough_evidence` when no evidence survives selection, or when the model says the
sentences don't answer the question. SPEC-001 §5 fixes the visitor-facing text for held-back answers (`Answer held
back: …`) and model trouble (`No answer this time.`), but none for this outcome. Messages must be fixed text, never
built from model output (R14), so the Task 5 implementer stopped rather than invent one (2026-12-09).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. "Not enough evidence in these abstracts to answer." | Says the search worked and the abstracts don't settle it | One more fixed message |
| B. "These abstracts don't answer this question." | Shorter | Reads as a firmer judgement than the check makes |
| C. Reuse "No answer this time." | No new text | A visitor, and Max's M2 review, can't tell "no evidence" from "the model failed" |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The outcome `not_enough_evidence` shows exactly `Not enough evidence in these abstracts to answer.` and no claim text. The search results stay (R20) | Max's choice; keeps a safe decline distinct from a failure |

## Consequences

- **Gets better:** a decline reads as an honest answer about the evidence, not an error.
- **Gets worse / trade-offs accepted:** none beyond one more fixed string.
- **Effect on the ship threshold (SPEC-001 §6):** none. A `not_enough_evidence` question still counts as not answered for "at least 7 of 10".
- **Diagrams to refresh:** none.
- **Rollback:** a new decision spec changes the text.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | A `not_enough_evidence` outcome shows exactly the D1 text, no claim text, and the results stay | `web/tests/answer-panel.test.ts` (Task 5) |

## For a non-technical reader

When the abstracts found don't contain an answer, the site now says so plainly: "Not enough evidence in these
abstracts to answer." This is different from the message shown when the AI model itself fails.

## What I learned

`<Max writes two or three sentences here.>`

## Out of scope

- Any other message text (SPEC-001 §5 keeps the rest).
