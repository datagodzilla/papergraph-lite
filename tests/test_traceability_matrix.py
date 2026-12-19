"""Traceability matrix: milestones, decision specs and tasks with red/yellow/green status.

The generator reads ``00_PROJECT_TRACKER/tasks.yaml``, ``docs/specs/SPEC-*.md`` and the newest status
file, and never writes to them. Fixture repos are built from ``tests/fixtures/tracker/``, plus one check
on the project these tests live in. The commit shown in the header is read from ``.git`` files, never
from a ``git`` command.
"""

from __future__ import annotations

import ast
import importlib.util
import re
import shutil
import subprocess
import sys
from pathlib import Path
from types import ModuleType

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "traceability_matrix.py"
FIXTURES = ROOT / "tests" / "fixtures" / "tracker"
SHA = "0123456789abcdef0123456789abcdef01234567"


def _load() -> ModuleType:
    assert SCRIPT.is_file(), "scripts/traceability_matrix.py is missing"
    spec = importlib.util.spec_from_file_location("traceability_matrix", SCRIPT)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules["traceability_matrix"] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def tm() -> ModuleType:
    return _load()


def _repo(tmp_path: Path, *, status: bool = True, signoffs: bool = True) -> Path:
    """Lay the fixtures out the way a generated project is laid out."""
    specs = tmp_path / "docs" / "specs"
    specs.mkdir(parents=True)
    for name in (
        "SPEC-000-baseline.md",
        "SPEC-001-project.md",
        "SPEC-002-stack.md",
        "SPEC-003-layout.md",
        "SPEC-004-ui.md",
        "SPEC-NNN-decision.md",
    ):
        shutil.copy(FIXTURES / name, specs / name)
    tracker = tmp_path / "00_PROJECT_TRACKER"
    tracker.mkdir()
    shutil.copy(FIXTURES / "tasks.yaml", tracker / "tasks.yaml")
    if signoffs:
        shutil.copy(FIXTURES / "decisions.md", tracker / "decisions.md")
    folder = tmp_path / "00_PROJECT_STATUS"
    folder.mkdir()
    if status:
        (folder / "PROJECT_STATUS_01102026.md").write_text(
            "| **M0 x** | a | b | Signed off |\n", encoding="utf-8"
        )
        shutil.copy(FIXTURES / "PROJECT_STATUS_01152026.md", folder / "PROJECT_STATUS_01152026.md")
    return tmp_path


def _tasks(repo: Path) -> dict:
    return yaml.safe_load((repo / "00_PROJECT_TRACKER" / "tasks.yaml").read_text(encoding="utf-8"))


def _save_tasks(repo: Path, data: dict) -> None:
    path = repo / "00_PROJECT_TRACKER" / "tasks.yaml"
    path.write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")


def _set_status(repo: Path, task_id: str, status: str) -> None:
    data = _tasks(repo)
    for task in data["tasks"]:
        if task["id"] == task_id:
            task["status"] = status
            if status == "done":
                task["actual_finish"] = "2026-01-15"
    _save_tasks(repo, data)


# ---------- tasks ----------


