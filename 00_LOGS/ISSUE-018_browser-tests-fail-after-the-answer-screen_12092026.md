---
id: ISSUE-018
title: 21 browser tests fail after the answer screen lands
created: 2026-12-09 08:54 EST
status: resolved
milestone: M2
area: test
workflow_step: tests
task: T-022
spec: SPEC-014
command: cd web && npm run build:e2e && npm run e2e && npm run check:css
resolved: 2026-12-09
commit: 6d94fcc
pinned_by: web/e2e/results.spec.ts (375 px and AC10 tests); web/tests/answer-panel.test.ts (answer button wraps)
concepts:
  - Next.js basePath set at build time
  - Playwright accessible-name substring match
  - horizontal overflow at a narrow viewport
---

# ISSUE-018: 21 Browser Tests Fail After the Answer Screen Lands

The first browser-test run after the answer screen was committed (bc2ecfd) failed 21 tests in the metrics-off and metrics-on projects.

<!-- toc -->
## Contents

- [Symptom](#symptom)
- [Predict First](#predict-first)
- [Explanation](#explanation)
- [Approach](#approach)
- [Root Cause](#root-cause)
- [Reasoning](#reasoning)
- [Resolution](#resolution)
- [Verification](#verification)
- [Takeaways](#takeaways)

<!-- /toc -->

## Symptom

The owner ran the command in the frontmatter from `web/`. The expected result was every browser test passing, including the new `e2e/answer.spec.ts`. Instead, `web/test-results/.last-run.json` recorded `"status": "failed"` with 21 failed tests:

- 19 in the metrics-off project (`guards`, `metrics-off`, `results` and `static` specs);
- 2 in the metrics-on project.

None of the answer-screen tests (the fake-model project) were among the failures. The parts of the errors that matter:

```text
static.spec.ts (metrics-off): expect(locator).toHaveAttribute(expected) failed
Expected pattern: /^\/papergraph-lite\/_next\/static\/.*\.css/
Received string:  "/_next/static/chunks/3bz44d4aw1e0c.css"

results.spec.ts:218 AC10 diagnostics (metrics-on): strict mode violation:
getByRole('button', { name: 'Download' }) resolved to 2 elements:
  1) <button …>Write a short answer (downloads about 1800 MB)</button>
  2) <button …>Download</button> aka getByTestId('diagnostics').getByRole('button', { name: 'Download' })

results.spec.ts:199 at 375 px the page does not scroll sideways (metrics-on):
Expected: false
Received: true
```

## Predict First

Answer these before you scroll:

1. The stylesheet path has no `/papergraph-lite` prefix. Where is that prefix decided: at build time or when the page is served?
2. Why would a test that looks for a button named "Download" suddenly find two buttons?
3. What on the new answer panel could make a 375 px page wider than the screen?

## Explanation

The failures have three separate causes:

- **19 metrics-off failures:** the page that the metrics-off tests opened had no working CSS or JavaScript, so searching did nothing and every check after it timed out. Its asset paths lack the base path the test server serves under.
- **AC10 diagnostics test:** Playwright matches an accessible name as a case-insensitive substring unless asked for an exact match. The new answer button's name contains "downloads", so the old locator now finds two buttons.
- **375 px test:** the page is wider than the 375 px window, so it scrolls sideways.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The answer-screen tests broke | Listed `web/test-results/` failure folders | No failure folder belongs to the fake-model project; all 21 are metrics-off (19) or metrics-on (2) | Ruled out |
| 2 | `out/` was built without the base path | Read `static.spec.ts`'s error, `next.config.ts`, `scripts/build-*.mjs` and the CI build steps | `out/` links `/_next/static/…css`. `next.config.ts` reads `NEXT_PUBLIC_BASE_PATH ?? ""`. Both test-build scripts default it to `/papergraph-lite`, but the final `npm run build` doesn't, and CI sets it on all three steps. The command given to the owner left it out (`playwright.config.ts:13` documents it) | Ruled in for the 19 metrics-off failures |
| 3 | The metrics-on failures have the same cause | `grep` for the CSS path in `out-metrics-on/index.html`; read both error contexts | `out-metrics-on/` has the `/papergraph-lite/_next/…` path, so these two failures are real | Ruled out; two separate causes |
| 4 | The answer button can't wrap | Read `web/components/ui/button.tsx:6` and the answer button in `web/components/answer/answer-panel.tsx` | The shared button class has `whitespace-nowrap shrink-0`; the answer button's label is 46 characters | Ruled in, pending a rerun |
| 5 | `npm run lint` also breaks after `build:e2e` | Read `web/eslint.config.mjs` | `globalIgnores` lists `out/**` and `out-metrics-on/**` but not `out-fake-model/**` | Ruled in (found alongside) |

## Root Cause

Three separate causes:

- **19 failures:** the command the owner was given left out `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`, which CI sets on every build step. The two test-build scripts default it, but the final `npm run build` doesn't, so `out/` had no base path and its CSS and JavaScript didn't load under `/papergraph-lite/`.
- **The AC10 diagnostics test:** the answer button's name contains "download", and Playwright matches part of a name, ignoring case. So the diagnostics test's unscoped `getByRole('button', { name: 'Download' })` found two buttons.
- **The 375 px test:** the answer button inherits `whitespace-nowrap shrink-0` from the shared button, so its 46-character label can't wrap and runs past the edge of a 375 px screen.

## Reasoning

The options considered for the locator collision:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Scope the AC10 locator to `getByTestId("diagnostics")` | Same assertion on the same button; the button the test always meant. Same kind of fix as ISSUE-013 | Yes (owner's decision, 2026-12-09) |
| Reword the answer button | Changes the text that SPEC-014 AC3 relies on, so it needs a decision spec | No |

For the overflow, only the answer button gets wrapping classes (`h-auto max-w-full whitespace-normal text-left`). The shared `button.tsx` stays as it is, so no other button changes.

## Resolution

Fixed and verified; waiting for the owner's commit:

- `web/e2e/results.spec.ts`: the AC10 Download locator is scoped to the diagnostics panel.
- `web/components/answer/answer-panel.tsx`: the answer button wraps; the panel has `min-w-0` and its text lines `break-words`.
- `web/tests/answer-panel.test.ts`: a unit test checks the wrapping classes.
- `web/eslint.config.mjs`: `out-fake-model/**` is ignored.
- The rerun command sets `NEXT_PUBLIC_BASE_PATH=/papergraph-lite`, as CI does.

## Verification

The owner reran the browser tests at 09:01 from `web/` with `NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build:e2e && npm run e2e`. Every fix was saved at 09:00:52, before that run. Playwright's record of the run, `web/test-results/.last-run.json`:

```text
{
  "status": "passed",
  "failedTests": []
}
```

The rebuilt `out/index.html` links `papergraph-lite/_next/static/chunks/…css`. `npm run check:css` on that build printed:

```text
check:css: OK (1 files, compiled utilities present)
```

The Vitest suite passes (33 files, 981 tests), and `npm run lint` is clean with `out/`, `out-fake-model/` and `out-metrics-on/` present.

The regression tests that pin the fixes:

- `web/e2e/results.spec.ts`: "at 375 px the page does not scroll sideways" and "AC10: diagnostics keep timings and codes…";
- `web/tests/answer-panel.test.ts`: the test that checks the answer button's wrapping classes.

## Takeaways

- **Concepts:** Next.js `basePath` is fixed at build time; Playwright `name` matching is a substring match by default; horizontal overflow at a narrow viewport; `cn()` (tailwind-merge) lets a later class replace a conflicting base class.
- **Recognise it faster:** asset paths without the repository prefix mean the build, not the code; a "strict mode violation" right after a new control lands means its name overlaps an older locator.
- **Notes to review:** `web/playwright.config.ts` header comment; ISSUE-013 (a similar locator collision).
