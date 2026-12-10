# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and
metrics off. M0 Foundation and M1 Live search are signed off (Max, 2026-12-01 and 2026-12-04), and Max released the
site on 2026-12-06. Search passed its threshold (9 of 10 questions). The M1-metrics gate closed as not passed
(SPEC-013) and moved to M5 "Metrics (new approach)", so metrics stay off. M2 (cited answer in the browser) has its
model, Llama-3.2-3B (SPEC-014), and the answer panel and live answer eval are built. The eval answers 1 to 4 of 10
questions, and the two gate runs on 2026-12-10 answered 3 and 2 of 10, against 7 of 10 on both. The evidence holds
almost every word the grounding check misses (72 of 75), so the model's claims are the problem; SPEC-021 (`5acc0f6`), built
but not yet live-tested, drops ungrounded claims instead of holding back the whole answer. A push on 2026-12-09 deployed the
answer by mistake (ISSUE-020, resolved); `SHOW_ANSWER` (SPEC-019) now keeps it off, and the site deploys search only. The tracker is at 58.9% (33 of 56 points, 2 of 6
gates). See
[`PROJECT_STATUS_12102026.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12102026.md).

![Vertical milestone line, 58.9% complete overall, pointer at M2 Cited answer. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 18%; M3 Better ranking and concepts 0%; M4 Admin 0%; M5 Metrics 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12092026.png)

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
