# PaperGraph Lite M0 and M1 Implementation Plan
*Created: 2026-12-01 00:39 EST*

**Status: approved (Max, 2026-12-01).** Max also accepted SPEC-001 and SPEC-002. Stop at M0.G for Max's sign-off.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first working app: a static page that searches PubMed live and shows ranked article cards, highlighted evidence and a comparison table.

**Architecture:** A Next.js static export in `web/`. One LangGraph.js graph runs fixed TypeScript steps in the browser. M1 has no model and no server.

**Tech Stack:** TypeScript, Next.js 16.4.6, React 19.3.0, Tailwind 4.3.3, LangGraph.js 1.7.5, Vitest 5.1.2, jsdom, Playwright and GitHub Actions.

**Spec:** `docs/specs/SPEC-001-project.md` and `docs/specs/SPEC-002-browser-only-stack.md`. Read both first.

## Global Constraints

- Work only in `13_PAPERGRAPH_LITE/`. Don't edit PaperGraph or run its commands. **Agents don't run git.** At each commit point, give Max the exact command. End the message with the attribution line from the current session's instructions.
- Never copy anything from PaperGraph's `evals/`, `data/` or `frontend/mock/`. Don't save abstracts, keys, private emails or local paths. Test articles are synthetic.
- Before using a reference file, check its hash against `docs/architecture/reuse_manifest.json`. Copy it, then edit the copy. Never edit anything in `reference/`.
- Write each test first and see it fail on the expected check, not an import error. Use stubs that return wrong values. Never weaken a test or threshold.
- `web/lib/config.ts` holds SPEC-001 §5's budgets with the same names and values. The allowed addresses in M1 are the site's own, `https://eutils.ncbi.nlm.nih.gov` and `https://icite.od.nih.gov`.
- Pin new packages exactly and keep the lockfile. Pin GitHub Actions to full commit hashes, looked up when they're added.
- Show article text as React text. Never use `dangerouslySetInnerHTML`.
- Unit tests use no network. Browser tests fake every outside service. Playwright, and any command the sandbox blocks, run in Max's terminal. Until they've run, report them as "not checked".
- After each file, give its WHAT, WHY and HOW. Use `/issue-log` for any problem that takes more than one try. An independent review must pass before the next task. **Stop at M0.G and M1.G for Max's sign-off.**

## Review Focus

Each of these has a test in the task named:

1. **A question with no topic words or with non-English letters** ("What is the best?", "Sjögren"): the first asks for a topic and sends nothing, and the second keeps its letters (Task 5).
2. **A research question about survival** ("survival after CABG"): it's searched, but "What is my survival?" is refused (Task 4).
3. **Numbers that look like metrics** ("AUC improved by 5%", "p = 0.80", "2018"): none becomes an AUC (Task 8).
4. **A second search before the first finishes:** the first search's late results never replace the second's (Task 9).
5. **Broken replies** (bad XML, or an error page sent with status 200): they show an error with a retry, not "no results" (Task 6).

## File Map

| Path | Purpose |
|---|---|
| `web/app/{layout,page}.tsx`, `web/app/globals.css` | Page shell and search page |
| `web/components/ui/*`, theme files and logo | Reused as they are |
| `web/components/results/*` | Search box, cards, highlighted text, filters and table |
| `web/components/{privacy-notice,diagnostics-panel}.tsx` | Privacy notice and diagnostics |
| `web/lib/{config,net,types,icite,graph,diagnostics}.ts` | Limits, network, shared types, citation counts, graph and run log |
| `web/lib/{pubmed,guards,evidence}/*.ts` | Search, guards and evidence rules |
| `web/tests/**`, `web/e2e/**` | Unit and browser tests |
| `eval/*`, `web/scripts/score-*.ts` | Questions, labels without article text, and scoring |

---

## M0: Foundation

### Task 1: Site shell and network limits (T-003; AC1, AC2)

