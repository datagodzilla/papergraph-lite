# SPEC-005: Give each PubMed and iCite request a time limit, and wait before the one retry
*Created: 2026-12-01 20:52 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-01)**. Max asked for this spec ("spec it before Task 9"), chose 15 s, 1 s and no automatic retry, and accepted it (ACCEPT-SPEC-005-20261201) |
| Changes | SPEC-001 §5 Budgets (adds `REQUEST_TIMEOUT_S` and `RETRY_BACKOFF_MS`), the behaviour behind R19 and R20, §8 (adds AC22 to AC25), plan Task 6 (a follow-up to the built client) and Task 9 (iCite), and `web/lib/config.ts` |
| Milestone | M1, before plan Task 9 (T-014) |

## Context

The PubMed client can wait forever, and its one retry comes too soon. Both need new budgets, and budgets
change only by decision spec (SPEC-001 §5).

1. The client built in plan Task 6 (`web/lib/pubmed/client.ts`):
   - keeps to 3 requests a second, retries once after a 429, and lets the caller cancel through an
     `AbortSignal`
   - has no time limit of its own. A reply that never arrives leaves the results screen waiting with no error
     and no retry button, against R20: "If PubMed fails, the page says so and offers a retry"
   - waits only the normal spacing, about 334 ms, before the retry after a 429.

   The Task 6 review deferred this as a minor: "no request timeout and no Retry-After handling".
2. A live check of one E-utilities response on 2026-12-01:
   - NCBI sends `access-control-allow-origin: *` and
     `access-control-expose-headers: X-RateLimit-Limit,X-RateLimit-Remaining`. It doesn't expose `Retry-After`.
   - Browsers let a page read only the response headers the server exposes, so the site can't obey a
     `Retry-After` header even if NCBI sends one.
   - The limit header read 3.
3. SPEC-001 K2: fetching 100 records took 0.7 s (2.0 MB).

## Grilled (`/grillme`)

Max answered these on 2026-12-01:

| Question | My answer |
|---|---|
| Is 15 s per request right? K2's fetch took 0.7 s, so 15 s is about 20 times that, which allows for slow connections. Options: 10 s, 15 s or 30 s | 15 s (D1) |
| Should the wait before the one retry be a full second, one whole rate window, or keep the 334 ms spacing? | 1 s, one full rate window (D2) |
| Should a timed-out request be retried automatically, or only by the visitor pressing retry (proposed)? | No automatic retry; the visitor presses retry (D3) |

## Options considered

Four ways to handle a request that never answers and a retry that comes too soon:

| Option | Pros | Cons |
|---|---|---|
| **A. A time limit on each request plus a fixed wait before the one retry after a 429** (proposed) | A stuck request ends in the R20 message and retry button, and the retry respects NCBI's one-second window | Two new budgets, and on a very slow connection a large fetch could time out |
| B. A time limit only | Smaller | The immediate retry after a 429 likely hits the same window and fails again |
| C. Read `Retry-After` | None | Not possible: the header isn't exposed to browsers (Context 2) |
| D. Do nothing | None | A stuck request hangs the page, against R20 |

## Decisions

Max chose the values in D1 to D3 and accepted the rest with the spec on 2026-12-01:

| # | Decision | Why |
|---|---|---|
| D1 | **Time limit.** A new budget, `REQUEST_TIMEOUT_S = 15`, in `web/lib/config.ts`. Every request to PubMed (esearch and efetch) and to iCite is cancelled after this many seconds | Ends a stuck request, so R20 can show its message and retry |
| D2 | **Wait before the retry.** A new budget, `RETRY_BACKOFF_MS = 1000`. After a 429, the client waits this long, then makes its one retry. R19 is unchanged: still one retry | NCBI counts requests per second, so waiting one full window gives the retry a fair chance |
| D3 | **No automatic retry on a timeout.** A timeout becomes `PubmedUnavailableError`, so the page says PubMed didn't answer and offers the visitor's retry (R20) | Adds no extra load on NCBI, and the visitor decides |
| D4 | **Cancelling still works.** The caller's `AbortSignal` and the time limit are combined. A visitor's cancel stays a cancel (`AbortError`), never shown as "PubMed unavailable" | Keeps the client's current contract and its tests |
| D5 | **iCite gets the same time limit.** When it fires, citation counts show "Not available" and the results stay (R20, AC8) | One rule for every outside request |
| D6 | **Where it's built.** A small follow-up to plan Task 6 for the client (D1 to D4), plus D5 inside Task 9, before the results screen is finished. No new tracker task | Task 6 owns the client, and Task 9 owns iCite |

## Consequences

- **Gets better:** a stuck request now ends in a clear message and a retry button, and the retry after a 429
  is more likely to succeed.
- **Gets worse / trade-offs accepted:**
  - Two more budgets.
  - A very slow connection may hit the limit on a large fetch and see the retry message.
  - Each 429 retry now takes about 1 s longer.
- **Effect on the ship threshold (SPEC-001 §6):** no threshold changes. A search that times out counts as a
  failed search in `score:search`, as any failed search already does. AC22 to AC25 join the tests that must
  pass.
- **Diagrams to refresh (`/archify`):** none.
- **Rollback:** a new decision spec removes the two budgets, and the client goes back to its Task 6 behaviour.

## Acceptance criteria → tests

These use SPEC-001's numbering after SPEC-004's AC21, and paths start from `web/`:

| # | Criterion | Test |
|---|---|---|
| AC22 (R20) | A PubMed request with no reply ends after `REQUEST_TIMEOUT_S` with `PubmedUnavailableError`, and isn't retried automatically | `tests/pubmed/client.test.ts` (with fake timers) |
| AC23 (R19) | After a 429, the one retry starts no sooner than `RETRY_BACKOFF_MS` later, and a second 429 gives `PubmedUnavailableError` | `tests/pubmed/client.test.ts` |
| AC24 (R20) | A caller's cancel during a request or a wait gives `AbortError`, never `PubmedUnavailableError` | `tests/pubmed/client.test.ts` |
| AC25 (R20) | An iCite request with no reply ends after `REQUEST_TIMEOUT_S`, counts show "Not available", and results stay | `tests/icite.test.ts` |

## For a non-technical reader

If PubMed or the citation service doesn't answer, the page could wait forever. Now each request has a time
limit, and when it runs out the page says the service didn't answer and offers a retry button. When PubMed
says it's too busy, the site waits a second before trying once more. The cost is a slightly longer wait in
those rare cases.

## What I learned

*For Max to fill in.*

## Out of scope

- Timeouts for loading the answer model, which `ANSWER_TIMEOUT_S` covers (M2).
- An NCBI API key: the site has no keys (SPEC-001 and SPEC-004 D1).
- Showing the remaining-requests header to visitors.
- Rate limits shared by visitors on one network (SPEC-001 risks).
