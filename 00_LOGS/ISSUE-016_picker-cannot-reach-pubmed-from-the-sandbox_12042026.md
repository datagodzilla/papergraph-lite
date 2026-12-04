---
id: ISSUE-016
title: The test-PMID picker can't reach PubMed from the sandbox
created: 2026-12-04 09:37 EST
status: workaround
milestone: M1
area: env
workflow_step: eval-harness
task: T-019
spec: SPEC-011
command: npm run pick:test-pmids -- --exclude-pmids ../eval/metric_test_pmids.json --out ../eval/metric_test3_pmids.json
resolved:
commit:
pinned_by:
concepts:
  - sandbox network proxy
  - DNS lookup in Node fetch
---

# ISSUE-016: The Test-PMID Picker Can't Reach PubMed From the Sandbox

Picking the third metric test set (SPEC-011 D6) failed in Claude's sandbox before any PMID was checked.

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

From `web/`, the picker was expected to print 30 PMIDs and write `eval/metric_test3_pmids.json`. Under `npm run` it stopped at start-up with `listen EPERM` on a tsx pipe (ISSUE-011). Run as `node --import tsx scripts/pick-test-pmids.ts …`, it got further and then exited 3:

```text
Cannot pick: PubMed could not be reached or gave an answer that cannot be used; nothing was written.
exit 3
```

Nothing was written.

## Predict First

1. Exit 3 is also the picker's code for bad input. Which part of the message rules that out?
2. `curl` to the same PubMed address returns 200 from the same shell. What does Node do differently from `curl` when it opens a connection?
3. Why does the picker print only "could not be reached" and not the underlying error?

## Explanation

The sandbox lets traffic out only through a filtering proxy, which it names in the `HTTPS_PROXY` family of environment variables. `curl` reads those variables and sends the request through the proxy. Node's built-in `fetch` looks up the host name itself, and the sandbox gives it no DNS, so the lookup fails before any request is made. The picker hides the error on purpose (it prints the error class only, so no text from PubMed can leak), so a direct probe is needed to see it.

## Approach

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The npm script is broken | `npm run pick:test-pmids -- …` | `listen EPERM` on a tsx pipe | Ruled out: known sandbox limit, ISSUE-011 |
| 2 | The picker works once tsx starts | `node --import tsx scripts/pick-test-pmids.ts …` | Exit 3, "PubMed could not be reached" | Open |
| 3 | PubMed is blocked for the whole sandbox | `curl` to `esearch.fcgi` with the domain allowed | HTTP 200 | Ruled out |
| 4 | Node ignores the proxy variables | Same run with `NODE_USE_ENV_PROXY=1` | Same exit 3 | Not solved by the variable |
| 5 | See Node's real error | `node -e 'fetch(…)'` with `NODE_USE_ENV_PROXY=1` | `TypeError ENOTFOUND getaddrinfo ENOTFOUND eutils.ncbi.nlm.nih.gov` | Ruled in: DNS lookup fails in Node |

## Root Cause

Node's `fetch` resolves the host name directly, and the sandbox allows network traffic only through its proxy, with no DNS for Node. The same limit stopped SPEC-010 Task A's run; Max ran that pick in Max's own terminal (build ledger, 2026-12-04). This entry records it because the second run took several attempts again.

## Reasoning

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Run the picker in Max's terminal | No code change; same as SPEC-010 Task A; the picker reads and writes PMIDs only | Yes |
| Add a proxy agent to the PubMed client | Changes the shipped client and adds a dependency to work around a sandbox | No |

## Resolution

Workaround: Max runs the picker in their own terminal. The command is in the frontmatter. No code changed.

## Verification

2026-12-04 09:41 EST: the workaround worked. Max ran the frontmatter command in their own terminal at 09:38 EST. Max's terminal output wasn't pasted, so the check is on the file it wrote:

```text
eval/metric_test3_pmids.json  written 09:38:28
order: round-robin, total: 30, pmids: 30
excluded: [{ file: metric_test_pmids.json, count: 30 }]
overlap with metric_test_pmids.json: 0
sha256 724a275f31a0805e92028d869335fa37a15f024ba3349999735d4821167c18d1
```

The freeze is recorded as FREEZE-METRIC-TESTSET3-20261204 in `00_PROJECT_TRACKER/decisions.md`. No regression test pins a sandbox limit, so the entry stays at `workaround`: the root cause (no DNS for Node in the sandbox) is outside the project.

## Takeaways

- Before a live PubMed command in the sandbox, check the build ledger for a known limit; SPEC-010 Task A had already met this one.
- A `curl` that works doesn't prove Node can connect: `curl` uses the sandbox proxy, Node's `fetch` resolves names itself.
- A picker that hides the error text needs a one-line direct probe (`node -e 'fetch(…)'`) to find the cause.
