---
id: ISSUE-011
title: The score scripts can't start under npm run in the sandbox
created: 2026-12-02 15:16 EST
status: workaround
milestone: M1
area: tooling
workflow_step: environment
task: T-016
spec: none
command: npm --prefix web run score:search
resolved:
commit:
pinned_by:
concepts:
  - tsx CLI and its IPC socket
  - sandbox limits on local sockets
---

# ISSUE-011: The score scripts can't start under npm run in the sandbox

While plan Task 11 was being built, `npm run score:*` failed before the script itself ran.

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

Logged after the workaround, from the Task 11 agent's report. The agent ran the new `score:search` script through npm, expecting it to start and parse its arguments. It failed while tsx was starting up, before the script itself ran. Here's the relevant excerpt of the error:

```text
listen EPERM ... tsx-501/....pipe
```

## Predict First

Answer these before you scroll:

1. Why would a tool that only runs a TypeScript file try to *listen* on anything?
2. Is this the script's fault, tsx's, or the environment's?
3. How could you load the same tsx without that step?

## Explanation

The `tsx` command-line tool opens a local Unix socket (an IPC pipe) in the temp folder when it starts. The sandbox doesn't let commands listen on local sockets, so tsx stops before the script runs.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The script is broken | `npm run score:search` | `listen EPERM` on a tsx pipe, before any script output | ruled out: the failure is in tsx's start-up |
| 2 | Loading tsx as a Node loader avoids the socket | `node --import tsx scripts/score-search.ts --bogus` | Exit 3, as designed | ruled in as a workaround |

## Root Cause

The tsx CLI starts an IPC socket that the sandbox blocks, as with ISSUE-001's port limit. The same tsx loaded with `node --import tsx` doesn't open the socket.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Use `node --import tsx` for sandbox smoke checks | Same loader, no socket. Only sandbox runs need it | yes |
| Change the npm scripts to `node --import tsx` | Would suit the sandbox, but changes what Max decided to run | no |
| Allow local sockets in the sandbox | Max's decision | not changed |

## Resolution

Workaround only. No project file changed for this. Still to do: Max runs `npm --prefix web run score:search -- --bogus` in his own terminal, expecting exit 3.

## Verification

From the Task 11 agent's report: offline smoke runs with `node --import tsx` exited 2, 3, 2 and 3, as designed. No regression test pins a sandbox limit.

## Takeaways

- **Concepts:** tsx CLI and its IPC socket, sandbox limits on local sockets
- **Recognise it faster:** `listen EPERM` on a `.pipe` or port in the sandbox is the sandbox, not the code
- **Notes to review:** [ISSUE-001](ISSUE-001_default-build-stops-at-globals-css_12012026.md), the same kind of limit for ports
