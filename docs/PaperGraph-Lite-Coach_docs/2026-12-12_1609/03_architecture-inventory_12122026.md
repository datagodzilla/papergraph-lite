# Architecture inventory
*Created: 2026-12-12 16:43 EST*

---

## Max asked: "list all the project architecture elements such as - the client-host architecture, Langsmith, Lama, MedCPT and other models, Pubmed API tools, huggingface weights, WebGPU, WebLLM etc."

*Mode 2: explain (overview). Saved: 2026-12-12 16:43 EST*

**Architecture inventory: every part of PaperGraph Lite, and where it runs.**

I built this from the code, not the references: `web/package.json` (pinned versions), [web/lib/config.ts](../../../web/lib/config.ts), [web/lib/net.ts](../../../web/lib/net.ts), [web/next.config.ts](../../../web/next.config.ts), `.github/workflows/ci.yml`, and the `tools/`, `scripts/` and `eval/` folders. Status is as of today.

![PaperGraph Lite architecture by where each part runs: the visitor's browser runs the static Next.js page, the LangGraph.js graph, WebLLM with Llama 3.2 3B on WebGPU and, behind a flag, MedCPT in a worker; GitHub hosts the code, runs CI and serves the site on Pages; outside services are PubMed E-utilities, iCite, and Hugging Face plus raw.githubusercontent.com for model files; Max's machine runs Playwright evals, LangSmith uploads, the Python MedCPT tools and the MeSH-to-OMOP builder](figures/fig-5-architecture-inventory-where-it-runs.png)

*Figure 5. There is no application server. GitHub only stores and serves files, the visitor's browser does all the work, and Max's machine does development and evals.*

[fig-5-architecture-inventory-where-it-runs.png](figures/fig-5-architecture-inventory-where-it-runs.png)

**Rule:** at run time, only the visitor's browser computes. Everything else is a file host or a public data API on the allowlist.

### 1. Client-host architecture (hosting and delivery)

| Element | What it is | Role here | Status |
| --- | --- | --- | --- |
| **Static export** | Next.js `output: "export"` | Builds the whole site into plain HTML, JS and CSS files, with no server code | Built |
| **GitHub Pages** | Static file host | Serves the files at datagodzilla.github.io/papergraph-lite/ | Live since 2026-12-07 |
| **GitHub Actions CI** | `ci.yml` | Python tests, lint, type check, unit tests, test builds, Tailwind check, browser tests, then deploy | Built; deploys on push to `main` when `PAGES_ENABLED` is on |
| **Next.js 16.4.6 + React 19.3.0** | Web framework and UI library | The page, results screen, answer panel and switches | Built |
| **Tailwind 4.3.3, shadcn, Base UI, lucide** | Styling and UI components | Look and layout | Built |

"Client-host" here means a *thick client and a dumb host*. The host never runs code for a visitor, so there is nothing to scale, secure or pay for on the server side (SPEC-002).

### 2. In-browser application logic

| Element | Package | Role | Status |
| --- | --- | --- | --- |
| **LangGraph.js graph** | `@langchain/langgraph` 1.7.5, `@langchain/core` 1.5.1 | One fixed graph in [web/lib/graph.ts](../../../web/lib/graph.ts). Search half: `input_guard` → `build_query` → `search` → `fetch` → `rank` → `extract`. Answer half: `select_evidence` → `generate` → `verify` → `output_guard` | Built |
| **Query rules** | [web/lib/pubmed/](../../../web/lib/pubmed/) | Turn the question into PubMed key terms, with fallbacks (code, not a model) | Built |
| **Evidence** | [web/lib/evidence/](../../../web/lib/evidence/) | Sentence splitting, highlighting, study type, criteria, metrics | Built |
| **Guards** | [web/lib/guards/](../../../web/lib/guards/) | Input (PHI, empty), scope, output (advice wording, identifiers) | Built |
| **Answer checks** | [web/lib/answer/checks.ts](../../../web/lib/answer/checks.ts) | Citation and relevance per picked sentence (SPEC-023) | Built |
| **Reranking** | [web/lib/rank/](../../../web/lib/rank/) | `rerankTop`, the MedCPT worker and its fetch guard, nDCG scoring | Built behind a flag |