def test_tracker_statuses_map_to_red_yellow_green(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    by_id = {t.id: t for t in model.tasks}
    assert by_id["T-000"].status == "done"
    assert by_id["T-001"].status == "progress"  # in_progress
    assert by_id["T-003"].status == "progress"  # review
    assert by_id["T-002"].status == "todo"
    assert by_id["T-004"].status == "todo"  # blocked
    assert by_id["T-004"].tracker_status == "blocked"
    assert by_id["T-009"].milestone == "M1"


def test_lane_and_priority_come_out_of_the_title_suffix(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    by_id = {t.id: t for t in model.tasks}
    assert by_id["T-001"].lane == "Harness" and by_id["T-001"].priority == "P1"
    assert by_id["T-001"].title == "Repo scaffold and fast suite green"
    assert by_id["T-003"].requirements == ("AC1",)
    assert by_id["T-009"].specs == ("SPEC-002",)
    assert by_id["T-000"].specs == ("SPEC-001", "SPEC-002")
    assert by_id["T-001"].owner == "Claude" and by_id["T-001"].points == 2
    assert by_id["T-002"].depends_on == ("T-001",)
    assert by_id["M0.G"].lane == "" and by_id["M0.G"].priority == ""


def test_gate_tasks_are_the_exit_gate_row(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    by_id = {t.id: t for t in model.tasks}
    assert by_id["M0.G"].is_gate and not by_id["T-001"].is_gate
    ms = {m.id: m for m in model.milestones}
    assert ms["M0"].gate_task == "M0.G"
    assert ms["M0"].gate.startswith("M0 gate: fast suite green")
    assert ms["M1"].gate_task == "M1.G"


# ---------- milestones ----------


def test_milestones_come_from_phases_with_their_acceptance_criteria(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    assert [m.id for m in model.milestones] == ["M0", "M1", "M2"]
    ms = {m.id: m for m in model.milestones}
    assert ms["M0"].name == "Foundation and checks"
    assert [c[0] for c in ms["M0"].criteria] == ["AC1", "AC2"]
    assert ms["M0"].criteria[0][1].startswith("The skeleton passes")
    assert [c[0] for c in ms["M1"].criteria] == ["AC4"]
    assert ms["M2"].criteria == ()
    assert model.project == "Fixture Project"


def test_milestone_status_follows_the_newest_status_file(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    ms = {m.id: m for m in model.milestones}
    assert ms["M0"].status == "progress"  # from 01152026, not the older "Signed off"
    assert ms["M0"].state.startswith("In progress: 1 of 5")  # not the counts table
    assert ms["M1"].status == "todo" and ms["M2"].status == "todo"
    assert model.current == "M0"
    assert model.status_file == "00_PROJECT_STATUS/PROJECT_STATUS_01152026.md"


def test_milestone_status_falls_back_to_gates_and_signoffs(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path, status=False))
    ms = {m.id: m for m in model.milestones}
    assert ms["M0"].status == "progress"  # gate todo, but tasks under way
    assert ms["M1"].status == "done"  # GATE-M1 signed off in decisions.md
    assert ms["M1"].state.startswith("Signed off")
    assert ms["M2"].status == "todo"
    assert ms["M2"].state == "Not started"
    assert model.status_file is None
    assert model.current == "M0"


def test_gate_task_done_marks_the_milestone_done(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path, status=False, signoffs=False)
    _set_status(repo, "M2.G", "done")
    _set_status(repo, "M1.G", "review")
    model = tm.build_model(repo)
    ms = {m.id: m for m in model.milestones}
    assert ms["M2"].status == "done"
    assert ms["M1"].status == "progress"
    assert ms["M1"].state.startswith("Gate M1.G review")


def test_no_decisions_file_and_no_reports_folder_is_fine(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path, status=False, signoffs=False))
    assert {m.id: m.status for m in model.milestones} == {"M0": "progress", "M1": "todo", "M2": "todo"}


@pytest.mark.parametrize(
    ("state", "expected"),
    [
        ("Signed off 2026-01-05", "done"),
        ("Not run", "todo"),
        ("Not started", "todo"),
        ("Automatic checks pass; sign-off pending", "progress"),
        ("In progress: 1 of 5 tasks done", "progress"),
    ],
)
def test_state_text_to_status(tm: ModuleType, state: str, expected: str) -> None:
    assert tm.status_from_state(state) == expected


@pytest.mark.parametrize(
    ("state", "expected"),
    [
        # A gate closed as not passed (SPEC-013, SPEC-034) is finished but failed: red, never "In progress".
        ("**Closed as not passed** (Max, ACCEPT-SPEC-034-20261216). The gate never ran", "todo"),
        ("Closed as not passed 2026-12-08", "todo"),
        ("Gate failed: recall 0.48 (target 0.75)", "todo"),
        # The house rule bolds the current module's state; the bold marks don't change the colour.
        ("**Signed off 2026-01-05**", "done"),
        ("**Not run**", "todo"),
        ("**Automatic checks pass (3 of 4)**; sign-off pending", "progress"),
    ],
)
def test_closed_or_failed_gate_is_red_and_bold_is_ignored(tm: ModuleType, state: str, expected: str) -> None:
    """Regression: M5's "**Closed as not passed**" state showed yellow "In progress" in the 2026-12-16 matrix."""
    assert tm.status_from_state(state) == expected


@pytest.mark.parametrize(
    ("tracker", "expected"),
    [
        ("done", "done"),
        ("in_progress", "progress"),
        ("review", "progress"),
        ("todo", "todo"),
        ("blocked", "todo"),
    ],
)
def test_tracker_status_to_status(tm: ModuleType, tracker: str, expected: str) -> None:
    assert tm.status_from_tracker(tracker) == expected


# ---------- acceptance criteria: the Loop column, else the gate task (AC4) ----------


def _no_loop_repo(tmp_path: Path) -> Path:
    """A repo whose SPEC-001 section 8 has a ``Req.`` column and no ``Loop`` or ``Milestone`` column."""
    repo = _repo(tmp_path, status=False, signoffs=False)
    shutil.copy(FIXTURES / "SPEC-001-no-loop.md", repo / "docs" / "specs" / "SPEC-001-project.md")
    data = _tasks(repo)
    for task in data["tasks"]:
        if task["id"] == "M0.G":
            task["title"] = "M0 gate: fast suite green; AC1 and AC2 pass"
        elif task["id"] == "M1.G":
            task["title"] = "M1 gate: AC3 to AC5 pass, and the owner decides"
        elif task["id"] == "M2.G":
            task["title"] = "M2 gate: field accuracy at or above the bar"
            task["gate"] = "M2 exit gate: AC6, AC7 and AC9"
    _save_tasks(repo, data)
    return repo


def test_without_a_loop_column_criteria_come_from_the_gate_task(tm: ModuleType, tmp_path: Path) -> None:
    ms = {m.id: m for m in tm.build_model(_no_loop_repo(tmp_path)).milestones}
    assert ms["M0"].criteria == (
        ("AC1", "The site builds and opens under its path"),
        ("AC2", "The built site has no keys"),
    )  # ids in the gate task's title
    assert [c[0] for c in ms["M1"].criteria] == ["AC3", "AC4", "AC5"]  # "AC3 to AC5" is a range
    assert ms["M1"].criteria[2][1] == "The client stays within its request limit"
    assert [c[0] for c in ms["M2"].criteria] == ["AC6", "AC7", "AC9"]  # ids in the gate field
    assert ms["M2"].criteria[2][1] == "not listed in SPEC-001 section 8"  # an id the table lacks


def test_gate_criteria_show_in_the_page(tm: ModuleType, tmp_path: Path) -> None:
    html = tm.render_html(tm.build_model(_no_loop_repo(tmp_path)))
    assert "AC3: The first rule keeps three terms" in html
    assert "AC9: not listed in SPEC-001 section 8" in html


def test_a_loop_column_wins_over_gate_task_ids(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    data = _tasks(repo)
    for task in data["tasks"]:
        if task["id"] == "M0.G":
            task["title"] = "M0 gate: AC4 and AC9 pass"
    _save_tasks(repo, data)
    ms = {m.id: m for m in tm.build_model(repo).milestones}
    assert [c[0] for c in ms["M0"].criteria] == ["AC1", "AC2"]  # the Loop column, not the gate title


def test_a_loop_number_matches_a_phase_with_a_letter_prefix(tm: ModuleType) -> None:
    rows = {"1": [("AC1", "first")], "all": [("AC9", "every loop")]}
    assert tm.criteria_for("L1", rows) == [("AC1", "first")]
    assert tm.criteria_for("M1", rows) == [("AC1", "first")]
    assert tm.criteria_for("L2", rows) == []


def test_ac_ids_expand_ranges(tm: ModuleType) -> None:
    assert tm.ac_ids("AC3 to AC5 pass, then AC9 and AC1") == ("AC1", "AC3", "AC4", "AC5", "AC9")
    assert tm.ac_ids("R12 to R15 and no ids") == ()
    assert tm.ac_ids("AC5 to AC3") == ("AC3", "AC4", "AC5")  # a backwards range reads the same way
    assert tm.ac_ids("AC1 to AC9999") == ("AC1", "AC9999")  # a typo can't list thousands of ids


def test_task_requirements_expand_ranges(tm: ModuleType) -> None:
    data = {"tasks": [{"id": "T-1", "phase": "M1", "title": "Client (R1, AC3 to AC5) [Backend, P1]"}]}
    _, _, tasks = tm.parse_tracker(data)
    assert tasks[0].requirements == ("AC3", "AC4", "AC5")


# ---------- the commit comes from .git files, never from a command (AC3) ----------


@pytest.fixture
def no_commands(monkeypatch: pytest.MonkeyPatch) -> None:
    """Make every way of starting a program fail, so any call to git is caught."""

    def refuse(*args: object, **kwargs: object) -> None:
        raise AssertionError("a program was started")

    for name in ("run", "Popen", "call", "check_call", "check_output", "getoutput", "getstatusoutput"):
        monkeypatch.setattr(subprocess, name, refuse)
    import os

    for name in ("system", "popen"):
        monkeypatch.setattr(os, name, refuse)


def _git(repo: Path, head: str, **files: str) -> None:
    """Write ``.git/HEAD`` and any other files (keys use ``__`` for ``/``)."""
    git = repo / ".git"
    git.mkdir()
    (git / "HEAD").write_text(head, encoding="utf-8")
    for name, text in files.items():
        path = git / name.replace("__", "/")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")


def test_head_comes_from_a_loose_ref_file(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path)
    _git(repo, "ref: refs/heads/main\n", refs__heads__main=SHA + "\n")
    assert tm.build_model(repo).head == SHA[:7]


def test_head_comes_from_packed_refs(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path)
    packed = "# pack-refs with: peeled fully-peeled sorted\n" + f"{SHA} refs/heads/main\n" + f"{'f' * 40} refs/tags/v1\n"
    _git(repo, "ref: refs/heads/main\n", **{"packed-refs": packed})
    assert tm.build_model(repo).head == SHA[:7]


def test_head_of_a_detached_checkout(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path)
    _git(repo, SHA + "\n")
    assert tm.build_model(repo).head == SHA[:7]


def test_head_follows_a_gitdir_pointer_file(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path / "work")
    real = tmp_path / "real-git"
    (real / "refs" / "heads").mkdir(parents=True)
    (real / "HEAD").write_text("ref: refs/heads/main\n", encoding="utf-8")
    (real / "refs" / "heads" / "main").write_text(SHA + "\n", encoding="utf-8")
    (repo / ".git").write_text(f"gitdir: {real}\n", encoding="utf-8")
    assert tm.build_model(repo).head == SHA[:7]


@pytest.mark.parametrize(
    "case",
    ["no-git", "empty-head", "ref-missing", "not-a-hash", "unreadable", "binary-head"],
)
def test_head_is_blank_when_it_cannot_be_read(tm: ModuleType, tmp_path: Path, no_commands: None, case: str) -> None:
    repo = _repo(tmp_path)
    if case == "empty-head":
        _git(repo, "")
    elif case == "ref-missing":
        _git(repo, "ref: refs/heads/main\n")
    elif case == "not-a-hash":
        _git(repo, "ref: refs/heads/main\n", refs__heads__main="not a hash\n")
    elif case == "unreadable":
        (repo / ".git").mkdir()
        (repo / ".git" / "HEAD").mkdir()  # a folder where the file should be
    elif case == "binary-head":
        (repo / ".git").mkdir()
        (repo / ".git" / "HEAD").write_bytes(b"\xff\xfe\x00")
    assert tm.build_model(repo).head is None


def test_the_header_shows_the_commit_when_there_is_one(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path)
    assert "HEAD <code>" not in tm.render_html(tm.build_model(repo))
    _git(repo, SHA + "\n")
    assert f"HEAD <code>{SHA[:7]}</code>" in tm.render_html(tm.build_model(repo))


def test_main_runs_without_starting_a_program(tm: ModuleType, tmp_path: Path, no_commands: None) -> None:
    repo = _repo(tmp_path)
    _git(repo, "ref: refs/heads/main\n", refs__heads__main=SHA + "\n")
    assert tm.main(["--root", str(repo), "--out", str(repo / "m.html")]) == 0


@pytest.mark.parametrize("script", ["traceability_matrix.py", "project_summary.py"])
def test_scripts_never_import_or_call_a_program_runner(script: str) -> None:
    tree = ast.parse((ROOT / "scripts" / script).read_text(encoding="utf-8"))
    imported = {
        alias.name.split(".")[0] for node in ast.walk(tree) if isinstance(node, ast.Import) for alias in node.names
    } | {node.module.split(".")[0] for node in ast.walk(tree) if isinstance(node, ast.ImportFrom) and node.module}
    assert not imported & {"subprocess", "pty", "shlex"}
    attributes = {node.attr for node in ast.walk(tree) if isinstance(node, ast.Attribute)}
    assert not attributes & {"system", "popen", "Popen", "check_output"}


# ---------- decision specs ----------


def test_spec_links_come_from_both_directions_and_changes(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    spec = {s.id: s for s in model.specs}
    # SPEC-000 (the template baseline), SPEC-001 and the SPEC-NNN template are not decision specs
    assert set(spec) == {"SPEC-002", "SPEC-003", "SPEC-004"}
    assert spec["SPEC-002"].tasks == ("T-000", "T-009")  # named in the spec and in task titles
    assert spec["SPEC-002"].milestones == ("M0", "M1")
    assert spec["SPEC-002"].amends == ("SPEC-001",)
    assert spec["SPEC-003"].amends == ("SPEC-001", "SPEC-002")
    assert spec["SPEC-003"].tasks == ("T-000", "T-009")  # inherited from SPEC-002
    assert spec["SPEC-004"].tasks == () and spec["SPEC-004"].milestones == ()
    assert spec["SPEC-002"].title == "A lookup behind an `adapter`, local embeddings"
    assert spec["SPEC-002"].decision == "accepted (owner, 2026-01-15, round 3)"
    assert spec["SPEC-004"].decision == "proposed"
    assert spec["SPEC-002"].file == "SPEC-002-stack.md"


def test_spec_status_rolls_up_from_linked_work(tm: ModuleType, tmp_path: Path) -> None:
    model = tm.build_model(_repo(tmp_path))
    spec = {s.id: s for s in model.specs}
    assert spec["SPEC-002"].status == "progress"  # T-000 done, T-009 todo
    assert spec["SPEC-004"].status == "unlinked"


@pytest.mark.parametrize(
    ("statuses", "expected"),
    [
        (["done", "done"], "done"),
        (["todo", "todo"], "todo"),
        (["done", "todo"], "progress"),
        (["progress"], "progress"),
        ([], "unlinked"),
        (["unknown", "done"], "done"),
    ],
)
def test_rollup(tm: ModuleType, statuses: list[str], expected: str) -> None:
    assert tm.rollup(statuses) == expected


# ---------- HTML ----------


def test_html_colours_every_item_and_is_self_contained(tm: ModuleType, tmp_path: Path) -> None:
    html = tm.render_html(tm.build_model(_repo(tmp_path)))
    assert html.startswith("<!DOCTYPE html>")
    for label in ("Not completed", "In progress", "Completed"):
        assert label in html
    assert re.search(r'class="[^"]*\bs-done\b[^"]*"[^>]*>[^<]*T-000', html)
    assert re.search(r'class="[^"]*\bs-progress\b[^"]*"[^>]*>[^<]*T-001\b', html)
    assert re.search(r'class="[^"]*\bs-todo\b[^"]*"[^>]*>[^<]*T-002', html)
    assert "SPEC-003" in html and "PROJECT_STATUS_01152026.md" in html
    assert "Harness" in html and "P1" in html  # lane and priority columns
    assert "AC1" in html and "The skeleton passes" in html
    assert "prefers-color-scheme: dark" in html
    assert not re.search(r"""(src|href)=["']https?://""", html)  # no external loads


def test_html_escapes_markdown_text(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    html = tm.render_html(tm.build_model(repo))
    assert "CI job for lint, types &amp; tests" in html
    assert "<b>" not in html.split("<main>")[1].split("Decisions by Milestone")[0]


def test_main_writes_the_page(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    out = repo / "00_PROJECT_STATUS" / "TRACEABILITY_MATRIX.html"
    assert tm.main(["--root", str(repo), "--out", str(out)]) == 0
    assert out.is_file() and "T-009" in out.read_text(encoding="utf-8")


# ---------- the project these tests live in ----------


def test_real_tracker_every_task_lands_in_the_matrix(tm: ModuleType) -> None:
    data = yaml.safe_load((ROOT / "00_PROJECT_TRACKER" / "tasks.yaml").read_text(encoding="utf-8"))
    model = tm.build_model(ROOT)
    assert {t.id for t in model.tasks} == {t["id"] for t in data["tasks"]}
    assert [m.id for m in model.milestones] == [p["id"] for p in data["phases"]]
    spec_files = {
        p.name[:8]
        for p in (ROOT / "docs" / "specs").glob("SPEC-[0-9][0-9][0-9]-*.md")
        if p.name[:8] not in ("SPEC-000", "SPEC-001")
    }
    assert {s.id for s in model.specs} == spec_files
    assert re.search(r"^traceability:", (ROOT / "Makefile").read_text(), re.M)


M2_STATE = (
    "Signed off 2026-01-20 (owner, `decisions.md` GATE-M2). Known limits recorded under SPEC-005: "
    "accuracy 0.637 held-out vs 0.85 (SPEC-003), retrieval gain not met (SPEC-004)."
)


@pytest.mark.parametrize(
    ("state", "expected"),
    [
        ("Signed off 2026-01-20 with known limits: field accuracy 0.637 (bar 0.85)", "limited"),
        (M2_STATE, "limited"),
        ("Signed off 2026-01-14", "done"),
        ("Signed off 2026-01-14; no known limits", "done"),
    ],
)
def test_known_limit_sign_off_is_yellow(tm: ModuleType, state: str, expected: str) -> None:
    """A sign-off with known limits is ``limited``, not a pass."""
    assert tm.status_from_state(state) == expected


def test_limited_rolls_up_like_progress_and_renders_its_label(tm: ModuleType, tmp_path: Path) -> None:
    """``limited`` is yellow with its own label and legend entry and aggregates like ``progress``.

    A limited milestone is signed off, so the next milestone is current.
    """
    assert tm.rollup(["limited", "done"]) == "progress"
    assert tm.rollup(["limited"]) == "progress"
    repo = _repo(tmp_path)
    (repo / "00_PROJECT_STATUS" / "PROJECT_STATUS_01162026.md").write_text(
        "| Module | Goal | Exit gate | State (2026-01-16) |\n| -- | -- | -- | -- |\n"
        "| M0 Foundation | Harness | fast suite green |"
        " Signed off 2026-01-16 with known limits: x 0.6 (bar 0.8) |\n"
        "| M1 First slice | Lookup | every sample answered | Not started |\n",
        encoding="utf-8",
    )
    model = tm.build_model(repo)
    assert next(m for m in model.milestones if m.id == "M0").status == "limited"
    assert model.current == "M1"
    html = tm.render_html(model)
    card = r'class="card c-limited"><h3>M0[^<]*</h3>'
    assert re.search(card + r'<span class="pill s-limited">Signed off with known limits</span>', html)
    assert html.split('<div class="legend">')[1].split("</div>")[0].count("Signed off with known limits") == 1
    assert ".s-limited{" in html


# ---------- points per milestone (SPEC-009) ----------


def _pt(tm: ModuleType, tid: str, points: int, tracker: str, *, gate: bool = False) -> object:
    """A synthetic task with the given points and raw tracker status."""
    return tm.Task(
        id=tid,
        title=tid,
        status=tm.status_from_tracker(tracker),
        milestone="M9",
        requirements=(),
        specs=(),
        note="",
        tracker_status=tracker,
        points=points,
        is_gate=gate,
    )


def test_points_line_splits_done_review_and_the_rest(tm: ModuleType) -> None:
    tasks = [_pt(tm, "A", 2, "done"), _pt(tm, "B", 3, "review"), _pt(tm, "G", 1, "todo", gate=True)]
    html = tm._counts(tasks)
    assert "2 done · 3 in review · 1 to do, of 6 points" in html
    # task counts still leave the gate out
    assert "1 completed · 1 in progress · 0 not completed · 50% of 2" in html


def test_points_line_counts_in_progress_and_blocked_as_to_do(tm: ModuleType) -> None:
    tasks = [_pt(tm, "A", 1, "in_progress"), _pt(tm, "B", 2, "blocked"), _pt(tm, "C", 4, "todo")]
    assert "0 done · 0 in review · 7 to do, of 7 points" in tm._counts(tasks)


def test_points_not_recorded_when_no_task_has_points(tm: ModuleType) -> None:
    tasks = [_pt(tm, "A", 0, "done"), _pt(tm, "B", 0, "todo")]
    html = tm._counts(tasks)
    assert "points not recorded" in html
    assert "0 of 0 points" not in html
    assert "of 0 points" not in html


def test_moving_review_to_done_moves_points_and_percent(tm: ModuleType) -> None:
    before = [_pt(tm, "A", 2, "done"), _pt(tm, "B", 3, "review")]
    after = [_pt(tm, "A", 2, "done"), _pt(tm, "B", 3, "done")]
    assert "2 done · 3 in review · 0 to do, of 5 points" in tm._counts(before)
    assert "5 done · 0 in review · 0 to do, of 5 points" in tm._counts(after)
    # percent follows task status: review is not done
    assert "50% of 2" in tm._counts(before)
    assert "100% of 2" in tm._counts(after)


def test_the_cards_show_points_in_the_rendered_matrix(tm: ModuleType, tmp_path: Path) -> None:
    html = tm.render_html(tm.build_model(_repo(tmp_path)))
    assert "1 done · 5 in review · 9 to do, of 15 points" in html  # M0 of the fixture
    assert "0 done · 0 in review · 13 to do, of 13 points" in html  # M1


def test_points_compare_tracker_status_like_the_task_counts(tm: ModuleType) -> None:
    tasks = [_pt(tm, "A", 2, "Done"), _pt(tm, "B", 3, " review "), _pt(tm, "C", 4, "todo")]
    assert "1 completed · 1 in progress · 1 not completed" in tm._counts(tasks)
    assert "2 done · 3 in review · 4 to do, of 9 points" in tm._counts(tasks)


def test_milestone_colour_moves_only_with_the_status_rules(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path, status=False, signoffs=False)

    def colour() -> str:
        return {m.id: m.status for m in tm.build_model(repo).milestones}["M1"]

    assert colour() == "todo"
    _set_status(repo, "T-008", "in_progress")
    assert colour() == "progress"
    _set_status(repo, "T-009", "todo")
    _set_status(repo, "T-008", "review")  # review keeps the colour
    assert colour() == "progress"
    _set_status(repo, "T-009", "review")
    assert colour() == "progress"
    _set_status(repo, "T-008", "done")
    _set_status(repo, "T-009", "done")  # all work done, gate still open: not green yet
    assert colour() == "progress"
    _set_status(repo, "M1.G", "done")  # only the last (gate) task turns it green
    assert colour() == "done"


# ---------- phases without a gate ----------
# A phase with ``gates: []`` and no gate task (for example "Site design (after the gates)") has no
# exit gate anyone can sign off, so its colour comes from its own tasks, not from a State cell that
# would have to say "Signed off".


def _add_gateless_phase(repo: Path, statuses: list[str], *, state: str | None = None) -> None:
    data = _tasks(repo)
    data["phases"].append({"id": "Site", "name": "Site design (after the gates)", "gates": []})
    for n, status in enumerate(statuses, start=1):
        data["tasks"].append(
            {"id": f"T-9{n:02d}", "phase": "Site", "title": f"Post-gate site task {n}", "owner": "Owner",
             "points": 1, "status": status, "added": "2026-01-15"}
        )
    _save_tasks(repo, data)
    if state is not None:
        status_file = repo / "00_PROJECT_STATUS" / "PROJECT_STATUS_01152026.md"
        text = status_file.read_text(encoding="utf-8")
        status_file.write_text(text + f"\n| Site design (after the gates) | a | b | {state} |\n", encoding="utf-8")


@pytest.mark.parametrize(
    ("statuses", "expected"),
    [
        (["done", "done"], "done"),
        (["todo", "todo"], "todo"),
        (["done", "todo"], "progress"),
        (["in_progress"], "progress"),
    ],
)
def test_gateless_phase_colour_comes_from_its_tasks(
    tm: ModuleType, tmp_path: Path, statuses: list[str], expected: str
) -> None:
    repo = _repo(tmp_path, status=False, signoffs=False)
    _add_gateless_phase(repo, statuses)
    ms = {m.id: m for m in tm.build_model(repo).milestones}
    assert ms["Site"].status == expected


def test_finished_gateless_phase_is_green_whatever_its_state_text(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _add_gateless_phase(repo, ["done", "done"], state="T-901 and T-902 done 2026-01-15")
    ms = {m.id: m for m in tm.build_model(repo).milestones}
    assert ms["Site"].status == "done"
    # parse_states keys rows by an M<n> id, so a gateless phase's card shows the task count instead.
    assert ms["Site"].state == "2 of 2 tasks done (no gate)"


def test_gated_milestones_still_follow_the_status_file(tm: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    _add_gateless_phase(repo, ["done"], state="done")
    ms = {m.id: m for m in tm.build_model(repo).milestones}
    assert ms["M0"].status == "progress"  # unchanged: its gate is open
    assert ms["M1"].status == "todo"
