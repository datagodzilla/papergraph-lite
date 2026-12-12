# SPEC-027 MedCPT on WebGPU Implementation Plan
*Created: 2026-12-12 16:16 EST*

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the MedCPT switch shippable. The model runs in half precision on WebGPU, a stuck load gives up after a measured budget, and the M3 review's switch findings are fixed. Then the same fair test runs again.

**Architecture:**
- **Converter.** `tools/medcpt/convert.py` makes `onnx/model_fp16.onnx` from the existing fp32 export, and Max uploads it.
- **Worker.** The worker loads the file with `device: "webgpu"` and ends loading with one warm-up call.
- **Page.** A shared loader owns the load budget and forgets a dead or timed-out load. The switch appears only with a `shader-f16` adapter.
- **Checks.** A build-output check keeps the worker and the ONNX runtime out of the public site. The live spec records the GPU adapter, the cold load time and every origin.

**Tech Stack:**
- Site: TypeScript, Next.js static export, React, transformers.js 4.3.2, onnxruntime-web (self-hosted `/ort/`), Vitest, Playwright with installed Chrome
- Converter: Python 3.11 with onnx and onnxruntime 1.32.0 in `tools/medcpt/`

**Spec:** `docs/specs/SPEC-027-medcpt-on-webgpu.md` (accepted, `ACCEPT-SPEC-027-20261212`). It amends `docs/specs/SPEC-025-*.md`. The M3 review findings M1 to M12 are in `.superpowers/sdd/M3_BUILD_PLAN_12112026/final-review-report.md`; read the finding you fix.

## Global Constraints

**How work is done:**
- Agents don't run git. Each commit step gives Max the file list and the message, and Max commits.
- Test first for every code change: write the test, run it, see it fail for the right reason, then write the code.
- Never lower a threshold, or skip or weaken a test. Assertions may change only where SPEC-027 changed the behaviour (D1 file and device), and the step says so.
- A problem that takes more than one attempt gets an issue-log entry (`/issue-log open`), written in the session that saw it.

**Data and privacy (the repository is public):**
- Tests and fixtures stay synthetic. Never save abstracts, article text, keys or local paths.
- The rating sheet holds abstracts, so it is written outside the repository. Only ids and ratings enter `eval/`.

**Thresholds and budgets:**
- Unchanged: `NDCG_MARGIN = 0.05`, `SPEED_MEDIAN_MS = 15_000` for `RERANK_TOP = 50`, `RANK_TIMEOUT_S = 60`, `EVAL_RANK_TIMEOUT_S = 180`, `MEDCPT_MAX_TOKENS = 512`, batch 8, `SHEET_SEED = "SPEC-025 D8"`, `RATED_TOP = 10`.

**Model:**
- The repository is `datagodzilla/MedCPT-Cross-Encoder-ONNX` and the file is `onnx/model_fp16.onnx`.
- `MEDCPT_DTYPE = "fp16"` and `MEDCPT_DEVICE = "webgpu"`.
- `MEDCPT_REVISION` is the commit Max gives after the upload. Never invent it; it stays as it is until Task 10.

