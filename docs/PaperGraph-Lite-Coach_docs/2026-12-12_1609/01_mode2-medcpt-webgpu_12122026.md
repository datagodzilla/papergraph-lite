# MedCPT on WebGPU explained
*Created: 2026-12-12 16:12 EST*

---

## Max asked: "what does medcpt on webgpu do?"

*Mode 2: explain. Saved: 2026-12-12 16:12 EST*

**Mode 2: explain a part of the stack. Topic: MedCPT on WebGPU (SPEC-027).**

Before you read: [SPEC-027](../../../docs/specs/SPEC-027-medcpt-on-webgpu.md) was written at 16:08 today and its status is **proposed**. None of its code exists yet: [web/lib/config.ts](../../../web/lib/config.ts) still says `MEDCPT_DTYPE = "q8"`, there is no `MEDCPT_LOAD_TIMEOUT_S`, and the scorer doesn't ask for a device. So this explains a plan that rests on code that is already built and tested (the CPU version from SPEC-025). The references have no WebGPU entry. I used STACK §11 (MedCPT and OMOP) and the lens file's "Static export, MedCPT and OMOP" section, which says no CCAR-F domain fits closely.

### 1. TL;DR

MedCPT is a medical cross-encoder: a model that reads the question and one paper together and gives the pair a relevance score, so the top 50 papers can be put in order by meaning instead of by PubMed's own order. In M3 it ranked better than PubMed (nDCG@10 +0.080, where +0.05 was needed) but missed the speed bar badly: a median of 119 s to rank 50 papers, against at most 15 s, because it ran on the computer's main processor (CPU) in WebAssembly, on one thread. SPEC-027 proposes running the same model on the visitor's graphics chip through WebGPU, with a half-precision (fp16) copy of the model. It also adds a time limit on the model download, so a download that stalls falls back to PubMed's order. Nothing ships unless the same blind test passes again.

### 2. The story in plain words

**Bottom line:** MedCPT on WebGPU is a plan to make the optional "Rank with MedCPT" switch fast enough to ship. Today it is only a proposal (SPEC-027), the switch is off on the public site, and visitors see PubMed's order only.

**Background:**

- PaperGraph Lite is a free website where a researcher types a medical question. It searches PubMed, the public library of medical papers, and shows the most useful sentences. After an opt-in click, a small AI model running in the visitor's own browser can write a short answer, which is checked before it is shown.
- PubMed lists papers in its own order, which follows matching words and dates more than meaning. MedCPT, a ranking model built by the US National Library of Medicine's research arm, reads each paper beside the question and judges how well they fit.
- In M3 the project tested whether MedCPT's order beats PubMed's. On Max's blind ratings it did, but it took about two minutes per question. On this setup each paper costs about 2.4 seconds.
- The site already runs its answer model on the graphics chip, so the tools to do the same for MedCPT are already on the site. This topic is about moving MedCPT there.

**Dana's visit (Dana is fictional):** Dana is a clinical data scientist who checks the published evidence before she plans a study. She types "Does metformin lower HbA1c in adults with type 2 diabetes?" PubMed returns its matching papers and the page lists them in PubMed's order, with the best sentences highlighted. In the build SPEC-027 aims at, her browser has a graphics chip that supports half-precision maths, so a "Rank with MedCPT" checkbox appears above the list. She ticks it, perhaps because the first few papers look off-topic (that reason is made up). Her browser downloads the model once, about 220 MB, scores the top 50 papers on the graphics chip, and reorders them. The label changes to "Order: MedCPT (top 50)". On a laptop without the right graphics support she would see no checkbox at all, just PubMed's order.

**Where this sits in her visit:** the switch runs on the page after the search, not as a step in the graph, and it is hidden on the public site.

| # | Stage | What it means for Dana | Graph step | This topic |
| --- | --- | --- | --- | --- |
| 1 | She asks | She types a question on the page | none (the page) | |
| 2 | Screen the question | Questions that are off-topic or unsafe stop here, with a message | `input_guard` | |
| 3 | Write the search | Her words become a PubMed search | `build_query` | |
| 4 | Search PubMed | PubMed returns a list of matching papers | `search` | |
| 5 | Fetch the papers | Titles and abstracts are downloaded | `fetch` | |
| 6 | Put them in order | Papers are listed in PubMed's own order | `rank` | **You are here** (on the page, after `rank`: the switch can reorder the top 50) |
| 7 | Highlight evidence | The sentences that best match her question are marked in each paper | `extract` | |
| 8 | Ask for an answer | She clicks to get a written answer (hidden on the public site until M2) | none (the page) | |
| 9 | Choose the evidence | Up to 8 sentences are picked for the model to read | `select_evidence` | |
| 10 | Draft the answer | The model in her browser writes claims, each citing sentences | `generate` | |
| 11 | Check the answer | Code checks every claim against the sentences it cites | `verify` | |
| 12 | Final screen | One last check of the answer's wording | `output_guard` | |
| 13 | Show or hold back | She sees the answer with its sources, or a note that it was held back | none (the page) | |

