# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** M0 Foundation is signed off (Max, 2026-12-01), and M1 Live search is fully committed and waits for
Max's review: plan Tasks 4 to 11 passed their agent reviews, and Max's question set and 30 metric labels are committed.
The tracker is at 18.8% (9 of 48 points, 1 of 5 gates). CI is red at the browser tests on `6208fdb`; that failure is
fixed before the scoring run on Max's Mac and the M1 gate. See
[`PROJECT_STATUS_12032026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12032026.md).

![Vertical milestone line, 18.8% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 0%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12032026.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/` (ISSUE-001 to ISSUE-008 during M0, ISSUE-009 and ISSUE-010 in M1; ISSUE-001 and ISSUE-010 are resolved, the
other eight at `workaround`).
