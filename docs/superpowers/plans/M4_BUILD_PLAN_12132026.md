# M4 Admin Page and Weekly Search Eval Implementation Plan
*Created: 2026-12-13 09:21 EST*

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `/admin` page built from committed eval results, and a weekly GitHub workflow that runs the live search eval, uploads it to LangSmith in one keyed step, and keeps its result as a run artifact.

**Architecture:**
- **Weekly eval.** `search-eval.yml` runs `eval:search:weekly` without the key, writing one file to `eval/weekly/`. Then `eval:search:upload` runs as the only step with `LANGSMITH_API_KEY`, and `actions/upload-artifact` keeps the file.
- **Admin page.** `web/app/admin/page.tsx` is a server component rendered at build. It calls loaders in `web/lib/admin/` that read `eval/results/`, `eval/deploys.json`, git and the CI environment. It makes no request at run time. The root layout already adds the CSP and the NCBI notice to every route.
- **Guards.** `web/tests/workflows.test.ts` gets the one SPEC-029 D8 exception. A new browser test checks the privacy notice against the requests the page really makes.

**Tech Stack:** TypeScript, Next.js 16 static export, React 19, Vitest, Playwright, `tsx` 4.23.15, `langsmith` 0.14.1 (already in `web/package.json`), `yaml` (already used by the workflow tests), GitHub Actions.

**Spec:** `docs/specs/SPEC-029-admin-page-from-committed-results.md` (accepted, Max 2026-12-13). It changes SPEC-001 §6, §9 and R21. Requirements: SPEC-001 R21, R23, R24, AC14, AC17, AC18; SPEC-004 AC21.

## Global Constraints

**How work is done:**
- Agents don't run git. Each commit step gives Max the file list and the message, and Max commits.
- Test first: write the test, run it, see it fail for the right reason, then write the code.
- Never lower a threshold, or skip or weaken a test. The one existing assertion whose scope changes is named in Task 2 and comes from SPEC-029 D8.
- A problem that takes more than one attempt gets an issue-log entry (`/issue-log open`), written in the session that saw it.
- Run web commands from `web/`. In the sandbox, `next build` and the static server can't bind ports (ISSUE-001), so Max runs the build and the browser tests. Run Node scripts as `node --import tsx scripts/X.ts`.

**Public repository:**
- Tests and fixtures stay synthetic. Never save abstracts, titles, keys, email addresses or local paths.
- The page shows only the SPEC-029 D10 fields. It never shows question text, PMIDs, titles or queries.

**Values (copied from SPEC-029):**
- Workflow file: `.github/workflows/search-eval.yml`. Triggers: exactly `schedule` with `cron: "0 6 * * 1"`, and `workflow_dispatch`. Permissions: exactly `contents: read`, with no job-level `permissions`. Checkout uses `persist-credentials: false`.
- Secret: only `secrets.LANGSMITH_API_KEY`, in the `env` of the upload step only.
- LangSmith dataset: `papergraph-lite-search`. Answer evals stay in `papergraph-lite-questions`.
- Weekly exit mapping: `score:search` 0 or 2 → 0; 1 or 3 → 1.
- Artifact retention: `retention-days: 90`.
- Rows per kind: newest first, at most 10, then "N earlier runs".
- Copy: "Not run" (never 0). "k of 10 so far · N papers unrated". "Off on the site". "Local build, not deployed". "Not a deploy build". "not committed". The footer link text is "Eval scores and deploys".
- Switch tags read the constants `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT` from `web/lib/config.ts`, never the test-flag functions. This keeps the labels true to the public site in every build variant.
- `eval/deploys.json` starts with two rows from DECISION-RELEASE-1-20261206: `940939a` at `2026-12-07T01:56:40Z` and `6429b73` at `2026-12-07T02:00:37Z`.
- Pinned actions: `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` and `actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0`, both from `ci.yml`. For `actions/upload-artifact`, look up the latest release's full commit hash with `gh api` (with `allowed_domains: ["api.github.com"]`). If the lookup is blocked, stop and ask Max for the hash. Never invent one.

**Final-review amendment (2026-12-13, Max: "Keep it"):** Task 2 step 6 gave the artifact step no `if:`, so a weekly run that misses its threshold kept no file, against SPEC-029 D5 ("the run keeps its result as an artifact"). The artifact step now has `if: ${{ !cancelled() }}` (that step only; the keyed upload step keeps no `if`), and the workflow test allows exactly that one `if` on that one step.