**Words you'll meet:**

- **cross-encoder** (`PairScorer`): a model that reads the question and one paper's text together and returns one number; higher means more relevant.
- **WebGPU** (`device: "webgpu"`): the browser's way to run maths on the graphics chip, which does many small sums at once.
- **half precision** (`MEDCPT_DTYPE = "fp16"`, proposed): the model's numbers stored in 16 bits instead of 32, so the file is half the size and suits the graphics chip.
- **shader-f16**: the browser feature that says "this graphics chip can do half-precision maths". Without it, no switch is shown.
- **worker** (`medcpt.worker.ts`): a background helper in the browser, so scoring never freezes the page and the time limit can fire.
- **load budget** (`MEDCPT_LOAD_TIMEOUT_S`, proposed): the most time the model download and set-up may take before the page gives up and keeps PubMed's order.
- **fallback label** (`pubmed-fallback`): the message "Order: PubMed's (MedCPT didn't load)", shown when MedCPT fails or is too slow.
- **nDCG@10** (`score:rank`): a score from 0 to 1 for how well the first 10 papers match Max's blind relevance ratings.

#### Challenge 1: Right answers, far too slowly

- **Challenge**
  - For Dana, a better order would arrive only after about two minutes of waiting, if at all.
  - M3 measured a median of 119 seconds to rank 50 papers, against a bar of 15.
  - The model ran on the main processor, one thread, about 2.4 seconds per paper.
- **Approach**
  - Run the same model on the graphics chip, with a half-size copy of its numbers.
- **Reason**
  - The graphics chip is built for this kind of maths, and the site already ships the tools for it.
  - Shorter text or fewer papers can't get from 119 s to 15 s, and would change what the test measures.
  - The full-size copy would cost each visitor 438 MB; the 8-bit copy is a processor format.
- **Task procedure**
  - Max converts the model to half precision and uploads it to his own copy of the model.
  - The site points at that exact upload and loads it on the graphics chip; tests come first.
  - Max reruns the timing test on his machine and rates any new papers blind.
- **Result**
  - Stage 6, Put them in order: the CPU version is built, tested and measured (failed on speed).
  - Not yet done: the half-precision file, the graphics-chip loading, and a timed run.
  - Next: Max accepts SPEC-027, then converts and uploads the file. The speed gain is expected, not measured.

#### Challenge 2: A stalled download never gives up

- **Challenge**
  - For Dana, a frozen download would leave "Ranking with MedCPT…" on screen for ever.
  - The 60-second limit only starts after the model has loaded, so it never covers the download.
  - The M3 review found this and Max recorded it as a known limit that blocks shipping.
- **Approach**
  - Add a second time limit that covers the download and set-up.
- **Reason**
  - Measuring one real cold download first avoids inventing a number.
  - Four times that measured time leaves room for slower connections.
- **Task procedure**
  - Max measures one cold load on his machine; the limit is then set by an amendment.
  - On timeout: PubMed's order with the fallback label, the background helper stops, the next try starts fresh.
  - A test with fake clocks proves the fallback before the code is written.
- **Result**
  - Stage 6, Put them in order: the limit and its test are proposed, not built.
  - Not yet done: the measured load time, so the limit's value is still a placeholder.
  - Next: one cold load on Max's machine, then the amendment that sets the number.

#### Challenge 3: Not every browser has the right graphics support

- **Challenge**
  - For Dana on an older laptop or some Safari versions, half-precision maths may not be there.
  - Falling back to the processor would bring back the two-minute wait.
- **Approach**
  - Show the switch only when the browser offers graphics support with half-precision maths.
- **Reason**
  - The processor path already failed the speed bar, so offering it would offer a broken feature.
  - No switch and no message keeps the page simple; PubMed's order is always the default anyway.
- **Task procedure**
  - The page asks the browser for its graphics support before drawing the switch.
  - A test checks that no switch appears, and PubMed's order shows, when that support is missing.
