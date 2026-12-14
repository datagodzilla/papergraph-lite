# SPEC-028: Claude Code Hooks Block Pushes and Merges
*Created: 2026-12-12 17:10 EST*

| Field | Value |
|---|---|
| Status | accepted (Max, 2026-12-12) |
| Changes | SPEC-001 §11 (adds an agent harness rule); no app requirement changes. Nothing in §5, §11 or SPEC-000 B1 to B10 covers the coding agent's harness, so no section fits exactly; `web/` and its guardrails are unchanged |
| Loop | M3 follow-up coach session, 2026-12-12: a guardrails review found that the project had no Claude Code hooks |

## Context

CLAUDE.md says: "Max runs every git command, creates the repository, pushes and turns on deployment. Each needs Max's approval. Agents don't run git." Until this session nothing enforced that rule. The project's `.claude/` held only `commands/` and `skills/`, with no `settings.json` and no hooks, the git hooks were only `.sample` files, and the user-level hooks run only a terminal status indicator. The hooks below were built first, at Max's direct request, and this spec records them afterwards: the project's "spec from what the code does now" route for an unspecced change.

## Grilled

There was no `/grillme` run. The quoted answers are Max's requests in the session, in order, and the rest wait for Max:

| Question | Max's answer |
|---|---|
| Should the agent be stopped from running `git push`? | "add a PreToolUse hook to block git push" |
| The GitHub connector can commit without git. Block it too? | "also block the GitHub connector push tools" |
| Can the connector still merge a pull request? | "also block merge_pull_request" |
| Record the hooks as a decision? | "write the SPEC-028 decision spec" |
| Without `jq` the Bash rule sees an empty command and lets everything through. Should it block instead? | "yes, and also make the hook block when jq is missing" |
| Is over-blocking `git stash push` acceptable? | Accepted as is (SETTLE-SPEC-028-QUESTIONS-20261213) |
| Should `create_branch`, `create_pull_request` and `create_repository` also be blocked? They're allowed today because they don't change existing code on a branch | Accepted as is (SETTLE-SPEC-028-QUESTIONS-20261213) |
| Should the hook tests run in CI? | Accepted as is (SETTLE-SPEC-028-QUESTIONS-20261213) |

## Options Considered

Four ways to enforce the rule were weighed:

| Option | Pros | Cons |
|---|---|---|
| A. Claude Code PreToolUse hooks in the project's `.claude/settings.json` (**chosen**) | Enforced by the harness, not by memory; committed with the repository; testable by piping JSON | Matches text only |
| B. `permissions.deny` rules such as `Bash(git push:*)` | Simple | Prefix matching would miss compound commands such as `cd web && git push` and option forms such as `git -C web push` |
| C. A git `pre-push` hook in `.git/hooks` | Catches every push from this clone, including scripts and aliases | Not committed or shared; blocks Max's own pushes unless bypassed; doesn't cover the GitHub connector |
| D. Do nothing and rely on CLAUDE.md | No work | An instruction, not an enforced rule |

## Decisions

D1 tests each Bash command against this extended regular expression:

