---
id: ISSUE-003
title: The first npm install is refused
created: 2026-12-01 09:10 EST
status: workaround
milestone: M0
area: env
workflow_step: environment
task: T-003
spec: SPEC-002
command: npm --prefix web install
resolved:
commit:
pinned_by:
concepts:
  - sandbox network allowlist
---

# ISSUE-003: The first npm install is refused

The first package install for the site couldn't reach the npm registry.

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

Logged after the workaround, from the Task 1 report. The controller session didn't see this failure, and the report doesn't include the raw error. The install was expected to download the packages. The report says:

```text
npm registry was denied at first; retried once with `registry.npmjs.org` allowed.
```

## Predict First

Answer these before you scroll:

1. Is a refused connection the same as a missing package?
2. What sits between a sandboxed command and the internet?
3. What's the smallest permission that would let the install work?

## Explanation

Sandboxed commands reach the internet through a proxy that refuses any host not on its list. npm never reached the registry.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The registry isn't on the sandbox's list | Retry once, allowing only `registry.npmjs.org` for that command | The report says the install worked and added 649 packages | Ruled in |

## Root Cause

The sandbox's network list didn't include `registry.npmjs.org` for the first attempt.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Allow the registry for one command | The smallest access that works, and it changes no settings | Yes |
| Change the sandbox settings | Wider access, and it's Max's decision | No |

## Resolution

No project file changed because of this. **Still to do:** nothing in the project, but later installs in the sandbox may need the same one-command permission.

## Verification

The packages are installed. The controller session ran `npm --prefix web test`, which uses them:

```text
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

No regression test covers a sandbox limit.

## Takeaways

- **Concepts:** network allowlists
- **Recognise it faster:** check whether the host was refused before changing package versions
- **Notes to review:** none yet
