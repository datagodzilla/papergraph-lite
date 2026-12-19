# SPEC-035: MedCPT Ranking Ships on the Public Site, as an Opt-In Switch
*Created: 2026-12-17 21:05 EST*

| Field | Value |
|---|---|
| Status | proposed, parked for a later date (drafted at Max's request, 2026-12-17; not accepted, no work started) |
| Changes | SPEC-025 D9 and SPEC-027 D6 (`SHOW_MEDCPT` turns on); SPEC-027 D4 M8 (the build check and runtime copy follow the switch, not only the eval-build flag); closes deferred minors m1–m5, S27-T1 and S30-T4d in `00_PROJECT_TRACKER/DEFERRED_MINORS_12132026.md` |
| Loop | After M5 closed (DECISION-M5-STAYS-CLOSED-20261217): "draft a decision spec to ship MedCPT and save it for later date task to work on" |

## Context

MedCPT already passed its gate. RESULT-SPEC027-MEDCPT-20261213 scored run `rank-run-2026-12-13T00-42-31Z` (`eval/results/score-rank-2026-12-13T12-21-49Z.json`) as **PASS**: nDCG@10 0.896 against PubMed's 0.806 (+0.090, needs +0.05), and a median of 10.7 s to rank 50 papers (needs at most 15 s), with the fp16 model on WebGPU. The load budget is set (`MEDCPT_LOAD_TIMEOUT_S` = 300, AMEND-SPEC-027-A2-20261213), which settled known limit K1.

The switch is still off for one reason the result row names: turning it on needs its own decision spec. The SPEC-027 final review (finding m1) found that three things follow the eval-build flag `NEXT_PUBLIC_TEST_MEDCPT`, not `SHOW_MEDCPT`:

- **The model import:** `loadMedcptForBuild()` in `web/components/results/rank-switch.tsx` imports the model only when the eval flag is `"1"`, so the bundler drops it from every other build.
- **The runtime copy:** only `web/scripts/build-medcpt-eval.mjs` copies the WebGPU runtime files (`ort-wasm-simd-threaded.asyncify.*`) into `public/ort/`.
- **The build check:** `web/scripts/check-medcpt-output.mjs` treats any build without the eval flag as switch-free, and fails if it finds a MedCPT worker or `/ort/` files.

Setting `SHOW_MEDCPT = true` alone would show a switch whose model can't load. Six other deferred minors (m2–m5, S27-T1, S30-T4d) were scheduled for this spec on 2026-12-13 (T-053). The privacy notice also names model downloads only for the answer, not for MedCPT.

## Open Questions for Max (to Grill Before Acceptance)

Each row has Claude's proposed answer. Max's answers replace them before the spec is accepted.

| Question | Proposed answer |
|---|---|
| Is the 2026-12-13 result still enough, or must the ranking run repeat first? | Repeat only the live copy check (SPEC-025 D7) on the shipping build, since the model revision and thresholds are unchanged. The ranking run and new ratings aren't needed |
| Which deferred minors must be fixed before shipping, and which can wait? | All six before shipping: each one reaches visitors once the switch is on |
| Should the download size and progress show (m4)? | Yes: "about 220 MB" on the switch, and progress while it loads |
| What does a visitor without WebGPU and `shader-f16` see? | No switch, as SPEC-027 D2 decided. No message |
| Does the switch remember its state between visits? | No: it starts off on every visit, so the model never downloads without a click |
| Is the switch on by default for capable browsers? | No: opt-in, like the cited answer (SPEC-002 D4) |

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| A. Ship as an opt-in switch, with the build path tied to `SHOW_MEDCPT` and the deferred minors fixed (**proposed**) | Visitors who want it get a better order (+0.090 nDCG@10). One build path, checked by the existing post-build check | Larger public build (worker and runtime files); about 220 MB download for visitors who turn it on; work on six minors first |
| B. Ship with only the m1 change, minors later | Fastest route to the switch | Known rough edges reach visitors: a broken scorer stays cached (m2), no download progress for up to 300 s (m4), a guard gap (m5) |
| C. Re-run the full ranking experiment, then ship | Fresh numbers on today's code | Costs Max another rating round for a result that already passed under unchanged thresholds |
| D. Leave it off | No work, no risk | The measured gain stays unused; the switch code keeps aging behind a flag |

## Decisions (Proposed)

| # | Decision | Why |
|---|---|---|
| D1 | **The switch turns on.** `SHOW_MEDCPT = true` in `web/lib/config.ts`, by a decision row naming `eval/results/score-rank-2026-12-13T12-21-49Z.json` (PASS) and the passing live copy check of D5. `MEDCPT_LOAD_TIMEOUT_S` stays 300 | SPEC-025 D9 and SPEC-027 D6 let the switch change only by a decision row that names a passing `score-rank` result |
| D2 | **One build path (fixes m1).** A build includes the model import, the WebGPU runtime files and the MedCPT worker when `SHOW_MEDCPT` is true or the eval flag is set, and only then. The guard in `rank-switch.tsx` reads a build-time constant that folds to a literal, so a build with the switch off still drops the model. The runtime copy moves from `build-medcpt-eval.mjs` into the normal build when the switch is on. `check-medcpt-output.mjs` takes its mode from the same rule, so the public build is checked in switch mode. The eval-only hooks stay eval-only (SPEC-027 D4 M6) | The switch must load in the deployed build, and the existing check must still prove that the output holds exactly the right files |
| D3 | **Privacy notice.** When `medcptShown()` is true, the notice says the ranking model (about 220 MB) downloads from Hugging Face only after the switch is turned on, names the hosts, and says the question and abstracts are not sent to them | The site's rule: every outside download is named before it happens |
| D4 | **Deferred minors, each test-first.** m2: any scoring failure (lost GPU device, hung session) clears the cached scorer. m3: an abandoned ranking frees the worker queue. m4: the switch shows the download size and progress. m5: the worker guard checks the final address for `no-cors` requests too, and its comment names dynamic `import()`. S27-T1: a failed fp16 conversion removes its partial file. S30-T4d: the results page keeps its page while MedCPT loads and ranks | Scheduled for this spec on 2026-12-13 (T-053); each reaches visitors once the switch is on |
| D5 | **Checks before the turn-on.** The live copy check (`web/e2e/medcpt-live/copy-and-run.spec.ts`, Max's terminal) runs on the shipping build and keeps all 4 orders, with every recorded origin on `ALLOWED_ORIGINS`. No new host is expected: the 12-13 runs contacted only listed origins. If a new one appears, it needs an amendment first | Proves the deployed build path loads the same model and stays inside the allowlist |
| D6 | **Unchanged.** The thresholds (nDCG@10 +0.05, median ≤ 15 s), the model revision `df98c9787f19058d557407b362beff54e608c0b0` with dtype fp16, `RANK_TIMEOUT_S` = 60, PubMed's order as the default (SPEC-001 R10), and no switch without WebGPU and `shader-f16` (SPEC-027 D2) | Never lower a threshold; this spec ships what passed |

## Consequences

- **Gets better:** visitors with a recent GPU can re-rank results by medical relevance, which beat PubMed's order on the test questions. The deferred minors close.
- **Gets worse / trade-offs accepted:** the public build grows by the worker and the WebGPU runtime files. Visitors who turn the switch on download about 220 MB. Speed was measured on one machine (Apple, metal-3); a slower GPU may hit `RANK_TIMEOUT_S` and fall back to PubMed's order with its label.
- **Effect on the ship threshold:** none. The result already passed; only the live copy check runs again.
- **Diagrams to refresh (`/archify`):** the architecture figures that show MedCPT as eval-only, and the README's Models section and status rows.
- **Rollback:** `SHOW_MEDCPT = false` by its own decision row. The build check then fails if the worker or runtime files remain.

## Acceptance Criteria → Tests

| # | Criterion | Test |
|---|---|---|
| AC1 | With `SHOW_MEDCPT` true, the public build carries the model import, the MedCPT worker and only the asyncify runtime files; with it false, none of them | `web/tests/rank/medcpt-build-guard.test.ts`; `scripts/check-medcpt-output.mjs` in both modes |
| AC2 | The switch shows only with WebGPU and `shader-f16`, starts off on every visit, and names the download size | `web/tests/rank/switch.test.ts` |
| AC3 | No model host is contacted before the switch is turned on | `web/e2e/privacy-requests.spec.ts` |
| AC4 | The privacy notice names the ranking model's size and hosts when the switch is shown, and not otherwise | `web/tests/privacy-notice.test.ts` |
| AC5 | Each D4 fix has a test that failed before it | the test files named in the plan |
| AC6 | The shipping build passes the live copy check on all 4 questions, with every origin allowlisted | `web/e2e/medcpt-live/copy-and-run.spec.ts` (Max's terminal) |
| AC7 | The deployed site shows the switch, and loads and ranks with it, on Max's machine | live check after deploy, recorded in the decision row |

## For a Non-Technical Reader

The site can reorder search results with a medical search model from the National Library of Medicine. In testing it put more relevant papers at the top than PubMed's own order, and it was fast enough on computers with a modern graphics chip. This change would let visitors turn it on with a switch. Nothing downloads until they do; the model is about 220 MB, and the site says so first. Visitors whose browser can't run it simply keep PubMed's order.

## What I Learned

*To fill in by Max after the work.*

## Out of Scope

- A different ranking model, a CPU fallback, shorter text or fewer than 50 papers.
- Remembering the switch between visits, or turning it on by default.
- Reopening metrics (DECISION-M5-STAYS-CLOSED-20261217).
- Deploying: Max's step after the turn-on commit passes CI.
