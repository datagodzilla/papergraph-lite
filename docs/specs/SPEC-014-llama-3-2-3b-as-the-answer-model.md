# SPEC-014: Llama-3.2-3B writes the answers, downloaded from Hugging Face in the visitor's browser
*Created: 2026-12-09 08:26 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: "Accept as written" (ACCEPT-SPEC-014-20261209). Max chose the model the same day from the trial results |
| Changes | SPEC-001 §3 (Answer model row: `<pin>` becomes the model below), §10 open question 1 (answered); `web/lib/config.ts` (`ANSWER_MODEL_ID`, `ANSWER_MODEL_DOWNLOAD_MB`, `ALLOWED_ORIGINS`); `NOTICE` |
| Milestone | M2 (T-020, M2 Task 3 Steps 4 and 5) |

## Context

M2 needs one model that runs in the visitor's browser (SPEC-002 D2) and writes the answer from this search's
sentences. The trial (`web/e2e/model-trial.spec.ts`) put 6 synthetic questions through the site's own `runAnswer`
for 4 candidates from `@mlc-ai/web-llm` 0.2.89's `prebuiltAppConfig.model_list`, in headed Chrome on Max's Mac
(Apple GPU, `metal-3`). Results: `eval/results/model-trial-2026-12-09T13-01-05Z.json`. The trial itself was blocked
for a night by ISSUE-017 (lost pages, slow downloads), which is worked around.

| Model | Right outcome (of 6) | First try | Readable | Failures | chars/s | Download (MB, cold) |
|---|---|---|---|---|---|---|
| **Llama-3.2-3B-Instruct-q4f16_1-MLC** | **4** | 2 | 6 | 2 declined (Q4, Q5) | 47.0 | 1,817.5 |
| Qwen2.5-1.5B-Instruct-q4f16_1-MLC | 3 | 1 | 5 | 1 held back (grounding), 2 unreadable | 51.6 | 878 (earlier run) |
| Phi-3.5-mini-instruct-q4f16_1-MLC | 3 | 0 | 3 | 3 unreadable | 82.1 | 2,166.7 |
| Qwen2.5-3B-Instruct-q4f16_1-MLC | 1 | 1 | 6 | 5 declined | 16.7 | 1,754.7 |

Download figures include about 9 MB of the trial's own harness page. Six questions are a small sample: one question
moves a share by about 17 points.

## Grilled

Proposed answers; Max confirms or rewrites them in his own words.

