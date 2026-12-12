# PubIntelligence for Hospital and Vendor Teams Buying Clinical AI
*Created: 2026-12-10 21:09 EST*

**An evidence-search tool that shows its work, keeps your questions private, and holds AI output to checks before anyone sees it.**

You worry that AI tools invent facts or leak data. PubIntelligence is a small, open example of the opposite design, and you can inspect every part of it.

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

- AI tools can state things their sources don't say.
- You can't always tell what data leaves the browser, or where it goes.
- Vendors rarely show the tests their features failed.

## What PubIntelligence Does for You

- **It shows its work.** Fixed rules, not AI, build the PubMed search, and the exact search is shown on screen for anyone to edit and run again.
- **It's private by design.** There's no account, no analytics and no stored searches. Search terms go to PubMed and paper IDs go to PubMed and NIH iCite; each service sees the visitor's IP address. Article text stays in the browser's memory until the page closes.
- The site may contact only a fixed list of addresses, enforced in code and by the page's security policy.
- A question that looks like it holds patient identifiers, or asks for advice about a patient, is stopped before anything is sent.
- Features that fail their test stay off. The automatic number reader scored precision 0.897 and recall 0.603 against targets of 0.95 and 0.70 on a hand-labelled test set, so its gate closed as not passed on 8 December 2026 and the targets stayed unchanged.

An off switch and an automatic pre-publish check now keep unfinished features off the public site. They were added after a routine update on 9 to 10 December 2026 briefly published the unfinished answer, and the check caught one leftover answer paragraph before publishing resumed.

## Try It in Five Minutes

Follow these steps on the live demo:

1. Open <https://datagodzilla.github.io/papergraph-lite/> and read the privacy notice on the page.
2. Type one of the questions below.
3. Point to the search line and edit it, to show that nothing about the search is hidden.
4. Open the browser's developer tools on the Network tab and run the search again, to watch which addresses the page contacts.
5. Point to the notice asking visitors not to enter patient information. Never test the guard with real patient details.

These questions suit this audience:

- "What methods are used to detect hallucinations in clinical large language models?"
- "How is the performance of sepsis prediction models monitored after deployment?"
- "What privacy risks are reported for clinical natural language processing?"

> **Note**
> Run every question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

Step-by-step guide with worked examples: [User Manual, Use Case 5: Clinical AI Buyers](../../00_DOCUMENTS/USER_MANUAL_12102026.md#use-case-5-clinical-ai-buyers)

## Coming Next

The short answer **passed its test** on 11 December 2026 and is not on the public site yet. Its design keeps the AI on a short leash:

- The model, Llama-3.2-3B-Instruct, runs in the visitor's browser through WebLLM and downloads only after the visitor opts in. The question, the abstracts and the answer go to no model service.
- It sees up to 8 abstract sentences from the current search, leaving out background sentences, and returns only sentence IDs. It writes no text, has no tools and plans nothing.
- Code checks each pick, and the page quotes at most 4 sentences word for word with their sources. If nothing passes, no answer is shown and the page says why.
- The pass mark was set before testing and never lowered: at least 7 of 10 test questions answered on two separate runs, every answer passing every check, and 0 unsupported quotes found in review.
- The first runs of this design on 10 December 2026 each answered 10 of 10, but the developer's review found 24 of 38 quotes unsupported. It had two causes: the search had dropped the question's topic, and background sentences were being quoted. After the search was fixed to keep the topic and background sentences were left out, the final runs on 11 December 2026 answered 10 and 9 of 10, and the review found 0 unsupported quotes out of 35.
- The answer stays off the public site until a separate decision to turn it on. An earlier, looser check was reverted on 10 December 2026 after a pre-review found at least 6 unsupported claims it let through.

## Next Step

Book a 20-minute walkthrough of the design and the test records: open an issue at <https://github.com/datagodzilla/papergraph-lite/issues>

*Research tool, not for patient care. Don't enter patient information.*
