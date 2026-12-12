# PaperGraph Lite M3 Implementation Plan: Better Ranking and Concepts
*Created: 2026-12-11 21:06 EST*

**Status: approved (Max, 2026-12-11, APPROVE-M3-PLAN-20261211: "Native, start Task 1").** Execution: in this session (superpowers:executing-plans), one final whole-branch review. Task 1 stops for Max's approval of SPEC-025 before any code.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure whether MedCPT ranks Dana's search results better than PubMed's order, ship a "Rank with MedCPT" switch only if it passes, and build the MeSH-to-OMOP file that Max publishes only after his licence decision.

**Architecture:**
- **MedCPT:** reranking is a pure function `rerankTop()` that takes a scorer. Tests use a fake scorer. The browser uses NCBI's cross-encoder, converted by us to ONNX and run with transformers.js, loaded only after the visitor turns the switch on.
- **Search graph:** unchanged. PubMed's order stays the default (R10).
- **OMOP file:** a small Python builder reads `vocabulary.concept` and `vocabulary.concept_relationship` as `omop_agent_ro` and writes a JSON file of whole-number IDs, with no names. Max runs it.

**Tech Stack:**
- TypeScript, Next.js 16.4.6 static export, Vitest 5.1.2, Playwright
- `@huggingface/transformers` 4.3.2 (SPEC-002 D10, M3 only)
- Python 3.11 for the OMOP builder and the dev-only MedCPT conversion

**Spec:**
- `docs/specs/SPEC-001-project.md`: R10, R11, R20, §3, §6 (the MedCPT and MedCPT copy rows), §7 (the M3 row), AC15, AC16, open question 2
- `docs/specs/SPEC-002-browser-only-stack.md`: D5, D10, D11
- `docs/briefs/OMOP_FILE_LICENCE_BRIEF_12012026.md`
- The M3 setup choices go into a new decision spec, `SPEC-025`, written in Task 1. The OMOP publishing outcome goes into `SPEC-026`, written in Task 6.

**Tracker:**

| Plan tasks | Tracker task |
| -- | -- |
| Tasks 1 to 5 | T-030 |
| Task 6 | T-031 |
| Tasks 7 and 8 | T-032 |
| Task 9 | M3.G |

## Global Constraints

**Where and how work happens**
- Work only in `13_PAPERGRAPH_LITE/`. **Agents don't run git.** At each commit point, give Max the exact command, ending with the session's attribution line.
- Write each test first and see it fail on the expected assertion. Never weaken a test, threshold or fixture.
- After each file, give its WHAT, WHY and HOW. Use `/issue-log` for any problem that takes more than one try.

**Data and what stays out of the repository**
- Tests and fixtures are synthetic. Synthetic `concept_id` values are taken from the local range (2,000,000,000 and up) and labelled synthetic in a comment.
- Never save abstracts, article text, keys or local paths in the repository. Eval files hold questions, PMIDs, ratings, scores and timings only.
- The OMOP file stays out of git and off the site until SPEC-026 allows it. It is built to `data/local/`, which Task 7 adds to `.gitignore`.
- Connect to Postgres only as `omop_agent_ro`. Never touch `mimiciv_note` or `ACTION-PLAN/DATASETS/`. Report aggregate counts only.

**Fixed thresholds (SPEC-001 §6, set before the first run)**
- **Ranking quality:** mean nDCG@10 from Max's 0 to 2 ratings is at least **0.05** above PubMed's order, rated without seeing which order a paper came from.
- **Speed:** ranking 50 papers takes a median of at most **15 s** on Max's Mac, after the model loads.
- **Copy check:** on **20** public test pairs, the browser model ranks the papers in the same order as NCBI's model at revision `71caf65d4927987813984f54c284405a13fcca49`.

**Ranking rules (R10, R20)**
- `RERANK_TOP` is 50. Only the first 50 papers in PubMed's order are reranked; the rest keep their PubMed order below them.
- PubMed's order is the default. MedCPT failing never removes or hides results.
- `SHOW_MEDCPT` starts `false` in `web/lib/config.ts`. It changes only by a decision row that names a passing `score-rank` result file (Task 5).

