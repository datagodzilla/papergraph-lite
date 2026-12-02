# Project status

One file per session: `PROJECT_STATUS_<mmddyyyy>.md`, with a `*Created:*` line. Lead with the bottom line,
then evidence (tests, eval numbers and their source), blockers and the next step. Stakeholder summaries for
a non-technical reader go here too: `<PROJECT>_SUMMARY_NONTECHNICAL_<mmddyyyy>_<HHMM>.md`.

The summary hub `PROJECT_SUMMARY.html` and the traceability matrix are generated here. The hub's Build
workflow tab shows `workflow/PROJECT_WORKFLOW.html`, an Archify diagram built from
`workflow/project_workflow.json` (SPEC-001 §12); rebuild it whenever the build loop changes.
