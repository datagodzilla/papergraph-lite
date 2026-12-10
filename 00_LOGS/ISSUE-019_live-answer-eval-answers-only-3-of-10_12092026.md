---
id: ISSUE-019
title: The live answer eval answers only 3 of 10 questions
created: 2026-12-09 14:51 EST
status: open
milestone: M2
area: eval
workflow_step: verify
task: T-023
spec: SPEC-014
command: cd web && ANSWER_EVAL=1 npx playwright test -c playwright.answers-live.config.ts && npm run eval:answers
resolved:
commit:
pinned_by:
concepts:
  - lexical grounding check
  - small-model paraphrase
  - eval observability
---

# ISSUE-019: The Live Answer Eval Answers Only 3 of 10 Questions

The first live run of the answer eval (M2 gate, Task 7 Step 1) showed an answer for 3 of the 10 questions, and the gate needs at least 7.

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

The live eval ran every question through the real site with the pinned model (Llama-3.2-3B-Instruct-q4f16_1-MLC, SPEC-014), loaded from the cache. The test passed in 19.9 minutes, and every question reached an outcome. The M2 gate expects at least 7 of 10 answered; 3 were. Here's the relevant excerpt of the run and of `eval/results/answers-summary-2026-12-09T19-30-03Z.json`:

```text
Q01: held_back (grounding)     Q06: held_back (grounding)
Q02: answered                  Q07: held_back (grounding)
Q03: answered                  Q08: answered
Q04: no_answer                 Q09: not_enough_evidence
Q05: no_answer                 Q10: held_back (citation)

"answered": 3, "everyAnswerCitesOwnResults": true
"byStatus": { "held_back:grounding": 3, "answered": 3, "no_answer": 2,
              "not_enough_evidence": 1, "held_back:citation": 1 }
```

The search half worked on every question (result counts 3 to 100). Every answer shown cites sentences from its own results.

## Predict First

Answer these before you scroll:

1. The grounding check requires every question word a claim uses to appear in a sentence the claim cites. Why would a small model fail that more often than a large one?
2. "No answer this time." covers a timeout, an unreadable reply and a model error. Which of those would you expect from a 3B model writing JSON, with 90 seconds for every attempt?
3. Q09 (FIT sensitivity, 99 results) came back `not_enough_evidence`. Is that the model, or the 8 sentences chosen for it?

## Explanation

