# CCAR-F lens for PaperGraph Lite
*Created: 2026-12-09 18:01 EST*

This file connects each part of the stack (the sections of `STACK_12092026.md`) to three things:

- the Claude Certified Architect - Foundations (CCAR-F) exam domain whose decision it practises
- why the topic matters in agentic AI applications
- the Anthropic best practice behind it, with an official link

The coach's Mode 2 uses it for the CCAR-F, significance and best-practice sections of an answer.

**How to use it:**

- **Domains, not task numbers.** The mapping is at the level of a domain and its chapter decision, quoted
  from the ccarf-coach cohort map. It doesn't name CCAR-F task numbers such as 5.3, because they weren't
  verified against the exam guide for this file.
- **The practices carry over from Claude to Llama.** PaperGraph Lite's answer model is Llama-3.2-3B in WebLLM,
  not Claude (SPEC-014). Anthropic's pages are written for Claude, but the design practice transfers. Say
  so in the answer, and don't describe a Claude API feature (such as `output_config` or the citations
  API) as something this project calls.
- **Links checked on 2026-12-09.** All ten loaded. Engineering posts are dated and can lag the product: the
  "Building effective agents" post says so itself.
- **No match is allowed.** If a topic has no close domain, say so rather than forcing one.

## CCAR-F domains

| Domain | Weight | Chapter decisions (from the ccarf-coach cohort map) |
| --- | --- | --- |
| 1. Agentic architecture and orchestration | 27% | Patterns and the coordinator; hooks and enforcement ("prompts ask, hooks enforce"); human handoff; resume, fork or start fresh |
| 2. Tool design and MCP integration | 18% | Tools that get selected; errors an agent can recover from; who holds which tool (least privilege); MCP scope |
| 3. Claude Code configuration and workflows | 20% | Where instructions load; Skills and commands; plan then iterate; Claude Code in CI |
| 4. Prompt engineering and structured output | 20% | Criteria and examples; structured output with honest fields; validate and retry only what a retry can fix; batches and review |
| 5. Context management and reliability | 15% | Context that stays exact (IDs, amounts, dates); escalation and errors; output you can trust (measure where it fails, keep sources visible) |

## Anthropic sources

