# SPEC-024: The Search Keeps the Question's Topic, and Background Sentences Stay Out of the Evidence
*Created: 2026-12-10 20:36 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-10)**: "Accept, plan the build" (ACCEPT-SPEC-024-20261210). Max chose the approach ("A: fix query + no background") and the term rule ("Word list + phrases") the same evening, and asked for this spec and the fresh questions |
| Changes | SPEC-007 D1 and D2 (which terms the first query keeps, and what a fallback drops), the meaning of the budget `MAX_QUERY_TERMS` (phrases, not words; the value stays 6), and SPEC-018's evidence selection (background sentences are skipped). `MAX_QUERY_TRIES`, the visitor's edited query (SPEC-007 D4), the answer checks, the model, SPEC-023's extractive answer and every gate number stay as they are |
| Milestone | M2, with a re-run of the M1 search check |
| Issue | [ISSUE-019](../../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), rows 32 and 33 |

## Context

The SPEC-023 gate runs answered 10 of 10 twice. In Max's review, though, 24 of the 38 quoted sentences were unsupported (`eval/answer_review.json`). Only Q06 had none. Two causes account for 18 of the 24, and both sit before the model:

- **The search loses the topic.** SPEC-007 keeps the question's first 6 content words, in order, and each fallback drops a word from the end. In long questions the disease comes late, so it never reaches PubMed. Q01 searched `existing prediction discriminate calibrate incident chronic`, which has no kidney disease and no diabetes. Q03 searched `machine learning built ehr data`, which has no sepsis. Q09's `fit` maps to the MeSH term *Seizures*. The model then picked from papers on atrial fibrillation, liver disease, stroke and cough. Twelve of the 24 unsupported quotes come from such papers.
- **Background sentences crowd the evidence.** Six unsupported quotes sit in abstract sections labelled Background, Purpose or Objective. They restate the problem, they don't answer the question, and they take some of the 8 evidence slots.

Word rules at the answer end can't fix this. Checked against Max's marks, no word-overlap threshold separates supported quotes from unsupported ones: requiring half the asked words still keeps 9 unsupported quotes and drops 3 supported ones.

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **A. Better query terms, and no background sentences** (chosen) | Fixes the cause. Fixed rules, no new request, no model. Testable offline | Changes an M1 search rule, so the M1 search check must be re-run, and Max rates new top-5 papers. Max's 38 marks can't score papers the new search finds |
| B. Filter papers by MeSH after the search | Testable offline on Max's marks | Q01 and Q03 found almost no on-topic papers, so they would lose their evidence and could stop answering |
| C. A + B | Most thorough | Two rules to test and explain; B only if the next review still finds off-topic papers |
| Term rule: PubMed-guided (an extra request maps the whole question first) | Adapts to any question | Keeps PubMed's wrong mappings (*Seizures* for "fit", *Discrimination, Psychological* for "discriminate"), and adds a request per question |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Phrases.** `buildQueries` splits the question into phrases: runs of kept words, broken by a stop word, a question word, a framing word (D2), or punctuation. A hyphen inside a name joins its parts (`glp-1`, `cha2ds2-vasc`, `garfield-af`). Text in parentheses is left out of the query. A phrase of one character is dropped | Keeps "type 2 diabetes" and "chronic kidney disease" whole. Leaving out parenthesised text removes repeats such as "(FIT)" (*Seizures*) and asides such as "(c-statistic and calibration)" |
| D2 | **Framing words.** A new list, `FRAMING_WORDS` in `web/lib/pubmed/query.ts`, holds words that frame a question but narrow a search badly. The list: existing, discriminate, calibrate, calibration, discrimination, incident, incidence, externally, external, validated, validation, built, data, associated, association, lower, higher, link, between, worsening, risk, risks, hazard, ratio, ratios, hrs, real, world, comparative, cohorts, cohort, observational, trials, trial, adults, adult, hospitalized, onset, performance, drop, much, sensitivity, specificity, accuracy, detecting, detect, populations, population, average, s, like, have, has, been, did, they, among. It is used **only** for the query: `QUESTION_WORDS`, `askedWords` and the answer checks don't change | These are the words that pushed the topics out of Q01 to Q10. A separate list leaves SPEC-023's relevance check untouched |
| D3 | **The cap counts phrases.** The first query keeps the first `MAX_QUERY_TERMS` = 6 phrases, in question order. Each fallback drops one more phrase from the end. There are still at most `MAX_QUERY_TRIES` = 3 queries, none empty and none repeated | A phrase never splits. The value stays 6; only its unit changes, which this spec records |
| D4 | **Background sentences are not evidence.** `selectEvidence` skips a sentence when the first word of its section label, in lower case, is one of: background, introduction, purpose, objective, objectives, aim, aims, context, rationale. Sentences from unlabelled parts are unchanged. Search results and highlights on the results page are unchanged | Offline on Max's marks this removes 6 unsupported quotes and 1 supported one (Q01 quote 5, labelled "Background"). Leaving out sentence 1 of unlabelled abstracts as well would remove one more of each, so it is not done |
| D5 | **No minimum result count.** A query that returns at least one paper is used, as now | A 10-paper minimum fixed F04 and F05 in the check below, but cost F02 its topic, because the fallback drops phrases from the end. Thin results lead to "not enough evidence", an honest outcome |
| D6 | **A fresh question set.** `eval/questions_query_check.json` holds the six fresh questions F01 to F06 below, each with its topic words. They check that the rule isn't fitted to Q01 to Q10. Max's frozen questions don't change (SPEC-007 D5) | Claude wrote the fresh questions before running the rule on them |

