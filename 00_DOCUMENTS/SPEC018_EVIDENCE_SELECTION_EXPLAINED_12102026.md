# SPEC-018 Explained: the Answer's Evidence Covers the Question's Words
*Created: 2026-12-10 00:14 EST*

A plain-language study note, saved from the project coach's explanation of SPEC-018. It describes the project
as it stood on 2026-12-10, so check the tracker and the issue log for anything newer.

## Bottom line

The code that chooses what the AI may read now looks for sentences about the question's actual topic, anywhere
in the search results. It is built and tested, but it didn't raise the number of answers shown, and the project
is still working on the next cause. Visitors to the public site don't see written answers yet.

## Background

- **The app in one sentence:** PaperGraph Lite is a free website where a researcher types a medical question.
  It searches PubMed, the public library of medical papers, and shows the most useful sentences. After an opt-in
  click, a small AI model running in the visitor's own browser can write a short answer, which is checked
  before it is shown.
- **Where this sits:** the AI never sees whole papers. It sees a short list of sentences, and every claim it
  writes must point to one of them.
- **Why it matters:** that short list decides everything. If it leaves out the topic, the AI has nothing honest
  to say about the topic.
- **Why the project needed it:** in testing, most questions got no answer. The checks kept catching claims that
  the chosen sentences didn't support.

## Dana's visit

Dana is a fictional clinical data scientist checking published evidence before she plans a study. She types
"Does asthma readmission fall in children?" The app searches PubMed and lists papers in PubMed's order. The
sentence that actually talks about asthma readmission in children sits in the 20th paper. Under the old rule,
the AI would have read only sentences from the top 8 papers, none of which mention her topic. Under SPEC-018,
that 20th-paper sentence goes to the top of the AI's reading list. Her exact wording and her reasons for asking
are illustrative. The paper layout comes from one of the project's made-up test cases, not a real search.

## Where This Sits in Her Visit

| # | Stage | What it means for Dana | Graph step | This topic |
| --- | --- | --- | --- | --- |
| 1 | She asks | She types a question on the page | none (the page) | |
| 2 | Screen the question | Off-topic or unsafe questions stop here, with a message | `input_guard` | |
| 3 | Write the search | Her words become a PubMed search | `build_query` | |
| 4 | Search PubMed | PubMed returns a list of matching papers | `search` | |
| 5 | Fetch the papers | Titles and abstracts are downloaded | `fetch` | |
| 6 | Put them in order | Papers are listed in PubMed's own order | `rank` | |
| 7 | Highlight evidence | The sentences that best match her question are marked in each paper | `extract` | |
| 8 | Ask for an answer | She clicks to get a written answer (hidden on the public site until M2) | none (the page) | |
| 9 | Choose the evidence | Up to 8 sentences are picked for the model to read | `select_evidence` | **You are here** |
| 10 | Draft the answer | The model in her browser writes claims, each citing sentences | `generate` | |
| 11 | Check the answer | Code checks every claim against the sentences it cites | `verify` | |
| 12 | Final screen | One last check of the answer's wording | `output_guard` | |
| 13 | Show or hold back | She sees the answer with its sources, or a note that it was held back | none (the page) | |

## Words You'll Meet

- **evidence** (`evidence`, `EvidenceSentence`): the short list of sentences the AI may read and cite, each with
  an ID such as `90001020:2` (paper number : sentence number).
- **content words** (`contentStems`): the words of the question that carry its topic, once question framing
  ("what", "studies"), function words ("have", "between") and single letters are removed.
- **stem** (`stem`): a word cut to its root so that "children" and "child" can match. It doesn't join irregular
  forms: "fall" and "fell" stay different.
- **cover pass:** the new first step, which keeps taking whichever sentence adds the most content words not yet
  covered.
- **fill pass:** the old method, kept as the second step: the top sentence from each of the first 8 papers, then
  the second, until the list is full.
- **retracted:** a paper withdrawn by its journal. It's never used.
- **grounding** (`checkGrounding`): each important word of the question that a claim uses must appear in a
  sentence the claim cites.
- **held back** (`held_back`): the app shows a note instead of an answer because a check failed twice.

## Challenges and Responses

