# Guardrails and hooks
*Created: 2026-12-12 16:55 EST*

---

## Max asked: "what are the guardrails/hooks used?"

*Mode 2: explain (overview). Saved: 2026-12-12 16:55 EST*

**Guardrails and hooks in PaperGraph Lite.**

There are two kinds, and they live in different places:

- **Guardrails** are code inside the app. They run in every visitor's browser.
- **Hooks** are Claude Code's way to enforce rules on the coding agent. This project has **none**: see section 5.

I read both from the code and config today, not from the references.

### 1. Guardrails in the graph (run on every question)

| # | Guardrail | Graph step | What it blocks | What the visitor sees | Code |
| --- | --- | --- | --- | --- | --- |
| 1 | **Empty input** | `input_guard` | A blank question | *Please type a question.* | `checkInput` in [web/lib/guards/input.ts](../../../web/lib/guards/input.ts) |
| 2 | **PHI / identifiers** | `input_guard` | Patterns for an MRN, SSN, email, phone or date | *Please remove patient details.* | `scanIdentifiers`, same file |
| 3 | **Scope** | `input_guard` | Questions asking for care of a person: 5 rules (treatment, advice, prognosis gated, prognosis always, diagnosis), checked in PaperGraph's order | A fixed refusal (`REFUSAL_MESSAGE`), never built from the question | `checkScope` in [web/lib/guards/scope.ts](../../../web/lib/guards/scope.ts) |
| 4 | **No topic** | `build_query` | A question with no condition, treatment or outcome to search for (SPEC-024) | *Please add a topic, such as a condition, a treatment or an outcome.* | [web/lib/graph.ts](../../../web/lib/graph.ts) |
| 5 | **Citation check** | `verify` | A picked sentence ID that wasn't in the evidence given to the model. The pick is dropped; if none is left, the answer is held back | *Answer held back: citation check* | `checkPicks` in [web/lib/answer/checks.ts](../../../web/lib/answer/checks.ts) |
| 6 | **Relevance check** | `verify` | A picked sentence (and its paper's title) with none of the question's asked words (SPEC-023 D5) | *Answer held back: relevance check* | `checkPicks`, same file |
| 7 | **Output guard** | `output_guard` | A quote with an identifier pattern, or advice wording: "you/the patient should", "consider starting…", "recommend…", "should start/receive…". The quote is dropped | *Answer held back: safety check* if none is left | `checkOutput` in [web/lib/guards/output.ts](../../../web/lib/guards/output.ts) |
| 8 | **Extractive answer** | page | Model-written text. The page shows only the original sentence text of each pick (SPEC-023 D2) | Quotes word for word, with a label saying no person reviewed the choice | [web/lib/graph.ts](../../../web/lib/graph.ts), [answer-panel.tsx](../../../web/components/answer/answer-panel.tsx) |

**Retired, not deleted:** the grounding check and the number check (`checkGrounding`, `checkNumbers`) are still in `checks.ts` with their tests. They're unused in the answer path since SPEC-023 (D7), because a word-for-word quote can't change a number or a word.

**Privacy inside the guards:** a guard records only the *kind* and *position* of what it found, never the matched text, so a visitor's identifier can't leak into logs or diagnostics.

### 2. Budgets (limits that stop runaway runs)

All live in [web/lib/config.ts](../../../web/lib/config.ts) and change only by decision spec:

| Budget | Value | Stops |
| --- | --- | --- |
| `MAX_SYNTH_ATTEMPTS` | 2 | More than one retry of the model |
| `ANSWER_TIMEOUT_S` | 90 | A model that never answers (counted after load) |
| `RECURSION_LIMIT` | 30 | A graph that loops |
| `MAX_QUOTED_SENTENCES` | 4 | Long answers |
| `MAX_ANSWER_TOKENS` | 1500 | Long model replies |
| `REQUEST_TIMEOUT_S` | 15 | A hung PubMed or iCite call |
| `RATE_PER_SECOND` | 3 | Breaking NCBI's rate limit (one retry after a 429) |
| `RANK_TIMEOUT_S` | 60 | MedCPT scoring too slowly (fallback to PubMed's order) |
| `MEDCPT_LOAD_TIMEOUT_S` | `null` (SPEC-027 D3) | A stuck MedCPT download. While it is `null`, the switch stays hidden |

### 3. Network and platform guardrails

| Guardrail | What it enforces | Where |
| --- | --- | --- |
| **Allowlist** | Only 5 outside origins: NCBI, iCite, Hugging Face, its CDN, GitHub raw | `ALLOWED_ORIGINS` in [web/lib/config.ts](../../../web/lib/config.ts) |
| **Content security policy** | The browser enforces the same list (`connect-src`); `script-src` allows WebAssembly (`'wasm-unsafe-eval'`) but never `'unsafe-eval'` (SPEC-015) | `cspContent()` in [web/lib/net.ts](../../../web/lib/net.ts) |
| **Worker fetch guard** | The same allowlist inside the MedCPT worker, re-checking the final URL after redirects | [web/lib/rank/worker-fetch.ts](../../../web/lib/rank/worker-fetch.ts) |
| **No keys on the site** | PubMed gets `tool=papergraph-lite` only, never `email` or `api_key`. LangSmith's key is read only in Node | [web/lib/pubmed/client.ts](../../../web/lib/pubmed/client.ts), [web/scripts/eval-upload.ts](../../../web/scripts/eval-upload.ts) |
| **Opt-in downloads** | Nothing downloads before the visitor clicks; the button states the size (R12) | [answer-panel.tsx](../../../web/components/answer/answer-panel.tsx) |
| **Feature switches** | `SHOW_ANSWER`, `SHOW_METRICS`, `SHOW_MEDCPT`, all `false`. Test-only build flags turn them on in eval builds; browser tests on the deployed build fail if one is on | [web/lib/config.ts](../../../web/lib/config.ts) |
| **Model has no tools** | The model returns sentence IDs only. It can't fetch, search or run code | design (SPEC-002, SPEC-023) |

### 4. Process guardrails (development)

- **Spec before code:** a change of model, data, tool, guardrail, budget or deploy target needs a decision spec first (CLAUDE.md).
- **Thresholds never lowered:** the gates (for example 7 of 10 answered with 0 unsupported quotes for M2) change only by decision, never to get to green.
- **CI** (`.github/workflows/ci.yml`): lint, type check, unit tests, the test builds, the Tailwind check and browser tests must pass before the deploy job runs. Pull requests never deploy, and CI reads no secret.
- **`make check-committed`** ([scripts/check_committed.sh](../../../scripts/check_committed.sh)): runs CI's fast checks on exactly what is committed, before a push.
- **Eval privacy:** LangSmith uploads sentence IDs, PMIDs and scores, never abstract text (SPEC-023 D10).
- **Max runs git, pushes and deploys.** Agents don't (CLAUDE.md).

### 5. Claude Code hooks: none in this project

| Level | What's there | Effect here |
| --- | --- | --- |
| This project's `.claude/` | Only `commands/` and `skills/`: no `settings.json`, no `hooks/` | No hooks |
| Parent folders (`OHDSI/`, `00_PROJECTS/`) | `settings.local.json` files | Not loaded: Claude Code reads project settings from the folder it starts in |
| Your user settings (`~/.claude/settings.json`) | One hook on every event (`PreToolUse`, `PostToolUse`, `Stop` and others), running an iTerm2 status script | A terminal status indicator, not a guardrail: it blocks nothing |
| Git hooks (`.git/hooks`) | Only the stock `.sample` files | None active |

So the agent rules in CLAUDE.md (no git, never lower a threshold, public-repo hygiene) are **instructions, not enforcement**. In CCAR-F terms: "prompts ask, hooks enforce". The guard hooks the OHDSI workspace uses live only in `0_00_CDM_AGENTIC_ETL/`, by design. If you want enforcement here, a `PreToolUse` hook could block `git push`, or block writes to `reference/` and PaperGraph's folders. That would be a new decision for you, set up with `/update-config`.

**Check:** the scope guard and the output guard both block advice wording. Why does the app need both, when the input has already been screened before the model runs? Hint: think about where a quoted sentence comes from.

I can explain any guard in full (Mode 2), walk through `checkInput` to `checkOutput` in the code (Mode 3), or quiz you: Q-09 "Personal words in the scope guard" and Q-10 "Where the input guard sits" are in the bank.