```text
(^|[;&|(`[:space:]])git([[:space:]]+[^;&|[:space:]]+)*[[:space:]]+push([[:space:];&|)]|$)
```

It finds `push` as a git subcommand anywhere in a compound command, including after git's own options.

| # | Decision | Why |
|---|---|---|
| D1 | **Bash rule.** A PreToolUse rule with matcher `Bash` reads `.tool_input.command` with `jq` and greps it with the pattern above. On a match it prints `Blocked: Max runs git push (CLAUDE.md).` to stderr and exits 2, which cancels the call and sends the message to Claude. Otherwise it exits 0. Its status message is `Checking for git push`. It first checks that `jq` is on PATH; if not, it prints `Blocked: jq is missing, so the git push check cannot run (SPEC-028).` and exits 2, so it fails closed | Max's requests 1 and 5. It catches the compound and option forms that option B would miss, and a missing `jq` can't switch the check off unnoticed |
| D2 | **Connector rule.** A second PreToolUse rule matches four GitHub connector tools: `mcp__github__push_files`, `mcp__github__create_or_update_file`, `mcp__github__delete_file` and `mcp__github__merge_pull_request`. It always prints `Blocked: Max pushes to GitHub (CLAUDE.md). The GitHub connector may not commit files.` and exits 2 | Max's requests 2 and 3. The connector writes to GitHub without git, so the Bash rule never sees it |
| D3 | **Where they live.** Both rules sit in the committed project `.claude/settings.json`, not `settings.local.json`, so they apply to every Claude Code session in the repository. Max reviews them or turns them off with `/hooks` | A local file would guard only one machine's sessions |
| D4 | **A backstop, not a security boundary.** The hooks don't stop git aliases (`git -c alias.p=push p`), scripts that call `git push` internally, or pushes Max makes himself. CLAUDE.md stays the rule | Text matching can't see what an alias or a script runs |

## Consequences

- **Gets better:** the CLAUDE.md rule is enforced for pushes and connector merges, and a blocked call tells Claude why.
- **Gets worse / trade-offs accepted:** known false positives (`git stash push`, and `git commit -m push` when the word isn't in quotes), and a dependency on `jq`: on a machine without it, every Bash call is blocked until `jq` is installed (macOS ships it at `/usr/bin/jq`).
- **Effect on the ship threshold (SPEC-001 §6):** none.
- **Diagrams to refresh (`/archify`):** none.
- **Rollback:** delete the rule from `.claude/settings.json`, or turn it off in `/hooks`.

## Acceptance criteria → tests

Each criterion is checked by `scripts/test_agent_hooks.sh` (run `bash scripts/test_agent_hooks.sh`), written after acceptance on 2026-12-12:

| # | Criterion | Test |
|---|---|---|
| AC1 | Each blocked command in the evidence table exits 2 | `scripts/test_agent_hooks.sh` |
| AC2 | Each allowed command exits 0 | `scripts/test_agent_hooks.sh` |
| AC3 | The connector rule exits 2 | `scripts/test_agent_hooks.sh` |
| AC4 | The settings file parses and has both matchers | `scripts/test_agent_hooks.sh` |
| AC5 | With `jq` missing from PATH, the Bash rule exits 2 for any command, `git status` included | `scripts/test_agent_hooks.sh` |

The test is a pipe test: it reads the hook commands out of `.claude/settings.json` with `jq` and feeds them synthetic tool-input JSON, so it can't drift from the file.

First run, 2026-12-12: `agent-hooks: OK (28 checks)`, exit 0. Run against four broken copies of the settings, it failed where it should: without the `jq` check, AC5 (exit 0, the old fail-open behaviour); without `merge_pull_request` in the matcher, AC3; with the first, narrower pattern, AC1 for the `-C`, `-c` and `stash` forms; with a cut-off file, AC4. A missing settings file exits 2.

The manual checks from the session that built the hooks:

| Check | Result |
|---|---|
| Pipe test, blocked (exit 2) | `git push`, `git push origin main`, `cd web && git push --dry-run`, `git -C web push`, `git -c a=b push -f`, `(git push)`, `git push&& ls`, `git push;ls`, `git stash push` (a known false positive) |
| Pipe test, allowed (exit 0) | `git status`, `ls`, `echo "git pushing"`, `git commit -m "push fix"`, `npm run push` |
| Pipe test, `jq` missing | Before the fix, `git push` exited 0 (failed open). After it, `git push`, `git -C web push`, `git status` and `ls` all exit 2 with the jq-missing message |
| Live, Bash rule | `true \|\| git push` was blocked by the hook, before and after the `jq` fix |
| Live, connector rule | `mcp__github__push_files` and `mcp__github__merge_pull_request`, called against a repository that doesn't exist (so they would have failed anyway), were blocked before reaching GitHub |
| Settings file | `jq -e` confirmed the JSON is valid and has both rules |

## For a Non-Technical Reader

The AI coding assistant can no longer send code to GitHub or merge changes by itself; only the project owner can. This protects the public repository from changes nobody has reviewed. It costs nothing, and it doesn't change the website. It's a safety net rather than a lock, so the written rule that only the owner pushes still applies.

## What I Learned

*(draft by Claude; Max to rewrite in his own words)*

A PreToolUse hook runs before the tool call it matches, and exit code 2 blocks the call and hands the message back to Claude. Matching a tool's name, as the connector rule does, is airtight. Matching the text of a command is only best effort, because aliases, scripts and quoting can hide the word "push" or fake it.

## Out of Scope

- Blocking deploys: GitHub Pages is turned on by Max.
- Blocking other git write commands (commit, reset, tag).
- A git `pre-push` hook (option C).
- Hooks for the app itself.
