---
id: ISSUE-002
title: The webpack build rejects the props in page.tsx
created: 2026-12-01 09:10 EST
status: workaround
milestone: M0
area: frontend
workflow_step: ci
task: T-003
spec: SPEC-002
command: npx next build --webpack
resolved:
commit:
pinned_by:
concepts:
  - React server and client components
---

# ISSUE-002: The webpack build rejects the props in page.tsx

After switching to webpack (ISSUE-001), the first build rejected the question form.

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

Logged after the fix, from the Task 1 report. The controller session didn't see this failure. The webpack build was expected to pass. The report quotes:

```text
Event handlers cannot be passed to Client Component props
```

## Predict First

Answer these before you scroll:

1. Where does `page.tsx` run when the site is built?
2. What can't be sent from that place to the browser?
3. What are two ways to fix it?

## Explanation

In Next.js, a page is a server component unless it's marked otherwise. It's rendered at build time, so it can't pass a function, such as a form handler, to the browser.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The form's `onSubmit` handler in the server component causes the error | Remove the handler and build again | The report says the build passed | Ruled in |

## Root Cause

`web/app/page.tsx` is a server component, and its form had an `onSubmit` handler.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Remove the handler | The M0 page has no search, so nothing needs it | Yes |
| Mark the page `"use client"` | Adds browser code that M0 has no use for. Task 9 can add an interactive component | No |

## Resolution

Removed the handler from `web/app/page.tsx`. **Still to do:** this entry stays at `workaround` until the browser test that would pin the fix (`web/e2e/static.spec.ts`) has run.

## Verification

The controller session ran the webpack build again after the fix. It exited with code 0 and listed the page as static:

```text
┌ ○ /
└ ○ /_not-found
```

`web/e2e/static.spec.ts` needs a working build, but it hasn't been run yet.

## Takeaways

- **Concepts:** server and client components
- **Recognise it faster:** "Event handlers cannot be passed" means a function is crossing from server to browser
- **Notes to review:** none yet