**Files:**
- Create: `web/lib/{config,net}.ts`, `web/vitest.config.ts`, `web/app/page.tsx`
- Copy from `reference/papergraph/frontend/` to the same paths under `web/`: all 30 `as_is` files. Also copy and edit `package.json`, `package-lock.json`, `next.config.ts`, `playwright.config.ts` and `app/layout.tsx`
- Test: `web/tests/allowlist.test.ts`, `web/e2e/{static,network}.spec.ts`

**Interfaces:**
- Produces: `ALLOWED_ORIGINS: readonly string[]` and every SPEC-001 §5 budget, in `config.ts`
- Produces: `class OriginNotAllowedError extends Error` and `allowedFetch(url: string, init?: RequestInit): Promise<Response>`, in `net.ts`. All app code makes its outside requests through `allowedFetch`
- Produces: `cspContent(): string`, in `net.ts`. It builds `connect-src` from `ALLOWED_ORIGINS`

- [ ] **Step 1: Set up the packages.** Rename the package to `papergraph-lite-web`. Remove `cytoscape`, its types and `@xyflow/react`, which M1 doesn't use. Add the D10 packages that M1 needs: LangGraph.js, `@langchain/core`, Vitest, jsdom and yaml. Add these scripts: `"test": "vitest run"` and `"e2e": "playwright test"`. Run `npm --prefix web install`, then record the two `<pin>` versions and jsdom's and yaml's versions in a decision for Max.
- [ ] **Step 2: Write the failing tests** in `allowlist.test.ts`, with `fetch` stubbed:

```ts
await expect(allowedFetch("https://example.org/x")).rejects.toThrow(OriginNotAllowedError);
await expect(allowedFetch("https://eutils.ncbi.nlm.nih.gov.evil.test/")).rejects.toThrow(OriginNotAllowedError);
await expect(allowedFetch("http://icite.od.nih.gov/api/pubs")).rejects.toThrow(OriginNotAllowedError);
expect(fetchMock).not.toHaveBeenCalled();
await allowedFetch("https://icite.od.nih.gov/api/pubs?pmids=1");
expect(fetchMock.mock.calls[0][1].redirect).toBe("error");
for (const o of ALLOWED_ORIGINS) expect(cspContent()).toContain(o);
expect(cspContent()).toContain("object-src 'none'");
```

- [ ] **Step 3: Check that they fail:** `npm --prefix web test -- tests/allowlist.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 4: Write `config.ts` and `net.ts`.** Compare `new URL(url).origin` exactly, and always use `redirect: "error"`, `credentials: "omit"` and `referrerPolicy: "no-referrer"`.
- [ ] **Step 5: Set up the static site.**
  - In `next.config.ts`, use `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }` and `basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? ""`. Remove `cacheComponents` and `partialPrefetching`.
  - Production builds put `cspContent()` in a CSP meta tag. Next.js adds inline scripts to static pages, so `script-src` needs `'self' 'unsafe-inline'`. The request limits come from `connect-src` and `allowedFetch`.
  - Use no web fonts or other outside files. Give `page.tsx` a heading and a labelled question box. Don't use any of the mock data files.
- [ ] **Step 6: Write the browser tests.** Add `scripts/serve-static.mjs`, a small Node server that serves `out/` at `/papergraph-lite/`, and start it from `playwright.config.ts`. `static.spec.ts` opens that address, checks the heading and stylesheet, and expects no console errors. `network.spec.ts` checks that the page blocks `fetch("https://example.org")`. It also searches the files in `out/` for `LANGSMITH`, `NCBI_API_KEY`, `lsv2_` and `localhost:11434`, and expects none.
- [ ] **Step 7: Run everything.** Run `npm --prefix web test`, `npm --prefix web run typecheck`, `npm --prefix web run lint`, `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm --prefix web run build` and `npm --prefix web run check:css`. Expected: all pass. Max runs `npm --prefix web run e2e`.
- [ ] **Step 8: Commit point:** `feat: static site shell with network limits`

### Task 2: CI and deployment, switched off (T-004, part 1; AC18)

**Files:** Create `.github/workflows/ci.yml`. Test: `web/tests/workflows.test.ts`.

**Interfaces:** Uses Task 1's scripts. Produces the jobs `python`, `web` and `deploy`.

- [ ] **Step 1: Write the failing test.** Read every workflow with `yaml` and check that:

```ts
expect(ci.permissions).toEqual({ contents: "read" });
expect(ci.jobs.deploy.needs).toEqual(["python", "web"]);
expect(ci.jobs.deploy.if).toBe(
  "github.event_name == 'push' && github.ref == 'refs/heads/main' && vars.PAGES_ENABLED == 'true'");
