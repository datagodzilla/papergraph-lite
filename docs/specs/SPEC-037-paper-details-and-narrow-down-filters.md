# SPEC-037: Paper Details and Narrow-Down Filters From the PubMed Record the Site Already Fetches
*Created: 2026-12-19 10:54 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-19: "Approve SPEC-037") |
| Changes | `web/lib/pubmed/parse.ts` and `web/lib/types.ts` (more fields from the same efetch response), a new citation formatter in `web/lib/`, the paper card, the filters sidebar, and their tests. No change to the graph, the checks, the model's input, the allowlist, the content security policy, the privacy notice, the budgets or any threshold |
| Loop | After SPEC-036 (`f8d88c3`). Max asked why the board's year chart, narrow-down boxes and paper details are missing from the live site, and asked for a Playwright check of the live card (2026-12-19). Then: "Draft the spec" |

## Context

SPEC-036 gave the live site the classic design but left the board's new data and new behaviour out of scope. On 2026-12-19 a Playwright run on the live site (LACE example, 12 papers, 1440 px) found these board elements missing from the paper card and sidebar: author line, volume(issue):pages, DOI, the MeSH terms row with major topics, Cite, Copy PMID, the "iCite" source label, the year chart, multi-select study types with counts and "Hide retracted papers". It also found the sample size ("[N] studies"), free full text, sort orders, the Cards/Table toggle and the show/hide toggle missing.

Most of the missing card data is already in the response the site gets. `web/lib/pubmed/client.ts` calls efetch with `retmode=xml`, and the PubMed XML record holds the author list, journal issue (volume, issue), pagination, the DOI (`ELocationID` and `ArticleIdList`) and MeSH headings with their `MajorTopicYN` flags. `web/lib/pubmed/parse.ts` already keeps MeSH names and IDs (`PubmedRecord.mesh`) but uses them only to label the study type, and it doesn't read the major-topic flag. So this spec reads more of the same response and shows it, with no new request.

The filters already work on the papers the site loaded (`applyFilters` in `web/components/results/filters.tsx`, at most `RETMAX = 100`), so the year chart and the counts can come from them too.

## Grilled

| Question | Claude's proposed answer (Max's answer replaces it) |
|---|---|
| Does anything new leave the visitor's browser? | No. The fields come from the efetch response already fetched; no new address, request, or change to the content security policy or the privacy notice. Copy PMID writes only to the visitor's own clipboard |
| Does the model or a check see the new fields? | No. They are display only. The graph's state, the model's prompt and `answer/checks.ts` are unchanged, and a test pins that |
| Will any test be loosened? | No. The study-type filter changes from one choice to several, so the tests that pin the single select are rewritten to pin the new checkboxes, with the same filtering cases plus new ones. Every other test stays as it is |
| Are the counts PubMed's totals? | No, they count the papers the site loaded (up to 100), not every match. The sidebar says so in words, so nobody mistakes them for PubMed's numbers |
| Which citation styles? | AMA, APA and NLM, as on the board, built by code from the parsed fields. A field PubMed doesn't give is left out, never guessed. Proposed alternative if Max prefers a smaller first step: NLM only, PubMed's own style |
| Does showing author names or MeSH terms store or redistribute article content? | No. They are shown from the live response in the visitor's browser, like the title and journal today, and nothing is saved. Test fixtures stay synthetic (SPEC-002 D7) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. MeSH terms only | Smallest step; the data is already parsed | Leaves the rest of the card and the sidebar unlike the board |
| **B. Everything that needs no new request: card details, Cite, Copy PMID, year chart, narrow-down filters, hide retracted** | The card and sidebar match the board wherever the data already arrives; no change to privacy or security | A larger change to the card, the filters and their tests |
| C. B plus free full text, sorts and the Cards/Table toggle | Closest to the board | Free full text isn't confirmed from this response; sorts and the toggle change behaviour other specs pin (SPEC-036 D9) |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Parse more of the same record.** `PubmedRecord` gains `authors` (display names in order, collective names kept), `volume`, `issue`, `pages`, `doi`, and a `major` flag on each MeSH term: true when the descriptor or any of its qualifiers has `MajorTopicYN="Y"`. Missing fields are empty, never invented. No new request is made | The data is in the efetch XML the site already receives |
| D2 | **Display only.** The new fields never enter the graph's state that the model sees, the answer checks or the ranking | The answer's rules (SPEC-023) stay exactly as signed off |
| D3 | **Author line.** Under the title: the first author's name, then "et al." when there are more than one; all names in the title attribute and the Cite panel. No line when PubMed lists no authors | The board's card |
| D4 | **Meta line.** Journal, then `year;volume(issue):pages` with any missing part dropped cleanly, then `PMID` in mono, then `doi: …` in mono as a link to `https://doi.org/<doi>` (a plain link the visitor follows; the page fetches nothing from it). Citations keep "Citations: N" and add "· iCite" | The board's meta line. The link is a navigation, not a request by the page, so the allowlist and policy are unchanged |
| D5 | **MeSH terms row.** At the foot of the card: "MeSH terms" and one chip per term in PubMed's order, major topics in the accent style with an asterisk, and the note "* major topic" when any term is major. The row is left out when the record has no MeSH terms | The board's row; MeSH terms are PubMed's own index terms |
| D6 | **Cite.** A "Cite" button opens a small panel with the paper's citation in AMA, APA and NLM, each with a copy button. Code builds each from D1's fields and leaves out any part PubMed doesn't give | The board's Cite panel |
| D7 | **Copy PMID.** A button that copies the PMID to the clipboard and says "Copied" in a polite live region; if the browser refuses, it says "Copy failed" and the PMID stays visible to select | The board's button, working without the clipboard too |
| D8 | **Results by year.** A small bar chart in the sidebar of the loaded papers' years, labelled "Of the N papers loaded". Bars inside the current From/To range are drawn in the accent; papers with no year are counted in words under the chart. It has a text equivalent for screen readers. It doesn't set filters in this spec | The board's chart, honest about what it counts |
| D9 | **Narrow down: study types.** The single study-type select becomes a group of checkboxes, one per study type among the loaded papers, each with its count. None ticked means all types. Ticking several shows papers of any ticked type | The board's narrow-down box |
| D10 | **Hide retracted papers.** A checkbox in the same box, off by default, so retracted papers show with their badge as today until the visitor hides them | Default keeps today's behaviour |
| D11 | **Clear filters still clears everything**, including D9 and D10, and the answer's "clear filters first" behaviour (`answer-panel.tsx`) still works with the new filters | Behaviour other specs rely on |

