# SPEC-004: Send NCBI a tool name and no email, and show NLM's data notice on every page
*Created: 2026-12-01 19:58 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-01)**. Max chose the tool-only option (A), then accepted the spec as written (ACCEPT-SPEC-004-20261201) |
| Changes | SPEC-001 §1 (adds R25), §3, §7 and §8 (adds AC19 to AC21); the M0 and M1 plan, Tasks 6 and 10; `web/lib/config.ts` |
| Milestone | M1, before plan Task 6 (T-012) |

## Context

SPEC-001 R17 (privacy notice) and R19 (at most 3 requests a second, one retry after a 429) don't cover two
NCBI and NLM rules. This spec closes that gap, found in `docs/briefs/REPO_LICENCE_BRIEF_12012026.md`.

1. NCBI's [Website and Data Usage Policies](https://www.ncbi.nlm.nih.gov/home/about/policies/) say:
   - "Use the URL parameter email, and tool for distributed software, so that we can track your project and
     contact you if there is a problem."
   - "NCBI's Disclaimer and Copyright notice must be evident to users of your service."
   - "NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may."
2. NLM's [terms for its data](https://www.nlm.nih.gov/databases/download/terms_and_conditions.html) (last
   reviewed 2019-05-21) ask the site to:
   - include "Courtesy of the U.S. National Library of Medicine" in a clear and conspicuous manner
   - not imply NLM endorsement
   - either keep the data current or say it may not be.
3. The project rules forbid a private email address in this public repository, so the email parameter needs a
   decision.
4. NCBI's E-utilities guide (NBK25497) couldn't be read on 2026-12-01, because it served a bot check. The
   quotes above come from the policies page.

## Grilled (`/grillme`)

Max accepted the spec as written on 2026-12-01, which settles each question as proposed:

| Question | My answer |
|---|---|
| If NCBI blocks a visitor's IP address, it restores access only for registered tool and email values. Do you accept that there's no fast path back? | Yes, accepted as proposed. D6 covers the way back |
| Should the notice sit in a footer on every page (proposed), or only next to the results? | A footer on every page, as proposed (D2) |
| Is the tool name `papergraph-lite` right? | Yes, as proposed (D1) |

## Options considered

Four ways to handle the `email` and `tool` parameters:

| Option | Pros | Cons |
|---|---|---|
| **A. Tool only** (chosen by Max) | No contact detail in the code or site, and nothing to maintain | NCBI can't reach the project, and a blocked IP has no registered path back |
| B. A project-only contact address | Meets NCBI's guidance in full | A new mailbox to create and watch, and it's public in the built site |
| C. Register tool and email with NCBI | Gives a path back after a block | Needs B's address too, and an email to NCBI |
| D. Neither parameter | Simplest | Ignores NCBI's guidance, and NCBI can't tell the requests apart |

## Decisions

Max chose the approach in D1 and accepted the rest with the spec on 2026-12-01:

| # | Decision | Why |
|---|---|---|
| D1 | **Tool name only.** Every E-utilities request sends `tool=papergraph-lite` and never an `email` or `api_key` parameter. The value is a constant, `NCBI_TOOL`, in `web/lib/config.ts`, and changes only by decision spec | Meets the tool half of NCBI's guidance with no personal data. SPEC-001 already has no keys on the site |
| D2 | **A data notice in a site footer on every page,** including `/admin`. It says: "PubMed data courtesy of the U.S. National Library of Medicine"; a link to NCBI's Website and Data Usage Policies, labelled as its disclaimer and copyright notice; "NLM and NCBI don't endorse this site"; and "Records are fetched live from PubMed when you search. Abstracts may be under copyright held by their publishers or authors." It's its own component, `web/components/data-notice.tsx`, separate from the privacy notice in plan Task 10 | Puts NCBI's notice where every visitor sees it. Fetching live meets NLM's currency clause, and the text says so |
| D3 | **The footer link is a plain link** (navigation), not a fetch. So `ALLOWED_ORIGINS` and the content security policy don't change, and AC2 still holds | Keeps the network allowlist as it is |
| D4 | **Add requirement R25** to SPEC-001 §1's requirements table: "**NCBI etiquette and notices.** Requests name the tool and carry no contact details or keys. Every page shows NLM's attribution and links NCBI's disclaimer and copyright notice." | Makes the rule testable alongside R17 and R19 |
| D5 | **No new task.** Plan Task 6 (T-012) adds D1 and AC19. Plan Task 10 (T-015) adds the footer and AC21. AC20 is checked on the build | These tasks already own the client and the notices |
| D6 | **A way back later.** If NCBI contacts the project or blocks access, a new decision spec chooses option B or C | Keeps the way back open without adding an address now |

## Consequences

- **Gets better:**
  - The site follows NCBI's notice rule and the tool half of its parameter guidance.
  - No personal data is in the repository or the site.
- **Gets worse / trade-offs accepted:**
  - NCBI can't contact the project.
  - A blocked visitor IP has no registered path back. The risk is low, because each browser uses its own IP
    and R19 holds it to 3 requests a second.
- **Effect on the ship threshold (SPEC-001 §6):** no score changes. AC19 to AC21 join the tests that must
  pass before release. At M4, the gate check that "the privacy notice matches the site's real requests" also
  covers the `tool` parameter.
- **Diagrams to refresh (`/archify`):** none.
- **Rollback:** a new decision spec removes the `tool` parameter and the footer, and reverts R25 and AC19 to
  AC21.

## Acceptance criteria → tests

These use SPEC-001's numbering, and paths start from `web/`:

| # | Criterion | Test |
|---|---|---|
| AC19 (R25) | Every E-utilities URL the client builds (esearch and efetch) has `tool=papergraph-lite`, and none has `email` or `api_key` | `tests/pubmed/client.test.ts` |
| AC20 (R25) | The built site in `out/` contains no email address | `tests/allowlist.test.ts`, alongside the AC2 key scan |
| AC21 (R25) | Every page, including `/admin`, shows the attribution text and a link to NCBI's policies page. Following the link makes no fetch from the page | `e2e/notice.spec.ts` |

## For a non-technical reader

The site asks PubMed for papers. The National Library of Medicine, which runs PubMed, asks apps to say who
they are and to show its notice. The site now names itself in every request but leaves out a contact email,
so no personal details are published. Every page also credits the National Library of Medicine and links its
disclaimer. The cost: if PubMed's owner ever blocks a visitor, there's no quick way to ask for access back,
and we'd add a contact route then.

## What I learned

*For Max to fill in.*

## Out of scope

- iCite's attribution terms. Its licence page couldn't be read on 2026-12-01, and it's still an open item in
  the repository licence brief.
- The MeSH version statement for the OMOP file. See `docs/briefs/OMOP_FILE_LICENCE_BRIEF_12012026.md` (M3).
- The repository licence and the NOTICE file. The repository licence brief covers them, and they're decided
  before the first push.
- Registering with NCBI (options B and C), by a later spec under D6.
