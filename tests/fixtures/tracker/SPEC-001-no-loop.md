# SPEC-001: Fixture Project Without a Loop Column
*Created: 2026-01-15 09:00 UTC*

| Field | Value |
|---|---|
| Status | **accepted** (owner, 2026-01-15) |

## 8. Acceptance criteria → tests

| # | Req. | Criterion | Test |
|---|---|---|---|
| AC1 | R1 | The site builds and opens under its path | `build`; `e2e/static` |
| AC2 | R2, R3 | The built site has no keys | `tests/allowlist` |
| AC3 | R4 | The first rule keeps three terms | `tests/query` |
| AC4 | R5 | Parsing keeps records with missing parts | `tests/parse` |
| AC5 | R6 | The client stays within its request limit | `tests/client` |
| AC6 | R7 | Highlights mark only exact text | `tests/highlight` |
| AC7 | R8 | Every value has its source sentence | `tests/metrics` |

## 12. Living documents

| Document | Path |
|---|---|
| TRACEABILITY_MATRIX | `00_PROJECT_STATUS/TRACEABILITY_MATRIX.html` |
