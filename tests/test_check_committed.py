"""`make check-committed` runs CI's fast web checks on exactly what's committed, before a push.

Regression: commits on 2026-12-01 and 2026-12-02 left files out (the SPEC-005 client code, and six new
Task 9 files), so `main` went red in CI (runs 46792967447, 46966690559, 47016978802) while the local
working tree was green. /fix-it-prompt 2026-12-02.

The tests use two fixed commits: dc8d676 (CI failed its type check: "Cannot find module '@/lib/icite'")
and 15b1c81 (CI passed). They skip where they can't run: no git, no web/node_modules (CI's python job),
or a shallow clone without those commits.
"""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "check_committed.sh"
RED = "dc8d676"
GREEN = "15b1c81"


def _has_commit(ref: str) -> bool:
    if shutil.which("git") is None:
        return False
    probe = subprocess.run(
        ["git", "-C", str(ROOT), "cat-file", "-e", f"{ref}^{{commit}}"],
        capture_output=True,
    )
    return probe.returncode == 0


PY_RED = "a3d245c"  # CI's python job failed: the issue index named ISSUE-011, whose file wasn't committed

needs_web = pytest.mark.skipif(
    not (ROOT / "web" / "node_modules").is_dir()
    or not all(_has_commit(c) for c in (RED, GREEN, PY_RED))
    # The guard runs pytest on its copy; inside that run these tests would call the guard again.
    or os.environ.get("CHECK_COMMITTED_RUNNING") == "1",
    reason="needs web/node_modules and the full git history, and isn't run inside the guard itself",
)


def _run(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["bash", str(SCRIPT), *args], cwd=ROOT, capture_output=True, text=True, timeout=600
    )


def test_script_exists_and_make_target_calls_it() -> None:
    assert SCRIPT.is_file(), "scripts/check_committed.sh is missing"
    makefile = (ROOT / "Makefile").read_text(encoding="utf-8")
    assert "check-committed:" in makefile
    assert "scripts/check_committed.sh" in makefile


def test_unknown_ref_is_a_usage_error() -> None:
    result = _run("no-such-ref-xyz")
    assert result.returncode == 2
    assert "unknown ref" in result.stderr


@needs_web
def test_fails_on_a_commit_that_left_files_out_regression() -> None:
    result = _run(RED)
    assert result.returncode != 0
    assert "Cannot find module '@/lib/icite'" in result.stdout + result.stderr
    # Each failing check is named and counted, so a red type check can't hide behind green unit tests.
    assert "check-committed: typecheck failed" in result.stderr
    assert "check-committed: test failed" in result.stderr


@needs_web
def test_fails_when_committed_python_tests_fail_regression() -> None:
    # a3d245c: web checks pass on the committed tree, but CI's pytest failed (run 47119974217).
    result = _run(PY_RED)
    assert result.returncode != 0
    assert "check-committed: pytest failed" in result.stderr
    assert "test_index_lists_every_issue_and_nothing_else" in result.stdout + result.stderr


@needs_web
def test_passes_on_a_commit_ci_passed() -> None:
    result = _run(GREEN)
    assert result.returncode == 0, result.stdout[-2000:] + result.stderr[-2000:]
    assert "check-committed: OK" in result.stdout


# tests/admin/deploys.test.ts and results.test.ts call real git (SPEC-029 D11). c357e21, not 322dc14 (Task 5):
# 322dc14 looks up each file's adding commit with its own `git log`, which ran past vitest's 5 s limit in
# the full suite; c357e21 batches the lookup into one call (ISSUE-026).
ADMIN_GIT = "c357e21"


@needs_web
@pytest.mark.skipif(not _has_commit(ADMIN_GIT), reason="needs commit c357e21 in the git history")
def test_tests_that_read_git_history_pass_in_the_clean_copy_regression() -> None:
    # ISSUE-025 (2026-12-13): `git archive` leaves .git behind, so realGitExec in web/lib/admin/git.ts
    # failed with "not a git repository" in the copy, while CI (fetch-depth: 0) has the history.
    result = _run(ADMIN_GIT)
    output = result.stdout + result.stderr
    assert "not a git repository" not in output, output[-2000:]
    assert result.returncode == 0, output[-2000:]
    assert "check-committed: OK" in result.stdout
