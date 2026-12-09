---
id: ISSUE-017
title: The model trial fails with a bare "Error" or hangs at load
created: 2026-12-08 20:49 EST
status: open
milestone: M2
area: eval
workflow_step: eval-harness
task: T-020
spec: none
command: MODEL_TRIAL=1 MODEL_TRIAL_DEBUG=1 MODEL_TRIAL_IDS=Qwen2.5-1.5B-Instruct-q4f16_1-MLC npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts
resolved:
commit:
pinned_by:
concepts:
  - Playwright page.evaluate rejection
  - browser Cache Storage keyed by origin
  - stage deadlines in a long manual run
---

# ISSUE-017: The Model Trial Fails With a Bare "Error" or Hangs at Load

Once the model trial ran through `runAnswer` (trial v2, M2 Task 3), four runs in Max's terminal failed before any question was scored.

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

**What was run:** `web/e2e/model-trial.spec.ts` (Max's terminal, headed Chrome, run from `web/`), each time with `MODEL_TRIAL=1` and a list of WebLLM model IDs.

**Expected:** Qwen2.5-1.5B to download about 886 MB and score the 6 synthetic questions within about 10 minutes. The morning's single-shot trial (v1, `eval/results/model-trial-2026-12-08T14-24-15Z.json`) loaded the same model in 30.52 s.

**What happened:** four runs on 2026-12-08, none of which scored a question.

| Run | Results file | Models | What it recorded |
| -- | -- | -- | -- |
| A | `eval/results/model-trial-2026-12-09T00-41-53Z.json` | Qwen2.5-1.5B, then Llama-3.2-3B | Qwen: `"error": "Error"`, 17.2 MB transferred. Llama interrupted, 2 models did not run |
| B | `eval/results/model-trial-2026-12-09T00-48-50Z.json` | Qwen2.5-1.5B | 886.3 MB transferred, then `"error": "TrialTimeout"` at the 40-minute per-model deadline |
| C | `eval/results/model-trial-2026-12-09T01-13-33Z.json` | all 4 | `"error": "Error"` on every model: 254.4, 18.4, 8.9 and 8.9 MB transferred |
| D | none (stopped) | Qwen2.5-1.5B, with the debug stage logs | stuck after `load start`, then `load 0%`, for more than 5 minutes |

Run A's Playwright failure (`web/test-results/…/error-context.md`):

```text
Error: model failed; see the results file

expect(received).toBeNull()

Received: "Error"
```

Run D's terminal, as Max pasted it:

```text
Failed to load resource: the server responded with a status of 404 (Not Found)
[trial Qwen2.5-1.5B-Instruct-q4f16_1-MLC] load start
[trial Qwen2.5-1.5B-Instruct-q4f16_1-MLC] load 0%
```

## Predict First

Answer these before you scroll:

1. The trial turns every failure inside the page (load, generate, a question) into a named code such as `load_failed` or `out_of_memory`. What does a bare `"Error"` in the results file tell you about *where* the failure happened?
2. Run B downloaded the whole model and still timed out, but the morning's run loaded it in 30 s. Name two things that could differ between the two runs.
3. Why did the results file give no clue to the cause, and what would you change so the next run does?

## Explanation

The record for a failed model holds only a fixed word, never an error message, so the results file stays free of text (the repository is public). That kept the file safe, but it also hid the cause from Max's terminal.

A bare `"Error"` comes from the spec's outer catch: `page.evaluate` itself rejected, rather than code inside the page failing and returning a code. That happens when the page or its GPU process crashes, the page reloads, or the window closes during the run.

A run that downloads the full model and then times out, or sits at `load 0%`, is the load step not finishing inside its deadline. That can be a slow download, a hang during GPU set-up, or the page-side load code never settling.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The failure is inside the model code | Read `errorCode` in `web/e2e/model-trial/record.ts` and the load path in `web/lib/answer/model.ts` | Load errors become `ModelError` codes such as `load_failed`, so a bare `"Error"` can't come from them; it comes from the spec's outer catch around `page.evaluate` | ruled out |
| 2 | Run B was slow work, not a hang | Read run B's results file | 886.3 MB transferred, then `TrialTimeout` at 40 minutes; 6 questions × the 90 s `ANSWER_TIMEOUT_S` can't fill that | ruled out; something never settled |
| 3 | We can't see the cause | Added debug-only stage logs, real error messages printed to the terminal, and stage deadlines (load 10 min → `LoadTimeout`, each question 150 s → `run_error:QuestionHang`) | Reviewed and approved. Run D then stopped at `load start` | narrowed to the load step |
| 4 | Load stalls at download or at GPU set-up | Added debug-only load progress (`load N%`) and Chrome flags against background throttling | Run D showed `load 0%` and nothing more for minutes | points at the download |
| 5 | The download is slow | `curl` of the first model shard from huggingface.co, from the sandbox and from Max's terminal | Sandbox: 5 MB in 18.6 s. Max's terminal: 39,462,962 bytes in 60.0 s (curl timed out), about 0.66 MB/s. The morning run took about 30 s for 884 MB | ruled in for the hang |
| 6 | Each run re-downloads everything | Read the spec | Each model launched a fresh `mkdtemp` profile, so every run downloaded every model again; at 0.66 MB/s one model takes about 22 minutes, past the 10-minute load deadline | ruled in |

Still open: the bare `"Error"` in runs A and C has no message yet. The next run prints it in debug mode (`outer error:`, `[pageerror]`, `[page crash]`).

## Root Cause

`<Filled when the issue closes. Known so far: the load hang is the slow download (about 0.66 MB/s) times a fresh profile on every run. The bare "Error" is not yet explained.>`

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `<Filled at close: shared cache, fresh downloads with a longer limit, or wait for a faster network>` | `<trade-off>` | `<Max chose the shared cache on 2026-12-08; record the reason here at close>` |

## Resolution

`<Filled at close. In progress: a shared, persistent trial profile (MODEL_TRIAL_CACHE_DIR, default under the temp folder), a fixed harness port so the cache keeps its origin, "cache": "warm" | "cold" per record, and deadlines of load 30 min, per model 50 min, test 55 min. It is uncommitted and under review.>`

## Verification

`<The command that proves the fix.>` Its output:

```text
<output excerpt>
```

`<The regression test that pins it>`

## Takeaways

- **Concepts:** `<Playwright page.evaluate rejection, browser Cache Storage keyed by origin, stage deadlines>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