**Site rules**
- The site reaches only `ALLOWED_ORIGINS` plus its own address. New model hosts go into `ALLOWED_ORIGINS`, and the content security policy reads the same list (`cspContent()` in `web/lib/net.ts`).
- Nothing is downloaded for MedCPT before the visitor turns the switch on.
- Pin new npm and Python packages exactly. Show text as React text, never `dangerouslySetInnerHTML`.
- Playwright, Postgres and live-model runs happen in Max's terminal. Until then, report them as "not checked".

## Open Decisions (Max, before the task named)

1. **SPEC-025 (end of Task 1).** Max approves:
   - the model file: our own conversion, hosted where, pinned how
   - the hosts added to the allowlist
   - `RANK_TIMEOUT_S`
   - the card label text
   - the dev-only Python environment
   - the copy-check pairs
   - the rating protocol
2. **Hosting the converted model (Task 4).** Max creates the Hugging Face model repository and uploads the file. Uploading is outward-facing, so Max does it himself.
3. **Ratings (before Task 5).**
   - **Option 1, re-rate everything blind (recommended):** Max rates every paper in either order's top 10, shuffled. This is the cleanest match to "without seeing which order they came from".
   - **Option 2, reuse the M1 ratings:** Max reuses his M1 ratings and rates only the unrated papers. Those M1 ratings were made from PubMed's top 5, so this is less work but carries that bias.
   - The live run in Task 4 gives the real count of ratings needed before Max chooses.
4. **OMOP publishing (Task 6, T-031).** Max picks one of the brief's options:
   - A: keep the file local
   - B: publish the subset without SNOMED
   - Full file: only with a written yes from OHDSI and SNOMED International
5. **Ship the MedCPT switch? (end of Task 5).** This depends only on the result file. If the result passes, setting `SHOW_MEDCPT` to `true` is its own test-first step after the M3 gate, like the public answer.

## Review Focus

1. **Slow or stuck model download** (the browser file is about 111 MB, K5). The switch must fall back to PubMed's order with the fallback label after `RANK_TIMEOUT_S`, and the results stay usable. The test goes in Task 2.
2. **The visitor turns the switch off, or searches again, while scoring is still running.** The late MedCPT result must not replace the order now on screen. The test goes in Task 3.
3. **Records with no abstract (3 of 100 in K2) or no English title** (SPEC-012 D6). The scorer gets the text that exists, never the fixed missing-title message, and the paper is still ranked. The test goes in Task 2.
4. **The scorer returns the wrong number of scores, or `NaN`.** Treat it as a failure: PubMed's order with the fallback label. The test goes in Task 2.
5. **A MeSH code that isn't a descriptor, or a mapping list that would be empty.** Such a code must stay out of the file and show as unmapped. The validator rejects an empty list. The tests go in Tasks 7 and 8.

---

### Task 1: SPEC-025, the M3 setup (decision spec, no code)