- **Result**
  - Stage 6, Put them in order: the hidden-switch case already has a test for the public build.
  - Not yet done: the graphics-support check itself.
  - Next: written test-first after Max accepts the spec. How many visitors lack this support is not yet known.

**Challenge map:**

| What Dana would see | Challenge | Approach | Task procedure | Result today |
| --- | --- | --- | --- | --- |
| A two-minute wait for a better order | Too slow on the main processor | Same model on the graphics chip, half-size numbers | Convert, upload, pin, test, re-time, re-rate | Proposed; CPU version measured and failed on speed |
| "Ranking with MedCPT…" that never ends | A stalled download has no limit | A download time limit | Measure one cold load, set the limit, fake-clock test | Proposed; limit value not yet measured |
| A switch that would be painfully slow | Some browsers lack half-precision graphics | Hide the switch there | Check graphics support, test the hidden case | Proposed; hidden-switch test exists for the public build |

**Read next:** SPEC-027 (D1 to D6), SPEC-025 (D1, D4, D7 to D9, A1 to A3, K1), [web/lib/rank/medcpt-scorer.ts](../../../web/lib/rank/medcpt-scorer.ts), ISSUE-022.

### 3. At a glance

This is the flow SPEC-027 proposes, from PubMed's list to the three ways a ranking can end:

![SPEC-027 proposed flow: the results arrive in PubMed's order; the Rank with MedCPT switch shows only when the browser offers WebGPU with shader-f16; turning it on loads the half-precision model within a load budget, scores the top 50 papers on the GPU in a worker, and rerankTop reorders them within 60 seconds; the run ends in MedCPT's order, PubMed's order with the fallback label, or no switch at all](figures/fig-1-medcpt-webgpu-rerank-flow.png)

*Figure 1. MedCPT on WebGPU changes one step, the scorer, from the processor to the graphics chip. Every other step and every fallback stays as it is.*

[fig-1-medcpt-webgpu-rerank-flow.png](figures/fig-1-medcpt-webgpu-rerank-flow.png)

**Rule:** MedCPT may reorder the papers only when it loads and scores in time on a graphics chip that supports half-precision maths. In every other case Dana sees PubMed's order.

Notice that only the clay box changes: `createMedcptScorer` gains `device webgpu` and `fp16`, and the file is about 220 MB, up from about 110 MB. The 60 s budget in `rerankTop` and the three endings are already in the code:

| Ending | Code value | What Dana sees |
| --- | --- | --- |
| Ranked in time | `medcpt` | *Order: MedCPT (top 50)* |
| Too slow, failed, or (proposed) load timed out | `pubmed-fallback` | *Order: PubMed's (MedCPT didn't load)* |
| No WebGPU with `shader-f16` (proposed) | no switch rendered | PubMed's order, no label |

The chart shows the numbers that motivate the change, from the CPU run that was scored:

![Bar chart of seconds MedCPT took to rank each of 10 questions on the CPU with the 8-bit model in a worker; the five questions with 47 to 50 papers took 115.6 to 120.1 seconds, far above the dashed 15-second speed bar](figures/fig-2-medcpt-webgpu-cpu-times.png)

*Figure 2. On the CPU, time grows with the number of papers, about 2.4 s each, so every 50-paper question sits about 8 times above the bar.*

[fig-2-medcpt-webgpu-cpu-times.png](figures/fig-2-medcpt-webgpu-cpu-times.png)

| Question | Papers ranked | Seconds (CPU 8-bit) |
| --- | --- | --- |
| Q01 | 18 | 43.0 |
| Q02 | 1 | 2.4 |
| Q03 | 50 | 120.1 |
| Q04 | 20 | 48.4 |
| Q05 | 50 | 118.2 |
| Q06 | 14 | 34.8 |
| Q07 | 47 | 115.6 |
| Q08 | 50 | 117.8 |
| Q09 | 50 | 120.1 |
| Q10 | 2 | 4.7 |

