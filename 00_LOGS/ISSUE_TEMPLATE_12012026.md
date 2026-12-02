---
id: ISSUE-NNN
title: <short title naming the symptom, not the cause>
# This created value is the template's own creation time. Each issue file sets its own,
# from one `date "+%m%d%Y %Y-%m-%d %H:%M %Z"` call, matching the date in its filename.
created: 2026-12-01
status: <open | workaround | resolved>
milestone: <loop or milestone, e.g. M1>
area: <env | build | test | eval | data | retrieval | llm | guardrail | frontend | tooling>
workflow_step: <the step where the problem was identified; one id from the Workflow Steps table in README.md>
task: <T-NNN or none>
spec: <SPEC-NNN or none>
command: <the exact command that showed the problem>
resolved: <YYYY-MM-DD, or empty until resolved>
commit: <hash, or empty until the owner commits>
pinned_by: <path of the test that keeps it fixed, or empty>
concepts:
  - <concept>
---

# ISSUE-NNN: <Short Title>

<!-- Copy this file to ISSUE-NNN_<short-kebab-slug>_<mmddyyyy>.md, replace every <placeholder>,
     keep the section order, then delete this comment and add a row to the index in README.md. -->

`<One sentence: what broke, and where in the build it showed up.>`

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

<!-- What was run, what was expected, what happened. Then only the part of the raw error
     that matters, with paths relative to the repo root. -->

`<What was run, what was expected and what happened.>` Here's the relevant excerpt of the error:

```text
<error excerpt>
```

## Predict First

<!-- Two or three questions for the owner to answer before reading further. Write them when the
     issue is opened, before the cause is known. -->

Answer these before you scroll:

1. `<What does this error mean?>`
2. `<Where would you look first?>`
3. `<What are two possible causes?>`

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

`<explanation>`

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | `<hypothesis>` | `<command or inspection>` | `<result>` | `<ruled in or ruled out>` |

## Root Cause

<!-- One short paragraph: the actual cause, stated so it could be checked. -->

`<root cause>`

## Reasoning

<!-- The fix options considered, the trade-offs for this project, and why the chosen
     one won. -->

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `<option A>` | `<trade-off>` | `<yes or no, and why>` |

## Resolution

<!-- What changed: files, settings, commands. Plus any decision or spec it led to.
     For a workaround, say what remains to fix. -->

`<what changed, and the task, decision or SPEC-NNN it led to>`

## Verification

<!-- The command and output that prove the fix, and the regression test that pins it
     (the same path as pinned_by). -->

`<The command that proves the fix.>` Its output:

```text
<output excerpt>
```

`<The regression test that pins it: tests/test_<module>.py::<test>>`

## Takeaways

<!-- The concepts involved, how to recognise this faster next time, and links to the
     notes that explain them (PROJECT_DOCUMENTATION, or docs/learn/). -->

- **Concepts:** `<concept, concept>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