**Plan clarification of SPEC-029 D8:** the weekly run writes to `eval/weekly/`, a new gitignored folder, not to `eval/results/`. That way the upload step and the artifact pick up the run's one file and none of the committed ones. Wherever D8 says `eval/results/score-search-*.json`, the artifact path is `eval/weekly/score-search-*.json`. Max moves a downloaded file into `eval/results/` before committing it.

## Review Focus

1. **A results file without an adding commit in CI.** For example, a shallow clone or a file added in the same push. A CI build fails with the file named (D11, D13), while a local build shows "not committed". Pinned in Task 3 (`findAddedCommit` and `loadAdmin` tests).
2. **A re-score whose source run is not committed.** The re-score row still renders. It names its source file, and no row is invented for the source. Pinned in Task 3.
3. **The weekly folder holds zero files, or more than one.** `eval:search:upload` exits 1 and names the problem. It never uploads several runs or nothing. Pinned in Task 1.
4. **A future result file of an unknown kind or with an extra field.** An unknown file name is ignored. Extra fields never reach the page, because fields are picked by name. Pinned in Task 3 (the D10 leak test).
5. **A workflow that adds a second secret, a job-level secret, or a `push` trigger to `search-eval.yml`.** The tests fail. Each new guard has a "can fail" case on bad YAML. Pinned in Task 2.

---

### Task 1: Weekly search run and LangSmith search upload (T-040, part 1; AC2, AC3)

**Files:**
- Create: `web/scripts/search-weekly.ts`, `web/scripts/search-upload.ts`
- Modify: `web/package.json` (add the scripts `"eval:search:weekly": "tsx scripts/search-weekly.ts"` and `"eval:search:upload": "tsx scripts/search-upload.ts"`), `.gitignore` (add `/eval/weekly/`)
- Test: `web/tests/evals/search-weekly.test.ts`, `web/tests/evals/search-upload.test.ts`

**Interfaces:**
- Consumes:
  - `runSearchScoring` from `@/lib/scoring-run`, which returns `{ exitCode: 0|1|2|3; lines; outPath }`
  - `nodeDeps`, `finish` from `@/lib/scoring-node`
  - The injected-client pattern of `scripts/eval-upload.ts` (`LangSmithLike`, `UploadDeps`)
- Produces:
  - `WEEKLY_DIR = "../eval/weekly"`
  - `SEARCH_DATASET_NAME = "papergraph-lite-search"`
  - `mapWeeklyExit(code: 0|1|2|3): 0|1`
  - `toSearchPayloads(file: ScoreSearchFile, fileName: string): SearchPayload[]`
  - `uploadSearchRun(dir: string, env: Record<string,string|undefined>, deps?: UploadDeps & { fs?: FsLike }): Promise<"uploaded"|"skipped_no_key">`, which throws `Error` with a plain message when the folder doesn't hold exactly one `score-search-*.json`
  - `SearchPayload = { inputs: { questionId: string; query: string; runDate: string }; outputs: { status: string; pmids: string[]; unrated: string[] }; metadata: { hitAt5: number; complete: boolean; file: string } }`

- [ ] **Step 1: Write the failing tests**

`search-weekly.test.ts`:
- `it("treats pass and incomplete as success")`: `mapWeeklyExit(0)` is 0 and `mapWeeklyExit(2)` is 0.
- `it("treats a threshold miss and invalid input as failure")`: `mapWeeklyExit(1)` is 1 and `mapWeeklyExit(3)` is 1.

