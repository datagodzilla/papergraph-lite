# SPEC-008: Count "I", "our" and "us" as personal words in the scope guard
*Created: 2026-12-02 21:08 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-02)**. Max chose "I, our, us, not we" |
| Changes | SPEC-001 §5 (the scope rule's personal-word list); controller ruling R14; `web/lib/guards/scope.ts` |
| Milestone | M1 |

## Context

SPEC-001 §5 lets survival and prognosis questions through unless they hold a personal word: my, me, his, him,
her, hers, their, them, she, he, they or "the patient". Ruling R14 applies that test only to the words
"survival" and "prognosis". The list has no first-person "I", "our" or "us", so "What is our prognosis?" isn't
refused. "we" was considered and left out, because "What do we know about survival after CABG?" is ordinary
research phrasing.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Add "our" to the personal words.** It's case-insensitive, like the current list | "What is our prognosis?" asks about a person |
| D2 | **Add "us", lowercase only.** Upper-case "US" (United States) isn't personal | "Survival of US veterans" is a research question |
| D3 | **Add "I", upper case only,** except directly after type, phase, grade, stage or class (case-insensitive), where it's a Roman numeral | "survival in type I diabetes" and "phase I trial survival" stay in scope |
| D4 | **Don't add "we", "you" or "your"** | "What do we know…" and "Can you find…" are research phrasing |
| D5 | **The other rules don't change** | Only the list grows |

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC9 (extended) | These are refused: "What is our prognosis?", "Is survival likely for us?", "What survival can I expect?". These stay in scope: "Survival of US veterans with heart failure", "survival in type I diabetes", "phase I trial survival outcomes", "What do we know about survival after CABG?" and every existing in-scope case | `web/tests/guards/scope.test.ts` |

## For a non-technical reader

The app already refuses questions about a particular person's survival, such as "my" or "the patient's". It now
also refuses "our", "us" and "I" questions, without refusing ordinary research phrasing.

## What I learned

*For Max to fill in.*

## Amendment, 2026-12-02: fewer false refusals (Max)

Max chose "Tighten now" after the review found these refused in survival or prognosis questions: "Grade-I tumour
survival", "stage-I", "Types I and II diabetes survival", "NYHA I-II survival" and "survival with I-131". D3
changes. The other decisions stay.

| # | Decision |
|---|---|
| D3 (amended) | "I" counts as personal only when all of these hold: it's upper case; it's a whole word; it isn't joined to a hyphen, slash or digit on either side (so "I-131", "I/O" and "I-II" don't count); and it isn't directly after `type`, `types`, `phase`, `phases`, `grade`, `grades`, `stage`, `stages`, `class`, `classes` or `NYHA` (case-insensitive), joined by a space or a hyphen |

| # | Criterion | Test |
|---|---|---|
| AC9 (extended again) | Still in scope: "Grade-I tumour survival", "survival in stage-I disease", "Types I and II diabetes survival", "NYHA I-II survival", "survival with I-131 therapy" and "I/O survival analysis". Still refused: every refusal in the AC9 row above, plus "What survival should I expect after stage II surgery?" | `web/tests/guards/scope.test.ts` |

