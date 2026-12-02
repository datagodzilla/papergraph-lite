---
id: ISSUE-001
title: The default production build stops at globals.css
created: 2026-12-01 09:10 EST
status: resolved
milestone: M0
area: build
workflow_step: environment
task: T-003
spec: SPEC-002
command: NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm --prefix web run build
resolved: 2026-12-01
commit:
pinned_by: .github/workflows/ci.yml
concepts:
  - Turbopack and PostCSS worker processes
  - sandbox limits
---

# ISSUE-001: The default production build stops at globals.css

The first production build of the site shell failed in the Claude Code sandbox.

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

Logged after the workaround. The build was expected to write `web/out/`. It exited with code 1. The controller session reproduced it:

```text
Error [TurbopackInternalError]: Failed to write app endpoint /page
Caused by:
- [project]/app/globals.css [app-client] (css)
- creating new process
- binding to a port
- Operation not permitted (os error 1)
```

## Predict First

Answer these before you scroll:

1. Which line names the operation that failed, and which lines only say where it happened?
2. Is the CSS file itself wrong? How could you tell?
3. What are two reasons a process might not be allowed to bind to a port?

## Explanation

Turbopack starts a separate process to run PostCSS and tried to bind a local port while doing so. The operating system refused. The CSS file is only where the build had got to.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The CSS or app code is wrong | Build with `next build --webpack` from `web/` | Exit 0, and `web/out/` was written | Ruled out |
| 2 | The sandbox blocks local ports | Run the default build again in the sandbox and read the error | `binding to a port`, then `Operation not permitted` | Ruled in. A run outside the sandbox would confirm it |

## Root Cause

The sandbox for this session doesn't let commands bind local ports, and Turbopack's PostCSS step needs one. The default build hasn't been run outside the sandbox yet.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Run the default build outside the sandbox | Max has to run it, but it tests the build that CI will use | Yes, for the gate |
| Use `--webpack` for checks in the sandbox | Quick, but a different bundler from the default | Yes, as a workaround only |
| Change the build script to webpack | Would change the project to suit a local limit | No |
| Allow local ports in the sandbox settings | Changing the settings is Max's decision | Not changed |

## Resolution

No project file changed. Sandbox checks use `next build --webpack`. The default (Turbopack) build was then confirmed outside the sandbox, on GitHub Actions, so the cause was the sandbox and not the project. The sandbox's port limit is still there, so sandbox builds keep using `--webpack`.

## Verification

The webpack build in the sandbox exited with code 0. Its output included:

```text
✓ Generating static pages using 4 workers (3/3) in 364ms
```

This proves the workaround, not the default build.

The default build ran outside the sandbox on GitHub Actions on 2026-12-02 UTC (CI run 46788038671, commit `d1958c6`). The build session read the job steps from GitHub's public API:

```text
web success 2026-12-02T01:32:35Z 2026-12-02T01:33:40Z
    8 Build under the repository path success
    9 Check Tailwind compiled success
    11 Browser tests success
```

`.github/workflows/ci.yml` (the `web` job's build step) runs the default build on every push and pull request, so it keeps this checked.

## Takeaways

- **Concepts:** bundler worker processes, sandbox limits
- **Recognise it faster:** read to the last "Caused by" line. `Operation not permitted` points to permissions, not code
- **Notes to review:** none yet
