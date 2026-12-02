---
id: ISSUE-005
title: The Python hash lookup stops with IncompleteRead
created: 2026-12-01 09:19 EST
status: workaround
milestone: M0
area: env
workflow_step: ci
task: T-004
spec: SPEC-002
command: a temporary Python urllib lookup script (exact command not recorded)
resolved:
commit:
pinned_by:
concepts:
  - interrupted HTTP responses
---

# ISSUE-005: The Python hash lookup stops with IncompleteRead

After the network fix in ISSUE-004, a temporary Python script stopped partway through the hash lookups.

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

Logged after the workaround, from the Task 2 report. The controller session didn't see this failure, and the report doesn't include the full error. The script was expected to read all five lookups. The report names this error:

```text
http.client.IncompleteRead
```

## Predict First

Answer these before you scroll:

1. Did the server refuse the request, or did the reply stop early?
2. Why might a retry be safe here?
3. How would you check that the retried results are right?

## Explanation

The connection closed before the whole reply arrived. These lookups only read data, so retrying them is safe.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The reply was cut short along the way | Use curl, with up to four attempts for each lookup | The report says every call gave the same results | Consistent with the hypothesis, but not proved |

## Root Cause

Not proved. The report blames an unreliable proxy, but nobody has tested that.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Use curl with a limited number of retries | Simple, and the script is temporary | Yes |
| Find out why the proxy cut off the reply | Outside this project, and nothing here depends on it | No |

## Resolution

No project file changed. **Still to do:** the cause is unknown. Look into it if it happens again.

## Verification

The controller session's own curl lookups ran without retries. All five matched, including:

```text
deploy-pages v5.0.1 commit 368f82528645a54fb793d4d04e342629a3f51346 MATCH
```

This confirms the hashes, not the cause. There's no regression test, because the script was temporary.

## Takeaways

- **Concepts:** partial replies, safe retries
- **Recognise it faster:** `IncompleteRead` means the reply started and then stopped
- **Notes to review:** none yet