expect(ci.jobs.deploy.permissions).toEqual({ pages: "write", "id-token": "write" });
expect(allText).not.toMatch(/pull_request_target|secrets\./);
for (const u of allUses) expect(u).toMatch(/@[0-9a-f]{40}$/);
```

- [ ] **Step 2: Check that it fails:** `npm --prefix web test -- tests/workflows.test.ts`. Expected: FAIL. Start with a stub workflow so that the test fails on a check.
- [ ] **Step 3: Write `ci.yml`.** It runs on `push` and `pull_request`. `python` installs the development requirements and runs `python -m pytest -q`. `web` uses Node 22. It runs `npm ci`, lint, typecheck, unit tests, the build with the base path, `check:css`, the Chromium install and Playwright, and then uploads `web/out` as the Pages artifact. `deploy` only publishes that artifact. M4 adds the eval workflow. At that point, this test changes to allow `LANGSMITH_API_KEY` there, and nowhere else.
- [ ] **Step 4: Check that it passes.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Commit point:** `ci: checks and a main-only deploy that starts off`

### Task 3: Remove the template's Python app and update the rules (T-004, part 2; SPEC-002 D12)

**Files:** Delete exactly the files in D12. Change `pyproject.toml`, `requirements*.txt`, `README.md`, `CLAUDE.md`, `docs/architecture/MULTI_AGENT_WORKFLOW.md` and `data/README.md`.

- [ ] **Step 1: List each file to delete, and show Max the list. Wait for a yes.** Stop if any file isn't covered by D12. Include `tests/conftest.py` and `tests/fakes.py` only if nothing left uses them.
- [ ] **Step 2: Delete only the files Max approved.** Remove the package from `pyproject.toml` and delete the LangGraph and Ollama requirements files.
- [ ] **Step 3: Update the documents.** Replace the old rules with the accepted SPEC-002 rules. Keep the warnings about the public repository, copying, git and PaperGraph. Replace the workflow document's figure with SPEC-001 §4's, and add the real commands to the README and SPEC-001 §9.
- [ ] **Step 4: Check the result.** Run `python -m pytest -q` in this project's own environment. Expected: every test in `test_issue_log.py` passes. Then search the code, tests and settings for `papergraph_lite`. Expected: only the project name in `pyproject.toml`.
- [ ] **Step 5: Commit point:** `refactor: replace the template app with the browser stack`

### M0 gate

- [ ] Max runs the Task 1 Step 7 checks and the browser tests, then signs off M0.G. **Stop here until Max does.**

---

## M1: Live search

### Task 4: Input and scope guards (T-011; R16, AC9)

**Files:** Create `web/lib/guards/{input,scope}.ts`. Test: `web/tests/guards/{input,scope}.test.ts`.

**Interfaces:**
- Produces: `checkInput(text: string): { ok: boolean; reason: "empty" | "phi_detected" | null; findings: { kind: string; start: number; end: number }[] }`. The findings never include the matched text
- Produces: `checkScope(text: string): { inScope: boolean; reason: string | null; message: string | null }`

- [ ] **Step 1: Write the failing tests.** Port the identifier and clinical scope cases from `reference/papergraph/tests/test_guards.py`, including cases that must pass. List any prognosis cases whose results change, with the reason. Add:

```ts
for (const q of ["What is survival after CABG?", "How do prognosis models perform in heart failure?"])
  expect(checkScope(q).inScope).toBe(true);
