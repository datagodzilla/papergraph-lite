# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and
metrics off. M0 Foundation, M1 Live search, M2 Cited answer and M3 Better ranking and concepts are signed off (Max,
2026-12-01, 2026-12-04, 2026-12-11 and 2026-12-12), and Max released the site on 2026-12-06. The M1-metrics gate closed as not passed (SPEC-013) and moved
to M5 "Metrics (new approach)", so metrics stay off. The answer model, Llama-3.2-3B (SPEC-014), no longer writes
claims: it picks sentence IDs and the page quotes them (SPEC-023). Code filters what it can pick from: the query
keeps the question's topic phrases and background sentences are left out (SPEC-024). The gate runs answered 10 and 9
of 10, Max found 0 of 35 quotes unsupported, and AC11 to AC14 pass (SIGNOFF-M2-20261211). The answer stays off the
public site behind `SHOW_ANSWER` (SPEC-019) until its own decision. In M3, MedCPT ranked papers better (nDCG@10
+0.080) but took about 119 s for 50 papers against a 15 s limit, so it isn't shipped; the MeSH-to-OMOP file stays
local (SPEC-026). AC15 and AC16 pass (SIGNOFF-M3-20261212). SPEC-027 retried MedCPT on WebGPU in half precision and passed
(nDCG@10 +0.090, median 10.7 s for 50 papers; RESULT-SPEC027-MEDCPT-20261213), but the switch stays off until its
own shipping decision. The tracker is at 89.2% (66 of 74 points, 4 of 6 gates); M4 Admin is in progress (SPEC-029
accepted, Tasks 1 to 5 of 7 committed; the `/admin` page is deployed at `322dc14`). See
[`PROJECT_STATUS_12132026_1047.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12132026_1047.md).

![Vertical milestone line, 89.2% complete overall, pointer at M4 Admin. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 0%; M5 Metrics 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12132026_1047.png)

## Concepts (one Feynman paragraph per learning goal, in the owner's words)

## Architecture

See `docs/architecture/MULTI_AGENT_WORKFLOW.md`.

Since M0 (2026-12-01), it describes SPEC-002's browser-only design: a static Next.js site and one fixed
LangGraph.js graph. The template's Python app was removed. M0 has built only the site shell, the network
limits (`web/lib/config.ts`, `web/lib/net.ts`) and CI.

## Run, eval and deploy

See `README.md`.

## Learning log

Problems met while building are in `00_LOGS/`: 24 entries on 2026-12-12 (ISSUE-001 to ISSUE-008 during M0,
ISSUE-009 to ISSUE-016 in M1, ISSUE-017 to ISSUE-021 in M2 and ISSUE-022 to ISSUE-024 in M3). 11 are resolved and
13 are at `workaround`.
