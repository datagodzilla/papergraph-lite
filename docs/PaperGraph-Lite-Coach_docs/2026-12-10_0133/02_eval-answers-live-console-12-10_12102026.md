# Reading a Live Answer-Eval Run (Console)
*Created: 2026-12-10 07:54 EST*

---

## Max asked: "what does this mean: the live answer-eval console lines for Q01 to Q05"

*Mode 5: read an eval result. Saved: 2026-12-10 07:54 EST*

### Reading the live answer eval, as it runs

**In short:** so far, every question has been answered: 5 of 5. Q02 and Q03 have never been answered before in any of today's full runs. The "missing words" on a line that says `answered` don't mean the answer lacks those words. They are the words from statements that **were taken out** of the answer before you saw it. SPEC-021 calls this dropping a claim.

This run is the first on the build that includes SPEC-022. That change lets a claim's topic words come from anywhere in the paper the claim cites, not only from the cited sentence (ISSUE-019 row 26; built in the working tree, not yet committed).

#### How to read one line

Take Q01's line as the example: `answered [output_guard:ok, 2 attempts (retried after grounding)] missing words: type`.

| Part | What it means | Where it comes from |
| --- | --- | --- |
| `answered` | The page showed an answer | The page's answer element, read by [answers-live.spec.ts](../../../web/e2e/answers-live.spec.ts) |
| `output_guard:ok` | The last graph step that ran, and its code. The run reached the final check and passed | `stopReason` in [record.ts](../../../web/e2e/answers-live/record.ts) |
| `2 attempts` | How many times the model drafted an answer (`generate` steps). The limit is `MAX_SYNTH_ATTEMPTS` = 2 | Same |
| `(retried after grounding)` | The first draft had **no claim left** once grounding took out the unsupported ones, so the model got its one retry (SPEC-021 D2) | `retry_grounding` step code |
| `missing words: type` | The answer it showed had at least one claim taken out, because its cited sentence (or, under SPEC-022, its cited paper) lacked the word `type` | `missingWords`, exposed only in the answer-eval build (SPEC-021 D5) |

#### Your five lines, decoded

| Q | What happened |
| --- | --- |
| Q01 | Draft 1: every claim was taken out, so it retried. Draft 2: some claims kept and shown; one or more were taken out over `type` |
| Q02 | Draft 1: every claim was taken out, so it retried. Draft 2: every claim passed, and nothing was taken out |
| Q03 | Draft 1: every claim was taken out, so it retried. Draft 2: some claims shown; the ones using `sepsis` or `performance` were taken out |
| Q04 | Draft 1 passed whole. No retry and nothing taken out |
| Q05 | Draft 1 kept at least one claim, so there was **no retry**, even though claims using `glp`, `receptor`, `agonists`, `semaglutide` and `type` were taken out |

The console line doesn't show how many claims were taken out. That count, `droppedClaims`, goes to the results files that are written when the run ends.

#### The threshold, and where this run stands

The M2 answer gate is at least 7 of 10 questions answered (SPEC-001 §6). It has to hold on two live runs, not one (DECISION-ISSUE019-FIX-20261209). You also have to find 0 unsupported claims when you review the answers (SPEC-022 D8 restates both). This run has only reached Q05, so it doesn't count yet. Nothing has passed until the run's summary file exists and you sign off the gate.

For comparison, here are the same five questions in the four full runs before this one, oldest first. These are the runs on SPEC-021, the last two also with SPEC-017 D1 released. There are 8 older full runs, not shown. `drop N` means the answer was shown with N claims taken out:

| Q | 12-10 08:59 | 12-10 09:02 | 12-10 12:07 | 12-10 12:10 | This run (console, partial) |
| --- | --- | --- | --- | --- | --- |
| Q01 | answered | held_back:grounding | answered | answered | answered, retried |
| Q02 | held_back:grounding | failed:search_failed | held_back:grounding | failed:search_failed | answered, retried |
| Q03 | held_back:grounding | held_back:grounding | held_back:grounding | held_back:grounding | answered, retried |
| Q04 | answered, drop 2 | answered, drop 2 | answered, drop 1 | answered, drop 1 | answered, 1 attempt |
| Q05 | held_back:grounding | answered, drop 1 | answered | answered, drop 1 | answered, 1 attempt |

Over all 10 questions, those four runs answered 5, 5, 6 and 6, and none of their files has a `pass` field. The rightmost column comes from your console, not from a file, so it isn't counted with the others.

**What the table shows:** the change shows up exactly where SPEC-022 aimed it. Q02 and Q03 used to be held back on grounding after a retry. Now they get through on the retry.

#### What to study and what to investigate

These are things to look at, not fixes:

1. **Q03 is answered, but its `sepsis` claims were taken out.** SPEC-022 said Q03 was out of its reach: only 1 of the 7 evidence papers mentions sepsis, which is a search problem. So the answer you'll see may describe the papers without saying much about sepsis. Read it closely in your review. The gate asks whether each claim is supported, and you will also want to know whether the answer still answers the question. Grounding checks the first; only your review checks the second.
2. **Q05 dropped `semaglutide` and the other drug-class words in a single attempt.** One or more claims named the drug while citing papers that, by the check's reading, don't contain it. That is the guard doing its job: it stopped the model from pinning a drug name on a paper that doesn't mention it. Q05 didn't retry because draft 1 still had a kept claim (SPEC-021 D2). Worth investigating: which sentences those claims cited. The console doesn't say. The gitignored `answers-<UTC>.json` from this run holds the record, and rebuilding the evidence would show the rest, as in ISSUE-019 rows 24 and 25.
3. **`type` shows up twice (Q01 and Q05).** It is probably the "type" in a phrase such as "type 2 diabetes", but the console doesn't confirm that. Under SPEC-022 it is a topic word, so it passes if any cited paper has it. It dropped anyway, so the cited papers didn't contain it.
4. **Watch Q07 in the rest of the run.** It was held back on the citation check in both of the last two runs. This build now records why: `citationProblems` goes into the gitignored file, and `npm run eval:answers` prints it (SPEC-022 D7).
5. **Watch Q02 in the second run of the pair.** It has failed with `search_failed` in the second run of every earlier pair. ISSUE-019 row 27 added the step codes that will now say why.

**Check your understanding:** Q05 dropped five topic words but made only 1 attempt, while Q02 made 2 attempts and dropped nothing. In terms of SPEC-021 D2, what decides whether the model gets its retry?

Next steps:
- When the run finishes, I can read its `answers-summary-<UTC>.json` with you, to see whether it reaches 7 of 10.
- I can walk the code that does the taking-out and the retry (`runAnswer` and the verify node) one section at a time.

*Coach note: to check whether SPEC-022 was in this build, I ran one read-only git command (`git diff --stat` on `web/`). The coach normally runs no git commands.*
