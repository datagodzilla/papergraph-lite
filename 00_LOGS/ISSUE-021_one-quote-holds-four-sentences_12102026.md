---
id: ISSUE-021
title: One quoted "sentence" holds four sentences of its abstract
created: 2026-12-10 20:13 EST
status: resolved
milestone: M2
area: retrieval
workflow_step: eval-harness
task: T-022
spec: SPEC-023
command: Max's review of the SPEC-023 gate runs (answers-2026-12-10T14-06-05Z, Q10 quote 3)
resolved: 2026-12-10
commit:
pinned_by: web/tests/evidence/highlight.test.ts (splitSentences: "ends a sentence at a reference number after the stop, keeping the number with its sentence"; "does not treat a decimal, a lower-case follow-on or Fig. as a reference-number boundary")
concepts:
  - sentence segmentation
  - test-first bug fix
---

# ISSUE-021: One Quoted "Sentence" Holds Four Sentences of Its Abstract

The answer showed one quote that was four sentences long, found in Max's review of the M2 gate runs.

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

In the second SPEC-023 gate run, Q10 (NAION and semaglutide) showed a quote with the ID `39163055:4`. SPEC-023 quotes one evidence sentence per pick, so the quote should have been one sentence. It ran to four sentences. Max marked it "no (but there's a bug)" on the review sheet. The pattern at the three missed boundaries, with every word replaced (no abstract text is kept here):

```text
... <word>.1 <Capital> ... <word>.2 <Capital> ... <word>.3 <Capital> ...
```

## Predict First

Answer these before you scroll:

1. Which part of the app decides where one evidence sentence ends?
2. What is different about the three places where this text should have been split?
3. What would a fix risk breaking that splits correctly today?

## Explanation

The app splits each abstract into evidence sentences, and SPEC-023 quotes one of them per pick. A sentence that is really four sentences shows four claims under one ID, and the relevance check sees the words of all four. So one long run-on "sentence" passes relevance more easily and makes a quote harder to review.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The splitter in `web/lib/evidence/sentences.ts` misses these boundaries | Read `BOUNDARY` | It ends a sentence only at a stop followed by whitespace (`/[.!?]+["')\]]*(?=\s)/`). In `nerve.1 It`, a digit follows the stop | Ruled in |
| 2 | The app sees plain digits, not superscript markup | Looked the record up on PubMed (the API marks them `^1^`), then ran the splitter on the text with plain digits | Old IDs line up: the long piece is `:4`, as in the gate run | Ruled in |
| 3 | A test pins it | Added a synthetic three-reference-number test in `web/tests/evidence/highlight.test.ts` | It failed before the fix: one piece came back instead of four | Ruled in |

## Root Cause

Some abstracts flatten reference superscripts into the text, so a stop is followed by a number and then a space (`nerve.1 It`). The splitter's boundary pattern needed whitespace straight after the stop, so it never ended a sentence there.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Let the boundary take an optional reference number (1 to 3 digits, lists and ranges such as `2,3` and `4-6`), counted only after a word or bracket and before a capital | Keeps the number with its sentence, so text still matches the abstract exactly. A decimal such as `3.2 Points` and a lower-case follow-on stay unsplit; `Fig.2` stays under the abbreviation rule | Yes: the smallest change, and both directions are tested |
| Strip reference numbers before splitting | Quotes would no longer match the abstract word for word, which breaks SPEC-023 AC2 | No |
| Split at every stop followed by a digit | Splits decimals such as `3.2 Points` | No |

## Resolution

`BOUNDARY` in `web/lib/evidence/sentences.ts` now accepts an optional reference number after the stop. A match with a number counts only after a letter, bracket or quote and before a capital letter. The abbreviation rule applies to `Fig.2` as it does to `vs.`. This is a bug fix inside the existing evidence rules, so no decision spec. Sentence IDs change for affected abstracts; earlier run files keep their old IDs as history.

Not fixed here: an initial (a capital letter and a stop before a surname) still ends a sentence (sentences 2 and 3 of the same abstract). That predates this issue and is a separate limit.

## Verification

`npx vitest run` in `web/`, then the splitter on the real abstract (PMID 39163055, digits as the app sees them). Its output, with the abstract's words replaced:

```text
 Test Files  38 passed (38)
      Tests  1120 passed (1120)

39163055:4 | <sentence ending in>.1
39163055:5 | <sentence ending in>.2
39163055:6 | <sentence ending in>.3
39163055:7 | <last sentence>.
```

`npx tsc --noEmit` exited 0 and `eslint` printed nothing for the two changed files. The two tests named in `pinned_by` keep it fixed: the first failed before the fix.

## Takeaways

- **Concepts:** sentence segmentation, test-first bug fix, pinning both directions (the split you want and the splits you don't)
- **Recognise it faster:** a quote much longer than its neighbours, or a digit glued to a stop (`word.1 Next`)
- **Notes to review:** `web/lib/evidence/sentences.ts` and its tests in `web/tests/evidence/highlight.test.ts`
