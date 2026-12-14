# SPEC-030: The Answer Shows the Scores in Its Quotes and a Summary Written by Code; Results Come in Pages of 10, With Scroll Buttons and Example Questions
*Created: 2026-12-13 12:07 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-13: "approve SPEC-030, write the build plan") |
| Changes | SPEC-011 D3 (one exception: scores are shown inside the answer panel only; cards and the comparison table keep `SHOW_METRICS = false`), SPEC-023 (the answer panel gains text written by code; the model still writes none), SPEC-001 R7 and R8 (the results screen shows 10 papers at a time). SPEC-019's `SHOW_ANSWER` switch and the M1-metrics gate (T-019) are unchanged |
| Loop | After M4 (2026-12-13). Max asked for summarized prose below the quoted points; a scratch experiment showed the browser model can't write it safely (below), so Max chose "Code-built summary line" and "Pages of 10", approved the mockup, and said "yes, code-built paragraph, write the spec" and "Also add 3 examples questions to search below the search bar" |

## Context

The answer panel (SPEC-023) quotes up to 4 sentences that the browser model picked, word for word, and says nothing else. Max wants a summary and the take-away numbers next to those quotes. Before deciding, a scratch experiment asked the 3B browser model and an 8B model (both through Ollama, development only) to write a cited summary of the top 10 papers for each of the 10 eval questions. It used live PubMed abstracts, so its outputs stay outside the repo. Each written sentence was graded by hand against its cited abstracts (by Claude; Max has not re-graded them):

