# PubIntelligence: Brand Guide
*Created: 2026-12-10 21:09 EST*

Status: draft for the developer's review · Source: the brand starters in [the marketing spec](../MARKETING_SPEC_12102026.md)

This guide keeps every PubIntelligence asset sounding and looking the same. It also keeps every claim inside what has been measured or is live on the public site. **When this guide and the marketing spec disagree, the spec wins.**

PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite".

> **Intended use:** a research tool, not for patient care. Don't enter patient information.

<!-- toc -->
## Contents

- [Name and Selling Brand](#name-and-selling-brand)
- [Pitch and Taglines](#pitch-and-taglines)
- [Voice and Tone](#voice-and-tone)
- [Words to Use and Words to Avoid](#words-to-use-and-words-to-avoid)
- [Status Labels](#status-labels)
  - [Proposed label style](#proposed-label-style)
- [Colour Palette (Proposed)](#colour-palette-proposed)
- [Type (Proposed)](#type-proposed)
- [Logo](#logo)
- [Imagery](#imagery)
- [The Example Searcher](#the-example-searcher)
- [The Intended-Use Line](#the-intended-use-line)

<!-- /toc -->

## Name and Selling Brand

The brand that sells the product and the open-source project it's built on have separate names:

| Item | Rule |
| -- | -- |
| Selling brand | **PubIntelligence**: one word, capital P and I. The developer chose it on 2026-12-11 |
| Open-source project | **PaperGraph Lite**: two words, capital P, G and L. Use it only for the open-source project, its code and repository, and the live demo's on-screen heading |
| Trademark and domain | Not checked yet for PubIntelligence. Check both before any public launch or commercial use of the name |
| Data sources | Name PubMed and NIH iCite only as data sources. Never imply that the US National Library of Medicine (NLM), NIH or PubMed endorses the product |

Until the trademark and domain check is done, use PubIntelligence on drafts only, never in a public launch.

> **Warning:** "Pub" evokes PubMed, a trademark of the U.S. National Library of Medicine. Never write PubIntelligence in a way that implies NLM, NIH or PubMed endorsement or affiliation. The data-sources rule above still applies, word for word.

## Pitch and Taglines

Use the one-line pitch wherever an asset has room for one sentence:

> **One-line pitch:** Ask a research question in plain English; see the papers, the evidence sentences and the exact search behind them.

The spec offers three tagline options, and the developer picks one:

| Option | Tagline | What it stresses |
| -- | -- | -- |
| 1 | "Research questions in, evidence sentences out." | The highlighted sentences |
| 2 | "See the papers, the sentences and the search." | All three things on screen |
| 3 | "Literature search that shows its work." | Transparency |

All three describe live features, so each one is safe to use today.

## Voice and Tone

The voice is plain, careful and specific. It shows its work and says what it can't do.

Four habits make that voice:

- **Talk to the searcher.** Write "you", and describe what they type, do and get.
- **Give the number with its test and date.** Never use an adjective where a measured result exists.
- **Label every feature that isn't live,** in the same sentence that mentions it.
- **Skip hype.** No exclamation marks, no "powerful", "seamless" or "revolutionary".

These pairs show the difference:

| Do | Don't |
| -- | -- |
| "Type a question in plain English and see the exact search sent to PubMed." | "Smart AI search finds every paper you need." |
| "Before release, the developer rated the results on 10 test questions, and 9 passed (signed off 4 December 2026)." | "Highly accurate results." |
| "A short answer made of quoted sentences passed its test and is not on the public site yet." | "AI answers your research question." |
| "Your search words go to PubMed, and paper IDs go to PubMed and NIH iCite. Each service sees your IP address." | "Nothing ever leaves your browser." |
| "Dana, an illustrative clinical data scientist, asks…" | "Our customer Dana says…" |
| "Side-by-side reported numbers are planned." | "Extracts AUCs, odds ratios and sample sizes." |

The "Don't" column holds claims that are false today, or that no test has measured.

## Words to Use and Words to Avoid

Choose words that match what the product does today:

| Use | Avoid | Why |
| -- | -- | -- |
| "highlighted sentences", "evidence sentences" | "AI summary" | The live site highlights the abstracts' own sentences. It writes nothing |
| "the exact search, shown and editable" | "AI-powered search", "smart search" | Fixed rules, not AI, build the search |
| "research tool" | "clinical decision support", "for patient care", "clinically validated" | The intended use is research only |
| "a short answer made of quotes, passed its test, not live" | "AI answers your question" | The answer is not on the public site |
| "planned" | "coming soon", or any launch date | No planned feature has a date |
| "no account, no stored searches, no analytics" | "anonymous", "fully private" | PubMed and NIH iCite see the visitor's IP address |
| "free, open source (Apache License 2.0)" | "all open data" | The licence covers the code. Data from PubMed and NIH iCite is not part of the code and not covered by it |
| "PubMed and NIH iCite supply the data" | "powered by NIH", "NLM-approved" | No endorsement exists |
| (no wording yet) | "trusted by", "used by teams at", "saves hours" | No customers, users, testimonials or time-saved figures exist |

When a sentence needs a fact this guide doesn't list, write `[PLACEHOLDER: <what is missing>]` instead of guessing.

## Status Labels

Every feature carries one of five labels, in words, in the same sentence that mentions it:

| Label | Meaning | Required wording |
| -- | -- | -- |
| **Live** | A visitor can use it on the public site today | "Live" or "on the public site" |
| **Passed, not live** | Built and passed its pass mark, but switched off on the public site until a separate decision | "Passed its test on <date>, not on the public site", plus the test and date of any number quoted |
| **In testing** | Built and being measured against a pass mark set before testing. Not on the public site | "In testing, not on the public site", plus the test and date of any number quoted |
| **Tested, not shipped** | Built and tested against a pass mark set before testing, but it missed the mark, so it isn't on the public site. If a new version is built, it goes back to In testing | "Tested on <date>, not shipped", plus the reason and the test and date of any number quoted |
| **Planned** | Not built. No date promised | "Planned" |

Here is where each feature stands on 13 December 2026:

| Feature | Status |
| -- | -- |
| Plain-English search, highlighted sentences, the editable search line | Live |
| Study-type labels, "Retracted" badge, citation counts, filters by study type and year | Live |
| Privacy notice and the patient-information stop | Live |
| A short answer made of quotes picked by a small AI model | Passed, not live (passed its test on 11 December 2026) |
| Side-by-side reported numbers (accuracy figures, sample sizes, follow-up) | Planned |
| Better ranking with a second method (MedCPT, an experiment) | Passed, not live (passed its test on 13 December 2026, with its speed measured on one computer; an earlier, slower version tested on 12 December 2026 wasn't shipped) |
| A team progress page | Planned |

Recheck this table against the latest test records before each asset goes out.

### Proposed label style

These pill styles are **proposed**, not agreed. They reuse colours from the palette below:

| Label | Fill | Text |
| -- | -- | -- |
| Live | Sage `#788C5D` | Ivory `#FAF9F5` |
| Passed, not live | Kraft `#C4916E` | Ink `#141413` |
| In testing | Kraft `#C4916E` | Ink `#141413` |
| Tested, not shipped | Cloud grey `#B6B5AB` | Ink `#141413` |
| Planned | Cloud grey `#B6B5AB` | Ink `#141413` |

Always print the label's word inside the pill, so colour is never the only signal. Check each pair's contrast before print.

## Colour Palette (Proposed)

This palette is **proposed** and comes from the developer's house document style. It has no link to any other organisation's brand:

| Name | Hex | Use |
| -- | -- | -- |
| Ivory | `#FAF9F5` | Page background |
| Panel | `#F0EEE6` | Boxes behind the search line and quotes |
| Ink | `#141413` | Body text |
| Heading | `#2C2B25` | Headings |
| Stone | `#5E5B4E` | Captions, the intended-use line |
| Manilla | `#E3D8B8` | Default panels and cards |
| Kraft | `#C4916E` | Emphasis, arrows, the "Passed, not live" and "In testing" labels |
| Clay | `#B5694B` | The one key element on a page |
| Sage | `#788C5D` | The "Live" label |
| Cloud grey | `#B6B5AB` | The "Planned" and "Tested, not shipped" labels, inactive items |

Use clay for one element per page at most. Screenshots keep the live site's own colours and are never recoloured.

## Type (Proposed)

This type set is **proposed**. All three faces are free and open-licensed:

| Role | Face | Notes |
| -- | -- | -- |
| Headings and the product name | Poppins, weight 500 to 600 | Also sets the name until a logo exists |
| Body text | Lora, weight 400 | Captions in Lora italic, in stone `#5E5B4E` |
| The search line and sentence IDs | JetBrains Mono | Shows that the search is real text you can edit |

Keep body text at 18 px on screen, with lines of about 70 characters.

## Logo

`[PLACEHOLDER: logo not designed yet]`

Until a logo exists, set "PubIntelligence" in Poppins as plain text. Never use the NLM, NIH or PubMed marks, or any other organisation's logo, on a PubIntelligence asset.

## Imagery

The product's signature moments are the pictures. **Use real screenshots from the live site, never mock-ups.**

Capture these three screens:

| Screen | What it must show |
| -- | -- |
| Highlighted sentences | A paper card with the best-matching sentences highlighted and the question's words marked |
| The visible search line | The exact search sent to PubMed, in its editable box |
| The "Retracted" badge | A real result that PubMed's record marks as retracted |

These three were captured from the live site on 10 and 11 December 2026 and are used in the brochure:

| Screen | File | Question |
| -- | -- | -- |
| Highlighted sentences | `00_IMAGES/user-manual/uc2-vitamin-d-3-paper-card.png` | Does vitamin D supplementation reduce fracture risk in older adults? |
| The visible search line | `00_IMAGES/user-manual/02-search-line-lace.png` | How well does the LACE index predict hospital readmission compared with machine learning models? |
| The "Retracted" badge | `00_IMAGES/brochure/retracted-label.png` | Does a Mediterranean diet prevent cardiovascular events in high-risk adults? |

The paper card's abstract sentences are shaded, because abstracts may be under copyright and this repository is public. The 24 user-manual screenshots in `00_IMAGES/user-manual/` are also available.

Follow these rules for every image:

- Use a question from the user manual, so anyone can run it again and see the same screen.
- Never type patient information into the site, even for a screenshot.
- Show the answer feature only with the label "Passed its test, not on the public site".
- Skip stock photos of clinicians with patients, because they suggest patient care.
- Crop to the feature, and give each image alt text and a short caption.

## The Example Searcher

Assets follow one illustrative person, so examples build on each other:

| Element | Use |
| -- | -- |
| Who | **Dana**, a clinical data scientist. Dana is illustrative, not a real user, and uses they/them |
| Their task | Planning a 30-day heart failure readmission model with a partner hospital's analytics team |
| Their question | "How well does the LACE index predict hospital readmission compared with machine learning models?" |

Explain LACE on first use: it is a simple bedside readmission score.

## The Intended-Use Line

Every asset carries this line, word for word:

> **Intended use:** a research tool, not for patient care. Don't enter patient information.

Place it where a reader can't miss it:

| Asset | Placement |
| -- | -- |
| Brochure and pamphlets | On the cover or first page, and again on the back cover |
| White paper | Under the title, and in the closing section |
| Web pages and posts | Next to the first link to the live demo |
| Slides and demos | On the title slide and on the slide that shows the live site |

Set it in body or caption size, never smaller, and never reword or shorten it.
