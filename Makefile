# Progress records for this project. Run from this folder: make summary
# Use a project virtual environment with: make summary PY=.venv/bin/python
PY ?= python

.PHONY: traceability summary check-committed omop-file

traceability:  ## milestones x decision specs x tasks, red/yellow/green, into 00_PROJECT_STATUS/TRACEABILITY_MATRIX.html
	$(PY) scripts/traceability_matrix.py

summary: traceability  ## hub with a tab per progress record, into 00_PROJECT_STATUS/PROJECT_SUMMARY.html
	$(PY) scripts/project_summary.py

check-committed:  ## lint, type check, unit tests and pytest on exactly what's committed (HEAD), before a push
	bash scripts/check_committed.sh

omop-file:  ## MeSH-to-OMOP file into data/local/ (SPEC-026: local only, never committed); read-only role over the Unix socket
	OHDSI_DB_URL= PGDATABASE=ohdsi_learning PGUSER=omop_agent_ro $(PY) scripts/build_mesh_omop.py
