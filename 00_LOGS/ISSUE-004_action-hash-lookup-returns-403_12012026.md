---
id: ISSUE-004
title: The action hash lookup returns 403
created: 2026-12-01 09:19 EST
status: workaround
milestone: M0
area: env
workflow_step: ci
task: T-004
spec: SPEC-002
command: curl https://api.github.com/repos/actions/checkout/git/ref/tags/v7.0.1
resolved:
commit:
pinned_by:
concepts:
  - sandbox network allowlist
---

# ISSUE-004: The action hash lookup returns 403

The first lookup of the GitHub Actions hashes was refused. The command above shows the form of the lookup; the report doesn't give the exact first command.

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

Logged after the workaround, from the Task 2 report. The controller session didn't see this failure. The lookup was expected to return JSON. The report quotes:

```text
curl: (56) CONNECT tunnel failed, response 403
```

## Predict First

Answer these before you scroll:

1. Which server sent the 403: GitHub or something in between?
2. What does `CONNECT tunnel` tell you?
3. What's the smallest permission that would help?

## Explanation

curl asked the proxy to open a connection, and the proxy refused. The request never reached GitHub.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The host isn't on the sandbox's list | Retry once, allowing only `api.github.com` for that command | The report says the lookups worked | Ruled in |

## Root Cause

`api.github.com` wasn't on the sandbox's network list for the first attempt.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Allow the host for one command | The smallest access that works | Yes |
| Use hashes from memory | A wrong hash could run the wrong code. The project's rules forbid it | No |

## Resolution

No project file changed because of this. **Still to do:** nothing in the project. Later lookups in the sandbox may need the same one-command permission.

## Verification

The controller session looked up all five tags again, with `api.github.com` allowed. All five hashes matched. The first line was:

```text
checkout v7.0.1 commit 3d3c42e5aac5ba805825da76410c181273ba90b1 MATCH
```

No regression test covers a sandbox limit.

## Takeaways

- **Concepts:** network allowlists, proxy tunnels
- **Recognise it faster:** a 403 on `CONNECT` comes from the proxy, not the website
- **Notes to review:** none yet