### Challenge 1: The AI Was Reading the Wrong Sentences

- **Challenge**
  - For Dana, the AI's reading list often left out her disease or outcome, even when lower-ranked papers
    discussed it.
  - The AI wrote about the topic anyway, and the checks blocked those claims, so she got no answer.
  - In one test question, the reading list held only 2 of the 12 topic words.
- **Approach**
  - Choose sentences by how much of the question's topic they cover, searching every result rather than only
    the top 8 papers.
- **Reason**
  - The topic sentences were in the results all along, just further down the list.
  - Loosening the check would have let unsupported claims through, and Max kept that option on hold.
- **Task procedure**
  - A simulation on the 10 test questions showed most topic words could be covered; Max accepted the change
    before any code was written.
  - Tests were written first and seen to fail, then the code was built; Max reviews every test answer before
    the milestone is signed off.
- **Result**
  - Stage 9, Choose the evidence.
  - Done: built, with all project tests passing; in the simulation, coverage rose from 2 of 12 topic words to
    7 of 12 on the hardest question.
  - Not yet done: no rise in answers shown; the first live run answered 1 of 10 questions, down from 3.
  - Next: see Challenge 3.

### Challenge 2: Fixing It Without Breaking What Was Already Signed Off

- **Challenge**
  - For Dana, the deeper cause is the search itself: it keeps only the first few words of her question.
  - Changing the search would reopen a milestone Max had already signed off.
- **Approach**
  - Change only how sentences are chosen for the AI, and leave the search, the checks, the prompt and every
    size limit alone.
- **Reason**
  - Changing one thing at a time shows whether that one change helped.
  - The bigger reading list still fits inside the size the project allowed from the start; the old one used
    only about a third of it.
- **Task procedure**
  - The search problem was written down as future work, not fixed here.
  - A test confirms that with no topic word in any result, the choice is exactly the old one.
- **Result**
  - Stage 9, Choose the evidence.
  - Done: the search and checks are unchanged, and a rollback means swapping back one function.
  - Not yet done: the search problem has no plan yet.
  - Next: a later decision about the search, which needs Max's approval because it reopens the search
    milestone.

### Challenge 3: The Right Sentences Arrived, but Claims Cited the Wrong One

- **Challenge**
  - For Dana, the answer was still held back after the fix.
  - Each claim restated several topic words but cited only one sentence, which held just some of them.
- **Approach**
  - Not decided in this spec. A follow-up change (SPEC-020) tells the AI, on its retry, which sentences hold
    each missing word.
- **Reason**
  - A recount showed that 33 of 35 missing words were already in the reading list, so selection was no longer
    the problem.
- **Task procedure**
  - The project rebuilt the reading lists for the held-back questions and counted where each missing word was.
  - The follow-up was accepted by Max and built test-first.
- **Result**
  - Stage 11, Check the answer.
  - Done: the follow-up is built, with its tests passing.
  - Not yet done: it hasn't been run live, and the milestone needs two live runs with at least 7 of 10
    answered.
  - Next: Max runs the live answer test twice.

## Challenge Map

| What Dana would see | Challenge | Approach | Task procedure | Result today |
| --- | --- | --- | --- | --- |
| "Answer held back" on most questions | The AI read sentences that missed her topic | Pick sentences that cover the topic, from all results | Simulate, approve, test first, build | Built; answers shown didn't rise (1 of 10) |
| Same search results as before | The search itself drops her topic words | Leave the search alone for now | Write it down as future work | Search fix not planned yet |
| Still "held back" | Claims cite a sentence missing some of their words | Follow-up: tell the AI where each missing word is | Recount, approve, build | Built; waiting for live runs |

## Read Next

- [SPEC-018](../docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md), decisions D1 to D4
- [web/lib/answer/select.ts](../web/lib/answer/select.ts), the code
- [ISSUE-019](../00_LOGS/ISSUE-019_live-answer-eval-answers-only-3-of-10_12092026.md), steps 15 to 20
- SPEC-017 (held) and [SPEC-020](../docs/specs/SPEC-020-grounding-retry-names-the-sentences.md), the follow-up
- For the technical walk-through, ask the coach: `/papergraph-lite-coach explain SPEC-018 with details`