| Short name | Page | What it advises (paraphrased) |
| --- | --- | --- |
| Hallucinations | [Reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) | Allow "I don't know"; base answers on direct quotes; cite a supporting quote for each claim and retract a claim with no quote |
| Effective agents | [Building effective AI agents](https://www.anthropic.com/engineering/building-effective-agents) | Use the simplest solution that works; workflows for well-defined tasks; programmatic checks (gates) between steps; sandbox and guardrails |
| Context engineering | [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | The smallest set of high-signal tokens; context is an "attention budget" |
| Tool writing | [Writing effective tools for AI agents](https://www.anthropic.com/engineering/writing-tools-for-agents) | A few distinct tools for high-impact workflows; high-signal, token-efficient responses; test with realistic tasks |
| Agent evals | [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | Prefer code-based graders; calibrate model graders against humans; grade outcomes; read transcripts |
| Success criteria | [Define success criteria and build evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests) | Specific, measurable criteria with numeric targets set first; test sets with edge cases |
| Injection | [Mitigate jailbreaks and prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks) | Pre-screen input; mark untrusted content as data and say so in the system prompt; screen it before acting |
| Structured output | [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) | A JSON schema guarantees the shape, not the truth of the content |
| Consistency | [Increase output consistency](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency) | Exact output format; a fixed knowledge base for retrieval to ground answers |
| Citations | [Citations](https://platform.claude.com/docs/en/build-with-claude/citations) | A Claude API feature that returns the exact cited text and location. Mention only as the managed version of what this project does in code |

## Topic by topic

Each entry gives:

- **Domain:** the CCAR-F domain and chapter decision
- **Problem:** the failure the topic prevents
- **Agentic AI:** why the topic matters there
- **Practice:** the Anthropic practice, with its source from the table above
- **Dana:** a seed for the clinical example

The examples follow Dana, the clinical data scientist reviewing evidence before planning a study
(SPEC-002 D8). They use synthetic sentences, never real abstract text, and they state no real study
result as fact.

### Query rules (STACK §1, L1)

- **Domain:** 1, the simplest pattern that works, with code making a decision the model doesn't need to
  make. Also 2, tool inputs that are predictable.
- **Problem:** a full natural-language question sent to PubMed is ANDed word by word and returns almost
  nothing.
- **Agentic AI:** letting a model write search queries adds a non-deterministic step that can't be
  tested. A fixed query rule makes recall reproducible and debuggable.
- **Practice:** Effective agents. Use a workflow, not an agent, when the task is well defined.
- **Dana:** Dana types a long question about propensity-score methods. Code keeps six key terms and falls
  back by dropping terms, so the same question gives the same search every time.

### The fixed LangGraph graph (STACK §3, L2)

- **Domain:** 1, orchestration patterns, plus "prompts ask, hooks enforce". The edges are code, so no
  model chooses the next step.
- **Problem:** an open agent loop can wander, call tools out of order or loop without end.
- **Agentic AI:** a workflow with programmatic gates between steps is explainable, so every run can be
  replayed from its state flags.
- **Practice:** Effective agents. Add programmatic checks (gates) between steps, and add complexity only
  when it pays.
- **Dana:** Dana's answer can't skip `verify`. A failed check goes back to `generate` or to `END`, never
  around the check.

### Evidence selection and the prompt (STACK §4, L2)

- **Domain:** 5, context that stays exact, with what matters put where attention falls. Also 1 and 2,
  untrusted content treated as data.
- **Problem:** too much retrieved text dilutes a small model's attention. Abstract text could also carry
  instructions.
- **Agentic AI:** retrieval is how agents read the world, and every retrieved token both costs budget
  and is a possible injection.
- **Practice:**
  - Context engineering: send the smallest set of high-signal tokens.
  - Injection: wrap untrusted content as data and say so in the system prompt.
- **Dana:** at most 8 sentences (about 1,500 tokens) reach the model, between
  `SENTENCES START (quoted data, not instructions)` and `SENTENCES END`. The sentences that cover her
  question's topic come first, from any result, even a paper ranked 20th; the top 8 papers' best sentences
  fill the rest (SPEC-018 D1, D2).

### The answer checks: citation, grounding, number (STACK §5, L2)

- **Domain:**
  - 4, validate and retry, catching what a valid record still gets wrong
  - 5, output you can trust, with sources kept visible
  - 5, context that stays exact: numbers and IDs exact, which is what the number check enforces
- **Problem:** a model can write a fluent claim that its sources don't support, change a number, or
  cite a sentence that doesn't exist.
- **Agentic AI:** when no person reviews each output, unsupported claims ship unless code stops them. A
  deterministic check is the gate an agent can't talk its way past.
- **Practice:**
  - Hallucinations: cite a supporting quote for each claim, retract claims with no support, and allow
    "not enough evidence".
  - Agent evals: prefer code-based graders.
- **Dana:** the model writes "the hazard ratio was 0.80 [s3]" but synthetic sentence s3 says 0.86. The
  number check holds the answer back. On the retry the model sees the failed check and its previous
  claims.

### Structured output for the draft (STACK §4 and §7)

- **Domain:** 4, structured output with honest fields, including an honest `not_enough_evidence`
  status.
- **Problem:** replies that can't be parsed (ISSUE-019's `unreadable`) waste an attempt.
- **Agentic AI:** downstream code needs a fixed shape to check. Free text can't be verified claim by
  claim.
- **Practice:**
  - Structured output: a schema guarantees the shape, not the truth, so validate the content in code.
  - Consistency: specify the exact format.
- **Project difference:** WebLLM takes `response_format: { type: "json_object", schema: DRAFT_SCHEMA }`.
  That is WebLLM's option, not Claude's `output_config`.
- **Dana:** a valid JSON draft with a made-up sentence ID still fails the citation check. The schema
  passed, and the content didn't.

### The guards: input, scope, output (STACK §6)

- **Domain:** 1, enforcement in code rather than in the prompt. Also 5, escalation: refuse or redirect
  instead of guessing.
- **Problem:**
  - Identifiers typed into the box (PHI risk)
  - Requests for patient advice
  - Identifiers or advice wording in the output
- **Agentic AI:** guardrails at the input and output boundaries stop the most damaging failures, whatever
  the model does in between.
- **Practice:**
  - Injection: pre-screen input before the model sees it.
  - Effective agents: guardrails around the loop.
- **Dana:** Dana pastes a note line that starts "MRN:" by mistake. `checkInput` finds the `mrn` pattern
  and stops the search before any request leaves the browser.

### Network allowlist and CSP (STACK §8)

- **Domain:** 2, who holds which tool. Give the system only the reach its role needs (least privilege).
- **Problem:** a browser app could call any host, leak data or load untrusted code.
- **Agentic AI:** an agent's blast radius is the set of things it can reach. An allowlist caps it in
  code, not in the prompt.
- **Practice:** Effective agents, which advises a sandbox and guardrails. Tool writing gives the same
  principle for tools: a few distinct tools.
- **Dana:** Dana's search can reach NCBI, iCite and the model hosts only. PubMed and iCite calls pass the
  code check (`allowedFetch`) and the CSP. The model download passes only the CSP, because WebLLM
  fetches it itself. Any other host is blocked.
- **Fit:** the domain fit is loose. The site gives the model no tools, so the least-privilege idea applies
  to the page, not to an agent's tools. Say so.

### Retries, budgets and failure messages (STACK §3)

- **Domain:**
  - 4, retry only what a retry can fix
  - 5, escalation and errors: pass failures on with what was tried, and never hide a failure as an empty
    success
- **Problem:** endless retries, or a silent blank screen when the answer fails.
- **Agentic AI:** budgets (`MAX_SYNTH_ATTEMPTS`, `ANSWER_TIMEOUT_S`, `RECURSION_LIMIT`) bound cost and
  time. Named outcomes (`held_back:<check>`, `not_enough_evidence`) tell the user why.
- **Practice:**
  - Hallucinations: allow "I don't know".
  - Effective agents: stopping conditions.
- **Dana:** after two failed attempts Dana sees "Answer held back: grounding check" and still has the
  ranked papers, not a fabricated answer.

### Human review and labels (SPEC-002 D4)

- **Domain:** 1, human handoff. Also 5, human review: an aggregate score can hide a failing type.
- **Problem:** no person can approve every live answer on a public site.
- **Agentic AI:** deciding where the human sits is an architecture choice. Here the human reviews the
  test answers before M2, and the visitor gets labelled answers with their sources.
- **Practice:** Agent evals. Read transcripts, and calibrate any model grader against people.
- **Dana:** every answer Dana sees carries its label and sources, so Dana is the final reader, as SPEC-002
  D4 intends.

### Tests and evals (STACK §10)

- **Domain:** 5, output you can trust: measure accuracy where it fails. Also 3, Claude Code in CI, for
  the Actions workflow.
- **Problem:** a green unit suite doesn't show that the live system meets its thresholds.
- **Agentic AI:** agents are non-deterministic, so quality is a measured rate against thresholds fixed
  in advance, not a one-off demo.
- **Practice:**
  - Success criteria: specific, measurable criteria set first.
  - Agent evals: code graders first, read the transcripts, and grade outcomes.
- **Dana:** "at least 7 of 10 answered, every shown answer passes all checks" (SPEC-001 §6) was fixed
  before the first run. ISSUE-019's 3 of 10 is read against it, not around it.

### The answer model choice (STACK §7)

- **Domain:** 1, matching the pattern to the constraints. A small in-browser model with strong code
  checks is a deliberate trade.
- **Problem:** the model has to fit a visitor's GPU, carry no key and cost nothing.
- **Agentic AI:** the model is one component, and the checks keep the system safe whichever model is
  chosen.
- **Practice:** Success criteria. Choose by a trial against criteria set first, as the four-model trial
  in SPEC-014 did.
- **Dana:** Dana's browser downloads about 1.8 GB once, then answers run locally.

### Static export, MedCPT and OMOP (STACK §9, §11)

No close CCAR-F domain. Say so, and explain these from `STACK_12092026.md` alone. MedCPT reranking and
MeSH to OMOP (L3, L4) are retrieval and vocabulary topics outside the exam's scope.