`search-upload.test.ts`, on a synthetic `score-search` object shaped like the committed files (`runs[]` items with `questionId`, `status`, `query` and `pmids`; `score.hitAt5`, `score.complete`, `score.unrated[]` of `{questionId, pmid}`):
- `it("builds one payload per question with top-5 PMIDs and that question's unrated PMIDs")`: given 7 PMIDs for Q01 and unrated `[{Q01,"111"},{Q02,"222"}]`, the Q01 payload has the first 5 PMIDs and `unrated: ["111"]`. `metadata` is `{hitAt5, complete, file}`.
- `it("skips with no key and never builds a client")`: `env = {}` resolves `"skipped_no_key"`, and the fake `makeClient` is never called.
- `it("creates the papergraph-lite-search dataset when missing")`: the fake records `createDataset("papergraph-lite-search", …)`, then one `createExamples` call.
- `it("holds no title, abstract or text field")`: `JSON.stringify(payloads)` doesn't match `/title|abstract|text/i`.
- `it("refuses a folder with zero or two result files")`: both reject with a message that names `eval/weekly`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/evals/search-weekly.test.ts tests/evals/search-upload.test.ts`
Expected: FAIL. The modules don't exist yet.

- [ ] **Step 3: Implement**

- **`search-weekly.ts`:** call `runSearchScoring` with `outDir: WEEKLY_DIR` and today's defaults for questions and relevance. Print the outcome lines. Set `process.exitCode = mapWeeklyExit(outcome.exitCode)`, and never call `process.exit`. Keep the `main` call behind an entry check, so importing the file in tests runs nothing.
- **`search-upload.ts`:** `main()` calls `uploadSearchRun(WEEKLY_DIR, process.env)` and prints one line. It prints "Uploaded N examples to LangSmith dataset papergraph-lite-search." or "LangSmith upload skipped: LANGSMITH_API_KEY is not set." On a thrown error it prints only the error name and message, and exits 1. Load `langsmith` with a dynamic import, only when the key is set.

- [ ] **Step 4: Run the tests and the whole suite**

Run: `npx vitest run tests/evals/ && npm run test && npm run typecheck && npm run lint`
Expected: all pass.

- [ ] **Step 5: Commit (Max)**

Files: `web/scripts/search-weekly.ts`, `web/scripts/search-upload.ts`, `web/tests/evals/search-weekly.test.ts`, `web/tests/evals/search-upload.test.ts`, `web/package.json`, `.gitignore`
Message: `feat(eval): weekly live search run and LangSmith search upload (SPEC-029 D3, D4, D6)`

---

### Task 2: The weekly workflow and its AC18 exception (T-040, part 2; AC1)

**Files:**
- Create: `.github/workflows/search-eval.yml`
- Modify: `web/tests/workflows.test.ts`
- Test: `web/tests/workflows.test.ts`

**Interfaces:**
- Consumes: the Task 1 npm scripts `eval:search:weekly` and `eval:search:upload`, and `WEEKLY_DIR`
- Produces: workflow `search-eval.yml` with a single job, `search`, and steps in this order:
  1. checkout
  2. setup-node (Node 22, npm cache on `web/package-lock.json`)
  3. `npm ci`
  4. `npm run eval:search:weekly`
  5. `npm run eval:search:upload`, with `env: LANGSMITH_API_KEY: ${{ secrets.LANGSMITH_API_KEY }}`
  6. upload-artifact of `eval/weekly/score-search-*.json`, named `score-search`, with `retention-days: 90` and `if-no-files-found: error`
  
  Every `run` step uses `working-directory: web`. The artifact step runs only after the upload step succeeds or skips. It uses no `if:`, so a failed weekly score stops the job without an artifact.

- [ ] **Step 1: Write the failing tests**

**The one existing assertion whose scope changes (SPEC-029 D8).** Today `"has no pull_request_target and no secrets. text"` joins the text of every workflow. Change it in two ways:
- It reads only `ci.yml`'s text, for both patterns.
- A new test, `"search-eval.yml mentions secrets. exactly once, as secrets.LANGSMITH_API_KEY"`, asserts `text.match(/secrets\./g)` equals `["secrets."]` and that the text contains `${{ secrets.LANGSMITH_API_KEY }}`.

The every-workflow test `"never runs on pull_request_target"` already covers `pull_request_target` for every file.

**Change `"never reads secrets in an expression…"`:**
- It still asserts `[]` for every workflow except `search-eval.yml`.
- For `search-eval.yml` it asserts `secretExpressions(wf)` equals `[" secrets.LANGSMITH_API_KEY "]`, the inner text as the helper captures it.

**New `describe("search-eval.yml (SPEC-029 D1, D3, D8)")`:**
- `it("triggers are exactly schedule and workflow_dispatch, cron 0 6 * * 1")`
- `it("has one job, search, with no permissions, if, secrets or env")`
- `it("only the upload step reads the secret, in its step env")`: for each step, the expressions in `env` and `run` that mention secrets. The upload step has exactly one, and every other step has none.
- `it("runs exactly npm ci, npm run eval:search:weekly, npm run eval:search:upload")`
- `it("uploads only eval/weekly/score-search-*.json, for 90 days, failing on no files")`
- `it("checks out without persisted credentials")`
- `it("uses no deploy-pages and no upload-pages-artifact")`
- `it("is the only workflow that uses actions/upload-artifact")`

**`ci.yml`:**
- `it("the web job checks out full history for /admin commits (SPEC-029 D11)")`: the web job's checkout has `fetch-depth: 0`, and the python job's checkout doesn't.

**Can-fail cases,** each on bad YAML parsed inline, in the style of the existing `bad` workflow:
- the secret at job-level `env` fails;
- a second secret in the upload step fails;
- the secret in the `npm ci` step fails;
- an `on: push` added fails;
- `secrets: inherit` fails.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/workflows.test.ts`
Expected: FAIL. `search-eval.yml` doesn't exist, and `fetch-depth` is missing.