### Prototype Check (Scratch Code, 2026-12-10)

The rule was prototyped outside the repo and run against PubMed, counts only.

**Max's questions.** All 10 return results. Every first query keeps the question's topic:

| Q | First query that returned papers | Papers |
| -- | -- | -- |
| Q01 | prediction chronic kidney disease type 2 diabetes claims | 19 |
| Q02 | cha2ds2 vasc atria garfield af ischemic stroke atrial fibrillation | 1 |
| Q03 | machine learning ehr sepsis | 74 |
| Q07 | apixaban rivaroxaban major bleeding gi bleeding nonvalvular atrial fibrillation | 47 |
| Q09 | fecal immunochemical testing colorectal cancer advanced adenomas screening | 396 |
| Q10 | naion semaglutide tirzepatide t2dm | 2 |

**Fresh questions.** Under the old rule, the first query loses the topic in 5 of the 6. Under the new rule, every topic word reaches the first query. Two weaknesses remain:
- leftover words such as "accurate" and "among women" make some queries long, and some return 2 to 15 papers;
- "use" is a stop word, so "opioid use disorder" is searched as "opioid … disorder".

**The fresh questions (D6):**

| ID | Question | Topic words |
| -- | -- | -- |
| F01 | What is the comparative effectiveness of SGLT2 inhibitors versus GLP-1 receptor agonists for preventing hospitalization for heart failure in older adults with type 2 diabetes? | sglt2, glp, heart, failure |
| F02 | How accurate are natural language processing algorithms applied to clinical notes at identifying patients with opioid use disorder? | natural, language, processing, opioid, disorder |
| F03 | Among women with polycystic ovary syndrome, is metformin use associated with a lower risk of gestational diabetes? | polycystic, ovary, metformin, gestational, diabetes |
| F04 | Do proton pump inhibitors increase the risk of hip fracture in postmenopausal women in large observational cohorts? | proton, pump, inhibitors, hip, fracture |
| F05 | Which phenotype algorithms have been validated for identifying acute kidney injury in electronic health records, and what positive predictive values did they report? | acute, kidney, injury, electronic, health, records |
| F06 | How does the risk of herpes zoster differ between JAK inhibitors and TNF inhibitors in patients with rheumatoid arthritis? | herpes, zoster, jak, tnf, rheumatoid, arthritis |

## Amendment A1, 2026-12-10 20:51 EST: `MIN_RESULTS` becomes 1

D5 says "as now", but the app did not use the first query that returned a paper. `client.search` kept trying
fallbacks until one found `MIN_RESULTS` = 10 papers (SPEC-001 §5), and otherwise kept the query with the most
results. So a topic-complete first query that found 1 to 9 papers usually lost to a broader fallback without the
topic. The final review of the build found this; D5 was accepted on the wrong premise.

| Change | From | To | Why |
| -- | -- | -- | -- |
| `MIN_RESULTS` in `web/lib/config.ts` (SPEC-001 §5 budget) | 10 | 1 | Carries out D5 as Max decided it: the first query that finds any paper is used. A thin topic leads to "not enough evidence", not an off-topic search |

The rest of the search is unchanged: at most `MAX_QUERY_TRIES` queries, and when none finds a paper the first is
kept. The client tests that pinned the 10-paper stop change as spec-changed values. Decided by Max:
AMEND-SPEC-024-MIN-RESULTS-20261210.

## Consequences

