# SPEC-029: The Admin Page Is Built From Committed Results, and the Weekly Search Eval Keeps Its Result as a Run File
*Created: 2026-12-13 09:10 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-13: "approve SPEC-029, write the M4 build plan"); amendment A1 accepted 2026-12-13 (AMEND-SPEC-029-A1-20261213) |
| Changes | SPEC-001 §6 (the live-search row: when it runs), §9 (where `LANGSMITH_API_KEY` is used), R21 (what "test results" means on a static page); adds one narrow exception to the "no secrets in any workflow" tests of AC18. R23, R24, AC14, AC17 and AC21 are unchanged |
| Loop | M4 start, after the SPEC-027 sign-off (2026-12-13). Max chose the approach from the `/admin` mockup: "go with the recommended way, write the M4 spec" |

## Context

M4 is the last build milestone before metrics (M5). SPEC-001 asks for a public `/admin` page built with each deploy (R21: eval scores over time, test results, the commit and the deploy history) and for live search evals on a schedule, uploaded to LangSmith (R24, §6). Three things in the project as it stands make the original plan awkward:

1. **Secrets.** `web/tests/workflows.test.ts` (AC18, M0) forbids any workflow from reading a secret. The scheduled eval needs `LANGSMITH_API_KEY`.
2. **Unattended runs are mostly "incomplete".** A live search run finds top-5 papers Max hasn't rated. The 2026-12-11 run scored 4 of 10 with 33 unrated papers, then 10 of 10 after Max rated them (`eval/results/score-search-2026-12-12T01-14-59Z-rescore.json`). A weekly job can't rate papers, so most of its results are partial until Max looks at them.
3. **Where results live.** The scores already on disk are committed files in `eval/results/` (search, rank, metrics, answer summaries). Pulling scores from LangSmith at build time would put the key in the build job, and a job that writes results back to the repository would need write access.

## Grilled

