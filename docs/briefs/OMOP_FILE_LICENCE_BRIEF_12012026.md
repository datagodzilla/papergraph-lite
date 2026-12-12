# Decision Brief: Can the Public Site Ship the MeSH-to-OMOP File?
*Created: 2026-12-01 19:45 EST*

This brief prepares tracker task T-031 (SPEC-001 R11, AC16, §3 and open question 2) for Max's decision in M3. It decides nothing. **Nothing in M1 or M2 depends on the file, so no decision is needed until M3.**

<!-- toc -->
## Contents

- [The Decision](#the-decision)
- [Recommendation](#recommendation)
- [Evidence](#evidence)
  - [What the file would contain](#what-the-file-would-contain)
  - [MeSH terms (licence text)](#mesh-terms-licence-text)
  - [OHDSI and Athena (forum statements, not licence text)](#ohdsi-and-athena-forum-statements-not-licence-text)
  - [Assessment](#assessment)
- [Options](#options)
- [Recommended Path](#recommended-path)
- [Open Items](#open-items)
- [Sources](#sources)
- [What Max Decides](#what-max-decides)

<!-- /toc -->

## The Decision

The MeSH-to-OMOP file maps each MeSH descriptor code to a list of standard `concept_id` values. Per R11 and AC16 it holds whole numbers only and no concept names.

SPEC-001 holds the file back until Max records a licence decision, and §3 notes that Athena's terms haven't been checked. The question is whether the public site may ship it.

## Recommendation

**Keep the file local now (option A), ask OHDSI and SNOMED International in writing now (option C), and choose at M3.** If the written answer is yes, publish the full file. If it's no or still pending, publish the non-SNOMED subset (option B) or stay with A.

Whatever is published carries NLM attribution, the MeSH version and the Athena release date, and implies no endorsement.

## Evidence

### What the file would contain

The counts below come from a local Athena download (vocabulary release dated 2026-08-29, MeSH "2026 Release"). They count only valid "Maps to" rows in `CONCEPT.csv` and `CONCEPT_RELATIONSHIP.csv`:

| Measure | Count |
| -- | -- |
| MeSH concepts | 356,585 |
| MeSH concepts with descriptor-style codes (D…) | 31,130 |
| MeSH concepts with a valid "Maps to" | 14,310 (14,324 rows) |

Most of the remaining MeSH concepts are supplementary concepts. Every mapping target is a standard concept, split by vocabulary as follows:

| Target vocabulary | Rows | Share |
| -- | -- | -- |
| SNOMED | 8,696 | ~61% |
| RxNorm | 5,619 | ~39% |
| OMOP Genomic | 4 | <0.1% |
| HCPCS | 1 | <0.1% |
| RxNorm Extension | 1 | <0.1% |
| Target missing from the concept file | 3 | <0.1% |

So the file would be mostly SNOMED standard `concept_id` values. An ID holds no SNOMED text, but anyone can resolve it to the SNOMED concept through Athena.

In the same download, the VOCABULARY table's reference for both MeSH and SNOMED points to UMLS licensed content.

> **Note**
> The live vocabulary database wasn't queried, because the sandbox blocked the database socket. R11 says Max builds the real file from `vocabulary.concept` and `vocabulary.concept_relationship` as `omop_agent_ro`, so the counts need a re-check at build time.

### MeSH terms (licence text)

NLM's "Terms and Conditions MeSH" page (last reviewed 2018-10-04) sets these conditions:

- No fees or royalties: NLM freely provides MeSH data.
- You must "acknowledge NLM as the source of the data in a clear and conspicuous manner".
- You must not imply NLM endorsement.
- You must either keep the data current, or make clear it may not be current and identify the MeSH version used.
- The page contains no outright ban on redistribution.

**The MeSH side is fine with attribution plus a version statement.**

### OHDSI and Athena (forum statements, not licence text)

No licence text was found that covers `concept_id` values or mappings as such. What follows are statements made on the OHDSI forums:

| Who and when | Forum statement |
| -- | -- |
| Christian Reich, 2017 | "All OMOP and OHDSI artifacts are Open Source and free. The only exceptions are proprietary vocabularies." |
| Christian Reich, 2021 | SNOMED and HemOnc are click-through licences in Athena. |
| Christian Reich, 2022 | Quotes the SNOMED–OHDSI agreement: access "for the sole purpose of, and solely to the extent necessary for use only in OHDSI products…". Use of SNOMED CT extracted from OHDSI products isn't covered; contact SNOMED International. His gloss: you can't take the SNOMED codes out and use them for something else, "Or distribute them further". |
| Christian Reich, Nov 2022 | "Individual concepts can be freely spread even under the standard license. The problem is distribution of large swaths of concepts or the whole thing. That is only allowed in OHDSI-Tools." |
| Christian Reich, same thread | On a public synthetic-data project, said he would "find out what SNOMED thinks". No final answer appears in the thread. |
| Tatiana Skugarevskaya (OHDSI vocabulary team), 2023 | Vocabularies not marked as needing a licence in Athena "are open source as a part of OMOP and OHDSI tools", and "as long as you use them for research with OHDSI and do not extract vocabs and redistribute them, you are good to go." |

The first five rows come from the thread "OMOP licensing information" and the last from "Licensing terms for vocabulary download".

### Assessment

- **The SNOMED part is a grey area.** About 8.7k SNOMED-target IDs are IDs only, but a public file of them is a bulk extract outside OHDSI tools, which is the case the forum warns about.
- The RxNorm part is lower risk: RxNorm comes from NLM and is free.
- This assessment is not legal advice. Get a written answer before publishing SNOMED targets.

## Options

Each option trades demo coverage against licence risk:

| Option | Pros | Cons | What changes in the spec |
| -- | -- | -- | -- |
| **A. Keep the file local** (development builds and Max's own machine; the public site shows MeSH terms without `concept_id` values) | Zero licence risk. R11 stays testable on a synthetic fixture (AC16) | The public demo loses the OMOP feature | A decision spec if R11 is to say the public site omits the file |
| **B. Publish a non-SNOMED subset** (RxNorm and other free targets, ~5.6k rows). SNOMED-target codes show as "not published (licence)", distinct from "unmapped" | Lower risk; part of the OMOP feature ships | Partial coverage | R11 wording, a decision spec and an AC16 test change |
| **C. Ask first** (OHDSI forum, Vocabulary WG and/or SNOMED International); publish the full file only with a written OK | Free; runs in parallel; can unlock full coverage | Timing is uncertain | None until the answer arrives |
| **D. Publish the full file now** on the forum reading | Full coverage immediately | Relies on forum statements; the bulk-extract case the forum warns about | A decision spec. **Not recommended** |

A and C combine cleanly, because A is what R11 already requires until Max decides.

## Recommended Path

Follow these steps, in order:

1. **Now:** stay with A. R11 already holds the file back, so this needs no spec change.
2. **Now:** start C. Post the question to the OHDSI forum or Vocabulary WG, and/or write to SNOMED International, asking for a written answer.
3. **At build time:** Max builds the file from `vocabulary.concept` and `vocabulary.concept_relationship` as `omop_agent_ro`, and re-checks the counts above.
4. **At M3:** publish the full file if C says yes; otherwise choose B or stay with A. Record the choice in a decision spec and update R11 and AC16 if B is chosen.
5. **Whatever ships:** add NLM attribution in the style of "Courtesy of the U.S. National Library of Medicine", the MeSH version (2026 Release), the Athena vocabulary release date (2026-08-29), and no implied endorsement.

Here's a draft of the question for step 2:

```text
We are building a public, open-source literature search demo that uses only
synthetic test data. We would like to publish a small file that maps MeSH
descriptor codes to standard OMOP concept_id values (integers only, no concept
names). About 8,700 of the target IDs are SNOMED standard concepts. Does the
SNOMED-OHDSI agreement allow publishing these IDs outside OHDSI tools? If not,
may we publish the non-SNOMED targets (RxNorm and others)?
```

Once posted, the thread link becomes the evidence for the M3 decision spec.

## Open Items

- Counts come from the download files, not the live vocabulary database.
- No written answer from SNOMED International exists in the forum thread.
- The terms for the 4 OMOP Genomic rows and the 1 HCPCS row haven't been checked individually before inclusion in option B.
- The 3 rows whose targets aren't in the concept file need a rule: drop them or show the code as unmapped.
- What the UMLS reference in the VOCABULARY table implies for MeSH and SNOMED hasn't been checked.

**Addendum, 2026-12-12 (T-031 decided):** Max chose option A, keep the file local, on 2026-12-12 (DECISION-OMOP-FILE-20261212, [SPEC-026](../specs/SPEC-026-omop-file-stays-local.md)). The forum question was never posted, so no written answer exists. The live-database counts come from the M3 Task 7 builder when Max runs it. The rows with missing targets drop out under SPEC-026 D5. The OMOP Genomic, HCPCS and UMLS items stay open and matter only if option B is chosen later.

**Addendum, 2026-12-12 (live counts):** the M3 Task 7 builder ran against the local database on 2026-12-12 (same release). It found 31,110 descriptor codes (the download count above: 31,130) and kept 8,072 descriptors with a valid "Maps to", mapping to 7,978 distinct concept IDs: SNOMED 5,787, RxNorm 2,186, OMOP Genomic 3, HCPCS 1, RxNorm Extension 1. The table above counts all MeSH concepts and rows, so the figures differ by design. Details: RESULT-T032-OMOP-COUNTS-20261212 in `00_PROJECT_TRACKER/decisions.md`.

## Sources

These are the sources behind the evidence above:

- [NLM, Terms and Conditions MeSH](https://www.nlm.nih.gov/databases/download/terms_and_conditions_mesh.html) (last reviewed 2018-10-04)
- [OHDSI forum, "OMOP licensing information"](https://forums.ohdsi.org/t/omop-licensing-information/3147) (forum statements, 2017 to 2022)
- [OHDSI forum, "Licensing terms for vocabulary download"](https://forums.ohdsi.org/t/licensing-terms-for-vocabulary-download/19628) (forum statement, 2023)
- [Athena vocabulary browser](https://athena.ohdsi.org/)
- [SPEC-001](../specs/SPEC-001-project.md): R11, AC16, §3 and open question 2

## What Max Decides

**Max decides (at M3, task T-031):** A (keep local), B (publish the non-SNOMED subset), C then full publication (with a written OK), or D (publish the full file now; not recommended). Separately, Max decides now whether to start C.
