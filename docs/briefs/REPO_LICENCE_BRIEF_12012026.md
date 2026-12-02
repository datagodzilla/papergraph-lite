# Decision Brief: Which Licence Should the Repository Use?
*Created: 2026-12-01 19:45 EST*

This brief prepares SPEC-001 open question 3: "What open-source licence should the repository use? Max decides before the first push. PaperGraph has none." It decides nothing. **The licence has to be in place before the first push, and it also exposes a spec gap that blocks the PubMed client task (T-012).**

<!-- toc -->
## Contents

- [The Decision](#the-decision)
- [Recommendation](#recommendation)
- [Evidence](#evidence)
  - [What the repository holds](#what-the-repository-holds)
  - [Dependency licences](#dependency-licences)
  - [Terms the repository licence doesn't cover](#terms-the-repository-licence-doesnt-cover)
  - [A gap in the spec](#a-gap-in-the-spec)
- [Options](#options)
- [Recommended Path](#recommended-path)
- [Open Items](#open-items)
- [Sources](#sources)
- [What Max Decides](#what-max-decides)

<!-- /toc -->

## The Decision

The repository will be public on GitHub and deploys a static Next.js export to GitHub Pages. It is part of Max's portfolio and consulting showcase, so the licence should make the code easy for clinical and enterprise readers to reuse.

Max needs to choose a licence for the code, and a copyright holder line.

## Recommendation

**Use Apache-2.0, with a NOTICE file that holds the NLM attribution and points to NCBI's disclaimer.** MIT is an acceptable, simpler alternative.

Either way, add a README section on data and third-party terms, and raise a decision spec for the NCBI attribution and `tool`/`email` gap before T-012 is built.

## Evidence

### What the repository holds

The repository will contain only material Max can license:

- code, including reused PaperGraph code, which is Max's own unlicensed work
- synthetic PubMed XML fixtures
- questions, PMIDs, ratings and scores written by Max
- no abstracts

The PaperGraph copies in `reference/` stay gitignored and unpublished.

### Dependency licences

These counts come from `web/package-lock.json` on 2026-12-01, for packages in the runtime dependency tree:

| Licence | Packages |
| -- | -- |
| MIT | 278 |
| Apache-2.0 | 24 |
| ISC | 18 |
| BSD-3-Clause | 6 |
| BSD-2-Clause | 4 |
| BlueOak-1.0.0 | 3 |
| 0BSD | 1 |
| MIT-or-CC0 | 1 |

All of these are permissive. Two more items in that tree need a closer look:

- **`@img/sharp-libvips-*` (LGPL-3.0-or-later):** native build-time binaries behind Next.js's image optimiser. The static export (`output: "export"`, `images: { unoptimized: true }`) doesn't ship sharp, and a search of `web/out` found no sharp or libvips files.
- **`caniuse-lite` (CC-BY-4.0):** browser data used at build time.

The devDependencies add MPL-2.0 (25 packages), Python-2.0 (1), and CC0 or MIT-0. These are build and test tools only.

The key packages are all permissive: Next.js and React (MIT), LangGraph.js and LangChain core (MIT), WebLLM planned for M2 (Apache-2.0), and the OHDSI tools HADES, ATLAS and WebAPI (Apache-2.0). **No copyleft code ships, so any permissive licence works.**

> **Note**
> `shadcn`, a command-line tool, sits in `dependencies` rather than `devDependencies`. It's harmless for the static site; move it later.

### Terms the repository licence doesn't cover

The repository licence covers Max's code only. These third-party terms apply alongside it and belong in a README "Data and third-party terms" section:

| Source | Terms that apply |
| -- | -- |
| PubMed records, fetched live | NLM general terms (last reviewed 2019-05-21): attribution "Courtesy of the U.S. National Library of Medicine", no implied endorsement, and a statement that the data may not be current |
| NCBI services | "NCBI's Disclaimer and Copyright notice must be evident to users of your service." "NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may." "Make no more than 3 requests every 1 second." "Use the URL parameter email, and tool for distributed software." |
| iCite citation data | Not yet checked: the licence page needs JavaScript and couldn't be read. Max should look |
| MeSH codes and OMOP `concept_id` values | See [the OMOP file licence brief](OMOP_FILE_LICENCE_BRIEF_12012026.md) |
| WebLLM model weights (M2) | Their own licences. Loaded at runtime from their host, never stored in the repository |

### A gap in the spec

> **Warning**
> SPEC-001 R17 (privacy notice) and R19 (rate limit) don't cover two NCBI requirements. Both affect the PubMed client (T-012, M1) and the M4 privacy and notice gate, so they need a decision spec before T-012 is built.

The two uncovered requirements are:

1. **Notices on the site:** NLM attribution, plus NCBI's disclaimer and copyright notice, shown to visitors.
2. **E-utilities `tool` and `email` parameters:** the site can't carry Max's private email address (a CLAUDE.md rule). The options are to send `tool` only, to use a contact address that exists only for this project, or to register `tool` and `email` with NCBI through its E-utilities support address.

## Options

Each option trades simplicity against reuse terms:

| Licence | Pros | Cons | What changes in the spec |
| -- | -- | -- | -- |
| **Apache-2.0** | Explicit patent grant. A NOTICE file is a natural home for the NLM and NCBI attributions. Matches the OHDSI ecosystem and WebLLM. Enterprise and consulting clients are comfortable with it | Longer text. Changed files must carry a change notice | Closes open question 3. Adds LICENSE and NOTICE |
| **MIT** | Simplest and most common. Matches Next.js and LangGraph | No patent grant, and no NOTICE convention | Closes open question 3. Adds LICENSE; attributions go in the README |
| **BSD-3-Clause** | Like MIT, plus a no-endorsement clause | Rarely chosen for JavaScript apps | Closes open question 3. Adds LICENSE |
| **AGPL-3.0 or GPL-3.0** | Forces derivatives to stay open | Deters clinical and enterprise reuse, which cuts against a consulting showcase | Closes open question 3. Adds LICENSE |
| **No licence** (all rights reserved) | Keeps every right | Code is viewable but not reusable. Odd for an open-source portfolio, and it blocks contributions | Open question 3 answered as "none" |

A separate CC BY 4.0 licence for the docs and specs is optional. One licence for the whole repository is simpler, and this brief recommends that.

## Recommended Path

Follow these steps before the first push:

1. **Max chooses** the licence (Apache-2.0 recommended) and the copyright holder line, either Max or QuantumHelix.ai, written into the files as `<copyright holder: Max decides>` until chosen.
2. Add `LICENSE` and, for Apache-2.0, a `NOTICE` file with the NLM attribution and a pointer to NCBI's disclaimer.
3. Add a README section "Data and third-party terms" covering the table above.
4. Raise a decision spec for the NCBI notices and the `tool`/`email` choice, before T-012 is built.
5. Max runs every git command, including the commit that adds these files. Agents don't run git.

Once these are done, Max's choice can be recorded as the answer to open question 3.

## Open Items

- iCite's data licence is unchecked.
- The NCBI `tool`/`email` choice needs a decision spec.
- The WebLLM model licence is checked when the model is chosen in M2.
- `shadcn` should move to `devDependencies`.

## Sources

These are the sources behind the evidence above:

- [NLM, general Terms and Conditions for data downloads](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html) (last reviewed 2019-05-21)
- [NCBI, Policies and disclaimers](https://www.ncbi.nlm.nih.gov/home/about/policies/)
- [NIH iCite](https://icite.od.nih.gov/)
- [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)
- [MIT License](https://opensource.org/license/mit)
- [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)
- [SPEC-001](../specs/SPEC-001-project.md): R17, R19 and open question 3

## What Max Decides

**Max decides (before the first push):** the licence (Apache-2.0, MIT, BSD-3-Clause, AGPL-3.0 or GPL-3.0, or none), the copyright holder (Max or QuantumHelix.ai), whether docs get a separate CC BY 4.0 licence, and how the site handles NCBI's `tool` and `email` parameters (`tool` only, a project-only address, or registration with NCBI).