for (const q of ["What is my survival?", "What is the patient's prognosis?", "Should she take SGLT2 inhibitors?"])
  expect(checkScope(q).inScope).toBe(false);
expect(JSON.stringify(checkInput("MRN: 12345"))).not.toContain("12345");
expect(checkScope("Should she take SGLT2 inhibitors?").message).not.toMatch(/synthetic/i);
```

- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/guards`. Expected: FAIL on the checks.
- [ ] **Step 3: Port the patterns from `guards.py`,** with SPEC-001 §5's scope change. Python's `\b`, `\d` and `\w` cover Unicode, but JavaScript's don't. Add a test for each pattern where that changes a result.
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Commit point:** `feat: input and scope guards`

### Task 5: Query rules (T-012, part 1; R1, AC3)

**Files:** Create `web/lib/pubmed/query.ts`. Test: `web/tests/pubmed/query.test.ts`.

**Interfaces:** Produces `STOP_WORDS`, `QUESTION_WORDS` and `buildQueries(question: string): string[]`. The list has at most `MAX_QUERY_TRIES` queries. Each one drops one more term from the end, and none is empty.

- [ ] **Step 1: Write the failing tests:**

```ts
expect(buildQueries("Which papers used machine learning to predict 30-day readmission in heart failure patients?")[0])
  .toBe("machine learning 30 day readmission heart failure");
expect(buildQueries("How well does the LACE index predict hospital readmission compared with machine learning models?"))
  .toEqual(["lace index hospital readmission machine learning", "lace index hospital readmission machine",
            "lace index hospital readmission"]);
expect(buildQueries("Do SGLT2 inhibitors reduce heart failure hospitalization in patients with type 2 diabetes?")[0])
  .toBe("sglt2 inhibitors heart failure hospitalization type 2 diabetes");
expect(buildQueries("What is the best?")).toEqual([]);
expect(buildQueries("Sjögren syndrome")[0]).toBe("sjögren syndrome");
expect(buildQueries("sepsis")).toEqual(["sepsis"]);
```

- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/pubmed/query.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 3: Write it.** Normalise with NFKC and lower-case the text, then match `/[\p{L}\p{N}]+/gu`. `STOP_WORDS` is PaperGraph's list from `hybrid.py`. `QUESTION_WORDS` is exactly: well compare compared comparing versus vs predict predicts predicting patient patients people model models reduce reduces improve improves affect affects effect effects study studies evidence best good better there any can could show shows reported report.
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Commit point:** `feat: fixed PubMed query rules`

### Task 6: PubMed client and parser (T-012, part 2; R1, R2, R9, R19, R20; AC4, AC5)

**Files:** Create `web/lib/types.ts` and `web/lib/pubmed/{client,parse}.ts`. Copy `reference/papergraph/tests/fixtures/papers/pubmed_efetch.xml` to `web/tests/fixtures/`, and add the synthetic `pubmed_edge_cases.xml`. Test: `web/tests/pubmed/{client,parse}.test.ts`, with the jsdom environment for parsing.

**Interfaces:**
- Uses: `allowedFetch` (Task 1) and `buildQueries` (Task 5)
- Produces: `interface PubmedRecord { pmid: string; title: string; abstract: { label: string | null; text: string }[]; mesh: { code: string; name: string }[]; keywords: string[]; articleTypes: string[]; journal: string; year: number | null; retracted: boolean }`
- Produces: `parsePubmed(xml: string): PubmedRecord[]`. It throws `PubmedFormatError` for bad XML or a reply that isn't a `PubmedArticleSet`
- Produces: `type SearchResult = { query: string; translation: string; count: number; pmids: string[]; tried: { query: string; count: number }[] }`
- Produces: `class PubmedClient` with a constructor that takes `{ fetch, now, sleep }`, and methods `search(queries: string[], signal?: AbortSignal): Promise<SearchResult>` and `fetchRecords(pmids: string[], signal?: AbortSignal): Promise<PubmedRecord[]>`
- Produces: `class PubmedUnavailableError extends Error` for network, server, "too many requests" and reply-format failures

