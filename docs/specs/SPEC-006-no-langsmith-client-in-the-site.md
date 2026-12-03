# SPEC-006: Ship LangGraph without LangSmith's client, and scan the site for real keys
*Created: 2026-12-01 21:01 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-01)**. Max chose option A ("Strip client, keys-only scan") and kept eval traces in LangSmith's own web UI, with no local trace page |
| Changes | SPEC-001 AC2's text scan (§8); plan Task 9 (bundler settings and `web/e2e/network.spec.ts`); controller ruling R2 |
| Milestone | M1, before plan Task 9 (T-014) |

## Context

Plan Task 9 runs SPEC-002 D3's LangGraph.js graph in the visitor's browser. A test build in a throwaway
copy of `web/` (2026-12-01, webpack, one page importing `StateGraph` from `@langchain/langgraph/web`)
showed two things:

- LangChain bundles LangSmith's tracing client, so the text `LANGSMITH` appears in 2 built files.
- The files contained none of `NCBI_API_KEY`, `lsv2_`, `localhost:11434` or any email address.

AC2's scan, as written, fails on `LANGSMITH`. Those are setting names such as `LANGSMITH_API_KEY`, not key
values. The client only turns on when such a setting exists, and the static site has none. Its content
security policy also blocks LangSmith's address.

A second test build aliased the `langsmith` package to nothing in webpack. That removed the client: the
text `LANGCHAIN_BASE_URL`, read by LangSmith's `Client` constructor, went from 1 file to 0. But
`@langchain/core`'s own tracing switch still names `LANGSMITH_TRACING_V2`, `LANGSMITH_API_KEY` and others
in 1 file, and LangGraph can't run without `@langchain/core`.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Leave out LangSmith's client, and scan for real keys** | No tracing client reaches visitors. AC2 still catches real keys | Two bundler settings to keep. Setting names inside `@langchain/core` stay |
| B. Scan for real keys only | Simplest | An unused tracing client ships to every visitor |
| C. Replace LangGraph in the browser with a hand-written pipeline | AC2 unchanged, smaller bundle | Reverses SPEC-002 D3 and the OHDSI one-graph rule, and loses a learning goal |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Leave out the `langsmith` package from the site's bundle,** for both bundlers. In webpack, alias `langsmith` to `false`. In Turbopack, use `turbopack.resolveAlias` to point it at an empty stub module in `web/lib/`. Applies to the static export only. Evals keep using LangSmith outside the site (SPEC-002 D6) | Visitors receive no tracing client |
| D2 | **AC2's text scan looks for key values and our own key names, not LangChain's setting names.** The scan in `web/e2e/network.spec.ts` keeps `NCBI_API_KEY`, `lsv2_` and `localhost:11434`, and the AC20 email check. It drops the bare `LANGSMITH` text, and adds `LANGCHAIN_BASE_URL` as the marker that LangSmith's client has been bundled | The test checks for leaked keys and a bundled tracing client, which are the real risks, rather than names inside a library |
| D3 | **Graph code never turns tracing on.** No code in `web/` sets `LANGSMITH_*` or `LANGCHAIN_*` values, passes callbacks or tracers, or reads tracing settings. Task 9's unit test already requires "No tracing code is used" | Keeps R17 ("no ... visitor tracing") true |
| D4 | **If LangGraph fails to run with the client left out** (a runtime error in the browser tests, or in the unit tests of `runSearch`), Task 9 stops and reports to Max, with no workaround | The second test build checked the build, not the running page |
| D5 | **Eval traces are viewed in LangSmith's own web UI** (SPEC-001 R24, SPEC-002 D6). There's no local trace page | Max's choice, 2026-12-01 |

## Consequences

- **Gets better:** no tracing client in the public site. AC2 checks for real leaks instead of setting names.
- **Gets worse:** two bundler settings to keep in step. The Turbopack setting runs only outside the sandbox,
  so CI and Max's runs prove it. `@langchain/core`'s setting names stay in one built file.
- **Ship threshold:** no effect.
- **Rollback:** remove the two aliases and the marker check. That gives option B.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC2 (amended) | The built site holds no `NCBI_API_KEY`, `lsv2_`, `localhost:11434` or email address, and no `LANGCHAIN_BASE_URL` (LangSmith's client). A request to any other address is blocked | `web/e2e/network.spec.ts` (with `tests/allowlist.test.ts` unchanged) |
| AC26 | `runSearch` builds and runs its `StateGraph` with LangSmith's client left out, in both unit tests and the browser tests | `web/tests/graph.test.ts`, `web/e2e/results.spec.ts` |

## For a non-technical reader

The site uses a small workflow library in the visitor's browser. That library normally brings a tool for
recording runs to an outside service. We leave that tool out of the public site, so nothing that could
send records ships to visitors. Test runs are still recorded for Max in that service's own web page.

## What I learned

*For Max to fill in.*

## Out of scope

A local trace viewer, which Max declined on 2026-12-01. Changing `@langchain/core` itself.

## Amendment, 2026-12-01: option B (Max)

D4 fired during plan Task 9. With `langsmith` and its subpaths replaced by an empty module, `runSearch`
throws `TypeError: isTraceableFunction is not a function`, because `@langchain/core` calls LangSmith helpers
on every node even with tracing off. Max then chose **"Keep Langsmith"** (option B) over a no-op stub.
This amendment replaces D1 and D2, and changes AC2 and AC26:

| # | Decision |
|---|---|
| D1 (withdrawn) | **No bundler alias and no stub.** The `langsmith` package ships in the site's bundle as LangChain brings it. It never runs: the site sets no key or tracing setting (D3), and the content security policy blocks LangSmith's address |
| D2 (amended) | **AC2's text scan looks for real keys only.** `web/e2e/network.spec.ts` keeps `NCBI_API_KEY`, `lsv2_` and `localhost:11434` and the AC20 email check, and drops the bare `LANGSMITH` text. There's no `LANGCHAIN_BASE_URL` marker |
| D3, D5 | Unchanged |

| # | Criterion | Test |
|---|---|---|
| AC2 (amended) | The built site holds no `NCBI_API_KEY`, `lsv2_`, `localhost:11434` or email address. A request to any other address is blocked | `web/e2e/network.spec.ts`, with `tests/allowlist.test.ts` unchanged |
| AC26 (amended) | `runSearch` builds and runs its `StateGraph` with no tracing setting, in unit tests and browser tests | `web/tests/graph.test.ts`, `web/e2e/results.spec.ts` |

