# PaperGraph Lite project map
*Created: 2026-12-09 15:28 EST*

Milestones, decisions, issues and eval results in one place, for recaps (Mode 4) and reading results
(Mode 5). Status here is a snapshot from 2026-12-09; for where things stand now, read
`00_PROJECT_TRACKER/tasks.yaml` and `00_PROJECT_TRACKER/decisions.md`.

## Milestones and gates

| Milestone | Delivers | Gate | Teaches |
| --- | --- | --- | --- |
| M0 Foundation | Static site shell, CI and deploy workflows (deploy off), the template's Python app removed (SPEC-002 D12) | AC1, AC2; CI's commands pass on Max's Mac. Signed off (GATE-M0) | Static export, allowlist, why a new repository |
| M1 Live search | Query rules, PubMed client and parser, highlights, study type, cards and table, iCite, guards, diagnostics, privacy and data notices | Search threshold plus AC3 to AC6 and AC8 to AC10, with metrics off (SPEC-011 D1). Signed off (GATE-M1) | L1; guards; failing parts separately |
| M2 Cited answer | Model trial and choice, checks, graph answer half, answer screen, LangSmith evals | SPEC-001 §6 answer thresholds; AC11 to AC14 | L2 |
| M3 Ranking and concepts | MedCPT experiment; MeSH-to-OMOP file and its licence decision | AC15, AC16, and both decisions recorded | L3, L4 |
| M4 Admin | Public `/admin`, scheduled live search evals, deploy history | AC17, AC18; privacy notice matches real requests | Static-site limits |
| M5 Metrics (new approach) | A different metric extraction approach, by new spec (SPEC-013 D3, D5) | 0.95 precision and 0.70 recall on a fresh, frozen, blind-labelled set | Honest evaluation |

Snapshot on 2026-12-09 (late): M0 and M1 signed off. In M2, T-020 (model choice) is done, T-021 (checks)
and T-022 (graph and answer screen) are in review, T-023 (answer evals) is in progress, and ISSUE-019 is
open. The answer is off on the public site until the M2 gate passes (SPEC-019). T-019 (the metrics gate)
is blocked in M5.

## Thresholds (SPEC-001 §6, set before the first run)

| Eval | Threshold |
| --- | --- |
| Search (M1) | All 10 questions return results, and at least 8 have a paper Max rates relevant in the top 5 |
| Metrics (M5 now) | At least 0.95 of values shown are correct and at least 0.70 of labelled values found, on 30 or more abstracts |
| Answers (M2) | Every answer shown passes all checks; at least 7 of 10 questions get an answer; Max finds no unsupported claims. Since DECISION-ISSUE019-FIX-20261209: on two live runs, each at least 7 of 10, served from `out-answers-eval/` (SPEC-017 D4, SPEC-018 D4) |
| MedCPT (M3) | nDCG@10 at least 0.05 above PubMed's order from Max's blind ratings; median of 15 s or less to rank 50 papers |
| MedCPT copy (M3) | Same order as NCBI's model on 20 public test pairs |

Lowering any of them needs a decision spec, and the project's rules forbid lowering one to get green.

## Decision specs in one line each

