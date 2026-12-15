# SPEC-032: The Browser Model Writes a Short Prose Summary of the Quotes, Shown Only Where a Stricter Check Passes
*Created: 2026-12-14 19:27 EST*

| Field | Value |
|---|---|
| Status | **closed, not built (Max, 2026-12-14): "stop here and keep the code summary"** (Option D, after the D1 replay failed; see Replay result). Before that, accepted (Max, 2026-12-14 19:32 EST): "accept SPEC-031, run the offline replay" (Option A). Drafted as SPEC-031 and renumbered to SPEC-032 the same evening, because another session's SPEC-031 (`SPEC-031-the-model-labels-numbers-that-code-finds.md`) was accepted first |
| Changes | SPEC-023 D1 and D2 (the model gains one narrow writing task, only about the sentences already quoted), SPEC-030 D3 and its Out-of-scope line "A summary written by the model, from any model size", and the `CLAUDE.md` rule that the model "writes no text". The code summary (SPEC-030 D3), the quotes, the chips and the table stay as they are. Search, evidence selection, the picks, `MAX_SYNTH_ATTEMPTS`, `SHOW_ANSWER` and the gate numbers don't change |
| Loop | After SPEC-030 (2026-12-14). Max re-raised the prose summary that SPEC-030 had set aside |

## Context