| Model | Sentences written | Supported | Unsupported | Faithful but off the question | No finding or no citation |
|---|---|---|---|---|---|
| 3B (the site's model) | 35 | 13 | 16 | 2 | 4 |
| 8B | 34 | 17 | 11 | 4 | 2 |

The unsupported sentences relabelled risk and odds ratios as hazard ratios, moved numbers between papers, invented values and claims, and dropped or swapped populations. The old prose checks caught 26 of the 27 unsupported sentences but also failed 8 supported ones, and nearly every sentence that passed was a close copy of one abstract sentence. So a model-written summary is not viable here. A summary written by code from the numbers inside the quoted sentences is: it can only repeat what the page already shows.

Separately, every search shows all of its up to 100 results (`RETMAX = 100`) as one long list, and the search box gives no hint of what to ask.

## Grilled

| Question | Answer |
|---|---|
| The metrics gate (T-019) hasn't passed. Why show scores at all? | The cards and table stay off. In the answer, each score sits directly under the sentence it was read from, so a reader can check it at a glance; and Max reviews every score shown for the 10 eval questions before sign-off (AC14) |
| Could the summary still mislead without the model? | Only through its wording, so the wording is fixed: counts and ranges, no direction or effect words, never a combined number across kinds or papers (D3, AC4) |
| Does paging change which papers the answer reads? | No. Evidence selection runs on all results; paging is display only (D5, AC10) |

## Options considered

| Option | Pros | Cons |
|---|---|---|
| A. Model-written summary with checks | Reads naturally | In the experiment, 16 of 35 sentences from the site's model were unsupported; checks reject good sentences and pass only near-copies |
| B. Summary written by code from the quoted sentences' scores, plus score chips and a score table (chosen) | Can't state anything the quotes don't; testable with exact strings | Reads plainer; covers only sentences with a score the extractor finds |
| C. Do nothing | No new risk | Max's request unmet; long unpaged list stays |

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | A new switch `SHOW_ANSWER_METRICS: boolean = true` in `web/lib/config.ts`, read through one helper `answerMetricsShown()` that returns `answerShown() && SHOW_ANSWER_METRICS`. Scores appear only in the answer panel. `SHOW_METRICS` and `metricsShown()` are untouched, so cards and the comparison table still show no scores | Max: "turn metrics on for the answer only, keep counts and ranges". Because it depends on `answerShown()`, the public site shows no scores while `SHOW_ANSWER` is false |
| D2 | A pure function `answerFindings(claims, sentencesById)` in `web/lib/answer/findings.ts`, called in `runAnswer` after `output_guard` and attached to the answered outcome as `findings`. It runs `extractMetrics` on **each quoted sentence on its own** (one sentence per call), so no value is carried from a sentence the page doesn't show. It returns, per quote, the metrics found, and a list of groups keyed by kind (plus unit for follow-up), each with the count of quotes reporting it and the lowest and highest point value | Keeps every number traceable to one visible sentence; pure so it is unit-tested without the model |
| D3 | **Summary written by code**, at the top of the answer panel, above `ANSWER_LABEL`, under the label "Summary written by code from the scores in the quoted sentences, not by the AI model." It is built only from these templates, in this order: (1) "The model quoted {q} sentence(s) from {p} of the {N} papers listed." (S1) (2) one sentence per score group, in the order AUC, hazard ratio, odds ratio, risk ratio, sample size, follow-up: "One quoted sentence reports {a/an} {name} of {value}." or "{k} quoted sentences report {a/an} {name}, from {low} to {high}." (3) if any quote has no score: "{m} quoted sentence(s) report(s) no score." (4) if two or more groups: "Each kind of score is reported separately, and none are combined." If no quote has a score, (2) to (4) are replaced by "None of the quoted sentences reports a score." Names in prose are lower case except AUC; sample sizes use thousands separators; follow-up carries its unit | Fixed templates can be tested string for string; they contain no direction, effect or significance words and never average or add values |
| D4 | **Score chips** under each quote, one per metric, using `metricLabel` (for example "Hazard ratio 0.79 (0.72 to 0.87)"). A quote with no score shows a grey "No score in this sentence". **Score table** below the quotes: columns Score, Quotes reporting it, Range, one row per D2 group, with the note "Counts and ranges only, from the quoted sentences. Scores of different kinds or papers are never combined, and no direction or effect is stated." | The chips put each number beside its source; the table repeats the same groups as the summary |
| D5 | **Pages of 10.** `PAGE_SIZE = 10` in config. The page slice is taken after sorting and filtering; the cards and the comparison table show the same 10 papers. A pager sits above and below the list: "Showing 1–10 of 64 · ‹ Previous · Page 1 of 7 · Next ›". A change of filter, sort or search returns to page 1. A quote's `[id]` link clears filters, opens the page holding that paper, scrolls to the sentence and highlights it, as today. The results summary line reads "showing {from}–{to} of {shown}" (S1). Evidence selection, ranking, diagnostics and `RETMAX` are unchanged | Max: "limit the results to 10 results per page" |
| D6 | **Floating scroll buttons**: two real `<button>`s, fixed on the right edge and centred vertically, with aria-labels "Back to top" and "Go to bottom". "Back to top" appears once the page has scrolled more than 60% of the window height; "Go to bottom" hides within one window height of the bottom. They are reachable by keyboard, show a visible focus ring, and scroll smoothly unless the visitor prefers reduced motion, when they jump | Max: "floating clickable buttons to move up and down", "floating at the center of the page" (read as centred vertically on the right edge, as in the approved mockup) |
| D7 | **Three example questions** under the search box, after "Try an example:", as buttons. Clicking one puts the question in the box and runs the search. They live in config as `EXAMPLE_QUESTIONS`: "How well does the LACE index predict hospital readmission compared with machine learning models?", "Does vitamin D supplementation reduce fracture risk in older adults?", "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?" | Max asked for three; these come from the user manual's use cases, which were run on the live site, and each spans a different kind of question (prediction, prevention, drug comparison) |
| D8 | Built as its own small plan after M4's gate is signed off, by one session at a time in `web/` | Both this work and M4 edit `web/`; M5's gate (T-019) is not affected |

### Details settled for the builder

A builder check raised these. Each is Claude's call, for Max to confirm while reading:

| # | Question | Settled as |
|---|---|---|
| S1 | Which N does summary template (1) use? | The number of papers loaded in the results list (`articles.length`, at most `RETMAX`), not PubMed's total. Template (1) therefore reads "…from {p} of the {N} papers listed." The results line keeps PubMed's total ("{count} papers found") and its "showing …" part becomes "showing {from}–{to} of {shown}", where {shown} is the number left after filters; the pager uses the same numbers |
| S2 | Where does the page number live, and what resets it? | Page state moves up to the component that owns both the answer slot and the ranked list, so a quote link can find a paper's page in the current order. A filter, sort, rank-order (MedCPT) switch or new search returns to page 1. Data arriving later (citation counts) keeps the page number, clamped to the last page |
| S3 | Several scores of one kind in one quote, or equal values? | A quote counts once per kind. The range uses every point value (`Metric.value`) of that kind in every quote, never interval bounds. If every value in a group is equal, the sentence reads "{k} quoted sentences report {a/an} {name} of {value}." Follow-up groups by unit and is never converted |
| S4 | Number formatting | One shared formatter, the one `metricLabel` uses (plain value; thousands separators for sample size), so the summary, chips and table always show the same text for a value |
| S5 | Where do the examples and scroll buttons appear? | Examples sit under the search box on the search page at all times and are disabled while a search runs. Scroll buttons mount on the search page only, not on the privacy or admin pages, at every screen width; a browser test checks they don't cover the pager |
| S6 | How does an example run the search? | It sets the box's text and starts the search with the example text directly, not by submitting the form; a running search is replaced as today |
| S7 | Does `findings` reach eval files or diagnostics? | No. `findings` is display only. The answer-eval payload (`web/lib/evals/payload.ts`) keeps recording sentence IDs only, and diagnostics keep step codes only |
| S8 | Does AC14 block merging the code? | No. The code tasks are done when their tests pass and review passes; AC14 is part of the sign-off, as Max's answer review was for M2 |

## Consequences

- **Gets better:** the answer states its numbers next to their sources; a reader gets a one-paragraph overview without any model-written text; long result lists are easier to move through.
- **Gets worse / trade-offs accepted:** the summary is plain and covers only scores the strict extractor finds; a quote whose score the extractor misses shows "No score in this sentence". Paging means a reader must click to see papers 11 onward; a find-in-page search only sees the current page.
- **Public site:** the scroll buttons, pages and example questions appear on the public site. The summary, chips and table appear only where the answer does, which today is the fake-model and answers-eval builds (`SHOW_ANSWER` stays false).
- **Effect on the ship threshold (SPEC-001 §6):** none. The M2 answer checks and their results are unchanged; findings are computed after `output_guard` from sentences that already passed.
- **Diagrams to refresh (`/archify`):** the answer flow gains one step after `output_guard` ("findings, by code").
- **Rollback:** set `SHOW_ANSWER_METRICS = false` (removes chips, summary and table); set `PAGE_SIZE` to `RETMAX` to show every result on one page.

## Acceptance criteria → tests

| # | Criterion | Test |
|---|---|---|
| AC1 | `answerFindings` reads each quoted sentence on its own: a value that `extractMetrics` would carry from a neighbouring sentence is not attributed | `web/tests/answer/findings.test.ts` |
| AC2 | Groups by kind (and unit for follow-up), with count and lowest and highest point value; never a sum, mean or pooled value; intervals are not used for the range | `web/tests/answer/findings.test.ts` |
| AC3 | The summary matches the D3 templates exactly for fixtures with one group, several groups, a repeated kind, a quote with no score, and no scores at all, including singular and plural | `web/tests/answer/summary.test.ts` |
| AC4 | Over every combination of kinds, the summary contains none of: reduce, increase, lower, higher, improve, worse, benefit, harm, protect, effect, significant, associated, cause, risk of, better | `web/tests/answer/summary.test.ts` |
| AC5 | Panel order: summary label, summary, `ANSWER_LABEL`, lead line, quotes each with chips, score table with its note | `web/tests/answer-panel.test.ts` |
| AC6 | With `SHOW_ANSWER_METRICS` false, the panel shows quotes only (no summary, chips or table). With it true, cards and the comparison table still show no scores while `metricsShown()` is false | `web/tests/answer-panel.test.ts`, `web/tests/results-components.test.ts` |
| AC7 | The deployed build shows no answer and no score anywhere | `web/e2e/metrics-off.spec.ts`, unchanged |
| AC8 | With 64 results: 10 cards and 10 table rows, "Showing 1–10 of 64", Next shows 11–20, Previous is disabled on page 1 and Next on the last page; a filter, sort or new search returns to page 1 | `web/tests/results-components.test.ts`, `web/e2e/results.spec.ts` |
| AC9 | A quote link to a paper on page 3 opens page 3 and highlights its sentence | `web/e2e/answer.spec.ts` |
| AC10 | The answer's evidence is chosen from all results, whatever page is open | `web/tests/graph.test.ts` |
| AC11 | Scroll buttons: hidden at the top; "Back to top" appears after scrolling; each moves to its end; both work by keyboard; with reduced motion they jump | `web/e2e/results.spec.ts` |
| AC12 | Three example buttons render under the box; clicking one fills the box and runs the search; each example passes `checkInput` and `checkScope` | `web/tests/results-components.test.ts`, `web/tests/config.test.ts`, `web/e2e/results.spec.ts` |
| AC13 | No new address is contacted and the content security policy is unchanged | `web/e2e/network.spec.ts`, `web/e2e/privacy-requests.spec.ts`, unchanged |
| AC14 | Max reviews the summary, chips and table for the 10 eval questions in the answers-eval build: 0 wrong values, labels or attributions, recorded in `00_PROJECT_TRACKER/decisions.md` before sign-off | Manual review by Max |

Existing tests that count every result card are updated to count across pages, never deleted or loosened.

## For a non-technical reader

When the tool answers a question, it will now open with a short paragraph that says how many sentences it quoted and which numbers they contain, for example "a hazard ratio of 0.79". That paragraph is written by fixed rules, not by the AI, because a test with real searches showed the small AI model often got numbers and populations wrong when it wrote its own summary. Each quote will show its numbers beside it, so a reader can check them. Results will come 10 to a page, with buttons to jump up and down the page and three example questions to try. The answer itself is still switched off on the public site; turning it on is a separate decision.

## What I learned

*Max, 2026-12-13 19:02 EST, chosen from two drafts ("Both, A then B").*

I asked for a summary written by the model and thought a bigger model would fix the errors. The scratch test showed the 8B model was only a little better than the 3B (17 of 34 sentences supported against 13 of 35), and the checks that caught bad sentences also threw out good ones. When every number has to be right, code should build the summary from numbers the page already shows, and the model should only choose.

A one-off experiment before writing the spec stopped a wrong build: grading 69 real sentences settled what arguing about it couldn't. Fixed templates can be tested string for string and free prose can't, so the plainer summary is the one I can trust. My own review of every score shown (AC14, 0 wrong values) is the step I wouldn't skip.

## Out of scope

- A summary written by the model, from any model size (the experiment above).
- Scores on result cards or in the comparison table (`SHOW_METRICS`, T-019).
- Turning on the answer on the public site (`SHOW_ANSWER`, its own decision row under SPEC-019).
- Changing `RETMAX`, ranking, evidence selection or the number of quoted sentences.