`<explanation>`

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The search half failed for some questions | Result counts in the summary and in the saved diagnostics runs | All 10 searches ran with every node `ok`; 3 to 100 results each | Ruled out |
| 2 | The diagnostics panel recorded why each answer stopped (timeout, unreadable, retry) | Decoded `papergraph-lite:diagnostics:v1` from the trial profile's localStorage (codes and milliseconds only) | Only the 10 search runs are saved. The answer panel never calls `record`, although `stepsFor` maps answer outcomes and SPEC-001 R22 asks for "check results" | The data to split `no_answer` is missing; a gap in T-022 |
| 3 | The held-back problems text is in the results file | Read `eval/results/answers-2026-12-09T19-30-03Z.json` (gitignored) | It keeps only the check name; the screen shows a fixed message, and the problems stay inside the graph | The words that failed grounding are not recorded |
| 4 | Saving each answer run's step codes will show why each question stopped | Max chose "diagnose, then rerun". The answer panel now saves every finished run to diagnostics (`stepsFor`, codes and ms only); the live eval reads the run saved after its click and `eval:answers` prints where each unanswered question stopped. Tests: `web/tests/answer-panel.test.ts` (R22, ISSUE-019 block), `web/tests/evals/answer-steps.test.ts`; full suite 1,029 passed | Run 2 (`answers-2026-12-09T21-54-38Z.json`, rebuilt `out/`): 2 of 10 answered. Every question now has step codes | Confirmed: the codes split every outcome |
| 5 | The 90 s timeout cuts the answers short | Step times in run 2's summary | No timeouts. The first `generate` takes 55 to 76 s because it includes the model load (the timer starts after it); every retry takes 4 to 16 s | Ruled out |
| 6 | The model writes a first draft that passes | Step codes in run 2 | 8 of the 9 first drafts that reached `verify` failed it (`verify:retry`); only Q08 passed first time. Which check failed attempt 1 is not recorded: `stepsFor` codes every retried step `retry` | First drafts rarely pass; the attempt-1 check is a new gap |
| 7 | The retry fixes what failed | Final codes in run 2 | Q01, Q06, Q07, Q10 end `verify:grounding` after 2 attempts; Q04, Q05 end `generate:unreadable` on the retry; Q09 is unreadable on both attempts; Q03 returned `not_enough_evidence`. The retry is a fresh prompt with the problems appended: the model does not see its own earlier draft | Ruled in: grounding (4) and unreadable replies (3) are the two causes |
| 8 | Unreadable replies can be prevented at the source | Read `web/lib/answer/model.ts` and WebLLM's `chat_completion.d.ts` | `generate` sends no `response_format`. WebLLM supports `{ type: "json_object", schema }`, which constrains decoding to the JSON shape | A candidate fix; Max to choose |
| 9 | Run-to-run variation | Run 1 against run 2 | Q03 answered in run 1, `not_enough_evidence` in run 2; Q09 went from `not_enough_evidence` to unreadable; Q10 from citation to grounding. `temperature: 0`, yet outcomes change, so the search results or the model's numerics differ between runs | One run is not enough to judge a fix |
| 10 | Constrained JSON decoding removes unreadable replies, and wording claims like their cited sentence (with the previous claims shown on a retry) gets grounded drafts through | Max chose these fixes and two gate runs (DECISION-ISSUE019-FIX-20261209). Built test-first: `DRAFT_SCHEMA` passed as WebLLM `response_format` (`web/lib/answer/model.ts`); a system-prompt line and a YOUR PREVIOUS CLAIMS block (`web/lib/answer/prompt.ts`, `web/lib/graph.ts`); `retried` on the outcome, coded `retry_<check>` (`web/lib/run-steps.ts`) and printed by `eval:answers`. Tests: `tests/answer/prompt.test.ts`, `tests/answer/model.test.ts`, `tests/graph.test.ts`, `tests/run-steps.test.ts`, `tests/evals/answer-steps.test.ts` (ISSUE-019 blocks); full suite 1,038 passed | Run 3 (`answers-2026-12-10T01-37-49Z.json`): 4 of 10 answered, 6 held back by grounding, 0 unreadable. 9 of 10 first drafts failed grounding; the retry recovered 3 (Q03, Q05, Q09) | Unreadable fixed; grounding not fixed by the prompt |
| 11 | The grounding check counts question-framing and function words as asked words | Read `checkGrounding` (`web/lib/answer/checks.ts`) and `tokenize` (`web/lib/pubmed/query.ts`); listed each eval question's asked words | `checkGrounding` drops only `STOP_WORDS`, not `QUESTION_WORDS`, so words like 'well', 'models', 'compared', 'studies', 'there', and function words such as 'have', 'been', 'much', 'between', 'like', 's' (from "What's") must appear in a cited sentence. 5 of the 6 held-back questions contain such words; Q04 (a keyword query with none) was also held back, so content-word paraphrase (for example 'AUC') plays a part too. The failing words themselves are not recorded | Likely, not proven: the failing words are needed |
| 12 | Narrowing the asked words to content words lets grounded drafts through, and recording the named words shows any remaining cause | Max chose "Spec + capture words". [SPEC-017](../docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md) drafted (proposed): D1 drops framing words (except direction words), a fixed function-word list and one-character tokens; D3 records the named words through a test-only build | Max then chose "Prove it first" (relayed from the M0/M1 session): D1 held, only D3 built | D3 only |
| 13 | The fixed build gives the same result on every run, and the strict rule is not a porting bug | Read every results file since the fix (`answers-2026-12-09T22-49-36Z`, `-23-18-05Z`, `2026-12-10T01-37-49Z`; `-03-21-54Z` holds 1 question only) and PaperGraph's `check_grounding` (`reference/papergraph/papergraph/qa/pipeline.py`, from line 302), a lead from another session | Three full runs: 2, 4 and 4 of 10 answered; 19 of 30 question-runs held back by grounding, 1 by citation, 0 unreadable. PaperGraph's check has the same asked-word rule (its docstring says "content words", but it drops only the same stop words), so Lite ported it faithfully | Grounding is the only remaining cause; the rule itself is inherited |
| 14 | Recording the words grounding named will show whether framing and function words cause the hold-backs | SPEC-017 D3 built test-first on `440618a`: `groundingGaps` (same problem lines), `missingWords` on a grounding hold-back (in memory), `data-held-back-words` only with `NEXT_PUBLIC_ANSWER_EVAL_HOOK=1`, `npm run build:answers-eval` into `out-answers-eval/`, which the live eval serves; `eval:answers` prints the words, the summary leaves them out. 7 new tests failed first; 3 deploy-guard tests. Review: spec ✅, 0 Critical, 1 Important (a reused server could serve `out/` without the hook, so missing words would look like none): fixed by `data-answer-eval-hook` on the answer section and a run that stops on the wrong build (test failed first). Full suite 1,049 passed | Run `answers-2026-12-10T03-39-05Z` (relayed): 3 of 10; grounding words recorded (Q03 sepsis, performance, drops, external, validation; Q06 lower, related, compared, care, observational; Q07 studies; Q10 there, omop, ohdsi, network, studies, between); Q01 and Q09 held back by citation | D3 worked; SPEC-017 D1 would release only Q07 |
| 15 | The missing content words are absent from the evidence the model is given (a selection problem), not paraphrased | Max chose "Diagnose first, D1 held" (relayed). Rebuilt each question's search and evidence with the app's own `runSearch` and `selectEvidence` against live PubMed (a scratch bundle outside the repo; aggregates only) | The 8 selected sentences cover few of the question's content words: Q01 5/16, Q03 5/13, Q06 9/12, Q07 8/12, Q09 12/15, Q10 2/12; about 390 to 530 of 1,500 tokens. `select_evidence` takes one top sentence from each of the 8 best-ranked papers, ranked by highlight terms from a query that keeps only the first 6 kept words and drops from the end: Q01's query stops before 'kidney disease', Q03's dropped 'sepsis' after 1 result, Q10 kept 'link between'. The topic is in lower-ranked results: 'kidney' in 61 result sentences (2 in the top 8 papers), 'observational' 8 (0). OMOP, OHDSI and network are in no result for Q10 | Ruled in: evidence selection (fed by the query builder) |
| 16 | Selecting by content-word coverage from all results would give the model its topic | Simulated a greedy cover selection (most new content stems first, at most 3 per paper, from all results) in the same scratch bundle | Coverage: Q01 5→15/16, Q03 5→12/13, Q06 9→12/12, Q07 8→12/12, Q09 12→15/15, Q10 2→7/12 (the rest is in no result). [SPEC-018](../docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md) proposed | Waiting on Max's acceptance of SPEC-018 |
| 17 | Building SPEC-018 (accepted by Max, ACCEPT-SPEC-018-20261209) puts the topic sentences in front of the model | Tests first in `web/tests/answer/select.test.ts` (SPEC-018 AC1 to AC5) and `web/tests/graph.test.ts` (a low-ranked covering sentence reaches the prompt); saw 4 fail for the missing cover pass; then built the cover and fill passes in `web/lib/answer/select.ts`, exported `stem` from `checks.ts` unchanged, and passed the question from the `select_evidence` node | vitest 1056 of 1056 passed, tsc and eslint clean. Grounding unchanged (SPEC-017 D1 held). Next: independent review, then Max rebuilds `out-answers-eval/` and runs the two gate runs | In, pending the live runs |
| 18 | With SPEC-018 the model gets its topic, so grounding holds back fewer answers | Live run `answers-summary-2026-12-10T03-58-53Z.json` on `out-answers-eval/` built at 22:58:45 EST from the SPEC-018 code (the bundle holds the `GROUNDING_IGNORED` list; commit `ac71f24` at 22:58:29). Compared the held-back words with the run before it (`03-45-31Z`, without SPEC-018) | 1 of 10 answered (was 3 of 10): 7 held back on grounding, 1 on citation, 1 search failure. The held-back words now include most of the question in Q03 and Q07, so claims restate several topic words but cite a sentence that holds only some of them. The cover pass picks sentences that each cover part of the topic, and one claim rarely cites all of them. Many held-back words are framing words that grounding still checks (`compared`, `related`, `observational`, `studies`; SPEC-017 D1, held) | Ruled out as the fix on one run (n = 10, noisy). SPEC-018 is in `main` but not deployed. Max decides next |
| 19 | The SPEC-018 evidence still lacks the held-back words, so selection is still the problem | Rebuilt the evidence for the 7 grounding hold-backs of the `03-58-53Z` run with the app's own `runSearch` and `selectEvidence(articles, question)` (scratch bundle, PubMed re-queried; 2 of 7 PMID lists identical to the run, the rest same top-20 papers in a different order), then counted how many of the 8 evidence sentences hold each held-back word | 33 of the 35 held-back words are in at least one evidence sentence, most in several (Q04 `copd` in 6 of 8, Q09 `fit` in 6, `immunochemical` in 5). The two that are not: `drops` (Q03) and `studies` (Q07, a framing word). So the model has the words but cites sentences that lack them. The grounding retry names the words but not where they are (`groundingProblem` in `web/lib/answer/checks.ts`) | Ruled out: selection now delivers the topic. Ruled in: the claim-to-citation step. Next fix is Max's choice |
| 20 | Telling the model where each missing word is lets the retry fix the citation | Built [SPEC-020](../docs/specs/SPEC-020-grounding-retry-names-the-sentences.md) (accepted, ACCEPT-SPEC-020-20261209) test-first: `groundingRetryLine` in `web/lib/answer/checks.ts`, used by the verify node in `web/lib/graph.ts`; saw 5 tests fail for the missing function and line | vitest 1073 of 1073, tsc and eslint clean. Grounding rule and `MAX_SYNTH_ATTEMPTS` unchanged | In, pending review and the live runs |
| 21 | With SPEC-018 and SPEC-020 together, the gate passes (at least 7 of 10 in two runs) | Max ran the two gate runs on `out-answers-eval/` rebuilt from `main` after `c17830e`: `answers-2026-12-10T05-09-43Z.json` and `answers-2026-12-10T05-18-52Z.json`. Rebuilt the evidence of every grounding hold-back with the same scratch bundle as row 19 | Run 1: 3 of 10 answered, 5 held back on grounding, 2 failed before the graph ran (Q06 and Q10, code `search_failed`). Run 2: 2 of 10 answered, 8 held back on grounding. Every hold-back went through a retry first; the SPEC-020 retry rescued 2 answers in run 1 and 1 in run 2. 72 of the 75 held-back words are in at least one evidence sentence (missing: `drops` in Q03, `dpp` and `4i` in Q10). The held-back words are mostly the question's own topic words (Q01: all 10 content words), so the model restates the question in a claim and cites a sentence that holds only part of it, even when the retry names the sentences | Ruled out: the gate fails in both runs (3 and 2, needed 7). Selection is not the cause; the 3B model's claim writing is. Next fix is Max's choice |
| 22 | Dropping only the ungrounded claims, instead of holding back the whole answer, lets the grounded claims through | Built [SPEC-021](../docs/specs/SPEC-021-drop-ungrounded-claims.md) (accepted, ACCEPT-SPEC-021-20261210) test-first in `web/lib/graph.ts` (verify node), `web/components/answer/answer-panel.tsx`, `web/e2e/answers-live.spec.ts`, `web/e2e/answers-live/record.ts` and `web/scripts/eval-answers.ts`; saw the new graph, panel and eval tests fail first. An independent review found one Important defect: after a drop, number problems were numbered by position among the kept claims while the retry lists the full draft. Fixed with a `skip` set in `checkNumbers` and a regression test; the re-review approved | vitest 1090 of 1090, tsc and eslint clean. Grounding rule, retry text, `MAX_SYNTH_ATTEMPTS` and the gate unchanged | In, pending the two live gate runs |
| 23 | With SPEC-021, the gate passes (at least 7 of 10 in two runs) | Max ran four live runs on `out-answers-eval/` rebuilt with SPEC-021 (`5acc0f6`): `answers-2026-12-10T05-40-02Z`, `05-42-28Z`, `08-59-20Z` and `09-02-52Z`. Tallied each question over the four runs, then applied the held SPEC-017 D1 word lists to the words each grounding hold-back named | Answered 6, 6, 5 and 5 of 10; 5, 5, 3 and 4 of those answers dropped at least one claim. Q04, Q08 and Q10 answered 4 of 4, Q01 and Q05 3 of 4, Q06 and Q09 2 of 4, Q02, Q03 and Q07 0 of 4. Q02 failed with `search_failed` in the second run of each pair and was held back otherwise. All 15 hold-backs were on grounding after a retry. SPEC-017 D1 would clear 1 of the 15 (Q07, `studies`). Five more come down to a single word: `nonvalvular`, `gi` (Q07), `hospitalized` (Q03), `related` (Q06, twice). The rest name several of the question's topic words | Ruled out: the gate fails in all four runs (best 6, needed 7). SPEC-021 raised the answered count from 2–3 to 5–6. D1 alone is not enough. Next fix is Max's choice |
| 24 | The single-word near-misses (`nonvalvular`, `gi`, `hospitalized`, `related`, `average-risk`) are spelling or hyphen variants that the evidence writes differently | Rebuilt the evidence of Q03, Q06, Q07 and Q09 with a scratch bundle of the app's own search and `selectEvidence` (live PubMed), and counted each word's forms in the evidence sentences | Each word is in the evidence in the same form: `hospitalized` once (Q03), `related` once (Q06), `nonvalvular` once and `gi` twice (Q07), `average-risk` once (Q09). The claims cited a different sentence | Ruled out: no token-normalisation spec. Built the released SPEC-017 D1 (RELEASE-SPEC-017-D1-20261210) test-first in `web/lib/answer/checks.ts` (`askedWords`, `DIRECTION_WORDS`; `GROUNDING_IGNORED` moved there from `select.ts`). Saw 3 new tests fail first. vitest 1096 of 1096, tsc and eslint clean, independent review approved. Pending two live gate runs |
| 25 | With SPEC-017 D1 released, the gate passes | Max ran two live runs on `out-answers-eval/` rebuilt at 07:07 from the working tree with D1 (not yet committed; HEAD `8e47955`): `answers-2026-12-10T12-07-27Z` and `12-10-06Z`. Rebuilt the evidence of each grounding hold-back and checked, per missing word, whether it is in the cited papers' titles or abstracts rather than in the single sentence | 6 and 6 of 10 answered; 2 and 4 of the answers dropped claims. Held back: Q02 on grounding, then `search_failed` (the second run of a pair, as in row 23); Q03 and Q09 on grounding both times; Q07 on **citation** both times (the eval does not record the citation problem). Of the words that held back Q09, every FIT and colorectal word is in at least 5 of the 6 or 7 evidence papers but in only 2 to 6 of the 8 sentences. Q02's `atrial`, `fibrillation` and `stroke` are in every paper's title. Q03's `sepsis` is in 1 of 7 papers, so Q03 is a search problem, not grounding | Ruled out: gate fails (6 and 6, needed 7). D1 made no visible difference, as row 23 predicted. The topic words are in the cited papers, not in the cited sentence. Next fix is Max's choice |
| 26 | Grounding a claim's topic words in its cited paper's title or abstract, while direction words, negations and numbers stay tied to the sentence, lets the subject-plus-result claims through | Built [SPEC-022](../docs/specs/SPEC-022-topic-words-grounded-in-the-cited-paper.md) (ACCEPT-SPEC-022-20261210) test-first in `web/lib/answer/checks.ts` (`paperTexts`, `groundingGaps` papers argument), the verify node in `web/lib/graph.ts`, and the citation-problem hook (`answer-panel.tsx`, `e2e/answers-live`, `scripts/eval-answers.ts`). The SPEC-021 graph fixture moved to two papers (decision build note). The independent review found one Important defect: sentence-level words were taken from the question's spelling, so "reduces" could be grounded by the paper when the question said "reduced". Fixed with a fixed stem set and two regression tests; the re-review approved. Max then added a fixed direction and comparison list (AMEND-SPEC-022-D1-20261210), built test-first; its scoped review approved | vitest 1116 of 1116, tsc and eslint clean. Stricter side effects the review named: anatomy and product words such as "lower limb", "inferior vena cava" and "eye drops" must be in the cited sentence. Forms outside the list: `risen`, `worst`, `fell`, `decline` | In, pending the two live gate runs |
| 27 | Q02's `search_failed` in the second run of every pair (`05-42-28Z`, `09-02-52Z`, `12-10-06Z`) has one cause the eval can name | The failed record kept no steps, so it could not tell a PubMed error from a slow search. Added `searchStepsFrom` in `web/e2e/answers-live/record.ts`: a failed search keeps the step codes of the newest search run saved after the question was sent. Wired into `web/e2e/answers-live.spec.ts`. Saw 3 new tests fail first | vitest 1120 of 1120, tsc and eslint clean, independent review approved. No steps saved is read as "still searching at 60 s". That reading is inferred, not proven: a page that could not write storage would look the same | Instrumented, pending the next gate pair |
| 28 | With SPEC-022 and the direction list, the gate's answer count passes | Max ran two live runs on `out-answers-eval/` rebuilt at 07:40 from the working tree, with SPEC-022, AMEND-SPEC-022-D1 and row 27 in place (uncommitted; HEAD `f2bd497`): `answers-2026-12-10T12-40-51Z` and `13-15-16Z`. Rebuilt each answered question's results from live PubMed and listed the kept claims whose question words are in the cited paper but not the cited sentence | **10 of 10 and 7 of 10 answered**; 4 and 3 answers dropped claims; every answer cites its own results. Run 2: Q03 and Q06 held back on grounding. Q02 `search_failed` now names its cause: search `ok`, then fetch `pubmed_unavailable` after 267 ms, so the second run's fetch was refused, not slow. Claims kept only by paper-level grounding: run 1 Q02 claims 1 and 2, Q04 claims 2 and 3, Q06 claim 1, Q07 claim 1; run 2 Q04 claim 2, Q07 claim 4, Q09 claims 1 and 2. Run 1 Q09 and run 2 Q07 claim 2 could not be rebuilt, because PubMed's results had changed | The answer-count threshold (at least 7 of 10 in two runs) is met. The M2 gate is not passed: Max's review of every answer (0 unsupported claims), AC11 to AC14 and a commit of the tested code are still owed |
| 29 | The claims SPEC-022 keeps are supported | Built a local review sheet (scratchpad, not in the repo, because it quotes abstracts): every answer's claims from the two runs in row 28, each with its cited sentences rebuilt from live PubMed and its paper's title, with claims kept only by paper-level grounding flagged. Pre-screened it before Max's review | Claude's pre-screen, not Max's review: at least 6 of the 10 flagged claims look unsupported. Run 1 Q02 claims 1 and 2 ("comparable … in terms of c-statistic"; the sentences only list scores, or report bleeding). Run 1 Q07 claim 1 ("risk … is not established"; the sentence states an aim). Run 1 Q09 claim 1 (FIT results credited to a stool RNA test paper). Run 2 Q09 claims 1 and 2 (the MT-sDNA sensitivity and specificity figures credited to FIT). One unflagged claim also looks unsupported: run 2 Q10 claim 1 says the HR is low, but the sentence says the absolute rate is low; grounding can't see it, because the question says "HRs". With a title-only rule, all 6 flagged ones would have been dropped, since their missing words are not in the cited paper's title | Ruled in: paper-level grounding over the whole abstract lets the model credit one test's or score's results to the question's topic. The answer count in row 28 is partly made of unsupported claims. Waiting on Max's review and his choice for SPEC-022 |
| 30 | Reverting SPEC-022's paper-level grounding removes the misattribution path | Max chose "Revert to sentence-level" (REVERT-SPEC-022-D2-20261210). Added a regression test in `web/tests/graph.test.ts`: a claim whose subject is only in the cited paper's title is held back on grounding. It failed under SPEC-022. Then removed `paperTexts`, the papers argument, `NEGATION_WORDS` and `COMPARISON_WORDS`, and the SPEC-022 grounding tests. Restored the SPEC-021 fixture | vitest 1109 of 1109, tsc and eslint clean. `web/lib/answer/checks.ts` now differs from the last commit only by the reviewed SPEC-017 D1 change. SPEC-022 D7 (citation problems) and row 27 (search steps) stay | Done. Grounding is back to the cited sentence. The answer count is expected to fall back to the 5–6 range of rows 23 and 25; the next step is Max's decision on the answer design |
| 31 | An extractive answer removes the reworded-claim failure mode | Max chose the extractive option ("go with A"), answered SPEC-023's four questions and accepted it (ACCEPT-SPEC-023-20261210). Wrote failing tests first: 58 failed for the right reasons. Then built picks in `prompt.ts`, `checkPicks` in `checks.ts`, per-pick verify and per-quote output guard in `graph.ts`, quotes with titles in the panel, and ID-only eval records. The trial fixture showed a limit: "The area under the curve was 0.74" answers "How accurate was the model at predicting 30-day readmission?" but shares no word with it, so with no title it fails relevance | vitest 1117 of 1117, tsc and eslint clean. The browser tests (`e2e/answer.spec.ts`) could not run here: the sandbox blocks the Next.js build and the local port. Two trial-fixture tests pin the limit (it fails relevance with no title, and passes once its paper's title names the topic) | Built. Waiting on Max's browser tests and gate runs. Watch for relevance hold-backs on questions worded unlike their sources |

## Root Cause

`<root cause>`

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `<option A>` | `<trade-off>` | `<yes or no, and why>` |

## Resolution

`<what changed, and the task, decision or SPEC-NNN it led to>`

## Verification

`<The command that proves the fix.>` Its output:

```text
<output excerpt>
```

`<The regression test that pins it>`

## Takeaways

- **Concepts:** `<concept, concept>`
- **Recognise it faster:** `<the signal to look for next time>`
- **Notes to review:** `<link to the section or note>`
