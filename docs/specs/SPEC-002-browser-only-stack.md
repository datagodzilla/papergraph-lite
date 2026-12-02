# SPEC-002: A browser-only app on GitHub Pages, with the model in the visitor's browser
*Created: 2026-12-01 00:35 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-01)** |
| Changes | SPEC-000 rows B3, B4, B5, B7 and B8; the template's Python stack |
| Milestone | M0 |

## Context

Max wants a working research app that's free to host while PaperGraph's M4 continues. A web page can call
PubMed directly (SPEC-001 K3), so the app doesn't need a server. The template assumes a Python app with
three model agents, Ollama and synthetic data. A static site can't run that, so this spec lists every
template choice that changes.

## Options considered

| Choice | Picked | Not picked |
|---|---|---|
| Hosting | Static site on GitHub Pages | Hugging Face Docker Space (needs a paid plan to create); Render (its free 512 MB of memory is probably too small); Cloud Run (needs a billing account); ZeroGPU (Gradio only) |
| Answer model | In the visitor's browser (WebLLM) | The visitor's own API key (a paid model service); a ZeroGPU Space (5 GPU minutes a day on a free account) |
| Code | New repository with selected files | A fork, which would publish held-out answer keys |
| Visitor metrics | None | Anonymous counts, which would need a server and a privacy decision |

## Decisions

Max chose the approach in **D1, D2, D5, D6 and D9** in chat on 2026-11-30 and 2026-12-01. Their details,
and all of the other decisions, are proposals. None is accepted until Max accepts this spec.

| # | Decision | Why |
|---|---|---|
| D1 | **Static site.** A Next.js static export on GitHub Pages, from a new public repository, `papergraph-lite`. GitHub Actions runs CI/CD. Creating the repository, pushing and turning on deployment are separate steps for Max | Free to host, and no server to run |
| D2 | **Browser model.** WebLLM writes the answer after the visitor clicks. No paid API is used. Ollama is for development only, and the public build leaves it out (changes B5) | Free, with no daily limit and no keys |
| D3 | **One LangGraph.js graph** with fixed steps replaces the Python workflow and its planner and tool agents (changes B3). The query rules are code. The model only writes the answer | Keeps the OHDSI one-graph rule, and leaves no model choices before the results appear |
| D4 | **No person approves each live answer** (changes B3). Answers are opt-in, must pass every check, and carry a label and their sources. Max reviews the test answers before M2 is signed off | The visitor is the only reader, and the site has no server to send an answer to a reviewer |
| D5 | **Start with rules and PubMed's order.** MedCPT is an M3 experiment and becomes a switch only if it meets SPEC-001 §6 | Gets a working app sooner, and decides on MedCPT from results |
| D6 | **No visitor tracking.** LangSmith runs only in evals. `/admin` is built with each deploy and **is public**. Diagnostics stay in the browser | A static site can't keep a key or a page private |
| D7 | **Live public data.** The app uses live PubMed records and iCite counts. Tests and fixtures stay synthetic (changes B7). There's no vector store, because each search is small and lives in memory. This departs from the approved pgvector stack | Live search is what the app is for |
| D8 | **Dana replaces Thomas Riordan** (changes B8) | The subject is published papers, not a patient. PaperGraph made the same choice |
| D9 | **Selected reuse.** `docs/architecture/reuse_manifest.json` lists 65 committed PaperGraph files. Their copies in `reference/` are gitignored. Nothing from `evals/`, `data/` or `frontend/mock/` is copied | Reuses tested code without publishing held-out data |
| D10 | **Versions.** Start with Next.js 16.4.6 and PaperGraph's React, Tailwind and Playwright versions. Add `@langchain/langgraph` 1.7.5 and its required `@langchain/core` `<pin>`, `@mlc-ai/web-llm` 0.2.89, `vitest` 5.1.2 and `langsmith` 0.14.1 (evals only). For tests, add `jsdom` `<pin>` (to read XML) and `yaml` `<pin>` (to check the workflows). Add `@huggingface/transformers` 4.3.2 only for the M3 experiment. Pin the new packages exactly, use the lockfile, and pin GitHub Actions to full commit hashes: `<pin>` | These were the newest npm releases on 2026-12-01. They haven't been installed or tested together |
| D11 | **Network limits.** The site can reach NCBI, iCite, its own address and, once a feature needs them, the model hosts: `<pin>` in M2 and M3. The code and the content security policy use the same list | Limits where data can go |
| D12 | **Remove the template's Python app in M0:** the `papergraph_lite/` package, its five test files (`test_agents`, `test_graph`, `test_guards`, `test_orchestrator` and `test_tools`), the test helpers they use, `samples/`, `data/concepts.csv`, and the LangGraph and Ollama requirements. Also update `MULTI_AGENT_WORKFLOW.md`, the README and `CLAUDE.md`. Keep `tests/test_issue_log.py`. No test is removed before its code | The browser app doesn't use this code. The tests removed cover only the code removed with them. The ported guards and checks get their own tests first |
| D13 | **Budgets** are in SPEC-001 §5. `MAX_STEPS` and `MAX_REPLANS` go, because nothing plans or replans. `MAX_SYNTH_ATTEMPTS` (2) and `RECURSION_LIMIT` (30) stay (changes B4) | A fixed flow has no planning to limit |

## Consequences

- **Gets better:** no server or runtime keys, results that don't depend on a model, and a build that doesn't
  affect PaperGraph's.
- **Gets worse:** answers come from a small model and won't work on every device. The admin page is public.
  The checks have to be rewritten in TypeScript and kept in step with the Python versions.
- **Ship threshold:** new thresholds are in SPEC-001 §6. PaperGraph's scores don't apply here.
- **Diagrams to refresh:** replace the workflow figure in M0.
- **Rollback:** turn off the answer or MedCPT in the build settings, or deploy an earlier commit. Search
  doesn't depend on either one. If a static site doesn't work out, a server needs a new spec.

## Acceptance criteria → tests

SPEC-001 §8 covers this spec: AC1, AC2 and AC18 for hosting and the network, AC9 and AC11 to AC13 for the
guards, graph and model, AC10, AC14 and AC17 for diagnostics, evals and the admin page, and AC15 for MedCPT.
D12 is checked in M0: the issue-log test passes, and nothing still imports the removed package.

## For a non-technical reader

PaperGraph Lite will be a free website. It searches PubMed and shows what the abstracts say, with the source
sentence for every number. Visitors can ask a small AI model on their own device for a short answer. It's
shown only if it passes automatic checks, and no person reviews it. Search terms still go to the NIH's
PubMed service. The site doesn't track visitors. Its admin page will be public, so it will show only test
results and release history.

## What I learned

*For Max to fill in.*

## Out of scope

Creating or publishing the repository, the licence decisions for the repository and the OMOP file, and any
server or paid service.
