# PaperGraph Lite

PaperGraph Lite is a browser-only app that searches PubMed live for a research question, shows the best-matched articles with highlighted evidence, and can add a short cited answer made of sentences quoted word for word from those articles.

> Research tool, not for patient care. Don't enter patient information.

> **Who it's for:** Anyone who needs to find PubMed evidence for a research question and see exactly how the search was built.

**Live demo:** <https://datagodzilla.github.io/papergraph-lite/>, with search on and metrics off. Nothing to install, no account, and no server behind it.

## About the Name

Each part of the name says something about the app:

| Part | Meaning |
|---|---|
| **Paper** | It works on published papers: PubMed records and their abstracts |
| **Graph** | The app is a light version of PaperGraph, a larger design whose full plan maps papers to OMOP concepts in a knowledge graph and answers cross-paper questions with PMID citations. What Lite keeps is one fixed LangGraph.js graph that runs every search and answer step in a fixed order, in the browser |
| **Lite** | Browser-only. There is no server, no account, no knowledge graph and no paid API, and it reuses a subset of PaperGraph's rules: the query tokenizer, the guards and the checks |

So the "graph" in the name is the fixed pipeline of steps, not a knowledge graph.

---

## Table of Contents

1. [About the Name](#about-the-name)
2. [What It Does](#what-it-does)
3. [Architecture](#architecture)
4. [How the Pipeline Works](#how-the-pipeline-works)
5. [PubMed Search Primer](#pubmed-search-primer)
6. [Models (WebLLM and MedCPT)](#models-webllm-and-medcpt)
7. [Guardrails](#guardrails)
8. [Feature Switches and Build Flags](#feature-switches-and-build-flags)
9. [Tracing and Diagnostics](#tracing-and-diagnostics)
10. [Evaluation](#evaluation)
11. [Prerequisites](#prerequisites)
12. [Installation](#installation)
13. [Configuration](#configuration)
14. [Running the App](#running-the-app)
15. [Using PaperGraph Lite](#using-papergraph-lite)
16. [Routes and Outside Endpoints](#routes-and-outside-endpoints)
17. [Project Structure](#project-structure)
18. [Data Sources](#data-sources)
19. [Caveats and Limitations](#caveats-and-limitations)
20. [Extending the App](#extending-the-app)
21. [Status and Changelog](#status-and-changelog)
22. [References](#references)
23. [License](#license)

---

## What It Does

Here is what the app does today, and which parts are switched off on the public site:

| Capability | Detail |
|---|---|
| **Live PubMed search** | Turns a plain-English question into a PubMed search by fixed rules (no model), runs it through NCBI E-utilities and shows up to 100 papers in PubMed's relevance order. The exact query stays on screen, ready to edit and run again |
| **Highlighted evidence** | Each paper card shows the abstract's 3 best-matching sentences, and marks the question's words in the title and abstract |
| **Study-type labels** | A label from PubMed's article types or MeSH terms, with its source on hover, or "Not labelled". A "Retracted" mark appears when PubMed's record says so |
| **Possible criteria** | Abstract sentences that name who was included, excluded or eligible, shown only when the abstract has one |
| **Comparison table with filters** | Year, study type and citations for the papers on the current page, with filters for study type and year |
| **Pages of 10** | A pager above and below the list, plus floating Back to top and Go to bottom buttons |
| **Example questions** | Three ready-made questions under the Search PubMed button. A click fills the question box and runs the search |
| **Citation counts** | From NIH iCite, fetched after the search. "Not available" when iCite has no count |
| **Cited extractive answer** | Up to 4 abstract sentences that Llama 3.2 3B picks in the browser and the page quotes word for word, each one checked and cited. Passed the M2 gate; **on**, opt-in: the model downloads only after the visitor clicks (`SHOW_ANSWER`) |
| **MedCPT reranking** | Reorders the top 50 papers with NCBI's MedCPT Cross-Encoder on WebGPU. Passed its gate; **off** (`SHOW_MEDCPT`) |
| **Reported numbers** | AUC, odds, hazard and risk ratios, sample sizes and follow-up, read from abstracts by rules. **Off** (`SHOW_METRICS`) in this release: the M5 gate closed as not passed |
| **`/admin` page** | A static page built from committed eval results and the deploy history |
| **Network allowlist** | The site may contact only 5 outside origins, enforced in code and again by the content security policy |
| **Local diagnostics** | Step times and codes for the last 50 runs, kept in this browser only |

---

## Architecture

There is no application server. The site is a static Next.js export on GitHub Pages, and everything runs in the visitor's browser: one fixed LangGraph.js graph, the query rules, the checks and, when switched on, the models.

The diagram shows where each part runs and which outside origins it reaches:

```text
┌────────────────────────────────────────────────────────────────────────┐
│   Visitor's browser: static Next.js export from GitHub Pages           │
│                                                                        │
│  ┌──────────────────────┐  ┌─────────────────────────────────────┐     │
│  │ Search form          │  │ Results screen                      │     │
│  │  question box        │  │  • count line, pager (10 a page)    │     │
│  │  3 example questions │  │  • article cards, comparison table  │     │
│  │  editable query line │  │  • answer panel (opt-in)            │     │
│  └──────────────────────┘  └─────────────────────────────────────┘     │
│                                                                        │
│  LangGraph.js graph (web/lib/graph.ts), search half, every question:   │
│   input_guard ─► build_query ─► search ─► fetch ─► rank ─► extract     │
│                                                                        │
│  Answer half, after the visitor clicks (SHOW_ANSWER = true):           │
│   select_evidence ─► generate ─► verify ─► output_guard                │
│                     (WebLLM)                                           │
│   then findings and summary, written by code outside the graph         │
│                                                                        │
│  allowedFetch (web/lib/net.ts) + CSP connect-src: 5 origins only       │
└─────────┬──────────────────────┬──────────────────────┬────────────────┘
          │ esearch, efetch      │ citation counts      │ model files
          │                      │                      │ (answer or MedCPT on)
          ▼                      ▼                      ▼
 eutils.ncbi.nlm.nih.gov   icite.od.nih.gov         huggingface.co
                                                    us.aws.cdn.hf.co
                                                    raw.githubusercontent.com

 GitHub Actions: checks ─► build ─► deploy to GitHub Pages (files only)
 Evals (Node, developer's Mac or Actions) ─► eval/results/ ─► /admin page
                                          └─► LangSmith (with a key)
```

At run time only the visitor's browser computes. GitHub serves files, PubMed and iCite return data, and Hugging Face and GitHub serve model files; none of them runs code for the visitor.

The same system is drawn in four figures:

- [Figure 1. Where each part runs](docs/architecture/figures/fig-1-architecture-where-it-runs.png) (PNG)
- [Figure 2. The request flow, end to end](docs/architecture/figures/fig-2-architecture-request-flow.png) (PNG)
- [Figure 3. Every architecture element](docs/architecture/figures/fig-3-architecture-all-elements.html) (standalone HTML; open it in a browser)
- [Figure 4. The answer flow](docs/architecture/figures/fig-4-answer-flow.html) (standalone HTML)

The node-by-node detail is in [MULTI_AGENT_WORKFLOW.md](docs/architecture/MULTI_AGENT_WORKFLOW.md), and every part with its pinned version and status is in [ARCHITECTURE_DESIGN_SPEC.md](docs/architecture/ARCHITECTURE_DESIGN_SPEC_12122026.md).

### Component Responsibilities

Each file or folder below owns one job:

| File | Role |
|---|---|
| `web/lib/graph.ts` | The one fixed LangGraph.js graph: `runSearch` (search half) and `runAnswer` (answer half), with node timings, `RECURSION_LIMIT` and the answer timeout |
| `web/lib/pubmed/query.ts` | The query rules: topic phrases, stop, question and framing words, and the fallback queries |
| `web/lib/pubmed/client.ts` | E-utilities client: `esearch` and `efetch`, 3 requests a second, a 15 s limit per request and one retry after a 429 |
| `web/lib/pubmed/parse.ts` | Parses efetch XML into plain-text records: title (with fallbacks), abstract parts, MeSH, keywords, article types, journal, year, retraction |
| `web/lib/evidence/` | Sentence splitting with stable IDs, highlighting, study-type labels, possible criteria and the reported-number rules (`metrics.ts`) |
| `web/lib/guards/` | Input guard (identifiers, empty), scope guard (advice about a person), output guard (advice wording, identifiers) |
| `web/lib/answer/select.ts` | Chooses the evidence sentences the model may pick from |
| `web/lib/answer/prompt.ts` | Builds the model's messages and parses its JSON reply |
| `web/lib/answer/model.ts` | The WebLLM model behind a small interface, a scripted fake for tests, and plain error codes (`no_webgpu`, `out_of_memory`, `load_failed`) |
| `web/lib/answer/checks.ts` | Citation and relevance checks on each picked sentence (`checkPicks`) |
| `web/lib/answer/findings.ts` | Reads the scores in each quoted sentence on its own, then groups them |
| `web/lib/answer/summary.ts` | Writes the answer's summary from fixed templates, not by the model |
| `web/lib/rank/` | MedCPT reranking: model loader, Web Worker, worker fetch guard, load and rank budgets, nDCG scoring |
| `web/lib/icite.ts` | Citation counts from NIH iCite; any failure gives "Not available" and keeps the results |
| `web/lib/config.ts` | Allowlist, budgets, feature switches, model IDs and pins. Changes only by decision spec |
| `web/lib/net.ts` | `allowedFetch` (the only way app code reaches the network) and `cspContent()` (the content security policy) |
| `web/lib/diagnostics.ts` | Local run log: step names, times and codes for the last 50 runs, in this browser only |
| `web/lib/admin/` | Builds the `/admin` page from committed results, git and `eval/deploys.json` |
| `web/components/results/search-form.tsx` | Question box, example questions and the editable query line |
| `web/components/results/results-screen.tsx` | Runs the search, fetches citation counts, pages and filters the results |
| `web/components/results/article-card.tsx` | One paper: labels, title, journal, year, PubMed link, citations, sentences and criteria |
| `web/components/results/results-table.tsx`, `filters.tsx`, `pager.tsx` | Comparison table, study-type and year filters, and the pager |
| `web/components/results/rank-switch.tsx` | The "Rank with MedCPT" switch; absent unless MedCPT is shown |
| `web/components/answer/answer-panel.tsx` | The answer button, download progress and the answer's endings |
| `web/components/answer/answer-findings.tsx` | The answer's score chips, table and code-written summary |
| `web/components/privacy-notice.tsx`, `data-notice.tsx` | What the site sends and to whom; NLM's data notice in every page footer |
| `web/components/diagnostics-panel.tsx` | Lists, downloads and clears the local run log |
| `web/components/scroll-buttons.tsx` | Floating Back to top and Go to bottom buttons |
| `web/app/page.tsx`, `web/app/admin/page.tsx`, `web/app/layout.tsx` | The search page, the `/admin` page, and the page shell that carries the CSP `<meta>` tag |

---

## How the Pipeline Works

Every question runs the search half of the graph. The answer half runs only when the visitor clicks the answer button, which today exists only in test and eval builds.

> **Note**
> The model never chooses a query, a tool or a plan. Its one job is to pick which of the offered sentences to quote, by sentence ID. Everything else below is code.

### Step 1 — Input guard (code)

`checkInput` stops an empty question or one that carries an identifier pattern, and `checkScope` stops a request for treatment, diagnosis or prognosis advice about a person. A stopped question makes no outside call, and the page shows a fixed message:

| Reason | Message |
|---|---|
| Empty | "Please type a question." |
| Identifier found | "Please remove patient details." |
| Advice about a person | "This tool can't give treatment, diagnosis or prognosis advice about a person. Please ask a clinician." |
| No topic left | "Please add a topic, such as a condition, a treatment or an outcome." |

An edited query goes through the same guards as the question.

### Step 2 — Build query (code)

`buildQueries` turns the question into up to 3 PubMed queries by fixed rules (see [the primer](#the-query-rules-and-their-fallback)). Here is a sample question from the [user manual](00_DOCUMENTS/USER_MANUAL_12102026.md), and the search the rules built:

```text
Question: How well does the LACE index predict hospital readmission compared with machine learning models?
Search:   lace index hospital readmission machine learning
```

The rules dropped how, does, the and with as small words, and well, predict, compared and models as question words. That left three phrases, `lace index`, `hospital readmission` and `machine learning`, and PubMed found 12 papers for them on 2026-12-12, so the first try was used.

### Step 3 — Search (code, NCBI `esearch`)

The client sends the queries in order and stops at the first one that finds at least 1 paper (`MIN_RESULTS`). If none does, it keeps the try with the most results. Each search asks for up to 100 PMIDs, sorted by relevance.

### Step 4 — Fetch (code, NCBI `efetch`)

The PMIDs are fetched as XML in batches of up to 200 and parsed into plain-text records. A paper with no English title shows its original-language title, or "Title not available in English".

### Step 5 — Rank (code)

PubMed's order is the default, and each card shows its position ("#3 in PubMed order"). After the graph finishes, the page asks iCite for citation counts. When the MedCPT switch is shown and turned on, MedCPT reorders the top 50 papers; on the public site it is off.

### Step 6 — Extract (code)

Each abstract is split into sentences with stable IDs (`<pmid>:<n>`). The 3 sentences that best match the question's terms are highlighted, criteria sentences are found, and each paper gets its study-type label. Reported numbers are read only when metrics are on.

### Step 7 — Select evidence (code)

`selectEvidence` chooses the sentences the model may pick from. A cover pass adds the sentence holding the most question words not yet covered, then a fill pass takes each paper's top sentences in turn. Both keep these limits: 3 sentences per paper, 8 in all, about 1,500 estimated tokens and the first 8 papers. Retracted papers and background sentences (labels such as Background, Introduction or Objective) are left out.

If no sentence qualifies, the run ends with "Not enough evidence in these abstracts to answer." before the model loads.

### Step 8 — Generate (model: Llama 3.2 3B through WebLLM)

The model loads once, on the first attempt (about 1.8 GB on the first download, then from the browser cache). It reads the question and the chosen sentences as quoted data and returns only sentence IDs, in this JSON shape:

```json
{
  "status": "answered",
  "sentence_ids": ["<pmid>:4", "<pmid>:7"]
}
```

The reply can also be `"not_enough_evidence"`. The answer timeout (90 s) starts when the model has loaded and covers every attempt, and there are at most 2 attempts.

### Step 9 — Verify (code)

`checkPicks` checks each pick on its own. The citation check drops an ID that isn't in this search's evidence, and the relevance check drops a pick when neither the sentence nor its paper's title holds a word from the question. If no pick is left, the graph retries `generate` with the problems named, while attempts remain.

### Step 10 — Output guard (code)

`checkOutput` runs on each quote and drops one that carries an identifier pattern or advice wording. At most 4 quotes are kept. The page shows the evidence sentences themselves, never text the model wrote.

### Step 11 — Findings and summary (code, after the graph)

`answerFindings` reads the scores in each kept quote, and `answerSummary` writes a summary from fixed templates. Every shown answer carries two labels:

```text
Sentences picked by a small AI model and quoted word for word from the abstracts. No person has reviewed the choice.
Summary written by code from the scores in the quoted sentences, not by the AI model.
```

An answer can also end without quotes:

| Ending | What the page shows |
|---|---|
| Not enough evidence | "Not enough evidence in these abstracts to answer." |
| Held back | "Answer held back: citation check", "…: relevance check" or "…: safety check" |
| No WebGPU, out of memory, timeout or unreadable reply | "No answer this time." |

The results stay on screen in every case.

---

## PubMed Search Primer

This section explains the outside data the app reads and how its quality is measured.

### How E-utilities works

NCBI's E-utilities are plain HTTPS endpoints. The app uses two:

| Endpoint | Returns | Parameters the app sends |
|---|---|---|
| `esearch.fcgi` | Matching PMIDs, the total count and PubMed's reading of the query (`querytranslation`) | `db=pubmed`, `term`, `retmax=100`, `sort=relevance`, `retmode=json`, `tool=papergraph-lite` |
| `efetch.fcgi` | Full records as XML: titles, abstracts, MeSH terms, article types | `db=pubmed`, `id` (up to 200 PMIDs, comma-separated), `retmode=xml`, `tool=papergraph-lite` |

Every request carries `tool=papergraph-lite` and never an `email` or `api_key`. Requests start at least 334 ms apart (3 a second), each is cut off after 15 s, and a 429 gets one retry after 1 s.

The page also shows `querytranslation` in grey under the search line, so you can see how PubMed expanded each word, and its quoted phrases are highlighted.

### The query rules and their fallback

The rules in `web/lib/pubmed/query.ts` work like this:

1. **Small words, question words and framing words split the question.** Question words include well, compare, predict, model, patients, reduce, improve and evidence. Framing words describe how a study was set up rather than its topic, such as performance, risk, adults, validated and detect.
2. **The words between them are kept as phrases.** A hyphen joins its two sides ("30-day" becomes `30 day`), text in brackets is left out, and a phrase of one character is dropped.
3. **The first try holds up to 6 phrases** (`MAX_QUERY_TERMS`), lower-cased and in the question's order. A phrase longer than 6 words keeps its first 6.
4. **Each later try drops the last phrase**, up to 3 tries (`MAX_QUERY_TRIES`). When one phrase is left, it drops that phrase's last word instead.

Here is a question that needed the fallback, from the user manual:

```text
Question:  How is the performance of sepsis prediction models monitored after deployment in community hospitals?
Try 1:     sepsis prediction monitored after deployment community hospitals   (0 papers)
Try 2:     sepsis prediction monitored after deployment                       (6 papers)
```

The first search found no papers on 2026-12-12, so the site dropped `community hospitals` and asked again. "Performance" is gone from both tries as a framing word, and "models" as a question word.

> **Key idea**
> The rules pick words by their place in the question, not by their meaning. Read the search line every time, and edit it to add or remove words.

### Where study-type labels come from

`studyType()` reads only the record's article types and MeSH terms, in this order, and the first match wins:

| Order | Source | PubMed value | Label shown |
|---|---|---|---|
| 1 | Article type | Practice Guideline, Guideline, Consensus Development Conference | Guideline |
| 1 | Article type | Editorial, Comment, Letter | Commentary |
| 2 | Article type | Randomized Controlled Trial | Randomized controlled trial |
| 2 | Article type | Meta-Analysis | Meta-analysis |
| 2 | Article type | Systematic Review | Systematic review |
| 2 | Article type | Clinical Trial (and Phase I to IV) | Clinical trial |
| 2 | Article type | Review | Review |
| 3 | MeSH | Case-Control Studies | Case-control study |
| 3 | MeSH | Cross-Sectional Studies | Cross-sectional study |
| 3 | MeSH | Cohort Studies, Prospective Studies, Retrospective Studies | Cohort study |
| 4 | Article type | Observational Study | Observational study |
| 5 | none | — | Not labelled |

Non-study types come first, so no later rule gives a guideline or an editorial a study design.

### How the app uses MeSH

MeSH (Medical Subject Headings) is NLM's controlled vocabulary for indexing PubMed records. The app uses it in four places:

| Where | What happens |
|---|---|
| Parsing records | The efetch parser (`web/lib/pubmed/parse.ts`) reads each record's `MeshHeadingList` and keeps each descriptor's UI code, such as `D006333`, and its name as a `MeshTerm` (`web/lib/types.ts`) |
| Study-type labels | `studyType()` tries the article types first, then the MeSH design terms in `MESH_TABLE` (`web/lib/evidence/study-type.ts`). Hovering the card's label shows which of the two it used |
| Reading the query | PubMed's automatic term mapping expands the query, often to `[MeSH Terms]`. esearch returns the result as `querytranslation`, which the page shows as "PubMed read the query as:". Highlighting takes only its quoted phrases and drops field tags such as `[MeSH Terms]` (`web/lib/evidence/highlight.ts`) |
| MeSH-to-OMOP file | A development-only script, `scripts/build_mesh_omop.py` (`make omop-file`), maps MeSH codes to standard OMOP `concept_id` values from a local vocabulary. Its output stays in the gitignored `data/local/` and is never on the site |

The first three run in the browser on every search; the fourth is a local tool only.

### What iCite gives

NIH iCite returns a citation count per PMID. The app sends one request with every PMID on the results list and reads `pmid` and `citation_count`. Any failure, such as a timeout, a bad status or an odd reply, gives "Not available", and the results stay.

### How quality is measured

Each quality bar was set before its first run:

| What | Measure | Threshold | Result |
|---|---|---|---|
| Search (M1) | Questions with a paper the developer rates relevant (1 or 2 on a 0 to 2 scale) in the top 5 | All 10 return results, at least 8 of 10 hit | 9 of 10 at sign-off; 10 of 10 after the search was changed to keep the question's topic phrases |
| MedCPT (M3) | nDCG@10 from the developer's blind 0 to 2 ratings, against PubMed's order; median time to rank 50 papers | At least 0.05 above PubMed's order; median at most 15 s | 0.896 against 0.806 (+0.090); median 10.7 s |
| Answers (M2) | Questions answered on two live runs; unsupported quotes in the developer's review | At least 7 of 10 each run; 0 unsupported | 10 and 9 of 10; 0 of 35 unsupported |
| Metrics (M5) | Precision and recall on at least 30 abstracts labelled blind by the developer | At least 0.95 and 0.70 | Closed as not passed (2026-12-16): the scorer missed its development bar, so the gate never ran. The M1-metrics gate it replaces closed at 0.897 and 0.603 |

Ten questions is a small set: it can find failures, but it can't prove how the app will do on other questions.

---

## Models (WebLLM and MedCPT)

Two models are in the code, and both are off on the public site. Each runs entirely in the visitor's browser, and the weights come from Hugging Face:

| Model | Runs with | Job | Download | Status |
|---|---|---|---|---|
| **Llama 3.2 3B Instruct** (`Llama-3.2-3B-Instruct-q4f16_1-MLC`) | WebLLM (`@mlc-ai/web-llm` 0.2.89) on WebGPU | Picks the evidence sentence IDs to quote | About 1.8 GB (measured 1,817.5 MB) | M2 signed off; **on**, opt-in (`SHOW_ANSWER = true`) |
| **MedCPT Cross-Encoder**, half precision (`onnx/model_fp16.onnx`) | transformers.js (`@huggingface/transformers` 4.3.2) on WebGPU, in a Web Worker | Scores (question, paper) pairs to reorder the top 50 | About 220 MB | Gate passed 2026-12-13; **off** (`SHOW_MEDCPT = false`) |
| MedCPT Cross-Encoder, 8-bit (`onnx/model_quantized.onnx`) | transformers.js on the CPU | The same job | About 110 MB | Failed on speed (about 119 s for 50 papers against 15 s); not used on WebGPU |
| Scripted fake model | `web/components/answer/test-model.ts` | Stands in for Llama in tests and the fake-model build | none | Tests only |

The MedCPT weights are the developer's ONNX copy, `datagodzilla/MedCPT-Cross-Encoder-ONNX`, loaded by a pinned commit, never by branch. It was converted from NCBI's model at a pinned revision, and each pair is cut to 512 tokens.

Before Llama was chosen, a four-model trial also ran Qwen2.5-1.5B, Phi-3.5-mini and Qwen2.5-3B through WebLLM.

### Browser and hardware needs

Both models need WebGPU. These are the rules in the code:

| Feature | Needs | Without it |
|---|---|---|
| Answer (Llama) | WebGPU; WebLLM reports a missing `shader-f16` as no WebGPU | The button is disabled with "This browser has no WebGPU, so it can't write an answer." Out of memory or a lost device gives "No answer this time." |
| MedCPT | A WebGPU adapter with the `shader-f16` feature; there is no WebAssembly fallback | No switch, PubMed's order and no message |

Weights are cached by the browser, so a visitor pays each download once, not once per question. MedCPT's speed was measured on one machine.

> **Note**
> Ollama isn't in the code. The project rules allow it for development only, and the public build leaves it out.

---

## Guardrails

Four kinds of guard protect the site. Each is code with its own tests, and none can be turned off from the page.

### Input guard

`web/lib/guards/input.ts` looks for these identifier patterns and stops the question if any matches. Findings keep the kind and position only, never the matched text:

| Kind | Matches |
|---|---|
| `mrn` | "MRN" or "medical record number / no. / #", followed by an ID |
| `ssn` | `ddd-dd-dddd` |
| `email` | An email address |
| `phone` | `(ddd) ddd-dddd` or `ddd-ddd-dddd` (also with dots or spaces) |
| `date` | `d/m/yy` style dates, ISO dates, "Month d, yyyy", and the words "DOB" or "date of birth" |

### Scope guard

`web/lib/guards/scope.ts` refuses questions that ask for advice about a person, in this order: treatment wording ("should I start", "what dose", "prescribe"), advice wording ("what should"), prognosis ("survival" or "prognosis" with a word that refers to a person, such as "my", "her" or "the patient"; "life expectancy", "curable", "chances of" and "how long will" always), and diagnosis ("diagnose me", "do I have"). Research questions pass. "US" stays the country, and Roman numerals such as "type I" aren't read as "I".

### Output guard

`web/lib/guards/output.ts` drops a quote that carries any identifier pattern above, or advice wording:

| Code | Wording |
|---|---|
| `advice:you_should` | "you / she / he / they / we / the patient should" |
| `advice:consider` | "consider starting / adding / stopping / switching" |
| `advice:recommend` | "recommend", "recommended", "recommends" and other words starting with "recommend" |
| `advice:should_start` | "should start / receive / get / undergo" |

### Citation and relevance checks

Every quote must be a sentence from this search, cited by its ID, and the relevance check drops a pick when neither the sentence nor its paper's title holds a word from the question (`web/lib/answer/checks.ts`). The model's text is never shown, and abstracts are passed to it as quoted data with marker strings stripped, so instructions hidden in an abstract can't close the block early.

### Budgets

The budgets live in `web/lib/config.ts` and change only by decision spec:

| Setting | Value | Purpose |
|---|---|---|
| `MAX_QUERY_TRIES` | 3 | Most PubMed queries per question |
| `MAX_QUERY_TERMS` | 6 | Most phrases in the first query, and most words per phrase |
| `MIN_RESULTS` | 1 | The first query that finds any paper is used |
| `RETMAX` | 100 | Most PMIDs per search |
| `PAGE_SIZE` | 10 | Results per page |
| `RATE_PER_SECOND` | 3 | Most NCBI requests a second from each browser |
| `REQUEST_TIMEOUT_S` | 15 | Limit on each PubMed or iCite request |
| `RETRY_BACKOFF_MS` | 1000 | Wait after a 429 before the one retry |
| `SENTENCES_PER_PAPER` | 3 | Highlighted sentences per card, and most evidence sentences per paper |
| `ANSWER_PAPERS` | 8 | Papers the fill pass draws evidence from |
| `MAX_ANSWER_SENTENCES` | 8 | Most evidence sentences offered to the model |
| `MAX_ANSWER_TOKENS` | 1500 | Token cap for the evidence estimate and the model's reply |
| `MAX_SYNTH_ATTEMPTS` | 2 | Most `generate` attempts |
| `MAX_QUOTED_SENTENCES` | 4 | Most quotes in one answer |
| `ANSWER_TIMEOUT_S` | 90 | Covers all attempts; starts after the model loads |
| `RECURSION_LIMIT` | 30 | LangGraph's step limit for each half |
| `RERANK_TOP` | 50 | Papers MedCPT reorders |
| `RANK_TIMEOUT_S` | 60 | MedCPT ranking budget, counted after the model loads |
| `EVAL_RANK_TIMEOUT_S` | 180 | Ranking budget in the MedCPT eval build only |
| `MEDCPT_LOAD_TIMEOUT_S` | 300 | MedCPT load budget, 4 times one measured cold load, rounded up |
| `MEDCPT_MAX_TOKENS` | 512 | Tokens per (question, paper) pair |

---

## Feature Switches and Build Flags

Four switches in `web/lib/config.ts` decide what the public site shows. Each changes only by a decision row that names a passing result:

| Switch | Value | What it controls | What turns it on |
|---|---|---|---|
| `SHOW_ANSWER` | `true` | The answer panel and its button | Turned on by a decision row naming both passing M2 gate runs and the developer's review with 0 unsupported claims. Rollback: set `false` with its own decision row |
| `SHOW_METRICS` | `false` | Reported numbers on cards and in the table | A decision row naming a passing metrics result |
| `SHOW_MEDCPT` | `false` | The "Rank with MedCPT" switch | A decision row naming a passing score-rank result |
| `SHOW_ANSWER_METRICS` | `true` | The answer's score chips, table and summary, only where the answer is shown | On, with the answer. Rollback: set `false` |

Test and eval builds turn features on with these build flags instead:

| Build flag | Set by | Turns on |
|---|---|---|
| `NEXT_PUBLIC_TEST_SHOW_METRICS=1` | `npm run build:metrics-on`, unit tests | Reported numbers |
| `NEXT_PUBLIC_TEST_SHOW_ANSWER=1` | `build:fake-model`, `build:answers-eval` | The answer panel |
| `NEXT_PUBLIC_TEST_FAKE_MODEL=1` | `build:fake-model` | The scripted test model in place of WebLLM |
| `NEXT_PUBLIC_ANSWER_EVAL_HOOK=1` | `build:answers-eval` | Held-back details as data attributes, for the live answer eval |
| `NEXT_PUBLIC_TEST_MEDCPT=1` | `build:medcpt-eval` | The MedCPT switch, with no load limit and the 180 s ranking budget |

> **Warning**
> Never set a test-only build flag for a deployed build. CI runs the metrics-off browser tests against the deployed build, so they fail if metrics are shown or the answer panel is missing, and `check-medcpt-output.mjs` fails a public build that carries the MedCPT worker or the ONNX runtime.

The two other environment variables, `NEXT_PUBLIC_BASE_PATH` and `LANGSMITH_API_KEY`, are in [Configuration](#configuration).

---

## Tracing and Diagnostics

The public site sends no traces anywhere. LangSmith isn't in the site's bundle; it runs only in Node, in the eval scripts.

Instead, the page keeps a local run log in `web/lib/diagnostics.ts`:

| Property | Value |
|---|---|
| What is kept | For each run: the time, each step's name, time in ms and code, and the result count |
| What is never kept | The question text, the queries and any article text |
| How many runs | The last 50 (`MAX_RUNS`); the 51st removes the oldest |
| Where | This browser's `localStorage`, key `papergraph-lite:diagnostics:v1` |
| Controls | "Diagnostics (kept in this browser only)" panel, with Download and Clear |

If storage is blocked, nothing is kept and nothing breaks.

---

## Evaluation

Evals run in Node on the developer's Mac or in GitHub Actions, never in the visitor's browser. The npm scripts in `web/package.json` turn live runs into the committed summaries in `eval/results/`:

| Script | Measures or does |
|---|---|
| `score:search` | The M1 search score: runs the 10 questions live, saves the PMIDs and lists unrated top-5 papers. `-- --from <file>` re-scores a saved run |
| `score:metrics` | The metric score: precision and recall of reported numbers against the developer's labels |
| `pick:test-pmids` | Picks and freezes the test PMIDs for a metric gate |
| `eval:answers` | The M2 answer numbers from the newest `answers-*.json`, with an upload to the LangSmith dataset `papergraph-lite-questions` when a key is set |
| `eval:search:weekly` | The weekly live search run |
| `eval:search:upload` | Sends the weekly run to the LangSmith dataset `papergraph-lite-search` |
| `rank:sheet`, `rank:merge` | The MedCPT blind rating sheet, and merging new ratings into `eval/rank_relevance.json` |
| `score:rank` | The MedCPT score: nDCG@10 against PubMed's order, and ranking speed |

The gold files and results in `eval/` hold IDs, PMIDs, ratings and scores only, never article text:

| File | Holds |
|---|---|
| `eval/questions.json` | The 10 test questions, written before any results were seen |
| `eval/relevance.json`, `eval/rank_relevance.json` | The developer's ratings (0, 1 or 2) for the search gate and, blind, for the MedCPT gate |
| `eval/metric_labels*.json`, `eval/metric_test*_pmids.json` | Metric labels and the frozen test PMIDs |
| `eval/answer_review*.json` | The developer's reviews of the answer gate runs |
| `eval/medcpt_pairs.json`, `eval/medcpt_reference_scores.json` | Synthetic pairs and NCBI's reference scores for the MedCPT copy check |
| `eval/deploys.json` | Deploy history for the `/admin` page |
| `eval/results/` | One file per run: `score-search`, `score-metrics`, `answers-summary`, `model-trial`, `rank-run` and `score-rank` |
| `eval/schema.md` | Every file format and scoring rule |

The weekly search eval, `.github/workflows/search-eval.yml`, runs every Monday at 06:00 UTC or by hand, never on a push. It has a 15-minute timeout, keeps its score file as a 90-day artifact, and is the only workflow that reads a secret (`LANGSMITH_API_KEY`, in its upload step). Without the key the upload skips, and inside Actions it prints a warning.

The `/admin` page is built at deploy from the committed files in `eval/results/` and `eval/deploys.json`, public fields only. It shows search, answers, rank and metrics sections, the checks, the deploy history and a public-page notice.

---

## Prerequisites

You need these to build and test the site:

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 22 | What CI uses |
| npm | Comes with Node | Installs from `web/package-lock.json` |
| Python | 3.11 | What CI uses for the Python tests (`pyproject.toml` asks for 3.10 or later) |
| Chromium for Playwright | Installed by `npm --prefix web run test:install` | Browser tests only |
| A browser with WebGPU | — | Only for the answer and MedCPT in test and eval builds; search needs none |
| Local OMOP vocabulary | Postgres `ohdsi_learning` | Only for `make omop-file`, with `requirements-omop.txt` (`psycopg[binary]` 3.3.10, `click` 8.5.1) |

No API keys are needed to run or build the site.

---

## Installation

From the project root, install the site and the Python test tools:

```bash
npm --prefix web ci                       # install from the lockfile

python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r requirements-dev.txt
```

These are the main runtime dependencies, pinned in `web/package.json`:

| Package | Purpose |
|---|---|
| `next`, `react`, `react-dom` | Static site and UI |
| `@langchain/langgraph`, `@langchain/core` | The fixed graph, browser build |
| `@mlc-ai/web-llm` | Runs Llama 3.2 3B on WebGPU |
| `@huggingface/transformers` | Runs MedCPT in a Web Worker |
| `@base-ui/react`, `shadcn`, `lucide-react`, Tailwind | UI components and styling |

Python is used only for tests and tools: `requirements-dev.txt` holds `pytest`, `PyYAML` and `markdown-it-py`, and `requirements.txt` holds no app dependencies.

---

## Configuration

The site has no keys and no server settings. These environment variables matter only when you build, evaluate or run the local tools:

| Variable | Used by | Purpose |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | `npm run build` | The site's path prefix. CI sets `/papergraph-lite` for GitHub Pages; unset means the root |
| `LANGSMITH_API_KEY` | `eval:answers`, `eval:search:upload` | Uploads eval results to LangSmith. Node only, never in the site; with no key the upload skips and says so |
| `PY` | `make` targets | Which Python to use, for example `make summary PY=.venv/bin/python` |
| `OHDSI_DB_URL`, `PG*` | `scripts/build_mesh_omop.py` | The local vocabulary database. `make omop-file` clears `OHDSI_DB_URL` and connects as `omop_agent_ro` over the Unix socket |

Feature switches aren't environment variables: they are constants in `web/lib/config.ts` (see [Feature Switches and Build Flags](#feature-switches-and-build-flags)).

---

## Running the App

### Run locally

From the project root. Node 22 is what CI uses.

```bash
npm --prefix web ci                       # install from the lockfile
npm --prefix web run dev                  # dev server
npm --prefix web test                     # unit tests (Vitest), no network
npm --prefix web run typecheck
npm --prefix web run lint
NEXT_PUBLIC_BASE_PATH=/papergraph-lite npm --prefix web run build   # static export, as CI builds it
npm --prefix web run check:css            # after a build: confirms Tailwind compiled
npm --prefix web run test:install         # once: installs Chromium for Playwright
npm --prefix web run e2e                  # browser tests, with every outside service faked
```

The Python tests cover the issue log in `00_LOGS/`, the progress-record scripts, the pre-push check, the MeSH-to-OMOP builder and the MedCPT tools (CI uses Python 3.11):

```bash
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

On Apple Silicon with an Intel Homebrew shell, prefix commands with `arch -arm64`.

### Makefile targets

Run these from the project root:

| Target | Does |
|---|---|
| `make traceability` | Milestones × decision specs × tasks, red, yellow or green, into `00_PROJECT_STATUS/TRACEABILITY_MATRIX.html` |
| `make summary` | Runs `traceability`, then builds the hub with a tab per progress record, `00_PROJECT_STATUS/PROJECT_SUMMARY.html` |
| `make check-committed` | Lint, type check, unit tests and pytest on exactly what's committed (`HEAD`). Run it before every push |
| `make omop-file` | Builds the MeSH-to-OMOP file into `data/local/` (local only, never committed) with the read-only role over the Unix socket |

### Test and eval builds

Each extra build writes to its own folder, and none is ever deployed (CI uploads only `web/out/`):

| Script | Output folder | Used by |
|---|---|---|
| `npm run build` | `web/out/` | The deployed site and the metrics-off browser tests |
| `npm run build:metrics-on` | `web/out-metrics-on/` | Metric browser tests |
| `npm run build:fake-model` | `web/out-fake-model/` | Answer-screen browser tests |
| `npm run build:answers-eval` | `web/out-answers-eval/` | The live answer eval (`playwright.answers-live.config.ts`) |
| `npm run build:medcpt-eval` | `web/out-medcpt-eval/` | The live MedCPT run (`playwright.medcpt-live.config.ts`) |
| `npm run build:e2e` | All three CI builds | Runs `build:metrics-on`, `build:fake-model`, then `build` |

---

## Using PaperGraph Lite

The [user manual](00_DOCUMENTS/USER_MANUAL_12102026.md) has worked examples with screenshots. This is the short version.

### 1. Ask a question

Type a research question in plain English in "Your question" and choose Search PubMed. Never type patient information. To see the site work first, click one of the three questions under "Try an example:":

- "How well does the LACE index predict hospital readmission compared with machine learning models?"
- "Does vitamin D supplementation reduce fracture risk in older adults?"
- "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?"

### 2. Read the search line

The line under "Query sent to PubMed (you can edit it)" is the exact search the site sent. If it dropped a word you need, edit it and choose Search with this query.

**Example input and output** (from the user manual; PubMed counts change daily):

```text
Question:  How well does the LACE index predict hospital readmission compared with machine learning models?
Search:    lace index hospital readmission machine learning
Count:     12 papers found, showing 12 of 12   (2026-12-12)
```

On a larger result the count line reads, for example, "PubMed order · 968 papers found · showing 1–10 of 100", with page controls above and below the list.

### 3. Read the results

Start with the highlighted sentences on each card, then check the labels:

| What you see | What it means | What to do |
|---|---|---|
| Highlighted sentences | The abstract sentences that best match your question | Read them first, then read the paper before you rely on one |
| Possible inclusion or exclusion criteria | Sentences that name who was included, excluded or eligible | Confirm the criteria in the full paper |
| Study-type label | From PubMed's article types or MeSH terms; hover to see which | Confirm the design in the abstract |
| "Not labelled" | Neither source gave a study type | Judge the design from the methods |
| "Retracted" | PubMed's record says the paper was retracted | Don't cite it or build on it |
| Citation count | How often the paper is cited, from NIH iCite | Use it as context, not as a measure of quality |
| "Not available" | iCite has no count for this paper | Treat it as unknown, not zero |
| Comparison table | Year, study type and citations for the papers on the page | Filter by study type and year; a filter change returns you to page 1 |
| Page controls, ↑ and ↓ buttons | "Showing 1–10 of 100", Previous, "Page 1 of 10", Next; Back to top and Go to bottom | Page through before you conclude a paper is missing |
| Patient-information stop | The question looked like it held identifiers or asked for advice about a patient, so nothing was sent | Remove the details and ask a research question |
| PubMed unavailable | PubMed didn't respond | Retry; the question doesn't need changing |

### 4. The answer button (test and eval builds only)

Where the answer is shown, the button reads "Write a short answer (downloads about 1800 MB)". The first click downloads the model, with progress shown, then the panel shows up to 4 quoted sentences with their labels, or one of the endings in [Step 11](#step-11--findings-and-summary-code-after-the-graph). Each quote links to its paper's card.

The page doesn't keep what you read: article text stays in the browser's memory and is gone when you close the page.

---

## Routes and Outside Endpoints

PaperGraph Lite has no API of its own. It has two pages, and it calls three outside services from the browser.

### Routes

Both pages are static files under the base path (`/papergraph-lite` on GitHub Pages):

| Route | Page |
|---|---|
| `/` | The search page: question box, results, comparison table, diagnostics and notices |
| `/admin/` | The admin page, built at deploy from committed results |

### `GET esearch.fcgi`

Finds the PMIDs for one query:

```text
https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=<query>&retmax=100&sort=relevance&retmode=json&tool=papergraph-lite
```

The client reads `esearchresult.idlist`, `count` and `querytranslation`. An `ERROR` field, an unreadable reply or a non-2xx status becomes "PubMed unavailable".

### `GET efetch.fcgi`

Fetches the records, up to 200 PMIDs per call:

```text
https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=<pmid>,<pmid>,...&retmode=xml&tool=papergraph-lite
```

The parser keeps, for each record: PMID, title and its source, abstract parts with labels, MeSH terms, keywords, article types, journal, year and the retraction flag. All text is plain text, never HTML.

### `GET /api/pubs` (iCite)

Fetches citation counts for every PMID on the list:

```text
https://icite.od.nih.gov/api/pubs?pmids=<pmid>,<pmid>,...&fl=pmid,citation_count
```

The reply's `data[]` rows give `pmid` and `citation_count`. Only whole, non-negative counts are kept.

### Model file hosts

These hosts serve files only, and only when the answer or MedCPT is on:

| Origin | Serves |
|---|---|
| `https://huggingface.co` | Model weights: Llama (`mlc-ai`) and the MedCPT ONNX copy, pinned by commit |
| `https://us.aws.cdn.hf.co` | Hugging Face's download CDN, where weight requests are redirected |
| `https://raw.githubusercontent.com` | WebLLM's compiled WebGPU model library |

### The allowlist

`ALLOWED_ORIGINS` in `web/lib/config.ts` lists the 5 origins above, and the content security policy repeats them in `connect-src`. Every request goes through `allowedFetch`, which needs an exact origin match and sends `redirect: "error"`, `credentials: "omit"` and `referrerPolicy: "no-referrer"`. Inside the MedCPT worker, which the page's `<meta>` policy doesn't reach, `web/lib/rank/worker-fetch.ts` repeats the check.

---

## Project Structure

The repository is laid out like this:

```text
PAPERGRAPH_LITE/
│
├── web/                          The Next.js static site
│   ├── app/                      page.tsx (search), admin/page.tsx (/admin), layout.tsx (shell, CSP)
│   ├── components/               results/, answer/, admin/, notices, diagnostics panel, ui/ (shadcn)
│   ├── lib/                      graph.ts, config.ts, net.ts, pubmed/, evidence/, guards/, answer/, rank/, admin/
│   ├── tests/                    Unit tests (Vitest, jsdom) on synthetic fixtures
│   ├── e2e/                      Browser tests (Playwright), and the live answer, model-trial and MedCPT runs
│   ├── scripts/                  Test and eval builds, post-build checks, scoring and upload scripts
│   └── package.json              Pinned dependencies and the npm scripts
│
├── .github/workflows/
│   ├── ci.yml                    Checks, the Pages build and the deploy job
│   └── search-eval.yml           Weekly live search eval (Mondays 06:00 UTC)
│
├── docs/
│   ├── specs/                    The project spec, the decision specs and the decision template SPEC-NNN-decision.md
│   ├── architecture/             MULTI_AGENT_WORKFLOW.md, the design spec, figures/, reuse_manifest.json
│   ├── superpowers/plans/        Build plans for each milestone and large spec
│   ├── briefs/                   Licence briefs and the OHDSI forum question
│   └── PaperGraph-Lite-Coach_docs/  Coach session outputs
│
├── eval/                         Gold sets, ratings, reviews, deploy history and results/ (IDs and scores only)
├── data/                         README.md only is committed; local/ holds the MeSH-to-OMOP file (gitignored)
├── scripts/                      Progress hub, traceability matrix, pre-push check, MeSH-to-OMOP builder
├── tests/                        Python tests for the scripts, the issue log and the MedCPT tools
├── tools/medcpt/                 MedCPT to ONNX conversion and reference scores (development only)
│
├── 00_DOCUMENTS/                 User manual, project documentation, an explainer of how evidence sentences are chosen
├── 00_PROJECT_STATUS/            One status file per session, the summary hub and the traceability matrix
├── 00_PROJECT_TRACKER/           tasks.yaml, decisions.md, tracker, dashboard, deferred minors
├── 00_LOGS/                      The issue log (one file per issue, index in README.md) and lessons
├── 00_IMAGES/                    Screenshots and figures for the manual and marketing
├── 00_ETL/                       Environment setup log and milestone chart images
├── marketing/                    Blog drafts, brochure, pamphlets, white paper, brand guide
│
├── CLAUDE.md                     Rules for working on this project
├── Makefile                      traceability, summary, check-committed, omop-file
├── LICENSE                       Apache License 2.0
├── NOTICE                        Third-party data and the answer model's licence
├── pyproject.toml                pytest settings and markers
├── requirements-dev.txt          pytest, PyYAML, markdown-it-py
├── requirements-omop.txt         psycopg, click (MeSH-to-OMOP builder only)
└── requirements.txt              No app dependencies; points to web/package.json
```

**Not committed** (gitignored):

- `reference/` — unchanged PaperGraph files, read-only
- `data/local/` — the MeSH-to-OMOP file; `data/raw/` and `data/processed/`
- `evals/` — never published from PaperGraph
- `eval/results/answers-*.json` — the full live answer files, which hold question text and model claims (only `answers-summary-*.json` is committed)
- `eval/weekly/` — the weekly run's score file, written by CI and kept as an artifact
- `web/out/` and the `web/out-*` test builds, `web/public/ort/`, `node_modules/`, `.next/`
- `tools/medcpt/build/` — MedCPT conversion output, uploaded to Hugging Face
- `00_PROJECT_STATUS/archive/` and the Archify receipts, which record local paths
- `.env` and `.env.*`, `.venv/`, `.claude/settings.local.json`, `.docwriter_backups/`, `.superpowers/`, `.archify/`

---

## Data Sources

The site stores no data. Each source is read as follows:

| Source | How it's used | Stored? |
|---|---|---|
| PubMed (NCBI E-utilities) | Searched and fetched live from the visitor's browser | Never. Article text stays in the page's memory |
| NIH iCite | Citation counts, fetched live | Never |
| Eval gold files (`eval/`) | Questions, the developer's ratings, labels and reviews, as IDs, PMIDs and numbers | Committed, with no article text |
| MeSH-to-OMOP file | MeSH descriptor codes mapped to standard OMOP `concept_id` values, built from the local OMOP vocabulary by `make omop-file` | Local only, under `data/local/`; never committed or published. The site has no OMOP feature |
| Test fixtures | Synthetic PubMed XML and answer fixtures in `web/tests/fixtures/` | Committed; synthetic only |

No patient data, MIMIC or other credentialed data is used anywhere.

---

## Caveats and Limitations

### Clinical and compliance

> **This is a research tool, not for patient care or clinical decisions. Don't enter patient information.**

1. **No person reviews each live answer.** Answers are opt-in, must pass every check, and carry a label saying a small AI model picked the sentences and no person reviewed the choice.
2. **The input guard matches fixed patterns.** It looks for MRNs, SSNs, email addresses, phone numbers and dates; anything outside those patterns isn't caught. Never test it with real details.
3. **What the site sends.** Search terms go to NCBI. The PMIDs found go to NCBI and to NIH iCite. Each service can see the visitor's IP address. When the answer is on, the model files come from Hugging Face and GitHub hosts, which also see the IP address, but the question, abstracts and answer are never sent to them.
4. **The data isn't covered by this repository's licence.** PubMed data is courtesy of the U.S. National Library of Medicine. NLM doesn't claim copyright on abstracts, but publishers or authors may; abstracts are shown live with a link to PubMed and never stored.
5. **No endorsement.** NLM and NCBI don't endorse this product.
6. **Citation counts are context, not quality.** A missing count means unknown, not zero.

### Technical

7. **PubMed changes daily.** The same question can return different papers and counts, so quote a count only with its date.
8. **The query rules pick words by position, not meaning.** A word the search needs can drop out, so read the search line every time.
9. **The live answer has been tested in the browser tests with a scripted model, not yet run by a person on the public site.** A real answer needs WebGPU and a download of about 1.8 GB.
10. **A weekly run can come back incomplete** until the developer rates the newly seen top-5 papers.
11. **The LangSmith upload skips without its secret.** Inside Actions the skip now prints a warning, but no test can check a GitHub secret.
12. **MedCPT's speed was measured on one machine,** and only for `shader-f16` WebGPU adapters.
13. **Ranking quality rests on one rater:** the developer rated 138 pairs for 10 questions, blind.
14. **Ten test questions is a small set.** It can find failures but can't prove how the app does on other questions.
15. **Real builds and browser tests run only in the developer's terminal or CI,** because Claude Code's sandbox can't bind a port.
16. **Figure 4 passed every automated check, including a browser check,** but no one has reviewed it visually.
17. **The answer needs WebGPU and about 1.8 GB.** A browser without WebGPU gets search only.

---

## Extending the App

Every change below needs a decision spec in `docs/specs/` before any code (copy `docs/specs/SPEC-NNN-decision.md`). The architecture spec's Change Control section sets the order:

1. A change of model, data source, host or origin, guardrail, budget or deploy target needs a decision spec first.
2. New outside origins go in `ALLOWED_ORIGINS` and the content security policy together, in the same change.
3. Update [ARCHITECTURE_DESIGN_SPEC.md](docs/architecture/ARCHITECTURE_DESIGN_SPEC_12122026.md) in the same change.

Work follows the project's loop: spec first, then failing tests, then code, and never a lowered threshold or a weakened test.

### Add a graph step

Add the node and its edges in `web/lib/graph.ts`, and its test in `web/tests/graph.test.ts`. Record a decision spec if the step changes a budget, a model, a network address or a guardrail, and update [MULTI_AGENT_WORKFLOW.md](docs/architecture/MULTI_AGENT_WORKFLOW.md).

### Add an outside origin

Add it to `ALLOWED_ORIGINS` in `web/lib/config.ts`. The content security policy is built from that list in `web/lib/net.ts`, so both change together. The privacy notice and `web/e2e/privacy-requests.spec.ts` must name every host the page contacts.

### Turn on a switch

Set the switch in `web/lib/config.ts` only with a decision row that names the passing result (see [Feature Switches and Build Flags](#feature-switches-and-build-flags)). `SHOW_MEDCPT` has one more step: the decision that sets it to `true` must update the build guard in `web/components/results/rank-switch.tsx`, and `web/tests/rank/medcpt-build-guard.test.ts` fails until it does.

---

## Status and Changelog

**Current status:** the project is concluded. On 2026-12-19 the developer closed release 1 as final, so the site as it is now is the finished product, no new features are planned, and any later change starts with a new decision. M0 to M4 are signed off, the developer released the site on 2026-12-06, and the tracker is at 92.6% (88 of 95 points, 5 of 6 gates), counting the new design and the paper details as done work. It stays below 100% because a parked backlog task (shipping MedCPT ranking) is in the count, not because work was lost. Since 2026-12-17 the public site offers the cited answer: after a search, a visitor can click to download the model and get a short answer quoted from the abstracts. Since 2026-12-19 the site has a new design in light and dark, with a Light/Dark switch, bundled Geist fonts, a "How it works" strip and three columns on wide screens; only the look changed, not the search, the checks or the sites it may reach. Later the same day, paper cards gained the author line, the DOI, MeSH terms, a Cite panel and a Copy PMID button, and the sidebar gained a chart of results by year and filters for study type and retracted papers. These come from the PubMed record the site already fetches, so nothing new leaves the browser, and the answer model doesn't see them. M5 metrics is closed as not passed for this release. Having the browser model label each number didn't reach the accuracy bar, so M5 then tried a small scorer trained in the repository, with no model at run time: code would list every number in an abstract sentence, the scorer would pick which ones to keep, and code would check every pick. The scorer's code stays in the repository, but the site doesn't use it. The scorer was trained once on the labelled abstracts and missed the accuracy bar. It was nearly always right when it kept a number (precision 0.93 to 1.00), but it kept only a third to a half of them (recall 0.35 to 0.50, against 0.75). The developer closed the metrics gate as not passed, so key study numbers stay off in this release, and on 2026-12-17 the developer decided not to reopen it. Two ways to try again (balanced cross-validation by paper, and more labelled abstracts) are parked in the issue log for a later release. Start with [PROJECT_STATUS.md](00_PROJECT_STATUS/PROJECT_STATUS_12192026_1309.md) when you come back to the project.

CI runs in `.github/workflows/ci.yml` on GitHub: pushes to `main` deploy once their checks pass, when the `PAGES_ENABLED` repository variable is on (on since 2026-12-06; off from 04:02 to about 04:59 UTC on 2026-12-10, after the cited answer went live before the M2 gate). Run `make check-committed` before every push.

The milestones and their sign-offs:

| Milestone | Signed off by the developer | Gate |
|---|---|---|
| M0 Foundation | 2026-12-01 | The static site builds and opens under its repository path, holds no keys and blocks every other address; CI's commands pass on the developer's Mac |
| M1 Live search | 2026-12-04 | At least 8 of 10 questions with a relevant paper in the top 5; with metrics off, the query rules, parsing, request limits, highlighting, results screen, guards and diagnostics pass their tests |
| Release | 2026-12-06 (released) | Search on, metrics off |
| M2 Cited answer | 2026-12-11 | Every answer shown passes all checks, at least 7 of 10 answered on two live runs, no unsupported claims; the checks, graph limits, answer label and eval uploads pass their tests |
| M3 Better ranking and concepts | 2026-12-12 | MedCPT switch decided from the results; OMOP file decision; ranking is repeatable and falls back to PubMed's order, and the OMOP file holds whole-number IDs only |
| M4 Admin | 2026-12-13 | `/admin` shows each score with its date, pull requests can't deploy or read secrets, and the privacy notice matches the site's real requests |
| M5 Metrics (new approach) | Closed as not passed (2026-12-16) | Precision at least 0.95 and recall at least 0.70 on at least 30 abstracts, on a fresh frozen set labelled blind by the developer |
| Closure | 2026-12-19 (release 1 final) | The live site is the finished product; key study numbers and MedCPT ranking stay off, and the parked MedCPT task stays in the count |

---

## References

### Project documents

Start with these three files:

| Read | For |
|---|---|
| [`00_PROJECT_STATUS/PROJECT_STATUS.md`](00_PROJECT_STATUS/PROJECT_STATUS_12192026_1309.md) | **Start here when you come back to the project:** the final status at closure |
| [`00_PROJECT_TRACKER/tasks.yaml`](00_PROJECT_TRACKER/tasks.yaml) | Tasks with evidence |
| [`CLAUDE.md`](CLAUDE.md) | Rules for working on this project |

Every spec, build plan and design document, with what each is for, is in the collapsed table:

<details>
<summary>Specs, build plans and project files</summary>

| Read | For |
|---|---|
| [`docs/specs/SPEC-000-template-baseline.md`](docs/specs/SPEC-000-template-baseline.md) | What the template decided before this project began |
| [`docs/specs/SPEC-001-project.md`](docs/specs/SPEC-001-project.md) | What the app does, its tests, thresholds and milestones |
| [`docs/specs/SPEC-002-browser-only-stack.md`](docs/specs/SPEC-002-browser-only-stack.md) | The browser-only design, and the template choices it changes |
| [`docs/specs/SPEC-003-summary-hub-from-template.md`](docs/specs/SPEC-003-summary-hub-from-template.md) | The summary hub and traceability matrix, from `_TEMPLATE` |
| [`docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md`](docs/specs/SPEC-004-ncbi-tool-only-and-data-notice.md) | The NCBI tool name and the data notice on every page |
| [`docs/specs/SPEC-005-pubmed-request-timeout-and-backoff.md`](docs/specs/SPEC-005-pubmed-request-timeout-and-backoff.md) | The request time limit and the retry backoff |
| [`docs/specs/SPEC-006-no-langsmith-client-in-the-site.md`](docs/specs/SPEC-006-no-langsmith-client-in-the-site.md) | LangSmith in the site's bundle, and the key scan (amended: option B) |
| [`docs/specs/SPEC-007-cap-the-first-query-at-6-terms.md`](docs/specs/SPEC-007-cap-the-first-query-at-6-terms.md) | The 6-term cap on the first PubMed query |
| [`docs/specs/SPEC-008-more-personal-words-in-the-scope-guard.md`](docs/specs/SPEC-008-more-personal-words-in-the-scope-guard.md) | More words that refer to a person in the scope guard |
| [`docs/specs/SPEC-009-hub-shows-points-per-milestone.md`](docs/specs/SPEC-009-hub-shows-points-per-milestone.md) | Points per milestone in the summary hub |
| [`docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md`](docs/specs/SPEC-010-metric-gate-on-a-fresh-test-set.md) | The metric gate scored on a fresh, frozen test set |
| [`docs/specs/SPEC-011-publish-search-with-metrics-off.md`](docs/specs/SPEC-011-publish-search-with-metrics-off.md) | Search published with metrics off; metrics get their own gate |
| [`docs/specs/SPEC-012-more-study-types-and-readable-missing-titles.md`](docs/specs/SPEC-012-more-study-types-and-readable-missing-titles.md) | More study types and readable missing titles |
| [`docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md`](docs/specs/SPEC-013-close-the-m1-metrics-gate-as-not-passed.md) | The metrics gate closed as not passed; metrics move to M5 |
| [`docs/specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md`](docs/specs/SPEC-014-llama-3-2-3b-as-the-answer-model.md) | Llama-3.2-3B as the answer model |
| [`docs/specs/SPEC-015-allow-webassembly-for-the-answer-model.md`](docs/specs/SPEC-015-allow-webassembly-for-the-answer-model.md) | The content security policy allows WebAssembly for the answer model |
| [`docs/specs/SPEC-016-message-for-not-enough-evidence.md`](docs/specs/SPEC-016-message-for-not-enough-evidence.md) | The message shown when the abstracts hold too little evidence |
| [`docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md`](docs/specs/SPEC-017-grounding-checks-the-questions-content-words.md) | Closed: grounding ignores framing words and the eval records the missing words, both built; its two other decisions were overtaken by the extractive answer |
| [`docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md`](docs/specs/SPEC-018-evidence-covers-the-questions-content-words.md) | The evidence covers the question's content words |
| [`docs/specs/SPEC-019-answer-off-until-the-m2-gate.md`](docs/specs/SPEC-019-answer-off-until-the-m2-gate.md) | The answer stays off the public site until the M2 gate |
| [`docs/specs/SPEC-020-grounding-retry-names-the-sentences.md`](docs/specs/SPEC-020-grounding-retry-names-the-sentences.md) | A grounding retry names the sentences that hold each missing word |
| [`docs/specs/SPEC-021-drop-ungrounded-claims.md`](docs/specs/SPEC-021-drop-ungrounded-claims.md) | Claims that fail grounding are dropped, and the rest are shown with a note |
| [`docs/specs/SPEC-022-topic-words-grounded-in-the-cited-paper.md`](docs/specs/SPEC-022-topic-words-grounded-in-the-cited-paper.md) | Topic words grounded in the cited paper (reverted the same day) |
| [`docs/specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md`](docs/specs/SPEC-023-extractive-answer-quotes-the-chosen-sentences.md) | The answer quotes the sentences the model picks |
| [`docs/specs/SPEC-024-the-search-keeps-the-questions-topic.md`](docs/specs/SPEC-024-the-search-keeps-the-questions-topic.md) | The search keeps the question's topic phrases; background sentences stay out of the evidence |
| [`docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md`](docs/specs/SPEC-025-medcpt-experiment-and-omop-builder-setup.md) | The M3 setup: the MedCPT experiment and the OMOP builder, with one known limit |
| [`docs/specs/SPEC-026-omop-file-stays-local.md`](docs/specs/SPEC-026-omop-file-stays-local.md) | The MeSH-to-OMOP file stays local and is never published |
| [`docs/specs/SPEC-027-medcpt-on-webgpu.md`](docs/specs/SPEC-027-medcpt-on-webgpu.md) | MedCPT retried on WebGPU in half precision, with a load limit (amended: asyncify runtime files) |
| [`docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md`](docs/specs/SPEC-028-agent-hooks-block-pushes-and-merges.md) | Claude Code hooks block agent pushes and merges |
| [`docs/specs/SPEC-029-admin-page-from-committed-results.md`](docs/specs/SPEC-029-admin-page-from-committed-results.md) | The `/admin` page from committed results, and the weekly search eval |
| [`docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md`](docs/specs/SPEC-030-answer-scores-code-summary-pages-and-page-aids.md) | Answer scores, a summary written by code, pages of 10, scroll buttons and example questions |
| [`docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md`](docs/specs/SPEC-031-the-model-labels-numbers-that-code-finds.md) | M5's new approach: the model labels the numbers that code finds (accepted 2026-12-14) |
| [`docs/superpowers/plans/M0_M1_BUILD_PLAN.md`](docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) | The build plan for M0 and M1, and an outline of M2 to M4 |
| [`docs/superpowers/plans/M2_BUILD_PLAN.md`](docs/superpowers/plans/M2_BUILD_PLAN_12082026.md) | The approved M2 build plan (cited answer) |
| [`docs/superpowers/plans/SPEC024_BUILD_PLAN.md`](docs/superpowers/plans/SPEC024_BUILD_PLAN_12102026.md) | The build plan for keeping the question's topic in the search |
| [`docs/superpowers/plans/M3_BUILD_PLAN.md`](docs/superpowers/plans/M3_BUILD_PLAN_12112026.md) | The M3 build plan (MedCPT experiment and OMOP builder) |
| [`docs/superpowers/plans/SPEC027_BUILD_PLAN.md`](docs/superpowers/plans/SPEC027_BUILD_PLAN_12122026.md) | The build plan for MedCPT on WebGPU |
| [`docs/superpowers/plans/M4_BUILD_PLAN.md`](docs/superpowers/plans/M4_BUILD_PLAN_12132026.md) | The M4 build plan (admin page and weekly search eval) |
| [`docs/superpowers/plans/SPEC030_BUILD_PLAN.md`](docs/superpowers/plans/SPEC030_BUILD_PLAN_12132026.md) | The build plan for answer scores, the code-written summary, pages of 10 and page aids |
| [`docs/superpowers/plans/M5_BUILD_PLAN.md`](docs/superpowers/plans/M5_BUILD_PLAN_12142026.md) | The M5 build plan (metrics from model labels) |
| [`00_PROJECT_STATUS/PROJECT_SUMMARY.html`](00_PROJECT_STATUS/PROJECT_SUMMARY.html) | Every progress record in one page (`make summary`) |
| [`docs/architecture/reuse_manifest.json`](docs/architecture/reuse_manifest.json) | The PaperGraph files to reuse, and how |
| [`docs/architecture/MULTI_AGENT_WORKFLOW.md`](docs/architecture/MULTI_AGENT_WORKFLOW.md) | The one fixed graph that runs in the browser |
| [`docs/architecture/ARCHITECTURE_DESIGN_SPEC.md`](docs/architecture/ARCHITECTURE_DESIGN_SPEC_12122026.md) | Every part of the system on one page: where it runs, pinned versions and status |

</details>

### Blog posts

Two posts on the Clinical AI Insider blog present the app under its selling name, PubIntelligence:

| Post | What it covers |
| --- | --- |
| [Introducing PubIntelligence: A PubMed Search That Shows Its Work](https://www.clinicalaiinsider.com/blog/pubintelligence-a-pubmed-search-that-shows-its-work/) | What the app is, how it works in the browser, and a walkthrough of one question |
| [PubIntelligence: How Well It Works and What I Learned Building It](https://www.clinicalaiinsider.com/blog/pubintelligence-how-well-it-works/) | The measured results, what's live, and lessons from the build |

The drafts, figures and publishing steps are in [`marketing/blog/README.md`](marketing/blog/README.md).

### Official documentation

These are the upstream docs for each outside part:

| Resource | URL |
|---|---|
| WebLLM documentation | <https://webllm.mlc.ai/docs/> |
| NCBI E-utilities | <https://www.ncbi.nlm.nih.gov/books/NBK25501/> |
| NCBI disclaimer and copyright notice | <https://www.ncbi.nlm.nih.gov/home/about/policies/> |
| NIH iCite | <https://icite.od.nih.gov/> |
| LangGraph.js | <https://langchain-ai.github.io/langgraphjs/> |
| MedCPT Cross-Encoder on Hugging Face | <https://huggingface.co/ncbi/MedCPT-Cross-Encoder> |
| transformers.js | <https://huggingface.co/docs/transformers.js> |
| WebGPU API (MDN) | <https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API> |
| Llama 3.2 licence | <https://www.llama.com/llama3_2/license/> |
| Llama 3.2 Acceptable Use Policy | <https://www.llama.com/llama3_2/use-policy/> |

### Key concepts

The terms this README uses:

| Term | Definition |
|---|---|
| PMID | PubMed ID, the number that identifies one PubMed record |
| MeSH | Medical Subject Headings, NLM's controlled vocabulary for indexing PubMed records |
| E-utilities | NCBI's public HTTPS interface to PubMed; this app uses `esearch` and `efetch` |
| iCite | NIH's public service for citation metrics, used here for citation counts |
| nDCG@10 | Normalized discounted cumulative gain over the top 10: how close an order puts the papers rated most relevant to the top, from 0 to 1. Here the ratings are the developer's blind 0 to 2 ratings |
| WebGPU | The browser's interface to the graphics chip, used to run models in the page |
| WebLLM | A library that runs large language models in the browser on WebGPU |
| CSP | Content security policy: the list of origins the browser lets the page contact, set here in a `<meta>` tag |
| Extractive answer | An answer made only of sentences quoted word for word from the sources, with no model-written text |
| Gate | A milestone's "done when", set in advance; it passes only when the developer signs it off in `00_PROJECT_TRACKER/decisions.md` |

### Libraries and models

Versions are as declared in `web/package.json` (a `^` means a compatible range); licences are from each installed package:

| Library or model | Version | Licence |
|---|---|---|
| Next.js (`next`) | 16.4.6 | MIT |
| React (`react`, `react-dom`) | 19.3.0 | MIT |
| LangGraph.js (`@langchain/langgraph`) | 1.7.5 | MIT |
| LangChain core (`@langchain/core`) | 1.5.1 | MIT |
| WebLLM (`@mlc-ai/web-llm`) | 0.2.89 | Apache-2.0 |
| transformers.js (`@huggingface/transformers`) | 4.3.2 | Apache-2.0 |
| Base UI (`@base-ui/react`) | ^1.9.0 | MIT |
| shadcn | ^4.23.0 | MIT |
| lucide-react | ^1.72.0 | ISC |
| Tailwind CSS (`tailwindcss`, `@tailwindcss/postcss`) | 4.3.3 | MIT |
| LangSmith (`langsmith`, dev, evals only) | 0.14.1 | MIT |
| Vitest (dev) | 5.1.2 | MIT |
| Playwright (`@playwright/test`, dev) | ^1.65.0 | Apache-2.0 |
| jsdom (dev) | 29.1.1 | MIT |
| tsx (dev) | 4.23.15 | MIT |
| Llama 3.2 3B Instruct (MLC build `mlc-ai/Llama-3.2-3B-Instruct-q4f16_1-MLC`) | q4f16_1 | Llama 3.2 Community License |
| MedCPT Cross-Encoder (ONNX copy `datagodzilla/MedCPT-Cross-Encoder-ONNX`) | Pinned commit | — |

---

## License

PaperGraph Lite is licensed under the Apache License, Version 2.0 (see [LICENSE](LICENSE)). Copyright 2026 datagodzilla. The [NOTICE](NOTICE) file adds three points:

- **The data isn't covered.** The site fetches records live from PubMed through NCBI's E-utilities and citation counts from NIH iCite. That data isn't part of this repository and isn't covered by its licence. PubMed data courtesy of the U.S. National Library of Medicine.
- **No endorsement.** The National Library of Medicine (NLM) and NCBI do not endorse this product.
- **Built with Llama.** Answers come from Llama 3.2 (Llama-3.2-3B-Instruct, the MLC build `mlc-ai/Llama-3.2-3B-Instruct-q4f16_1-MLC`), which the visitor's browser downloads from Hugging Face and runs locally; the model isn't part of this repository. Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.

---

*Research tool, not for patient care. Don't enter patient information.*
