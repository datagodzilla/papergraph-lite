# PaperGraph Lite

PaperGraph Lite is a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model in the visitor's browser.

> Research tool, not for patient care. Don't enter patient information.

## Status

**PaperGraph Lite is live at https://datagodzilla.github.io/papergraph-lite/, with search on and metrics off.
M0 Foundation, M1 Live search, M2 Cited answer, M3 Better ranking and concepts and M4 Admin are signed off (Max,
2026-12-01, 2026-12-04, 2026-12-11, 2026-12-12 and 2026-12-13), and
Max released the site on 2026-12-06. The M1-metrics gate closed as not passed (SPEC-013) and moved to M5 "Metrics
(new approach)", so metrics stay off. M2 passed with an extractive answer (SPEC-023: the model picks sentences, the
page quotes them) and code filters before the pick (SPEC-024: the query keeps the question's topic phrases, and
background sentences are left out). The gate runs answered 10 and 9 of 10, Max found 0 of 35 quotes unsupported, and
AC11 to AC14 pass (SIGNOFF-M2-20261211). The answer stays off the public site behind `SHOW_ANSWER` (SPEC-019) until
its own decision. M3 tested MedCPT ranking: better order (nDCG@10 +0.080) but about 119 s for 50 papers against a
15 s limit, so the switch isn't shipped (`SHOW_MEDCPT` stays off). The MeSH-to-OMOP file is built only to the
gitignored `data/local/` and never published (SPEC-026). AC15 and AC16 pass (SIGNOFF-M3-20261212). SPEC-027 retried MedCPT on WebGPU in half precision and passed
(nDCG@10 +0.090, median 10.7 s for 50 papers; RESULT-SPEC027-MEDCPT-20261213), but the switch stays off until its own
shipping decision.** The tracker is at 97.4% (75 of 77 points, 5 of 6 gates). M4 Admin is signed off (SIGNOFF-M4-20261213): the `/admin` page, built from committed results, and the weekly search eval (SPEC-029). SPEC-030 is signed off too (SIGNOFF-SPEC-030-20261213): results in pages of 10, scroll buttons, three example questions, and, in eval builds only, the answer's scores and a summary written by code. T-053, the deferred-minor triage, is done (`73d2f07`, recorded in `e1effa9`), so M4 is complete. Left: M5 metrics. SPEC-001 to SPEC-016 and SPEC-018 to SPEC-030 are accepted (SPEC-022 was
reverted); SPEC-017 is closed (CLOSE-SPEC-017-20261213). The app is a Next.js static site in `web/`,
with CI in `.github/workflows/ci.yml` on GitHub. Pushes to `main` deploy once their checks pass, when the
`PAGES_ENABLED` repository variable is on. Run `make check-committed` before every push. Current status:
`00_PROJECT_STATUS/PROJECT_STATUS_12132026_1841.md`.

