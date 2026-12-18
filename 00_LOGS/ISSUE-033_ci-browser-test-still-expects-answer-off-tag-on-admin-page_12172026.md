---
id: ISSUE-033
title: CI browser test still expects the "Off on the site" tag on the admin page's answer section
created: 2026-12-17 20:19 EST
status: resolved
milestone: M2
area: test
workflow_step: ci
task: none
spec: SPEC-019
command: npm run e2e (CI run 50199496781, job web, step Browser tests)
resolved: 2026-12-17
commit: b1e59b8
pinned_by: web/e2e/admin.spec.ts::switched-off kinds carry Off on the site, and the answer and search carry none
concepts:
  - feature switch
  - stale test expectation
---

# ISSUE-033: CI Browser Test Still Expects the Answer's "Off on the Site" Tag on the Admin Page

The first CI run after the answer was turned on (`608526a`, DECISION-SHOW-ANSWER-ON-20261217) failed in the browser tests, so the deploy job was skipped and the public site stayed at `4456cbc`.

<!-- toc -->
## Contents

- [Symptom](#symptom)
- [Predict First](#predict-first)
- [Explanation](#explanation)
- [Approach](#approach)
- [Root Cause](#root-cause)
- [Reasoning](#reasoning)
- [Resolution](#resolution)
- [Verification](#verification)
- [Takeaways](#takeaways)

<!-- /toc -->

## Symptom

CI run 50199496781 on `608526a` ran `npm run e2e`. Every test was expected to pass, as the unit suite (1733 of 1733) and the public build did in the same job. Instead one test failed in both the `metrics-off` and `metrics-on` projects, on the first try and on its retry, and the `deploy` job was skipped. Here's the relevant excerpt of the job log:

```text
  ✘   4 [metrics-off] › e2e/admin.spec.ts:50:1 › switched-off kinds carry Off on the site (5.2s)
  ✘  50 [metrics-on] › e2e/admin.spec.ts:50:1 › switched-off kinds carry Off on the site (5.2s)
    Error: expect(locator).toContainText(expected) failed
    Error: element(s) not found
    > 53 |     await expect(page.getByTestId(`admin-${kind}`).getByTestId("off-tag")).toContainText("Off on the site");
  2 failed
  85 passed (1.3m)
```

## Predict First

Answer these before you scroll:

1. The test loops over three sections. Which one do you think has no tag now, and why?
2. Is the page wrong or the test wrong? What would you check to tell them apart?
3. Why did the unit suite pass when this browser test failed?

## Explanation

The `/admin` page shows an "Off on the site" tag on each section whose feature switch is off. The test still lists the cited answer as one of the switched-off sections. The tag isn't there, so the test can't find it.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | A flaky browser test | Read the job log for retries | Failed on the first try and on its retry, in both projects, at the same line | Ruled out |
| 2 | The answer section lost its tag because `SHOW_ANSWER` is now `true` | Read `web/lib/admin/view.ts:109-111` | `answers: info.switches.answer`; the tag is `null` when the switch is on | Ruled in: the page is right |
| 3 | The pre-push scan missed this test | Re-read the scan: it searched `e2e/` for "Short answer", "Built with Llama", "Hugging Face" and button or region counts | The admin test names the section `answers` and the tag "Off on the site", neither of which the scan searched for | Ruled in: the scan's search terms were too narrow |

## Root Cause

`e2e/admin.spec.ts` hard-codes `["answers", "rank", "metrics"]` as the switched-off sections. DECISION-SHOW-ANSWER-ON-20261217 turned `SHOW_ANSWER` on, so `buildAdminView` correctly gives the answer section no off tag. The commit changed the two guards on the answer panel but not this test, because the pre-push scan didn't search for the admin page's wording. The browser tests can't run in the sandbox (ISSUE-001), so CI was the first place it could fail.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Update the test to the decision: `rank` and `metrics` tagged, `answers` and `search` not | Matches DECISION-SHOW-ANSWER-ON-20261217 and adds a check that the answer section has no tag; a rollback must change it again, as it changes the other guards | Yes |
| Derive the expected tags from the switch constants in `lib/config.ts` | Survives a rollback without an edit, but the test would then agree with whatever the switches say, so a wrong flip would pass it | No |
| Revert `608526a` | Puts the site back as it was, but throws away an accepted decision for a test-only mismatch | No |

## Resolution

`web/e2e/admin.spec.ts`: the test is now "switched-off kinds carry Off on the site, and the answer and search carry none". No app code changed. Recorded as a follow-up on DECISION-SHOW-ANSWER-ON-20261217. Locally: ESLint and `tsc --noEmit` clean, `tests/admin` 61 of 61; the browser test itself runs only in CI (ISSUE-001). Closes once CI passes on the fix commit and the deploy runs. *Update 2026-12-17 20:27 EST:* committed as `b1e59b8`, and the owner reported CI passed on it (see Verification).

## Verification

The owner committed the fix as `b1e59b8` ("test(e2e): admin page expects no off tag on the answer section (ISSUE-033)") and pushed it at 20:24 EST. GitHub `main` holds it, checked through the GitHub connector at 20:26 EST:

```text
main: b1e59b8 → 608526a → 31f7eae → 4456cbc
```

CI: the owner reported at 20:27 EST on 2026-12-17 that the CI run on `b1e59b8` passed. The sandbox can't reach GitHub Actions, so the run ID and its log aren't quoted here; the pass is recorded on the owner's word, after confirming GitHub `main` held the fix. Whether the deploy job ran and the live site now shows the answer panel wasn't checked separately.

Local checks re-run after the fix (20:27 EST), from `web/`:

```text
npx vitest run tests/admin   →  Test Files  6 passed (6)   Tests  61 passed (61)
npx eslint e2e/admin.spec.ts →  clean
npx tsc --noEmit             →  clean
```

Pinned by `web/e2e/admin.spec.ts` > "switched-off kinds carry Off on the site, and the answer and search carry none". It checks both sides: `rank` and `metrics` carry the tag, and `answers` and `search` carry none (`toHaveCount(0)`), so a later flip of `SHOW_ANSWER` in either direction fails it until the test is changed to match a decision row.

## Takeaways

- **Concepts:** feature switch, stale test expectation, tests that can only run in CI
- **Recognise it faster:** when a feature switch flips, every test that names the switched-off state is now wrong, not only the ones around the feature itself. Search the tests for the *page's* wording of "off" (here the admin page's "Off on the site" tag and its section name `answers`), not just the feature's own words, before pushing.
- **Why CI caught it first:** the browser tests can't run in the sandbox (ISSUE-001), so a switch flip needs a wider pre-push search to make up for that.
- **Notes to review:** DECISION-SHOW-ANSWER-ON-20261217 in `00_PROJECT_TRACKER/decisions.md`; SPEC-019 D1 (the answer switch changes only by decision row).

## Evidence Added, 2026-12-17 20:29 EST

The CI run and the deploy, which the Verification above couldn't quote, checked through the GitHub API from the session that opened this issue. CI run 50200844917 on `b1e59b8`:

```text
JOB python success 2026-12-18T01:24:38Z
JOB web success 2026-12-18T01:27:01Z
JOB deploy success 2026-12-18T01:27:15Z
DEPLOY b1e59b8 2026-12-18T01:27:01Z
```

The live site at about 20:28 EST: the home page's privacy notice contains "Hugging Face" and "Built with Llama", the page's scripts contain "Write a short answer", and none contains the test-only flag name `NEXT_PUBLIC_TEST_SHOW_ANSWER`. The cited answer is on the public site.
