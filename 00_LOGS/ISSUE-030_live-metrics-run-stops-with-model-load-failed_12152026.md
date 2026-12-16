---
id: ISSUE-030
title: The live metrics run stops with ModelError load_failed and writes no results file
created: 2026-12-15 08:09 EST
status: workaround
milestone: M5
area: eval
workflow_step: eval-harness
task: T-055
spec: SPEC-031
command: METRICS_SET=dev1 npx playwright test -c playwright.metrics-live.config.ts
resolved:
commit:
pinned_by:
concepts:
  - error wrapping
  - WebLLM model load
  - browser storage
---

# ISSUE-030: The Live Metrics Run Stops with ModelError load_failed and Writes No Results File

`The first live metrics run on the browser model (plan Task 7, dev1) failed while loading the model, so no dev set has a found file to score.`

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

The live dev1 run was started from `web/` on 2026-12-14, after the metrics eval build at 21:07. It was expected to label every dev1 PMID and write `eval/results/metrics-found-dev1-<stamp>.json`. It failed at 21:29 and wrote no file. The owner thought the dev runs were still going on 2026-12-15, until the score command found no file for any set. Here's the relevant part of `web/test-results/.../error-context.md`:

```text
Error: page.evaluate: ModelError: load_failed
    at http://127.0.0.1:47834/papergraph-lite/_next/static/chunks/<chunk>.js:3:2790
    at async Object.load (.../<chunk>.js:3:2978)
    at async Object.load (.../<chunk>.js:20:1096)
```

`.last-run.json` says `"status": "failed"`. No later run has started: the folder still holds this run's output.

## Predict First

Answer these before you scroll:

1. `load_failed` is the adapter's catch-all code. What does that tell you about the error WebLLM actually threw, and what does it hide?
2. The same model loads on the public site. What is different about a Playwright-launched Chrome with its own fresh profile?
3. ISSUE-017 saw a model load fail in a live trial too. Which of its causes could apply here, and how would you tell?

## Explanation

<!-- What the error or behaviour means in plain English. No fix yet. -->

`load_failed` is the adapter's catch-all: any error from WebLLM's `CreateMLCEngine` without a known name or out-of-memory wording gets that code. Until this issue, `createWebLlmModel` then threw a new `ModelError` carrying only the code, so WebLLM's own error name and message were gone before the live run could report them. The run therefore proves only that the model didn't load, not why. The eval hook loads the model before labelling anything, so a failed load ends the whole run and no found file is written.

## Approach

<!-- The investigation steps in the order taken. Dead ends stay in; they are part of
     the lesson. -->

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The site's content security policy blocks the host the weights are redirected to | Read the policy in `web/out-metrics-eval/index.html`, then a header-only request for `params_shard_0.bin` on huggingface.co | The redirect goes to `us.aws.cdn.hf.co`, which the policy allows, as it does `huggingface.co` and `raw.githubusercontent.com` | ruled out (from this network, on 2026-12-15) |
| 2 | WebGPU is missing in the Chrome that Playwright opens | Read `codeFor` in `web/lib/answer/model.ts` | A missing or unusable WebGPU throws a named error that maps to `no_webgpu`, not `load_failed` | ruled out |
| 3 | The disk is too full for the browser cache (a cause in ISSUE-017) | `df -h` on the data volume | 87 GiB free, 91% used | ruled out as the main cause |
| 4 | The run can't say why, because the adapter drops WebLLM's error | Read `createWebLlmModel`'s catch block | `throw new ModelError(codeFor(err))` keeps the code only | ruled in: fixed so `ModelError.detail` keeps `Name: message` (cut to 500 characters) and the eval hook throws `model load failed: <code> (<detail>)`. Tests in `web/tests/answer/model.test.ts` and `web/tests/evals/metrics-eval-hook.test.ts` failed first, then passed; full suite 1653 passed |
| 5 | The failure repeats | Three dev1 runs on 2026-12-15 (08:10, 08:14 and 08:17 EST), same profile, before the rebuild | All three loaded the model and wrote a found file of 30 calls each; the first fetched weights from `huggingface.co` and `us.aws.cdn.hf.co`, the next two used the cache | ruled out: not reproduced. The 2026-12-14 failure was transient; its cause is unknown because the detail was not kept then |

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

Workaround. The model loads again, so the dev runs are unblocked, but the cause of the 2026-12-14 failure is unknown. What changed: `ModelError.detail` keeps WebLLM's own error (`web/lib/answer/model.ts`), and the metrics eval hook throws `model load failed: <code> (<detail>)`, so the next failed load names its cause. What remains: if a live run fails at load again, record the detail here and find the cause; until then the entry stays `workaround`.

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