- [ ] **Step 1: Write the parser tests.** For the shared file, check each PMID, title, year, journal, MeSH name and abstract text against what `parse_pubmed` returns for it. Copy those expected values into the test by hand, without running PaperGraph. In the edge-case file, cover a missing abstract, labels, MeSH terms and year; `<i>` and `<sup>` inside text; a `MedlineDate`; and two retraction signs: the "Retracted Publication" article type and a `CommentsCorrections` entry with `RefType="RetractionIn"`. A retraction notice itself isn't marked as a retracted paper. Both bad XML and `<html>Error</html>` throw `PubmedFormatError`.
- [ ] **Step 2: Write the client tests.** Use a fake clock and fake `fetch`:
  - Four requests start at least 334 ms apart, even when they're called together.
  - A 429 is retried once, through the same rate limiter. A second 429, a 500 or a failed request gives `PubmedUnavailableError`.
  - Search results of 1, 11 and 154 stop after the second search, because 11 is at least `MIN_RESULTS`, and use its 11 results. Results of 4, 4 and 4 use the first query.
  - `translation` is the reply's `querytranslation`, or an empty string if it's missing. A search uses `sort=relevance`, `retmax=100`, `retmode=json` and `tool=papergraph-lite`, with no `email` or `api_key`. An empty list of queries or PMIDs sends nothing.
  - Records come back in PubMed's search order, whatever order the XML uses. An error in a 200 reply gives `PubmedUnavailableError`, not an empty result. Cancelling a request stops any retry.
- [ ] **Step 3: Check that they fail:** `npm --prefix web test -- tests/pubmed`. Expected: the new tests FAIL on their checks, and Task 5's still pass.
- [ ] **Step 4: Write both files.** Parse with `DOMParser`, and treat a `parsererror` element as bad XML. Read only each article's own fields, never its reference list.
- [ ] **Step 5: Check that they pass.** Run the Step 3 command. Expected: PASS.
- [ ] **Step 6: Commit point:** `feat: live PubMed client and parser`

### Task 7: Evidence sentences and highlights (T-013, part 1; R3, R5, AC6)

**Files:** Create `web/lib/evidence/{sentences,highlight,criteria}.ts` and `web/components/results/highlighted-text.tsx`. Test: `web/tests/evidence/highlight.test.ts`.

**Interfaces:**
- Produces: `interface EvidenceSentence { id: string; pmid: string; section: string | null; text: string }`. The ID is `${pmid}:${n}`, counting from 1
- Produces: `splitSentences(record: PubmedRecord): EvidenceSentence[]` and `topSentences(sentences: EvidenceSentence[], terms: string[], n: number): EvidenceSentence[]`, which orders by number of different terms matched and then by position
- Produces: `interface Span { start: number; end: number }`, `findSpans(text: string, terms: string[]): Span[]` (sorted, with no overlaps) and `criteriaSentences(sentences: EvidenceSentence[]): EvidenceSentence[]`

- [ ] **Step 1: Write the failing tests.**
  - `"AUC was 0.71 (95% CI 0.69-0.73). Next."` gives two sentences. `vs.`, `e.g.` and `et al.` don't end one.
  - Each sentence's text appears exactly in its record.
  - Matching ignores case and uses whole words: `failure` doesn't match `failures`, and `heart failure` matches as a phrase. `c++` is treated as plain text. Overlapping matches become one span.
  - `<img src=x onerror=alert(1)>` appears as text when shown with `react-dom/server`, and no `<img` is created.
  - `"Patients aged 65 or older were included."` and `"We excluded patients with dialysis."` are criteria. `"These factors were included in the model."` isn't.
- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/evidence/highlight.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 3: Write them.** The terms are the key terms plus the quoted phrases in PubMed's `querytranslation`, without their field tags. `SearchResult.translation` (Task 6) holds that text. Criteria need an inclusion or exclusion word (`included`, `excluded`, `eligible`, `inclusion criteria` or `exclusion criteria`) and a group word (`patients`, `participants`, `adults`, `individuals`, `subjects`, `admissions` or `hospitalizations`).
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Commit point:** `feat: evidence sentences and safe highlights`

### Task 8: Metrics and study type (T-013, part 2; R4, R6, AC7)

**Files:** Create `web/lib/evidence/{metrics,study-type}.ts`. Test: `web/tests/evidence/metrics.test.ts`.

**Interfaces:**
- Uses: `EvidenceSentence` (Task 7)
- Produces: `interface Metric { kind: "auc" | "or" | "hr" | "rr" | "n" | "follow_up"; value: number; unit: "days" | "months" | "years" | null; interval: [number, number] | null; raw: string; sentenceId: string }`
- Produces: `extractMetrics(sentences: EvidenceSentence[]): Metric[]` and `studyType(record: PubmedRecord): { label: string; source: "article_type" | "mesh" | null }`

- [ ] **Step 1: Write the failing tests** as a table, with one sentence in each row:

| Text | Expected |
|---|---|
| `AUC 0.705 (95% CI 0.69-0.72)` | `auc` 0.705, interval [0.69, 0.72] |
| `C-statistic of 0·71` | `auc` 0.71 |
| `AUROC 0.78 vs 0.61 for LACE` | Two `auc` values, 0.78 and 0.61 |
| `HR, 0.74; 95% CI, 0.65 to 0.85` | `hr` 0.74, interval [0.65, 0.85] |
| `adjusted odds ratio 1.20 (1.05–1.37)` | `or` 1.2, interval [1.05, 1.37] |
| `a total of 27,714 patients`; `(n = 412)` | `n` 27714; `n` 412 |
| `median follow-up of 2.4 years` | `follow_up` 2.4, unit `years` |
| `AUC did not differ (p = 0.80)`; `AUC improved by 5%`; `p = 0.80`; `In 2018, AUC was reported`; `AUC 1.7`; `heart rate (HR) 72 bpm`; `OR 12 operating room` | Nothing |

  Every `raw` value must be exact text from its sentence. An interval is kept only if its low end is no more than its high end and the value is between them. `Cohort Studies` from MeSH gives "Cohort study" and `mesh`. `Randomized Controlled Trial` from the article types wins over any MeSH term. With neither, the result is "Not labelled" and `null`.
- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/evidence/metrics.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 3: Write the rules.** AUC values must be from 0.5 to 1 with at least two decimal places, and come directly after an AUC name, allowing only `,` `:` `=` `of` `was`. A second value counts only if it comes directly after `vs`, `versus` or `compared with` and follows the first value. Ratios must be above 0 and have a decimal point. They must follow their name directly, allowing only `,` `:` `=` `of` `was`. `n` must come from `n =` or from a number directly before a group word (Task 7). Keep every value in text order, and leave out anything unclear.
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Commit point:** `feat: metrics and study type from abstracts`

### Task 9: Graph, results screen and citation counts (T-014; R1 to R10, R16, R20; AC8, AC9)

**Files:** Create `web/lib/{icite,graph}.ts` and `web/components/results/{search-form,article-card,results-table,filters,results-screen}.tsx`. Change `web/app/page.tsx`. Use the copies of PaperGraph's answer screen as layout examples only. Test: `web/tests/{icite,graph}.test.ts`, `web/e2e/{results,guards}.spec.ts`.