Source: `eval/results/rank-run-2026-12-12T16-50-16Z.json` (run with the eval build's 180 s budget), with paper counts from `score-rank-2026-12-12T18-41-07Z.json`. The 50-paper median is 119,158.5 ms. No WebGPU numbers exist yet, so there is no second series.

The figure specs and images are in `docs/PaperGraph-Lite-Coach_docs/2026-12-12_1609/figures/`, uncommitted.

### 4. How the work flows

**The pieces:**

| Piece | Its job | What it may not do | Lives in |
| --- | --- | --- | --- |
| The switch | Shows "Rank with MedCPT" only when allowed; asks for a ranking; shows the order label | Hide a paper; load anything before it is ticked | [web/components/results/rank-switch.tsx](../../../web/components/results/rank-switch.tsx) |
| The page's worker client | Starts the background helper, sends load and score requests, rejects on failure | Load the model library on the page itself | [web/lib/rank/medcpt-model.ts](../../../web/lib/rank/medcpt-model.ts) |
| The worker | Runs the model off the page; guards every download against the allowlist | Reach any address outside `ALLOWED_ORIGINS` | [web/lib/rank/medcpt.worker.ts](../../../web/lib/rank/medcpt.worker.ts), [web/lib/rank/worker-fetch.ts](../../../web/lib/rank/worker-fetch.ts) |
| The scorer | Loads the tokenizer and model at the pinned commit; scores pairs 8 at a time. **The piece SPEC-027 changes** | Use an unpinned model or a different file | [web/lib/rank/medcpt-scorer.ts](../../../web/lib/rank/medcpt-scorer.ts) |
| The reranker | Reorders the top 50 by score within the budget; anything odd gives PubMed's order | Reorder papers below 50; keep scores that are late, missing or not numbers | [web/lib/rank/medcpt.ts](../../../web/lib/rank/medcpt.ts) |
| Max | Converts and uploads the fp16 file, measures the load, rates new papers, decides whether to ship | (Max decides; agents don't turn the switch on or deploy) | `tools/medcpt/`, `eval/rank_relevance.json`, [decisions.md](../../../00_PROJECT_TRACKER/decisions.md) |

**What passes between them:**

- Switch → worker client: a load request when the box is ticked; back comes a scorer function (`PairScorer`), or a rejection.
- Worker client ↔ worker: messages (`ToWorker`: `load` or `score`; `FromWorker`: `progress`, `ready`, `error`, `scores`).
- Reranker → scorer: the question plus up to 50 paper texts, title then abstract, at most 512 tokens (`pairText`, `string[]`); back come 50 numbers (`number[]`).
- Reranker → switch: the papers in order and which order it is (`RerankResult`, with `RankOrder` = `pubmed`, `medcpt` or `pubmed-fallback`).

**Who decides what:**

- **Code decides** whether the switch appears (feature flag today, plus WebGPU and `shader-f16` under SPEC-027), when to give up (60 s for scoring, plus the proposed load budget), and the order (sort by score rounded to 4 decimals, ties kept in PubMed's order).
- **The model decides** only the 50 relevance numbers. It writes no text and has no tools.
- **Max decides** to accept SPEC-027, which file to use (fp16, already chosen in the grilling), the load budget's value (from a measurement), the relevance ratings, and whether the switch ships (`SHOW_MEDCPT`, by a decision row naming a passing result).

**A walk-through** (the reorder part is confirmed by the test "puts higher scores first and says the order is MedCPT's" in [web/tests/rank/medcpt.test.ts](../../../web/tests/rank/medcpt.test.ts); the WebGPU and load-budget parts are the plan):

1. Dana's search returns, say, 3 papers (a made-up example). PubMed lists them as A, B, C. The switch checks for WebGPU with `shader-f16` and finds it, so it shows the checkbox.
2. She ticks it. The worker client starts the worker, and the load-budget clock starts (proposed).
3. The worker downloads the fp16 file from the pinned commit through its address guard and builds the model on the graphics chip. It reports progress, then "ready".
4. The reranker sends three pairs: her question with A's text, with B's, with C's. The 60 s scoring clock starts.
5. The worker returns three numbers, say 0.2, 0.9 and 0.5 (made up). All are present and finite, and they arrived in time.
6. The reranker sorts by score: B, C, A. The switch shows them under "Order: MedCPT (top 50)".
7. If step 3 had stalled past the load budget, or step 5 had taken more than 60 s, she would see A, B, C under "Order: PubMed's (MedCPT didn't load)".

### 5. Design decisions and trade-offs

**The decisions as rules:**

- When MedCPT runs on WebGPU, use the half-precision file `onnx/model_fp16.onnx`, pinned by repository commit, not the full-precision or 8-bit file (SPEC-027 D1).
- When the browser lacks a WebGPU adapter with `shader-f16`, render no switch and show PubMed's order with no message, not a slow CPU fallback (D2).
- When the download and set-up pass `MEDCPT_LOAD_TIMEOUT_S`, show PubMed's order with the fallback label, end the worker and clear the shared load, so the next try starts fresh. Set the value to 4 times one measured cold load, rounded up to the next 30 s, by amendment (D3).
- When the switch could ship, first fix every switch-only finding from the M3 final review, each test-first (D4: M1 to M8, M12).
- When the model changes, rerun the copy check (all 4 questions must keep NCBI's order) and the timed run. Max rates blind only the newly surfaced pairs, because ratings belong to a question and a paper, not to an order (D5).
- When results come in, keep both thresholds: nDCG@10 at least 0.05 above PubMed's, and a median of at most 15 s for 50 papers after loading. `SHOW_MEDCPT` stays `false` until Max names a passing result (D6).

**The options the spec considered:**

| Option | Why it was tempting | Why it lost (or "chosen") |
| --- | --- | --- |
| A. Half precision (fp16) on WebGPU | WebGPU's native format; about 220 MB, half of full precision | **Chosen** (Max). Costs one conversion and upload; scores shift slightly, so every check runs again |
| B. Full precision on WebGPU | File already uploaded; closest to NCBI's scores | 438 MB per visitor who turns the switch on |
| C. 8-bit on WebGPU | No new file | 8-bit dynamic quantization is a CPU format; likely slow or unsupported |
| D. Shorter text or fewer papers on the CPU | No GPU needed | Can't reach 15 s from 119 s; fewer papers changes what the 50-paper bar measures |

**What it costs, and the rollback:** visitors without WebGPU and `shader-f16` (some Safari versions and older machines) get no MedCPT. The optional download doubles to about 220 MB. Max converts and uploads one more file and rates any newly surfaced papers. The speed is measured on one machine, Max's, so a slower graphics chip may still run into the 60 s budget and fall back. Rollback: keep `SHOW_MEDCPT = false`. The 8-bit CPU file stays in the model repository's history.

**Left out on purpose:** a different ranking model, shorter text or fewer than 50 papers, multi-threaded CPU scoring (it needs response headers a static host can't send), and deploying or turning the switch on (Max's steps after a passing result).

**How it follows the architecture rules:**

- **Checks in code:** the budgets, the score validation and the fallback are code. The model only returns numbers.
- **A model with no tools:** MedCPT can't fetch, write text or plan. Even its downloads pass the worker's allowlist guard.
- **Budgets in [web/lib/config.ts](../../../web/lib/config.ts):** the new `MEDCPT_LOAD_TIMEOUT_S` sits beside `RANK_TIMEOUT_S` and changes only by amendment.
- **Spec before code, one change at a time:** one variable changes (device and precision), the thresholds stay fixed, and the same blind test decides.
- **Outside the fixed graph:** the switch reorders what the graph's `rank` step produced. It doesn't add a step to the graph.

### 6. The pattern behind it

- **CCAR-F domain:** no close domain. The lens file says MedCPT reranking is "a retrieval and vocabulary topic outside the exam's scope", so this section keeps only the pattern.
- **The pattern:** a *second-stage reranker* in retrieval. A cheap first stage (PubMed's search) finds candidates, and a costly, more accurate model reorders only the top few. The design around it is *graceful degradation*: the optional stage has its own time limits, a capability check and a labelled fallback, so the baseline is never lost. Without that, a slow or missing reranker means a frozen page or a silently worse list.
- **Best practice:** the speed and quality bars were set before any run, and the model is chosen by a trial against them. That is the same "success criteria first" practice the lens file cites for the answer model's trial (SPEC-014). This topic doesn't depend on Llama or WebLLM: MedCPT is a separate scoring model and the answer flow doesn't run through it.

### 7. Where it stands and how it got here

- **Path:** problem: ISSUE-022 (timer never fired; resolved) and RESULT-T030-MEDCPT-20261212 (FAIL, speed) and known limit K1 → decision spec: SPEC-027 (**proposed**, not accepted) → tests: AC1 to AC4 (not started) → code: fp16 file, WebGPU loading, load budget, D4 fixes (not started) → live run: copy check plus timed run on Max's machine (not started) → gate: no milestone gate. Shipping needs a decision row naming a passing `score-rank` result (not started). M3 itself was signed off at 16:03 today, with the switch not shipped.
- **Open issues touching it:** none marked `open`. ISSUE-023 (score scripts in the Claude Code sandbox) is `workaround` and affects running `rank:sheet` and `score:rank` from here.
- **Live numbers on record:** CPU 8-bit in a worker: nDCG@10 MedCPT 0.9002 against PubMed 0.8203 (+0.080), better on 7 of 10 questions, tied on 2, worse on Q04. Median 119,158.5 ms for 50 papers. Copy check 4 of 4. Model file 110,334,344 bytes. No WebGPU run exists.
- **Uncommitted changes:** SPEC-027 was written after this session's starting git snapshot, so I can't tell whether it is committed. I described the code as it is on disk: CPU, `q8`, no device option.
- **Where the sources disagree:** STACK §11 still says "M3, not built". In fact the CPU switch is built behind the test-only flag, and M3 is signed off with the switch not shipped. Neither reference mentions WebGPU, the worker or the load budget. I trusted the code and SPEC-025/027. I can update both references if you want.
- **Misconception to watch for:** "WebGPU makes MedCPT ship." It only gives MedCPT a chance to meet the 15 s bar. The bar, the blind ratings and Max's decision row still decide, and half precision can shift scores enough to change the copy check or the nDCG result.

### 8. Check your understanding

**Question:** SPEC-027 starts the new load budget when the switch is turned on, but leaves the 60-second `RANK_TIMEOUT_S` starting only *after* the model is ready. Why keep two separate clocks instead of one longer one covering everything? What would one combined clock do to the 15 s speed measurement?

- **Quiz:** Q-22 "When MedCPT ships" (L3, ranking) is in the bank. It is marked `Reviewed: no`, so it is a draft.
- **Code level:** I can add the code-level view (the scorer's load options, the worker's message flow, where D2's adapter check would go), or do a Mode 3 walk through `rerankTop` and the switch.
- **Study note:** I can save part 2 as a study note in `00_DOCUMENTS/`.

---

## Max asked: "what is th use of webgpu is the application deployed in huggingface?"

*Mode 2: explain. Saved: 2026-12-12 16:30 EST*

**Follow-up on MedCPT on WebGPU: what WebGPU is for, and where the app is deployed.**

**No, the app isn't deployed on Hugging Face.** It's a static website on **GitHub Pages**, at https://datagodzilla.github.io/papergraph-lite/. CI in `.github/workflows/ci.yml` deploys it on a push to `main` when Max's `PAGES_ENABLED` variable is on (README; DECISION-RELEASE-1-20261206). There is no server of any kind. GitHub Pages only hands the visitor's browser the page's files.

**Hugging Face is only a file host for model weights.** When a visitor's browser needs a model, it downloads the weights from Hugging Face. That's why `huggingface.co` and its download host `us.aws.cdn.hf.co` are on the allowlist in [web/lib/config.ts](../../../web/lib/config.ts). Nothing *runs* on Hugging Face:

| Piece | Where it lives | Where it runs |
| --- | --- | --- |
| The website (HTML, JavaScript) | GitHub Pages | Visitor's browser |
| PubMed and iCite data | NCBI and NIH servers | Fetched live by the browser |
| Answer model weights (Llama 3.2 3B, about 1.8 GB) | Hugging Face | Visitor's browser, on WebGPU |
| MedCPT weights (`datagodzilla/MedCPT-Cross-Encoder-ONNX`) | Hugging Face (Max's copy) | Visitor's browser: CPU today, WebGPU if SPEC-027 is accepted |

**What WebGPU is for:** it lets a web page run maths on the visitor's **graphics chip**. A language model or a ranking model is mostly millions of multiplications, and a graphics chip does thousands of those at once, while the main processor does them a few at a time. That is what makes a "no server, no paid API" design possible: the visitor's own hardware does the AI work, so the site costs nothing to run and the question never leaves the browser.

The project uses WebGPU in two places:

1. **The answer model** (SPEC-014, WebLLM). This is built: [web/lib/answer/model.ts](../../../web/lib/answer/model.ts) checks `hasWebGpu()` and reports `no_webgpu` when a browser lacks it.
2. **MedCPT ranking** (SPEC-027). This is proposed: it would move scoring from the CPU (about 2.4 s a paper, 119 s for 50) to the graphics chip, to try to meet the 15 s bar.

**What public visitors see today:** neither. `SHOW_ANSWER` and `SHOW_MEDCPT` are both `false` in [web/lib/config.ts](../../../web/lib/config.ts), so the live site runs search with highlighted evidence only, and no model ever downloads there. WebGPU is used only in the test-only eval builds on Max's machine, until the M2 gate (answers) or a passing MedCPT result (ranking) lets Max turn a switch on.

**Check:** if the project had used a Hugging Face Space (a hosted server running the model) instead of WebGPU in the browser, which project rule would it break? Hint: SPEC-002.

I can explain WebLLM or the static export in full (Mode 2) if you want.
