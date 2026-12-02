# SPEC-000: Template baseline (what this project starts with already decided)
*Created: 2026-12-01*

| Field | Value |
|---|---|
| Status | inherited from the clinical AI cookiecutter template on 2026-12-01; not a decision made in this project |
| Changes | Nothing. SPEC-001 builds on it; a decision spec (SPEC-002+) overrides one row at a time |
| Source | `60_MINUTE_PROJECTS/_TEMPLATE/README.md` (the *What you get* and *Planned additions* tables) |

> **How to read this file.** PaperGraph Lite was generated from a template, so some choices
> were made before its first line of code. Each row below is one of them: what was pre-decided, where it
> lives in this folder, and the project where it was first decided. Nobody chose these for this project; they
> are its starting conditions. Don't edit a row. To change one, write a decision spec from
> `SPEC-NNN-decision.md` that names the row (for example "Changes: SPEC-000 B1") and record it in
> `00_PROJECT_TRACKER/decisions.md`. A project that is content with a row does nothing.

## Baseline

| # | Pre-decided | Where it lives here | First decided in |
|---|---|---|---|
| B1 | **Issue log.** Every development problem that takes more than one attempt gets one file in `00_LOGS/`, with fixed frontmatter and nine sections in study order (Symptom, Predict First, Explanation, Approach, Root Cause, Reasoning, Resolution, Verification, Takeaways); status `open`, `workaround` or `resolved`, closed only with evidence. Each entry records the milestone and the `workflow_step` where the problem was identified. Entries are written with the `/issue-log` command by the session that saw the problem, never by a subagent. The log is local; GitHub Issues would need a remote and a decision spec. | `00_LOGS/README.md`, `00_LOGS/ISSUE_TEMPLATE_<mmddyyyy>.md`, `.claude/commands/issue-log.md`, `tests/test_issue_log.py`, `CLAUDE.md`, SPEC-001 §11 to §13 | PaperGraph SPEC-016 (accepted 2026-11-13), template row V2-8 |
| B2 | **Spec first, tests first, evidence only.** No code before SPEC-001 is written; each acceptance criterion gets a failing test before its code; a task is done only with test output, an eval result, a commit or a decision the owner stated. | `CLAUDE.md`, SPEC-001 §8, §12 and §13, `00_PROJECT_TRACKER/tasks.yaml` | Template v1 (2026-11-10) |
| B3 | **Default architecture.** One workflow with a code orchestrator: three model agents (planner, tool agent, synthesis) propose and code validates; input, scope and output guards; citation check; human review before anything leaves. | `docs/architecture/MULTI_AGENT_WORKFLOW.md`, the `papergraph_lite/` package, SPEC-001 §4 and §5 | Template v1 |
| B4 | **Budgets and tool allowlist.** `MAX_STEPS` 4, `MAX_REPLANS` 1, `MAX_SYNTH_ATTEMPTS` 2, `RECURSION_LIMIT` 30; tools run only from the allowlist; no web search, browser, code execution or external service. | `papergraph_lite/config.py`, `tests/` | Template v1 |
| B5 | **Models and cost.** Generation on Ollama `qwen3:8b`, embeddings `nomic-embed-text`, judge `gemma3:12b`; no paid API at runtime. | `papergraph_lite/config.py`, SPEC-001 §4 and §9 | Template v1 (your answers to the cookiecutter prompts) |
| B6 | **Long-term memory is off.** When on, it stores human-approved reports only. | `papergraph_lite/config.py`, `memory.py` | Template v1 (prompt answer) |
| B7 | **Data.** Synthetic data only; never MIMIC or another credentialed dataset in code, prompts, examples or tests; public deploys ship only vocabularies whose licences allow it; integer `concept_id` values, never invented. | `CLAUDE.md` house rules, SPEC-001 §3, `data/README.md` | Template v1 |
| B8 | **Scenario cast.** Examples follow Thomas Riordan (diabetes mellitus), with Mayo Clinic as data partner, AstraZeneca as sponsor and ClinicalAI as SME. | `CLAUDE.md`, SPEC-001 §2, `samples/` | Template v1 (prompt answers) |
| B9 | **Living documents and naming.** Status, documentation and tracker are updated in one pass at the end of every loop; one line per decision in `decisions.md`; new `.md` files are named `<NAME>_mmddyyyy.md` with a `*Created:*` line, except tool-fixed names. Every summary-hub tab, including the Build workflow page, has a named source and producer in SPEC-001 §12, so no tab can sit empty unnoticed. | `00_PROJECT_STATUS/`, `00_DOCUMENTS/`, `00_PROJECT_TRACKER/`, SPEC-001 §12 | Template v1; hub and Build workflow rows from PaperGraph SPEC-022 (2026-11-14) |
| B10 | **Mode and PM framework.** Mode **build**, PM framework **superpowers**; one framework per project. | `CLAUDE.md`, SPEC-001 header | Template v1 (prompt answers) |

## What this file is not

- **Not the project spec.** What PaperGraph Lite is for, its data, its evaluation and its
  loops are in `SPEC-001-project.md`, which you write.
- **Not a record of this project's decisions.** Those are SPEC-002 onwards, one spec per change of direction.
- **Not complete for every project.** Stack, layout, front end and hosting are settled at kick-off (topics D-A
  to D-K in `60_MINUTE_PROJECTS/_KICKOFF_TEMPLATE/README.md`) and become this project's first decision specs.

## Keeping it honest

A row is true only while the files in its "Where it lives here" column say the same thing. When a decision
spec overrides a row, that spec is the source of truth and this file stays as the record of where the project
started.
