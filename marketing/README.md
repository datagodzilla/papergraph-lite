# PubIntelligence Marketing
*Created: 2026-12-10 21:09 EST*

This folder holds the marketing set for PubIntelligence, a free, no-sign-up website. You type a research question in plain English, and it shows PubMed papers with the key sentences highlighted and the exact search behind them.

PubIntelligence is built on PaperGraph Lite, an open-source project (Apache License 2.0), and the live demo's heading still reads "PaperGraph Lite".

> **Key idea:** nothing in this folder may promise more than a measured result or a feature that is live on the public site. Planned and in-testing features are labelled wherever they appear.

> **Intended use:** a research tool, not for patient care. Don't enter patient information.

<!-- toc -->
## Contents

- [Try the Live Demo](#try-the-live-demo)
- [What's Inside](#whats-inside)
- [Rules for Every Asset](#rules-for-every-asset)
- [Before Anything Goes Out](#before-anything-goes-out)

<!-- /toc -->

## Try the Live Demo

Every asset points to the same place, the live demo:

<https://datagodzilla.github.io/papergraph-lite/>

The public site is search-only. The AI answer passed its test on 11 December 2026 and is not on it yet.

## What's Inside

Each file has its own audience and job:

| File | What it is | Audience | Status |
| -- | -- | -- | -- |
| [`MARKETING_SPEC_12102026.md`](MARKETING_SPEC_12102026.md) | The governing document: positioning, audiences, use cases, claims rules, offers and brand starters | Internal | Draft, version 0.1 |
| [`brand/BRAND_GUIDE_12102026.md`](brand/BRAND_GUIDE_12102026.md) | Name, pitch, voice, words to use and avoid, status labels, proposed colours and type, imagery and the intended-use line | Internal | Draft, 2026-12-10 |
| [`brochure/BROCHURE_12102026.md`](brochure/BROCHURE_12102026.md) | Page-by-page copy for a five-page brochure. The designed PDF goes in `brochure/source/` later | Hospital and vendor teams | Draft, 2026-12-10 |
| [`pamphlets/`](pamphlets/) | A `README.md` and five `DEMO_*_12102026.md` pamphlets, one per customer type (listed below) | Five customer types | Draft, 2026-12-10, being written |
| [`white-paper/WHITE_PAPER_12102026.md`](white-paper/WHITE_PAPER_12102026.md) | How the answer stays grounded | Clinical AI buyers | Draft, labelled as such; the AI answer passed its test on 11 December 2026, so it can go to outreach once the developer approves the copy |
| [`blog/`](blog/) | Two Jekyll-ready posts for the [Clinical AI Insider blog](https://www.clinicalaiinsider.com/blog/): an introduction to the tool (the problem, how it works, a walkthrough) and a results post (what is live, measured results and lessons learned). Neither mentions specs, plans or thresholds. Publishing steps are in `blog/README.md` | Clinical data scientists and other PubMed searchers | Draft, 2026-12-13; publish the introduction first, after the PubIntelligence trademark check |

The pamphlets cover these five customer types, one pamphlet each:

- Clinical data scientists
- Medical writers
- Outcomes analysts
- Librarians and educators
- Clinical AI buyers

## Rules for Every Asset

The marketing spec sets the rules. These five come up most often:

1. **Name the test and date with every number.** For example: before release, the developer rated the results on 10 test questions, and 9 passed (signed off 4 December 2026).
2. **Label features that aren't live** in the same sentence: "passed its test, not on the public site", "in testing, not on the public site", "tested, not shipped" or "planned".
3. **Add no customers, testimonials, user counts or time saved.** None exist.
4. **Name PubMed and NIH iCite only as data sources.** Never imply that the US National Library of Medicine or NIH endorses the product.
5. **Point contact requests to GitHub Issues:** <https://github.com/datagodzilla/papergraph-lite/issues>, decided on 2026-12-11. The only offer is the free demo, so no prices appear. The selling brand is PubIntelligence, decided on 2026-12-11.

Examples follow Dana, an illustrative clinical data scientist who uses they/them.

## Before Anything Goes Out

Work through the launch checklist at the end of the marketing spec first. It covers placeholders, the trademark and domain check, numbers against the latest test records, status labels, the intended-use line and a clinician's review.