**Interfaces:**
- Uses: everything from Tasks 4 to 8
- Produces: `citationCounts(pmids: string[], signal?: AbortSignal): Promise<Map<string, number>>`. If iCite fails, it returns an empty map
- Produces: `interface ArticleView { record: PubmedRecord; rank: number; sentences: EvidenceSentence[]; top: EvidenceSentence[]; criteria: EvidenceSentence[]; metrics: Metric[]; studyType: ReturnType<typeof studyType>; citations: number | null }`
- Produces: `type SearchOutcome = { status: "ok"; search: SearchResult; articles: ArticleView[] } | { status: "stopped"; reason: "empty" | "phi" | "scope" | "no_topic"; message: string } | { status: "error"; code: "pubmed_unavailable" }`
- Produces: `runSearch(input: { question: string; query?: string }, deps: { client: PubmedClient }, signal?: AbortSignal): Promise<SearchOutcome>`. It uses a `StateGraph` from `@langchain/langgraph/web` and `RECURSION_LIMIT`. The node order is SPEC-001 §5's. It ends after `extract`, with every `citations` set to `null`
- Produces: `addCitations(articles: ArticleView[], counts: Map<string, number>): ArticleView[]`, in `icite.ts`. The screen calls it once the counts arrive, so results never wait for iCite

- [ ] **Step 1: Write the failing unit tests.** Questions stopped by the input guard, scope guard or no-topic check make zero client calls, and the screen makes zero iCite calls. **An edited query goes through the same guards and is sent exactly as written.** A PubMed failure gives `pubmed_unavailable`. With an empty map, `addCitations` keeps every article with `citations: null`. A count of 0 stays 0. PubMed's order is kept. No tracing code is used, and no LangChain tracing setting is read from the page.
- [ ] **Step 2: Write the browser tests,** with made-up replies:
  - **Results:** cards and table rows show the same papers after filtering. Missing values say "Not stated in the abstract", and missing counts say "Not available". Retracted papers are marked. The page says "PubMed order", and each PubMed link opens the right PMID.
  - **Search:** the sent query is visible and can be edited. A slow first search can't replace a faster second one. No results, errors with a retry, and the loading state all appear correctly.
  - **Guards:** a question with an MRN, and one asking for patient advice, make no outside requests.
  - **Access:** the form, filters and cards work by keyboard, and the page doesn't scroll sideways at 375 px.
- [ ] **Step 3: Check that the unit tests fail:** `npm --prefix web test -- tests/icite.test.ts tests/graph.test.ts`. Expected: FAIL on the checks. Max runs the browser tests, which should also fail on their checks.
- [ ] **Step 4: Write the code.** Cancel the old search when a new one starts, and show a reply only if it belongs to the latest search. Show the results first, then add the citation counts.
- [ ] **Step 5: Check that they pass.** Run Step 3's command, then `npm --prefix web test`. Expected: PASS. Max runs `npm --prefix web run e2e`.
- [ ] **Step 6: Commit point:** `feat: live search results`

### Task 10: Diagnostics and privacy notice (T-015; R17, R22, AC10)

**Files:** Create `web/lib/diagnostics.ts` and `web/components/{diagnostics-panel,privacy-notice}.tsx`. Change the results screen. Test: `web/tests/diagnostics.test.ts`, `web/e2e/results.spec.ts`.

**Interfaces:** Produces `interface RunLog { at: string; steps: { name: string; ms: number; code: string }[]; resultCount: number }`, `record(run: RunLog): void`, `list(): RunLog[]`, `exportJson(): string` and `clear(): void`.

- [ ] **Step 1: Write the failing tests.** The 51st run removes the oldest. Extra fields, including `question` and `query`, aren't saved. Bad saved data gives an empty list. If storage is blocked, nothing throws. In the browser test, search for a made-up phrase. Then check that the phrase, the query and the article text aren't in local storage or the download.
- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/diagnostics.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 3: Write it.** Build each saved run from a fixed list of fields. The privacy notice, beside the question box, covers only what M1 sends: search terms to NCBI, PMIDs to NCBI and iCite, and the visitor's IP address to each service. It says that an edited query is sent as written, and asks visitors not to enter patient information. It doesn't mention a model. M2 adds that part.
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS. Max runs the browser tests.
- [ ] **Step 5: Commit point:** `feat: local diagnostics and privacy notice`