## Consequences

- **Gets better:** each card shows who wrote the paper, where it was published, its DOI and its MeSH terms; visitors can cite or copy a paper and narrow the list by several study types or hide retracted papers.
- **Trade-offs accepted:** a larger card; the counts and chart describe only the loaded papers; citation styles built by code may differ in small details from a reference manager's output.
- **Effect on the ship threshold (SPEC-001 §6):** none. No eval re-runs; search, ranking and answers are unchanged.
- **Diagrams to refresh:** none. Architecture Figure 3 may list the new formatter module if it is re-drawn.
- **Rollback:** revert the commit.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | The parser returns authors, volume, issue, pages, DOI and each MeSH term's major flag from a synthetic record, and empty values when a field is missing | `web/tests/pubmed/parse.test.ts` (extended), with the synthetic `tests/fixtures/pubmed_efetch.xml` and `pubmed_edge_cases.xml` (extended) |
| AC2 | The graph state the model sees and the answer checks' inputs are unchanged by the new fields | `web/tests/graph.test.ts` (extended) |
| AC3 | The card shows the author line, the meta line with `vol(issue):pages`, PMID and DOI link, and drops each part cleanly when it's missing | `web/tests/results-components.test.ts` (extended) |
| AC4 | The MeSH row shows one chip per term in order, marks major topics with an asterisk and the note, and is absent when there are no terms | `web/tests/results-components.test.ts` (extended) |
| AC5 | The citation formatter gives the expected AMA, APA and NLM strings for synthetic records with all fields and with missing fields | `web/tests/cite.test.ts` (new) |
| AC6 | Copy PMID writes the PMID and announces "Copied"; when the clipboard refuses, it announces "Copy failed" | `web/tests/results-components.test.ts` (extended) |
| AC7 | The year chart counts the loaded papers by year, highlights the From/To range, reports papers with no year, and has a text equivalent | `web/tests/year-chart.test.ts` (new) |
| AC8 | Filtering by several study types, by hide retracted and by year range combines correctly; none ticked shows all; clear filters resets all of them | `web/tests/results-components.test.ts` and `web/tests/results-pages.test.ts` (filter cases rewritten for checkboxes: the same cases plus new ones) |
| AC9 | In the built site with fixtures, a card shows the MeSH row and the author line, and the sidebar shows the year chart and the study-type checkboxes; no new address is contacted | `web/e2e/results.spec.ts` (extended); `web/e2e/network.spec.ts` and `privacy-requests.spec.ts` (unchanged, must stay green) |
| AC10 | Everything that passes today still passes: unit tests, type check, lint, build checks and browser tests | `npm test`, `npm run typecheck`, `npm run lint`, `npm run build:e2e`, `npm run e2e` |

## For a non-technical reader

Each paper on the site will show its authors, the journal issue and pages, its DOI and PubMed's subject terms, with buttons to cite it or copy its PubMed number. The sidebar gets a small chart of the papers' years and tick boxes to pick several study types or hide retracted papers. All of this comes from what PubMed already sends the page, so nothing new is sent anywhere, and the way the site searches and answers doesn't change.

## What I learned

<Max's words after the build.>

## Out of scope

Each needs its own decision before it is built:

- **Sample size ("[N] studies"):** this is the key study numbers feature, which stays off in this release (SPEC-034 D1, DECISION-M5-STAYS-CLOSED-20261217).
- **Free full text badge and filter:** not confirmed from the efetch response; needs a check of what PubMed gives and, if it needs another request, a privacy and allowlist decision.
- **"Best match", "Most recent" and "Most cited" sort orders**, and the **Cards/Table toggle** (SPEC-036 D9 keeps both views).
- **A show/hide toggle** for the sentences and MeSH row, **clicking a year bar to filter**, and **hover-linking quote chips to cards**.