- [ ] **Step 3: Write the workflow and add `fetch-depth: 0`**

- **`search-eval.yml`:** write it to the Produces block. Add a header comment naming SPEC-029, the secret's single use, and that a missing secret only skips the upload.
- **`ci.yml`:** add `fetch-depth: 0` under the web job's checkout `with`. Change nothing else in `ci.yml`.

- [ ] **Step 4: Run the workflow tests and the whole suite**

Run: `npx vitest run tests/workflows.test.ts && npm run test`
Expected: all pass, the existing workflow tests unchanged apart from the scope change above.

- [ ] **Step 5: Commit (Max)**

Files: `.github/workflows/search-eval.yml`, `.github/workflows/ci.yml`, `web/tests/workflows.test.ts`
Message: `ci(eval): weekly live search workflow with one keyed upload step (SPEC-029 D1, D3, D5, D8)`

---

### Task 3: Eval results loader (T-041, part 1; AC4, AC5, AC6, AC7)

**Files:**
- Create: `web/lib/admin/types.ts`, `web/lib/admin/git.ts`, `web/lib/admin/results.ts`
- Test: `web/tests/admin/results.test.ts`, `web/tests/admin/git.test.ts`, `web/tests/admin/fixtures/` (synthetic result files)

**Interfaces:**
- Produces:
  - `type Kind = "search" | "rank" | "metrics" | "answers"`
  - `type Verdict = "pass" | "fail" | "incomplete" | "none"`
  - `interface AdminRow { kind: Kind; date: string; commit: string | null; file: string; verdict: Verdict; numbers: Record<string, number | string | boolean>; rescoreOf?: string }`, where `numbers` holds only the D10 fields, keyed by their D10 names: search `hitAt5`, `returned`, `failed`, `unratedCount`, `complete`; rank `meanMedcpt`, `meanPubmed`, `difference`, `medianMs50`; metrics `precision`, `recall`, `precisionThreshold`, `recallThreshold`; answers `modelId`, `total`, `answered`
  - `interface KindSection { kind: Kind; rows: AdminRow[]; earlier: number }`, with up to 10 rows, newest first
  - `type GitExec = (args: string[]) => string`
  - `findAddedCommit(file: string, exec: GitExec): string | null`, which returns the short hash or `null` when git prints nothing
  - `loadResults(opts: { dir: string; exec: GitExec; ci: boolean }): Record<Kind, KindSection>`
- File kinds by name: `score-search-*.json`, `score-rank-*.json`, `score-metrics-*.json` and `answers-summary-*.json`. Every other file is ignored.
- Dates: `date`, or `startedAt` for answers.
- Search verdict: `incomplete` when `score.complete` is false, else `pass` or `fail` from `score.pass`. A search file with `source` sets `rescoreOf` to that value.
- Rank verdict: from `verdict`.
- Metrics verdict: from `score.pass`.
- Answers verdict: always `"none"`. The page shows "k of 10 answered" without Pass or Fail, because the M2 answer threshold also needs Max's review, which no file holds.
- Errors (throws `Error` naming the file):
  - a file of a known kind that doesn't parse, or lacks a D10 field;
  - in CI, a file with no adding commit.
  
  Locally, a missing commit gives `commit: null`.

- [ ] **Step 1: Write the failing tests**

