# PubIntelligence User Manual
*Created: 2026-12-10 21:13 EST*

Version 0.5 · Audience: people searching the medical literature, and the presenters who demo the tool

This manual walks you through PubIntelligence one task at a time, using real searches and dated PubMed counts. Each customer chapter pairs with a one-page demo pamphlet, so a presenter can hand over the pamphlet and point here for the details.

<!-- toc -->
## Contents

- [What It Does](#what-it-does)
  - [Built today vs planned](#built-today-vs-planned)
- [Getting Started](#getting-started)
- [How Your Question Becomes a Search](#how-your-question-becomes-a-search)
  - [The rules](#the-rules)
  - [Example: a search that stops at the first try](#example-a-search-that-stops-at-the-first-try)
  - [Example: the fallback in action](#example-the-fallback-in-action)
- [Use Case 1: Clinical Data Scientists](#use-case-1-clinical-data-scientists)
  - [Steps for a background review](#steps-for-a-background-review)
  - [Worked examples: readmission](#worked-examples-readmission)
  - [Walkthrough: predictors of 30-day readmission](#walkthrough-predictors-of-30-day-readmission)
- [Use Case 2: Medical Writers](#use-case-2-medical-writers)
  - [Steps for finding a citable sentence](#steps-for-finding-a-citable-sentence)
  - [Worked examples: claims to support](#worked-examples-claims-to-support)
  - [Walkthrough: vitamin D and fracture risk](#walkthrough-vitamin-d-and-fracture-risk)
- [Use Case 3: Outcomes Analysts](#use-case-3-outcomes-analysts)
  - [Steps for screening a topic](#steps-for-screening-a-topic)
  - [Worked examples: treatments and outcomes](#worked-examples-treatments-and-outcomes)
  - [Walkthrough: SGLT2 and DPP-4 inhibitors](#walkthrough-sglt2-and-dpp-4-inhibitors)
- [Use Case 4: Librarians and Educators](#use-case-4-librarians-and-educators)
  - [Steps for a class or workshop](#steps-for-a-class-or-workshop)
  - [Worked examples: classroom topics](#worked-examples-classroom-topics)
  - [Walkthrough: mindfulness and burnout](#walkthrough-mindfulness-and-burnout)
- [Use Case 5: Clinical AI Buyers](#use-case-5-clinical-ai-buyers)
  - [Steps for inspecting the design](#steps-for-inspecting-the-design)
  - [Worked examples: clinical AI topics](#worked-examples-clinical-ai-topics)
  - [Walkthrough: detecting hallucinations](#walkthrough-detecting-hallucinations)
- [Reading the Results](#reading-the-results)
- [Limits and Safe Use](#limits-and-safe-use)

<!-- /toc -->

## What It Does

PubIntelligence is a free website that turns your research question, typed in plain English, into a PubMed search and shows you up to 100 matching papers, most relevant first. Each paper card highlights the abstract sentences that best match your question, and **the exact search sent to PubMed stays on screen** for you to edit and run again.

PubMed is the US National Library of Medicine's free index of biomedical literature. The site needs no account and no install, and it keeps no stored searches and runs no analytics.

### Built today vs planned

Here's what you can use today and what's still coming:

| Feature | Status |
| -- | -- |
| Your question turned into a PubMed search by fixed rules, not AI | Live |
| The exact search shown on screen, ready to edit and run again | Live |
| Up to 100 papers, most relevant first | Live |
| Results 10 to a page, with page controls above and below the list | Live since 13 December 2026 |
| Back to top and Go to bottom buttons on the right edge of the page | Live since 13 December 2026 |
| Three example questions under the Search PubMed button, run with one click | Live since 13 December 2026 |
| Paper cards with the title, the abstract, its best-matching sentences highlighted and your question's words marked | Live |
| A study-type label with its source, or "Not labelled" | Live |
| A "Retracted" mark when PubMed's record says so | Live |
| Citation counts from NIH iCite, or "Not available" | Live |
| A comparison table of year, study type and citations for the papers on the current page, with filters for study type and year | Live |
| A stop for questions that look like patient information, and a privacy notice | Live |
| A short answer: up to 4 abstract sentences picked by a small AI model in your browser and quoted word for word | Passed its test on 11 December 2026; not on the public site yet |
| Side-by-side reported numbers (accuracy figures, sample sizes, follow-up) | Planned |
| Better ranking with a second method, MedCPT | Passed its test on 13 December 2026; not on the public site yet. It ranked papers better than PubMed's order and took about 11 seconds for 50 papers, measured on one computer. An earlier, slower version tested on 12 December 2026 wasn't shipped |
| A team progress page | Planned |

Every step in this manual uses only the Live rows. The other rows are listed so you know not to look for them.

## Getting Started

Screenshots were taken on 12 December 2026. PubMed adds papers every day, so your counts and papers may differ. Since 13 December 2026 the site also shows results 10 to a page, so the line under the search now reads, for example, "PubMed order · 968 papers found · showing 1–10 of 100", and page controls sit above and below the list. The screenshots show the older line without page controls; the searches and counts in them are unchanged.

Open the site and run your first search in a few minutes:

1. Open the live demo at <https://datagodzilla.github.io/papergraph-lite/>. There's no account and nothing to install. PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite", as in every screenshot in this manual.
2. Type a research question in plain English, then run the search. Never type patient information. To see how the site works first, click one of the three questions under "Try an example:", below the Search PubMed button. A click fills the question box and runs the search.

   Here's the start page with a question typed in, ready to search:

   ![The PaperGraph Lite start page with the LACE index question typed in the Your question box, the request not to enter patient information, the privacy notice and the Search PubMed button](../00_IMAGES/user-manual/01-getting-started.png)

   *Figure 1: Under the question box sit the request not to enter patient information, the notice of what goes to NCBI and NIH iCite, and the Search PubMed button.*

3. Read the search line. It's the exact search the site sent to PubMed, built from your question by fixed rules.
4. If the search line left out a word you need, edit it and run the search again.
5. Read the paper cards. Start with the highlighted sentences, then check the study-type label, any "Retracted" mark and the citation count.
6. Move through the results 10 at a time. The page controls above and below the list read, for example, "Showing 1–10 of 100" and "Page 1 of 10", with Previous and Next buttons. Using Next or Previous at the bottom of the list brings you back to the top of the new page. On a long page, the round ↑ and ↓ buttons on the right edge take you to the top or the bottom.
7. Use the comparison table to see year, study type and citations side by side for the papers on the page, and filter by study type and year. Changing a filter takes you back to page 1.

Step 3 is the one most people skip, and the next section shows why it matters.

> **Tip**
> If you're presenting, run every demo question on the live site on the day of the demo, and keep a backup question ready. PubMed results change, so don't promise what any question will return.

## How Your Question Becomes a Search

The search line tells you exactly what PubMed was asked. **Fixed rules, not AI, build it**, so once you know the rules you can predict what they keep and fix what they drop.

### The rules

The rules work like this:

1. **Small words, question words and framing words split your question.** Small words include a, the, of, to, in, with, how, what, does and use. Question words include well, compare, predict, model, models, patient, patients, people, reduce, improve, effect, study, evidence and reported. Framing words describe how a study was set up or measured rather than its topic, such as performance, risk, adults, data, external, validated, detect, real and world.
2. **The words between them are kept as phrases.** A hyphen joins its two sides, so "30-day" becomes `30 day`, "DPP-4" becomes `dpp 4` and "cost-effectiveness" becomes `cost effectiveness`. Text in brackets is left out, and a phrase of a single letter or digit is dropped.
3. **The first try holds up to 6 phrases**, lower-cased and in the question's order. A phrase longer than 6 words keeps its first 6.
4. **If PubMed finds no papers, the site drops the last phrase and asks again**, up to 3 tries. When one phrase is left, it drops that phrase's last word instead. The site uses the first search that finds any papers.
5. The page then shows up to 100 of the papers found, most relevant first, 10 to a page.

Two kinds of drop surprise people: "models" and "people" are question words, and "risk" and "adults" are framing words. So a question about risk prediction models, or about older adults, loses those words.

> **Key idea**
> The rules pick words by their place in the question, not by their meaning. A framing word such as "detect" can drop out of a search that needs it, and a word such as "after" or "literature" can stay in a search that doesn't. Read the search line every time, and edit it to add or remove words.

### Example: a search that stops at the first try

Here's Dana's question, from the clinical data scientists' chapter, and the search the site built from it:

```text
Question: How well does the LACE index predict hospital readmission compared with machine learning models?
Search:   lace index hospital readmission machine learning
```

The rules dropped how, does, the and with as small words, and well, predict, compared and models as question words. That left three phrases: `lace index`, `hospital readmission` and `machine learning`. PubMed found 12 papers for this search on 2026-12-12, so the site used the first try.

On the page, the search line sits under the label "Query sent to PubMed (you can edit it)":

![The search line holding lace index hospital readmission machine learning, with a Search with this query button, PubMed's expanded reading of the query in grey, and the line 12 papers found, showing 12 of 12](../00_IMAGES/user-manual/02-search-line-lace.png)

*Figure 2: The search line holds the three kept phrases, and the count line reads 12 papers found, showing 12 of 12.*

The grey "PubMed read the query as:" line below the search line shows how PubMed expanded each word before it searched.

### Example: the fallback in action

This question needed a second try:

```text
Question:  How is the performance of sepsis prediction models monitored after deployment in community hospitals?
Try 1:     sepsis prediction monitored after deployment community hospitals   (0 papers)
Try 2:     sepsis prediction monitored after deployment                       (6 papers)
```

The first search found no papers on 2026-12-12, so the site dropped the last phrase, `community hospitals`, and asked again. The second search found 6 papers, and that's the one shown on screen. Notice that "performance" is gone from both tries as a framing word, and "models" as a question word.

Here's the page after the fallback, with the second try in the search line:

![The search line holding sepsis prediction monitored after deployment, with PubMed's expanded reading of the query in grey and the line 6 papers found, showing 6 of 6](../00_IMAGES/user-manual/03-search-line-sepsis-fallback.png)

*Figure 3: The search line ends at "deployment", and the count line reads 6 papers found, showing 6 of 6. The page shows only the search it used, not the first try.*

> **Note**
> The developer has already changed these rules once, so that a search keeps the question's topic phrases, and may change them again. Re-check any search before you rely on it in a demo.

## Use Case 1: Clinical Data Scientists

Pairs with: [PubIntelligence for Clinical Data Scientists and Study Designers](../marketing/pamphlets/DEMO_CLINICAL_DATA_SCIENTISTS_12102026.md)

This chapter is for clinical data scientists and study designers who need the background literature before they write a study plan. Mode: interactive, in the browser.

Dana, an illustrative clinical data scientist, is planning a 30-day heart failure readmission model with a partner hospital's analytics team. The steps follow their background review.

### Steps for a background review

Follow these steps for a background review:

1. Type your study question in plain English.
2. Read the search line, and check that every topic word you need is in it.
3. If a topic word is missing, edit the search line, run it again and compare the two lists.
4. Open the top cards and read the highlighted sentences first, then the study-type label and where it came from.
5. Filter the comparison table by study type and year to narrow the list to the designs and years your plan needs.
6. Copy the final search line and the date into your study notes, so you can repeat the search later.

### Worked examples: readmission

These are the three questions from your pamphlet, with the searches the live rules built and PubMed's counts:

| Question | Search the site sends | Papers found on 2026-12-12 |
| -- | -- | --: |
| How well does the LACE index predict hospital readmission compared with machine learning models? | `lace index hospital readmission machine learning` | 12 |
| What predictors of 30-day readmission after heart failure hospitalization are reported in the literature? | `predictors 30 day readmission after heart failure literature` | 20 |
| How are machine learning readmission models validated on external data? | `machine learning readmission` | 968 |

Counts change as PubMed grows, so quote them only with their date. For the 968-paper search, the page shows up to 100 of the most relevant. That search lost "validated", "external" and "data" as framing words, so it finds readmission papers on machine learning whether or not the models were validated on outside data. If you need those words, add them back by editing the search line.

### Walkthrough: predictors of 30-day readmission

Dana wants the predictors other studies have reported. Type this question:

```text
What predictors of 30-day readmission after heart failure hospitalization are reported in the literature?
```

The search line shows this search, which found 20 papers on 2026-12-12:

```text
predictors 30 day readmission after heart failure literature
```

Here's the question and its search on the page:

![The readmission question in the question box, and below it the search line holding predictors 30 day readmission after heart failure literature, with the line 20 papers found, showing 20 of 20](../00_IMAGES/user-manual/uc1-readmission-1-question-and-search.png)

*Figure 4: The search line keeps "after" and "literature" but not "hospitalization"; the count line reads 20 papers found, showing 20 of 20.*

Here's what the rules did to the question:

- Dropped "What", "of", "are", "in" and "the" as small words, and "reported" as a question word.
- Joined "30-day" into the phrase `30 day readmission after heart failure hospitalization`, which is 7 words long, and cut it to its first 6, so "hospitalization" never reached PubMed.
- Kept "predictors" and "literature" as phrases of their own.

The comparison table shows what "after" and "literature" do to the results:

![The comparison table for the readmission search, with empty Study type and year filters and six rows: three on readmission after other procedures and three on heart failure, labelled meta-analysis, systematic review, cohort study, review, not labelled and review](../00_IMAGES/user-manual/uc1-readmission-2-filters-and-table.png)

*Figure 5: Rows 1, 3 and 5 are about readmission after pancreatic resection, cervical fusion and aortic aneurysm repair, and only rows 2 and 4 are about predictors of heart failure readmission. "After" and "Literature" are marked in their titles.*

Open the top card to see what a paper card holds:

![The top paper card for the readmission search, a 2017 meta-analysis on 30-day readmission after pancreatic resection, with its rank, study-type label, journal, year, PubMed ID and citation count above shaded blocks](../00_IMAGES/user-manual/uc1-readmission-3-paper-card.png)

*Figure 6: The top card is a 2017 meta-analysis of 30-day readmission after pancreatic resection, with its rank, its "Meta-analysis" label, the journal, year, PubMed ID and 39 citations.*

> **Note**
> In this manual's paper-card screenshots, shaded blocks cover the best-matching sentences, the possible inclusion or exclusion criteria and the full abstract. Abstracts may be under copyright held by their publishers or authors, so this manual doesn't reproduce them. On the live site, those blocks show the abstract text with the best-matching sentences highlighted.

The search found heart failure papers, but "after" and "literature" pulled in papers on other procedures and literature reviews. Edit the search line and drop both words:

```text
predictors 30 day readmission heart failure
```

Here's the edited search typed into the search line:

![The search line holding the edited search predictors 30 day readmission heart failure, next to the Search with this query button](../00_IMAGES/user-manual/uc1-readmission-5-edited-search.png)

*Figure 7: The edited search is typed in but hasn't been run yet, so the screenshot shows no count.*

Run it, read the search line again to confirm what was sent, and compare the two lists. On 2026-12-12 the edited search found 1,234 papers, and with "hospitalization" added back it found 1,206, so the page shows the 100 most relevant of a much wider set.

> **Warning**
> Watch for: don't expect side-by-side numbers. Reported values such as accuracy figures, sample sizes and follow-up in one table are planned, not live: the automatic number reader didn't pass its accuracy test on 8 December 2026 (precision 0.897 and recall 0.603 against targets of 0.95 and 0.70), so numbers are off on the public site. Read each abstract for the values your plan needs.

## Use Case 2: Medical Writers

Pairs with: [PubIntelligence for Medical, Grant and Scientific Writers](../marketing/pamphlets/DEMO_MEDICAL_WRITERS_12102026.md)

This chapter is for medical, grant and scientific writers who need a citable sentence and the exact paper behind it. Mode: interactive, in the browser.

### Steps for finding a citable sentence

Follow these steps to find a sentence for one claim:

1. Phrase the claim you need to support as a question, and type it.
2. Read the search line, and edit it if a topic word is missing.
3. Open a card and read the highlighted sentences to find candidates.
4. Check the card's "Retracted" mark, study-type label and citation count before you choose.
5. Read the full paper and the sentence in its context before you cite it.
6. If no sentence fits, change one word in the search line and run it again.

### Worked examples: claims to support

These are the three questions from your pamphlet, with the searches the live rules built and PubMed's counts:

| Question | Search the site sends | Papers found on 2026-12-12 |
| -- | -- | --: |
| Does vitamin D supplementation reduce fracture risk in older adults? | `vitamin d supplementation fracture older` | 417 |
| What barriers to telehealth use among older adults are reported? | `barriers telehealth older` | 995 |
| Does exercise training improve quality of life in people with heart failure? | `exercise training quality life heart failure` | 3,565 |

The exercise search found thousands of papers, but the page shows only up to 100 of the most relevant, so your wording decides which ones you see. In the exercise question, "people" was dropped as a question word, and in the telehealth question, "among" and "adults" were dropped as framing words.

### Walkthrough: vitamin D and fracture risk

Type this question:

```text
Does vitamin D supplementation reduce fracture risk in older adults?
```

The search line shows this search, which found 417 papers on 2026-12-12:

```text
vitamin d supplementation fracture older
```

Here's the question and its search on the page:

![The vitamin D question in the question box, and below it the search line holding vitamin d supplementation fracture older, with PubMed's expanded reading in grey and the line 417 papers found](../00_IMAGES/user-manual/uc2-vitamin-d-1-question-and-search.png)

*Figure 8: The search line ends at "older", and the count line reads 417 papers found.*

Here's what the rules did to the question:

- Dropped "Does" and "in" as small words, and "reduce" as a question word.
- Dropped "risk" and "adults" as framing words, so "older" stands alone.
- Lower-cased "D" to `d` and kept it in the phrase `vitamin d supplementation`.

The comparison table lists the papers in PubMed's order:

![The comparison table for the vitamin D search, with empty filters and six rows labelled meta-analysis, randomized controlled trial, randomized controlled trial, randomized controlled trial, meta-analysis and review](../00_IMAGES/user-manual/uc2-vitamin-d-2-filters-and-table.png)

*Figure 9: The top six rows include two meta-analyses, three papers labelled randomized controlled trial and a narrative review. Row 2's title calls it a multicountry analysis, a reminder to confirm the design in the abstract.*

Open the top card to look for a candidate sentence:

![The top paper card for the vitamin D search, a 2017 JAMA meta-analysis on calcium or vitamin D supplementation and fractures in older adults, with its labels and details above shaded blocks](../00_IMAGES/user-manual/uc2-vitamin-d-3-paper-card.png)

*Figure 10: The top card is a 2017 JAMA meta-analysis on calcium or vitamin D supplementation and fractures in community-dwelling older adults, cited 401 times.*

Because "reduce" is gone, the search finds papers on vitamin D and fractures whichever way their results point. "Adults" is gone too, so edit the search line to add it back:

```text
vitamin d supplementation fracture older adults
```

Here's the edited search typed into the search line:

![The search line holding the edited search vitamin d supplementation fracture older adults, next to the Search with this query button](../00_IMAGES/user-manual/uc2-vitamin-d-5-edited-search.png)

*Figure 11: The edited search is typed in but hasn't been run yet, so the screenshot shows no count.*

Run it, read the search line again to confirm what was sent, and compare the two lists. On 2026-12-12 the edited search found 1,135 papers, against 417 without "adults". The grey line explains the jump: PubMed reads "older adults" as its subject heading for aged people, which matches far more papers than the word "older" on its own.

> **Warning**
> Watch for: never cite a highlighted sentence without reading the paper. The highlight marks the sentences that best match your question's words, not the paper's conclusion, and a sentence can read differently in context. Check the "Retracted" mark as well, every time.

## Use Case 3: Outcomes Analysts

Pairs with: [PubIntelligence for Health-Economics, Outcomes and Medical-Affairs Analysts](../marketing/pamphlets/DEMO_OUTCOMES_ANALYSTS_12102026.md)

This chapter is for health-economics, outcomes and medical-affairs analysts who need to decide which papers deserve a full read. Mode: interactive, in the browser, for research use only.

### Steps for screening a topic

Follow these steps to screen a topic:

1. Type your treatment or outcome question.
2. Read the search line, and edit it if a topic word is missing.
3. Filter the comparison table to one study type, then to recent years.
4. Build a shortlist by reading each card's study-type label, its source (hover over the label to see it) and its citation count.
5. Check every shortlisted card for the "Retracted" mark.
6. Copy the search line and the date into your notes, so the screen can be repeated.

### Worked examples: treatments and outcomes

These are the three questions from your pamphlet, with the searches the live rules built and PubMed's counts:

| Question | Search the site sends | Papers found on 2026-12-12 |
| -- | -- | --: |
| What is the cost-effectiveness of remote monitoring for heart failure? | `cost effectiveness remote monitoring heart failure` | 107 |
| What real-world outcomes are reported after switching to a biosimilar in rheumatoid arthritis? | `outcomes after switching biosimilar rheumatoid arthritis` | 88 |
| How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes? | `sglt2 inhibitors dpp 4 inhibitors heart failure hospitalization type 2 diabetes` | 219 |

All three searches keep their topic phrases. The biosimilar search lost "real" and "world" as framing words, so it isn't limited to real-world studies. The SGLT2 search is walked through below.

### Walkthrough: SGLT2 and DPP-4 inhibitors

Type this question:

```text
How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?
```

The search line shows this search, which found 219 papers on 2026-12-12:

```text
sglt2 inhibitors dpp 4 inhibitors heart failure hospitalization type 2 diabetes
```

Here's the question and its search on the page:

![The SGLT2 question in the question box, and below it the search line holding sglt2 inhibitors dpp 4 inhibitors heart failure hospitalization type 2 diabetes, with PubMed's expanded reading in grey and the line 219 papers found](../00_IMAGES/user-manual/uc3-sglt2-1-question-and-search.png)

*Figure 12: The search line holds all four topic phrases, and the count line reads 219 papers found.*

Here's what the rules did to the question:

- Dropped "How", "do", "with", "for" and "in" as small words, and "compare" as a question word.
- Joined "DPP-4" into `dpp 4`, inside the phrase `dpp 4 inhibitors`.
- Kept four phrases: `sglt2 inhibitors`, `dpp 4 inhibitors`, `heart failure hospitalization` and `type 2 diabetes`.

The comparison table gives you a spread of designs to screen:

![The comparison table for the SGLT2 search, with empty filters and six rows labelled meta-analysis, systematic review, cohort study, commentary, cohort study and review](../00_IMAGES/user-manual/uc3-sglt2-2-filters-and-table.png)

*Figure 13: The top six rows run from a Cochrane meta-analysis and a systematic review to two cohort studies, a commentary and a review.*

Open the top card to check its study-type label and citation count:

![The top paper card for the SGLT2 search, a 2024 Cochrane review of SGLT2 inhibitors for people with chronic kidney disease and diabetes, labelled Meta-analysis, above shaded blocks](../00_IMAGES/user-manual/uc3-sglt2-3-paper-card.png)

*Figure 14: The top card is a 2024 Cochrane review of SGLT2 inhibitors for people with chronic kidney disease and diabetes, labelled "Meta-analysis" and cited 53 times. Its title doesn't mention heart failure, so read the abstract to see how it covers your outcome.*

To screen, filter the table to one study type and then to recent years, as in step 3 above:

![The filters set to Study type Randomized controlled trial and From year 2020, with the line 219 papers found, showing 2 of 100](../00_IMAGES/user-manual/uc3-sglt2-4-filtered.png)

*Figure 15: With Study type set to "Randomized controlled trial" and From year set to 2020, the count line reads showing 2 of 100.*

The filters narrow the papers already on the page, so PubMed's total stays at 219 while the table shrinks to 2 rows.

A shorter search isn't always a wider one. To see this, edit the search line, drop the repeated "inhibitors" and the diabetes phrase, and keep the outcome:

```text
sglt2 dpp 4 heart failure hospitalization
```

Here's the edited search typed into the search line:

![The search line holding the edited search sglt2 dpp 4 heart failure hospitalization, next to the Search with this query button](../00_IMAGES/user-manual/uc3-sglt2-5-edited-search.png)

*Figure 16: The edited search is typed in but hasn't been run yet, so the screenshot shows no count.*

Run it and read the grey line. On 2026-12-12 this search found 131 papers, fewer than the 219 for the full search. PubMed reads `sglt2 inhibitors` as its heading for the whole drug class, but reads `sglt2` on its own as the transporter protein, and without "inhibitors" it splits `dpp 4` into the separate words "dpp" and "4". Keep drug-class names whole when you edit a search.

> **Warning**
> Watch for: don't treat citation counts as a measure of quality. A count from NIH iCite says how often a paper is cited, not whether its methods are sound, and a newer paper has had less time to collect citations. "Not available" means iCite has no count, not zero. Judge each paper by its study type and its methods.

## Use Case 4: Librarians and Educators

Pairs with: [PubIntelligence for Librarians, Educators and Students](../marketing/pamphlets/DEMO_LIBRARIANS_EDUCATORS_12102026.md)

This chapter is for librarians, educators and students who need to see how a literature search is built and how changing one word changes the results. Mode: interactive, in the browser.

### Steps for a class or workshop

Follow these steps in a class or a workshop:

1. Open <https://datagodzilla.github.io/papergraph-lite/> on the classroom screen. Students can open the same address on their own devices.
2. Type one of the questions below.
3. Read the search line aloud, and ask which words the rules kept and which they left out.
4. Change one word, run the search again, and compare the two lists.
5. Open a card and talk through its study-type label and where that label came from.

### Worked examples: classroom topics

These are the three questions from your pamphlet, with the searches the live rules built and PubMed's counts:

| Question | Search the site sends | Papers found on 2026-12-12 |
| -- | -- | --: |
| Does mindfulness training reduce burnout in nurses? | `mindfulness training burnout nurses` | 184 |
| What is the effect of screen time on sleep in adolescents? | `screen time sleep adolescents` | 1,544 |
| Do flipped classrooms improve exam performance in medical education? | `flipped classrooms exam medical education` | 109 |

The screen-time question shows the rules at their plainest: "What", "is", "the", "effect", "of", "on" and "in" all go, and four topic words stay. In the flipped-classroom question, "performance" goes as a framing word.

### Walkthrough: mindfulness and burnout

Type this question:

```text
Does mindfulness training reduce burnout in nurses?
```

The search line shows this search, which found 184 papers on 2026-12-12:

```text
mindfulness training burnout nurses
```

Here's the question and its search on the classroom screen:

![The mindfulness question in the question box, and below it the search line holding mindfulness training burnout nurses, with PubMed's expanded reading in grey and the line 184 papers found, showing 100 of 100](../00_IMAGES/user-manual/uc4-mindfulness-1-question-and-search.png)

*Figure 17: All four topic words reach the search line, and the count line reads 184 papers found, showing 100 of 100.*

The rules dropped "Does" and "in" as small words, and "reduce" as a question word. That's a good discussion point: the search finds papers about mindfulness, burnout and nurses, whichever way their results point, so the answer to "does it reduce" has to come from reading them.

The comparison table gives the class a mix of designs to talk through:

![The comparison table for the mindfulness search, with empty filters and six rows labelled randomized controlled trial, systematic review, not labelled, meta-analysis, meta-analysis and systematic review](../00_IMAGES/user-manual/uc4-mindfulness-2-filters-and-table.png)

*Figure 18: The top six rows mix a randomized controlled trial, systematic reviews and meta-analyses, and row 3 shows the study type "Not labelled".*

Open the top card and talk through its study-type label:

![The top paper card for the mindfulness search, a 2025 randomized controlled trial of mindfulness-based stress reduction training for nurses, with its labels and details above shaded blocks](../00_IMAGES/user-manual/uc4-mindfulness-3-paper-card.png)

*Figure 19: The top card is a 2025 randomized controlled trial of mindfulness-based stress reduction training for nurses' burnout and stress, cited 30 times.*

Next, ask the class to predict whether the list will grow or shrink without "training". Then edit the search line to this and run it:

```text
mindfulness burnout nurses
```

Here's the edited search typed into the search line:

![The search line holding the edited search mindfulness burnout nurses, next to the Search with this query button](../00_IMAGES/user-manual/uc4-mindfulness-5-edited-search.png)

*Figure 20: The edited search is typed in but hasn't been run yet, so the screenshot shows no count.*

Compare the two lists and talk through the difference. On 2026-12-12 the edited search found 407 papers, more than twice the 184 with "training", because papers no longer need that word to match.

> **Warning**
> Watch for: don't present the search line as a complete search strategy. It's a keyword search of at most 6 phrases on the first try, and the page shows up to 100 papers, so it teaches how wording changes results rather than replacing a structured search. A "Not labelled" card means neither source gave a study type, not that the study has no design.

## Use Case 5: Clinical AI Buyers

Pairs with: [PubIntelligence for Hospital and Vendor Teams Buying Clinical AI](../marketing/pamphlets/DEMO_CLINICAL_AI_BUYERS_12102026.md)

This chapter is for hospital and vendor teams buying clinical AI who need to see how an evidence tool shows its work and handles data. Mode: interactive, in the browser.

### Steps for inspecting the design

Follow these steps to inspect the design:

1. Open <https://datagodzilla.github.io/papergraph-lite/> and read the privacy notice on the page.
2. Type one of the questions below.
3. Read the search line and edit it, to confirm that nothing about the search is hidden.
4. Open your browser's developer tools on the Network tab and run the search again, to watch which addresses the page contacts.
5. Compare those addresses with the privacy notice: search terms go to NCBI (PubMed), and paper IDs go to NCBI and NIH iCite.
6. Find the notice asking visitors not to enter patient information. Never test the patient-information stop with real patient details.

### Worked examples: clinical AI topics

These are the three questions from your pamphlet, with the searches the live rules built and PubMed's counts:

| Question | Search the site sends | Papers found on 2026-12-12 |
| -- | -- | --: |
| What methods are used to detect hallucinations in clinical large language models? | `methods hallucinations clinical large language` | 652 |
| How is the performance of sepsis prediction models monitored after deployment? | `sepsis prediction monitored after deployment` | 6 |
| What privacy risks are reported for clinical natural language processing? | `privacy clinical natural language processing` | 539 |

The sepsis search found only 6 papers but stopped at the first try, because the site uses the first search that finds any. [The fallback example](#example-the-fallback-in-action) adds "in community hospitals" to the same question to show a second try. The page shows only the search that was finally sent, so compare it with your question to see which words the rules dropped.

### Walkthrough: detecting hallucinations

Type this question:

```text
What methods are used to detect hallucinations in clinical large language models?
```

The search line shows this search, which found 652 papers on 2026-12-12:

```text
methods hallucinations clinical large language
```

Here's the question and its search on the page:

![The hallucinations question in the question box, and below it the search line holding methods hallucinations clinical large language, with PubMed's expanded reading in grey and the line 652 papers found, showing 100 of 100](../00_IMAGES/user-manual/uc5-hallucinations-1-question-and-search.png)

*Figure 21: The search line has lost "detect" and "models", and the count line reads 652 papers found, showing 100 of 100.*

The grey line under the search shows how PubMed expanded each word. For example, it also matched "language" to "programming languages".

Here's what the rules did to the question:

- Dropped "What", "are", "used", "to" and "in" as small words.
- Dropped "detect" as a framing word, which splits `methods` from `hallucinations`.
- Dropped "models" as a question word, so the last phrase ends at "large language".

The comparison table shows how wide the search reaches:

![The comparison table for the hallucinations search, with empty filters and six rows on large language models in clinical areas, labelled systematic review, review, not labelled, not labelled, systematic review and systematic review](../00_IMAGES/user-manual/uc5-hallucinations-2-filters-and-table.png)

*Figure 22: None of the top six titles mentions hallucinations; they cover large language models in mental health, gut and liver disease, clinical documentation, virtual patients and knee osteoarthritis.*

Open the top card to see why it ranked first:

![The top paper card for the hallucinations search, a 2024 systematic review of large language models for mental health applications, with the words Large and Language marked in the title, above shaded blocks](../00_IMAGES/user-manual/uc5-hallucinations-3-paper-card.png)

*Figure 23: The top card is a 2024 systematic review of large language models for mental health applications, cited 148 times; only "Large" and "Language" are marked in its title.*

This is the drift to watch for. Without "detect" and "models", the search matches any clinical paper on large language models that mentions hallucinations somewhere, and PubMed matches each word with its own variants. So reviews of AI in mental health and liver disease reach the top six without being about detecting hallucinations. Narrow the search line before you trust the list.

To bring "detect" and "models" back, edit the search line and drop "methods":

```text
detect hallucinations clinical large language models
```

Here's the edited search typed into the search line:

![The search line holding the edited search detect hallucinations clinical large language models, next to the Search with this query button](../00_IMAGES/user-manual/uc5-hallucinations-5-edited-search.png)

*Figure 24: The edited search is typed in but hasn't been run yet, so the screenshot shows no count.*

Run it, read the search line again to confirm what was sent, and compare the two lists. On 2026-12-12 the edited search found 81 papers. Without "detect" it found 877, so "detect" is the word that narrows the list to detection.

> **Warning**
> Watch for: don't expect the AI short answer on the public site. It passed its test: the final runs on 11 December 2026 answered 10 and 9 of 10 test questions, and the developer's review found 0 unsupported quotes out of 35. It stays off the public site until a separate decision to turn it on. Its pass mark, set before testing and never lowered, is at least 7 of 10 answered on two separate runs, every shown answer passing every check, and 0 unsupported quotes found in review.

## Reading the Results

Here's every label and message you'll see, what it means and what to do about it:

| What you see | What it means | What to do |
| -- | -- | -- |
| The search line | The exact search the site sent to PubMed | Check it holds your topic words; edit it and run again if not |
| Highlighted sentences | The abstract sentences that best match your question | Read them first, then read the paper before you rely on one |
| Possible inclusion or exclusion criteria | Abstract sentences that name who was included, excluded or eligible; shown only when the abstract has one | Treat them as a pointer, and confirm the criteria in the full paper |
| Marked words | Your question's words, marked in the title and abstract | Use them to see why a paper matched |
| Study-type label | A label from PubMed's article types or subject headings; hover over the label to see which source it used | Weigh the source, and confirm the design in the abstract |
| "Not labelled" | Neither source gave a study type | Read the abstract's methods to judge the design |
| "Retracted" | PubMed's record says the paper was retracted | Don't cite it or build on it |
| Citation count | How often the paper is cited, from NIH iCite | Use it as context, not as a measure of quality |
| "Not available" | NIH iCite has no count for this paper | Treat it as unknown, not zero |
| Count line | For example, "PubMed order · 968 papers found · showing 1–10 of 100": the order used, how many papers PubMed found, and which of the papers shown you're looking at | Quote the found count only with its date |
| Page controls | "Showing 1–10 of 100", Previous, "Page 1 of 10" and Next, above and below the list; they don't appear when everything fits on one page | Page through before you conclude a paper is missing |
| ↑ and ↓ buttons on the right edge | Back to top and Go to bottom; each appears only when there's somewhere to go | Use them on a long page instead of scrolling |
| Comparison table | Year, study type and citations for each paper on the current page, with filters for study type and year that apply to all the papers shown | Filter to narrow a long list before you open cards; a filter change returns you to page 1 |
| "Try an example:" | Three ready-made questions under the Search PubMed button | Click one to see a search run before you type your own |
| Patient-information stop | Your question looked like it held patient identifiers, or asked for advice about a patient, so nothing was sent | Remove the details and ask a general research question |
| Privacy notice | Search terms go to NCBI (PubMed); paper IDs go to NCBI and NIH iCite; each service sees your IP address | Decide whether that's acceptable before you search |
| PubMed unavailable | PubMed didn't respond, and the page says so and offers a retry | Retry; your question doesn't need changing |

The page doesn't keep what you read: article text stays in your browser's memory and is gone when you close the page.

## Limits and Safe Use

Keep these limits in mind every time you use the site or demo it:

- **PubMed counts change over time.** Every count in this manual was taken on 2026-12-12, so quote a count only with its date.
- What the paper cards show was not checked for these examples. Only the searches and the counts were.
- The search rules may change again, so the same question may build a different search later. Re-check a search before a demo.
- Before release, the developer rated the search results on 10 test questions, and 9 of 10 passed the agreed threshold. The search was signed off on 4 December 2026, and the site has been public since 6 December 2026. After the search rules changed, all 10 passed again on 11 December 2026.
- No patient data. Never type patient information, and never test the patient-information stop with real details.
- Research use only. The site isn't for clinical decisions or patient care.
- Side-by-side reported numbers are planned, and the AI short answer has passed its test but is switched off. Neither is on the public site. MedCPT ranking passed its test on 13 December 2026, with its speed measured on one computer, and is not on the public site either. An earlier version tested on 12 December 2026 was too slow.
- The site may contact only a fixed list of addresses, enforced in code and by the page's security policy, and it sends at most 3 requests a second to NCBI from each browser.
- Data comes from PubMed and NIH iCite, which are named only as data sources; no endorsement by NLM, NIH or PubMed is implied. The code is open source under the Apache License 2.0, and that licence doesn't cover the data.

*Research tool, not for patient care. Don't enter patient information.*
