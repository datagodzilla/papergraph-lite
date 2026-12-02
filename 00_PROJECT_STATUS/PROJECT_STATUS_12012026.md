# PaperGraph Lite: Project Status
*Created: 2026-12-01 19:03 EST*

**Bottom line:** M0's three plan tasks are built and have passed their agent reviews. Work is stopped at the
**M0 gate** for Max's sign-off. Some checks haven't been run yet: the browser tests, the default (Turbopack)
build, and CI on GitHub. Nothing has been pushed or published. This file replaces the restart guide
(`RESTART_GUIDE_12012026.md`) as the current state.

## What M0 Built

| Plan task | Tracker | What exists now | Agent reviews |
|---|---|---|---|
| 1. Site shell and network limits | T-003 | `web/`: Next.js 16.4.6 static export under `/papergraph-lite/`, a CSP tag moved before anything loads, `allowedFetch` limited to NCBI and iCite, 16 unit tests and 5 browser tests | Passed after 1 fix round |
| 2. CI, with deployment off | T-004 | `.github/workflows/ci.yml`: `python` and `web` jobs, plus a deploy job that runs only on `main` with `PAGES_ENABLED`. Actions are pinned to commit hashes. 31 workflow tests | Passed after 1 fix round |
| 3. Remove the template's Python app | T-004 | The 21 files Max approved are deleted (APPROVAL-DELETE-20261201). `README.md`, `CLAUDE.md`, the workflow document, `data/`, `eval/` and `00_LOGS/` READMEs, and SPEC-001 §9's "Run locally" row follow SPEC-002 | Passed after 1 fix round |

## Evidence

| Check | Result | Run by |
|---|---|---|
| Unit tests (`npm --prefix web test`) | 47/47 | Controller, after Task 2's fix; Task 3 agent, after Task 3 |
| Typecheck and lint | Pass | Controller, after Task 2's fix |
| Webpack build, CSP move and `check:css` | Pass | Task 1 agent |
| Issue-log test (`.venv/bin/python -m pytest -q`) | 5 passed, Python 3.14.7 | Controller and Task 3 agent |
| Nothing imports the removed package | Only the project name in `pyproject.toml` | Task 3 agent and reviewer |
| Default build, 5 browser tests, page load after the CSP move | **Not checked** | Max's terminal |
| CI on GitHub, `actionlint`, pytest on Python 3.11 | **Not checked** | Needs a repository |

## Open Points for the M0 Gate

- **Package versions:** `@langchain/core` 1.5.1, `jsdom` 29.1.1, `yaml` 2.9.1, and `@types/node` `^22`. These
  are waiting for Max in `00_PROJECT_TRACKER/decisions.md`.
- **Test-first gaps:** these happened and can't be undone.
  - In Task 1, one test first failed with a `TypeError`, and one test passed on its stub.
  - In Task 2, the first failing run had 14 of 15 tests fail, and some checks never ran then.
  - The later fault checks are new checks. They don't replace the original failing runs.
- **`check:css`:** it can pass because Tailwind finds `h-64` in the check script itself.
- **`web/next-env.d.ts`:** it isn't in `.gitignore`.
- **`npm audit`:** 11 findings, one of them critical (`cross-spawn`, Windows only). Checked on 2026-12-01:
  they're all build-time tools, and none is in the built site. Max decided to apply `npm audit fix` after
  M0 sign-off (DECISION-AUDIT-20261201).
- **LangGraph and AC2:** the LangGraph packages may put the text `LANGSMITH` into the built site. Settle this
  before Task 9.
- **Deferred Minors:** 22 (11 in Task 1, 4 in Task 2, 7 in Task 3), listed in the build ledger.

## Issues

Eight entries in `00_LOGS/`, all at `workaround`. The newest, ISSUE-008: in the sandbox, `pip install` fails
pip's macOS certificate check, and `--use-deprecated=legacy-certs` works.

## Next Step

Max runs the M0 checks and signs off M0.G, or asks for changes. M1 (Task 4 onward) starts only after that.
