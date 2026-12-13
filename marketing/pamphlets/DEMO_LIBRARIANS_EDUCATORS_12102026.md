# PubIntelligence for Librarians, Educators and Students
*Created: 2026-12-10 21:09 EST*

**Show how a literature search is built, and how changing one word changes the results.**

Search strategies are hard to teach when the tool hides the search. PubIntelligence turns a plain-English question into a PubMed search and puts that search on screen, where your class can read it, change it and run it again.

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

- Search strategies are hard to teach and hard to check.
- Most tools hide the query they actually ran, so students can't see why a paper was found or missed.
- Class time runs out on accounts, installs and logins.

## What PubIntelligence Does for You

- **The search is visible and editable.** The exact search sent to PubMed is shown, and anyone can edit it and run it again.
- Fixed rules, not AI, build the search from the question's key phrases: at most 6 on the first try. If no papers come back, the last phrase is dropped and PubMed is asked again, up to 3 tries.
- Each card shows a study-type label and says where it came from, which makes a good discussion point on study design.
- Papers are marked "Retracted" when PubMed's record says so.
- It's a free website with no account and no install, and the code is open source under the Apache License 2.0.

## Try It in Five Minutes

Follow these steps on the live demo:

1. Open <https://datagodzilla.github.io/papergraph-lite/> on the classroom screen. Students can open the same address on their own devices.
2. Type one of the questions below.
3. Read the search line aloud and ask which words the rules kept and which they left out.
4. Change one word, run the search again, and compare the two lists.
5. Open a card and talk through its study-type label and where that label came from.

These questions suit this audience:

- "Does mindfulness training reduce burnout in nurses?"
- "What is the effect of screen time on sleep in adolescents?"
- "Do flipped classrooms improve exam performance in medical education?"

> **Note**
> Run every question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

Step-by-step guide with worked examples: [User Manual, Use Case 4: Librarians and Educators](../../00_DOCUMENTS/USER_MANUAL_12102026.md#use-case-4-librarians-and-educators)

## Coming Next

- **Short answer of quoted sentences (passed its test, not on the public site).** Up to 4 sentences quoted word for word from the abstracts, each labelled as picked by a small AI model. It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10 test questions, and the developer's review found 0 unsupported quotes out of 35. It stays off the public site until a separate decision to turn it on.

**Passed its test on 13 December 2026, not on the public site:** a second ranking method, MedCPT. Using the computer's graphics chip, it ranked papers better overall than PubMed's own order on the developer's 10 test questions, and took about 11 seconds to rank 50 papers, inside a 15-second limit. That speed was measured on one computer, the developer's. An earlier version, tested on 12 December 2026, was too slow and wasn't shipped. MedCPT stays off the public site until a separate decision to turn it on.

## Next Step

Book a 20-minute walkthrough for your class or library team: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues>

*Research tool, not for patient care. Don't enter patient information.*
