# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** M0 Foundation is signed off (Max, 2026-12-01), and M1 Live search is the current milestone. The
tracker is at 18.8% (9 of 48 points, 1 of 5 gates). See
[`PROJECT_STATUS_12012026_2013.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12012026_2013.md).

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12012026.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/` (ISSUE-001 to ISSUE-008 during M0, ISSUE-009 in M1; all at `workaround`).
