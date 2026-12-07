# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and
metrics off. M0 Foundation and M1 Live search are signed off (Max, 2026-12-01 and 2026-12-04), and Max released the
site on 2026-12-06. Search passed its threshold (9 of 10 questions). Metrics get their own M1-metrics gate: the
sample-size rule fixes are in (`6429b73`), and the frozen third test set waits for Max's labels. CI is green on
`6429b73`, the deployed version. The tracker is at 50.0% (27 of 54 points, 2 of 6 gates). See
[`PROJECT_STATUS_12062026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12062026.md).

![Vertical milestone line, 50.0% complete overall, pointer at M1 Live search. M0 Foundation 100%; M1 Live search 82%; M2 Cited answer 0%; M3 Better ranking and concepts 0%; M4 Admin 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12062026.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/`: 16 entries on 2026-12-06 (ISSUE-001 to ISSUE-008 during M0,
ISSUE-009 to ISSUE-016 in M1). 5 are resolved and 11 are at `workaround`.