| Read | For |
|---|---|
| `docs/specs/SPEC-000-template-baseline.md` | What the template decided before this project began |
| `docs/specs/SPEC-001-project.md` | What the app does, its tests, thresholds and milestones |
| `docs/specs/SPEC-002-browser-only-stack.md` | The browser-only design, and the template choices it changes |
| `docs/specs/SPEC-003-summary-hub-from-template.md` | The summary hub and traceability matrix, from `_TEMPLATE` |
| `docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md` | The NCBI tool name and the data notice on every page |
| `docs/specs/SPEC-005-pubmed-request-timeout-and-backoff.md` | The request time limit and the retry backoff |
| `docs/specs/SPEC-006-no-langsmith-client-in-the-site.md` | LangSmith in the site's bundle, and the key scan (amended: option B) |
| `docs/specs/SPEC-007-cap-the-first-query-at-6-terms.md` | The 6-term cap on the first PubMed query |
| `docs/specs/SPEC-008-more-personal-words-in-the-scope-guard.md` | More personal words in the scope guard |
| `docs/specs/SPEC-009-hub-shows-points-per-milestone.md` | Points per milestone in the summary hub |
| `docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md` | The metric gate scored on a fresh, frozen test set |
| `docs/specs/SPEC-011-publish-search-with-metrics-off.md` | Search published with metrics off; metrics get their own gate |
| `docs/specs/SPEC-012-more-study-types-and-readable-missing-titles.md` | More study types and readable missing titles |
| `docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md` | The metrics gate closed as not passed; metrics move to M5 |
| `docs/specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md` | Llama-3.2-3B as the answer model |
| `docs/specs/SPEC-015-allow-webassembly-for-the-answer-model.md` | The content security policy allows WebAssembly for the answer model |
| `docs/specs/SPEC-016-message-for-not-enough-evidence.md` | The message shown when the abstracts hold too little evidence |
| `docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md` | Closed: grounding ignores framing words (D1) and the eval records the missing words (D3), both built; D2 and D4 overtaken by SPEC-023 |
| `docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md` | The evidence covers the question's content words |
| `docs/specs/SPEC-019-answer-off-until-the-m2-gate.md` | The answer stays off the public site until the M2 gate |
| `docs/specs/SPEC-020-grounding-retry-names-the-sentences.md` | A grounding retry names the sentences that hold each missing word |
| `docs/specs/SPEC-021-drop-ungrounded-claims.md` | Claims that fail grounding are dropped, and the rest are shown with a note |
| `docs/specs/SPEC-022-topic-words-grounded-in-the-cited-paper.md` | Topic words grounded in the cited paper (reverted the same day) |
| `docs/specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md` | The answer quotes the sentences the model picks |
| `docs/specs/SPEC-024-the-search-keeps-the-questions-topic.md` | The search keeps the question's topic phrases; background sentences stay out of the evidence |
| `docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md` | The M3 setup: the MedCPT experiment and the OMOP builder, with known limit K1 |
| `docs/specs/SPEC-026-omop-file-stays-local.md` | The MeSH-to-OMOP file stays local and is never published |
| `docs/specs/SPEC-027-medcpt-on-webgpu.md` | MedCPT retried on WebGPU in half precision, with a load limit (amendment A1: asyncify runtime files) |
| `docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md` | Claude Code hooks block agent pushes and merges |
| `docs/specs/SPEC-029-admin-page-from-committed-results.md` | The `/admin` page from committed results, and the weekly search eval |
| `docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md` | Answer scores, a summary written by code, pages of 10, scroll buttons and example questions |
| `docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md` | The build plan for M0 and M1, and an outline of M2 to M4 |
| `docs/superpowers/plans/M2_BUILD_PLAN_12082026.md` | The approved M2 build plan (cited answer) |
| `docs/superpowers/plans/SPEC024_BUILD_PLAN_12102026.md` | The SPEC-024 build plan |
| `docs/superpowers/plans/M3_BUILD_PLAN_12112026.md` | The M3 build plan (MedCPT experiment and OMOP builder) |
| `docs/superpowers/plans/SPEC027_BUILD_PLAN_12122026.md` | The SPEC-027 build plan (MedCPT on WebGPU) |
| `docs/superpowers/plans/M4_BUILD_PLAN_12132026.md` | The M4 build plan (SPEC-029, admin page and weekly search eval) |
| `docs/superpowers/plans/SPEC030_BUILD_PLAN_12132026.md` | The SPEC-030 build plan |
| `00_PROJECT_STATUS/PROJECT_STATUS_12132026_1841.md` | **Start here when you come back to the project:** the current status |
| `00_PROJECT_STATUS/PROJECT_SUMMARY.html` | Every progress record in one page (`make summary`) |
| `docs/architecture/reuse_manifest.json` | The PaperGraph files to reuse, and how |
| `docs/architecture/MULTI_AGENT_WORKFLOW.md` | The one fixed graph that runs in the browser |
| `docs/architecture/ARCHITECTURE_DESIGN_SPEC_12122026.md` | Every part of the system on one page: where it runs, pinned versions and status |
| `00_PROJECT_TRACKER/tasks.yaml` | Tasks with evidence |
| `CLAUDE.md` | Rules for working on this project |

## Blog posts

Two posts on the Clinical AI Insider blog present the app under its selling name, PubIntelligence:

| Post | What it covers |
| --- | --- |
| [Introducing PubIntelligence: A PubMed Search That Shows Its Work](https://www.clinicalaiinsider.com/blog/pubintelligence-a-pubmed-search-that-shows-its-work/) | What the app is, how it works in the browser, and a walkthrough of one question |
| [PubIntelligence: How Well It Works and What I Learned Building It](https://www.clinicalaiinsider.com/blog/pubintelligence-how-well-it-works/) | The measured results, what's live, and lessons from the build |

The drafts, figures and publishing steps are in `marketing/blog/README.md`.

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
| `.github/workflows/ci.yml` | Checks, the Pages build, and a deploy job that runs on every push to `main` (when the `PAGES_ENABLED` variable is on: on since 2026-12-06, off from 04:02 to about 04:59 UTC on 2026-12-10 for ISSUE-020) |
| `tests/` | The Python issue-log test |
| `docs/` | Specs, architecture and the build plan |
| `eval/`, `data/` | Gold sets and small synthetic test inputs; only README files so far |
| `00_LOGS/` | The issue log |
| `reference/` | Unchanged PaperGraph files. Gitignored and read-only |
