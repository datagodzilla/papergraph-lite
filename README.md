# PaperGraph Lite

PaperGraph Lite is a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.

> Research tool, not for patient care. Don't enter patient information.

## Status

**M0 Tasks 1 to 3 are built; the work stops at the M0 gate for Max's sign-off.** SPEC-001 and SPEC-002 are
accepted. The app is a Next.js static site in `web/`, with CI in `.github/workflows/ci.yml`. The template's
Python app is gone (SPEC-002 D12). Nothing is deployed yet: Max creates the repository and turns on deployment.

| Read | For |
|---|---|
| `docs/specs/SPEC-000-template-baseline.md` | What the template decided before this project began |
| `docs/specs/SPEC-001-project.md` | What the app does, its tests, thresholds and milestones |
| `docs/specs/SPEC-002-browser-only-stack.md` | The browser-only design, and the template choices it changes |
| `docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md` | The build plan for M0 and M1, and an outline of M2 to M4 |
| `00_PROJECT_STATUS/RESTART_GUIDE_12012026.md` | **Start here when you come back to the project** |
| `docs/architecture/reuse_manifest.json` | The PaperGraph files to reuse, and how |
| `docs/architecture/MULTI_AGENT_WORKFLOW.md` | The one fixed graph that runs in the browser |
| `00_PROJECT_TRACKER/tasks.yaml` | Tasks with evidence |
| `CLAUDE.md` | Rules for working on this project |

## Run locally

From the project root. Node 22 is what CI uses.

```bash
npm --prefix web ci                       # install from the lockfile
npm --prefix web run dev                  # dev server
npm --prefix web test                     # unit tests (Vitest), no network
npm --prefix web run typecheck
npm --prefix web run lint
NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm --prefix web run build   # static export, as CI builds it
npm --prefix web run check:css            # after a build: confirms Tailwind compiled
npm --prefix web run test:install         # once: installs Chromium for Playwright
npm --prefix web run e2e                  # browser tests, with every outside service faked
```

The Python test covers only the issue log in `00_LOGS/` (CI uses Python 3.11):

```bash
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

On Apple Silicon with an Intel Homebrew shell, prefix commands with `arch -arm64`.

## Layout

| Path | Holds |
|---|---|
| `web/` | The Next.js static site: `app/`, `components/`, `lib/` (including `config.ts`), unit tests in `tests/`, browser tests in `e2e/`, and build scripts |
| `.github/workflows/ci.yml` | Checks, the Pages build, and a deploy job that stays off until Max enables it |
| `tests/` | The Python issue-log test |
| `docs/` | Specs, architecture and the build plan |
| `eval/`, `data/` | Gold sets and small synthetic test inputs; only README files so far |
| `00_LOGS/` | The issue log |
| `reference/` | Unchanged PaperGraph files. Gitignored and read-only |
