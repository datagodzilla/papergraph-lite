---
id: ISSUE-009
title: The template bake test can't write cookiecutter's replay file
created: 2026-12-01 20:08 EST
status: workaround
milestone: M1
area: tooling
workflow_step: tests
task: none
spec: SPEC-003
command: python -m pytest -q tests/test_bake.py (run from the template folder, in a venv under $TMPDIR)
resolved:
commit:
pinned_by:
concepts:
  - cookiecutter replay files
  - sandbox write limits
---

# ISSUE-009: The template bake test can't write cookiecutter's replay file

While moving the summary hub into the template (SPEC-003), the bake test failed in the sandbox before any generated test ran.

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

Logged after the workaround, from the hub task agent's report. The agent ran the template's bake test, expecting all 3 cases to pass. Each case failed with a `PermissionError` on cookiecutter's replay file in the home folder (`~/.cookiecutter_replay/_TEMPLATE.json`). The full traceback wasn't kept, so only that file name and error type are recorded here.

## Predict First

Answer these before you scroll:

1. Why would a tool that writes a project into a temporary folder also write into your home folder?
2. Is this a problem with the template, or with where the test runs?
3. What could change where cookiecutter keeps that file, without editing the test?

## Explanation

Each time cookiecutter generates a project, it saves the answers it used in a replay file, so the run can be repeated. By default that file goes into the home folder, which the sandbox doesn't let commands write to.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The template is broken | The bake test as written | `PermissionError` on `~/.cookiecutter_replay/_TEMPLATE.json` before any generated test ran | ruled out: the failure is a file write outside the sandbox |
| 2 | A config that moves the replay folder fixes it | `COOKIECUTTER_CONFIG=$TMPDIR/cc.yaml python -m pytest -q tests/test_bake.py`, with `replay_dir` set inside `$TMPDIR` | `3 passed` | ruled in as a workaround |

## Root Cause

The sandbox allows writes only to the working folders and `$TMPDIR`. Cookiecutter's default replay folder is in the home folder, so it can't be written. Max's own terminal has no such limit, so the test should pass there unchanged. That hasn't been checked yet.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Point `COOKIECUTTER_CONFIG` at a config in `$TMPDIR` | No change to the test. Only sandbox runs need it | yes |
| Pass `replay` settings inside `test_bake.py` | Changes a shared test to suit one environment | no |

## Resolution

Workaround only, and nothing in the template changed for it. Sandbox runs set `COOKIECUTTER_CONFIG` to a config in `$TMPDIR` whose `replay_dir` is also in `$TMPDIR`. Still to do: run the plain bake test in Max's terminal.

## Verification

`COOKIECUTTER_CONFIG=$TMPDIR/cc.yaml python -m pytest -q tests/test_bake.py`, run from the template folder. Its output, as the hub task agent reported it:

```text
3 passed
```

No regression test pins this. It's a sandbox limit.

## Takeaways

- **Concepts:** cookiecutter replay files, sandbox write limits
- **Recognise it faster:** a `PermissionError` on a path under the home folder, from a tool run in the sandbox, points to the sandbox's write limits, not to the code
- **Notes to review:** [ISSUE-008](ISSUE-008_pip-install-fails-certificate-check_12012026.md), the earlier sandbox problem
