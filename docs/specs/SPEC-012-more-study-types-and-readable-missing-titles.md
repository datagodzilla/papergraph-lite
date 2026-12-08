# SPEC-012: Label observational studies, guidelines and commentary, and show missing English titles plainly
*Created: 2026-12-06 23:57 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-07)**: "accept SPEC-012 as written". The recommended answers in Grilled stand |
| Changes | The study-type tables behind SPEC-001 R6 (`web/lib/evidence/study-type.ts`) and the study-type part of AC7. The record's title field (`web/lib/types.ts`, `web/lib/pubmed/parse.ts`) shown on the cards and in the table (R7) |
| Milestone | M1 (search is live; this is a fix to what visitors see) |

## Context

On the live site, a search for SGLT2 inhibitors and heart failure gave 16 "Not labelled" papers in the top 100.
The study-type rules know five PubMed article types (randomized controlled trial, meta-analysis, systematic
review, clinical trial, review) and five MeSH terms (case-control, cross-sectional, cohort, prospective,
retrospective). Everything else is "Not labelled". Two kinds of paper fall through:

- **Observational studies that have no design MeSH term yet.** PubMed has an "Observational Study" article type,
  but the table doesn't include it. Recent papers often have no MeSH terms because indexing lags publication.
  For Dana, who reviews real-world evidence, observational studies are the papers that matter most.
- **Papers that aren't studies:** guidelines, consensus documents, editorials, comments and letters. "Not
  labelled" hides what they are, and their MeSH terms can wrongly label them: an editorial indexed with
  "Cohort Studies" is currently called a cohort study.

The same page showed a paper titled "[Not Available]." PubMed uses that text when an article has no English
title. The site shows it as the title, which looks like a broken page.

## Grilled

| Question | Answer |
|---|---|
| Should "Observational Study" beat a specific MeSH design such as "Case-Control Studies"? | Accepted as recommended (Max, 2026-12-07): no. The MeSH design is more specific, so it wins, and "Observational study" is the label only when no design term is present (D2) |
| Should guidelines and commentary beat every other rule? | Accepted as recommended (Max, 2026-12-07): yes. A guideline or an editorial isn't a study, whatever its MeSH terms say (D1) |
| Should trial phases ("Clinical Trial, Phase III" and the others) count as "Clinical trial"? | Accepted as recommended (Max, 2026-12-07): yes. The table matches exact names, so a paper typed only "Clinical Trial, Phase III" is "Not labelled" today (D3) |
| Should case reports get a label? | Accepted as recommended (Max, 2026-12-07): not now. Searches for real-world evidence rarely bring them up; add them only if they appear |
| For a missing English title, show the original-language title or a fixed message? | Accepted as recommended (Max, 2026-12-07): the original-language title when PubMed gives one, otherwise a fixed message (D5) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Add the new article types in the order in D1 to D3, and handle the missing title in D4 to D6 (recommended) | More papers get an honest label, editorials stop being mislabelled from MeSH, and the title row stops looking broken | More labels in the filter. One more record field |
| B. Add only "Observational Study" | Smallest change | Guidelines and commentary stay "Not labelled", and editorials can still be labelled from MeSH |
| C. Do nothing, and list both as known limits | No work | Dana's most important study type is the one most often unlabelled |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Check non-study article types first.** "Practice Guideline", "Guideline" and "Consensus Development Conference" give **"Guideline"**. "Editorial", "Comment" and "Letter" give **"Commentary"**. Guideline is checked before Commentary. Source: `article_type` | These aren't studies, so no later rule (including MeSH) should give them a study design |
| D2 | **"Observational Study" gives "Observational study",** checked after the MeSH table and before "Not labelled". Source: `article_type` | Keeps the more specific MeSH design (cohort, case-control, cross-sectional) when one exists, and stops the rest being "Not labelled" |
| D3 | **"Clinical Trial, Phase I", "Phase II", "Phase III" and "Phase IV" give "Clinical trial"**, in the existing article-type table, at the position of "Clinical Trial" | Exact-name matching misses them today |
| D4 | **The existing order and labels don't change otherwise.** Randomized controlled trial, meta-analysis, systematic review, clinical trial and review still come before the MeSH table, and "Not labelled" stays for everything else | Only the tables grow; every current test still holds |
| D5 | **A missing English title is replaced when the record is read.** If `ArticleTitle`, trimmed, is "[Not Available]" with or without the final full stop (any case), the title becomes the article's `VernacularTitle` when it has one, and otherwise **"Title not available in English"** | Visitors see a readable title, and the parser stays the only place that reads PubMed's conventions |
| D6 | **The record says where its title came from:** a new `titleSource` field, `"article"`, `"vernacular"` or `"missing"`. The card and the table show a small note, "Original-language title" or "No English title", when it isn't `"article"` | A visitor can tell an original-language title from an English one |