| Question | Answer |
|---|---|
| Should the weekly job write its result back to the repository (the original plan), or keep it as a downloadable file of the run that Max commits? | Max: the recommended way, a run file Max commits (2026-12-13, from the mockup) |
| Which records are public? | Dates, commits, scores, verdicts and counts, as in the mockup. Switched-off features (metrics, MedCPT, the answer): Max, 2026-12-13: "Show all, labelled". Every kind appears, failures included, each tagged with its switch state |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Build `/admin` from committed `eval/results/` files; a separate weekly workflow runs the live search, uploads to LangSmith in one keyed step, and keeps its result as a run artifact (chosen)** | The build and deploy jobs never see a secret; no job writes to the repository; every number on the page is a reviewed, committed file; the key is optional | A weekly result reaches the page only after Max downloads and commits it |
| B. The weekly job commits its result back to `main` | Fully automatic | Needs `contents: write` and a bot commit on `main`, which re-triggers CI and deploys; partial results go public unreviewed |
| C. The build reads scores from LangSmith | One source of truth for evals | The key enters the build job, which also builds pull requests; the page depends on LangSmith being up |
| D. Do nothing (no scheduled eval) | No secret anywhere | Fails R24 and the §6 live-search row; drift at PubMed goes unnoticed |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **One new workflow, `.github/workflows/search-eval.yml`,** separate from `ci.yml`. Triggers: exactly `schedule` (weekly, Monday 06:00 UTC: `cron: "0 6 * * 1"`) and `workflow_dispatch`. No `push`, no `pull_request`, no `pull_request_target`. Top-level permissions exactly `contents: read`; no job permissions; `persist-credentials: false`; every action pinned to a full commit hash with its release tag after it | A separate workflow can never block a deploy (§6: "a change at PubMed must not block a fix"), and a fork's pull request can never trigger it |
| D2 | **Live search on pushes to `main` is dropped;** live search runs weekly and on manual dispatch only. Changes the SPEC-001 §6 row | Every push already runs the fixture tests. A live run per push would mostly be "incomplete" noise and extra NCBI load |
| D3 | **Two steps, and only the second sees the key.** Step 1 runs the live search score with no secret and writes `score-search-<time>.json` (through a new `npm run eval:search:weekly` that wraps `score:search`). Step 2 uploads that file's questions, queries, PMIDs and scores to LangSmith; it alone has `env: LANGSMITH_API_KEY: ${{ secrets.LANGSMITH_API_KEY }}`. With no key, step 2 skips and says so (the AC14 pattern in `scripts/eval-upload.ts`) | Keeps the secret away from `npm ci`, the search code and everything else |
| D4 | **Exit codes.** `eval:search:weekly` treats `score:search` exit 0 (pass) and 2 (incomplete: unrated papers) as success, and 1 (threshold missed with every paper rated) and 3 (invalid input or internal error) as failure | A red weekly run then means a real drop or a broken script, not "Max hasn't rated yet" |
| D5 | **The run keeps its result as an artifact** (`actions/upload-artifact`, the result file only, 90-day retention). No job writes to the repository. Max brings a result onto the page by downloading it (`gh run download <run-id>`), rating the listed papers as today, re-scoring with `--from`, and committing both files | Max chose this. Every number on the public page is a file he has looked at |
| D6 | **LangSmith search dataset `papergraph-lite-search`,** one example per question per run, sent by a new `npm run eval:search:upload` (`web/scripts/search-upload.ts`) that reads only the result file: inputs `questionId`, `query`, `runDate`; outputs `status`, `pmids` (top 5) and that question's unrated PMIDs; metadata the run's aggregate `score.hitAt5`, `score.complete` and the file name. No per-question hit (that needs `eval/relevance.json`, which step 2 doesn't read). No titles, no abstracts. It reuses the injected-client pattern of `scripts/eval-upload.ts` with its own payload type and dataset name (builder's call: a sibling function or a dataset parameter). `langsmith` is installed by `npm ci` but loaded only when the key is set. Answer evals stay in `papergraph-lite-questions` | R24 allows questions, PMIDs and scores. A separate dataset keeps search runs from mixing with answer examples |
| D7 | **The secret is optional, and Max adds it only after checking LangSmith's plan limits** (SPEC-001 open question 4). Until then the workflow runs, keeps its artifact, and skips the upload | Anything that costs money needs Max's approval; the eval is useful without the upload |
| D8 | **AC18 tests get one narrow exception, and nothing else loosens.** In `web/tests/workflows.test.ts`: every workflow except `search-eval.yml` still reads no secret; `search-eval.yml` reads exactly one secret, `secrets.LANGSMITH_API_KEY`, in exactly one step's `env`, never at workflow or job level, never with `secrets: inherit`; it has no `deploy-pages` or `upload-pages-artifact`; its triggers are exactly `schedule` and `workflow_dispatch`. Every other every-workflow rule holds for it unchanged: no job-level `permissions`, no secrets passed to a job, no `pull_request_target`, no Pages upload. `actions/upload-artifact` is allowed only in `search-eval.yml`, and only for `eval/results/score-search-*.json`. The ci.yml-only checks (including the `secrets.` text check) stay scoped to ci.yml. Each new rule gets a "the guard can fail" case | The exception is a decision, so it's pinned by tests that fail if it widens |
| D9 | **`/admin` is a static page, `web/app/admin/page.tsx`,** served at `<base path>/admin/`. At build time a loader (`web/lib/admin/`) reads `eval/results/score-search-*`, `score-rank-*`, `score-metrics-*` and `answers-summary-*`, and git. `model-trial-*`, `rank-run-*` and the per-question `answers-*` files are not shown. The loader runs in every build variant (normal, metrics-on, fake-model), because it is part of the page. **Over time:** each kind lists its runs newest first, up to 10 rows, then "N earlier runs" as a count. A live search run and its re-score are both listed; the re-score row names the run it re-scored (its `source` field) | The page shows only what has been reviewed and committed. The build job needs no secret and no network |
| D10 | **Public fields only, picked by name** (paths as in the files today). Search: `date`, `score.hitAt5`, `score.returned`, `score.failed`, `score.complete`, `score.pass`, and the length of `score.unrated`. Rank: `date`, `meanMedcpt`, `meanPubmed`, `difference`, `medianMs50`, `verdict`, against `thresholds`. Metrics: `date`, `score.precision` and `score.recall` against `threshold.*`, and pass/fail. Answers: `startedAt`, `modelId` and `counts`. No question text, PMIDs, titles or queries on the page. **Every kind appears whatever its switch, failures included,** with a tag from its switch in `web/lib/config.ts`, for example "Off on the site: metrics stay off until their gate passes" (Max, 2026-12-13: "Show all, labelled") | The repository holds those files already, but the page summarises; it doesn't republish |
| D11 | **Each score shows its date and commit.** The date is the file's own `date` (or `startedAt`). The commit is the short hash of the commit that added the file (`git log --diff-filter=A --format=%h -1 -- <file>`), computed at build. The `web` job's checkout in `ci.yml` gets `fetch-depth: 0` so CI has the history. If no adding commit is found, a CI build fails (as D13), and a local build shows "not committed". "This build" is `GITHUB_SHA` (short) in CI, else `git rev-parse --short HEAD`. A missing kind shows "Not run", never 0 (AC17) | AC17 asks for the commit; the adding commit is the one fact every file has, old and new |
| D12 | **An incomplete live run shows as "k of 10 so far · N papers unrated" in amber,** not as a fail and not as a score. A complete run shows Pass or Fail against the §6 threshold | Counting unrated papers as misses would understate the search; hiding them would overstate it |
| D13 | **A results file the loader can't read fails the build,** and a unit test parses every committed file in `eval/results/`, so CI fails before the deploy job | A silently missing row would look like "Not run" |
| D14 | **Test results on a static page mean the deploy rule, plus a link.** The page states that it is deployed only if every check in the run that built it passes (lint, type check, unit tests, browser tests, pytest; R23), and links to that run (`GITHUB_SERVER_URL`/`GITHUB_REPOSITORY`/`actions/runs/GITHUB_RUN_ID`, read at build). With `GITHUB_ACTIONS` unset it says "Local build, not deployed"; in CI on anything other than a push to `main` it says "Not a deploy build". No test counts | The browser tests run after the build, so a count baked into the page would be incomplete; the run link is the record |
| D15 | **Deploy history comes from a committed file, `eval/deploys.json`,** one row per release Max records (date, commit, one-line summary, decision ID), plus the page's own header: "This build: `<commit>`, built `<time>`" with the switch states (`SHOW_METRICS`, `SHOW_ANSWER`, `SHOW_MEDCPT`). Seeded with the two deploys DECISION-RELEASE-1-20261206 records (`940939a` at 2026-12-07 01:56:40 UTC, `6429b73` at 02:00:37 UTC); Max adds any later release he wants listed. A unit test checks each row's commit exists in git and its date parses | Git doesn't record which pushes deployed; asking GitHub's API would need a token and a new allowed host in the build. The project already records releases as decision rows |
| D16 | **The admin page makes no network requests** and uses the same content security policy as the search page. It carries the NCBI data notice in its footer (SPEC-004 AC21) and the public-page notice from the mockup. The search page's footer links to it ("Eval scores and deploys") | R21: public, no visitor data or secrets |
| D17 | **The privacy notice is checked against real requests** by a browser test on the normal build (`web/out`, the one deployed): run a search with PubMed and iCite faked, record every outside origin the page contacts, and assert the set is exactly the two search hosts (`eutils.ncbi.nlm.nih.gov`, `icite.od.nih.gov`), each named in the rendered notice; with the answer off, no model host. On `/admin`, assert zero outside requests | The M4 gate asks for this check; a test keeps it true after M4 |

