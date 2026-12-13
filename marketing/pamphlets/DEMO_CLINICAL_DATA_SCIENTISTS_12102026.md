# PubIntelligence for Clinical Data Scientists and Study Designers
*Created: 2026-12-10 21:09 EST*

**Get from a study question to the relevant papers and their key sentences, and see exactly how they were found.**

Meet Dana, an illustrative clinical data scientist. They're planning a 30-day heart failure readmission model with a partner hospital's analytics team, and they need the background literature before they write the study plan.

PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite".

<!-- toc -->
## Contents

- [Your Problem](#your-problem)
- [What PubIntelligence Does for You](#what-pubintelligence-does-for-you)
- [Try It in Five Minutes](#try-it-in-five-minutes)
- [Coming Next](#coming-next)
- [Next Step](#next-step)

<!-- /toc -->

## Your Problem

- You read dozens of abstracts by hand before you can write a study plan.
- Search tools hide the query they ran, so you can't check what was missed or repeat it later.
- A long result list mixes study types, and sorting them takes another pass.

## What PubIntelligence Does for You

- **You ask in plain English.** Fixed rules, not AI, turn your question into key phrases (at most 6 on the first try) and search PubMed for up to 100 papers, most relevant first.
- You see the exact search sent to PubMed, and you can edit it and run it again.
- Each paper card highlights the abstract sentences that best match your question and marks your question's words.
- Each card shows a study-type label and says where it came from (PubMed's article types or subject headings), or "Not labelled".
- A comparison table lines up year, study type and citation counts from NIH iCite, with filters for study type and year.

Before release, the developer rated the search results on 10 test questions, and 9 of 10 passed the agreed threshold (signed off 4 December 2026).

## Try It in Five Minutes

Follow these steps on the live demo:

1. Open <https://datagodzilla.github.io/papergraph-lite/>. There's no account and nothing to install.
2. Type Dana's question: "How well does the LACE index predict hospital readmission compared with machine learning models?" (LACE is a simple bedside readmission score.)
3. Read the search line on screen. Point out that this is exactly what went to PubMed.
4. Open two paper cards and read the highlighted sentences first, then the study-type label and where it came from.
5. Filter the comparison table by study type and year.
6. Edit one word in the search, run it again, and compare the lists.

These questions also work well for this audience:

- "What predictors of 30-day readmission after heart failure hospitalization are reported in the literature?"
- "How are machine learning readmission models validated on external data?"

> **Note**
> Run every question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

Step-by-step guide with worked examples: [User Manual, Use Case 1: Clinical Data Scientists](../../00_DOCUMENTS/USER_MANUAL_12102026.md#use-case-1-clinical-data-scientists)

## Coming Next

- **Short answer of quoted sentences (passed its test, not on the public site).** A small AI model in your browser picks up to 4 abstract sentences, and the page quotes them word for word with each paper's title. It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10 test questions, and the developer's review found 0 unsupported quotes out of 35. It stays off the public site until a separate decision to turn it on.
- **Side-by-side reported numbers (planned).** Accuracy figures, sample sizes and follow-up in one table. The automatic number reader didn't pass its accuracy test on 8 December 2026, so numbers are off on the public site.

**Passed its test on 13 December 2026, not on the public site:** a second ranking method, MedCPT. Using the computer's graphics chip, it ranked papers better overall than PubMed's own order on the developer's 10 test questions, and took about 11 seconds to rank 50 papers, inside a 15-second limit. That speed was measured on one computer, the developer's. An earlier version, tested on 12 December 2026, was too slow and wasn't shipped. MedCPT stays off the public site until a separate decision to turn it on.

## Next Step

Book a 20-minute walkthrough on your own study question: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues>

*Research tool, not for patient care. Don't enter patient information.*
