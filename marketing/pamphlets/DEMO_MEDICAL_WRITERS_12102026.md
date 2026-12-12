# PubIntelligence for Medical, Grant and Scientific Writers
*Created: 2026-12-10 21:09 EST*

**Find the sentence that backs your claim, and the paper it came from, without reading every abstract in full.**

You often need one sentence to support one claim in a grant, a manuscript or a review. PubIntelligence puts the sentences that match your question in front of you, on the card of the paper they came from.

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

- You need citable sentences and the exact paper behind each one.
- Finding them means reading whole abstracts, one after another.
- Citing a paper that has since been retracted is an easy mistake to make and a hard one to undo.

## What PubIntelligence Does for You

- **You read the evidence sentences first.** Each paper card highlights the abstract sentences that best match your question, under the paper's title, so you know what to cite.
- A paper is marked "Retracted" when PubMed's record says so.
- Each card shows citation counts from NIH iCite, or "Not available", and a study-type label that says where it came from.
- You ask in plain English, and the exact search sent to PubMed is shown on screen, ready to edit and run again.
- There's no account and no stored searches, and article text stays in your browser's memory until you close the page.

Before release, the developer rated the search results on 10 test questions, and 9 of 10 passed the agreed threshold (signed off 4 December 2026).

## Try It in Five Minutes

Follow these steps on the live demo:

1. Open <https://datagodzilla.github.io/papergraph-lite/>. There's no account and nothing to install.
2. Type one of the questions below.
3. Open a paper card and read only the highlighted sentences. Ask your audience which one they would cite.
4. Check the card's "Retracted" status, citation count and study-type label before choosing.
5. Read the search line, change one word, and run it again to find a sentence the first search missed.

These questions suit this audience:

- "Does vitamin D supplementation reduce fracture risk in older adults?"
- "What barriers to telehealth use among older adults are reported?"
- "Does exercise training improve quality of life in people with heart failure?"

> **Note**
> Run every question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

Step-by-step guide with worked examples: [User Manual, Use Case 2: Medical Writers](../../00_DOCUMENTS/USER_MANUAL_12102026.md#use-case-2-medical-writers)

## Coming Next

- **Short answer of quoted sentences (passed its test, not on the public site).** Up to 4 sentences quoted word for word from the abstracts, each with its paper's title and a link to the sentence, and a label saying a small AI model picked them. It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10 test questions, and the developer's review found 0 unsupported quotes out of 35. It stays off the public site until a separate decision to turn it on.
- **Side-by-side reported numbers (planned).** Accuracy figures, sample sizes and follow-up lined up across papers.

## Next Step

Book a 20-minute walkthrough on a claim you're writing about now: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues>

*Research tool, not for patient care. Don't enter patient information.*
