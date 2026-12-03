---
id: ISSUE-012
title: check:css passes on its own text
created: 2026-12-03 01:35 EST
status: resolved
milestone: M1
area: build
workflow_step: ci
task: none
spec: none
command: npm --prefix web run check:css
resolved: 2026-12-03
commit:
pinned_by: web/tests/check-css.test.ts
concepts:
  - Tailwind v4 automatic source detection
  - "@source not"
  - checks that pass on their own text
---

# ISSUE-012: check:css passes on its own text

`check:css` is meant to fail when the production CSS has no compiled Tailwind utilities. It passed even though
no page used one of the classes it requires.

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

Logged after the fix. The problem was first raised as an open item at the M0 sign-off (`decisions.md`, GATE-M0). The regression test `web/tests/check-css.test.ts` was written in the `/fix-it-prompt` round of 2026-12-01, but it was never committed, so CI didn't run it. Run here on 2026-12-03, it failed twice:

```text
expected [ 'h-64' ] to deeply equal []
expected ... to match /@source\s+not\s+["']\.\.\/scripts\/?["']/
      Tests  2 failed (2)
```

`check:css` itself printed `OK`.

## Predict First

Answer these before you scroll:

1. How can a CSS class appear in the build if no page uses it?
2. Which files does Tailwind v4 read to decide which classes to generate?
3. If the check's own file is excluded, could something else still generate the class?

## Explanation

Tailwind v4 generates a class for every class-like string it finds in the files it scans, not only in JSX. By default it scans the whole project, except files that `.gitignore` lists. `check-css.mjs` contains the literal `".h-64{"`, so Tailwind generated `.h-64`, and the check then found the class it was looking for.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | `h-64` is required but no page uses it | grep `app/` and `components/` | `h-64`: 0 files, `flex`: 19, `w-full`: 18 | ruled in |
| 2 | Dropping `.h-64{` and excluding `../scripts` is enough | Webpack build, then grep the built CSS | `.h-64{` still in the built CSS (1 file) | ruled out: something else creates it |
| 3 | Another scanned file mentions `h-64` | grep everything except `node_modules`, `.next` and `out` | Only the comment in `tests/check-css.test.ts` | ruled in |
| 4 | Excluding `tests/` and `e2e/` removes it | Clear the build cache, rebuild, grep | `.h-64{` 0 times; `check:css: OK` | ruled in |
| 5 | The check can still fail | Temporary copy of the script that also requires `.h-64{` | `check:css: FAIL; missing .h-64{`, exit 1 | the check catches a missing class |

## Root Cause

Tailwind generated CSS from text in non-app files: the check script and the test that describes it. A required class that only the check names will always be present, so the check could never fail on it.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Require only classes the pages use, and keep `scripts/`, `tests/` and `e2e/` out of the scan | The check measures the app's CSS. Test files no longer add classes to production CSS | yes |
| Reword the test's comment so it doesn't contain `h-64` | Edits Max's regression test, and any later test that names a class would bring the problem back | no |
| Build the required class names from parts so Tailwind can't see them | Hard to read, and hides the problem instead of fixing the scan | no |

## Resolution

`web/app/globals.css` gained `@source not "../scripts";`, `@source not "../tests";` and `@source not "../e2e";`. `web/scripts/check-css.mjs` now requires `.flex{` and `.w-full{`, which the pages use, and no longer requires `.h-64{`. A leftover PaperGraph spec number and a stale comment about graph containers were removed from the script. `tests/check-css.test.ts` is unchanged.

## Verification

Run on 2026-12-03 after the fix:

```text
npx vitest run tests/check-css.test.ts   →  Tests  2 passed (2)
npx vitest run                           →  Tests  448 passed (448)
next build --webpack                     →  exit 0
npm run check:css                        →  check:css: OK (1 files, compiled utilities present)
.h-64{ in built CSS                      →  0
mutated copy requiring .h-64{            →  check:css: FAIL; missing .h-64{  (exit 1)
tsc --noEmit, eslint app scripts tests/check-css.test.ts  →  clean
```

The Turbopack build (`npm run build`) is blocked in the sandbox (ISSUE-001). CI runs it.

`web/tests/check-css.test.ts`

## Takeaways

- **Concepts:** Tailwind v4 source detection, `@source not`, checks that pass on their own text
- **Recognise it faster:** if a check looks for a string in generated output, make sure the check's own text can't produce that string
- **Notes to review:** [ISSUE-006](ISSUE-006_upload-order-check-never-fails-first_12012026.md) and [ISSUE-010](ISSUE-010_rate-limit-test-stamps-every-fetch-at-once_12012026.md), the other tests that could pass without checking anything