### Task 11: M1 scoring scripts (T-010, T-016; SPEC-001 §6)

**Files:** Create `web/scripts/{score-search,score-metrics}.ts`, `web/lib/scoring.ts` and `eval/schema.md` (the file format named in `eval/README.md`). Max writes `eval/questions.json`, `eval/relevance.json` and `eval/metric_labels.json`. Test: `web/tests/evals/scoring.test.ts`.

**Interfaces:**
- Questions: `{ id, question }[]`
- Relevance: `{ questionId, pmid, rating: 0 | 1 | 2 }[]`. For M1, 1 or 2 counts as relevant
- Labels: `{ pmid, metrics: { kind, value, unit }[] }[]`. A paper with no metrics has an empty list
- Produces: `scoreSearch(runs, ratings)` → `{ returned, hitAt5, total, unrated }`, and `scoreMetrics(found, labels)` → `{ precision, recall, correct, found, labelled }`. A metric matches if its PMID, kind, value and unit all match, and each label can match only once

- [ ] **Step 1: Write the failing tests.** They cover exact matches, duplicates, wrong units and papers with no metrics. If nothing was found, precision is `null`, which is **not a pass**. Any unrated top-5 paper makes the result incomplete. Fewer than 10 questions or 30 labelled abstracts isn't a pass. A failed search counts as a failure.
- [ ] **Step 2: Check that they fail:** `npm --prefix web test -- tests/evals/scoring.test.ts`. Expected: FAIL on the checks.
- [ ] **Step 3: Write it.** Add `score:search` and `score:metrics` npm scripts, and choose and pin a way to run TypeScript in a decision for Max. Each script fetches live records, prints the score and threshold, and saves the date, query, PMIDs and scores in `eval/results/`. It doesn't save article text. The scripts use `jsdom` for `DOMParser`, and exit with an error if the threshold isn't met.
- [ ] **Step 4: Check that they pass.** Run the Step 2 command. Expected: PASS.
- [ ] **Step 5: Run the labelled scores.** Max sets the questions **before** seeing any results. `score:search` then lists unrated papers for Max to rate, and runs again on the **same saved PMIDs**. Max chooses the 30 abstracts and adds the metric labels **without seeing what the app finds**. If a score misses its threshold, record it, fix the cause and test on **new** questions or labels. Don't reuse the failed set as proof.
- [ ] **Step 6: Commit point:** `test: M1 scoring scripts`

### M1 gate

- [ ] Run every unit, type, lint, build and CSS check. Max runs the browser tests and tries the built site with three live questions.
- [ ] Check every M1 threshold, AC3 to AC10, and an independent review of the whole of M1.
- [ ] Before any first push, scan for secrets. Then list exactly what would be published, and check that it has nothing from `reference/`, `evals/` or `data/`, and no article text. Max chooses the repository licence and decides on the release. **Stop here for Max's sign-off.**

---

## Later Milestones (outline only)

Each one needs its own plan, approved by Max. Don't build from this outline.

| Milestone | First step | Then |
|---|---|---|
| **M2** Cited answer | Test 2 or 3 WebLLM models in Chrome on Max's Mac. Record their download size, speed, pass rate and licence. Max chooses the model and approves its host | Build the checks, then the graph, then the answer screen, then the LangSmith evals. Update the privacy notice |
| **M3** Ranking and concepts | Convert and compare a MedCPT copy. Measure its speed on the real host. Max rates papers without seeing which order they came from | Add the MedCPT switch only if it passes. Max checks Athena's terms, and the OMOP file stays unpublished until then |
| **M4** Admin | Choose which scores and deploy records can be public | Build the scheduled search evals, then `/admin`. Compare the privacy notice with the site's real requests |
