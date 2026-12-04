---
id: ISSUE-013
title: Five browser tests find two alerts on the page
created: 2026-12-03 18:38 EST
status: resolved
milestone: M1
area: test
workflow_step: ci
task: none
spec: none
command: cd web && NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm run build && npm run e2e
resolved: 2026-12-04
commit: 15f478c
pinned_by: web/e2e/guards.spec.ts
concepts:
  - Playwright strict mode
  - ARIA live regions
  - Next.js route announcer
  - scoping locators to a landmark
---

# ISSUE-013: Five Browser Tests Find Two Alerts on the Page

Five Playwright tests fail in CI's Browser tests job, and in Max's local run, because `getByRole("alert")` matches two elements.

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

CI runs 47212136732 (commit 7fc5db7) and 47214345590 (commit 6208fdb) were green in every job except Browser tests. Max ran the same suite locally from `web/` and got 5 failed and 17 passed. The five failing tests are `e2e/guards.spec.ts:75`, `:83`, `:90` and `:97`, plus `e2e/results.spec.ts:153`. All five fail the same way:

```text
strict mode violation: getByRole('alert') resolved to 2 elements:
    1) <p role="alert" class="rounded-lg border p-3 text-sm">Please remove patient details.</p> aka getByText('Please remove patient details.')
    2) <div role="alert" aria-live="assertive" id="__next-route-announcer__"></div> aka locator('[id="__next-route-announcer__"]')

Call log:
  - Expect "toContainText" getByRole('alert') with timeout 5000ms
```

The failure in `results.spec.ts` is the same, except that the first element is the `<div role="alert">` that holds "PubMed could not be reached, …".

The tests expected one alert, the app's error or refusal message.

## Predict First

Answer these before you scroll:

1. What does Playwright's "strict mode violation" mean, and why does it fail the test instead of picking the first match?
2. The second element is empty and none of the app's components create it. Where might it come from?
3. Do you fix this by changing the app or the test? What would each choice cost?

## Explanation

A Playwright locator in strict mode must match exactly one element before it acts or asserts. Here it matched two, so it refuses to guess. The app's message is one of them. The other is the route announcer that Next.js's App Router puts on every page, outside `<main>`. It's an empty `role="alert"` live region that reads the new page title to screen readers after a client-side navigation. The page isn't broken. The test is asking a question that has two answers.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | CI built from a tree that was missing files | Compared all 98 tracked `web/` and `.github/` files at 6208fdb with the reviewed tree | Every file matched | Ruled out |
| 2 | The app renders its message twice | Read the failure text in Max's local run | The second match is `#__next-route-announcer__`, an empty div that Next.js adds | Ruled out |
| 3 | The locator isn't scoped | Read the six `page.getByRole("alert")` calls in the two spec files | None of them is limited to `<main>` | Ruled in |

## Root Cause

Next.js's App Router renders an empty `<div role="alert" aria-live="assertive" id="__next-route-announcer__">` outside `<main>` on every page. The six alert locators asked the whole page for `role="alert"`, so whenever the app showed its own alert there were two matches, and Playwright's strict mode failed the assertion.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Scope the locator to `<main>` with one helper | Keeps every assertion; matches how a user perceives the page (the announcer is invisible and empty) | Yes: smallest change, nothing weakened |
| Add `.first()` to each locator | Passes, but would silently pick the announcer if the order changed | No |
| Change the app's alert to another role | Breaks the accessibility the alert gives screen-reader users | No |

## Resolution

Max chose "Just fix it" on 2026-12-03. `web/e2e/guards.spec.ts` and `web/e2e/results.spec.ts` each get a helper, `appAlert(page)`, which returns `page.getByRole("main").getByRole("alert")`. All six alert locators now use it (five in guards, one in results). Every assertion stays as it was, including `.not.toContainText(...)`, and no `.first()` was added. `tsc --noEmit` and `eslint e2e` pass. Committed by Max as `15f478c`.

## Verification

CI ran the full browser suite on GitHub after the fix. Read from the GitHub Actions API on 2026-12-04:

```text
run 47233978297 (15f478c)
  job web: success
    step Browser tests: success
run 47307774524 (2909678)
  job web: success
    step Browser tests: success
```

The runs before the fix, 47212136732 (7fc5db7) and 47214345590 (6208fdb), failed at that step. Max's local run output wasn't pasted, so the evidence is CI's. The tests that pin it are the six `appAlert(page)` assertions in `web/e2e/guards.spec.ts` and `web/e2e/results.spec.ts`.

## Takeaways

- **Concepts:** Playwright strict mode, ARIA live regions, the Next.js route announcer, scoping locators to a landmark.
- **Recognise it faster:** "resolved to 2 elements" with one of them empty and `id="__next-route-announcer__"` means the locator is too wide, not that the app renders twice.
- **Notes to review:** Playwright's locator docs on strictness, and Next.js's route announcer (App Router accessibility).
