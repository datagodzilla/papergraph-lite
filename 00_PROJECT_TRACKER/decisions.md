# Decision Log

*Created: 2026-12-01*

One line per decision, linking its spec (`docs/specs/SPEC-NNN-*.md`). Record gate sign-offs as
`### GATE-<id> signed off`, with date and evidence.

| Spec | Date | Decision |
|---|---|---|
| [SPEC-000](../docs/specs/SPEC-000-template-baseline.md) | 2026-12-01 (inherited) | Template baseline B1 to B10: issue log, spec and tests first, default architecture, budgets, models, memory, data rules, cast, living documents, mode |
| [SPEC-001](../docs/specs/SPEC-001-project.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPECS-20261201):** project spec (R1 to R24, AC1 to AC18) |
| [SPEC-002](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPECS-20261201):** browser-only stack (D1 to D13) |
| Chat | 2026-11-30 and 2026-12-01 | Max chose live PubMed, a browser-only site, a public repository with GitHub Actions and WebLLM (option A). Max then said to "go with the recommended options" and build the repository from `_TEMPLATE` with the available code and spec. This didn't accept SPEC-001 or SPEC-002, which were written afterwards |
| [M0 and M1 plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) | 2026-12-01 | **Approved by Max (APPROVAL-PLAN-20261201):** 11 tasks, built with superpowers:subagent-driven-development: one agent per task, tests first, and a review after each task. Work only in this folder, and agents don't run git. Max gets the exact commands for anything the sandbox blocks, and sees the exact list before any template files are deleted. Stop at the M0 gate for Max's sign-off |
| Chat | 2026-12-01 | Max ended the December 5 pause for Lite, so the build starts now |
| [SPEC-002 D10](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Waiting for Max:** pins for the three D10 `<pin>` packages, from what npm reported on 2026-12-01: `@langchain/core` 1.5.1 (the latest; `@langchain/langgraph` 1.7.5 needs `^1.3.4`; Node 20 or later), `jsdom` 29.1.1 (the newest release whose engines field, `^20.19.0 \|\| ^22.13.0 \|\| >=24`, fits Node 22.19; 30.1.x and 31.x need Node 22.22.2 or later; `vitest` 5.1.2 treats jsdom as an optional `*` peer), `yaml` 2.9.1 (the latest; Node 14.6 or later). Also: `@types/node` moved from `^20` to `^22` because `vitest` 5.1.2 needs `^22 \|\| >=24`. Installed together on Node 22.19 with 6 unit tests passing, but not checked on CI's Node version |
| [SPEC-002 D12](../docs/specs/SPEC-002-browser-only-stack.md) | 2026-12-01 | **Approved by Max (APPROVAL-DELETE-20261201):** "Yes, delete the 21 files and update both READMEs." The 21 files: `papergraph_lite/` (`__init__.py`, `agents.py`, `config.py`, `graph.py`, `guards.py`, `llm.py`, `memory.py`, `observability.py`, `orchestrator.py`, `tools.py`); `tests/` (`test_agents.py`, `test_graph.py`, `test_guards.py`, `test_orchestrator.py`, `test_tools.py`, `conftest.py`, `fakes.py`); `samples/thomas_riordan_endocrinology_2018.txt`; `data/concepts.csv`; `requirements-graph.txt`; `requirements-llm.txt`. Max also approved replacing the template text in `eval/README.md` and `00_LOGS/README.md`, which the plan didn't list |
| Chat | 2026-12-01 | **Max (DECISION-AUDIT-20261201):** "Apply it after M0 sign-off." Run `npm audit fix` (no `--force`) in `web/` after M0.G is signed off, as its own step, then rerun the checks. `npm audit` on 2026-12-01 found 11 issues: 1 critical (`cross-spawn` 7.0.6, Windows only) and 10 moderate (`minimatch` and the packages that bring it in). All are build-time tools, and none appears in the built site. The dry run changes 38 lockfile versions, `next` and `react` not among them |
| Chat | 2026-12-01 | **Max (DECISION-HUB-20261201):** "Port the summary generator to _TEMPLATE after M0 sign-off." Move PaperGraph's summary-hub generator (`scripts/project_summary.py`, template row V2-1) into `60_MINUTE_PROJECTS/_TEMPLATE/`, then use it here to make `00_PROJECT_STATUS/PROJECT_SUMMARY.html`. This is outside this folder, so it's its own task after M0.G and after the `npm audit fix`. PaperGraph is only read: its files aren't edited and its commands aren't run. Until then, a hand-made, private summary page stands in |
| Chat | 2026-12-01 | **Max (DECISION-HUB-SCOPE-20261201):** the move to `_TEMPLATE` covers template row V2-1 plus a Makefile with `summary` and `traceability` targets: `project_summary.py`, `traceability_matrix.py`, their tests and `markdown-it-py`. V2-2's `test`/`eval` targets, V2-4 and V2-12 (the Archify workflow page) are left out, so the build-workflow tab shows MISSING. Order: the move first, then M1 Task 4 |
| [SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md) | 2026-12-01 | **Accepted by Max (APPROVAL-SPEC003-20261201):** "SPEC-003 accepted." The summary hub generator moves to `_TEMPLATE` (V2-1 + Makefile), ported with D2's four changes, and Lite adopts it from there |
| [SPEC-004](../docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) | 2026-12-01 | **Accepted by Max (ACCEPT-SPEC-004-20261201):** every E-utilities request sends `tool=papergraph-lite` and never `email` or `api_key` (D1). A data-notice footer with NLM's attribution and NCBI's policies link appears on every page (D2). Adds R25 and AC19 to AC21, built in plan Tasks 6 and 10. Max confirmed it to the build session in his own words: "Yes, I accepted SPEC-004" |
| [SPEC-003](../docs/specs/SPEC-003-summary-hub-from-template.md) D2(c) | 2026-12-01 | **Max (APPROVAL-SPEC003-RULES-20261201):** accepted three rules added to SPEC-003: (1) SPEC-000, the template baseline, isn't listed as a decision spec; (2) "ACx to ACy" counts as every AC in the range, with a cap; (3) a `Loop` cell of `1` matches phase `M1` or `L1`. All three are in `scripts/traceability_matrix.py`, with tests |
| [Repository licence brief](../docs/briefs/REPO_LICENCE_BRIEF_12012026.md) | 2026-12-01 | **Max (DECISION-LICENCE-20261201):** the repository is licensed under **Apache-2.0**, with `datagodzilla` as the copyright holder. This settles SPEC-001 §10 open question 3, following the brief's recommendation. One licence covers the whole repository, with no separate docs licence. `NOTICE` carries NLM's attribution and the NCBI disclaimer link for live PubMed data (SPEC-004 D2). Evidence: commit `6fbe7f5` ("chore: add Apache-2.0 licence and NOTICE"), which Max made, and his request to record it here. The OMOP file's licence (T-031, M3) is a separate decision and still open |

### GATE-M0 signed off

**2026-12-01 19:53 EST, by Max:** "M0.G signed off." Evidence at sign-off:
- All three plan tasks passed their agent reviews, each after one fix round.
- Unit tests 47/47, typecheck and lint, run by Claude in the sandbox.
- Webpack build, CSP move and `check:css`, run by the Task 1 agent.
- Issue-log test 5/5 in the project's `.venv`.
- `web/test-results/.last-run.json` read `"status": "passed"` at 19:34. Max's own check output wasn't pasted to Claude.

Still open after sign-off (the sign-off doesn't answer these):
- the SPEC-002 D10 package pins
- the test-first gaps in Tasks 1 and 2
- `check:css`
- `web/next-env.d.ts` in `.gitignore`
- LangGraph and the AC2 `LANGSMITH` scan, before Task 9

CI hasn't run on GitHub.
