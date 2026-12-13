# PaperGraph Lite: Deferred Minor Findings
*Created: 2026-12-13 10:04 EST*

One tracked list of the Minor findings that reviews deferred. Before this list, the M3 and SPEC-027 items lived only in [PROJECT_STATUS_12132026](../00_PROJECT_STATUS/PROJECT_STATUS_12132026.md), and the M4 items only in a gitignored build ledger. Each row keeps its original ID from the review that raised it. **Action** is a recommendation; Max decides. Close a row by setting **Status** to `fixed <commit>` or `closed: <reason>`, and never delete it.

| ID | Source | Finding | Where | Action | Status |
|---|---|---|---|---|---|
| M9 | M3 final review | The rating-sheet folder guard compares path strings, so a path spelled differently (symlink, `..`) can slip past | `web/scripts/rank-sheet.ts` | Fix later | open |
| M10 | M3 final review | The OMOP builder doesn't check that it connects as `omop_agent_ro` | `scripts/build_mesh_omop.py` | Fix later | open |
| M11 | M3 final review | The descriptor pattern accepts a trailing newline and non-ASCII digits | MeSH descriptor regex | Fix later | open |
| M13 | M3 final review | Rounding differs between Python and TypeScript | OMOP file builder vs site | Fix later | open |
| m1 | SPEC-027 final review | Turning MedCPT on needs its own decision spec: the model import, build check and runtime copy follow the eval-build flag, not `SHOW_MEDCPT` | `web/components/results/rank-switch.tsx`, `next.config.ts`, `scripts/check-medcpt-output.mjs` | Decision spec when MedCPT ships | open |
| m2 | SPEC-027 final review | A scoring failure that isn't a worker crash (lost GPU device, hung session) leaves the broken scorer cached until reload | MedCPT loader | With m1 | open |
| m3 | SPEC-027 final review | An abandoned ranking still holds the worker queue (older than SPEC-027) | MedCPT worker | With m1 | open |
| m4 | SPEC-027 final review | No download size or progress for the 219 MB, up to 300 s model load | rank switch UI | With m1 | open |
| m5 | SPEC-027 final review | The worker guard skips the final-address check for `no-cors` requests; its comment omits dynamic `import()` | MedCPT worker guard | With m1 | open |
| m6 | SPEC-027 final review | Two stale comments | `web/lib/config.ts` | Fix later (one-line edits) | open |
| m7 | SPEC-027 final review | Amendment A2 (`MEDCPT_LOAD_TIMEOUT_S = 300`) has no ACCEPT row | `00_PROJECT_TRACKER/decisions.md` | Max writes or approves a row | open |
| m8 | SPEC-027 final review | Evidence not yet committed | — | — | closed: evidence committed in `d1101fe`, build passed |
| S27-T1 | SPEC-027 Task 1 review | A failed fp16 conversion leaves its file in `build/onnx/` | `tools/medcpt/` | Fix later | open |
| M4-T1a | M4 Task 1 review | The upload's success line doesn't say how many examples were sent | `web/scripts/search-upload.ts` | — | closed: the upload prints "Uploaded N examples to LangSmith dataset papergraph-lite-search." (M4 final review M3), `c357e21` |
| M4-T1b | M4 Task 1 review | The upload's error line prints `e.message`; malformed JSON can quote a few characters of the file (queries and PMIDs only); no test for malformed JSON or a missing `score.unrated` | `web/scripts/search-upload.ts` | T-053 (final review: can wait) | open |
| M4-T1c | M4 Task 1 review | The upload script imported `WEEKLY_DIR` from the weekly script, loading the search code | `web/scripts/search-upload.ts` | — | closed: fixed in M4 Task 2's fix round (`web/scripts/weekly-dir.ts`), `d3f1336` |
| M4-T2a | M4 Task 2 review | No can-fail cases for `fetch-depth`, `persist-credentials` and the artifact `with` block | `web/tests/workflows.test.ts` | T-053 (final review: can wait) | open |
| M4-T2b | M4 Task 2 review | `secretLeaks` scans a step's `env` and `run` only; its comment claims "no other leak path" | `web/tests/workflows.test.ts` | T-053 (final review: can wait) | open |
| M4-T2c | M4 Task 2 review | No test ties `search-eval.yml`'s checkout and setup-node pins to `ci.yml`'s | `web/tests/workflows.test.ts` | T-053 (final review: can wait) | open |
| M4-T2d | M4 Task 2 review (older code) | The every-workflow `pull_request_target` check reads `Object.keys(wf.on)` and misses the scalar and list forms of `on:` | `web/tests/workflows.test.ts` | — | closed: `triggersOf` reads all three forms, and the `pull_request_target` text check covers every workflow again (M4 final review M1), `c357e21` |
| M4-T2e | M4 Task 2 review | No `timeout-minutes` on the weekly job (GitHub default 6 h) | `.github/workflows/search-eval.yml` | T-053 (one-line fix) | open |
| M4-T2f | M4 Task 2 re-review | The D3 import test checks `search-upload.ts`'s direct imports only; `importSpecs` misses dynamic `import()` and `export * from` | `web/tests/evals/search-upload.test.ts` | T-053 (final review: can wait) | open |
| M4-T3a | M4 Task 3 review | Dates sort as strings; mixed ISO precision could mis-order same-second rows; any string passes as a date | `web/lib/admin/results.ts` | T-053 (final review: can wait) | open |
| M4-T3b | M4 Task 3 review | The CI "no adding commit" failure is tested with a fake git only | `web/lib/admin/results.ts` | T-053 (CI ran the real lookup without error on `322dc14`, `fc84cb8`, `c357e21`) | open |
| M4-T3c | M4 Task 3 review | The real-folder test needs a committed incomplete search run; pruning those files breaks it | `web/tests/admin/results.test.ts` | T-053 (final review: can wait) | open |
| M4-T3d | M4 Task 3 re-review | Any failure to read the results folder is reported as "folder not found" | `web/lib/admin/results.ts` | T-053 (final review: can wait) | open |
| M4-T4a | M4 Task 4 review | `runUrl` reads "undefined/…" if CI's run variables are missing | `web/lib/admin/build-info.ts` | T-053 (final review: can wait) | open |
| M4-T4b | M4 Task 4 review | A missing `eval/deploys.json` throws with the full path; malformed JSON throws a bare `SyntaxError` | `web/lib/admin/deploys.ts` | T-053 (final review: can wait) | open |
| M4-T4c | M4 Task 4 review | The base-name error test passes vacuously if `loadDeploys` doesn't throw | `web/tests/admin/deploys.test.ts` | T-053 (final review: can wait) | open |
| M4-T4d | M4 Task 4 review | `Date.parse` accepts loose dates; non-object rows, an empty array and an empty commit are untested | `web/lib/admin/deploys.ts` | T-053 (final review: can wait) | open |
| M4-T5a | M4 Task 5 review | The "no row shows 0" half of the AC17 browser test can't fail in practice (the "Not run" wiring is unit-tested) | `web/e2e/admin.spec.ts` | T-053 | open |
| M4-T5b | M4 Task 5 review | The test titled "PMID, question and query" doesn't check `runs[].query` strings | `web/e2e/admin.spec.ts` | T-053 | open |
| M4-T5c | M4 Task 5 review | The off-tag test assumes all three switches are off; it fails rather than adapts when a gate turns one on | `web/e2e/admin.spec.ts` | T-053 (or when a switch turns on) | open |
| M4-T5d | M4 Task 5 review | Answers rows render from the `default` branch; no exhaustive `never` check for a future kind | `web/lib/admin/view.ts` | T-053 | open |
| M4-T5e | M4 Task 5 review | The CI run link opens a new tab without screen-reader text (same pattern as the data notice) | `web/components/admin/info-cards.tsx` | T-053 | open |
| M4-T6a | M4 Task 6 review | Test 2 is nearly covered by test 1's exact host set (kept as a named pin) | `web/e2e/privacy-requests.spec.ts` | T-053 (or close as by design) | open |
| M4-T6b | M4 Task 6 review | `page.route` doesn't see service-worker requests; the site has none today | `web/e2e/privacy-requests.spec.ts` | Add `serviceWorkers: "block"` if one is ever added | open |
| M4-T6c | M4 Task 6 implementer | The committed-results test ran one git process per file and once passed vitest's 5 s limit | `web/tests/admin/results.test.ts` | — | closed: one batched git lookup, 2.7 s → 0.16 s (M4 final review I1), `c357e21` |
| M4-F2 | M4 final review | The page drops `score.failed` and `score.returned`, so a run with failed PubMed searches looks like a clean one | `web/lib/admin/view.ts` | T-053 | open |
| M4-F4 | M4 final review | "In CI" is computed twice (`=== "true"` in the page, `Boolean(...)` in build info) | `web/app/admin/page.tsx`, `web/lib/admin/build-info.ts` | T-053 | open |
| M4-RR1 | M4 final re-review | Nothing asserts that the real batched git lookup returns rows; an empty batch silently falls back to per-file calls | `web/tests/admin/results.test.ts` | T-053 | open |
| M4-RR2 | M4 final re-review | `uploadSearchRun` is now a wrapper around `uploadSearchRunCounted`, with no comment saying so | `web/scripts/search-upload.ts` | T-053 | open |
| S30-T1a | SPEC-030 Task 1 review | `citations[0]` is read unguarded (SPEC-023 D2 guarantees one citation per claim) | `web/lib/answer/findings.ts` | T-053 (final review: can wait) | open |
| S30-T1b | SPEC-030 Task 1 review | No direct test of `formatMetricValue` | `web/components/results/metric-text.ts` | — | closed: `web/tests/metric-text.test.ts` (SPEC-030 final review M1), `c6ac5ba` |
| S30-T1c | SPEC-030 Task 1 review | Panel test mocks have no `findings` | `web/tests/answer-panel.test.ts` | — | closed: the panel reads findings as optional, and that case is tested (SPEC-030 final review) |
| S30-T1d | SPEC-030 Task 1 review | No test with several values of one kind across several quotes | `web/tests/answer/findings.test.ts` | T-053 (final review: can wait) | open |
| S30-T2a | SPEC-030 Task 2 review | A follow-up of exactly 1 reads "1 years" | `web/components/results/metric-text.ts` | — | closed: singular unit when the value is 1 (SPEC-030 final review M1), `c6ac5ba` |
| S30-T2b | SPEC-030 Task 2 review | The AC4 word sweep covers equal-value groups only (range and no-score templates are exact-string tested) | `web/tests/answer/summary.test.ts` | T-053 (final review: can wait) | open |
| S30-T3a | SPEC-030 Task 3 review | The score table has no `<caption>` or `aria-label` | `web/components/answer/answer-findings.tsx` | T-053 (final review: can wait) | open |
| S30-T3b | SPEC-030 Task 3 review | Import order; `byQuote` is built when findings are undefined | `web/components/answer/answer-panel.tsx` | T-053 (final review: can wait) | open |
| S30-T3c | SPEC-030 Task 3 review | Score chips use `key={i}`; `metricLabel(m)` would be steadier | `web/components/answer/answer-findings.tsx` | T-053 (final review: can wait) | open |
| S30-T3d | SPEC-030 Task 3 review | The score-free cards test has no positive control (SPEC-011 metrics-on tests give one) | `web/tests/answer-panel.test.ts` | T-053 (final review: can wait) | open |
| S30-T3e | SPEC-030 Task 3 review | `SHOW_ANSWER_METRICS = false` at the constant level is untested (the panel side is tested by mock) | `web/tests/config.test.ts` | T-053 (final review: can wait) | open |
| S30-T4a | SPEC-030 Task 4 review | `current.current` is written during render | `web/components/results/results-screen.tsx` | Move into a child's layout effect, like `PageReset`, next time `OkResults` changes | open |
| S30-T4b | SPEC-030 Task 4 review | Zero results after filters reads "showing 0–0 of 0" ("No paper matches these filters." follows) | `web/components/results/results-screen.tsx` | T-053 (final review: can wait) | open |
| S30-T4c | SPEC-030 Task 4 review | The pager moves neither focus nor scroll on a page change | `web/components/results/results-screen.tsx` | — | closed: the bottom pager scrolls to and focuses the top pager (SPEC-030 final review I2), `c6ac5ba` |
| S30-T4d | SPEC-030 Task 4 review | The page holds while MedCPT loads, then returns to page 1 when ranking finishes (consistent with S2) | `web/components/results/results-screen.tsx` | Note in the user manual | open |
| S30-T5a | SPEC-030 Task 5 review | No reduced-motion browser test (jsdom only) | `web/e2e/pages.spec.ts` | T-053 (final review: can wait) | open |
| S30-T5b | SPEC-030 Task 5 review | Scroll buttons use `ring-3`; check it matches the other buttons' focus ring | `web/components/scroll-buttons.tsx` | T-053 (final review: can wait) | open |
| S30-T5c | SPEC-030 Task 5 review | The admin-absence test doesn't scroll first (the admin page never mounts the buttons) | `web/e2e/pages.spec.ts` | T-053 (final review: can wait) | open |
| S30-T5d | SPEC-030 Task 5 review | The empty fixed wrapper could be `pointer-events-none` | `web/components/scroll-buttons.tsx` | T-053 (final review: can wait) | open |
| S30-T6a | SPEC-030 Task 6 review | The `type="button"` test checks element props, not the rendered markup | `web/tests/results-components.test.ts` | T-053 (final review: can wait) | open |
| S30-T6b | SPEC-030 Task 6 review | No unit test of the `ResultsScreen` example wiring (the e2e test passed) | `web/tests/results-components.test.ts` | T-053 (final review: can wait) | open |
| S30-T6c | SPEC-030 Task 6 review | No browser test that the examples are disabled during a search (unit only) | `web/e2e/pages.spec.ts` | T-053 (final review: can wait) | open |
| S30-F1 | SPEC-030 final re-review | The pager `<nav>` has `outline-none`, so the programmatic focus after a bottom-pager click has no visible indicator (WCAG 2.4.7) | `web/components/results/pager.tsx` | T-053 (drop `outline-none` or add a focus-visible ring) | open |
| S30-F2 | SPEC-030 final re-review | `tabIndex={-1}` on both pagers; clicking the bottom pager's text focuses it (harmless) | `web/components/results/pager.tsx` | T-053 | open |
| S30-F3 | SPEC-030 final re-review | `allResultPmids` assumes no filter is set (true for both live harnesses, documented) | `web/e2e/support/all-result-pages.ts` | Revisit if a filtered caller appears | open |

**How rows get here:** at the end of each build, the controller copies the ledger's `minor (deferred)` lines into this table. The final whole-branch review picks which "M4 final review" rows to fix before the M4 gate.
