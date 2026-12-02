# OHDSI Forum Question: Publishing a MeSH-to-concept_id File
*Created: 2026-12-01 20:15 EST*

This is option C, "Ask first", in the [OMOP file licence brief](OMOP_FILE_LICENCE_BRIEF_12012026.md). Max posts
it under his own forum account. Once it's posted, record the thread link in the brief's open items. The link
and the answer become the evidence for the M3 decision spec on the OMOP file (T-031).

| Field | Value |
|---|---|
| Status | Draft, not posted |
| Where | [OHDSI forums](https://forums.ohdsi.org/), category Vocabulary Users (or Implementers if that doesn't fit) |
| Thread link | *Add once posted* |

## Before You Post

- **Question 2 adds a new middle option:** publishing only the MeSH codes a search returns. A static site can't
  know those ahead of time, so in practice this means a smaller fixed file. Drop the question if you don't want
  that option on the table.
- **Check the opening for anything you don't want public.** It names no person, company or repository. Add the
  repository link only after the first push.

## Title

Can an open-source project publish a MeSH → standard concept_id mapping file (IDs only, no names)?

## Body

```text
Hi all,

We're building a small open-source literature search tool. It's a static
website that searches PubMed live and tags each article's MeSH terms with
OMOP standard concepts, so a researcher planning an OMOP study can see which
concepts the literature touches. It uses no patient data. The code will be in
a public GitHub repository.

To do the tagging in the browser, we'd like to publish a small lookup file:

  MeSH descriptor code (e.g. D003924) -> standard concept_id (integer)

The file would hold integer concept_id values only: no concept names, no
SNOMED or other source codes, and no synonyms. We'd build it from the
"Maps to" rows in an Athena download (v5, released 2026-08-29).

From that release:
- 14,310 MeSH concepts have a valid "Maps to" (14,324 rows)
- About 8,700 of the targets are SNOMED standard concepts
- About 5,600 are RxNorm, and 6 are other vocabularies (OMOP Genomic, HCPCS,
  RxNorm Extension)

We've read the earlier threads, including "OMOP licensing information"
(https://forums.ohdsi.org/t/omop-licensing-information/3147). We understand
that the SNOMED–OHDSI agreement covers use within OHDSI products, and that
individual concepts are fine to share but large extracts outside OHDSI tools
aren't. We'd like a clear answer before we publish anything:

1. Does publishing SNOMED standard concept_id values (IDs only, no names or
   SNOMED codes) in a non-OHDSI open-source project fall under the SNOMED
   restriction?
2. If it does, is a file of about 8,700 such IDs a "large swath", or would a
   smaller file (for example, only the MeSH codes a search actually returns)
   be acceptable?
3. If SNOMED targets can't be published, may we publish the non-SNOMED subset
   (RxNorm and the others), with SNOMED-target codes shown as "not published"?
4. Is there attribution wording the vocabulary team would like us to use for
   OMOP concept_id values?

Until we hear back, the file stays local and unpublished, and the public site
shows MeSH terms without concept IDs. We'll also credit NLM for the MeSH data
and state the MeSH version, as NLM's terms require.

Thanks for any guidance, and happy to share more detail.
```