`git.test.ts`:
- `it("returns the short hash git prints")`
- `it("returns null when git prints nothing")`
- `it("asks git for the adding commit only")`: the args equal `["log", "--diff-filter=A", "--format=%h", "-1", "--", file]`

`results.test.ts` (synthetic fixtures plus a fake exec):
- `it("shows Not run as an empty section, never a zero row")`: a folder with no metrics files gives `metrics.rows` equal to `[]`.
- `it("marks a live run with unrated papers incomplete, with its unrated count")`: `verdict` is `"incomplete"`, and `numbers.unratedCount` is 33 for 33 unrated entries.
- `it("links a re-score to its source and still renders without the source")`
- `it("keeps the newest 10 rows and counts the rest")`: 12 files give 10 rows and `earlier: 2`, newest first.
- `it("copies only D10 fields")`: a fixture with extra `query`, `pmids`, `question`, `title` and `abstract` fields. `JSON.stringify(result)` matches none of those values or keys.
- `it("ignores files of other kinds")`: `rank-run-*` and `model-trial-*` are ignored.
- `it("fails on a malformed file of a known kind, naming it")`
- `it("fails in CI when a file has no adding commit, and gives null locally")`

**The committed files (AC6):**
- `it("reads every committed eval/results file")`: run `loadResults` on the real `../eval/results` with the real git exec and `ci: false`. It doesn't throw. Each kind with files on disk has at least one row, and search has a row with `verdict: "incomplete"`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/admin/`
Expected: FAIL. The modules don't exist yet.

- [ ] **Step 3: Implement the three modules**

Define the real `GitExec` in `git.ts` with `execFileSync("git", args, { encoding: "utf8" })`, run from the repository root.

- [ ] **Step 4: Run the tests and the whole suite**

Run: `npx vitest run tests/admin/ && npm run test && npm run typecheck && npm run lint`
Expected: all pass.

- [ ] **Step 5: Commit (Max)**

Files: `web/lib/admin/types.ts`, `web/lib/admin/git.ts`, `web/lib/admin/results.ts`, `web/tests/admin/results.test.ts`, `web/tests/admin/git.test.ts`, `web/tests/admin/fixtures/*`
Message: `feat(admin): load committed eval results with public fields only (SPEC-029 D9-D13)`

---

### Task 4: Build info and deploy history (T-041, part 2; AC10, D15)

**Files:**
- Create: `web/lib/admin/build-info.ts`, `web/lib/admin/deploys.ts`, `eval/deploys.json`
- Test: `web/tests/admin/build-info.test.ts`, `web/tests/admin/deploys.test.ts`

**Interfaces:**
- Consumes: `GitExec` from Task 3, and `SHOW_METRICS`, `SHOW_ANSWER`, `SHOW_MEDCPT` from `@/lib/config`
- Produces:
  - `interface BuildInfo { commit: string; builtAt: string; kind: "deploy" | "ci-not-deploy" | "local"; runUrl: string | null; switches: { metrics: boolean; answer: boolean; medcpt: boolean } }`
  - `buildInfo(env: Record<string, string | undefined>, exec: GitExec, now: Date): BuildInfo`
    - **`kind`:** `"local"` when `GITHUB_ACTIONS` is unset; `"deploy"` when `GITHUB_EVENT_NAME === "push"` and `GITHUB_REF === "refs/heads/main"`; else `"ci-not-deploy"`.
    - **`commit`:** `GITHUB_SHA` cut to 7 characters, else `git rev-parse --short HEAD`.
    - **`runUrl`:** `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` in CI, else `null`.
  - `interface DeployRow { date: string; commit: string; summary: string; decision: string }`
  - `loadDeploys(path: string): DeployRow[]`, newest first. It throws on a row missing a field or with an unparseable date.
- `eval/deploys.json` is an array of `DeployRow`. It holds the two rows from Global Constraints, each with a one-line summary taken from the decision ("First public release: search on, metrics off") and `decision: "DECISION-RELEASE-1-20261206"`.

- [ ] **Step 1: Write the failing tests**

`build-info.test.ts`:
- `it("is local with no GITHUB_ACTIONS, using git rev-parse")`
- `it("is a deploy build only for a push to main, with the run link")`
- `it("is not a deploy build for a pull request")`
- `it("reports the three switch constants")`: they equal `SHOW_METRICS`, `SHOW_ANSWER` and `SHOW_MEDCPT`.