### 3. Models

| Model | Runs with | Job | Weights from | Status |
| --- | --- | --- | --- | --- |
| **Llama 3.2 3B Instruct** (`Llama-3.2-3B-Instruct-q4f16_1-MLC`) | WebLLM `@mlc-ai/web-llm` 0.2.89, on WebGPU | Picks the evidence sentence IDs that answer the question (SPEC-014, SPEC-023) | Hugging Face `mlc-ai/…`, about 1.8 GB | Built; M2 signed off; **off on the public site** (`SHOW_ANSWER = false`) |
| **MedCPT Cross-Encoder** (NCBI) | transformers.js `@huggingface/transformers` 4.3.2 + ONNX Runtime Web, in a Web Worker | Scores (question, paper) pairs to reorder the top 50 (SPEC-025) | Max's ONNX copy `datagodzilla/MedCPT-Cross-Encoder-ONNX`, pinned commit; 8-bit, about 110 MB | Built, CPU; **failed on speed** (119 s vs 15 s); switch off |
| MedCPT fp16 on WebGPU | same, `device: "webgpu"` | Same job, faster | New fp16 file in the same repository, about 220 MB | **Proposed** (SPEC-027) |
| Scripted fake model | [web/components/answer/test-model.ts](../../../web/components/answer/test-model.ts) | Stands in for Llama in tests and the fake-model build | none | Built (tests only) |
| Trial candidates: Qwen2.5-1.5B, Phi-3.5-mini, Qwen2.5-3B | WebLLM | Compared in the four-model trial, then not chosen | Hugging Face | Trial only |

**Not in the code:** Ollama. The project rules allow it for development only, and STACK §7 still lists an Ollama adapter, but [web/lib/answer/model.ts](../../../web/lib/answer/model.ts) has only WebLLM and the fake. I can correct the reference if you want.

### 4. Compute in the browser

| Element | What it is | Used by | Status |
| --- | --- | --- | --- |
| **WebGPU** | Browser access to the graphics chip | Llama via WebLLM; MedCPT under SPEC-027 | Built for Llama; proposed for MedCPT |
| **WebAssembly** | Compiled code the browser runs at near-native speed | WebLLM's model library; ONNX Runtime (MedCPT on CPU), served from the site's own `/ort/` folder (SPEC-025 A1) | Built; allowed by `'wasm-unsafe-eval'` (SPEC-015) |
| **Web Worker** | Background thread | MedCPT scoring, so the page and its timeout stay live (SPEC-025 A2, ISSUE-022) | Built |
| **Browser cache** | Storage for downloaded files | Model weights download once, then load locally | Built-in |

### 5. Outside data APIs (the "tools")

The model has no tools. These are called by code, from the browser:

| Service | Endpoint | Used for | Rules | Status |
| --- | --- | --- | --- | --- |
| **PubMed E-utilities** (NCBI) | `eutils.ncbi.nlm.nih.gov/entrez/eutils`: `esearch` (find PMIDs, JSON, sorted by relevance, up to 100) and `efetch` (titles and abstracts, XML) | Search and fetch steps | `tool=papergraph-lite`, never `email` or `api_key`; 3 requests a second; 15 s timeout; one retry after a 429 | Live |
| **iCite** (NIH) | `icite.od.nih.gov/api/pubs` | Citation counts per paper | Same timeout; metrics stay off until the M1-metrics result passes | Built; **off** (`SHOW_METRICS = false`) |

### 6. Model and file hosts

