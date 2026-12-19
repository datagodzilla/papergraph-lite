# PaperGraph Lite documentation
*Created: 2026-12-01*

How it works and what was learned (SPEC-001 §12).

**Bottom line:** PaperGraph Lite is concluded: on 2026-12-19 Max closed release 1 as final (DECISION-CLOSE-RELEASE-1-20261219), and the site live at https://datagodzilla.github.io/papergraph-lite/ is the finished product, with search and the cited answer on and
metrics off. M0 Foundation, M1 Live search, M2 Cited answer, M3 Better ranking and concepts and M4 Admin are signed off (Max,
2026-12-01, 2026-12-04, 2026-12-11, 2026-12-12 and 2026-12-13), and Max released the site on 2026-12-06. The M1-metrics gate closed as not passed (SPEC-013) and moved
to M5 "Metrics (new approach)", so metrics stay off. The answer model, Llama-3.2-3B (SPEC-014), no longer writes
claims: it picks sentence IDs and the page quotes them (SPEC-023). Code filters what it can pick from: the query
keeps the question's topic phrases and background sentences are left out (SPEC-024). The gate runs answered 10 and 9
of 10, Max found 0 of 35 quotes unsupported, and AC11 to AC14 pass (SIGNOFF-M2-20261211). The answer went on for the
public site on 2026-12-17 (DECISION-SHOW-ANSWER-ON-20261217, `608526a`): opt-in, the model downloads only after a click. In M3, MedCPT ranked papers better (nDCG@10
+0.080) but took about 119 s for 50 papers against a 15 s limit, so it isn't shipped; the MeSH-to-OMOP file stays
local (SPEC-026). AC15 and AC16 pass (SIGNOFF-M3-20261212). SPEC-027 retried MedCPT on WebGPU in half precision and passed
(nDCG@10 +0.090, median 10.7 s for 50 papers; RESULT-SPEC027-MEDCPT-20261213), but the switch stays off until its
own shipping decision. The tracker is at 92.6% (88 of 95 points, 5 of 6 gates); a new phase, "Site design (after the gates)", holds T-070 (SPEC-036) and T-071 (SPEC-037) as done work (DECISION-POST-GATE-SITE-PHASE-20261219), and the parked T-069 (5 points) keeps it below 100%. M4 Admin is signed off
(SIGNOFF-M4-20261213): the `/admin` page from committed results and the weekly search eval (SPEC-029). SPEC-030 is
signed off (SIGNOFF-SPEC-030-20261213): pages of 10, scroll buttons and example questions on the site, and the
answer's scores and a summary written by code in eval builds. T-053, the deferred-minor triage, is done (`73d2f07`, recorded in `e1effa9`), so M4 is complete. M5 first tried SPEC-031 (accepted 2026-12-14): code lists every number, the model labels
it and code checks every label. Its development runs reached at best precision 0.352 and recall 0.543, against a bar
of 0.97 and 0.75, so Max stopped it (DEV-STOP-SPEC-031-20261215) and accepted SPEC-033 (ACCEPT-SPEC-033-20261215):
one logistic regression per kind, trained in the repository, picks from code's candidates with no model at run time.
Plan Tasks 1 to 5 of 9 are committed (`656ab8e`, `6fed14e`, `c2cf8fa`, `8e913bb`, `7f7f68d`), through the picker and
the training script with its three held-out rotations. Its first scored held-out run missed the development bar in every rotation
(precision 1.000, 1.000 and 0.933; recall 0.345, 0.500 and 0.483), so Max stopped the plan before Task 6
(DEV-STOP-SPEC-033-20261216), and then closed the metrics gate as not passed (ACCEPT-SPEC-034-20261216). R4 isn't
delivered in this release, T-063 to T-067 are removed, the SPEC-033 code stays unwired, and two ways to reopen are parked
(ISSUE-032). The test-hook fix (T-068, `b43247c`) keeps the scripted test model out of the public build, and a check of the live site
found no test hooks (`c891c87`). Metrics stay off. One development paper's labels were later corrected from its abstract
(DECISION-DEV3-LABEL-FIX-20261216, `d01819f`); no recorded result changes. On 2026-12-17 Max kept M5 closed
(DECISION-M5-STAYS-CLOSED-20261217, `31f7eae`) and turned the cited answer on (`608526a`); a stale browser test failed the
first CI run, and its fix (`b1e59b8`, ISSUE-033) deployed the answer. On 2026-12-18 Max approved SPEC-036 (ACCEPT-SPEC-036-20261218), and `f8d88c3` gave the site the classic
theme design in light and dark: a new palette, bundled Geist fonts, a labelled Light/Dark switch, a "How it works" strip and
three columns on wide screens. Only the presentation changed. SPEC-035, shipping MedCPT ranking, is parked as T-069
(`a5f857c`). On 2026-12-19 Max approved SPEC-037 (ACCEPT-SPEC-037-20261219), and `d9656c2` added paper details (authors, volume, issue, pages, DOI, MeSH terms with major topics, Cite in AMA, APA and NLM, Copy PMID) and narrow-down filters (a year chart, study-type checkboxes with counts, "Hide retracted papers") from the PubMed record the site already fetches; the new fields are display only and never reach the model. At closure, the two open tasks stay as accepted residuals: T-019, the metrics gate closed as not passed, and T-069, parked MedCPT. So the final record is 92.6% (88 of 95 points, 51 of 53 tasks, 5 of 6 gates), and any later change, even a dependency or security update, needs a new decision first. The records are synced to `3446abe` with the closure decision. See the final status,
[`PROJECT_STATUS_12192026_1309.md`](../00_PROJECT_STATUS/PROJECT_STATUS_12192026_1309.md).

![Vertical milestone line, 92.6% complete overall, pointer at M5 Metrics. M0 Foundation 100%; M1 Live search 100%; M2 Cited answer 100%; M3 Better ranking and concepts 100%; M4 Admin 100%; M5 Metrics 78%; Site design 100%; Later Parked for a later date 0%.](../00_PROJECT_STATUS/00_IMAGES/milestones_12192026_1309.png)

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
