#!/usr/bin/env bash
# Run CI's fast checks (web lint, type check and unit tests, then pytest) on exactly what's committed at REF,
# before a push.
#
# Why: a commit can leave out a new file or a changed one while the working tree stays green, and then
# CI fails after the push (runs 46792967447, 46966690559 and 47016978802, 2026-12-01 to 12-02).
#
# Usage:   bash scripts/check_committed.sh [REF]      (REF defaults to HEAD)
#          make check-committed                       (same, for HEAD)
# Output:  "check-committed: OK (<sha>)" and exit 0, or the failing check's output and a non-zero exit.
#          Exit 2 means a usage problem (unknown REF, no web/node_modules).
# Limits:  read-only on the repository: the copy is a shared clone (`git clone --shared` reads the objects
#          in place and writes nothing back). It doesn't run the production build or the browser tests:
#          Turbopack refuses a node_modules linked from outside the copy. CI runs both.
set -euo pipefail

REF="${1:-HEAD}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! FULL_SHA="$(git -C "$ROOT" rev-parse --verify --quiet "${REF}^{commit}")"; then
  echo "check-committed: unknown ref '${REF}'" >&2
  exit 2
fi
SHA="$(git -C "$ROOT" rev-parse --short "$FULL_SHA")"
if [ ! -d "$ROOT/web/node_modules" ]; then
  echo "check-committed: web/node_modules is missing; run 'npm ci' in web/ first" >&2
  exit 2
fi

COPY="$(mktemp -d "${TMPDIR:-/tmp}/check-committed.XXXXXX")"
trap 'rm -rf "$COPY"' EXIT

# Check out the committed tree only: untracked and uncommitted files are left behind, as on CI. The copy keeps
# the git history, as CI's checkout does (fetch-depth: 0), because some tests ask git which commit added a
# file (SPEC-029 D11). `git archive` dropped .git, and those tests failed here only (ISSUE-025).
git clone --quiet --shared --no-checkout "$ROOT" "$COPY"
git -C "$COPY" checkout --quiet --detach "$FULL_SHA"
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

# CI's python job runs pytest from the project root (a3d245c passed the web checks but failed here).
# CHECK_COMMITTED_RUNNING stops tests/test_check_committed.py from calling this guard again inside the copy.
PY="$ROOT/.venv/bin/python"
[ -x "$PY" ] || PY="$(command -v python3)"
if ! (cd "$COPY" && CHECK_COMMITTED_RUNNING=1 "$PY" -m pytest -q -p no:cacheprovider); then
  echo "check-committed: pytest failed" >&2
  status=1
fi

if [ "$status" -ne 0 ]; then
  if [ "$REF" = "HEAD" ]; then
    missing="$(git -C "$ROOT" ls-files --others --exclude-standard)"
    if [ -n "$missing" ]; then
      echo "check-committed: these files aren't committed; is one of them missing from the commit?" >&2
      echo "$missing" | head -25 | sed 's/^/  /' >&2
    fi
  fi
  echo "check-committed: FAILED (${SHA})" >&2
  exit "$status"
fi
echo "check-committed: OK (${SHA})"
