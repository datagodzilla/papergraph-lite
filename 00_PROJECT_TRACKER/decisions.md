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
