# SPEC-026: The MeSH-to-OMOP File Stays Local
*Created: 2026-12-12 13:43 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-12)**: "A: keep it local" (DECISION-OMOP-FILE-20261212) |
| Changes | SPEC-001 R11 (settles "the file isn't published until Max records a licence decision": it isn't published), §3 and open question 2. M3 plan Task 8 (skipped) |
| Milestone | M3 (T-031) |
| Brief | [OMOP_FILE_LICENCE_BRIEF_12012026.md](../briefs/OMOP_FILE_LICENCE_BRIEF_12012026.md) |

## Context

R11 asks for a small file that maps MeSH descriptor codes to standard OMOP `concept_id` values, and holds it back until Max records a licence decision. The licence brief found the MeSH side fine with attribution, but about 61% of the mapping rows (8,696 of 14,324 in the 2026-08-29 Athena download) point to SNOMED concepts. Publishing those in bulk outside OHDSI tools is the case OHDSI's forum statements warn about, and no written answer from OHDSI or SNOMED International exists: the forum question (`docs/briefs/OHDSI_FORUM_QUESTION_12012026.md`) was never posted. The site has no OMOP feature yet, so keeping the file local costs the public demo nothing it has today.

## Grilled

| Question | Max's answer |
|---|---|
| Has OHDSI or SNOMED International answered in writing? | "No answer / not posted" |
| What may the public site do with the file? | "A: keep it local" |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Keep the file local | No licence risk; no new site work in M3; AC16 is still tested on a synthetic fixture | The public demo has no OMOP feature |
| B. Publish the non-SNOMED subset (about 5.6k rows) | Part of the feature ships at lower risk | Changes to R11 and AC16, a new site feature, and unchecked terms for the few OMOP Genomic and HCPCS rows |
| Full file | Full coverage | Only valid with a written OK, which doesn't exist |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Option A.** `scripts/build_mesh_omop.py` (M3 Task 7) writes the file only to `data/local/mesh_omop.json`. `/data/local/` is gitignored. The file is never committed, never copied into `web/public/`, and never deployed | No written OK for the SNOMED targets; the brief's recommended path when the answer is missing |
| D2 | **No site feature.** M3 Task 8 (OMOP IDs on cards) is skipped. Nothing in `web/` reads the file | Task 8 runs only if SPEC-026 publishes a file |
| D3 | **The full mapping, locally.** The local build doesn't use `--exclude-vocabulary SNOMED`; the flag stays available for experiments. Max builds it as `omop_agent_ro` from `vocabulary.concept` and `vocabulary.concept_relationship`, and the builder prints aggregate counts only | A local file for Max's own use is inside the Athena click-through terms. The counts re-check the brief's download figures against the live database |
| D4 | **Attribution in the file anyway.** `meta.attribution` reads exactly: `MeSH descriptor codes courtesy of the U.S. National Library of Medicine (NLM), MeSH {mesh_version}. Concept IDs from the OHDSI Standardized Vocabularies, Athena release {vocabulary_version}. Neither NLM nor OHDSI endorses this file. The data may not be current.` The two versions are read from the vocabulary database at build time (`fetch_versions`), never typed in | NLM's MeSH terms require clear attribution, a version and no implied endorsement. Putting it in the file now means a later publishing decision starts from a compliant file |
| D5 | **Targets that don't resolve are left out.** A `Maps to` row counts only when its target exists with `standard_concept = 'S'` and both concepts are valid, so the brief's 3 rows with missing targets drop out, and a code left with no target is unmapped | Settles the brief's open item on those rows without a special case |

## Consequences

- **Gets better:** no licence risk, and T-031 is closed without waiting on an answer that may never come.
- **Gets worse / trade-offs accepted:** the public site shows MeSH terms without OMOP concept IDs, so the OMOP part of the story is shown only through the builder, its tests and the local file.
- **Effect on the ship threshold (SPEC-001 §6):** none. AC16 is tested on a synthetic fixture (`tests/test_mesh_omop.py`).
- **Diagrams to refresh:** none; the site's flow doesn't change.
- **Rollback / reopening:** a written OK from OHDSI or SNOMED International, or a choice of option B, needs a new decision spec, then Task 8.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `/data/local/` is in the repository's `.gitignore`, and the builder's default output is under it | `tests/test_mesh_omop.py` (M3 Task 7) |
| AC2 | `meta.attribution` is the D4 text with the versions from `fetch_versions` filled in, and contains no placeholder | `tests/test_mesh_omop.py` (M3 Task 7) |
| AC3 | The file holds whole-number IDs and no concept names, and unmapped codes stay unmapped (SPEC-001 AC16) | `tests/test_mesh_omop.py` (M3 Task 7) |

## For a Non-Technical Reader

We built a small file that links PubMed's subject codes to the standard codes used in OHDSI studies, but we won't publish it. Most of its links point to SNOMED, a licensed vocabulary, and we have no written permission to share those links in bulk. So the file stays on the developer's machine, and the public site works as it does today. If permission arrives, we can decide again.

## What I Learned

*(Max writes this.)*

## Out of Scope

- **Posting the forum question:** still optional (`docs/briefs/OHDSI_FORUM_QUESTION_12012026.md`); an answer would reopen this decision.
- **Option B and a site feature for OMOP IDs:** a later decision spec, then M3 plan Task 8 or a later milestone.
