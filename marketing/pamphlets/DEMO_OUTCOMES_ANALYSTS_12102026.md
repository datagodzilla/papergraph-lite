# PubIntelligence for Health-Economics, Outcomes and Medical-Affairs Analysts
*Created: 2026-12-10 21:09 EST*

**Screen the published evidence on a treatment or outcome quickly: filter by study type and year, see citation counts, and spot retracted papers.**

You often have to decide which papers deserve a full read before a deadline. PubIntelligence gives you a ranked, filterable list of PubMed papers to screen first. It's for research use only.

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

- You scan the evidence on a treatment or outcome under time pressure.
- You need to know what kind of study each paper is before you trust its result.
- A withdrawn paper can slip into a summary unnoticed.

## What PubIntelligence Does for You

- **You narrow a long list fast.** A comparison table shows year, study type and citation counts, with filters for study type and year.
- Each card shows a study-type label and says where it came from (PubMed's article types or subject headings), or "Not labelled".
- Citation counts come from NIH iCite, or show "Not available".
- A paper is marked "Retracted" when PubMed's record says so.
- The exact search sent to PubMed is on screen, so you can record it, edit it and run it again.

Before release, the developer rated the search results on 10 test questions, and 9 of 10 passed the agreed threshold (signed off 4 December 2026).

## Try It in Five Minutes

Follow these steps on the live demo:

1. Open <https://datagodzilla.github.io/papergraph-lite/>. There's no account and nothing to install.
2. Type one of the questions below.
3. Filter the comparison table to one study type, then to recent years.
4. Sort your shortlist by reading each card's study-type label, its source and its citation count.
5. Check every shortlisted card for the "Retracted" badge.
6. Copy the search line into your notes so the screen can be repeated.

These questions suit this audience:

- "What is the cost-effectiveness of remote monitoring for heart failure?"
- "What real-world outcomes are reported after switching to a biosimilar in rheumatoid arthritis?"
- "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?"

> **Note**
> Run every question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

Step-by-step guide with worked examples: [User Manual, Use Case 3: Outcomes Analysts](../../00_DOCUMENTS/USER_MANUAL_12102026.md#use-case-3-outcomes-analysts)

## Coming Next

- **Side-by-side reported numbers (planned).** Accuracy figures, sample sizes and follow-up in one table. The automatic number reader didn't pass its accuracy test on 8 December 2026, so numbers are off on the public site.
- **Short answer of quoted sentences (passed its test, not on the public site).** Up to 4 sentences quoted word for word from the abstracts, each with its source. It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10 test questions, and the developer's review found 0 unsupported quotes out of 35. It stays off the public site until a separate decision to turn it on.

## Next Step

Book a 20-minute walkthrough on a topic your team is screening now: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues>

*Research tool, not for patient care. Don't enter patient information.*
