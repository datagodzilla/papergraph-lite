---
id: ISSUE-017
title: The model trial fails with a bare "Error" or hangs at load
created: 2026-12-08 20:49 EST
status: workaround
milestone: M2
area: eval
workflow_step: eval-harness
task: T-020
spec: none
command: MODEL_TRIAL=1 MODEL_TRIAL_DEBUG=1 MODEL_TRIAL_IDS=Qwen2.5-1.5B-Instruct-q4f16_1-MLC npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts
resolved:
commit:
pinned_by: web/tests/answer/trial-record.test.ts (outerErrorCode, shouldResume, buildModelRecord resumes)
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
| 7 | The shared cache fixes both symptoms | Shared Chrome profile and fixed harness port; runs E and F (2026-12-09 01:52 and 01:56 UTC) | Both still a bare `"Error"` after about 9 MB counted; neither record has the `cache` field, so the failure is outside the harness's own catches. Run F's only request origin was the local harness | hang fixed; bare `"Error"` not |
| 8 | Rosetta (lead from the other session) | Every run now writes a log to the temp dir, outside the repo; it records node's arch, the WebGPU adapter, page errors and the outer error | Run at 02:03 UTC: `darwin/arm64`, `webgpu: adapter apple metal-3`, no crash event | ruled out (Rosetta and missing WebGPU) |
| 9 | What the bare `"Error"` is | Same log | `page.evaluate: Execution context was destroyed, most likely because of a navigation.` about 19 s after `load start`, at `load 0%`. Nothing in the harness or web-llm calls a reload or sets `location` | ruled in: the browser replaced the page mid-download; why is still open |
| 10 | Where the page went | Added logging of main-frame navigations, new tabs, failed requests and load events; a navigation during the trial is now recorded as `PageNavigated` (a crash as `PageCrash`, a close as `PageClosed`) | Run at 02:10 UTC: no navigation this time. `load 0%` at 02:10:55, then `[page closed]` and `Target page, context or browser has been closed` at 02:12:50, recorded as `PageClosed`. No crash event, no Chrome crash dump and no macOS crash or jetsam report. The cache grew from 250 MB to 292 MB during the run | the page is lost in different ways (reload, close), never by a crash; who closes it is not known |
| 11 | Work around the lost page | Test first: after `PageNavigated`, `PageClosed` or `PageCrash`, the trial reopens the harness (and relaunches Chrome if it closed) and loads again, up to `RESUME_LIMIT` = 3 times within the one per-model deadline. The record gets `resumes`. The harness page now shows the live stage and "Leave this window open", and the log tells `[browser closed]` from `[page closed]` | Vitest 940/940, tsc and eslint clean. Waiting on Max's next run | workaround, not yet verified |
| 12 | Chrome evicts the cache because the disk is nearly full | `du` of the shared cache profile while nothing ran; `df -h` | The cache shrank from 292 MB to 279 MB with no run in progress. The Data volume is 97% full (35 GiB free of 926 GiB). The harness now logs the origin's usage, quota and `navigator.storage.persist()` result each run | lead; points at low disk space (storage pressure) |
| 13 | Run with the workaround and the storage line | Run at 12:49 UTC on 2026-12-09, Qwen2.5-1.5B only | `storage: usage 30 MB of quota 10767 MB, persisted false`; `cache cold` (the 279 MB cached earlier was gone); 878 MB downloaded in about 76 s (`load 0%` to `load 100%`); all 6 questions ran; no lost page, no resume. The disk was still 97% full (27 GiB free) | unblocked; the download was fast this time, so the lost page was not tested |
| 14 | Four models in one run | Run at 13:01 UTC on 2026-12-09, four models | All four finished, no lost page, no resume. Qwen2.5-1.5B came from the cache (`cache warm`, 17.8 s). Chrome now grants persistent storage (`persisted true`); usage grew from 898 MB to 4456 MB across the run | workaround holds; root cause still not reproduced |

Still open: the bare `"Error"` in runs A and C has no message yet. The next run prints it in debug mode (`outer error:`, `[pageerror]`, `[page crash]`).

## Root Cause

Two causes, one of them only partly known:

- **The hang:** a slow download (about 0.35 to 0.66 MB/s on 2026-12-08, against about 11 MB/s on the 2026-12-09 run) times a fresh browser profile on every run, so each run started the roughly 880 MB download again.
- **The bare `"Error"`:** Chrome lost the trial page mid-download, once by a reload (`Execution context was destroyed`) and once by a close (`Target page, context or browser has been closed`), with no crash event and no crash report. Max did not touch the window. `errorCode` could only name these "Error". Why Chrome lost the page is not known. The evidence points at storage pressure: the disk was 97% full and the cached weights were evicted between runs. A competing download on the same connection (a speech-to-text model) made each download longer.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Shared, persistent cache profile and fixed port | A model downloads once, until Chrome evicts it | Yes (Max, 2026-12-08) |
| Fresh profile with longer limits | Every run downloads every model again | No |
| Auto-resume after a lost page (`RESUME_LIMIT` = 3) | Works around the lost page without knowing its cause; load seconds then cover every try | Yes (Max, 2026-12-09: diagnose, then auto-resume) |
| Pre-download the weights with `curl` and serve them locally | Stops exercising the Hugging Face origins that SPEC-014 needs evidence for | No |
| Free disk space before the trial | Most likely to stop eviction; Max's files, Max's call | Chosen by Max; not done before the 12:49 run |

## Resolution

Workaround in place, uncommitted:

- A shared, persistent trial profile (`MODEL_TRIAL_CACHE_DIR`, default under the temp folder) and a fixed harness port, so the cache keeps its origin. Deadlines: load 30 min, per model 50 min, test 55 min.
- A run log in the temp folder on every run: node arch, WebGPU adapter, storage usage and quota, stages, navigations, new tabs, failed requests, crashes and the outer error.
- `PageCrash`, `PageClosed` and `PageNavigated` instead of a bare `"Error"`, and up to 3 resumes after any of them, recorded as `resumes`.
- The harness page shows the live stage and "Leave this window open".

What remains: why Chrome loses the page. If a run records `resumes` or one of the page codes again, read the log's storage line and the free disk space, and reopen this entry.

## Verification

`MODEL_TRIAL=1 MODEL_TRIAL_IDS=Qwen2.5-1.5B-Instruct-q4f16_1-MLC npx playwright test -c playwright.model-trial.config.ts e2e/model-trial.spec.ts`, run by Max on 2026-12-09 (4.3 min). Its output:

```text
[trial Qwen2.5-1.5B-Instruct-q4f16_1-MLC] storage: usage 30 MB of quota 10767 MB, persisted false
[trial Qwen2.5-1.5B-Instruct-q4f16_1-MLC] result: finished; full log: <temp folder>/papergraph-model-trial-last-run.log
```

The results file `eval/results/model-trial-2026-12-09T12-49-36Z.json` has no `error` and no `resumes`: `transferred_mb` 878, `cache` cold, `load_seconds` 97.1. The resume path itself has not yet been exercised by a real lost page.

Pinned by `web/tests/answer/trial-record.test.ts`: `outerErrorCode (regression: ISSUE-017 bare Error)`, `shouldResume (regression: ISSUE-017 page lost mid-download)` and `buildModelRecord resumes`.

## Takeaways

- **Concepts:** `<Playwright page.evaluate rejection, browser Cache Storage keyed by origin, stage deadlines>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
