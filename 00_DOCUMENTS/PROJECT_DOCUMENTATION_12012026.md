# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and
metrics off. M0 Foundation and M1 Live search are signed off (Max, 2026-12-01 and 2026-12-04), and Max released the
site on 2026-12-06. Search passed its threshold (9 of 10 questions). The M1-metrics gate failed on the third fresh
set (precision 0.897, recall 0.603 against 0.95 and 0.70), so Max parked it and metrics stay off. Max approved the
M2 build plan (cited answer in the browser) on 2026-12-08; no M2 code yet. The tracker is at 55.4% (31 of 56
points, 2 of 6 gates). See [`PROJECT_STATUS_12082026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12082026.md).

![Vertical milestone line, 55.4% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 92%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12082026.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/`: 16 entries on 2026-12-08 (ISSUE-001 to ISSUE-008 during M0,
ISSUE-009 to ISSUE-016 in M1). 5 are resolved and 11 are at `workaround`.
