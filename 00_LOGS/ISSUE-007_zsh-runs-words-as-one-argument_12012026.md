---
id: ISSUE-007
title: zsh runs several words as one command or argument
created: 2026-12-01 09:19 EST
status: workaround
milestone: M0
area: tooling
workflow_step: environment
task: T-004
spec: SPEC-002
command: for c in "run typecheck"; do npm --prefix web $c; done
resolved:
commit:
pinned_by:
concepts:
  - word splitting in zsh and bash
---

# ISSUE-007: zsh runs several words as one command or argument

During M0 checks, commands stored in shell variables failed twice in zsh: once for the controller session (Task 1) and once for the Task 2 agent. The command above is a shortened version of the controller's.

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

Logged after the fix. The controller session saw the first failure. The loop was expected to run typecheck, lint and `check:css`. All three exited with code 1. The lint part of the output was:

```text
== npm run lint: exit 1
Unknown command: "run lint"
```

The Task 2 report describes the second failure: `N="npm --cache ..."; $N test` gave `no such file or directory`.

## Predict First

Answer these before you scroll:

1. How many arguments did npm get from `$c`?
2. Would bash have done the same?
3. Did the project checks fail, or did they never start?

## Explanation

Unlike bash, zsh doesn't split an unquoted variable into words by default. npm got `run lint` as one argument, so the checks never started.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The project checks are failing | Run each script with `npm --prefix web run "$s"` | Typecheck, lint and `check:css` all exited with code 0 | Ruled out |
| 2 | zsh passed several words as one argument | Read the error, which shows `"run lint"` as one command | The error matches | Ruled in |

## Root Cause

Both commands relied on bash's word splitting, but the shell was zsh.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Write out each command, or keep only one word in the variable | Works the same in both shells | Yes |
| Turn on zsh's word splitting | Easy to forget, and it changes how other commands behave | No |

## Resolution

No project file changed. Later commands were written out in full, or kept only one word in each variable. **Still to do:** nothing in the project. No test can pin this, because it happened in one-off commands.

## Verification

The controller session ran the checks again, with only the script name in the variable:

```text
== npm run typecheck: exit 0
== npm run lint: exit 0
== npm run check:css: exit 0
```

## Takeaways

- **Concepts:** zsh word splitting
- **Recognise it faster:** an unknown command with a space in its name was probably passed as one argument
- **Notes to review:** none yet