| Spec | Rule it set |
| --- | --- |
| SPEC-000 | The template's baseline; a later spec that names a baseline row overrides it |
| SPEC-001 | The project: R1 to R24, budgets, guardrails, thresholds, AC1 to AC18 |
| SPEC-002 | Browser-only: static site, WebLLM, one fixed graph, no per-answer reviewer, no tracking, live data, Dana, selected reuse, pinned versions, network list, no `MAX_STEPS` or `MAX_REPLANS` |
| SPEC-003 | The summary hub comes from the template, ported without git or subprocess, and Lite uses it |
| SPEC-004 | `tool=papergraph-lite`, no email or key; NLM's data notice on every page; R25 |
| SPEC-005 | 15 s request timeout, 1 s wait before the one 429 retry, no automatic retry on timeout, cancel stays a cancel |
| SPEC-006 | No LangSmith client in the site; the build scan looks for keys, not library setting names |
| SPEC-007 | The first query keeps at most 6 key terms; fallbacks unchanged; edited queries untouched |
| SPEC-008 | Personal words gain "our", lower-case "us" and upper-case "I" (not after type, phase and so on); not "we", "you", "your" |
| SPEC-009 | The hub shows points per milestone, split into done, in review and to do |
| SPEC-010 | The first 30 labelled abstracts become development data; the gate runs on 30 new PMIDs frozen first and labelled blind by Max; Claude never opens test abstracts or labels |
| SPEC-011 | Publish search with metrics off (`SHOW_METRICS = false`); metrics get their own gate; sets whose misses were seen become development data; freeze PMIDs and labels by sha256 before the one gate run |
| SPEC-012 | Guideline and Commentary types first, Observational study after MeSH, phase trials as Clinical trial; readable missing English titles with `titleSource` |
| SPEC-013 | The metrics gate is closed as not passed; M1 is search only; metrics move to M5 and resume only with a new approach |
| SPEC-014 | Llama-3.2-3B (q4f16_1, WebLLM 0.2.89) writes answers; about 1800 MB; three model hosts added; Llama licence duties |
| SPEC-015 | `script-src` adds `'wasm-unsafe-eval'` only |
| SPEC-016 | `not_enough_evidence` shows exactly "Not enough evidence in these abstracts to answer." |
| SPEC-017 | Proposed. Grounding would ignore framing words (except direction words), a fixed function-word list and one-character tokens (D1, **held**: "Prove it first"). Built: D3, a test-only build (`out-answers-eval/`, `NEXT_PUBLIC_ANSWER_EVAL_HOOK=1`) that names the words grounding failed on, kept out of the committed summary |
| SPEC-018 | Accepted and built. `selectEvidence(articles, question)` first covers the question's content stems from every non-retracted result, then fills round-robin from the first `ANSWER_PAPERS`; limits unchanged; `GROUNDING_IGNORED` lives in `select.ts` only; search, checks and gate unchanged. First live run: 1 of 10 answered (ISSUE-019 step 18); step 19 then found 33 of 35 held-back words were in the evidence |
| SPEC-019 | Accepted and built, from ISSUE-020. `SHOW_ANSWER = false` keeps the cited answer off the public site until a decision row names both passing M2 gate runs and Max's review; `answerShown()` reads the test flag `NEXT_PUBLIC_TEST_SHOW_ANSWER`, set only by the fake-model and answer-eval builds; a CI browser test checks `out/` shows no answer |
| SPEC-020 | Accepted and built, from ISSUE-019 step 19. A grounding retry names where each missing word is (`groundingRetryLine`: up to 3 sentence IDs from this answer's evidence, or "leave it out"); the grounding rule, `MAX_SYNTH_ATTEMPTS`, selection and the gate are unchanged. No live run yet |

## Issues worth studying

Each file in `00_LOGS/` has a Predict First section; use it before revealing the cause.

| Issue | Lesson |
| --- | --- |
| ISSUE-001, 003, 004, 008, 009, 011, 016 | Claude Code's sandbox (ports, registry, hosts, DNS, home folder) causes failures that aren't bugs in the code; check where a command runs before debugging it |
| ISSUE-006 | A test can't show it fails for the right reason if an earlier assertion fails first |
| ISSUE-010 | A fake clock must move when the fake sleep is called, or rate-limit tests prove nothing |
| ISSUE-012 | Tailwind scans every file, including a check script's own strings, so a check can pass on its own text |
| ISSUE-013 | An unscoped `getByRole("alert")` also matches Next.js's route announcer; scope locators to `<main>` |
| ISSUE-014 | Rule-based extraction: precision first, and a test set whose misses you've seen is no longer a test set |
| ISSUE-015 | A CI test that lists the allowed workflow commands must change with the workflow |
| ISSUE-017 | Long model downloads: share the cache, name page failures, resume automatically |
| ISSUE-018 | A build without `NEXT_PUBLIC_BASE_PATH`, a broad `Download` locator and a button that couldn't wrap broke 21 browser tests |
| ISSUE-019 | Open: the live answer eval answered 3 of 10; its concepts are the lexical grounding check, small-model paraphrase, eval observability (step codes, then the missing words of SPEC-017 D3), evidence coverage (SPEC-018) and the claim-to-citation step (SPEC-020). Each fix removed one cause without raising the count. Its Root Cause section is still being written; read the latest Approach rows |
| ISSUE-020 | Workaround: a deploy put the cited answer on the public site before the M2 gate; a feature behind an open gate needs a switch that is off by default and a CI test on the deployed build (SPEC-019) |
| ISSUE-032 | Workaround, parked (added 2026-12-16): the SPEC-033 learned scorer was precise but found 0.345 to 0.500 of labelled values against 0.75. Holding out whole sets left `or`/`rr` below `MIN_POSITIVES` (dev1 capped at 0.741), and 358 labels were too few. SPEC-034 closed T-019 as not passed and parked two ways back: balanced 5-fold by paper (D5) and 30 to 60 more labelled abstracts (D6). Good for a solutions discussion: which way back, and why |

## Metrics after SPEC-013 (added 2026-12-16)

The rows above stop at SPEC-020. For the metrics thread, read these specs and `00_PROJECT_TRACKER/decisions.md`:

| Spec | One line |
| --- | --- |
| SPEC-031 | The browser model labels the numbers code finds; stopped at the development bar (DEV-STOP-SPEC-031-20261215: precision 0.215 to 0.352) |
| SPEC-033 | A learned logistic-regression scorer picks metrics from code's candidates; stopped at the held-out bar (DEV-STOP-SPEC-033-20261216: recall 0.345 to 0.500) |
| SPEC-034 | The metrics gate (T-019) is closed as not passed; metrics stay off; the SPEC-033 code stays unwired; the test-hook fix moves to T-068; two parked ways to reopen (balanced folds, more labels) need a new spec |

**`train-metrics-heldout-<dev>-*.json`** (SPEC-033 held-out runs): like `score-metrics`, plus `heldOut`, `trainedOn`, `kindsFired`, `coverage` (labelled vs listed as candidates, per kind), `weightsSha256`, `bar` and `met`.

## Reading eval results

Files are in `eval/results/`, named `<script>-<UTC time>.json`. Committed files hold ids, PMIDs, statuses
and numbers, never abstract or claim text. The answer eval's raw `answers-*.json` is gitignored and also
holds each question, the model's claims and the missing words; read its committed `answers-summary-*`
instead. Never open `eval/metric_labels_test*.json` (SPEC-010 D3).

**`score-search-*.json`** (M1 search). `threshold` gives `questions`, `hits` and `top`. Each run has
`questionId`, `status`, the `query` sent and its `pmids`. `score` has `returned`, `failed`, `hitAt5`,
`unrated` (PMIDs Max hasn't rated), `complete`, `pass` and `reasons`. `questionSet.fingerprint` proves
which question set was scored. A `-rescore` file rescored a saved run, without a new search.

**`score-metrics-*.json`** (metrics). `threshold` gives `abstracts`, `precision`, `recall`. `score` has
`precision` (correct / found), `recall` (correct / labelled), `wrongShown` (values shown that were wrong:
precision misses) and `missed` (labelled values not found: recall misses), `pass` and `reasons`.
`labelsSha256` and `pmidsSha256` must match the frozen hashes in `decisions.md` for a gate run; a run
named a diagnostic there (SPEC-013 D6) is never a gate attempt.

**`model-trial-*.json`** (M2 model choice). Per model: `load_seconds`, `speed.chars_per_second`,
`readable_share`, `pass_all_checks_share`, `first_try_pass_share`, `failed_checks`, `transferred_mb`,
`request_origins`, `cache` (`warm`, `cold` or `unknown`) and, after a lost page, `resumes`. A model that
failed has `error` (a fixed word such as `no_webgpu`, `load_failed`, `LoadTimeout` or `TrialTimeout`)
instead of scores. Files made through the graph carry `pipeline: "runAnswer"` and
`evidence: "first_3_per_paper_fixture_order"` in the header, and per model `attempts` and
`first_try_pass_share`; earlier single-shot files have neither. Compare models on the share passing all
checks first, then speed and download size. Origins feed the allowlist (SPEC-014 D3).

**`answers-summary-*.json`** (M2 answers). `counts.total`, `counts.answered`,
`counts.everyAnswerCitesOwnResults` and `counts.byStatus`, with statuses `answered`,
`not_enough_evidence`, `held_back:<check>`, `no_answer` and `failed:<code>`. Each question has its
`status`, `pmids`, `citedSentenceIds` and, in newer files, `steps` (the answer run's step codes, such as
`verify` with `retry_grounding`). The summary has no `pass` field. The words grounding failed on
(SPEC-017 D3) are only in the `eval:answers` printout and the gitignored raw file. Judge it against "at least 7 of 10 answered", then look at which
check holds most answers back: that points to the code and test to study (Walk D). The summary doesn't
re-run the checks, and Max's read for unsupported claims is a separate step.

What to say about any result: the threshold, the numbers, what the file says about `pass`, the failure
pattern, and what to study. Never call a gate passed, and never suggest a lower threshold, a weaker
check or another look at a seen test set.
