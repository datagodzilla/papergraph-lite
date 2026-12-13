# Quotes, Not Paraphrase: Keeping a Small In-Browser AI Honest About the Medical Literature
*Created: 2026-12-10 21:10 EST*

> **Status: draft for the developer's review.** The AI answer this paper describes passed its test on 11 December 2026 and isn't on the public site yet. It goes live only after a separate decision to turn it on.

If you buy or build clinical AI, your first question about any literature tool is whether you can trust what it says a paper found. This paper walks through how PubIntelligence answers that question, including the test runs where it got the answer wrong. Every number comes with the test that produced it and the date.

> **Intended use:** a research tool, not for patient care. Don't enter patient information.

## Executive Summary

PubIntelligence is a free website that turns a plain-English research question into a ranked list of PubMed papers, with the most relevant sentences highlighted. Its search is live on the public site. Its short AI answer passed its test and is not on the public site yet.

PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite".

The answer went through four designs. When a small model wrote its own sentences, our tests held most answers back, mostly because a sentence used words its sources didn't contain. A looser check raised the answer rate to 10 of 10 and 7 of 10, but a pre-review found at least 6 unsupported claims it had let through, so the change was reverted on 10 December 2026.

The current design asks the model only to pick sentence IDs, and the page quotes those sentences word for word after code checks each pick. Its first two runs on 10 December 2026 each answered 10 of 10 test questions, but the developer's review found 24 of 38 quotes unsupported. It had two causes: the search had dropped the question's topic, and background sentences were being quoted. After the search was fixed to keep the topic and background sentences were left out, the final runs on 11 December 2026 answered 10 and 9 of 10, and the review found 0 unsupported quotes out of 35. The answer passed its test and stays off the public site until a separate decision to turn it on.

**Bottom line: a higher answer rate is not evidence of honesty. Twice, runs that answered 10 of 10 hid unsupported quotes or claims that only a person's review caught. Have the model pick quotes instead of writing prose, check every pick in code, and keep a person reviewing test answers before launch.**

<!-- toc -->
## Contents