## Consequences

- **Gets better:** live drift at PubMed is caught weekly; scores, deploys and switch states are visible to anyone, with dates and commits; the build stays secret-free.
- **Gets worse / trade-offs accepted:** a weekly result reaches `/admin` only after Max commits it. One workflow now holds a secret, pinned by tests. `npm ci` dependencies run in the same job as the upload step (not the same step); the key's reach is LangSmith only.
- **Effect on the ship threshold (SPEC-001 §6):** none. No threshold changes; the live-search row changes only when it runs.
- **Diagrams to refresh (`/archify`):** the architecture figure's "Evals: Actions or Max's Mac → LangSmith → /admin data" line becomes "Weekly workflow → LangSmith; run file → Max commits → /admin".
- **Rollback:** delete `search-eval.yml` and the test exception; `/admin` keeps working from committed files.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 (AC18) | Pull requests can't deploy or read secrets. Only `search-eval.yml` reads a secret: `LANGSMITH_API_KEY`, in one step's env. Its triggers are exactly `schedule` and `workflow_dispatch`. Each rule's guard can fail | `web/tests/workflows.test.ts` |
| AC2 | With no key, the search upload skips and says so; the payload holds no titles or abstracts | `web/tests/evals/search-upload.test.ts` |
| AC3 | `eval:search:weekly` exits 0 for score exits 0 and 2, and 1 for score exits 1 and 3 | `web/tests/evals/search-weekly.test.ts` |
| AC4 (AC17) | `/admin` shows each score with its date and commit; a missing kind says "Not run", never 0 | `web/e2e/admin.spec.ts`; loader unit tests in `web/tests/admin/` |
| AC5 | An incomplete search run shows "so far" and the unrated count, never Pass or Fail | `web/tests/admin/load.test.ts`, `web/e2e/admin.spec.ts` |
| AC6 | Every committed `eval/results/` file of a shown kind parses; a malformed fixture fails the loader | `web/tests/admin/load.test.ts` |
| AC7 | Each kind whose switch is off carries its "Off on the site" tag. The page holds only the D10 fields: no question text, PMIDs, titles, queries, keys or email addresses | `web/tests/admin/load.test.ts`, `web/e2e/network.spec.ts` (built-files scan) |
| AC8 | `/admin` makes no outside requests and shows the NCBI footer | `web/e2e/admin.spec.ts` |
| AC9 | On the normal build the search page contacts exactly the two search hosts, each named in the privacy notice; no model host is contacted with the answer off | `web/e2e/privacy-requests.spec.ts` |
| AC10 | The header shows this build's commit, build time and switch states; the tests section links the CI run, or says "Local build, not deployed" | `web/tests/admin/build-info.test.ts` |