`deploys.test.ts`:
- `it("reads newest first")`
- `it("rejects a row missing a field or with a bad date")`
- `it("every committed deploy commit exists in git")`: for each row in the real `eval/deploys.json`, `git cat-file -t <commit>` prints `commit`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/admin/build-info.test.ts tests/admin/deploys.test.ts`
Expected: FAIL. The modules don't exist yet.

- [ ] **Step 3: Implement both modules and write `eval/deploys.json`**

- [ ] **Step 4: Run the tests and the whole suite**

Run: `npx vitest run tests/admin/ && npm run test && npm run typecheck && npm run lint`
Expected: all pass.

- [ ] **Step 5: Commit (Max)**

Files: `web/lib/admin/build-info.ts`, `web/lib/admin/deploys.ts`, `eval/deploys.json`, `web/tests/admin/build-info.test.ts`, `web/tests/admin/deploys.test.ts`
Message: `feat(admin): build info, CI run link and deploy history (SPEC-029 D14, D15)`

---

### Task 5: The `/admin` page and its footer link (T-041, part 3; AC4, AC5, AC8)

**Files:**
- Create: `web/app/admin/page.tsx`, `web/components/admin/` (one component per section is the builder's call), `web/e2e/admin.spec.ts`
- Modify: `web/app/page.tsx` (adds the footer link)
- Test: `web/e2e/admin.spec.ts`, plus a Vitest render test `web/tests/admin/page.test.tsx` if the project's jsdom setup renders server components. Otherwise put the e2e checks only in `admin.spec.ts`.

**Interfaces:**
- Consumes: `loadResults`, `buildInfo`, `loadDeploys` and the real `GitExec` (Tasks 3 and 4)
- Paths: `dir = "../eval/results"` and `"../eval/deploys.json"`, relative to `web/`. `ci = env.GITHUB_ACTIONS === "true"`.
- Produces the page at `<base path>/admin/`. Sections, in this order:
  1. header: "This build: `<commit>`, built `<time>`", with the three switch states
  2. public-page notice
  3. live search
  4. cited answer
  5. MedCPT ranking
  6. metric extraction
  7. checks
  8. deploy history
  
  Each section has a heading with `data-kind="<kind>"`. Each row shows its date, its commit (or "not committed") and its verdict. A kind with no rows shows "Not run". Answers, MedCPT and metrics each carry "Off on the site" while their constant is `false`. Checks: the D14 sentence and the run link, or "Local build, not deployed", or "Not a deploy build". The search page gets a link with the text "Eval scores and deploys" to `/admin/`, through `next/link`, so the base path is added.

- [ ] **Step 1: Write the failing browser tests** (they run in the metrics-off and metrics-on projects against `out/` and `out-metrics-on/`)

- `test("AC17: every score row shows a date and a commit cell")`
- `test("AC17: a kind with no results says Not run and no row shows 0 as a score")`. Only if the committed files leave a kind empty; otherwise assert that the "Not run" copy is wired, through the unit test in Task 3. Note which applies in the test's comment.
- `test("an incomplete search run says so far and its unrated count, with no Pass or Fail")`: the row for the 2026-12-11 live run reads "4 of 10 so far · 33 papers unrated".
- `test("switched-off kinds carry Off on the site")`: the answers, rank and metrics sections.
- `test("the page makes no outside request and shows the NCBI notice")`: record every request whose origin isn't the test server. The list is empty. The NCBI notice text from `components/data-notice.tsx` is visible.
- `test("the page carries the same content security policy as the search page")`: the CSP `meta` content on `/admin/` equals the one on the search page.
- `test("the search page links to the admin page")`: click "Eval scores and deploys" and land on `/papergraph-lite/admin/`.
- `test("the page holds no PMID, question text or query")`: none of the committed `eval/questions.json` question strings, and no 8-digit PMID from the committed search files, appears in the page text.

- [ ] **Step 2: Ask Max to build and run them, and see them fail**

Max runs: `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e && npx playwright test e2e/admin.spec.ts`
Expected: FAIL. `/admin/` is a 404.

- [ ] **Step 3: Implement the page, its sections and the link**

Use the existing UI components and Tailwind classes, and match the mockup's layout. The mockup is in `.superpowers/brainstorm/admin-mockup.html`, which is gitignored; read it for the layout only. Its commit hashes are illustrative, and its design-note boxes are not part of the page.

- [ ] **Step 4: Run the checks you can, then ask Max for the build and browser tests**

Run: `npm run test && npm run typecheck && npm run lint`
Max runs: `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e && npm run e2e`
Expected: all pass, including the existing `network.spec.ts` scan of the built files, which now covers `admin/index.html`.

- [ ] **Step 5: Commit (Max)**

Files: `web/app/admin/page.tsx`, `web/components/admin/*`, `web/app/page.tsx`, `web/e2e/admin.spec.ts`, plus `web/tests/admin/page.test.tsx` if written
Message: `feat(admin): public /admin page from committed results (SPEC-029 D9-D16, AC17)`

---

### Task 6: The privacy notice checked against real requests (M4 gate item; AC9, D17)

**Files:**
- Create: `web/e2e/privacy-requests.spec.ts`
- Test: the same file

**Interfaces:**
- Consumes:
  - the PubMed and iCite route fakes that `e2e/metrics-off.spec.ts` and `e2e/results.spec.ts` already use (reuse their helper if there is one; otherwise copy the smallest fake)
  - `ALLOWED_ORIGINS` from `@/lib/config`
- Runs only in the metrics-off project, against `out/`, the deployed build. Add it to that project's match and to the metrics-on project's `testIgnore`, in `web/playwright.config.ts`.

- [ ] **Step 1: Write the failing test**

- `test("the search page contacts exactly the two search hosts, each named in the notice")`:
  - fake PubMed and iCite, run one search, and record the hostname of every request that leaves the test server;
  - the set equals `{"eutils.ncbi.nlm.nih.gov", "icite.od.nih.gov"}`;
  - the privacy notice's text contains "PubMed (NCBI)" and "NIH iCite".
- `test("with the answer off, no model host is contacted")`: no recorded hostname is one of the `ALLOWED_ORIGINS` hosts other than the two search hosts.

Before Step 3, run the test against today's build. If it already passes, the test is still the gate's evidence. Record in the task report that it passed first and why: the behaviour already exists, and this pins it.

- [ ] **Step 2: Ask Max to run it**

Max runs: `npx playwright test e2e/privacy-requests.spec.ts --project=metrics-off`
Expected: PASS (see the note above) or a named failure. A failure is a real privacy finding: open an issue-log entry and stop for Max.

- [ ] **Step 3: Change `playwright.config.ts` only as the Interfaces block says**

- [ ] **Step 4: Max runs the whole browser suite**

Max runs: `npm run e2e`
Expected: all pass.

- [ ] **Step 5: Commit (Max)**

Files: `web/e2e/privacy-requests.spec.ts`, `web/playwright.config.ts`
Message: `test(privacy): the notice names every host the page contacts (SPEC-029 D17)`

---

### Task 7: M4 gate run (M4.G, Max)

No code. The steps Max runs, with the agent recording evidence:

- [ ] **Step 1: Fast checks** (agent): `npm run test`, `npm run typecheck`, `npm run lint`, root `python -m pytest -q`, and `make check-committed`. Quote the tails.
- [ ] **Step 2: Build and browser tests** (Max): `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e && npm run e2e`. Paste the summary.
- [ ] **Step 3: Push and run the workflow once** (Max, after he chooses to push):
  1. Run `gh workflow run search-eval.yml`, then `gh run watch`.
  2. Expected: the job ends green, or red only with a threshold miss. The upload step prints "skipped" (no secret yet). An artifact named `score-search` exists.
  3. Run `gh run download <run-id> -n score-search -D "$TMPDIR/weekly"`. The agent checks the file holds no titles or abstracts.
- [ ] **Step 4: LangSmith decision** (Max): check the plan limits (SPEC-001 open question 4). Then either add the `LANGSMITH_API_KEY` secret and re-run Step 3, expecting "Uploaded N examples", or record that the upload stays off.
- [ ] **Step 5: Deployed page** (Max, with `PAGES_ENABLED` on): open `https://datagodzilla.github.io/papergraph-lite/admin/`. The header shows the pushed commit, and the checks section links the run.
- [ ] **Step 6: Gate record:** Max states the M4 gate result: AC17 and AC18 pass, and the privacy check passes. The project-tracker agent then records T-040, T-041 and M4.G with this evidence. Agents don't mark the gate themselves.