- [Executive Summary](#executive-summary)
- [The Problem: Slow Reading and Unfaithful Summaries](#the-problem-slow-reading-and-unfaithful-summaries)
- [Design Principles](#design-principles)
  - [Rules before models](#rules-before-models)
  - [Show the search](#show-the-search)
  - [Privacy by design](#privacy-by-design)
  - [The model picks and code checks](#the-model-picks-and-code-checks)
  - [A label on every answer](#a-label-on-every-answer)
  - [A person reviews before launch](#a-person-reviews-before-launch)
- [How Search Works](#how-search-works)
- [The Answer Journey: Four Designs](#the-answer-journey-four-designs)
  - [The answer path today](#the-answer-path-today)
  - [Results across the four designs](#results-across-the-four-designs)
  - [The looser check, and why it was reverted](#the-looser-check-and-why-it-was-reverted)
  - [The pass mark](#the-pass-mark)
- [Why Quoting Works, and What It Gives Up](#why-quoting-works-and-what-it-gives-up)
  - [What quoting buys you](#what-quoting-buys-you)
  - [What quoting costs](#what-quoting-costs)
- [What Isn't Solved Yet](#what-isnt-solved-yet)
- [A Checklist for Evaluating Any Literature AI Tool](#a-checklist-for-evaluating-any-literature-ai-tool)
- [Roadmap](#roadmap)
- [Sources and Links](#sources-and-links)

<!-- /toc -->

## The Problem: Slow Reading and Unfaithful Summaries

Before a study plan or a paper, someone has to find out what the literature already says. That usually means reading abstracts one at a time and copying out the sentences that matter.

AI summaries promise to speed this up, but they add a new risk. **A summary can state a finding no source contains, or credit a real finding to the wrong paper.** Our own tests produced both kinds of error, as the answer journey below shows.

A literature tool for clinical work therefore has two jobs. It has to find the right papers, and anything it says about them has to be traceable to the words in those papers.

## Design Principles

Six principles shape PubIntelligence. Each one answers the question "how would you know if this went wrong?"

### Rules before models

The parts that must behave the same way every time are fixed rules written as code, not AI. That covers turning the question into search terms, ranking, and every check on an answer.

**The model does one narrow job, and code decides whether its output is shown.**

### Show the search

The exact search sent to PubMed appears on screen. You can edit it and run it again, so you can see why a paper is in the list and change the search when it misses something.

### Privacy by design

The site runs in your browser. It has no account, no install, no stored searches, no analytics and no keys in the site.

Here's what leaves the browser, according to the privacy notice on the page:

| What | Where it goes |
| -- | -- |
| Search terms | NCBI (PubMed) |
| Paper IDs | NCBI and NIH iCite |
| Your IP address | Seen by each service the page contacts |
| Article text | Stays in the browser's memory and is gone when the page closes |

The site may contact only a fixed list of addresses: PubMed's service, NIH iCite and, for the answer model only, its download hosts. That list is enforced in code and by the page's security policy, and the page sends at most 3 requests a second to NCBI per browser.

The answer model is opt-in. It downloads only after you click a button that states the download size (about 1,800 MB the first time), and search results never wait for it.

A question that looks like it holds patient identifiers, or asks for advice about a patient, is stopped before anything is sent. The page also asks visitors not to enter patient information.

### The model picks and code checks

The answer model never writes a sentence. It sees up to 8 abstract sentences from your search, each with an ID, and returns IDs only. Background sentences, such as an abstract's introduction, are left out. It has no tools and plans nothing.

### A label on every answer

Every answer carries the same label, so nobody mistakes it for a reviewed summary:

> "Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice."

The label is there because no person approves each live answer. If no pick passes the checks, no answer is shown, and the page says why.

### A person reviews before launch

Because each live answer goes out unreviewed, the developer reviews the test answers before the feature launches. A pre-review caught the looser check's unsupported claims, and the developer's review of the current design's first runs found 24 of 38 quotes unsupported, which led to the search fix.

## How Search Works

Search is the part of PubIntelligence that is live today. Before release, the developer rated the results on 10 test questions, and 9 of 10 passed the agreed threshold. The search was signed off on 4 December 2026, and the site has been public since 6 December 2026.

Here's what happens when Dana, an illustrative clinical data scientist planning a 30-day heart failure readmission model, types a question:

1. Dana asks, "How well does the LACE index predict hospital readmission compared with machine learning models?" (LACE is a simple bedside readmission score.)
2. Fixed rules, not AI, turn the question into key phrases, at most 6 in the first try.
3. The page asks PubMed, the US National Library of Medicine's free index of biomedical literature, for up to 100 papers, most relevant first.
4. If no papers come back, the last phrase is dropped and PubMed is asked again, up to 3 tries.
5. The exact search appears on screen, and Dana can edit it and run it again.

Each paper card then gives Dana what they need to screen it:

| On the card | Where it comes from |
| -- | -- |
| Title and abstract, with the best-matching sentences highlighted and the question's words marked | PubMed |
| Study-type label, naming the source it used, or "Not labelled" | PubMed's article types or subject headings |
| "Retracted" badge | PubMed's record |
| Citation count, or "Not available" | NIH iCite |

A comparison table shows each paper's year, study type and citations, with filters for study type and year. PubMed and NIH iCite are named here only as data sources; neither endorses this product.

## The Answer Journey: Four Designs

The short AI answer passed its test and is **not on the public site** yet. This section reports every design we tried, including the one we reverted, because the reverted one carries the main lesson.

Each test run asked 10 test questions on the live site with live PubMed.

### The answer path today

Here's the path a question takes through the current design:

![The answer path: a live PubMed search, up to 8 abstract sentences with IDs, the model picks IDs only, code checks each pick, then up to 4 word-for-word quotes with a label, or the answer is held back with a reason](figures/fig-answer-path.png)

*Figure 1. The model only picks sentence IDs. Code decides what is shown, and a failed check means no answer.*

In words, the path has five steps and one exit:

1. **Search.** The live PubMed search runs with fixed rules and is shown on screen.
2. **Sentences.** Up to 8 abstract sentences from this search are given to the model, each with an ID. Background sentences are left out.
3. **Model picks.** The model, Llama-3.2-3B-Instruct running in your browser through WebLLM, returns sentence IDs and nothing else.
4. **Code checks.** Each ID must come from this search, and the sentence or its paper's title must contain a word the question asks about.
5. **Quotes shown.** At most 4 quotes appear, in quotation marks, each with its paper's title, a link to the sentence and the label.

If nothing passes, the answer is held back and the page says why. No paid AI service is involved: the question, the abstracts and the answer are not sent to any model service, and browsers without WebGPU can't run the model while everything else still works.

### Results across the four designs

Here's how each design performed on the 10 test questions:

| Design | What the model did | Answered, of 10 | What the review found | Date | Outcome |
| -- | -- | -- | -- | -- | -- |
| 1. Model writes, code checks | Wrote its own sentences | 1 to 4 per run | Most held back: a sentence used words not found in its sources | 9 to 10 December 2026 | Replaced |
| 2. Drop unsupported sentences | As design 1, but only the unsupported sentences dropped | 5 to 6 per run | More answers shown, but no answer review was recorded before the next design | 10 December 2026 | Replaced |
| 3. Looser check | As design 1, with topic words allowed from anywhere in the cited paper | 10 and 7 | At least 6 unsupported claims let through | Reverted 10 Dec 2026 | Runs don't count |
| 4. Pick and quote, first runs | Picks sentence IDs; the page quotes them word for word | 10 and 10 | 24 of 38 quotes unsupported: the search dropped the question's topic, and background sentences were quoted; one splitting bug | 10 Dec 2026 | Search fixed |
| 4. Pick and quote, after the search fix (current) | The same, with a search that keeps the question's topic and no background sentences | 10 and 9 | 0 of 35 quotes unsupported | 11 Dec 2026 | Passed; not live |

Read down the "Answered" column and design 3, or design 4's first runs, look like winners. Read the "What the review found" column and one had to be thrown out and the other had to be fixed.

### The looser check, and why it was reverted

The looser check let an answer use topic words found anywhere in the cited paper, not only in the sentence it claimed to rest on. Its two runs answered 10 of 10 and 7 of 10.

A pre-review found at least 6 unsupported claims that it let through. In one, a stool test was credited with another test's accuracy figures.

> **Key idea:** the answer rate rose because the check stopped catching errors, not because the answers got better. A score that only counts how often a tool answers will reward exactly this failure.

The change was reverted on 10 December 2026, and those runs don't count toward the pass mark.

### The pass mark

The pass mark (gate) was set before testing and has never been lowered. The answer feature passes only when all three conditions hold:

- At least 7 of 10 questions answered on two separate runs
- Every shown answer passes every check
- The developer finds 0 unsupported quotes

The current design's first runs met the first condition but failed the third. After the search fix, the final runs on 11 December 2026 met all three: 10 and 9 of 10 answered, every shown answer passing every check, and 0 unsupported quotes out of 35. The gate passed on 11 December 2026.

## Why Quoting Works, and What It Gives Up

Quoting moves the model out of the job where our tests found errors. That gain comes with costs you should weigh.

### What quoting buys you

In designs 1 to 3, the model wrote sentences, and every sentence had to be checked against its sources. In design 4, the model writes nothing. **Every quoted word comes from an abstract in this search, and code confirms that each picked ID belongs to this search before anything appears.**

A reader can check each quote in one click, because each one links to its sentence and names its paper. Evaluation records sent to LangSmith hold IDs, statuses and scores, not abstract text.

### What quoting costs

Quotes don't read like a summary. You get up to 4 sentences lifted from different papers, not a fluent paragraph that ties them together.

A quote can also be true and still miss the point. The relevance check only asks that the sentence or its paper's title contain a word from the question, so an accurate sentence can be off topic. That gap is why every answer carries its label and why a person reviews test answers before launch.

Quoting also depends on splitting abstracts into sentences correctly. The developer's review found one quoted "sentence" that held four, because reference numbers after a full stop hid the breaks. That bug is fixed.

## What Isn't Solved Yet

Two problems are open, and each one is stated with its measured result:

| Problem | Measured result | Status |
| -- | -- | -- |
| Automatic number reader (accuracy figures, odds and hazard ratios, sample sizes) | On a fresh, hand-labelled test set locked before scoring: right value 70 of 78 times it reported one (precision 0.897); found 70 of 116 values present (recall 0.603). Targets: 0.95 and 0.70 | Gate closed as not passed on 8 December 2026. Numbers are off on the public site, targets unchanged, moved to the last milestone with a new approach |
| The answer is not live | It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10, with 0 unsupported quotes out of 35 | Passed, not live; a separate decision turns it on |

Release safety was also tested the hard way. A routine update on 9 to 10 December 2026 briefly published the unfinished answer feature.

Publishing was paused, the search-only site was restored, and an off switch plus an automatic pre-publish check were added. The live site was confirmed search-only on 10 December 2026, and the check caught one leftover answer paragraph before publishing resumed.

## A Checklist for Evaluating Any Literature AI Tool

These questions come from the lessons above. Ask them of any tool you are buying or building:

- [ ] **Does it show the search it ran?** You should be able to read it, edit it and run it again.
- [ ] **Can you trace every claim to exact source words?** Prefer word-for-word quotes with a link to each one over paraphrase.
- [ ] **Does code, not the model, decide what is shown?** Ask what each check verifies and what happens when a check fails.
- [ ] **Does it hold an answer back, and say why, when checks fail?** A tool that never declines may be loosening its checks.
- [ ] **Was the pass mark set before testing, and has it ever been lowered?** Ask for the test set, the threshold and the dates.
- [ ] **Does a person review test answers for unsupported claims?** An answer rate alone can hide them, as the looser check did here.
- [ ] **Are features that failed their tests switched off?** Ask for the measured result next to each feature's status.
- [ ] **What leaves your browser or network, and where does it go?** Look for a fixed address list and a plain privacy notice.
- [ ] **Is every AI output labelled?** The label should say what the model did and whether a person reviewed it.
- [ ] **Is the intended use stated?** A literature tool for research should say it is not for patient care.

## Roadmap

None of the items below is live:

| Item | Status |
| -- | -- |
| Side-by-side reported numbers: accuracy figures, sample sizes, follow-up | Planned |
| A team progress page | Planned |

The short AI answer is not on this list because it has passed its test. It goes live only after a separate decision to turn it on.

A second ranking method, MedCPT, is not on the list either: it passed its test on 13 December 2026 and is not on the public site. Its first version, tested on 12 December 2026 with the developer's blind ratings of the papers for 10 test questions, scored 0.90 against PubMed's 0.82 on a standard ranking measure (nDCG@10), above the agreed margin, but took about 2 minutes to rank 50 papers in the browser, against a 15-second limit, so it wasn't shipped. A faster version, which uses the computer's graphics chip, then met both pass marks, set before testing and unchanged: on the same 10 questions, with the new papers it surfaced also rated blind, it scored 0.90 against PubMed's 0.81, and it took a median of about 11 seconds for 50 papers. That speed was measured on one computer, the developer's, so other computers may be slower. MedCPT goes live only after a separate decision to turn it on.

## Sources and Links

Here are the product, its code and the services it relies on:

| Resource | Link |
| -- | -- |
| PaperGraph Lite live demo (search only) | <https://datagodzilla.github.io/papergraph-lite/> |
| Public code, Apache License 2.0 | <https://github.com/datagodzilla/papergraph-lite> |
| PubMed (data source) | <https://pubmed.ncbi.nlm.nih.gov/> |
| NIH iCite (data source) | <https://icite.od.nih.gov/> |
| WebLLM (in-browser model runtime) | <https://webllm.mlc.ai/> |

The code is open source under the Apache License 2.0. Data from PubMed and NIH iCite is not part of the code and not covered by its licence, and neither the National Library of Medicine nor NIH endorses this product.

Contact: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues> · Selling brand: PubIntelligence

Research tool, not for patient care. Don't enter patient information.
