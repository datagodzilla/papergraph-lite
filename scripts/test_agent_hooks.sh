#!/usr/bin/env bash
# Pipe-test the Claude Code hooks in .claude/settings.json against SPEC-028's acceptance criteria.
#
# Why: the hooks stop the coding agent from pushing or merging (CLAUDE.md: "Agents don't run git").
# A hook that silently stops matching is worse than none, so this checks every rule against the file
# itself: it reads each hook's command out of the settings with jq and feeds it synthetic tool-input
# JSON, the same input Claude Code sends. Nothing here runs git or calls GitHub.
#
# Usage:   bash scripts/test_agent_hooks.sh [SETTINGS]   (SETTINGS defaults to .claude/settings.json)
# Output:  one PASS or FAIL line per case, then "agent-hooks: OK (N checks)" and exit 0,
#          or "agent-hooks: N of M checks failed" and exit 1. Exit 2 means a usage problem.
# Checks:  AC1 commands that must be blocked (exit 2)      AC2 commands that must pass (exit 0)
#          AC3 the GitHub connector rule blocks its tools   AC4 the file parses and has both rules
#          AC5 with jq missing from PATH, the Bash rule blocks every command (fails closed)
# Limits:  tests the hook commands, not Claude Code's matcher engine. The live check (a blocked call
#          in a Claude Code session) stays manual; SPEC-028 records it.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SETTINGS="${1:-$ROOT/.claude/settings.json}"
BASH_BIN="$(command -v bash)"

if ! command -v jq >/dev/null 2>&1; then
  echo "agent-hooks: jq is needed to run this test" >&2
  exit 2
fi
if [ ! -f "$SETTINGS" ]; then
  echo "agent-hooks: no settings file at '$SETTINGS'" >&2
  exit 2
fi

CONNECTOR_TOOLS=(
  mcp__github__push_files
  mcp__github__create_or_update_file
  mcp__github__delete_file
  mcp__github__merge_pull_request
)
# AC1. `git stash push` is a known false positive that SPEC-028 accepts; it is pinned here so a
# change to the pattern shows up as a decision, not by accident.
BLOCKED=(
  'git push'
  'git push origin main'
  'cd web && git push --dry-run'
  'git -C web push'
  'git -c a=b push -f'
  '(git push)'
  'git push&& ls'
  'git push;ls'
  'true || git push'
  'git stash push'
)
# AC2.
ALLOWED=(
  'git status'
  'ls'
  'echo "git pushing"'
  'git commit -m "push fix"'
  'npm run push'
)

checks=0
failed=0
pass() { checks=$((checks + 1)); echo "PASS  $1"; }
fail() { checks=$((checks + 1)); failed=$((failed + 1)); echo "FAIL  $1"; }

# tool_json NAME [COMMAND]: the stdin payload a PreToolUse hook receives.
tool_json() {
  jq -cn --arg t "$1" --arg c "${2:-}" '{hook_event_name: "PreToolUse", tool_name: $t, tool_input: {command: $c}}'
}
# exit_code CMD JSON [PATH]: run hook command CMD on JSON (optionally with a replaced PATH).
exit_code() {
  if [ -n "${3:-}" ]; then
    printf '%s' "$2" | env PATH="$3" "$BASH_BIN" -c "$1" >/dev/null 2>&1
  else
    printf '%s' "$2" | "$BASH_BIN" -c "$1" >/dev/null 2>&1
  fi
  echo $?
}

# AC4: the file parses and has both rules.
if jq -e . "$SETTINGS" >/dev/null 2>&1; then
  pass "AC4 settings file is valid JSON"
else
  fail "AC4 settings file is valid JSON"
fi
BASH_CMD="$(jq -r '[.hooks.PreToolUse[]? | select(.matcher == "Bash") | .hooks[]? | select(.type == "command") | .command][0] // empty' "$SETTINGS" 2>/dev/null)"
CONN_MATCHER="$(jq -r '[.hooks.PreToolUse[]? | select((.matcher // "") | test("mcp__github__")) | .matcher][0] // empty' "$SETTINGS" 2>/dev/null)"
CONN_CMD="$(jq -r '[.hooks.PreToolUse[]? | select((.matcher // "") | test("mcp__github__")) | .hooks[]? | select(.type == "command") | .command][0] // empty' "$SETTINGS" 2>/dev/null)"
if [ -n "$BASH_CMD" ]; then pass "AC4 has a Bash command rule"; else fail "AC4 has a Bash command rule"; fi
if [ -n "$CONN_CMD" ]; then pass "AC4 has a GitHub connector command rule"; else fail "AC4 has a GitHub connector command rule"; fi

# AC1 and AC2: the Bash rule, with jq available.
if [ -n "$BASH_CMD" ]; then
  for c in "${BLOCKED[@]}"; do
    rc="$(exit_code "$BASH_CMD" "$(tool_json Bash "$c")")"
    if [ "$rc" = 2 ]; then pass "AC1 blocks: $c"; else fail "AC1 blocks: $c (exit $rc)"; fi
  done
  for c in "${ALLOWED[@]}"; do
    rc="$(exit_code "$BASH_CMD" "$(tool_json Bash "$c")")"
    if [ "$rc" = 0 ]; then pass "AC2 allows: $c"; else fail "AC2 allows: $c (exit $rc)"; fi
  done
fi

# AC3: the connector rule names each tool exactly (the matcher is a regex), and its command blocks.
if [ -n "$CONN_CMD" ]; then
  for t in "${CONNECTOR_TOOLS[@]}"; do
    if printf '%s' "$t" | grep -Eqx "$CONN_MATCHER"; then
      pass "AC3 matcher covers $t"
    else
      fail "AC3 matcher covers $t"
    fi
    rc="$(exit_code "$CONN_CMD" "$(tool_json "$t")")"
    if [ "$rc" = 2 ]; then pass "AC3 blocks $t"; else fail "AC3 blocks $t (exit $rc)"; fi
  done
fi

# AC5: with jq missing, the Bash rule fails closed. The PATH keeps grep, so a rule without the jq
# check would see an empty command and exit 0: that is the failure this case exists to catch.
if [ -n "$BASH_CMD" ]; then
  NOJQ="$(mktemp -d "${TMPDIR:-/tmp}/agent-hooks.XXXXXX")"
  trap 'rm -rf "$NOJQ"' EXIT
  ln -s "$(command -v grep)" "$NOJQ/grep"
  for c in 'git push' 'git status'; do
    rc="$(exit_code "$BASH_CMD" "$(tool_json Bash "$c")" "$NOJQ")"
    if [ "$rc" = 2 ]; then pass "AC5 without jq blocks: $c"; else fail "AC5 without jq blocks: $c (exit $rc)"; fi
  done
fi

if [ "$failed" -eq 0 ]; then
  echo "agent-hooks: OK ($checks checks)"
  exit 0
fi
echo "agent-hooks: $failed of $checks checks failed"
exit 1
