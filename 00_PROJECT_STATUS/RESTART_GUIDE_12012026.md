# PaperGraph Lite: Restart Guide
*Created: 2026-12-01 00:41 EST*

**Where things stand:** the project, draft specs, and M0 and M1 build plan are ready for Max to review. **No
app code has been written.** On 2026-12-01, Max asked to pause before building and pick up again on
**2026-12-05 at 2 AM Eastern**, when Claude tokens are available. Nothing below has been approved yet.

## What's Ready

| Item | State on 2026-12-01 |
|---|---|
| [SPEC-001](../docs/specs/SPEC-001-project.md) | Draft: 24 requirements, 18 acceptance tests, thresholds and milestones |
| [SPEC-002](../docs/specs/SPEC-002-browser-only-stack.md) | Proposed: 13 decisions and the template choices they change |
| [M0 and M1 plan](../docs/superpowers/plans/M0_M1_BUILD_PLAN_12012026.md) | Proposed: 11 tasks. M2 to M4 are only outlined |
| [Task list](../00_PROJECT_TRACKER/tasks.yaml) | No tasks are done. T-000, T-001 and T-002 are waiting for Max |
| [Reuse list](../docs/architecture/reuse_manifest.json) | 65 files from PaperGraph commit `7010937`. Their copies in `reference/` all match |
| Template tests | 47 pass, using PaperGraph's Python. This project has no environment of its own, and the tests cover the template's Python code, not the app |
| Git and GitHub | This project has no Git repository, public repository or deployed site. Nothing has been committed, pushed or published |

## What Max Decides Before the Build

1. **Accept SPEC-001 and SPEC-002, or ask for changes.** Check these first:
   - No person approves each live answer (SPEC-002 D4).
   - The admin page is **public** (D6).
   - Questions about survival or prognosis are allowed unless they also have a personal word (SPEC-001 §5).
   - The template's Python app and its tests are removed (D12).
   - The eval thresholds (SPEC-001 §6).
2. **Approve the M0 and M1 plan,** and choose how it's built: one agent per task with a review after each
   (recommended), or one session with a review at the end.

Going ahead on December 5 doesn't approve either of these. They can be answered together:
*"I accept SPEC-001 and SPEC-002 and approve the M0 and M1 plan. Use an agent for each task."*

**Can wait:** the browser model, Athena's terms, the repository's licence and LangSmith's limits (SPEC-001
§10). The licence is needed before the first push.

## How to Restart

1. Open a **new** Claude Code session in `60_MINUTE_PROJECTS/13_PAPERGRAPH_LITE/`.
2. Paste this:

   > Read `CLAUDE.md`, then `00_PROJECT_STATUS/RESTART_GUIDE_12012026.md`, and follow its restart steps. Work only in this folder. Don't run git.

3. The session then:
   1. Reads both specs, the plan, `00_PROJECT_TRACKER/decisions.md` and `tasks.yaml`.
   2. Checks whether another session is already working in this folder. If so, it stops and tells Max.
   3. Looks for new files or changes since this guide, and checks the `reference/` files against the reuse
      list. If a file doesn't match, it stops and tells Max.
   4. Looks for Max's approval of **both** specs **and** the plan, in `decisions.md` or Max's own messages.
      - **If any is missing:** it doesn't write any tests or app code. It asks Max for the missing decisions.
      - **If all are there:** it records any approvals that aren't in `decisions.md` yet, updates the spec and
        plan statuses, and starts Task 1. It stops at the M0 gate for Max's sign-off.

## Rules That Still Apply

- **PaperGraph is separate.** Don't edit it or run its commands. Its rule of no commits before the end of M4
  still applies there. It's for Max to decide when to commit here.
- **Never copy PaperGraph's `evals/`, `data/` or `frontend/mock/`.** The answer keys there must stay private.
- **Max runs all git commands.** Creating the public repository, pushing, turning on deployment and spending
  money each need Max's separate approval.
- **Not checked yet:** the app in a real browser, the packages together, WebLLM or MedCPT in a browser,
  Playwright, Athena's terms and LangSmith's limits. The PubMed and iCite checks were single requests
  (SPEC-001 §10).
