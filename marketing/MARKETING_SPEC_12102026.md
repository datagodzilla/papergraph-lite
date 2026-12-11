# PubIntelligence: Marketing Spec
*Created: 2026-12-10 21:01 EST*

Owner: the developer (datagodzilla) · Version: 0.1, draft
Rule: no claim here may go beyond a measured result or a feature that is live on the public site.

**Bottom line:** PubIntelligence is a free, no-sign-up website that turns a plain-English research question into a ranked list of PubMed papers with the key sentences highlighted. Today we can sell its search, its transparency and its privacy. The AI answer and the number extraction are not live yet, so every asset must label them as coming.

PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite".

> **Intended use:** a research tool, not for patient care. Don't enter patient information. This line goes on every asset.

<!-- toc -->
## Contents

- [Positioning](#positioning)
- [Who It Is For](#who-it-is-for)
- [Use Cases](#use-cases)
  - [Use case 1: Background review before a study](#use-case-1-background-review-before-a-study)
  - [Use case 2: Check and refine the search](#use-case-2-check-and-refine-the-search)
  - [Use case 3: Screen sources before reading in full](#use-case-3-screen-sources-before-reading-in-full)
  - [Use case 4: Find a citable sentence](#use-case-4-find-a-citable-sentence)
  - [Use case 5: Compare reported results side by side](#use-case-5-compare-reported-results-side-by-side)
  - [Use case 6: A short answer made of quotes](#use-case-6-a-short-answer-made-of-quotes)
- [Why It Is Easy to Use](#why-it-is-easy-to-use)
- [Core Messages](#core-messages)
- [Claims Rules](#claims-rules)
- [Offer Ideas (For the Developer to Decide)](#offer-ideas-for-the-developer-to-decide)
- [Brand Starters](#brand-starters)
- [Assets](#assets)
- [Channels and Calls to Action](#channels-and-calls-to-action)
- [Launch Checklist](#launch-checklist)

<!-- /toc -->

## Positioning

For researchers who need to know what the published literature says before they plan a study or write a paper, PubIntelligence turns a plain-English question into a ranked, filterable list of PubMed papers with the most relevant sentences highlighted. Unlike a plain PubMed search, it shows the exact search it ran and lets you edit it, needs no account, and sends only the search words to PubMed.

**One-line pitch:** Ask a research question in plain English; see the papers, the evidence sentences and the exact search behind them.

## Who It Is For

Each audience brings its own problem and accepts its own kind of proof:

| Audience | Their problem | What they need to hear | Proof they'll accept |
| -- | -- | -- | -- |
| Clinical data scientists and study designers | They read dozens of abstracts by hand before writing a study plan | Get to the relevant papers and sentences fast, and see exactly how they were found | The live demo on their own question |
| Medical, grant and scientific writers | They need citable sentences and the paper behind each one | Every highlight links back to its paper, so you can cite it | The live demo; highlighted sentences next to the PubMed record |
| Health-economics, outcomes and medical-affairs analysts (research use only) | They scan evidence on a treatment or outcome under time pressure | Filter by study type and year, see citation counts, spot retracted papers | The live demo; the filters and badges on screen |
| Librarians, educators and students | Search strategies are hard to teach and hard to check | The exact search is on screen and editable, so you can show how wording changes results | The live demo |
| Hospital and vendor teams buying clinical AI | They worry AI tools invent facts or leak data | The design shows its work, keeps questions private, and holds AI output to checks before showing it | The privacy notice, the public code and the test records |

## Use Cases

Each use case is told from the searcher's side: what they type, what they do and what they get. The status says whether a visitor can do it on the public site today.

### Use case 1: Background review before a study

- **Who:** Dana, a clinical data scientist planning a 30-day heart failure readmission model. Dana and their study are illustrative.
- **They type:** "How well does the LACE index predict hospital readmission compared with machine learning models?"
- **They get:** the best-matched papers, most relevant first, with the sentences that answer the question highlighted on each card.
- **Status:** live.

### Use case 2: Check and refine the search

- **Who:** anyone whose first search misses papers they know exist, or a librarian teaching search skills.
- **They do:** read the exact search the app sent to PubMed, edit a word and run it again.
- **They get:** a search they understand and control, instead of a hidden one.
- **Status:** live.

### Use case 3: Screen sources before reading in full

- **Who:** an analyst deciding which ten papers deserve a full read.
- **They do:** filter by study type and year, and look at each paper's citation count.
- **They get:** papers marked "Retracted" when PubMed says so, and a study-type label that says where it came from.
- **Status:** live. Citation counts come from NIH iCite and show "Not available" when iCite has none.

### Use case 4: Find a citable sentence

- **Who:** a grant or paper writer who needs to back up one claim.
- **They do:** search, then read the highlighted sentences rather than whole abstracts.
- **They get:** the sentence and the paper it came from, ready to cite.
- **Status:** live.

### Use case 5: Compare reported results side by side

- **Who:** Dana, comparing how well different models predicted readmission across papers.
- **They want:** each paper's accuracy figures, sample size and follow-up time lined up in one table.
- **Status:** planned. The automatic number reader didn't pass its accuracy test, so the numbers are off on the public site. The table shows year, study type and citations today.

### Use case 6: A short answer made of quotes

- **Who:** Dana, starting the background section of their study plan.
- **They want:** a short answer made of sentences quoted word for word from the papers, each with its source, and labelled as picked by a small AI model.
- **Status:** in testing, not on the public site. Two test runs on 10 December 2026 each answered 10 of 10 test questions. The developer's review found one bug, and the answer stays off until the fix is re-tested and approved.

## Why It Is Easy to Use

Each feature maps to one thing the user gets, with its status on the public site:

| Feature | What the user gets | Status |
| -- | -- | -- |
| No account, no install | Open the page and search | Live |
| Plain-English questions | No search syntax to learn | Live |
| The exact search, shown and editable | Control over what was searched | Live |
| Highlighted evidence sentences | Read the answer-bearing sentences first | Live |
| Study-type label with its source | Know what kind of study each paper is | Live |
| "Retracted" badge | Avoid citing withdrawn work | Live |
| Citation counts | A quick sense of how widely a paper is used | Live |
| Filters by study type and year | Narrow a long list fast | Live |
| Privacy notice on the page | Know what leaves the browser, and where it goes | Live |
| Side-by-side reported numbers | Compare results without copying them by hand | Planned |
| Short answer of checked quotes | A sourced starting paragraph | In testing |

## Core Messages

1. **See exactly what was searched.**
   - The app builds the search with fixed rules and shows it, so the visitor can check and change it.
   - Proof: before release, the developer rated the results on 10 test questions and 9 passed (signed off 4 December 2026).
2. **Your question stays yours.**
   - The app runs in the visitor's browser. It has no accounts, analytics or stored searches.
   - Only the search words go to PubMed, and paper IDs go to PubMed and NIH iCite. The page's privacy notice says so.
3. **Every AI sentence will be a quote you can check.** *(Coming: use this message only with "in testing".)*
   - The AI only picks sentences, the page quotes them word for word, and code checks each one before it is shown.
   - Proof so far: two test runs answered 10 of 10. It is not live until the fix and the developer's review pass.

## Claims Rules

Every asset stays on the left side of this line:

| We can say | We can't say yet |
| -- | -- |
| Searches PubMed live and highlights the evidence sentences | "AI answers your research question" (in testing, not live) |
| Shows and lets you edit the exact search | "Extracts AUCs, odds ratios and sample sizes" (off; failed its accuracy test) |
| Search passed 9 of 10 test questions in a pre-release check | Any time saved (not measured) |
| No account, no stored searches, runs in your browser | "Clinically validated" or "for patient care" |
| Free, open source (Apache 2.0) | Any customer, user count or testimonial (none yet) |

Four more rules govern the wording:

- Name the test set and date with every number.
- Label planned and in-testing features in the same sentence that mentions them.
- PubMed and NIH iCite supply the data. Don't imply that the US National Library of Medicine or NIH endorses the product.
- Use `[PLACEHOLDER]` for missing contact details and prices. The selling brand is PubIntelligence, decided on 2026-12-11.

## Offer Ideas (For the Developer to Decide)

These are options, not decisions, and each needs scope and a price before it appears on an asset:

| Offer | What the client gets | Price |
| -- | -- | -- |
| A. Free public demo | The live site, as a showcase and conversation starter | Free |
| B. Custom evidence-search site | A version set up for one team's topic area, with their branding, run in the same private, browser-only way | `[PLACEHOLDER]` |
| C. Evidence-review sprint | A literature background for a study plan, built with the tool and checked by an expert | `[PLACEHOLDER]` |
| D. Responsible-AI workshop | A walkthrough of how the tool keeps AI honest: quotes only, checks before display, human review before launch | `[PLACEHOLDER]` |

## Brand Starters

- **Name:** PubIntelligence. Check the trademark and domain before any commercial use.
- **Selling brand:** PubIntelligence, decided by the developer on 2026-12-11
- **Voice:** plain, careful and specific. It shows its work and says what it can't do.
- **Tagline options:** "Research questions in, evidence sentences out." · "See the papers, the sentences and the search." · "Literature search that shows its work."
- **Visual cues:** highlighted sentences, the visible search line and the "Retracted" badge are the product's signature moments. Use real screenshots, not mock-ups.
- The full brand guide (logo, colours, type) goes in `brand/` once these are agreed.

## Assets

Each asset has its own audience, folder and timing:

| Asset | Audience | Folder | When | Status |
| -- | -- | -- | -- | -- |
| Live demo | Everyone | <https://datagodzilla.github.io/papergraph-lite/> | Now | Live |
| Demo pamphlets, one per customer type, each paired with a user-manual chapter | Data scientists, writers, analysts, librarians and educators, clinical AI buyers | `pamphlets/` | Before outreach | Draft, 2026-12-10 |
| Brochure | Hospital and vendor teams | `brochure/` | After the AI answer is live | Draft, 2026-12-10 |
| White paper: how the answer stays grounded | Clinical AI buyers | `white-paper/` | After the answer's first measured results are approved | Draft, 2026-12-10 |
| Brand guide | Internal | `brand/` | After this spec is agreed | Draft, 2026-12-10 |

## Channels and Calls to Action

Each channel asks for exactly one action:

| Channel | Asset | The one action it asks for |
| -- | -- | -- |
| Blog and LinkedIn posts | Pamphlet, demo link | Try a search on the live demo |
| Direct outreach to research teams | Pamphlet | Book a 20-minute walkthrough `[PLACEHOLDER: contact]` |
| Conference and meetup demos | Live demo, brochure | Leave contact details for a custom-site conversation |

## Launch Checklist

Check each item before launch:

- [ ] Placeholders filled (contact, prices). The selling brand was decided on 2026-12-11: PubIntelligence
- [ ] Trademark and domain checked for "PubIntelligence"
- [ ] Every number matches the latest test records, with set and date named
- [ ] Planned and in-testing features labelled on every asset
- [ ] Intended-use line on every asset
- [ ] Reviewed by a clinician before any clinical-audience asset goes out
