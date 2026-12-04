# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** M0 Foundation is signed off (Max, 2026-12-01). In M1 Live search, search passed its threshold (9 of
10 questions) and the metric gate failed on its frozen test set (precision 0.943, recall 0.651). Under SPEC-011, search
ships with metrics off and metrics get their own M1-metrics gate on a third set Max labels. T-010, T-014, T-015, T-016 and T-018 are done, and CI
is green on `c3fc2b7`; the M1 gate waits on Max's review and sign-off. The tracker is at 42.6% (23 of 54 points, 1 of 6 gates). See
[`PROJECT_STATUS_12042026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12042026.md).

![Vertical milestone line, 42.6% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 64%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12042026_0925.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/`: 15 entries on 2026-12-04 (ISSUE-001 to ISSUE-008 during M0,
ISSUE-009 to ISSUE-015 in M1). 5 are resolved and 10 are at `workaround`.
