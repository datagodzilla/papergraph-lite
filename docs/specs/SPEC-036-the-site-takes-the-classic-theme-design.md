# SPEC-036: The Site Takes the Classic Theme Design, in Light and Dark
*Created: 2026-12-18 07:38 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-18: "Approve SPEC-036") |
| Changes | The look and layout of `web/` only: `app/globals.css`, `app/layout.tsx`, `app/page.tsx` and the components that draw the page. No change to the graph, the checks, the allowlist, the content security policy, the budgets or any threshold |
| Loop | After the design canvas "PaperGraph Lite portal redesign", board "Classic · light and dark themes": "apply this design to the live site in web" |

## Context

The live site uses shadcn's neutral grey tokens, system fonts and one sun/moon icon button for the theme. On the design canvas Max chose the classic layout with the Arclight template's palette (warm stone greys, a sky-blue accent) and a labelled Light/Dark switch. Asked how far to go, Max chose **the full redesign now**, **Geist bundled with the site** and **the labelled switch** (answers to Claude's questions, 2026-12-18).

The board is a mock-up with sample data. Some of its parts need data the site doesn't fetch (authors, DOI, volume and pages, free full text, MeSH major topics, sample size) or change what the page does (new sort orders, a Cards/Table toggle that hides the table). This spec ports the look and layout of every part that the site can fill from what it already has, and lists the rest as later work.

## Grilled

| Question | Claude's proposed answer (Max's answer replaces it) |
|---|---|
| Does a re-design need a decision spec? | The project's list (model, data, tool, guardrail, budget, deploy target) doesn't name the look. One is written anyway because a new dependency (Geist) ships and many components change |
| Will any test be loosened? | No. Every visible text, role, label and test ID the tests read stays. A test changes only where it pins a class name or layout the design replaces, and then it pins the new design instead |
| Does the font add an outside request? | No. The `geist` package is served from the site itself (`font-src 'self'`, which the policy already allows) |
| What about the uncommitted edit in `results-screen.tsx` (the PubMed query starts closed)? | It is kept as it is and restyled. It goes into the same commit only if Max wants it to |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Colours and logo only | Small, safe | Not what Max asked for |
| **B. Look and layout of every part the site can fill now; new features later** | The page matches the board; behaviour, tests and data stay as they are | The board's new features (sorts, cite panel, MeSH chips and others) wait for their own decisions |
| C. Everything on the board, new features included | One step | New data and new behaviour without their own specs and tests; much larger change |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Palette.** The board's tokens go into `globals.css` for `:root` (light) and `.dark`: page `#F5F4F1` / `#0A0A09`, cards `#FFFFFF` / `#151514`, sunken `#EFEDE8` / `#232321`, border `#E9E7E2` / `#272725`, text `#0C0C0D` / `#F6F5F2`, muted text `#65645F` / `#A4A29C`, primary button `#1F6FEA` with white text / `#5C9DFF` with `#0A0A09` text, plus accent ink and soft tints, highlight, and ok, warn and danger pairs. Study types get quiet tints: systematic review and meta-analysis rose, cohort and case-control jade, randomised trial ember, anything else graphite. Only the sky accent ships; the board's accent setting does not | The board's contrast check passed for every pair in both themes |
| D2 | **Font.** Geist and Geist Mono from the `geist` npm package (an exact version, pinned when installed), loaded with `next/font`, so the files ship with the site | Max chose to bundle Geist; no outside request |
| D3 | **Theme switch.** A labelled group "Colour theme" with two buttons, Light and Dark, each with `aria-pressed`, in the header. It starts from the visitor's system setting, as today | Max chose the labelled switch |
| D4 | **Header and hero.** Header: the new logo (a dark tile with three linked dots, one in the accent), the site name as the page's `h1` "PaperGraph Lite", a tagline chip, links "How it works" (the pipeline strip), "Privacy" (the privacy notice) and "Eval scores" (`/admin/`), and the switch. Hero band: a large lead line, the question box and the Search PubMed button side by side, example questions as chips, and the privacy notice with its warning icon | Matches the board; the `h1` name, labels and button names the tests use stay |
| D5 | **How it works strip.** A row of the search's steps (question, PubMed query, abstracts, sentences ranked, citation counts) whose ticks follow the search: waiting, running, done. It reads only the page's own search state | The board's pipeline strip, with no new data |
| D6 | **Three columns on wide screens.** At `xl` and wider: filters on the left, results in the middle, the short answer on the right (sticky). Narrower: one column with the answer above the results, as today | The board's layout, without hiding anything on phones |
| D7 | **Filters, pager, ranking switch and the PubMed query box** keep their behaviour and are restyled as the board's sidebar cards and controls | Behaviour is pinned by tests and other specs |
| D8 | **Paper cards.** A rank tile, the title, tinted study-type badge, "Retracted" and "Quoted in the answer" badges, a meta line (journal, year, PMID in mono, citations with a small bar scaled to this page's most-cited paper) and the "PubMed {PMID}" link styled as a button. Sentences show as tinted rows with their sentence ID and abstract section. Every section the card has today stays visible; the full abstract stays folded | The board's card, filled only with data the record has |
| D9 | **The table stays above the cards**, restyled as the board's table. There is no Cards/Table toggle | The tests read table rows and cards together; hiding either would change behaviour |
| D10 | **Short answer panel.** Dark in both themes, with the heading "Short answer" and a "Quotes only" tag. Quotes show as quote cards and citations as mono chips. Every text it shows today, its behaviour and its checks stay as they are | The board's panel; SPEC-023's rules are unchanged |
| D11 | **Why trust it.** A small card under the answer with three true statements (each quote cites a sentence ID from the same search; an answer that fails a check is held back; no accounts, keys or server) and the existing link "Eval scores and deploys" | The board's card; each statement is already a project rule |

## Consequences

- **Gets better:** the site matches the chosen design in both themes, with one typeface and a clear theme switch.
- **Trade-offs accepted:** one new dependency (`geist`); a larger diff in the page components; screenshots in docs and marketing go out of date.
- **Effect on the ship threshold (SPEC-001 §6):** none. No eval re-runs; nothing in the graph, the checks or the ranking changes.
- **Diagrams to refresh:** none.
- **Rollback:** revert the commit.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `globals.css` holds the D1 values for light and dark, and the study-type tint for each label | `web/tests/theme.test.ts` |
| AC2 | The switch shows Light and Dark buttons, marks the current one with `aria-pressed`, and choosing one sets the theme | `web/tests/theme.test.ts` |
| AC3 | The layout uses Geist from the site itself; the built page makes no font request to another address | `web/tests/theme.test.ts`; `web/e2e/network.spec.ts` (unchanged, must stay green) |
| AC4 | The header shows the name as `h1`, the three links and the switch; the hero holds the question box, the button, the example chips and the privacy notice | `web/e2e/static.spec.ts` (extended) |
| AC5 | The strip's steps follow the search: all waiting before a search, running while it runs, done after | `web/tests/run-strip.test.ts` |
| AC6 | Cards show the tinted study-type badge, the sentence ID chips and the citation bar; all of today's sections remain | `web/tests/results-components.test.ts` (extended) |
| AC7 | The answer panel carries the dark scope and the "Short answer" heading; all its current tests pass unchanged | `web/tests/answer-panel.test.ts` (extended) |
| AC8 | Text contrast is at least 4.5:1 for the main pairs in both themes | `web/tests/theme.test.ts` |
| AC9 | Everything that passes today still passes: unit tests, type check, lint, build checks and the browser tests | `npm test`, `npm run typecheck`, `npm run lint`, `npm run build:e2e`, `npm run e2e` |

## For a non-technical reader

The website gets the new look chosen on the design canvas: calmer warm greys, one blue accent and a clear Light/Dark switch, with the same layout as the design. Nothing about how it searches, ranks or checks answers changes, and nothing new is sent anywhere. Some features drawn in the design need extra data from PubMed and will be decided one by one later.

## What I learned

<Max's words after the build.>

## Out of scope

Each needs its own decision before it is built:

- **New data from PubMed:** author line, DOI, volume and pages, free full text badge and filter, MeSH chips with major topics, sample size column.
- **New behaviour:** "Most recent" and "Most cited" sort orders, multi-select study types with counts, the year histogram, "Hide retracted papers", the Cite panel (AMA, APA, NLM) and Copy PMID, the Cards/Table toggle, hover-linking quote chips to cards, the accent setting.
- **Elsewhere:** marketing pages and screenshots, the admin page's own colours beyond what the shared tokens change.