| Host | Serves | Status |
| --- | --- | --- |
| **huggingface.co** | Model weights: Llama (`mlc-ai`) and MedCPT (Max's ONNX copy, pinned by commit) | On the allowlist |
| **us.aws.cdn.hf.co** | Hugging Face's download CDN, where weight requests are redirected | On the allowlist |
| **raw.githubusercontent.com** | WebLLM's compiled WebGPU model library (`.wasm`) | On the allowlist |

Hugging Face only **stores** files. Nothing runs there.

### 7. Security boundary

| Element | Where | Role |
| --- | --- | --- |
| **`ALLOWED_ORIGINS`** | [web/lib/config.ts](../../../web/lib/config.ts) | The only 5 outside addresses the site may contact: NCBI, iCite, Hugging Face, its CDN, GitHub raw |
| **Content security policy** | `<meta>` tag from `cspContent()` in [web/lib/net.ts](../../../web/lib/net.ts) | The browser enforces the same list (`connect-src`); `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` |
| **Worker fetch guard** | [web/lib/rank/worker-fetch.ts](../../../web/lib/rank/worker-fetch.ts) | Repeats the allowlist inside the MedCPT worker, which the page's `<meta>` policy doesn't reach |
| **Feature switches** | `SHOW_ANSWER`, `SHOW_METRICS`, `SHOW_MEDCPT` (all `false`) | Each turns on only by a decision row from Max. Test-only build flags never reach a deployed build |

### 8. Testing, evals and observability

| Element | Package / command | Role | Where it runs |
| --- | --- | --- | --- |
| **Vitest + jsdom** | `vitest` 5.1.2 | Unit tests on synthetic fixtures, no network | Max's Mac and CI |
| **Playwright** | `@playwright/test` | Browser tests (CI), and live evals: answers, model trial, MedCPT run | CI; live evals on Max's Mac |
| **Scoring scripts** | `score:search`, `score:metrics`, `eval:answers`, `rank:sheet`, `score:rank`, `pick:test-pmids` | Turn live runs into the committed summaries in `eval/results/` | Max's Mac (Node, `tsx` 4.23.15) |
| **LangSmith** | `langsmith` 0.14.1, [web/scripts/eval-upload.ts](../../../web/scripts/eval-upload.ts) | Uploads answer-eval results (questions, PMIDs, sentence IDs, scores, no abstract text) to the dataset `papergraph-lite-questions`. Does nothing without `LANGSMITH_API_KEY` | Node only, never the browser; **no tracing in the site** |
| **Eval data** | `eval/questions.json`, `relevance.json`, `rank_relevance.json`, `answer_review*.json`, `medcpt_pairs.json` | Golden questions, Max's blind ratings, and the reviews that decided M1 to M3 | Repository |

### 9. Development-only Python and data tools (never shipped)

| Element | What it does | Status |
| --- | --- | --- |
| `tools/medcpt/convert.py`, `reference_scores.py` | Export NCBI's MedCPT to ONNX; score the copy-check pairs with the original model | Built (SPEC-025 D6). An fp16 export is proposed in SPEC-027 D1 |
| `scripts/build_mesh_omop.py` | MeSH codes → `Maps to` → standard OMOP `concept_id`, from the local OMOP vocabulary in Postgres (`psycopg` 3.3.10, `click` 8.5.1) | Built. The output file **stays local**, under `data/local/` (SPEC-026) |
| `scripts/project_summary.py`, `traceability_matrix.py`, `check_committed.sh` | Project hub, milestone × spec × task matrix, a check run before each push | Built |

### How it fits together, in one pass

Dana's browser loads static files from **GitHub Pages**. Her question runs through the **LangGraph.js** graph in her browser, which calls **PubMed E-utilities** (and, later, **iCite**) through the **allowlist**. If she asks for an answer, **WebLLM** downloads **Llama 3.2 3B** from **Hugging Face** and runs it on **WebGPU**, and code checks every pick. If the MedCPT switch ships, **transformers.js** runs **MedCPT** in a **Web Worker**. Behind all this, **Playwright**, the scoring scripts and **LangSmith** on Max's machine measure whether each part is good enough to switch on.

The figure's spec and image are in `docs/PaperGraph-Lite-Coach_docs/2026-12-12_1609/figures/`, uncommitted.

**Check:** the allowlist has 5 outside addresses, but only 2 of them are data APIs. Which 3 would disappear if the project dropped the answer model and MedCPT altogether? What does that tell you about where most of the site's outside dependencies come from?

I can explain any row in full (Mode 2), for example the allowlist and CSP, the static export, or LangSmith evals. I can also turn this inventory into a solution-architecture document.