- **Gets better:** the search finds papers on the asked disease or drug. The model's 8 evidence slots go to sentences that report something instead of restating the problem.
- **Gets worse / trade-offs accepted:**
  - Queries get longer. Q02 finds 1 paper and Q10 finds 2, so they may say "not enough evidence".
  - Some framing words left in a query (such as "accurate") still narrow it.
  - A Background sentence that does answer the question is lost; Q01 quote 5 was one.
  - The framing list is fixed English. A visitor's unusual wording may need new words, by decision spec.
- **Effect on the gates (SPEC-001 §6, numbers unchanged):**
  - **M1 search:** all 10 questions must return results, and at least 8 must have a paper Max rates relevant in the top 5. Max rates every new top-5 paper not already in `eval/relevance.json`.
  - **M2:** two new live answer runs, at least 7 of 10 answered in each, and Max's review with 0 unsupported quotes. Max's 38 earlier marks don't carry over.
- **Tests that change because the spec changed:** the expected first queries in `web/tests/pubmed/query.test.ts` and `web/tests/graph.test.ts`, including SPEC-007's examples.
- **Diagrams to refresh:** none; the graph's nodes don't change.
- **Rollback:** revert the commit. The old rule is one function and one list.

## Acceptance Criteria → Tests

| # | Criterion | Test |
|---|---|---|
| AC1 | Phrases: a stop word, question word, framing word or punctuation splits a phrase; a hyphen joins; parenthesised text and one-character phrases are left out | `web/tests/pubmed/query.test.ts` (synthetic questions) |
| AC2 | The first query keeps at most 6 phrases in order; each fallback drops one phrase from the end; at most 3 queries, none empty or repeated; an edited query is sent as written | `web/tests/pubmed/query.test.ts`, `web/tests/graph.test.ts` |
| AC3 | For Q01 to Q10, the first query holds every topic word in Max's confirmed list (see Questions for Max) | `web/tests/pubmed/query.test.ts`, reading `eval/questions.json` |
| AC4 | For F01 to F06, the first query holds every topic word in `eval/questions_query_check.json` | Same file |
| AC5 | `FRAMING_WORDS` doesn't change `askedWords` or the relevance check | `web/tests/answer/checks.test.ts` |
| AC6 | `selectEvidence` never returns a sentence whose section label starts with a D4 word, in either pass; unlabelled sentences and other labels are unaffected | `web/tests/answer/select.test.ts` |
| AC7 | Live, counts only: all 10 of Max's questions return results | A count check Max runs, recorded in ISSUE-019 |
| AC8 | M1 search check re-run: at least 8 of 10 with a relevant paper in the top 5 | Max's ratings in `eval/relevance.json`, `score-search` |
| AC9 | M2: two live runs answer at least 7 of 10, and Max's review finds 0 unsupported quotes | `eval/results/answers-*.json`, `eval/answer_review.json` |

## Questions for Max

1. **Topic words for AC3.** Proposed: Q01 chronic kidney disease, type 2 diabetes; Q02 cha2ds2 vasc, atria, garfield af; Q03 sepsis, machine learning; Q04 copd, mortality; Q05 diabetic retinopathy, semaglutide; Q06 bariatric surgery, cancers; Q07 apixaban, rivaroxaban, atrial fibrillation; Q08 statin, dementia; Q09 fecal immunochemical, colorectal cancer; Q10 naion, semaglutide. Recommended: accept as listed, or correct any. **Max: accepted as listed.**
2. **The background filter's cost (D4).** It removes Q01 quote 5, a good sentence under "Background". Recommended: accept, since it removes 6 bad quotes for that 1. **Max: accepted the trade.**
3. **Thin results (D5).** Q02 and Q10 may find only 1 or 2 papers. Recommended: accept "not enough evidence" rather than add a minimum that can drop the topic. **Max: no minimum.**

## For a Non-Technical Reader

The app was searching PubMed with only the first six important words of a question, so a long question often lost its disease before the search ran. The model then had to choose from papers about other diseases. We now keep whole phrases such as "type 2 diabetes", skip words that describe the question rather than its topic, and stop giving the model background sentences that restate the problem. A few questions may now find fewer papers and say there isn't enough evidence; we prefer that to quoting the wrong study.

## What I Learned

`<Max, in his own words>`

## Out of Scope

- A paper-level MeSH filter (option B), and a larger answer model. Either comes back only if the next review still finds unsupported quotes.
- The stop word "use" splitting "opioid use disorder". `STOP_WORDS` also feeds the answer checks, so changing it needs its own spec.
- Any change to the gate thresholds.
