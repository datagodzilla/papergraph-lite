# SPEC-NNN: <Decision title, stated as the outcome, e.g. "Free local inference with Ollama">
*Created: YYYY-MM-DD HH:MM TZ*

| Field | Value |
|---|---|
| Status | proposed · accepted (Max, YYYY-MM-DD) · superseded by SPEC-XXX |
| Changes | SPEC-001 §<section(s)> (and SPEC-XXX if it replaces an earlier decision) |
| Loop | <which learning loop raised it> |

> **How to use this template.** One decision spec per change of direction after SPEC-001:
> a new model, data source, guardrail or deploy target. Run `/grillme` first and record its key
> questions below. Then write the failing tests from the acceptance criteria, then implement.
> `/doc-writer` adds the decision to `00_PROJECT_TRACKER/decisions.md`, and
> `/stakeholder-summary-nontechnical` explains it to the stakeholder. Aim for one page.

## Context

<Two to four sentences: what is true now, what changed or what problem showed up, and why
it needs a decision. Link evidence: an eval result, a failing test, a cost, a constraint.>

## Grilled (`/grillme`)

| Question | My answer |
|---|---|
| <the hardest question it asked> | <answer in my own words> |
| <…> | |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. <…> | | |
| B. <…> | | |
| C. Do nothing | | |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | <what we will do, specific enough to implement> | <the reason, tied to the context> |
| D2 | | |

## Consequences

- **Gets better:** <…>
- **Gets worse / trade-offs accepted:** <…>
- **Effect on the ship threshold (SPEC-001 §6):** <re-run eval? expected change?>
- **Diagrams to refresh (`/archify`):** <ERD / flow, or "none">
- **Rollback:** <how to undo it, e.g. an env var or a revert>

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | <observable behavior after the change> | `tests/test_<x>.py::test_<y>` |
| AC2 | <the failure path is safe> | `…` |

## For a non-technical reader

<Three to five plain sentences for the SPEC-001 §2 stakeholder: what we decided, why, what it
gains or costs them (time, money, risk, trust), and anything they need to decide or provide.
`/stakeholder-summary-nontechnical` builds the next stakeholder summary from this section.>

## What I learned

<Two or three sentences in Max's own words: the concept this decision taught, and what to
remember next time. Copied into the learning log in SPEC-001 §10.>

## Out of scope

<What this decision deliberately does not cover, and where it will be handled, e.g. "SPEC-NNN+1".>
