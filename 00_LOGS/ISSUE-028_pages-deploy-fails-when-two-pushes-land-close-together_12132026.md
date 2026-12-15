---
id: ISSUE-028
title: The Pages deploy fails when two pushes land close together
created: 2026-12-13 19:05 EST
status: resolved
milestone: M4
area: build
workflow_step: ci
task: none
spec: none
command: GitHub Actions workflow ci.yml, job deploy, step "Deploy to GitHub Pages" (runs 49179855923 on e1effa9 and 49182210717 on 57bba6d)
resolved: 2026-12-13
commit:
pinned_by: web/tests/workflows.test.ts::ci.yml deploy job waits for a deploy already in progress instead of failing or cancelling it (ISSUE-028)
concepts:
  - GitHub Pages deployments
  - workflow concurrency
---

# ISSUE-028: The Pages Deploy Fails When Two Pushes Land Close Together

Two CI runs on `main` passed their python and web jobs, then failed in the deploy job, so the site kept serving an earlier commit.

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

On 2026-12-13, Max pushed `512e402`, then `e1effa9` a few minutes later; later `74c2ec3`, then `57bba6d`. Each push runs `.github/workflows/ci.yml` (python, web, deploy). The expected result is that every run deploys its commit to GitHub Pages. Instead, run 49179855923 (`e1effa9`, deploy job 23:41:15Z to 23:41:20Z) and run 49182210717 (`57bba6d`, deploy job 00:04:03Z to 00:04:06Z) failed in "Deploy to GitHub Pages", while their python and web jobs passed. Meanwhile run 49179640891's deploy (`512e402`) ran from 23:39:22Z to 23:44:47Z, and run 49181514786's deploy (`74c2ec3`) started at 23:57:05Z and was still running at 00:05Z. The relevant part of the job annotation (run 49182210717):

```text
Error: Failed to create deployment (status: 400) with build version 57bba6dcb043377d273a844c4cc8a0fe9f02deca. ...
HttpError: Deployment request failed for 57bba6dcb043377d273a844c4cc8a0fe9f02deca due to in progress deployment. Please cancel 74c2ec3f65458cb5b18ac81d001f545e6d0628be first or wait for it to complete.
```

## Predict First

Answer these before you scroll:

1. The build and tests passed. What is the deploy step asking GitHub for, and why would GitHub say no to a valid build?
2. Both failures came a few minutes after another push. What do the two failing runs have in common with the run before each?
3. Which file decides whether two runs of the same workflow may run a job at the same time, and what is missing from it?

## Explanation

GitHub Pages serves one site per repository and accepts one deployment at a time. The deploy step doesn't build anything; it asks Pages to publish the artifact the web job uploaded. While an earlier run's deployment is still being published, Pages refuses a new request with a 400 and names the deployment in progress. Nothing was wrong with the build or the tests. Two runs of the same workflow reached their deploy jobs within the same few minutes, and nothing in the workflow told the second one to wait.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The build or the tests broke | Job list for runs 49179855923 and 49182210717 | python and web passed in both; only "Deploy to GitHub Pages" failed | Ruled out |
| 2 | Pages refused the request | The deploy job's annotations (`/check-runs/{job_id}/annotations`) | "Deployment request failed for 57bba6d… due to in progress deployment. Please cancel 74c2ec3… first or wait for it to complete" | Ruled in |
| 3 | The failing deploy overlapped the previous run's deploy | Deploy job start and end times for the four runs | `512e402` deployed 23:39:22Z to 23:44:47Z and `e1effa9` failed at 23:41:15Z; `74c2ec3` deployed from 23:57:05Z and `57bba6d` failed at 00:04:03Z | Ruled in: each failure fell inside the previous run's deploy window |
| 4 | The workflow allows two deploys at once | Read the `deploy` job in `.github/workflows/ci.yml` | No `concurrency` key on the job or the workflow | Ruled in |
| 5 | `74c2ec3`'s own deploy, which `57bba6d` collided with, also failed for the same reason | Job times and annotations for run 49181514786 | Its deploy ran 23:57:05Z to 00:07:42Z and failed with "Timeout reached, aborting!": `deploy-pages` stopped waiting for Pages to report the site live. Earlier deploys took about 5 minutes | Ruled out: a separate, slow-Pages failure, not a collision |

## Root Cause

The `deploy` job in `.github/workflows/ci.yml` had no `concurrency` group, so a run that reached its deploy job while the previous run's deployment (about 5 minutes) was still being published asked Pages for a second deployment at the same time, and Pages refused it.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `concurrency: { group: pages, cancel-in-progress: false }` on the deploy job | A later deploy waits for the running one, then runs; if several queue, GitHub keeps only the newest waiting run, so the latest commit ends up live. Tests and builds still run in parallel | Yes: Max chose "Queue deploys" |
| The same group with `cancel-in-progress: true` | Cancels a deployment half-way through, which can leave Pages in an odd state, and the cancelled run shows red | No |
| Re-run the failed deploy by hand after each collision | Nothing changes in the repo, but every close pair of pushes needs a manual step and the site lags until someone notices | No |

## Resolution

Logged and fixed in the session that saw it. `.github/workflows/ci.yml`: the `deploy` job gained `concurrency: { group: pages, cancel-in-progress: false }` with a comment citing this issue. `web/tests/workflows.test.ts`: a new test in "ci.yml deploy job" pins that block. No spec or decision was needed: the deploy target, its trigger and its permissions are unchanged. The two failed deploys need no fix of their own: the next push deploys the newest commit, or "Re-run failed jobs" on run 49182210717 republishes `57bba6d` now that no deploy is running.

This fix doesn't cover the third failure the same evening: run 49181514786 (`74c2ec3`) timed out after `deploy-pages` waited 10 minutes for Pages to go live (Approach step 5). That is Pages being slow, not two deploys at once. If it happens again, the option is the action's `timeout` input, which needs Max's decision first. The live site stays at `512e402`, the last deploy that succeeded, until the next one does.

## Verification

`npx vitest run tests/workflows.test.ts` failed before the change ("expected undefined to deeply equal { group: 'pages', …(1) }"; 1 failed, 74 passed). After the change, the full web suite (`npx vitest run` in `web/`) and the checks:

```text
 Test Files  68 passed (68)
      Tests  1512 passed (1512)
tsc ok
eslint ok
```

The first CI run after this commit is the live check: its deploy should succeed, or wait and then succeed if another deploy is running. Pinned by `web/tests/workflows.test.ts::ci.yml deploy job waits for a deploy already in progress instead of failing or cancelling it (ISSUE-028)`.

## Takeaways

- **Concepts:** GitHub Pages deployments, workflow concurrency
- **Recognise it faster:** a deploy fails in seconds with a 400 and "in progress deployment" while build and tests passed, and another push landed minutes earlier. Compare deploy job times across runs before suspecting the code
- **Notes to review:** GitHub's "Control the concurrency of workflows and jobs" page in the Actions docs, and the deploy job comment in `.github/workflows/ci.yml`