**Load budget:**
- `MEDCPT_LOAD_TIMEOUT_S` is `null` (the spec's `<pin>`) until Task 10 sets it to `ceil(4 × cold load s / 30) × 30`, by amending SPEC-027.
- While it is `null`, `medcptShown()` is false outside the eval build. The eval build has no load limit.

**Network and shipping:**
- No new address. The site reaches only `ALLOWED_ORIGINS` in `web/lib/config.ts`.
- `SHOW_MEDCPT` stays `false`. Turning it on and deploying are Max's steps (D6).

**Failure stops:** if the fp16 file fails the local or live copy check, or won't run on WebGPU, stop. Open an issue-log entry and bring it to Max (D1). There is no fallback file.

**Copy (exact text):**
- Order labels are unchanged: `Order: PubMed's`, `` `Order: MedCPT (top ${RERANK_TOP})` `` and `Order: PubMed's (MedCPT didn't load)`.
- Summary order words (M1): `PubMed order` for `pubmed` and `pubmed-fallback`, and `` `MedCPT order (top ${RERANK_TOP})` `` for `medcpt`.

## Review Focus

These are failure modes the spec implies but no acceptance test names. Each has its test in the owning task.

1. **On, off, on during a slow load.** Turning the switch on, off and on again while the model downloads must reuse the one pending load. The budget runs from the first switch-on, not from each one (Task 2).
2. **A load that finishes after the timeout.** It must not come back to life: the timed-out promise stays rejected, the worker is stopped, and the next try starts a fresh load (Task 2).
3. **A new search while the model loads.** The new results list must reuse the pending page-wide load, and the old list's abort must not cancel it (Task 6).
4. **The adapter request fails.** If `requestAdapter()` throws or returns `null`, there is no switch and no error on the page (Task 3).
5. **Half-precision overflow.** A non-finite logit from the fp16 model gives PubMed's order with the fallback label, not a scrambled list (Task 4).

---

### Task 1: fp16 export in the converter (D1)

**Files:**
- Modify: `tools/medcpt/common.py`, `tools/medcpt/convert.py`, `tools/medcpt/README.md`, `tools/medcpt/requirements.txt` (comment only)
- Test: `tests/test_medcpt_tools.py`

**Interfaces:**
- Produces, in `common.py`:
  - `FP32_PATH = "onnx/model.onnx"` and `FP16_PATH = "onnx/model_fp16.onnx"`
  - `source_sha_problem(report: dict, actual_sha: str) -> str | None`
  - `local_check_passed(check: dict[str, bool] | None, query_ids: list[str]) -> bool`
  - `report_with_fp16(report: dict, entry: dict) -> dict`
- Produces, in `convert.py`: the flag `--fp16-only`.

**Ruling.** The fp16 converter is `onnxruntime.transformers.float16.convert_float_to_float16`, which ships inside the pinned `onnxruntime==1.32.0`. So D1's converter `<pin>` resolves to a package already pinned, and the requirements file gets a comment saying so, not a new line. If its import fails on Max's machine, stop and pin the missing package by amendment.

- [ ] **Step 1: Write the failing tests** in `tests/test_medcpt_tools.py`, loading `common.py` the way the file already does:
  - `test_source_sha_problem_accepts_the_reported_fp32_sha`: given a report whose `files["onnx/model.onnx"]["sha256"]` is `"ab"*32`, the actual `"ab"*32` gives `None`.
  - `test_source_sha_problem_names_a_changed_or_missing_fp32_file`: the actual `"cd"*32` gives a string containing `onnx/model.onnx`, and a report without that entry gives a string.
  - `test_local_check_passed_needs_every_query_true`: `{"q1": True, "q2": True}` with ids `["q1","q2"]` gives True. One False gives False, `None` gives False, and a missing id gives False.
  - `test_report_with_fp16_adds_one_entry_and_keeps_the_rest`: the result has `files["onnx/model_fp16.onnx"] == entry`. The other `files` entries and the top-level keys equal the input's, and the input is unchanged.
  - `test_report_with_fp16_refuses_a_failed_check`: an `entry` with `localCopyCheck: {"q1": False}` raises `ValueError`.
  - `test_readme_documents_the_fp16_step_regression`: the README contains `--fp16-only` and `model_fp16.onnx`.
- [ ] **Step 2: Run the tests and see them fail.** Run `.venv/bin/python -m pytest tests/test_medcpt_tools.py -q`. Expected: the 6 new tests fail with `AttributeError` or an assertion; the existing ones pass.
- [ ] **Step 3: Implement the three helpers** in `common.py`, with no torch or onnx import. `report_with_fp16` deep-copies the report.
- [ ] **Step 4: Add `--fp16-only` to `convert.py`.** Behaviour:
  1. Read `BUILD/conversion_report.json`, take the sha256 of `BUILD/onnx/model.onnx`, and exit 1 with the `source_sha_problem` text if there is one.
  2. Convert with `convert_float_to_float16(onnx.load(fp32), keep_io_types=True)` and save to `BUILD/onnx/model_fp16.onnx`.
  3. Run `_local_check` on it with the existing pairs and reference.
  4. If `local_check_passed` is False: print `FAIL: do not upload (SPEC-027 D1)` and exit 1, leaving the report unchanged.
  5. Otherwise write `report_with_fp16(report, {"dtype": "fp16", "bytes": …, "sha256": …, "localCopyCheck": …})` back to the report.
  6. Without the flag, behaviour is unchanged.
- [ ] **Step 5: Add a README step and the requirements comment.**
  - The README step is "fp16 for WebGPU (SPEC-027 D1)": run `python convert.py --fp16-only`, then upload only `build/onnx/model_fp16.onnx` (as `onnx/model_fp16.onnx`) and `build/conversion_report.json`, with the same upload command as the earlier step. Then paste the new commit hash.
  - The requirements comment names `onnxruntime.transformers.float16` as the converter.
- [ ] **Step 6: Run the tests and see them pass.** Run `.venv/bin/python -m pytest tests/test_medcpt_tools.py -q`. Expected: all pass. Then run `.venv/bin/python -m pytest -q`. Expected: 0 failed.
- [ ] **Step 7: Commit (Max).** Files: `tools/medcpt/common.py`, `tools/medcpt/convert.py`, `tools/medcpt/README.md`, `tools/medcpt/requirements.txt`, `tests/test_medcpt_tools.py`. Message: `feat(medcpt): fp16 export with local copy check before upload (SPEC-027 D1)`.
- [ ] **Step 8: Max's step, which can run while Tasks 2 to 9 are built.** In the `tools/medcpt` venv, run `python convert.py --fp16-only`.
  - On PASS, upload the two files and paste the commit hash.
  - On FAIL, stop: issue-log entry, back to Max.

---

### Task 2: Shared loader with the load budget, and crash recovery (D3 / K1, M7, part of M8)

**Files:**
- Create: `web/lib/rank/shared-loader.ts`
- Modify: `web/lib/rank/medcpt-model.ts`, `web/lib/config.ts`, `web/components/results/rank-switch.tsx`
- Test: `web/tests/rank/load-budget.test.ts` (new), `web/tests/rank/medcpt-model.test.ts`, `web/tests/rank/switch.test.ts`

**Interfaces:**
- Produces, in `config.ts`:
  - `MEDCPT_LOAD_TIMEOUT_S: number | null = null`
  - `medcptEvalBuild(): boolean`, which is `process.env.NEXT_PUBLIC_TEST_MEDCPT === "1"`
  - `medcptLoadTimeoutMs(): number | null`, which is `null` in the eval build and otherwise `MEDCPT_LOAD_TIMEOUT_S * 1000`, or `null` when unset
  - `medcptShown()` becomes `(SHOW_MEDCPT && MEDCPT_LOAD_TIMEOUT_S !== null) || medcptEvalBuild()`
- Produces, in `shared-loader.ts`:
  - `type ScorerLoad = (control: { signal: AbortSignal; onCrash: () => void }) => Promise<PairScorer>`
  - `class MedcptLoadTimeoutError extends Error`
  - `makeSharedLoader(load: ScorerLoad, timeoutMs: number | null): () => Promise<PairScorer>`
  - `loadBudgetFromColdLoad(coldLoadMs: number): number`, which returns seconds
- Produces, in `medcpt-model.ts`: `loadMedcptScorer(onProgress?, makeWorker = startWorker, control: { signal?: AbortSignal; onCrash?: () => void } = {})`.

**Ruling.** The eval build never has a load limit, because it is the measuring build and A3 already bounds its ranking. Cost if wrong: AC3 is proven only by unit tests, never live.

- [ ] **Step 1: Write the failing tests** in `load-budget.test.ts`, with `vi.useFakeTimers()`:
  - `two calls share one load`.
  - `a rejected load is forgotten, so the next call loads again`.
  - `a load that never finishes rejects with MedcptLoadTimeoutError at timeoutMs, not before, aborts its signal, and the next call starts a new load (AC3, K1)`. Use 1000 ms: still pending at 999, rejected at 1000.
  - `on, off, on: a second call 500 ms later reuses the pending load and the timer still fires at 1000 ms from the first (Review Focus 1)`.
  - `a load that resolves after the timeout stays rejected, and the next call loads again (Review Focus 2)`.
  - `with timeoutMs null nothing times out` (advance 600_000).
  - `onCrash after a resolved load makes the next call load again; onCrash from a replaced load does not clear the newer one (M7)`.
  - `loadBudgetFromColdLoad rounds 4× up to the next 30 s`: 41_000 gives 180, 45_000 gives 180, 45_001 gives 210 and 1 gives 30.
  - Config:
    - `medcptShown is false when SHOW_MEDCPT is true but MEDCPT_LOAD_TIMEOUT_S is null, outside the eval build`
    - `medcptLoadTimeoutMs is null in the eval build`
    - Mock `@/lib/config` exports or stub the env as `switch.test.ts` does.
- [ ] **Step 2: Add tests to `medcpt-model.test.ts`:**
  - `aborting the signal during load rejects and terminates the worker`
  - `a worker crash after ready calls onCrash, and a later score call rejects at once instead of waiting (M7)`
- [ ] **Step 3: Add a test to `switch.test.ts`:** `a load that never finishes shows the fallback label after the injected budget, and the next switch-on starts a new load (AC3)`.
  - Pass `loadScorer={makeSharedLoader(neverLoad, 5000)}`, where `neverLoad` counts its calls.
  - Turn on, then advance 5000: the label reads `Order: PubMed's (MedCPT didn't load)`.
  - Turn off, then on: `neverLoad` has been called 2 times.
- [ ] **Step 4: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/load-budget.test.ts tests/rank/medcpt-model.test.ts tests/rank/switch.test.ts`. Expected: the new tests fail (missing module, or no timeout).
- [ ] **Step 5: Implement.**
  - **`makeSharedLoader`:** the timer starts with the load and is cleared when the load settles. A crash or timeout clears the cache only if that load is still the current one.
  - **`loadMedcptScorer`:** abort calls `fail()`. After `fail()`, a `dead` flag makes scoring reject at once, and `fail()` after ready calls `onCrash`.
  - **`rank-switch.tsx`:** replace `shared`/`defaultLoad` with a module-level `defaultLoad = makeSharedLoader((c) => import("@/lib/rank/medcpt-model").then((m) => m.loadMedcptScorer(undefined, undefined, c)), medcptLoadTimeoutMs())`. The dynamic `import()` keeps the worker graph out of the page graph (M8). The import of `loadMedcptScorer` becomes type-only or goes away.
- [ ] **Step 6: Run the tests and see them pass.** Run the same command, then `npx vitest run`, `npx tsc --noEmit` and `npx eslint .`. Expected: all green, 0 errors.
- [ ] **Step 7: Commit (Max).** Files: `web/lib/rank/shared-loader.ts`, `web/lib/rank/medcpt-model.ts`, `web/lib/config.ts`, `web/components/results/rank-switch.tsx`, and the 3 test files. Message: `feat(rank): MedCPT load budget, timeout retry and crash recovery (SPEC-027 D3, M7)`.

---

### Task 3: The switch shows only with a shader-f16 WebGPU adapter (D2, AC2)

**Files:**
- Create: `web/lib/rank/medcpt-support.ts`
- Modify: `web/components/results/rank-switch.tsx`
- Test: `web/tests/rank/medcpt-support.test.ts` (new), `web/tests/rank/switch.test.ts`

**Interfaces:**
- Produces:
  - `type GpuLike = { requestAdapter(): Promise<{ features: { has(name: string): boolean }; info?: { vendor?: string; architecture?: string } } | null> }`
  - `medcptSupported(gpu: GpuLike | undefined = navigator.gpu): Promise<boolean>`, typed with a cast and without new type packages
- `Switchable` holds `supported: boolean | null`. Until it is `true`, it renders the papers in PubMed's order with no switch row and no label.

- [ ] **Step 1: Write the failing tests:**
  - In `medcpt-support.test.ts`:
    - `true with an adapter that has shader-f16`
    - `false without navigator.gpu`
    - `false when the adapter lacks shader-f16`
    - `false when requestAdapter returns null or throws (Review Focus 4)`
  - In `switch.test.ts`:
    - Add a `beforeEach` that defines `navigator.gpu` with a `shader-f16` adapter, so the existing tests keep their setup.
    - `no WebGPU: no switch and no order label, PubMed's order, scorer never loaded (AC2)`
    - `WebGPU without shader-f16: the same (AC2)`
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/medcpt-support.test.ts tests/rank/switch.test.ts`. Expected: the new tests fail; the existing tests still pass with the stub.
- [ ] **Step 3: Implement** `medcptSupported`, and an effect in `Switchable` that sets `supported`. Ignore the result after unmount.
- [ ] **Step 4: Run the tests and see them pass.** Run the same command, then the full vitest, tsc and eslint. Expected: green.
- [ ] **Step 5: Commit (Max).** Files: the files above. Message: `feat(rank): show the MedCPT switch only with a shader-f16 WebGPU adapter (SPEC-027 D2)`.

---

### Task 4: The scorer on WebGPU, with warm-up and a closed runtime path (D1, D2, D3, part of M4)

**Files:**
- Modify: `web/lib/rank/medcpt-scorer.ts`, `web/lib/config.ts`, `web/lib/rank/medcpt.ts` (only if the Review Focus 5 test fails)
- Test: `web/tests/rank/medcpt-scorer.test.ts`, `web/tests/rank/medcpt.test.ts`

**Interfaces:**
- Produces:
  - In `config.ts`: `MEDCPT_DEVICE = "webgpu" as const`.
  - In `medcpt-scorer.ts`: `MEDCPT_WARMUP = { query: "warm-up question", text: "warm-up paper" } as const`.
  - `LoadOpts` gains `device?: "webgpu"`.
- `createMedcptScorer` resolves only after one warm-up scoring call. Progress reaches 1 only after that call.

- [ ] **Step 1: Change and add tests** in `medcpt-scorer.test.ts`:
  - **Changed (SPEC-027 D1, D2):** the test "loads the pinned repository at the pinned commit, 8-bit" becomes `loads the pinned repository at the pinned commit in MEDCPT_DTYPE on WebGPU (AC1)`. It asserts that the model's `from_pretrained` got `{ revision: MEDCPT_REVISION, dtype: MEDCPT_DTYPE, device: "webgpu" }`.
  - **New:**
    - `runs one warm-up call on MEDCPT_WARMUP before it resolves, and reports progress 1 after it (D3)`
    - `refuses to load when the ONNX runtime path can't be set, and fetches nothing (M4 fail closed)`, with `tf.env.backends.onnx.wasm` undefined; the call rejects with `/runtime path/` and `from_pretrained` is never called
- [ ] **Step 2: Add a test to `medcpt.test.ts`:** `a non-finite score gives PubMed's order with the fallback label (Review Focus 5)`. If it passes at once, keep it as a pin and note that in the report.
- [ ] **Step 3: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/medcpt-scorer.test.ts tests/rank/medcpt.test.ts`. Expected: AC1, the warm-up test and the fail-closed test fail.
- [ ] **Step 4: Implement.**
  - Throw `Error("ONNX runtime path can't be set (SPEC-027 D4)")` when `env.backends?.onnx?.wasm` is missing.
  - Pass `device: MEDCPT_DEVICE`.
  - Run the warm-up pair through the same scoring path.
  - Make `rerankTop` reject non-finite scores, if Step 2 failed.
- [ ] **Step 5: Run the tests and see them pass.** Run the same command, then the full vitest, tsc and eslint. Expected: green.
- [ ] **Step 6: Commit (Max).** Files: the files above. Message: `feat(rank): MedCPT on WebGPU with a warm-up call; fail closed without the runtime path (SPEC-027 D1-D4)`.

---

### Task 5: The worker's guard (M4)

**Files:**
- Modify: `web/lib/rank/worker-fetch.ts`, `web/lib/rank/medcpt.worker.ts`
- Test: `web/tests/rank/worker-fetch.test.ts`, `web/tests/rank/switch.test.ts` (the source-scan describe)

**Interfaces:**
- Produces `guardImportScripts(scope: { importScripts?: (...urls: string[]) => void }, siteOrigin: string): void`.
- `makeGuardedFetch` passes a `Request` through with its method, headers and body.

- [ ] **Step 1: Write the failing tests:**
  - `keeps a Request's method, headers and body`: a `POST` Request with header `x-test: 1` and body `"b"` reaches `base` with method `POST`, the header, and body text `"b"`.
  - `guardImportScripts throws OriginNotAllowedError for an off-list URL before calling the original, and passes allowed URLs through`.
  - `guardImportScripts does nothing when the scope has no importScripts (module workers)`.
  - In the source-scan describe: `the worker installs both guards before transformers.js loads`. `medcpt.worker.ts` calls `guardImportScripts(` and assigns `scope.fetch =`, both before the first `import(`.
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/worker-fetch.test.ts tests/rank/switch.test.ts`. Expected: the 4 new tests fail.
- [ ] **Step 3: Implement.**
  - For a `Request` input, call `base(input, { ...init, redirect, credentials, referrerPolicy })` once its URL passes.
  - Add `guardImportScripts`, and call it in the worker.
  - Reword the comments to say exactly what is guarded: `fetch` and `importScripts`. A redirect is checked on its final address, and the live check covers the hosts in between.
- [ ] **Step 4: Run the tests and see them pass.** Run the same command, then the full vitest, tsc and eslint. Expected: green.
- [ ] **Step 5: Commit (Max).** Files: the files above. Message: `fix(rank): worker guard keeps Request inputs and covers importScripts (SPEC-027 D4 M4)`.

---

### Task 6: Results screen and switch fixes (M1, M2, M3, M6, M12, load time)

**Files:**
- Modify: `web/components/results/rank-switch.tsx`, `web/components/results/results-screen.tsx`
- Test: `web/tests/rank/switch.test.ts`, the results-screen test file under `web/tests/` that renders `data-testid="summary"`, and `web/tests/rank/medcpt.test.ts`

**Interfaces:**
- `RankedResults`' `render` becomes `(articles: ArticleView[], order: RankOrder) => React.ReactNode`. With the switch hidden it is called with `"pubmed"`.
- Produces `SUMMARY_ORDER: Record<RankOrder, string>`, exported from `rank-switch.tsx` with the exact copy in Global Constraints.
- The eval hook, `data-rank-ms` and the new `data-load-ms` exist only when `medcptEvalBuild()` is true.
  - `data-load-ms` is the time from switch-on until `loadScorer()` resolved, in whole ms.
  - It is set on `data-testid="rank-order"` for a MedCPT order.

**Ruling.** M1 and M2 share one change. `results-screen.tsx` moves the summary, the filters, the "No paper matches these filters." message and the list inside `RankedResults`' `render`, so the switch stays mounted when a filter hides every paper. The switch row then sits above the summary. Cost if wrong: a layout change that Max may want moved.

- [ ] **Step 1: Write the failing tests:**
  - `the summary names the order in use: "MedCPT order (top 50)" after ranking, "PubMed order" otherwise (M1)`.
  - `a filter that hides every paper keeps the switch on and the MedCPT order when cleared (M2)`.
  - `a new question with the same PMIDs starts in PubMed's order with the switch off (M3)`: re-render the results screen with another question and identical articles.
  - `a new search while scoring drops the late result: the new list shows PubMed's order (M12)`.
  - `a new search while the model loads reuses the pending load (Review Focus 3)`: the shared loader's load is called once across the remount.
  - `with SHOW_MEDCPT true and no eval flag there is no eval hook, no data-rank-ms and no data-load-ms (M6)`: mock config with `SHOW_MEDCPT` true and `MEDCPT_LOAD_TIMEOUT_S` 60.
  - `the eval build sets data-load-ms on a MedCPT order`.
  - In `medcpt.test.ts`: `a paper with no title and no abstract is still ranked (M12)`.
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank tests/<results-screen test file>`. Expected: the new tests fail. The M12 ranking test may pass at once; keep it as a pin and say so.
- [ ] **Step 3: Implement.**
  - The new `render` signature, and `SUMMARY_ORDER` in the summary line.
  - The key becomes `` `${question}\u0000${pmids}` ``.
  - Gate the eval hook and the data attributes on `medcptEvalBuild()`, and measure the load time.
- [ ] **Step 4: Run the tests and see them pass.** Run the full vitest, tsc and eslint. Expected: green, with the existing summary tests still passing for `PubMed order`.
- [ ] **Step 5: Commit (Max).** Files: the files above. Message: `fix(results): summary names the order; switch survives empty filters and new questions; eval-only hooks (SPEC-027 D4)`.

---

### Task 7: Build-output check (M8)

**Files:**
- Create: `web/scripts/check-medcpt-output.mjs`
- Modify: `web/package.json` (`build` script), `web/scripts/build-medcpt-eval.mjs`
- Test: `web/tests/check-medcpt-output.test.ts` (new)

**Interfaces:**
- Produces `medcptOutputProblems(outDir: string, opts: { withSwitch: boolean }): string[]`, exported, plus a CLI.
  - The CLI is `node scripts/check-medcpt-output.mjs <outDir>`.
  - It takes `withSwitch` from `process.env.NEXT_PUBLIC_TEST_MEDCPT === "1"`, prints each problem and exits 1 when there are any.
- The rules:
  - **Without the switch:** any path matching `/medcpt\.worker/`, any file named `ort-wasm*`, and any `ort/` folder at the top of `outDir` is a problem.
  - **With the switch:** any file named `ort-wasm-simd-threaded*` without `.jsep.` is a problem, and both `ort/ort-wasm-simd-threaded.jsep.mjs` and `ort/ort-wasm-simd-threaded.jsep.wasm` must exist.
- The `build` script becomes `next build && node scripts/csp-first.mjs && node scripts/check-medcpt-output.mjs out`.

- [ ] **Step 1: Write the failing tests.** Build temporary folders under `os.tmpdir()`:
  - `a public build with a medcpt.worker file fails`
  - `a public build with ort/ fails`
  - `a public build with _next/static/media/ort-wasm-simd-threaded.asyncify.x.wasm fails`
  - `a clean public build passes`
  - `a switch build with only the jsep files passes`
  - `a switch build with an asyncify file anywhere fails`
  - `a switch build missing ort/…jsep.wasm fails`
  - `the build script runs the check after csp-first`, read from `package.json`
  - `build-medcpt-eval copies only ort-wasm-simd-threaded.jsep.* files`, read from the script's source as `build-outputs.test.ts` does
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/check-medcpt-output.test.ts`. Expected: they fail (no module).
- [ ] **Step 3: Implement** the script, the `package.json` change, and the copy filter `/^ort-wasm-simd-threaded\.jsep\.(mjs|wasm)$/`.
- [ ] **Step 4: Run the tests and see them pass.** Run the same command, then the full vitest and eslint. Expected: green.
- [ ] **Step 5: Run the real builds.** Run `cd web && npm run build`, then `npm run build:medcpt-eval`.
  - Expected: both finish with no check problem.
  - If the sandbox blocks a build, Max runs it and pastes the tail.
  - **Stop condition:** Turbopack may still emit non-jsep `ort-wasm*` files that transformers.js bundles into the worker. If no configuration in `medcpt-scorer.ts` or `next.config.ts` removes them, open an issue-log entry and stop for Max. D4 requires only jsep files, and the check must not be loosened.
- [ ] **Step 6: Commit (Max).** Files: the files above. Message: `test(build): public site carries no MedCPT worker or ONNX runtime; switch build only jsep (SPEC-027 D4 M8)`.

---

### Task 8: The live spec records the adapter, the cold load time and the origins (D5, M5)

**Files:**
- Modify: `web/e2e/medcpt-live/copy-and-run.spec.ts`, `web/e2e/medcpt-live/record.ts`
- Test: `web/tests/rank/live-record.test.ts`

**Interfaces:**
- `buildRankRun` input gains three fields, which the output carries:
  - `gpuAdapter: { vendor: string; architecture: string } | null`
  - `loadMs: number | null`, the first question's `data-load-ms`
  - `cold: boolean`
- Produces `originsOffList(origins: string[]): string[]`, which returns the origins not in `ALLOWED_ORIGINS`.
- **Browser launch:**
  - The spec uses `chromium.launchPersistentContext(PROFILE_DIR, { channel: "chrome", headless: false })` with `PROFILE_DIR = cacheDir(process.env.MEDCPT_CACHE_DIR, os.tmpdir())` from `e2e/model-trial/paths`.
  - `MEDCPT_COLD=1` deletes `PROFILE_DIR` before launch, so the first load is cold.

- [ ] **Step 1: Write the failing tests** in `live-record.test.ts`:
  - `buildRankRun carries gpuAdapter, loadMs and cold`
  - `originsOffList returns only origins outside ALLOWED_ORIGINS, and [] for allowed ones (M5)`
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/live-record.test.ts`. Expected: the 2 tests fail.
- [ ] **Step 3: Implement.**
  - In the spec:
    - Read the adapter with `page.evaluate` (`(await navigator.gpu.requestAdapter())?.info`).
    - Read `data-load-ms` after the first question.
    - Add `expect(originsOffList(out.origins), "every origin must be allowlisted (SPEC-027 D4 M5)").toEqual([])`.
    - Switch to the persistent headed launch, and remove `MEDCPT_HEADED`.
  - In the record: the 3 new fields.
- [ ] **Step 4: Run the checks.** Run the full vitest, tsc and eslint. Expected: green. The spec itself runs only in Max's terminal, in Task 10.
- [ ] **Step 5: Commit (Max).** Files: the files above. Message: `test(e2e): MedCPT live run records GPU adapter and cold load, asserts allowlisted origins (SPEC-027 D5, M5)`.

---

### Task 9: A rating sheet of new pairs only, and merging new ratings (D5)

**Files:**
- Create: `web/scripts/rank-merge.ts`
- Modify: `web/lib/rank/rank-eval.ts`, `web/lib/rank/rank-eval-run.ts`, `web/package.json` (`rank:merge` script)
- Test: `web/tests/rank/score-rank.test.ts`, `web/tests/rank/rank-eval-run.test.ts`

**Interfaces:**
- Produces, in `rank-eval.ts`:
  - `buildSheet(run: RankRun, alreadyRated: ReadonlyArray<{ questionId: string; pmid: string }> = [])`. It returns the union of the top 10s minus the rated pairs, shuffled with `SHEET_SEED` per question.
  - `mergeRatings(existing: RankRating[], added: RankRating[]): RankRating[]`. It throws on a pair already in `existing` or repeated in `added`, and returns `existing` followed by `added`.
- `runRankSheet` options gain `ratedPath: string`, and the CLI defaults it to `eval/rank_relevance.json`. It is read with `parseRankRatings`.
- Produces `runRankMerge({ from: string; into: string }, deps: RankEvalDeps)`. It reads both files, merges them and writes `into`, with `"rank:merge": "tsx scripts/rank-merge.ts"`.

- [ ] **Step 1: Write the failing tests:**
  - `buildSheet leaves out pairs already rated, keeps every other pair, and is deterministic`
  - `mergeRatings appends new ratings`
  - `mergeRatings refuses a pair that is already rated`
  - `mergeRatings refuses a pair repeated in the new ratings`
  - `runRankSheet writes a template with only unrated pairs`
  - `runRankMerge writes the merged file and refuses an unrated entry`, which `parseRankRatings` rejects
- [ ] **Step 2: Run the tests and see them fail.** Run `cd web && npx vitest run tests/rank/score-rank.test.ts tests/rank/rank-eval-run.test.ts`. Expected: the new tests fail.
- [ ] **Step 3: Implement** the functions, the CLI wrapper modelled on `scripts/rank-sheet.ts`, and the npm script.
- [ ] **Step 4: Run the tests and see them pass.** Run the full vitest, tsc and eslint. Expected: green.
- [ ] **Step 5: Commit (Max).** Files: the files above. Message: `feat(eval): rating sheet lists only unrated pairs; rank:merge adds new ratings (SPEC-027 D5)`.

---

### Task 10: Pin the fp16 file, measure the cold load, set the budget (D1, D3). Needs Max

**Files:**
- Modify: `web/lib/config.ts`, `docs/specs/SPEC-027-medcpt-on-webgpu.md` (append an amendment; never edit the original text)
- Test: `web/tests/rank/load-budget.test.ts`, plus any existing test that pins `MEDCPT_DTYPE = "q8"` or the old revision

This task waits for the commit hash from Task 1 Step 8.

- [ ] **Step 1: Write the failing test** `the fp16 file is pinned (SPEC-027 D1)`:
  - `MEDCPT_DTYPE === "fp16"`
  - `MEDCPT_REVISION` matches `/^[0-9a-f]{40}$/`, is not `"cfc791bc52e286d79a52d4656788fb792e29222b"`, and equals the hash Max pasted
  - Change any existing `q8` pin assertion to `fp16`, citing SPEC-027 D1.
  - Run it and see it fail.
- [ ] **Step 2: Pin the file.** Set `MEDCPT_REVISION` and `MEDCPT_DTYPE` in `config.ts`, then run the full vitest. Expected: green.
- [ ] **Step 3: Commit (Max).** Files: `web/lib/config.ts` and the test files. Message: `feat(rank): pin MedCPT fp16 revision (SPEC-027 D1)`.
- [ ] **Step 4: Max runs the eval build and the live run** (Max's terminal):

  ```
  cd web
  npm run build:medcpt-eval
  MEDCPT_COLD=1 npx playwright test -c playwright.medcpt-live.config.ts
  ```

  Expected: a new `eval/results/rank-run-*.json` with `copyCheck.pass: true`, `cold: true`, a `gpuAdapter` and `loadMs`, and no off-list origin.
  - If the copy check fails or WebGPU won't run: stop, open an issue-log entry and go back to Max (D1).
  - If a new download host shows up: stop and amend SPEC-027 first (Consequences, Hosts).
- [ ] **Step 5: Write the failing test** `MEDCPT_LOAD_TIMEOUT_S equals loadBudgetFromColdLoad(<loadMs from the run file>)`, with the measured number written into the test. Run it and see it fail.
- [ ] **Step 6: Set the budget and amend the spec.**
  - Append `## Amendment A1 (<date from date>)` to SPEC-027. It gives the run file name, the measured `loadMs`, the GPU adapter, the rule and the resulting `MEDCPT_LOAD_TIMEOUT_S`.
  - Set the value in `config.ts`.
  - Run the full vitest, tsc and eslint. Expected: green.
- [ ] **Step 7: Commit (Max).** Files: `web/lib/config.ts`, `web/tests/rank/load-budget.test.ts`, `docs/specs/SPEC-027-medcpt-on-webgpu.md`, and the run file under `eval/results/`. Message: `feat(rank): MedCPT load budget from the measured cold load (SPEC-027 D3, amendment A1)`.

---

### Task 11: Rate, score and gate (D5, D6, AC5, AC6). Needs Max

**Files:**
- Modify: `eval/rank_relevance.json` (through `rank:merge`), `00_PROJECT_TRACKER/decisions.md` (Max's decision row)
- Create: `eval/results/score-rank-*.json`

- [ ] **Step 1: Make the rating sheet** (Claude, or Max if the sandbox blocks `tsx`):

  ```
  cd web
  npm run rank:sheet -- --from ../eval/results/<run file> --out-dir <session scratchpad>
  ```

  Expected: a sheet and template listing only pairs missing from `eval/rank_relevance.json`. If the list is empty, skip to Step 3.
- [ ] **Step 2: Max rates the pairs blind,** then runs `npm run rank:merge -- --from <filled template> --into ../eval/rank_relevance.json`. Expected: the merge succeeds with no refused pair.
- [ ] **Step 3: Score the run:** `npm run score:rank -- --from ../eval/results/<run file>`. Expected: an `eval/results/score-rank-*.json` with verdict PASS or FAIL. INCOMPLETE means a pair is unrated, so go back to Step 2.
- [ ] **Step 4: Run the gate checks.** Run `npx vitest run`, `npx tsc --noEmit`, `npx eslint .` and `npm run build` (with the M8 check) in `web/`, and `.venv/bin/python -m pytest -q` at the root. Expected: all green. Quote the counts.
- [ ] **Step 5: Final whole-branch review** on the most capable model, with this plan's Review Focus. Critical and Important findings are fixed test-first in one pass; Minor ones go to the ledger.
- [ ] **Step 6: Commit (Max).** Files: `eval/rank_relevance.json` and `eval/results/score-rank-*.json`. Message: `docs(eval): SPEC-027 MedCPT fp16 WebGPU ranking result`.
- [ ] **Step 7: Max records the outcome.**
  - Max writes the decision row (`RESULT-SPEC027-MEDCPT-<date>`) naming the score-rank file and its verdict.
  - With Max's approval, the project-tracker agent records the result.
  - `SHOW_MEDCPT` stays `false` unless Max decides otherwise in that row (D6).