**Files:**
- Create: `docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md`, from `docs/specs/SPEC-NNN-decision.md`
- Modify: `00_PROJECT_TRACKER/decisions.md` (a proposal row; Max's acceptance is added only when he states it)

**Interfaces:**
- Produces: the values every later task copies. Until Max approves, each of them is written `<pin>` in code comments and nowhere hard-coded.

- [ ] **Step 1: Write SPEC-025 with these decisions.** Each one gets its options, tradeoffs and the value proposed:

| # | Decision | Proposed value |
| -- | -- | -- |
| D1 | **Model file** | Our ONNX conversion of `ncbi/MedCPT-Cross-Encoder` at `71caf65d4927987813984f54c284405a13fcca49`, quantization `<pin>`, in a Hugging Face model repository under Max's account `<pin>`, pinned by commit and sha256. The unlicensed `SigmaHealth` copy is not used (§3) |
| D2 | **Package** | `@huggingface/transformers` 4.3.2, exact, loaded only through a dynamic `import()` in `web/lib/rank/medcpt-model.ts` after the switch is turned on |
| D3 | **Hosts** | The origins the model download actually uses, measured in Task 4 (`https://huggingface.co` is already allowed). They go into `ALLOWED_ORIGINS` and so into the content security policy |
| D4 | **Budget** | New `RANK_TIMEOUT_S`, proposed **60**, covering the scoring of the top 50 after the model loads. On timeout, PubMed's order comes back |
| D5 | **Scorer input** | The pair is `[query, title + " " + abstract text]`, with the abstract parts joined by spaces. The title is left out when `titleSource` is `"missing"`. The text is truncated at 512 tokens, as PaperGraph's `RERANK_MAX_LENGTH`. Scores are rounded to 4 decimals, and ties keep PubMed's order |
| D6 | **Dev-only Python** | `tools/medcpt/` (convert and reference-score) runs in its own environment that Max installs. It is never shipped and isn't in `pyproject.toml`. This widens SPEC-001 §4's "Python only for the OMOP file" |
| D7 | **Copy check** | 20 synthetic pairs: 4 queries × 5 passages written for this test, in `eval/medcpt_pairs.json`. NCBI's scores are frozen in `eval/medcpt_reference_scores.json`. Pass means the same order for every query |
| D8 | **Rating protocol** | For each of the 10 questions in `eval/questions.json`, take the union of both orders' top 10. Shuffle it with a fixed seed and show no rank or order. Ratings are 0 to 2. Open Decision 3 settles whether the M1 ratings are reused |
| D9 | **Switch and labels** | `SHOW_MEDCPT = false`, plus the test-only flag `NEXT_PUBLIC_TEST_MEDCPT=1`. Card labels, exact text: `Order: PubMed's`, `Order: MedCPT (top 50)`, and `Order: PubMed's (MedCPT didn't load)` |
| D10 | **OMOP builder tools** | `psycopg[binary]` `<pin>` and `click` `<pin>` in a `[project.optional-dependencies] omop` group. The builder takes MeSH descriptor codes (`D` + digits) with a valid `Maps to` to a standard, valid concept |

- [ ] **Step 2: Add a proposal row to `decisions.md`.** Run `python3 -I ~/.claude/docwriter/md_toc.py` on the spec if it has headings for a contents block.
- [ ] **Step 3: Stop for Max's approval of SPEC-025.** Then replace each `<pin>` that Max settled.
- [ ] **Step 4: Commit.** Files: the spec and `decisions.md`. Message: `docs: SPEC-025 M3 setup for the MedCPT experiment and OMOP builder`.

### Task 2: Ranking core and nDCG (AC15)

**Files:**
- Create: `web/lib/rank/medcpt.ts`, `web/lib/rank/ndcg.ts`
- Test: `web/tests/rank/medcpt.test.ts` (AC15), `web/tests/rank/ndcg.test.ts`
- Modify: `web/lib/config.ts` (add `RANK_TIMEOUT_S` from SPEC-025 D4)

**Interfaces:**
- Consumes: `ArticleView` from `web/lib/graph.ts` (`record`, and `rank`, the 1-based PubMed position), `RERANK_TOP` and `RANK_TIMEOUT_S` from config
- Produces, from `web/lib/rank/medcpt.ts`:

  ```ts
  export type PairScorer = (query: string, texts: string[]) => Promise<number[]>;
  export type RankOrder = "pubmed" | "medcpt" | "pubmed-fallback";
  export interface RerankResult { articles: ArticleView[]; order: RankOrder; }
  export function pairText(record: PubmedRecord): string;
  export function rerankTop(query: string, articles: ArticleView[], scorer: PairScorer,
    opts?: { top?: number; timeoutMs?: number; signal?: AbortSignal }): Promise<RerankResult>;
  ```

- Produces, from `web/lib/rank/ndcg.ts`: `export function ndcgAt(gains: number[], k: number): number`. `gains` are ratings in the order shown; the ideal order is the same gains sorted in descending order; the gain is `2^rel − 1` with a log2 discount; an all-zero list gives `0`.

- [ ] **Step 1: Write the failing tests.**
  - `medcpt.test.ts`, each with a fake scorer:
    - **repeatable:** the same input twice gives the same PMID order
    - **ties:** equal scores keep PubMed's order
    - **only the top is reranked:** only the first `top` papers are reordered, and the rest keep their order after them
    - **fewer papers than `top`:** a list shorter than `top` works, and an empty list returns `order: "pubmed"`
    - **scorer fails:** the scorer throwing gives PubMed's order and `order: "pubmed-fallback"`
    - **timeout:** a scorer slower than `timeoutMs` gives `"pubmed-fallback"` (Review Focus 1)
    - **bad scores:** a wrong score count, or a `NaN`, gives `"pubmed-fallback"` (Review Focus 4)
    - **no abstract or title:** `pairText` handles a record with no abstract, and one with `titleSource: "missing"` never contains the missing-title message (Review Focus 3)
    - **rounding:** scores that differ only after the 4th decimal count as a tie
  - `ndcg.test.ts`:
    - `ndcgAt([2,1,0], 10) === 1`
    - `ndcgAt([0,0,0], 10) === 0`
    - `ndcgAt([0,2], 2)` equals the hand-computed `(3/log2(3)) / 3`
    - only the first `k` entries count
- [ ] **Step 2: Run them and see them fail.** Run: `cd web && npx vitest run tests/rank`. Expected: FAIL, because the modules don't exist.
- [ ] **Step 3: Implement `pairText`, `rerankTop` and `ndcgAt`.** Use `Promise.race` against a timer for the timeout. Sort by `(-roundedScore, rank)`.
- [ ] **Step 4: Run the checks.** Run: `cd web && npx vitest run tests/rank && npx tsc --noEmit && npx eslint lib/rank tests/rank`. Expected: PASS and clean.
- [ ] **Step 5: Commit.** Files: the four files and `config.ts`. Message: `feat: rerankTop with PubMed fallback and nDCG@10 (AC15)`.

### Task 3: Browser model and the switch, off by default

**Files:**
- Create: `web/lib/rank/medcpt-model.ts`, `web/scripts/build-medcpt-eval.mjs`
- Modify:
  - `web/lib/config.ts`: `SHOW_MEDCPT`, `medcptShown()`, the model pins, and the hosts from SPEC-025
  - `web/components/results/results-screen.tsx` and `web/components/results/article-card.tsx`: the switch and the order label
  - `web/package.json`: the exact `@huggingface/transformers` pin and the `build:medcpt-eval` script
- Test: `web/tests/rank/switch.test.ts`, `web/tests/config.test.ts`, `web/tests/allowlist.test.ts`

**Interfaces:**
- Consumes: `rerankTop`, `PairScorer` and `RankOrder` (Task 2)
- Produces: `export function loadMedcptScorer(onProgress?: (fraction: number) => void): Promise<PairScorer>` in `medcpt-model.ts`, and `export function medcptShown(): boolean`, which reads `SHOW_MEDCPT || NEXT_PUBLIC_TEST_MEDCPT === "1"` in `config.ts`. The order label shows one `RankOrder`, with the exact text from SPEC-025 D9.

- [ ] **Step 1: Write the failing tests.**
  - **Config:** `SHOW_MEDCPT === false`, and `medcptShown()` is true only with the flag set.
  - **Allowlist:** the SPEC-025 D3 hosts are in `ALLOWED_ORIGINS` and in `cspContent()`.
  - **`switch.test.ts`,** using an injected fake scorer:
    - the switch is absent when `medcptShown()` is false
    - with the flag, turning it on reorders the cards and shows `Order: MedCPT (top 50)`
    - a failing scorer shows `Order: PubMed's (MedCPT didn't load)` with every card still present
    - turning it off before the scorer resolves leaves PubMed's order and label on screen (Review Focus 2)
  - **Source scan:** `@huggingface/transformers` appears only in `medcpt-model.ts`, and only inside a dynamic `import(`.
- [ ] **Step 2: Run them and see them fail.** Run: `cd web && npx vitest run tests/rank tests/config.test.ts tests/allowlist.test.ts`. Expected: FAIL on the new assertions only.
- [ ] **Step 3: Implement.**
  - `npm install --save-exact @huggingface/transformers@4.3.2`. This changes the lockfile, so Max sees it in the diff.
  - Write the loader with the SPEC-025 D1 model id, revision and file. It uses the transformers.js text-classification pipeline on pairs.
  - Add the switch component. It keeps an abort controller per request, so a stale result is dropped.
  - `build-medcpt-eval.mjs` builds into `web/out-medcpt-eval/` with `NEXT_PUBLIC_TEST_MEDCPT=1`. Add that folder to `.gitignore`.
- [ ] **Step 4: Run the full checks.** Run: `cd web && npx vitest run && npx tsc --noEmit && npx eslint . && npm run build`. Expected: all pass.
- [ ] **Step 5: Run the existing builds' checks.** Max runs `npm run build:e2e && npx playwright test`. Expected: the metrics-off and network specs still pass, because the deployed build has no switch.
- [ ] **Step 6: Commit.** Files: the files above plus `package-lock.json` and `.gitignore`. Message: `feat: MedCPT switch behind SHOW_MEDCPT=false, browser scorer loaded on demand`.

### Task 4: Conversion, copy check and the live ranking run (Max's terminal)

**Files:**
- Create:
  - `tools/medcpt/README.md`: install and run steps, no local paths
  - `tools/medcpt/convert.py` and `tools/medcpt/reference_scores.py`: dev-only (SPEC-025 D6)
  - `eval/medcpt_pairs.json`: 20 synthetic pairs, written in this task
  - `tests/test_medcpt_pairs.py`: the pairs file's schema test
  - `web/e2e/medcpt-live/copy-and-run.spec.ts` and `web/playwright.medcpt-live.config.ts`
- Produces: `eval/medcpt_reference_scores.json`, then `eval/results/rank-run-<timestamp>.json` with, per question:
  - the query and date
  - PubMed's top 50 PMIDs
  - MedCPT's order of those PMIDs
  - the scoring time in ms
  - the copy-check verdict per query

  It holds no text.

- [ ] **Step 1: Write the pairs file and a schema test.** Add `tests/test_medcpt_pairs.py`: exactly 4 queries × 5 passages, unique ids, and passages that are synthetic sentences under 400 characters. Run it and see it fail, then write the file, then see it pass.
- [ ] **Step 2: Max installs the dev environment.** He runs `reference_scores.py` (NCBI's PyTorch model at the pinned revision) to write `eval/medcpt_reference_scores.json`, then runs `convert.py` and uploads the ONNX file to the SPEC-025 D1 repository (Open Decision 2). Max records the file's sha256 and the repository commit in SPEC-025 D1.
- [ ] **Step 3: Write the live spec.** It runs against `out-medcpt-eval`, in two parts:
  - **Copy check:** score the 20 pairs in Chrome and compare each query's order with the reference file.
  - **Live run:** for each question in `eval/questions.json`, search, rerank the top 50, time the scoring after load, and write the `rank-run` file.

  It records the origins the page actually requested, so they can be checked against SPEC-025 D3.
- [ ] **Step 4: Max runs the live checks.** He runs `npm run build:medcpt-eval && npx playwright test -c playwright.medcpt-live.config.ts`. Expected: a `rank-run` file, the copy check true for all 4 queries, and no blocked requests. If the copy check fails, open an issue-log entry. Don't relax the check.
- [ ] **Step 5: Commit.** Files: the `tools/medcpt/` files, the pairs and reference files, the spec and config, and the `rank-run` file. Message: `test: MedCPT copy check and live ranking run`.

### Task 5: Blind rating sheet and the score (T-030 result)

**Files:**
- Create: `web/scripts/rank-sheet.ts` and `web/scripts/score-rank.ts`
- Test: `web/tests/rank/score-rank.test.ts`
- Modify: `eval/relevance.json` (Max's new ratings appended, no rows deleted) and `web/package.json` (the `rank:sheet` and `score:rank` scripts)
- Produces: `eval/results/score-rank-<timestamp>.json` with:
  - nDCG@10 per question for both orders, and both means and their difference
  - the median scoring time
  - the copy-check verdict
  - unrated pairs listed, with the verdict `INCOMPLETE`
  - `verdict: "PASS" | "FAIL" | "INCOMPLETE"`

- [ ] **Step 1: Write the failing tests.** In `score-rank.test.ts`, with a synthetic run file and ratings:
  - **PASS:** a difference of at least 0.05, a median of at most 15000 ms and the copy check true gives `PASS`
  - **FAIL:** a difference of 0.049 gives `FAIL`
  - **INCOMPLETE:** one unrated top-10 paper gives `INCOMPLETE`
  - **Copy check:** a failed copy check gives `FAIL` even with a good nDCG
  - **Blind sheet:** the sheet builder's output has no rank or order field, and is in the same shuffled order on every run (fixed seed)
- [ ] **Step 2: Run them and see them fail.** Then implement both scripts, then run `cd web && npx vitest run tests/rank` and see them pass.
- [ ] **Step 3: Write the sheet.** Run `npm run rank:sheet -- --from eval/results/rank-run-<ts>.json`. It writes the rating sheet to the session scratchpad, never into the repository, because it shows abstract text. Max rates it, following Open Decision 3.
- [ ] **Step 4: Score it.** Append the ratings and run `npm run score:rank -- --from <run file>`. Report the verdict and the numbers exactly.
- [ ] **Step 5: Record the outcome.** Write the MedCPT outcome row in `decisions.md` with Max's words:
  - **PASS:** "switch may ship". The `SHOW_MEDCPT` change is a later test-first step.
  - **FAIL:** "switch not shipped". The code stays behind the flag.
- [ ] **Step 6: Commit.** Files: the scripts, the test, `relevance.json`, the score file and `decisions.md`. Message: `test: MedCPT blind ratings and nDCG@10 score (T-030)`.

### Task 6: OMOP publishing decision (T-031, Max)

**Files:**
- Create: `docs/specs/SPEC-026-omop-file-publishing.md`, written from Max's choice
- Modify: `00_PROJECT_TRACKER/decisions.md` and the brief's Open Items (a dated addendum; never rewrite the brief)

- [ ] **Step 1: Bring Max the facts.** Re-check the brief's open items: whether OHDSI or SNOMED International has answered in writing (Max knows), and the counts once Task 7's builder has run. Bring them to Max with options A, B and full, as the brief sets out.
- [ ] **Step 2: Max records his choice.** It goes in `decisions.md` as DECISION-OMOP-FILE-<date>.
- [ ] **Step 3: Write SPEC-026 from his choice.** It holds the option chosen, the exact attribution text (NLM as the source, the MeSH version, the Athena release date, no endorsement), where the file goes on the site if published, and whether `--exclude-vocabulary SNOMED` is used.
- [ ] **Step 4: Commit.** Files: SPEC-026, `decisions.md` and the brief. Message: `docs: SPEC-026 OMOP file publishing decision (T-031)`.

### Task 7: MeSH-to-OMOP builder (AC16)

**Files:**
- Create: `scripts/build_mesh_omop.py`
- Test: `tests/test_mesh_omop.py`
- Modify: `pyproject.toml` (the `omop` optional group from SPEC-025 D10), `.gitignore` (`/data/local/`) and `Makefile` (an `omop-file` target)

**Interfaces:**
- Produces:

  ```python
  def fetch_mappings(conn, exclude_vocabularies: Sequence[str] = ()) -> dict[str, list[int]]
  def fetch_versions(conn) -> dict[str, str]   # {"mesh": ..., "vocabulary": ...}
  def build_file(mappings: Mapping[str, list[int]], versions: Mapping[str, str], built_on: str) -> dict
  def validate_file(doc: Mapping) -> None      # raises ValueError
  ```

  The file shape is `{"meta": {"mesh_version", "vocabulary_version", "built_on", "attribution"}, "map": {"D003924": [<int>, ...]}}`. Codes are sorted, IDs are sorted and unique, and there are no names. A code absent from `map` is unmapped. The site reads the file this way in Task 8.

- [ ] **Step 1: Write the failing tests.** Use in-memory SQLite attached as `vocabulary`, with synthetic rows (IDs ≥ 2,000,000,000):
  - **the mapping rule:** only `Maps to` rows count, and only to a target with `standard_concept = 'S'`, where both concepts have `invalid_reason IS NULL`
  - **descriptors only:** supplementary `C…` codes are left out (Review Focus 5)
  - **unmapped codes stay out:** a code with no valid mapping is absent from `map`
  - **several targets:** they come out sorted and unique
  - **excluding a vocabulary:** `exclude_vocabularies=("SNOMED",)` drops SNOMED targets, and a code left with no targets is dropped
  - **the validator rejects bad files:** a string ID, a float, a `concept_name` key anywhere, an empty list (Review Focus 5) and a malformed code
  - **no names in the output:** the written JSON contains no `"name"` substring
  - **Live test (`live_db`):** a test marked `live_db` runs the builder against `ohdsi_learning` as `omop_agent_ro` and checks only that `validate_file` passes
- [ ] **Step 2: Run them and see them fail.** Run: `.venv/bin/python -m pytest -q tests/test_mesh_omop.py`. Expected: FAIL on the import.
- [ ] **Step 3: Implement.**
  - Write one SQL query with `vocabulary.`-qualified table names, so it runs unchanged on SQLite and Postgres.
  - Add the Click CLI: `--out PATH`, `--exclude-vocabulary` (repeatable), and the connection through `PG*` environment variables over the Unix socket, no password.
  - Print aggregate counts: codes, mapped codes, target IDs by vocabulary.
- [ ] **Step 4: Run the checks.** Run: `.venv/bin/python -m pytest -q`. Expected: all pass (101 earlier, plus the new tests). Max then runs `make omop-file`, which writes `data/local/mesh_omop.json` and prints the counts. The counts go to Task 6. The file stays local.
- [ ] **Step 5: Commit.** Files: the script, the test, `pyproject.toml`, `.gitignore` and `Makefile`. The built file is not committed. Message: `feat: MeSH-to-OMOP file builder, whole-number IDs only (AC16)`.

### Task 8: Show OMOP IDs on cards (only if SPEC-026 publishes a file)

Skip this task if Max chose option A (keep the file local). Record the skip in the ledger as a ruling.

**Files:**
- Create: `web/lib/omop.ts` and `web/tests/fixtures/mesh_omop.synthetic.json`
- Modify:
  - `web/components/results/article-card.tsx`
  - `web/lib/config.ts`: `SHOW_OMOP`, and the file's site path from SPEC-026
  - `web/public/` (the file, only as SPEC-026 allows)
- Test: `web/tests/omop.test.ts`

**Interfaces:**
- Consumes: the Task 7 file shape
- Produces: `export function omopFor(code: string, map: OmopFile): number[] | "unmapped"` and `export function loadOmopFile(fetcher?): Promise<OmopFile | null>`. `loadOmopFile` returns `null` on any failure (R20).

- [ ] **Step 1: Write the failing tests.**
  - **Mapped code:** a mapped code shows its IDs as plain numbers.
  - **Unmapped code:** a code absent from the map shows `unmapped` (R11, Review Focus 5).
  - **File fails to load:** the cards are unchanged, and the OMOP line reads `Not available`.
  - **Attribution:** the attribution from `meta` appears in the data notice.
  - **Flag off:** with `SHOW_OMOP` false, nothing is fetched.
- [ ] **Step 2: Run, implement, run.** Run `cd web && npx vitest run tests/omop.test.ts` and see it fail, implement, see it pass, then run the full `npx vitest run`, `tsc` and `eslint`.
- [ ] **Step 3: Commit.** Message: `feat: OMOP concept IDs on cards, unmapped codes shown as unmapped (R11)`.

### Task 9: M3 gate (M3.G, Max)

- [ ] **Step 1: Run the gate checks** and quote each result:
  - **AC15:** `cd web && npx vitest run tests/rank/medcpt.test.ts`
  - **AC16:** `.venv/bin/python -m pytest -q tests/test_mesh_omop.py`
  - **Full suites:** vitest, tsc, eslint and pytest
  - **MedCPT result:** the `score-rank` result file and its verdict
  - **Decision rows:** the MedCPT outcome row (Task 5) and DECISION-OMOP-FILE (Task 6)
- [ ] **Step 2: Final whole-branch review.** One reviewer on the most capable model reviews from `git merge-base` to HEAD, with this plan's Review Focus. Critical and Important findings are fixed test-first in one pass.
- [ ] **Step 3: Stop for Max's M3 sign-off.** Max records GATE-M3 in `decisions.md`. Agents never mark the gate.
- [ ] **Step 4: Commit.** Message: `docs: M3 gate run results`.