| Question | My answer |
|---|---|
| Llama's 4 of 6 is below the M2 pace (at least 7 of 10). Why pick it? | It is the best of the four, every draft was readable, and its misses were declines, which show "not enough evidence" rather than a wrong claim. The M2 threshold stays; Task 5 and the live eval show whether the prompt needs work |
| Does a 1.8 GB first download hurt visitors? | Yes: twice Qwen 1.5B. The button states the size and nothing downloads before the click (R12); later visits load from the browser cache |
| The site doesn't host the weights. Do Llama's licence terms apply? | Treat them as applying: the site makes a Llama product available to visitors. Display "Built with Llama" and carry the Notice (D4). Cheap, and safe either way |
| Hugging Face may redirect other visitors to a CDN host the trial never saw. Exact hosts or a wildcard? | Exact hosts (D3). A blocked host fails safe: no answer, the results stay (R20). Add a host by decision spec if it shows up |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Llama-3.2-3B | Best score (4/6), all readable, fails by declining | 1.8 GB; Llama 3.2 Community License duties (attribution, Notice, acceptable use) |
| B. Qwen2.5-1.5B | Smallest (0.9 GB); permissive licence on its card | 3/6; two unreadable replies and one grounding hold-back |
| C. Phi-3.5-mini | Fastest (82 chars/s); MIT on its card | 3/6 and half the replies unreadable; largest download |
| D. Qwen2.5-3B | All readable | Declines nearly everything (1/6); slowest |
| E. No model (search ships alone, SPEC-001 §10) | No download, no licence duties | No answers; M2 not met |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `ANSWER_MODEL_ID = "Llama-3.2-3B-Instruct-q4f16_1-MLC"`, taken from `prebuiltAppConfig` of `@mlc-ai/web-llm` 0.2.89 (pinned exactly). Its entry: weights `https://huggingface.co/mlc-ai/Llama-3.2-3B-Instruct-q4f16_1-MLC`, library `https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models/v0_2_87/base/Llama-3.2-3B-Instruct-q4f16_1_cs1k-webgpu.wasm`, `vram_required_MB` 2263.69, context window 4096 | Best trial result; Max's choice (2026-12-09) |
| D2 | `ANSWER_MODEL_DOWNLOAD_MB = 1800`, shown on the button as "downloads about 1800 MB" | Measured 1,817.5 MB cold, minus about 9 MB of harness page, plus a few MB of library cached from an earlier run; rounded to the nearest 100 MB because it is an estimate for the visitor |
| D3 | `ALLOWED_ORIGINS` gains exactly `https://huggingface.co`, `https://raw.githubusercontent.com` and `https://us.aws.cdn.hf.co`, the origins the trial recorded for this model (runs at 01:13 and 13:01 UTC on 2026-12-09). The content security policy reads the same list | The site may reach only allowlisted addresses (CLAUDE.md). A host outside the list fails safe |
| D4 | Licence duties of the Llama 3.2 Community License (version release date 2024-09-25), read from Meta's licence page on 2026-12-09: show "Built with Llama" beside the answer button and in the privacy notice (s.1.b.i(B)); add to `NOTICE` the text "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved." with links to the licence and the Acceptable Use Policy (s.1.b.i(A), (iii)) | The base model card gives `license: llama3.2`; the MLC build gives no licence of its own, so the base licence governs |
| D5 | No new guardrail for the Acceptable Use Policy. Its health items (s.1.d unlicensed practice of medicine; s.4 disclose known dangers) are met by SPEC-001's scope (evidence for a data scientist, not advice for a patient) and the exact answer label (R15) | The label already says a small AI model wrote it and no person reviewed it |
| D6 | The EU clause in the Acceptable Use Policy covers only Llama 3.2's multimodal models; this model is text-only, so no regional block | Read from the policy text on 2026-12-09 |

## Consequences

- **Gets better:** answers can be built and tested (Tasks 4 to 6) against a pinned model.
- **Gets worse / trade-offs accepted:** a 1.8 GB first download; licence duties in the UI and `NOTICE`; the site
  now depends on Hugging Face and GitHub being up.
- **Effect on the ship threshold (SPEC-001 §6):** none changed. The M2 gate (every answer shown passes all checks; at
  least 7 of 10 answered; 0 unsupported claims found by Max) is measured on `eval/questions.json` in Task 6.
- **Diagrams to refresh:** the architecture figure's outside addresses (three model origins added).
- **Rollback:** change `ANSWER_MODEL_ID`, `ANSWER_MODEL_DOWNLOAD_MB` and `ALLOWED_ORIGINS` by a new decision spec;
  with no model, search ships alone (SPEC-001 §10).

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `ANSWER_MODEL_ID` and `ANSWER_MODEL_DOWNLOAD_MB` hold the D1 and D2 values, and the id is in the installed package's `prebuiltAppConfig.model_list` | `web/tests/config.test.ts` |
| AC2 | `ALLOWED_ORIGINS` and `cspContent()` list exactly the NCBI, iCite and three D3 origins, nothing else | `web/tests/allowlist.test.ts` |
| AC3 | The answer button reads `Write a short answer (downloads about 1800 MB)`, and "Built with Llama" shows beside it and in the privacy notice | Component tests in Task 5 |
| AC4 | `NOTICE` contains the D4 Notice sentence and both links | `web/tests/notice.test.ts` (new) |
| AC5 | A blocked or failed model download shows `No answer this time.` and keeps the results | Existing R20 tests, re-run in Task 5 |

## For a non-technical reader

We tried four free AI models that run inside the visitor's own browser, and chose Meta's Llama 3.2 (3B), the one that
answered best on our test questions. When it can't support an answer, it says so instead of guessing. Visitors who
ask for an answer download it once (about 1.8 GB); nothing is downloaded until they click. Meta's licence asks us to
say "Built with Llama" and to include its copyright notice, which costs nothing. Whether its answers are good
enough to ship is decided later, on ten real test questions.

## What I learned

`<Max writes two or three sentences here.>`

## Out of scope

- Prompt changes to raise Llama's answer rate (Task 5, after the live eval shows whether they are needed).
- Other CDN hosts Hugging Face may use for other visitors (a later decision spec if one shows up).