## Amendment A1, 2026-12-13 18:53 EST: a skipped LangSmith upload shows as a warning on the run (ISSUE-027)

D7 lets the upload skip when `LANGSMITH_API_KEY` is missing, and AC2 has it say so in the step log. Run 49144866757 showed that a log line isn't enough: the step stayed green and the skip went unseen until the dataset was checked (ISSUE-027).

| Item | Change |
| -- | -- |
| D7 | The key stays optional and a missing key still skips the upload with exit 0. When the skip happens inside GitHub Actions (`GITHUB_ACTIONS` is `true`), `eval:search:upload` also prints a warning annotation, `::warning title=LangSmith upload skipped::LANGSMITH_API_KEY is not set, so this run's score is kept only as an artifact.`, and appends the same sentence to the job summary file named by `GITHUB_STEP_SUMMARY` |
| AC2 | Adds: inside Actions, a skip prints the `::warning` line and writes the summary line; outside Actions it prints neither; an upload that runs prints neither. Test: `web/tests/evals/search-upload.test.ts` |

**Not changed by A1:** D4's exit codes (a skip is still a success, so the run stays green), D8's one-secret rule, `search-eval.yml` itself (the script writes the warning, so the workflow file doesn't change), and every threshold.

## For a non-technical reader

PaperGraph Lite gets a public "behind the scenes" page that shows how well the search, the ranking and the answers did on our test questions, when each was measured, and when the site was last released. Once a week, GitHub re-runs the search test against live PubMed and keeps the result. The developer reviews it and adds it to the page, so nothing unreviewed goes public. The weekly test can send its numbers to LangSmith, an evaluation service, but only after the developer has checked that its free plan covers them; nothing on the site itself needs a password or costs money.

## What I learned

<Max writes this at sign-off.>

## Out of scope

- Answer and MedCPT evals on a schedule: they need WebGPU, so they stay on Max's Mac (SPEC-001 §6).
- Automatic rating of unrated papers, or an LLM judge.
- Test counts on the page (D14), visitor analytics, and any login.
- Shipping MedCPT or metrics: separate decision specs.