Before coding D5, check against the current PubMed DTD that `VernacularTitle` sits inside `Article` in efetch XML. If it doesn't, stop and amend this spec.

## Consequences

- **Gets better:** fewer "Not labelled" papers; guidelines and commentary are named; editorials aren't labelled as studies from their MeSH terms; no "[Not Available]." titles.
- **Gets worse / trade-offs accepted:** the study-type filter has up to three more labels. A guideline that's also typed "Systematic Review" is now "Guideline".
- **Effect on the ship threshold (SPEC-001 §6) and the metrics gate (SPEC-010, SPEC-011):** none. Study type isn't used in ranking or in any eval gate. The frozen test set and the blind labels are untouched.
- **Diagrams to refresh:** none.
- **Rollback:** revert the commit. The tables and the title rule are each in one file.

## Acceptance criteria → tests

All fixtures are synthetic: made-up PMIDs and titles, no PubMed text.

| # | Criterion | Test |
|---|---|---|
| AC7a | Article types: "Practice Guideline", "Guideline" and "Consensus Development Conference" give "Guideline"; "Editorial", "Comment" and "Letter" give "Commentary"; each phase type gives "Clinical trial". All with source `article_type` | `web/tests/evidence/metrics.test.ts` (the `studyType` block) |
| AC7b | Order: "Editorial" with MeSH "Cohort Studies" gives "Commentary". "Practice Guideline" with "Systematic Review" gives "Guideline". "Observational Study" with MeSH "Case-Control Studies" gives "Case-control study" (source `mesh`). "Observational Study" alone gives "Observational study" (source `article_type`). "Randomized Controlled Trial" with "Observational Study" gives "Randomized controlled trial" | same file |
| AC7c | Every existing `studyType` case still passes unchanged, including "Not labelled" for "Journal Article" with MeSH "Humans" | same file |
| AC12 | A record whose `ArticleTitle` is "[Not Available]." and whose `VernacularTitle` is set gets that title with `titleSource` "vernacular". Without `VernacularTitle`, it gets "Title not available in English" and "missing". A normal title is unchanged, with "article". "[not available]" without the full stop is also caught | `web/tests/pubmed/parse.test.ts`, with a synthetic record added to `web/tests/fixtures/pubmed_edge_cases.xml` |
| AC13 | The card and the table show "Original-language title" or "No English title" for those records, and nothing extra for a normal title | `web/tests/results-components.test.ts` |

## For a non-technical reader

Each paper in the results gets a label for its kind of study. Many papers were showing "Not labelled",
including observational studies, which matter most for real-world evidence, and guidelines and editorials.
These now get proper labels, and an editorial will no longer be labelled as a study. A few papers have no English
title; they now show the original title, or say plainly that there's no English title, instead of
"[Not Available]."

## What I learned

*For Max to fill in.*

## Out of scope

- Case reports and other article types not listed above (see Grilled).
- Translating titles, or showing the article's language by name.
- Hiding or ranking down non-English or non-study papers. That would change ranking and needs its own spec.
