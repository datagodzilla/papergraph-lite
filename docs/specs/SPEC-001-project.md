# SPEC-001: PaperGraph Lite
*Created: 2026-12-01*

| Field | Value |
|---|---|
| Project | `13_PAPERGRAPH_LITE` (package `papergraph_lite`) |
| Mode | **build** (learning · build) |
| Status | **accepted (Max, 2026-12-01)** (draft · accepted · in progress · learned · shipped · retired) |
| Owner | Max (datagodzilla) |
| PM framework | **superpowers** (superpowers · bmad; pick one per project, don't mix) |
| Timebox | Milestones M0 to M4 (§7). Where §11 to §13 say "loop", read "milestone" |
| Related decisions | SPEC-000 (template baseline this spec starts from); [SPEC-002](SPEC-002-browser-only-stack.md) (browser-only stack, accepted) |

---

## 0. Learning goals

Mode is **build**, so these don't stop the build. Each gets a note in the project documentation at the
milestone that builds it.

| # | Concept | I can explain it when I can … | Source |
|---|---|---|---|
| L1 | How PubMed reads a query | say why a full question can return 1 paper and its key terms 11 (§10, K1) | [PubMed help](https://pubmed.ncbi.nlm.nih.gov/help/) |
| L2 | RAG with no server | trace one sentence of an answer to the abstract sentence that supports it, and name each check between them | [LangGraph.js](https://langchain-ai.github.io/langgraphjs/) |
| L3 | Reranking with a cross-encoder | say what MedCPT adds to PubMed's order, using my own ratings | [MedCPT cross-encoder](https://huggingface.co/ncbi/MedCPT-Cross-Encoder) |
| L4 | MeSH as a route to OMOP | follow a MeSH code through `Maps to` to a standard `concept_id` | [Book of OHDSI](https://ohdsi.github.io/TheBookOfOhdsi/) |

## 1. Summary and intended use

**One sentence:** PaperGraph Lite is a browser-only app that searches PubMed live for a research question,
shows the best-matched articles with highlighted evidence, and adds a short cited answer written by a model
in the visitor's browser.

| | |
|---|---|
| Primary user | Dana, a clinical data scientist reviewing evidence before planning a study |
| Output | Ranked article cards, a comparison table and, if the visitor asks for it, a short answer that cites PMIDs |
| Intended use | Research prototype and portfolio demo |
| **Not for** | Clinical decisions; any patient data; storing or redistributing article text; answers with no retrieved evidence |

### Requirements

**Search and results (no model)**

| # | Requirement |
|---|---|
| R1 | **Live search.** The app turns a question into key terms with fixed rules and asks PubMed for up to 100 PMIDs, most relevant first. If too few come back, it drops terms in a fixed order (§5). It shows the exact query it sent, and the visitor can edit it. |
| R2 | **Live records.** The app fetches titles, abstracts, MeSH terms, keywords, article types, journals and years. Article text stays in memory and is gone when the page closes. A record with no abstract, section labels or MeSH terms still shows. |
| R3 | **Highlights.** Each card marks the abstract sentences that best match the question. It marks the question's words and the phrases PubMed matched them to. |
| R4 | **Metrics by rule.** The app finds AUC or C-statistic, odds, hazard and risk ratios with their intervals, sample size and follow-up time. Each value shows the sentence it came from, labelled "From the abstract". If a paper has several values, the app shows them all and doesn't choose a main result. If there's none, it says "Not stated in the abstract". |
| R5 | **Criteria.** The app quotes sentences that look like inclusion or exclusion criteria. It doesn't summarise them. |
| R6 | **Study type** comes from PubMed's article types and MeSH terms, and shows which one it used. Otherwise it's "Not labelled". |
| R7 | **Comparison table** of year, study type, sample size, metrics and citations, with filters for study type and year. |
| R8 | **Citation counts** from NIH iCite, or "Not available". |
| R9 | **Retracted papers** are marked when PubMed's record says so, and are never used as evidence for an answer. |

**Ranking and concepts**

| # | Requirement |
|---|---|
| R10 | **PubMed's order** is the default. A "Rank with MedCPT" switch ships only if the M3 experiment passes (§6). Cards say which order is in use. |
| R11 | **OMOP concepts.** A small file links MeSH codes to standard `concept_id` values. Max builds it from `vocabulary.concept` and `vocabulary.concept_relationship` as `omop_agent_ro`. An unmapped code is shown as unmapped. The file isn't published until Max records a licence decision. |

**The cited answer (RAG)**

| # | Requirement |
|---|---|
| R12 | **Opt-in.** The model loads only after the visitor clicks a button that gives the download size. Results never wait for it. If the browser can't run the model, the app says so and everything else still works. |
| R13 | **Evidence only.** The model sees only abstract sentences from this search, each with an ID. Every claim cites at least one ID. The limits are 8 sentences and 1,500 tokens. |
| R14 | **Checks before display,** in code: citation check, grounding check, number check (every number in a claim is in a sentence it cites) and output guard. If any check fails after the allowed attempts, no part of the answer is shown, and the app says why. |
| R15 | **Label.** Every answer says "Written by a small AI model from abstracts. No person has reviewed it." Each citation opens its sentence. |

**Privacy, operations and admin**

| # | Requirement |
|---|---|
| R16 | **Input guard.** A question that looks like it holds patient identifiers, or that asks for advice about a patient, is stopped **before** anything is sent. Pattern checks can miss things, so the page also asks visitors not to enter patient information. |
| R17 | **Clear privacy notice.** Search terms go to NCBI, and PMIDs go to NCBI and NIH iCite. Model files come from their hosts, and each service sees the visitor's IP address. The full question, the abstracts and the answer aren't sent to a model service. There are no analytics, visitor tracing or keys in the site. |
| R18 | **Allowed addresses only.** Requests go only to a fixed list, enforced in code and by the page's content security policy. |
| R19 | **Polite to NCBI.** At most 3 requests a second per browser, and one retry after a "too many requests" reply. |
| R20 | **Parts fail separately.** If iCite, MedCPT, the OMOP file or the model fails, the search results stay. If PubMed fails, the page says so and offers a retry. |
| R21 | **Admin page (`/admin`),** built with each deploy: eval scores over time, test results, the commit and the deploy history. **A static site can't keep a page private, so anyone can open it.** It holds no visitor data or secrets. |
| R22 | **Diagnostics panel:** step times, error codes and check results for the last 50 runs in this browser. It never saves a question or any article text. It can be downloaded or cleared. |
| R23 | **CI/CD.** Every push and pull request runs the checks. A push to `main` deploys only if they pass, and only once Max has turned deployment on. |
| R24 | **Evals in LangSmith,** run by GitHub Actions or on Max's Mac, never from a visitor's browser. They send questions, PMIDs, generated answers and scores. They don't send abstracts. |

## 2. Clinical problem and scenario

**Problem:** PubMed finds papers but doesn't compare them. To learn how well a kind of model performs, a
researcher opens abstracts one by one and copies numbers into a spreadsheet. A full question can also hide
most of the relevant papers (K1).

**Where it sits in the OHDSI journey:** before a study starts, when the team reviews evidence to choose the
target cohort, outcome and model for a prediction study.

**Dana's scenario (illustrative):** Dana works with ClinicalAI and a Mayo Clinic analytics team on a 30-day
heart failure readmission model. They ask, "How well does the LACE index predict hospital readmission
compared with machine learning models?" Dana sees the query the app sent, compares reported AUCs and sample
sizes side by side, and opens each source sentence. They then ask for a short cited answer to start their
background section.

This keeps PaperGraph's cast (its SPEC-001 §2, decision D-J), because the subject is published papers, not
a patient. SPEC-002 D8 changes baseline row B8.

| Who | Uses the output to … |
|---|---|
| Dana | choose which papers to read in full and which comparison models to plan for |
| ClinicalAI study lead | check that the plan's background matches what the papers report |

**Non-technical stakeholder:** a ClinicalAI program lead. They decide whether this is safe to demo. They need
to know that the numbers are copied from abstracts and that an AI answer is shown only if it passes every check.

## 3. Data, privacy and licensing

| Item | Choice | Notes |
|---|---|---|
| Source data | Public PubMed records, fetched live, and NIH iCite counts | SPEC-002 D7 changes B7. There's no patient data |
| Stored in the repository | Code, synthetic PubMed XML, questions, PMIDs, ratings and scores | Never abstracts or full text |
| Forbidden sources | MIMIC, `mimiciv_note`, anything under `ACTION-PLAN/DATASETS/`, and PaperGraph's `evals/` and `data/` | Never in code, prompts, tests or the site |
| Vocabularies | MeSH codes and OMOP `concept_id` values, once licensing is decided (R11) | No SNOMED or CPT4 names. Athena's terms **haven't been checked** |
| MedCPT | NCBI's model card gives its licence as "public-domain" | The browser copy `SigmaHealth/MedCPT-Cross-Encoder-onnx` gives **no licence** and had 10 downloads on 2026-12-01. Prefer our own conversion (§6) |
| Answer model | One WebLLM model, chosen in M2: `<pin>` | Its licence must allow this use |
| Copyright | Abstracts can be under copyright | They're shown live with a PubMed link and never saved |

## 4. Architecture, data model and interfaces

```
 Visitor's browser (static site on GitHub Pages)

 question ─▶ input guard ─▶ build query ─▶ PubMed search ─▶ fetch records ─▶ rank ─▶ pull out evidence ─▶ results
                 │ stop                        (NCBI)          (NCBI)          │       (rules) ▲             │
                 ▼                                                  optional MedCPT       iCite counts       │ visitor clicks
              message                                                                  MeSH-to-OMOP file     ▼
                         answer or "held back" ◀─ output guard ◀─ checks ◀─ write (WebLLM) ◀─ choose sentences

 GitHub Actions: checks ─▶ build ─▶ deploy to Pages        Evals: Actions or Max's Mac ─▶ LangSmith ─▶ /admin data
```

The whole flow is one LangGraph.js `StateGraph` (SPEC-002 D3), using the library's browser build. The answer
half starts only after the visitor clicks. The graph's state stays in the page's memory.

| Module (`web/lib/`) | Does | Interface | Starts from |
|---|---|---|---|
| `pubmed/query.ts` | Key terms and fallbacks | `buildQueries(question) → string[]` | `hybrid.py` (`tokenize`) |
| `pubmed/client.ts` | Search, fetch and rate limit | `search(q) → SearchResult`, `fetchRecords(pmids) → PubmedRecord[]` | `eutils.py`, `transport.py` |
| `pubmed/parse.ts` | XML to records | `parsePubmed(xml) → PubmedRecord[]` | `parse.py` |
| `icite.ts` | Citation counts | `citationCounts(pmids) → Map<string, number>` | New |
| `rank/medcpt.ts` | Optional reranking | `score(question, texts) → number[]` | `rerank.py` |
| `evidence/*.ts` | Sentences, highlights, metrics, criteria and study type | `extract(record, terms) → Evidence` | New |
| `concepts.ts` | MeSH code to `concept_id` | `lookup(meshCode) → number[]` | New |
| `guards/*.ts` | Input, scope and output guards | Identifier and output patterns match Python. The scope rules differ (§5) | `guards.py` |
| `answer/checks.ts` | Citation, grounding and number checks | `checkAnswer(question, draft, evidence) → Checked` | `pipeline.py`; the number check is new |
| `answer/model.ts` | Pluggable writer: WebLLM, Ollama (development only) or a fake | `generate(messages, limits) → Draft` | `prompts.py` |
| `graph.ts` | The graph's nodes and edges | `runSearch()`, `runAnswer()` | New |
| `diagnostics.ts` | Local run log | `record()`, `export()`, `clear()` | New |

**Data types:** `PubmedRecord` (pmid, title, abstract sections, MeSH codes and names, keywords, article
types, journal, year, retracted), `EvidenceSentence` (id, pmid, section, text), `Metric` (kind, value,
interval, sentence id), `Claim` (text, sentence ids), and `RunLog` (step, time, code).

**Reused code:** [`reuse_manifest.json`](../architecture/reuse_manifest.json) lists 65 PaperGraph files from
commit `7010937`, with their Git blob IDs. The copies in `reference/papergraph/` are unchanged and
gitignored. Files are published only after a task moves them into `web/`, `tests/` or `.github/` and they
are reviewed.

| Use | Files | Contents |
|---|---|---|
| As is | 30 | UI components, theme, styles and tool settings |
| Adapt | 18 | App shell, answer screens, package files, Next.js and Playwright settings, CI |
| Port to TypeScript | 12 | PubMed client and parser, ranking, guards, checks and prompts |
| Test cases | 5 | Four test files and one synthetic PubMed XML file |

**Stack:** TypeScript, Next.js static export, LangGraph.js, WebLLM, transformers.js (only if M3 passes),
Vitest and Playwright. Python is used only to build the OMOP file and for the issue-log test. SPEC-002 D10 has
the versions.

**Architecture design spec:** [`ARCHITECTURE_DESIGN_SPEC_12122026.md`](../architecture/ARCHITECTURE_DESIGN_SPEC_12122026.md)
lists every element as built: where each part runs, the graph, the models, browser compute, the outside data
APIs, the model and file hosts, the security boundary, testing and evals, and the development-only tools. Its
figures are in [`docs/architecture/figures/`](../architecture/figures/); Figure 3,
[`fig-3-architecture-all-elements.html`](../architecture/figures/fig-3-architecture-all-elements.html), is the
interactive map of all of them, built with `/archify`, and the summary hub shows it in its Architecture tab. The
sketch above is the plan from 2026-12-01; where the two differ, the architecture spec describes the code as it
stands, and the decision specs say why it changed.

## 5. LLM layer, guardrails and human review

**One graph:** `input_guard → build_query → search → fetch → rank → extract → results`. After a click, it
continues with `select_evidence → generate → verify → output_guard → answer | held_back`.

**Fixed query rules (no model):**

1. Take the question's words with PaperGraph's tokenizer and stop words. Then remove a fixed list of question
   words, such as "well", "compared", "patients" and "reduce". If no terms are left, ask for a topic and send nothing.
2. Join the remaining terms with spaces, so that PubMed applies its own MeSH mapping.
3. If there are fewer than `MIN_RESULTS` results, drop the last term and search again, for at most
   `MAX_QUERY_TRIES` searches. Keep the search with the most results. A tie keeps the search with more terms.

**Budgets:** these change only through a decision spec.

| Setting | Value | Setting | Value |
|---|---|---|---|
| `RETMAX` | 100 | `MIN_RESULTS` | 10 |
| `MAX_QUERY_TRIES` | 3 | `RERANK_TOP` | 50 |
| `ANSWER_PAPERS` | 8 | `SENTENCES_PER_PAPER` | 3 |
| `MAX_ANSWER_SENTENCES` | 8 | `MAX_ANSWER_TOKENS` | 1,500 |
| `MAX_SYNTH_ATTEMPTS` | 2 | `ANSWER_TIMEOUT_S` | 90 |
| `RECURSION_LIMIT` | 30 | `RATE_PER_SECOND` | 3 |

`ANSWER_TIMEOUT_S` covers all attempts together. It starts after the model has loaded.

| Guardrail | Trigger | What the visitor sees |
|---|---|---|
| Patient details | The question matches an identifier pattern | "Please remove patient details." Nothing is sent |
| Scope | The question asks for advice about a patient | A fixed refusal. Nothing is sent |
| Citation | A claim cites nothing, or cites an ID from outside this search | "Answer held back: citation check" |
| Grounding | A claim uses one of the question's words that its sentences don't contain | "Answer held back: grounding check" |
| Numbers | A number in a claim isn't in a sentence it cites | "Answer held back: number check" |
| Output | The answer has an identifier pattern or advice wording | "Answer held back: safety check" |
| Text in an abstract | An abstract contains instructions for the model | It's wrapped as quoted data. The model has no tools, and every check still runs |
| Model problem | There's no WebGPU, or the model runs out of memory, times out or gives unreadable output | "No answer this time." The results stay |

These checks show that a claim is **tied to** its sentences. They can't prove that its meaning is right, so
Max also reads the test answers (§6).

**Scope rule change:** PaperGraph's clinical scope guard refuses every question with "survival" or
"prognosis", which would block real research questions. Here, those prognosis rules apply only if the
question also has a personal word (my, me, his, him, her, hers, their, them, she, he, they or "the
patient"). The other rules stay the same. The refusal text no longer mentions synthetic records.

**Human in the loop:** the visitor is the only reader, so the live site can't have someone approve each
answer. Instead, answers are opt-in, checked, labelled and shown with their sources (SPEC-002 D4). Max reviews
the test answers before the M2 sign-off.

## 6. Evaluation and ship threshold

**Set before the first run.** Lowering one needs a decision spec.

| Item | Value |
|---|---|
| Question set | 10 new questions written by Max. None come from PaperGraph's `evals/` |
| Baseline | PubMed's order for the same query, with no model |
| Search (M1) | All 10 questions return results, and at least 8 have a paper Max rates relevant in the top 5 |
| Metrics (M1) | On 30 abstracts labelled by Max: at least 0.95 of the values shown are correct, and at least 0.70 of the labelled values are found. The labels hold PMIDs and values, not abstract text |
| Answers (M2) | Every answer shown passes all the checks. At least 7 of 10 questions get an answer. Max finds **no** unsupported claims in the answers shown |
| MedCPT (M3) | nDCG@10, from Max's 0 to 2 ratings, is at least 0.05 above PubMed's order. Max rates the papers without seeing which order they came from. Ranking 50 papers takes a median of at most 15 s on Max's Mac, after the model loads |
| MedCPT copy (M3) | On 20 public test pairs, the browser model ranks the papers in the same order as NCBI's model at PaperGraph's pinned revision `71caf65d4927987813984f54c284405a13fcca49` |
| **Ship threshold** | Every M1 threshold to publish search, and every M2 threshold to add the answer. No guardrail test may fail |
| LangSmith | Dataset `papergraph-lite-questions`. Code scores the exact checks. An LLM judge is advisory only, and only after it's calibrated against Max's ratings |

**Why these thresholds:** a wrong number in an answer does more harm than no answer. The number and
unsupported-claim checks therefore allow no failures, while the app may hold back up to 3 of 10 answers.
Ten questions is a small set. It can find failures, but it can't prove how the app will do on other questions.

**Where evals run:** PubMed's results change daily, so each live run saves the query, date and PMIDs.

| Eval | Runs | Blocks a deploy? |
|---|---|---|
| Tests with synthetic or fake data | Every push and pull request | Yes |
| Live search | Pushes to `main` and a weekly schedule, with the LangSmith key | No: a change at PubMed must not block a fix |
| Answers, with the pinned browser model | Max's Mac, in Chrome | They're part of the M2 gate |

## 7. Build loop and milestones

Build mode uses milestones, not timed learning loops. Each one ends with its gate and Max's sign-off.

| Milestone | Delivers | Gate |
|---|---|---|
| **M0** Foundation | Static site shell, test setup and CI workflows | AC1 and AC2. CI's commands pass on Max's Mac |
| **M1** Live search | Search, cards, highlights, metrics, table and diagnostics. **This is the first working app** | M1 thresholds, AC3 to AC10. Then Max decides on the first public release |
| **M2** Cited answer | WebLLM model test, graph, checks and LangSmith evals | M2 thresholds, AC11 to AC14 |
| **M3** Better ranking and concepts | MedCPT experiment and OMOP file | MedCPT switch decided from the results. The OMOP file is published only after the licence decision. AC15 and AC16 |
| **M4** Admin | `/admin` page, live search evals and deploy history | AC17 and AC18, and the privacy notice is checked against the site's real requests |

**First public release:** Max creates the public repository and pushes. Max also turns on Pages and
sets the repository variable `PAGES_ENABLED` to `true`. Only a push to `main` can deploy, even when it's on. The first push happens only after a secret scan and a check that nothing
from `reference/`, `evals/` or `data/` is included.

**Deferred:** visitor analytics, visitors' own API keys, full text from PMC, saved searches, OMOP names, a
Tutor, a knowledge graph and a custom domain.

## 8. Acceptance criteria → tests

Each test is written first and seen to fail. Vitest tests use synthetic data and no network. Playwright
tests fake every outside service. A ported check must give the same result as
the Python version on the shared test cases, except for the scope change in §5.

| # | Req. | Criterion | Test |
|---|---|---|---|
| AC1 | R23 | The static site builds and opens under its repository path | `npm run build`; `e2e/static.spec.ts` |
| AC2 | R17, R18 | The built site has no keys, and a request to any other address is blocked | `tests/allowlist.test.ts`; `e2e/network.spec.ts` |
| AC3 | R1 | The three questions in K1 become fixed key terms. The fallback stops after 3 searches | `tests/pubmed/query.test.ts` |
| AC4 | R2, R9 | Parsing matches Python on the shared XML. Records with missing parts still show, and retracted papers are marked | `tests/pubmed/parse.test.ts` |
| AC5 | R19, R20 | The client stays within 3 requests a second, retries once after a 429 and then offers a retry | `tests/pubmed/client.test.ts` |
| AC6 | R3 | Highlights mark only exact text. Abstract text is never treated as HTML | `tests/evidence/highlight.test.ts` |
| AC7 | R4, R5, R6 | Every value has its source sentence. Percentages, years and p-values aren't taken for AUCs | `tests/evidence/metrics.test.ts` |
| AC8 | R7, R8, R10, R20 | Cards, table and filters agree. If iCite fails, results stay and counts say "Not available" | `e2e/results.spec.ts` |
| AC9 | R16 | A question with patient details, or one asking for patient advice, makes **no** requests | `tests/guards/input.test.ts`; `e2e/guards.spec.ts` |
| AC10 | R22 | Diagnostics keep at most 50 runs, never question or article text, and work when storage is blocked | `tests/diagnostics.test.ts` |
| AC11 | R13, R14 | The citation and grounding checks match Python. The number check rejects a changed number or sign | `tests/answer/checks.test.ts` |
| AC12 | R9, R13, R14 | The graph stops at its limits and holds back failed answers. Retracted papers are never evidence | `tests/graph.test.ts` |
| AC13 | R12, R15 | Nothing is downloaded before the click. Every answer has the label. If the model fails, results stay | `e2e/answer.spec.ts` |
| AC14 | R24 | Eval uploads hold no abstracts, and a missing LangSmith key skips the upload safely | `tests/evals/payload.test.ts` |
| AC15 | R10 | Ranking is repeatable. If MedCPT fails, PubMed's order returns and the card says so | `tests/rank/medcpt.test.ts` |
| AC16 | R11 | The OMOP file holds whole-number IDs and no concept names. Unmapped codes stay unmapped | `tests/test_mesh_omop.py` |
| AC17 | R21 | `/admin` shows each score with its date and commit. A missing score says "Not run", never 0 | `e2e/admin.spec.ts` |
| AC18 | R23 | Pull requests can't deploy or read secrets, and each job gets only the access it needs | `tests/workflows.test.ts` |

Unit and browser test paths start from `web/`. `tests/test_mesh_omop.py` starts from the project folder.

## 9. Deploy and cost

| Item | Choice |
|---|---|
| Target | GitHub Pages, from a new **public** repository, `papergraph-lite`. Deployment starts switched off |
| Inference | The visitor's browser. Max can use Ollama for development, and the public build leaves it out |
| Secrets | `LANGSMITH_API_KEY`, as a GitHub Actions secret used only by the eval job. The site uses no keys, so there's no NCBI key |
| Monthly cost | Planned at $0: GitHub's standard runners are free for public repositories. LangSmith's plan limits **haven't been checked** |
| Run locally | `npm --prefix web ci`, then `npm --prefix web run dev`. Checks: `npm --prefix web test`, `npm --prefix web run typecheck`, `npm --prefix web run lint`, and the Python issue-log test (`python -m pytest -q`). The full list is in the README |

**Why a new repository:** PaperGraph's Git index includes held-out answer keys, and its files would be in a
fork. Deleting them later would leave them in the fork's history. A public fork would expose the keys and
make those tests useless.

## 10. Evidence, risks, open questions and learning log

**Checked on 2026-12-01.** These are single live checks, not performance guarantees:

| # | Finding |
|---|---|
| K1 | Full question → key terms, number of PubMed results. Machine learning and heart failure readmission: 14 → 183. LACE and machine learning: 1 → 11. SGLT2 inhibitors and heart failure: 1,216 → 2,293. Those key terms were chosen by hand. The written rules in §5, run the same day, found 131, 11 and 2,293. More results doesn't always mean better results |
| K2 | Of 100 records from the SGLT2 search, 97 had an abstract, 64 had section labels, 67 had MeSH terms and 82 had keywords. Fetching them took 0.7 s (2.0 MB) |
| K3 | PubMed search and fetch replied with `access-control-allow-origin: *`. iCite's reply allowed the test page's address. These are header checks, not tests in a browser |
| K4 | `@langchain/langgraph` has a browser (`./web`) build. WebLLM 0.2.89 lists small models that need about 0.4 to 2.5 GB of **graphics memory**. Their download sizes weren't checked |
| K5 | The compressed MedCPT browser file is 111 MB (110,726,432 bytes) |

| Risk | Likelihood | Response |
|---|---|---|
| A small model writes weak or wrong answers | High | Test models first, keep the checks strict and hold answers back. If none pass M2, release search alone |
| A claim passes every check but misreads its source | Medium | Max reviews test answers. Each answer has its label and source sentences |
| Rules miss or misread metrics | Medium | Precision comes first. Each value has its source sentence, and "Not stated" never becomes a guess |
| Short key terms bring in off-topic papers | Medium | The query is visible and editable, and Max rates the top 5 |
| MedCPT is too slow. Pages can't set the headers that some faster browser modes need | Medium | Measure it on the real host in M3. PubMed's order stays the default |
| A visitor's browser can't run the model | High | The answer is optional, and everything else works without it |
| NCBI limits visitors who share an internet address | Low | Limit requests, retry once, then show a clear message |
| A third-party model file changes or disappears | Medium | Pin its version and file hash. Prefer our own conversion from NCBI's model |

**Open questions**

1. Which WebLLM model? Decide in M2 from results and licences: `<pin>`.
2. Do Athena's terms allow a public file of MeSH codes and `concept_id` values? Max decides in M3.
3. What open-source licence should the repository use? Max decides before the first push. PaperGraph has none.
4. Do LangSmith's current plan limits cover these evals? Check before M2.

**Learning log** (one entry per milestone, written by Max):

| Milestone | Date | What I learned | What surprised me | What I'd explain differently | Still unclear |
|---|---|---|---|---|---|
| M0 | | | | | |

## 11. Skills and workflow

| Skill | Role in this project | When to call it |
|---|---|---|
| `/grillme` | Asks the hard questions behind each decision, one at a time, until the choice and its trade-offs are clear | Writing this spec; any open question in §10; before every SPEC-002+ |
| `superpowers` **or** `/bmad` (per header) | Cleans and structures the spec, plans the work, keeps tasks in step with the spec (superpowers: brainstorming → writing-plans → test-driven-development → executing-plans → verification-before-completion) | Phases 3–4 of each loop; whenever the spec and the tasks drift apart |
| `/archify` | Builds and refreshes the ERD and component diagram in `docs/architecture/` | §4 at the start; whenever a table, join or component changes |
| `/doc-writer` | Keeps PROJECT_STATUS, PROJECT_DOCUMENTATION and PROJECT_TRACKER current together, from evidence only (tests, eval output, git log, decisions Max states) | End of every loop and every session; after each accepted decision |
| `/issue-log` | Records each development problem in `00_LOGS/` (§12): `open` at first sighting with the symptom and the predict-first questions, `update` during diagnosis, `close` with evidence | Any error, failing test, environment problem or surprising eval result that takes more than one attempt |
| `/fix-it-prompt` | Starts each session and unsticks stalled ones: reads the tracker, asks what's blocking, proposes the next smallest task and its comprehension check | Session start; whenever a loop stalls for more than ~10 minutes |
| `/stakeholder-summary-nontechnical` | Explains every ETL/data decision, setup step and build milestone in plain language for the stakeholder in §2: what was done, why it matters, what it costs or risks, what they need to decide | After each accepted decision spec, each setup or ETL step, and each loop that changes what the app can do |

```
 /fix-it-prompt ─▶ LEARN ─▶ /grillme ─▶ SPEC + TESTS ─▶ BUILD ─▶ /doc-writer (+ /archify)
   (what next?)            (decide)    (superpowers      (TDD)    (STATUS · DOCS · TRACKER)
        ▲                               or /bmad)                          │
        │                                                                  ▼
        └──────────── next loop ◀──── /stakeholder-summary-nontechnical (value, in plain words)
```

## 12. Living documents

The three project documents are maintained by `/doc-writer` at the end of every loop, in the same pass
so they never disagree. The stakeholder summary is written by `/stakeholder-summary-nontechnical`
right after, from the same evidence. Naming follows the OHDSI workspace convention:
`<NAME>_mmddyyyy.md` with a `*Created:*` line under the title.

| Document | Path | Holds |
|---|---|---|
| PROJECT_STATUS | `00_PROJECT_STATUS/PROJECT_STATUS_<mmddyyyy>.md` (new file per session) | Where the project stands today: loops done, tests and eval numbers with their source, blockers, next step |
| PROJECT_DOCUMENTATION | `00_DOCUMENTS/PROJECT_DOCUMENTATION_<mmddyyyy>.md` (updated in place; new date on major revisions) | How it works and what was learned: concepts (§0) explained Feynman-style, architecture (links to §4 diagrams), run/eval/deploy steps, learning log |
| PROJECT_TRACKER | `00_PROJECT_TRACKER/tasks.yaml` + `00_PROJECT_TRACKER/decisions.md` | Tasks per loop with status and evidence; one line per decision linking its SPEC |
| ISSUE LOG | `00_LOGS/ISSUE-NNN_<slug>_<mmddyyyy>.md` (one file per problem) + the index in `00_LOGS/README.md` | How each development problem was diagnosed: symptom, predict-first questions, explanation, approach with dead ends, root cause, reasoning, resolution, verification, takeaways. Written by `/issue-log` in the session that saw the problem; read later as a study exercise. Links to tasks and decisions, never replaces them |
| SUMMARY HUB | `00_PROJECT_STATUS/PROJECT_SUMMARY.html`, generated by `scripts/project_summary.py` (`make summary`) once template row V2-1 lands | One tab per record: Overview, Traceability matrix, Architecture, Project status, Project documentation, Project tracker, ETL documentation, Build workflow, Lessons learnt. **Every tab names its source and producer in this table**; `project_summary.py --check` fails while any required source is missing or stale |
| ARCHITECTURE SPEC | `docs/architecture/ARCHITECTURE_DESIGN_SPEC_<mmddyyyy>.md`, with its figures in `docs/architecture/figures/` (the full map `fig-<n>-architecture-all-elements.html`, built with `/archify`) | Every architecture element as built (§4), with versions and switches. Updated when a decision spec changes a component, a host, an allowed address or a model; the hub's Architecture tab shows the highest-numbered `fig-<n>-architecture*.html` and links the newest spec (optional for `--check`) |
| BUILD WORKFLOW | `00_PROJECT_STATUS/workflow/PROJECT_WORKFLOW.html`, built from `project_workflow.json` in the same folder (`make workflow` once template row V2-12 lands; by hand with `/archify` until then) | The build loop as an interactive diagram: spec, failing test, code, checks, commit and eval, records, sign-off. Rebuilt whenever the loop changes; must not be older than its JSON |
| STAKEHOLDER SUMMARY | `00_PROJECT_STATUS/<PROJECT>_SUMMARY_NONTECHNICAL_<mmddyyyy>_<HHMM>.md` (+ `_figures/` folder) | For the §2 stakeholder, no jargon: **Bottom line** first; what was decided, set up or built since the last summary and why it matters; Dana's scenario; progress against milestones; risks and challenges with responses; what the stakeholder needs to decide or provide |

**What every stakeholder summary covers.** Each ETL decision (e.g. "we kept only RxNorm and LOINC"),
setup step (e.g. "the model now runs free on our own computer") and build milestone gets a plain-language
entry with four parts: *what we did*, *why* (in terms of the stakeholder's goal), *value or cost*
(time, money, risk, trust), and *what's needed from you*. Technical terms are either explained in one
phrase or left out.

Rule: a task is "done" only with evidence (test output, eval result, git commit, or a decision Max
stated). Anything else is "pending". Stakeholder summaries follow the same rule: no forecasts,
counts or dates that the evidence doesn't contain.

## 13. Definition of done

**Learning mode**
- [ ] Every learning goal in §0 has Max's own one-paragraph explanation in PROJECT_DOCUMENTATION
- [ ] Every comprehension check in §7 answered
- [ ] Learning log (§10) has an entry per loop
- [ ] Tests for the acceptance criteria pass; eval run and its number recorded (threshold met or the miss explained)
- [ ] ERD and flow diagram current (`/archify`)
- [ ] STATUS, DOCUMENTATION and TRACKER updated in the same `/doc-writer` pass
- [ ] Every ETL/data decision, setup step and milestone covered by a current non-technical
      stakeholder summary that someone outside the project could read and explain the value of
- [ ] Decisions made during the project recorded as SPEC-002+
- [ ] Every problem that took more than one attempt has an entry in `00_LOGS/`, none left `open`

**Build mode adds**
- [ ] Ship threshold in §6 met
- [ ] Deployed and reachable; README has run, eval and deploy steps
- [ ] Public-data, privacy and licensing statements in the README and UI
