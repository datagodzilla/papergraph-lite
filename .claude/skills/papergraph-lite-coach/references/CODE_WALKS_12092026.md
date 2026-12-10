# PaperGraph Lite code walks
*Created: 2026-12-09 15:28 EST*

Guided Pass 2 walks through the code. Go one stop at a time: open the file, read the lines with Max,
ask the stop's question, wait for the answer, then move on. Commands run from the project folder.

Unit tests need no network and use synthetic data:
`npm --prefix web test -- <path under web/>`. Anything marked **live** reaches PubMed or downloads the
answer model (about 1.8 GB); Max runs those, or the coach runs them only with Max's go-ahead.

## Which walk teaches what

| Walk | Learning goal | Main files | Tests to run |
| --- | --- | --- | --- |
| A. A question becomes a query | L1 | `lib/pubmed/query.ts`, `lib/pubmed/client.ts` | `tests/pubmed/query.test.ts`, `tests/pubmed/client.test.ts` |
| B. The search half of the graph | L2 | `lib/graph.ts` (`runSearch`) | `tests/graph.test.ts` |
| C. The guards | rules | `lib/guards/*.ts` | `tests/guards/` |
| D. An answer and its checks | L2 | `lib/graph.ts` (`runAnswer`), `lib/answer/*.ts` | `tests/answer/`, `tests/graph.test.ts` |
| E. Network limits | rules | `lib/config.ts`, `scripts/csp-first.mjs` | `tests/allowlist.test.ts`, `tests/csp-first.test.ts` |
| F. Evals and their results | rules | `scripts/score-*.ts` (wrappers), `lib/scoring.ts`, `lib/scoring-run.ts`, `scripts/eval-answers.ts`, `lib/evals/payload.ts` | `tests/evals/` |

All paths are under `web/`.

## Walk A: a question becomes a query (L1)

1. `tokenize` and the two word lists in `query.ts`. *Ask:* why are "well", "compared" and "patients"
   removed when they are real English words?
2. `buildQueries`. *Ask:* for nine key terms, what are the three queries? (First six, then five, then
   four; SPEC-007.)
3. `search` in `client.ts`: the loop over queries, `bestCount`, and the break once `r.count >= MIN_RESULTS`.
   *Ask:* the keep-best comparison is `r.count > bestCount`. Why `>` and not `>=`? (A tie keeps the
   earlier, longer query.)
4. The rate limit, the 429 retry with `RETRY_BACKOFF_MS`, the timeout and `PubmedUnavailableError`.
   *Ask:* why does a timeout get no automatic retry? (SPEC-005 D3.)
5. Run `npm --prefix web test -- tests/pubmed/query.test.ts tests/pubmed/client.test.ts`. Watch for the
   test that fakes the clock (ISSUE-010 is the story of getting it right).

Exercise: predict the queries for Dana's LACE question, then check them with a one-off test case you
write and delete. Don't commit it.

## Walk B: the search half of the graph (L2)

1. The state type and `SearchOutcome` (a discriminated union on `status`). *Ask:* what can the page do
   with `status: "stopped"` that it can't with a thrown error?
2. The nodes, in order, and the `timed` wrapper that records `NodeTiming` for diagnostics.
3. The conditional edges. *Ask:* which flags send the graph to `END`, and what does the visitor see in
   each case?
4. `rank`: PubMed's order is the rank (R10). `extract`: `metricsShown()` decides whether metrics run
   (SPEC-011 D4).
5. Run `npm --prefix web test -- tests/graph.test.ts tests/graph-metrics-off.test.ts`.

## Walk C: the guards

1. `input.ts`: `scanIdentifiers` and `checkInput`. *Ask:* why does the graph stop rather than redact?
2. `scope.ts`: `PROGNOSIS_GATED` versus `PROGNOSIS_ALWAYS`, `hasPersonalWord`, the `US` and `I` rules.
   *Ask:* why is "phase I trial survival" in scope? (SPEC-008 D3.)
3. `uni.ts`: why JavaScript's `\b` isn't enough for non-English letters.
4. `output.ts`: what the output guard looks for in an answer.
5. Run `npm --prefix web test -- tests/guards`.

## Walk D: an answer and its checks (L2)

This is the walk for L2: trace one claim back to its sentence and name each check between them.

1. `selectEvidence` in `answer/select.ts`: the cover pass, then the fill pass (SPEC-018). *Ask:* can
   the model see a sentence from the paper ranked 30th? (Yes, when, at some round, that sentence adds more
   uncovered content stems than any better-ranked one: the cover pass reads every non-retracted result, and only the fill
   is limited to the first `ANSWER_PAPERS`.) Then run the SPEC-018 block of `tests/answer/select.test.ts`.
2. `buildMessages`, `SYSTEM_PROMPT` and `stripMarkers` in `answer/prompt.ts`. *Ask:* what would an
   abstract that contains "SENTENCES END" try to do, and what stops it?
3. `parseDraft`. *Ask:* what happens to an unreadable reply? (It's a failed attempt; after the last one
   the outcome is `model_error` with `unreadable`.)
4. `checkCitations`, `checkGrounding`, `checkNumbers` in `answer/checks.ts`, in that order. *Ask:* which
   check stops a claim that writes "25%" when its sentence says "0.25"?
5. `runAnswer` in `graph.ts`: `loadOnce`, `armTimer`, `retryOrEnd`, and the final mapping to
   `AnswerOutcome`. *Ask:* when is the outcome `not_enough_evidence` rather than `held_back`?
6. Run `npm --prefix web test -- tests/answer tests/graph.test.ts`.

Exercise: in a scratch test, build one claim that fails each check in turn. Explain each failure message
before running it.

## Walk E: network limits

1. `ALLOWED_ORIGINS` in `config.ts`, with the SPEC-014 D3 comment.
2. `scripts/csp-first.mjs`: how the built pages get the policy from the same list.
3. `tests/allowlist.test.ts` and `e2e/network.spec.ts` (AC2). *Ask:* what does the build scan look for,
   and why not the word `LANGSMITH`? (SPEC-006 D2.)
4. Run `npm --prefix web test -- tests/allowlist.test.ts tests/csp-first.test.ts tests/config.test.ts`.

## Walk F: evals and their results

1. `scripts/score-search.ts` is a thin wrapper (flags, default paths). The logic is in `lib/scoring.ts`
   (`SEARCH_THRESHOLD`, `fingerprintQuestions`, `scoreSearch`: `hitAt5`, `pass`, `reasons`) and
   `lib/scoring-run.ts` (`runSearchScoring`: the live loop through `runSearch`, the `--from` re-score
   guard and the exit codes).
2. `scripts/score-metrics.ts`, also a wrapper; `scoreMetrics` in `lib/scoring.ts`: precision, recall,
   `wrongShown`, `missed`, and the two sha256 values (SPEC-011 D7). Don't open the test label files (SPEC-010 D3).
3. `scripts/eval-answers.ts`: status strings such as `held_back:grounding`; what is committed (ids,
   statuses, counts) and what never is (question or claim text).
4. `lib/evals/payload.ts`: what goes to LangSmith and what never does (AC14).
5. Run `npm --prefix web test -- tests/evals`.
6. **Live:** `npm --prefix web run score:search` and `npm --prefix web run eval:answers` reach PubMed or
   the model. ISSUE-011 and ISSUE-016 explain why these can fail inside Claude Code's sandbox.
