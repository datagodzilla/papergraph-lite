# SPEC-001: Fixture Project
*Created: 2026-01-15 09:00 UTC*

| Field | Value |
|---|---|
| Project | `05_SAMPLE` (package `sample`) |
| Status | **accepted** (owner, 2026-01-15) (draft · accepted · in progress · learned · shipped · retired) |
| Owner | Owner |
| Related decisions | SPEC-002 (lookup), SPEC-003 (layout) |

## 7. The learning loop

M0 builds the foundation. M1 is the first slice.

## 8. Acceptance criteria → tests

| # | Loop | Criterion | Test |
|---|---|---|---|
| AC1 | M0 | The skeleton passes its own tests on this machine | `tests/` fast suite |
| AC2 | M0 | Sample JSON validates against the response schemas | `tests/test_contract.py` |
| AC4 | M1 | Loading a ten-record sample yields rows labelled by section | `tests/test_load.py` |

## 12. Living documents

| Document | Path |
|---|---|
| TRACEABILITY_MATRIX | `00_PROJECT_STATUS/TRACEABILITY_MATRIX.html` |
