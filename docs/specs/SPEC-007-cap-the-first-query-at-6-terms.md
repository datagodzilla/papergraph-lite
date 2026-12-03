# SPEC-007: Cap the first PubMed query at 6 key terms
*Created: 2026-12-02 21:08 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-02)**. Max chose "Cap at 6 terms" from a count-only check (DECISION-COUNT-CHECK-20261202) |
| Changes | SPEC-001 §5 (the query rule) and AC3; plan Task 5's expected first queries; `web/lib/config.ts` (new budget `MAX_QUERY_TERMS`) |
| Milestone | M1, before the Step 5 labelled scoring |

## Context

Under SPEC-001 §5, the first query keeps every key term from the question, and each fallback drops one term from
the end, with at most `MAX_QUERY_TRIES` (3) tries. Max's 10 frozen M1 questions give first queries of 5 to 19
terms. A count-only live check on 2026-12-02 recorded the number of papers PubMed reported for each query, and
nothing else:

- Under the rule as written, Q01, Q03, Q05 and Q10 return **0** papers, and Q02 returns 1.
- That fails SPEC-001 §6's "all 10 questions return results".
- Under plan Step 5, a failed run would have retired the question set.

The same check, with the first query capped at N terms and then dropping one term per try as now:

| Cap | Questions with results | Smallest | Largest |
|---|---|---|---|
| 4 | 10 | 11 | 4,864 |
| **6** | **10** | **3** | **1,262** |
| 8 | 10 | 1 | 421 |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Cap the first query.** `buildQueries` keeps at most the first `MAX_QUERY_TERMS` = 6 key terms, in the question's order, after the existing normalisation and word removal | Every question returns results, and the counts stay mostly in the tens to hundreds |
| D2 | **Fallbacks are unchanged.** Each later query drops one more term from the end of the capped list. There are at most `MAX_QUERY_TRIES` queries, none is empty and none repeats | Keeps §5's fixed, explainable rule |
| D3 | **New budget.** `MAX_QUERY_TERMS = 6` goes in `web/lib/config.ts` with the other budgets, and changes only by decision spec | Same treatment as the other budgets |
| D4 | **The edited query is untouched.** A visitor's edited query is still sent exactly as written (Task 9), with no cap | The visitor chose it |
| D5 | **Max's questions stay frozen.** The questions in `eval/questions.json` don't change. Only the rule does, and it changed before any scored run | The count-only check showed counts only, never papers |

## Consequences

- **Gets better:** long questions return papers.
- **Gets worse:** terms after the sixth are ignored. For example, "type 2 diabetes" at the end of a long question
  can be cut to "type". PubMed's own term mapping (`querytranslation`) still applies to the terms that are kept.
- **Tests that change because the spec changed:** two of plan Task 5's expected first queries.
  - "machine learning 30 day readmission heart failure" (7 terms) becomes "machine learning 30 day readmission heart".
  - "sglt2 inhibitors heart failure hospitalization type 2 diabetes" (8 terms) becomes "sglt2 inhibitors heart failure hospitalization type".
  - The LACE example (6 terms) and every other case are unchanged.
- **Rollback:** set the cap to a large number by decision spec.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC3 (amended) | The first query has at most 6 key terms, in question order. The fallbacks drop one term from the end. There are at most 3 queries, none empty or repeated. An edited query is sent as written | `web/tests/pubmed/query.test.ts`, `web/tests/graph.test.ts` |

## For a non-technical reader

Long questions were turned into searches so specific that PubMed found nothing. The app now uses only the first
six important words of a question, which finds papers for all ten test questions.

## What I learned

*For Max to fill in.*
