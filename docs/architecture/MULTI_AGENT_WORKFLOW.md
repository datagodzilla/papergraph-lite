# Workflow (browser graph)
*Created: 2026-12-01 · from the clinical AI cookiecutter template*

The architecture of PaperGraph Lite. SPEC-002 replaced the template's three-agent Python workflow with one
fixed LangGraph.js graph that runs in the visitor's browser. The figure is the one in SPEC-001 §4.
Change this design only with a decision spec (`docs/specs/SPEC-NNN-*.md`). The filename stays, because
other files link to it.

## TL;DR

* **One fixed graph, no planner.** A LangGraph.js `StateGraph` (the library's browser build) runs the same
  steps for every question: `input_guard → build_query → search → fetch → rank → extract → results`. After the
  visitor clicks, it continues with `select_evidence → generate → verify → output_guard → answer | held_back`
  (SPEC-002 D3, SPEC-001 §5).
* **The query rules are code.** The model never chooses a tool, a query or a plan. Its only job is to write the
  short answer from the sentences chosen for it (WebLLM, in the browser, SPEC-002 D2).
* **No person approves each live answer** (SPEC-002 D4). Answers are opt-in, must pass every check, and carry a
  label and their sources. Max reviews the test answers before the M2 sign-off.
* **Nothing is tracked and no server runs.** The graph's state stays in the page's memory. Diagnostics stay in
  the browser, and LangSmith runs only in evals (SPEC-002 D6).

## The workflow

The whole flow, as drawn in SPEC-001 §4:

```
 Visitor's browser (static site on GitHub Pages)

 question ─▶ input guard ─▶ build query ─▶ PubMed search ─▶ fetch records ─▶ rank ─▶ pull out evidence ─▶ results
                 │ stop                        (NCBI)          (NCBI)          │       (rules) ▲             │
                 ▼                                                  optional MedCPT       iCite counts       │ visitor clicks
              message                                                                  MeSH-to-OMOP file     ▼
                         answer or "held back" ◀─ output guard ◀─ checks ◀─ write (WebLLM) ◀─ choose sentences

 GitHub Actions: checks ─▶ build ─▶ deploy to Pages        Evals: Actions or Max's Mac ─▶ LangSmith ─▶ /admin data
```

## Nodes and checks

| Step | Code or model | Input → output | Where (`web/lib/`) |
|---|---|---|---|
| Input guard | Code | question → ok, or a message and nothing is sent | `guards/*.ts` |
| Build query | Code | question → up to `MAX_QUERY_TRIES` PubMed queries | `pubmed/query.ts` |
| Search and fetch | Code | query → PMIDs → records (NCBI, rate limited) | `pubmed/client.ts`, `pubmed/parse.ts` |
| Rank | Code | records, iCite counts, optional MedCPT → order | `icite.ts`, `rank/medcpt.ts` |
| Extract | Code | record, terms → sentences, highlights, metrics | `evidence/*.ts`, `concepts.ts` |
| Select evidence | Code | ranked evidence → the sentences the model may cite | `graph.ts` |
| Generate | Model (WebLLM) | question + chosen sentences → draft answer | `answer/model.ts` |
| Verify | Code | draft + evidence → citation, grounding and number checks | `answer/checks.ts` |
| Output guard | Code | answer text → shown, or "Answer held back" | `guards/*.ts` |
| Run log | Code | step events → local diagnostics | `diagnostics.ts` |

## Budgets and failure modes

The values are in SPEC-001 §5 and `web/lib/config.ts`. They change only by decision spec. `MAX_STEPS` and
`MAX_REPLANS` are gone, because nothing plans or replans (SPEC-002 D13).

| Failure mode | Guard |
|---|---|
| Endless retries | `MAX_QUERY_TRIES`, `MAX_SYNTH_ATTEMPTS` (2), `ANSWER_TIMEOUT_S`, LangGraph `RECURSION_LIMIT` (30) |
| A claim with no source | The citation check: every claim cites sentence IDs from this search |
| A claim the sentences don't support | The grounding check and the number check |
| Instructions hidden in an abstract | The text is wrapped as quoted data, the model has no tools, and every check still runs |
| Patient details in a question | The input guard stops it, and nothing is sent |
| Advice wording in an answer | The output guard holds the answer back |
| No WebGPU, out of memory or a timeout | "No answer this time." The results stay |
| Data going somewhere unexpected | The network allowlist in `web/lib/config.ts`, repeated in the content security policy (SPEC-002 D11) |

## Worked example: Dana

> Question: *"How well do SGLT2 inhibitors reduce hospitalisation for heart failure in adults with type 2 diabetes?"*
> Dana is a clinical data scientist reviewing evidence before planning a study.

1. **Input guard:** no identifier pattern and no request for patient advice, so it continues.
2. **Build query:** the fixed rules keep the topic words and drop the question words. If fewer than
   `MIN_RESULTS` articles come back, the last term is dropped and the search runs again.
3. **Search, fetch, rank, extract:** Dana sees ranked article cards with highlighted evidence sentences.
4. **Dana clicks "Write a short answer":** the page picks the best sentences and the in-browser model drafts a
   few claims, each citing PMIDs and sentence IDs.
5. **Verify and output guard:** every claim passes the citation, grounding and number checks, or the page
   shows "Answer held back" with the reason. The results stay either way.

## Adapting it

* Add a graph step: add a node and its test, then record a decision spec if it changes a budget, a model, a
  network address or a guardrail.
* Add a network address: put it in `web/lib/config.ts` and in the content security policy together, with a
  decision spec (SPEC-002 D11).
* Turn on MedCPT: only after it meets SPEC-001 §6 in the M3 experiment (SPEC-002 D5).