- **What a reader gets today.** The answer panel shows up to 4 sentences the model picked, word for word (SPEC-023). Above them sits a summary written by code from fixed templates (SPEC-030 D3). It states counts and ranges only, such as "2 quoted sentences report a hazard ratio, from 0.71 to 0.88", and never says what the quotes mean together.
- **Why SPEC-030 ruled prose out.** A scratch test had Llama 3.2 3B (the site's model) and Llama 3.1 8B, both through Ollama, write cited summaries for the 10 eval questions. Claude graded the 69 sentences; Max has not re-graded them.

  | Model | Supported | Unsupported | Off the question | No finding or citation | Total |
  |---|---|---|---|---|---|
  | 3B | 13 | 16 | 2 | 4 | 35 |
  | 8B | 17 | 11 | 4 | 2 | 34 |

  The unsupported sentences did four things:
  - relabelled risk and odds ratios as hazard ratios
  - moved numbers between papers
  - made up values and claims
  - dropped or swapped populations

  The old prose checks (`checkGrounding`, `checkNumbers`) caught 26 of the 27 unsupported sentences. They also rejected 8 of the 30 supported ones.
- **What that leaves open.** Those checks were one sentence away from zero leaks, and they had no rule for the first failure kind, a relabelled ratio. A check that compares each number's *kind* as well as its value might close the gap. That can be tested **offline**: the 69 graded sentences and their evidence are still in this session's scratchpad, outside the repo. No model run and no cost are needed.
- **Who sees it.** `SHOW_ANSWER` is false (SPEC-019), so the public site shows no answer at all, and no summary of either kind. Anything this spec builds appears only in the fake-model and answers-eval builds until Max decides SPEC-019's switch separately.

## Grilled

Max asked to skip the questions, so `/grillme` did not run. These are the hardest questions Claude could find, with proposed answers for Max to confirm or change.

| Question | Proposed answer |
|---|---|
| Max's own lesson in SPEC-030 says code should build the summary. What changed? | No new evidence; what changed is the priority. So this spec doesn't build on hope. It first replays a stricter check on the 69 graded sentences, against thresholds set now (D1). If the replay fails, the build stops |
| The new check is tuned on the same 69 sentences it is tested on. Isn't that circular? | Partly, yes. The replay is a cheap way to stop early, not the proof. The proof is a fresh live run of the 10 eval questions, twice, with Max grading every summary sentence (D8). That run is held out |
| If the passing sentences are near-copies of one quote, what does prose add? | Maybe nothing. The replay reports how many passing sentences draw on two or more quotes (D1), and Max judges whether that is worth the build |
| One sentence fails the check. Drop it, or drop the whole summary? | Drop the sentence and keep the rest, as SPEC-021 did for claims. If none is left, only the code summary shows (D6) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. The model writes 1 to 3 sentences about the quoted sentences only. A stricter check runs on each sentence. The work is gated on an offline replay first (recommended)** | Gives Max the prose asked for. The replay costs an hour and no money, and stops the work if the check can't hold. The code summary remains as the fallback | Model-written text reaches the reader again. The check can't prove a sentence is faithful, only that it uses no number, word or label its sources lack. Adds a second model call, so the answer takes longer |
| B. Prose written by code from the quotes: linking sentences such as "One paper on readmission reports that '…'", plus the existing summary | Nothing new can be false. Testable string for string | Still reads as templates, which Max found too plain in SPEC-030. It adds little beyond the quotes |
| C. A larger browser model, such as Llama 3.1 8B | Somewhat better prose | In the test it still wrote 11 unsupported sentences out of 34. A larger download than today's 1,800 MB (`ANSWER_MODEL_DOWNLOAD_MB`). Needs a model-change spec and a new trial |
| D. Do nothing | No new risk | Leaves Max's request unmet |

## Decisions (proposed, for Option A)

| # | Decision | Why |
|---|---|---|
| D1 | **Replay gate first, before any site code.** Write `checkSummary` (D4) and a script, `web/scripts/replay-summary-check.ts`, that runs it over the 69 graded sentences. The script reads the graded file from a path given on the command line and prints counts only. **Pass:** 0 of the 27 unsupported pass, and at least 15 of the 30 supported pass. **Also reported, no threshold:** how many off-the-question sentences pass, and how many passing sentences cite two or more sentences. If the replay fails, stop and bring the counts to Max. Max then chooses between Options B and D | Thresholds set before the run. A cheap test that can stop the build early |
| D2 | **The model writes about the quotes only.** After `output_guard` and `answerFindings`, a new node, `summarize`, sends the model the quoted sentences (at most 4, with their paper titles) and the question, and nothing else. The reply shape is `{"sentences": [{"text": "...", "sentence_ids": ["..."]}]}`, with at most `MAX_SUMMARY_SENTENCES` = 3 sentences | The model can't draw on evidence the reader doesn't see, so every claim is checkable against the quotes on the page |
| D3 | **Budgets** (new, in `web/lib/config.ts`): `MAX_SUMMARY_SENTENCES` = 3, `MAX_SUMMARY_TOKENS` = 300, and `MAX_SUMMARY_ATTEMPTS` = 1 (no retry). The call shares `ANSWER_TIMEOUT_S`. `RECURSION_LIMIT` (30) still covers the graph | One call keeps the extra wait short. A failed summary is not an answer that failed: the quotes still show |
| D4 | **The stricter check, `checkSummary`, runs per sentence.** A sentence must pass all six rules: (1) it cites at least one ID, and every ID is a quoted sentence; (2) every number appears, with the same sign and value, in a cited sentence (today's `checkNumbers` rule); (3) **new:** for every score `extractMetrics` finds in the sentence, a cited sentence holds the same kind (AUC, hazard ratio, odds ratio, risk ratio, sample size, follow-up) with the same value; (4) **new, stricter than today:** every content word, not only the question's asked words, appears by stem in a cited sentence, its title or the question; (5) no word from `DIRECTION_WORDS` or SPEC-030's AC4 list appears unless a cited sentence has the same stem; (6) the output guard's identifier and advice rules | Rule 3 targets relabelled ratios. Rules 2 and 4 target moved numbers, made-up values and swapped populations. Rule 5 stops the summary adding a direction its sources lack |
| D5 | **New switch `SHOW_ANSWER_PROSE: boolean = true`**, read through `answerProseShown()` = `answerShown() && SHOW_ANSWER_PROSE` | One-line rollback. While `SHOW_ANSWER` is false, the public site shows nothing new |
| D6 | **Panel.** The code summary keeps its place and label. Below it, sentences that pass appear under the label **"Written by a small AI model from the quoted sentences below and checked by code. No person has reviewed it."** Each sentence ends with its `[sentence id]` links. If no sentence passes, no prose block or placeholder appears; the panel looks as it does today | The reader can tell code-written facts from model-written prose, and can check each prose sentence against the quote it cites |
| D7 | **Privacy (as SPEC-023 D10).** Prose is derived from abstracts, so the LangSmith payload, the results file and the committed summary record only counts per question: sentences written, passed, and dropped by rule number. No prose text goes into any of them | Keeps abstract text out of uploads and out of the public repo |
| D8 | **Sign-off.** Max grades every prose sentence the answers-eval build shows for the 10 eval questions, in two runs, under SPEC-023 D9. The bar is **0 unsupported**. The grades go in a local review file, with counts only in `00_PROJECT_TRACKER/decisions.md`. No minimum is set for how often prose appears, because the fallback is safe | The same bar as M2's answers. The live runs are the held-out test the replay can't be |
| D9 | **Order of work:** D1 → Max's look at the counts → tests and code (D2 to D7) → live runs → D8. One session at a time in `web/` | Each step can stop the next |

## Notes fixed before the replay (2026-12-14, before any count was seen)

These settle details D1 and D4 leave open. They were written down before the replay ran, so the counts can't shape them.

| # | Note |
|---|---|
| N1 | **The "quoted set" in the replay.** The SPEC-030 test gave the models every evidence sentence of the top 10 papers (up to 23 per question), not 4 picked quotes. So in the replay, rule 1 accepts any ID from that question's evidence, and rules 2 to 5 use the sentences each claim cites, as on the site |
| N2 | **Reporting words.** Rule 4 lets a summary use a short fixed list of reporting words without a source: study, studies, trial, trials, author, authors, report, reports, reported, found, find, finds, show, shows, showed, shown, observed, however, while, whereas, but, and the number words one to ten. Negations ("not", "no") are not on the list. Tokens with a digit are left to rules 2 and 3 |
| N3 | **A stricter variant, reported only.** Rule 4 as written accepts a word found in the cited sentence, its paper's title or the question. The question part is weaker than the old grounding check, which required the question's own words to be in the cited sentence (SPEC-017), and SPEC-022 showed that title words can leak. So the replay also reports variant **V1**, where rule 4 accepts cited sentences only. D1's pass/fail uses rule 4 as written. If V1's counts differ, Max chooses which rule the site uses |
| N4 | **Rule 5's word list.** It holds `DIRECTION_WORDS` plus SPEC-030 AC4's list: reduce, increase, lower, higher, improve, worse, benefit, harm, protect, effect, significant, associated, cause, better, matched by stem, and the phrase "risk of", matched as text |

## Replay result (D1), 2026-12-14 19:36 EST: the gate failed, so the build stops

Run with `node --import tsx scripts/replay-summary-check.ts --from <scratch file>` from `web/` over the 69 graded sentences (30 supported, 27 unsupported, 6 off the question, 6 with no finding or citation). Exit code 1.

| Rule 4 sources | Supported passed | Unsupported passed | Off the question passed | No finding passed | Passing sentences citing 2+ |
|---|---|---|---|---|---|
| As written (cited sentence, title or question): **decides the gate** | 22 of 30 | **5 of 27** | 6 of 6 | 0 of 6 | 10 |
| V1 (cited sentences only): reported only | 18 of 30 | **1 of 27** | 6 of 6 | 0 of 6 | 6 |

Sentences failing each rule (as written): rule 1: 4, rule 2: 9, rule 3: 1, rule 4: 31, rule 5: 13, rule 6: 0.

**Gate (D1): FAIL.** 5 unsupported sentences passed, and the bar was 0. Supported passed 22, and the bar was at least 15.

What let them through (from the check's own failure lists, no abstract text):
- **4 of the 5:** rule 4 accepted words found only in the question. The old grounding check rejected all four for that reason, which is the weakness N3 named.
- **The 1 that also passes V1:** its only unsupported word was a term with a digit in it, a disease abbreviation. N2 leaves tokens with a digit to rules 2 and 3, and rule 2's number pattern doesn't read a digit inside a word, so the word went unchecked by any rule.
- **Not caught by any rule:** all 6 off-the-question sentences passed. The rules can't judge relevance.

Under D1 the work stops here, and Max chooses between Options B and D. Closing either gap now and replaying would tune the check on the sentences it is scored on. A fair test would need a fresh graded set. The check, the replay and their tests (`web/lib/answer/summary-check.ts`, `summary-replay.ts`, `web/scripts/replay-summary-check.ts`, 26 tests) stay as the record of this run until Max decides.

## Consequences

- **Gets better:** if every gate passes, readers get one to three plain sentences that tie the quotes together, each one checkable against a quote on the page.
- **Gets worse / trade-offs accepted:**
  - Model-written text is back on the page, guarded by checks rather than by design. A sentence can pass every rule and still mislead, for example by putting two true facts next to each other so they suggest a cause.
  - The answer takes longer by one model call, at most `ANSWER_TIMEOUT_S`.
  - Rule 4 is strict, so many good sentences will be dropped. That is the intended trade.
- **Effect on the ship threshold (SPEC-001 §6):** none on search. The M2 answer checks run before `summarize` and are unchanged. D8 adds a review bar for prose only.
- **Diagrams to refresh (`/archify`):** fig-4, the answer flow, gains a `summarize` node after "findings, by code".
- **Rollback:** set `SHOW_ANSWER_PROSE = false`. The node returns before calling the model.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | The replay script prints the D1 counts from a synthetic fixture and never prints sentence text | `web/tests/scripts/replay-summary-check.test.ts` |
| AC2 | Each D4 rule rejects its own synthetic failure: an uncited sentence, an unquoted ID, a moved number, an odds ratio relabelled as a hazard ratio, an extra population word, an added direction word, advice wording | `web/tests/answer/summary-check.test.ts` |
| AC3 | A sentence that restates one quote's score with the same kind and value passes | `summary-check.test.ts` |
| AC4 | The model is sent only the quoted sentences, their titles and the question | `web/tests/graph.test.ts` |
| AC5 | A failing sentence is dropped and the rest are kept. With none left, or an unreadable reply, the answer is still `answered`, with quotes and code summary and no prose | `graph.test.ts` |
| AC6 | Panel order: code summary label, code summary, prose label, prose, `ANSWER_LABEL`, quotes. With `SHOW_ANSWER_PROSE` false, there is no prose block | `web/tests/answer-panel.test.ts` |
| AC7 | Eval payload, results file and committed summary hold no prose text | `web/tests/evals/payload.test.ts`, `answers-guards.test.ts` |
| AC8 | The deployed build shows no answer and no prose | `web/e2e/metrics-off.spec.ts`, unchanged |
| AC9 | No new address is contacted and the content security policy is unchanged | `web/e2e/network.spec.ts`, unchanged |
| AC10 | Max's grading: 0 unsupported prose sentences across two runs of the 10 eval questions | Manual review by Max (D8) |

## For a non-technical reader

Today the tool answers by quoting a few sentences from research summaries, with a short line written by fixed rules that lists the numbers in them. This decision would let the small AI model add one to three sentences that tie the quotes together. A test last week showed the model often got numbers and populations wrong when it wrote freely. So it would write only about the quotes on the screen, and a set of rules would delete any sentence that uses a number, label or word its quotes don't contain. Before anything is built, those rules are tried on last week's 69 graded sentences, and they must let none of the 27 wrong ones through. The answer is still switched off on the public website, so readers won't see this until that separate decision is made.

## What I learned

*For Max to fill in.*

## Out of scope

- Turning on the answer on the public site (`SHOW_ANSWER`, SPEC-019).
- A larger model (Option C). It needs its own model-change spec.
- Re-grading the 69 sentences by Max. Recommended before D1 is trusted, but not required by this spec.
- Prose on result cards or in the comparison table.
