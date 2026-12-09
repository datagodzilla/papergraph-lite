# SPEC-015: The content security policy allows WebAssembly, so the answer model can run on the site
*Created: 2026-12-09 08:29 EST*

| Field | Value |
|---|---|
| Status | **accepted (Max, 2026-12-09)**: "Accept as written" (ACCEPT-SPEC-015-20261209) |
| Changes | `cspContent()` in `web/lib/net.ts` (the `script-src` directive), the guardrail it enforces (CLAUDE.md architecture rules), and the CSP assertions in `web/tests/allowlist.test.ts` |
| Milestone | M2 (carried into Task 5, the answer screen) |

## Context

The site sets its content security policy in a `<meta>` tag (`web/app/layout.tsx`) from `cspContent()`, with
`script-src 'self' 'unsafe-inline'`. Chrome refuses to compile WebAssembly unless `script-src` carries
`'wasm-unsafe-eval'` (or the much wider `'unsafe-eval'`). WebLLM runs the answer model through a compiled `.wasm`
library (SPEC-014 D1: `Llama-3.2-3B-Instruct-q4f16_1_cs1k-webgpu.wasm` from `raw.githubusercontent.com`). The model
trial never met this because its harness page sends no policy. On the real site the answer would fail with `No
answer this time.` (safe, but M2 could not pass). Found on 2026-12-09 while writing SPEC-014's tests; not yet seen in
a live run.

## Grilled

Proposed answers; Max confirms or rewrites them in his own words.

| Question | My answer |
|---|---|
| Does this let a script run injected JavaScript? | No. `'wasm-unsafe-eval'` allows compiling WebAssembly only; `eval()`, `new Function` and string timers stay blocked |
| Where can the `.wasm` file come from? | Only from origins `connect-src` already allows (the file is fetched, then compiled), and those are fixed by SPEC-014 D3 |
| Why not wait for the live run in Task 5 to prove it? | The browser rule is documented and the cost is one keyword; finding it in the live run would waste a run and a fix round |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Add `'wasm-unsafe-eval'` to `script-src` | The narrowest keyword that lets WebLLM run | The policy now allows WebAssembly compilation on every page |
| B. Add `'unsafe-eval'` | Also covers any library that uses `eval` | Re-opens JavaScript `eval`; far wider than needed |
| C. A separate policy for the answer page only | Other pages keep the stricter policy | The site is one static page set with one layout; more code for little gain |
| D. Do nothing | Strictest policy | Answers can never run on the site; M2 fails |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `script-src` becomes exactly `'self' 'unsafe-inline' 'wasm-unsafe-eval'`. No other directive changes; `'unsafe-eval'` stays out | Narrowest change that lets the pinned model compile |
| D2 | Task 5's live browser test (headed Chrome, real site build) must load the model with this policy in place; if Chrome still blocks the model under it, stop and write a new decision rather than widen the policy in code | Proves the change on the real policy, and keeps any further widening a decision |

## Consequences

- **Gets better:** the answer model can run on the deployed site.
- **Gets worse / trade-offs accepted:** every page may compile WebAssembly from allowed origins.
- **Effect on the ship threshold (SPEC-001 §6):** none.
- **Diagrams to refresh:** none.
- **Rollback:** remove the keyword; answers stop and search is unaffected (R20).

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `cspContent()` has `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` and does not contain `'unsafe-eval'` | `web/tests/allowlist.test.ts` |
| AC2 | The built pages carry the same policy in their `<meta>` tag (`csp-first.test.ts` checks only the tag's position, not its text) | A browser test in Task 5 reads the page's CSP `<meta>` content and expects `'wasm-unsafe-eval'` in `script-src` |
| AC3 | With the policy in place, the model loads and answers in headed Chrome on the real site | Task 5/6 live test (`live_llm`), run in Max's terminal |

## For a non-technical reader

The site carries a safety rule that tells the browser what code it may run. The answer model needs one extra
permission: to run a compiled program file. We add only that permission, not the broader one that would let pages
run arbitrary text as code. Without it, the answer button could never work on the live site.

## What I learned

`<Max writes two or three sentences here.>`

## Out of scope

- Any other change to the policy, including new origins (SPEC-014 D3 owns those).
