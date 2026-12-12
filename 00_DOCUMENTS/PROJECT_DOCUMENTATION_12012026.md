# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and
metrics off. M0 Foundation, M1 Live search and M2 Cited answer are signed off (Max, 2026-12-01, 2026-12-04 and
2026-12-11), and Max released the site on 2026-12-06. The M1-metrics gate closed as not passed (SPEC-013) and moved
to M5 "Metrics (new approach)", so metrics stay off. The answer model, Llama-3.2-3B (SPEC-014), no longer writes
claims: it picks sentence IDs and the page quotes them (SPEC-023). Code filters what it can pick from: the query
keeps the question's topic phrases and background sentences are left out (SPEC-024). The gate runs answered 10 and 9
of 10, Max found 0 of 35 quotes unsupported, and AC11 to AC14 pass (SIGNOFF-M2-20261211). The answer stays off the
public site behind `SHOW_ANSWER` (SPEC-019) until its own decision. The tracker is at 64.3% (36 of 56 points, 3 of 6
gates). See
[`PROJECT_STATUS_12112026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12112026.md).

![Vertical milestone line, 64.3% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 45%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12112026.png)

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
