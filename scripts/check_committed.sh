#!/usr/bin/env bash
# Run CI's fast web checks (lint, type check, unit tests) on exactly what's committed at REF, before a push.
#
# Why: a commit can leave out a new file or a changed one while the working tree stays green, and then
# CI fails after the push (runs 46792967447, 46966690559 and 47016978802, 2026-12-01 to 12-02).
#
# Usage:   bash scripts/check_committed.sh [REF]      (REF defaults to HEAD)
#          make check-committed                       (same, for HEAD)
# Output:  "check-committed: OK (<sha>)" and exit 0, or the failing check's output and a non-zero exit.
#          Exit 2 means a usage problem (unknown REF, no web/node_modules).
# Limits:  read-only on the repository (git archive only). It doesn't run the production build or the
#          browser tests: Turbopack refuses a node_modules linked from outside the copy. CI runs both.
set -euo pipefail

REF="${1:-HEAD}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! SHA="$(git -C "$ROOT" rev-parse --verify --quiet --short "${REF}^{commit}")"; then
  echo "check-committed: unknown ref '${REF}'" >&2
  exit 2
fi
if [ ! -d "$ROOT/web/node_modules" ]; then
  echo "check-committed: web/node_modules is missing; run 'npm ci' in web/ first" >&2
  exit 2
fi

COPY="$(mktemp -d "${TMPDIR:-/tmp}/check-committed.XXXXXX")"
trap 'rm -rf "$COPY"' EXIT

# Export the committed tree only: untracked and uncommitted files are left behind, as on CI.
git -C "$ROOT" archive "$REF" | tar -x -C "$COPY"
ln -s "$ROOT/web/node_modules" "$COPY/web/node_modules"
echo "check-committed: checking ${REF} (${SHA}) in a clean copy"

# Run every check and count each failure on its own. (A single subshell with `|| status=$?` would let
# bash ignore `set -e` inside it, so only the last check's result would count.)
status=0
for check in lint typecheck test; do
  if ! (cd "$COPY/web" && npm run --silent "$check"); then
    echo "check-committed: ${check} failed" >&2
    status=1
  fi
done

if [ "$status" -ne 0 ]; then
  if [ "$REF" = "HEAD" ]; then
    missing="$(git -C "$ROOT" ls-files --others --exclude-standard -- web)"
    if [ -n "$missing" ]; then
      echo "check-committed: these files under web/ aren't committed; is one of them missing from the commit?" >&2
      echo "$missing" | sed 's/^/  /' >&2
    fi
  fi
  echo "check-committed: FAILED (${SHA})" >&2
  exit "$status"
fi
echo "check-committed: OK (${SHA})"
