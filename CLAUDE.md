# CLAUDE.md
*Created: 2026-12-01*

Rules for PaperGraph Lite, generated from the clinical AI cookiecutter template and updated for the
browser-only stack (SPEC-002). Parent
`CLAUDE.md` files (workspace and global rules) still apply.

## Current state (read first)

- **The project is concluded.** On 2026-12-19 Max closed release 1 as final (DECISION-CLOSE-RELEASE-1-20261219
  in `00_PROJECT_TRACKER/decisions.md`, commit `f8bdefc`). The live site is the finished product. Gates M0 to M4
  passed, and the final record is 92.6% (88 of 95 points). T-019 (the metrics gate, closed as not passed) and
  T-069 (parked MedCPT) stay as accepted residuals, and `SHOW_METRICS` and `SHOW_MEDCPT` stay `false`. **No build
  work is planned. Any change, including a dependency or security update, needs a new decision row from Max
  first.** The final status is `00_PROJECT_STATUS/PROJECT_STATUS_12192026_1309.md`.
- SPEC-002 decided the rules below: one fixed graph instead of three model agents, no human review of each live
  answer, no `MAX_STEPS` or `MAX_REPLANS`, a browser model instead of Ollama at runtime, live public data, and
  **Dana** as the case study. Task 3 updated them here (D12).
- **This repository is public.** Never copy anything from PaperGraph's `evals/`, `data/` or
  `frontend/mock/`, and never save abstracts, article text, keys, private email addresses or local paths here.
- `reference/` holds unchanged PaperGraph files and is gitignored. Read them, but don't edit or publish them.
  Move or port a file only when a task says to. `docs/architecture/reuse_manifest.json` says how each is used.
- **PaperGraph (`../04_PAPERGRAPH/`) is being built in another session.** Don't edit it or run its commands.
  Work only in this folder.
- Max runs every git command, creates the repository, pushes and turns on deployment. Each needs Max's approval.
  Agents don't run git.
- Never lower a threshold, or skip or weaken a test. Anything that costs money needs Max's approval first.

## Source of truth

`docs/specs/SPEC-001-project.md` and its decision specs (`SPEC-002+`, from `docs/specs/SPEC-NNN-decision.md`).
`docs/specs/SPEC-000-template-baseline.md` lists what the template decided before this project began; a
decision spec that names a baseline row overrides it.
Read `00_PROJECT_TRACKER/tasks.yaml` before any task. A change of model, data, tool, guardrail, budget or
deploy target needs a decision spec before code.

## How we work

- Spec first, then failing tests, then code. A task is done only with evidence: test output, eval result,
  git commit, or a decision Max (datagodzilla) stated.
- Mode: **build**. In learning mode, the owner answers each loop's comprehension check
  before Claude writes that phase's code (SPEC-001 §7).
- PM framework: **superpowers**.
- Issue log: any problem that takes more than one attempt to get past (error, failing test, environment
  trouble, surprising eval result) gets a file in `00_LOGS/`, opened at first sighting and closed with
  evidence, with its row in the index in `00_LOGS/README.md`. Use `/issue-log`; write the entry in the
  session that saw the problem, not through a subagent.
- End every loop by updating `00_PROJECT_STATUS/`, `00_DOCUMENTS/` and `00_PROJECT_TRACKER/` in one pass.

## Architecture rules (docs/architecture/MULTI_AGENT_WORKFLOW.md)

- One fixed LangGraph.js graph runs in the visitor's browser. The query rules, ranking and checks are code.
  The model (WebLLM) only picks which of the sentences chosen for it to quote, and the page shows them word for word
  (SPEC-023); it writes no text, has no tools and plans nothing.
- The site may reach only the addresses allowlisted in `web/lib/config.ts`, which the content security policy
  repeats. Any other address, web search, code execution or external service needs a decision spec and tests.
- Every claim cites sentence IDs produced in the same search, and the checks in `answer/checks.ts` verify them.
- No person approves each live answer (SPEC-002 D4). Answers are opt-in, must pass every check, and carry a
  label and their sources. Max reviews the test answers before M2 is signed off. Long-term memory stays **off**.
- Budgets (`MAX_SYNTH_ATTEMPTS`, `RECURSION_LIMIT` and the others in SPEC-001 §5) are set in
  `web/lib/config.ts` and change only by decision spec. `MAX_STEPS` and `MAX_REPLANS` no longer exist.

## House rules

- The app uses live public PubMed and iCite data. Tests and fixtures stay synthetic (SPEC-002 D7). Never MIMIC
  or other credentialed datasets, and never patient data.
- Public deploys ship only vocabularies whose licenses allow redistribution.
- Answers come from a model in the visitor's browser (WebLLM). Ollama is for development only and the public
  build leaves it out. No paid API, and no keys on the site.
- Examples follow **Dana**, a clinical data scientist reviewing evidence before planning a study (SPEC-002 D8).
- Integer `concept_id` values in SQL, with the concept name in a comment. Never invent concept IDs,
  versions or model names; placeholders are written `<pin>`.
- New `.md` files are named `<NAME>_mmddyyyy.md` with a `*Created:*` line; specs keep `SPEC-NNN-` names.
