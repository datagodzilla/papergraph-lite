"""Project summary hub: one non-technical page, a tab per progress record.

Tabs: Overview, Traceability matrix, Architecture, Project status, Project documentation, Project tracker, ETL
documentation, Build workflow, Lessons learnt. The generator reads the records and never writes to
them, and never starts a program. Tracker inputs come from ``tests/fixtures/tracker/``.
"""

from __future__ import annotations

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
SCRIPT = ROOT / "scripts" / "project_summary.py"
FIXTURES = ROOT / "tests" / "fixtures" / "tracker"

TABS = ("overview", "traceability", "architecture", "status", "documentation", "tracker", "etl", "workflow", "lessons")
WORKFLOW_PAGE = "00_PROJECT_STATUS/workflow/PROJECT_WORKFLOW.html"


def _load() -> ModuleType:
    assert SCRIPT.is_file(), "scripts/project_summary.py is missing"
    spec = importlib.util.spec_from_file_location("project_summary", SCRIPT)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules["project_summary"] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def ps() -> ModuleType:
    return _load()


DOC = "# Project Documentation\n\n![Two phases](figures/fig-01.png)\n\n<script>bad()</script>\n"
LOG = "# ETL Installation Log\n\n![Line](00_IMAGES/milestones_01152026.png)\n"
GUIDE = "# ETL Architecture Guide\n\n## Topology\n\nA vector store on disk.\n"


def _repo(tmp_path: Path, *, tracker: bool = True, docs: bool = True) -> Path:
    specs = tmp_path / "docs" / "specs"
    specs.mkdir(parents=True)
    for name in ("SPEC-001-project.md", "SPEC-002-stack.md"):
        shutil.copy(FIXTURES / name, specs / name)
    (tmp_path / "00_PROJECT_TRACKER").mkdir()
    shutil.copy(FIXTURES / "tasks.yaml", tmp_path / "00_PROJECT_TRACKER" / "tasks.yaml")
    status = tmp_path / "00_PROJECT_STATUS"
    status.mkdir()
    (status / "PROJECT_STATUS_01102026.md").write_text("# Old\n\n## Status\n\n**Bottom line:** old\n")
    shutil.copy(FIXTURES / "PROJECT_STATUS_01152026.md", status / "PROJECT_STATUS_01152026.md")
    (status / "TRACEABILITY_MATRIX.html").write_text("<html>matrix</html>")
    if docs:
        (tmp_path / "00_DOCUMENTS").mkdir()
        (tmp_path / "00_DOCUMENTS" / "PROJECT_DOCUMENTATION_01152026.md").write_text(DOC)
        (tmp_path / "00_DOCUMENTS" / "PROJECT_STRUCTURE_PLAN_01032026.md").write_text("# no\n")
        (tmp_path / "00_ETL").mkdir()
        (tmp_path / "00_ETL" / "ETL_INSTALLATION_LOG_01152026.md").write_text(LOG)
        (tmp_path / "00_ETL" / "ETL_ARCHITECTURE_GUIDE_01152026.md").write_text(GUIDE)
        (status / "workflow").mkdir()
        (status / "workflow" / "PROJECT_WORKFLOW.html").write_text("<html>flow</html>")
    if tracker:
        (tmp_path / "00_PROJECT_TRACKER" / "dashboard.html").write_text("<html>dash</html>")
    return tmp_path


def _panel(page: str, tab: str) -> str:
    m = re.search(rf'<section[^>]*id="tab-{tab}"[^>]*>(.*?)</section>', page, re.S)
    assert m, f"no panel for {tab}"
    return m.group(1)


# ---------- record discovery ----------


def test_finds_the_newest_record_of_each_kind(ps: ModuleType, tmp_path: Path) -> None:
    sources = ps.find_sources(_repo(tmp_path))
    assert sources.status.name == "PROJECT_STATUS_01152026.md"
    assert sources.documentation.name == "PROJECT_DOCUMENTATION_01152026.md"
    assert sources.etl_log.name == "ETL_INSTALLATION_LOG_01152026.md"
    assert sources.etl_guide.name == "ETL_ARCHITECTURE_GUIDE_01152026.md"
    assert sources.tracker.name == "dashboard.html"
    assert sources.workflow.name == "PROJECT_WORKFLOW.html"


def test_missing_records_are_none(ps: ModuleType, tmp_path: Path) -> None:
    sources = ps.find_sources(_repo(tmp_path, tracker=False, docs=False))
    assert sources.documentation is None and sources.etl_log is None
    assert sources.etl_guide is None and sources.tracker is None
    assert sources.workflow is None


def test_empty_etl_folder_counts_as_missing(ps: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path, docs=False)
    (repo / "00_ETL" / "00_IMAGES").mkdir(parents=True)  # a folder, no log
    sources = ps.find_sources(repo)
    assert sources.etl_log is None and sources.etl_guide is None


def test_status_sections_split_on_level_two_headings(ps: ModuleType) -> None:
    text = (FIXTURES / "PROJECT_STATUS_01152026.md").read_text(encoding="utf-8")
    sections = ps.sections(text)
    assert sections["Status"].startswith("**Bottom line:**")
    assert "End goal" in sections["What the Project Is For"]
    assert list(sections)[-1] == "Next Steps"


# ---------- page ----------


def test_page_has_all_nine_tabs_and_is_self_contained(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    assert page.startswith("<!DOCTYPE html>")
    for tab in TABS:
        assert re.search(rf'role="tab"[^>]*aria-controls="tab-{tab}"', page), tab
        _panel(page, tab)
    for label in (
        "Traceability matrix",
        "Architecture",
        "Project status",
        "Project documentation",
        "Project tracker",
        "ETL documentation",
        "Build workflow",
        "Lessons learnt",
    ):
        assert label in page
    order = re.findall(r'role="tab"[^>]*aria-controls="tab-([a-z]+)"', page)
    assert tuple(order) == TABS
    assert not re.search(r"""<(script|link)[^>]+(src|href)=["']https?://""", page)
    assert "prefers-color-scheme: dark" in page


def test_overview_is_plain_language_with_red_yellow_green(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    overview = _panel(page, "overview")
    assert "M0 is under way" in overview
    assert "foundation &amp; checks" in overview  # escaped
    assert "Answer sample questions" in overview
    assert "Write the first slice" in overview
    assert re.search(r'class="[^"]*\bc-progress\b[^"]*"[^>]*>.*?M0', overview, re.S)
    assert re.search(r'class="[^"]*\bc-todo\b[^"]*"[^>]*>.*?M1', overview, re.S)
    assert "we are here" in overview  # M0 is the current milestone
    for label in ("Completed", "In progress", "Not completed"):
        assert label in overview
    assert "PROJECT_STATUS_01152026.md" in page
    assert "<h1>Fixture Project: Project Summary</h1>" in page


def test_overview_cards_show_points_and_the_top_row_says_project_wide(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    overview = _panel(page, "overview")
    assert "1 done · 5 in review · 9 to do, of 15 points" in overview  # M0 card
    assert "0 done · 0 in review · 13 to do, of 13 points" in overview  # M1 card
    assert "0 done · 0 in review · 8 to do, of 8 points" in overview  # M2 card
    assert "in the whole project</div>" in overview and "points in the whole project" not in overview
    label = "tasks in the whole project: completed · in progress · not completed (gates not counted)"
    assert label in overview
    # the fourth box: the whole project's points with the same three-part split
    assert "1 done · 5 in review · 30 to do, of 36 points" in overview
    assert overview.count("class=\"kpi\"") == 4


def test_html_records_open_in_frames_with_relative_paths(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    matrix = _panel(page, "traceability")
    assert re.search(r'<iframe[^>]*data-src="TRACEABILITY_MATRIX.html"', matrix)
    tracker = _panel(page, "tracker")
    assert re.search(r'<iframe[^>]*data-src="../00_PROJECT_TRACKER/dashboard.html"', tracker)
    assert 'href="../00_PROJECT_TRACKER/dashboard.html"' in tracker  # open in a new tab
    flow = _panel(page, "workflow")
    assert re.search(r'<iframe[^>]*data-src="workflow/PROJECT_WORKFLOW.html"', flow)
    assert 'href="workflow/PROJECT_WORKFLOW.html"' in flow


def _architecture(repo: Path) -> None:
    arch = repo / "docs" / "architecture"
    (arch / "figures").mkdir(parents=True)
    for name in ("fig-2-architecture-old.html", "fig-10-architecture-all-elements.html", "fig-11-request-flow.html"):
        (arch / "figures" / name).write_text("<html>diagram</html>")
    (arch / "figures" / "fig-12-architecture-where.png").write_bytes(b"png")
    for day in ("01102026", "01152026"):
        (arch / f"ARCHITECTURE_DESIGN_SPEC_{day}.md").write_text("# Architecture\n")


def test_architecture_tab_frames_the_highest_numbered_diagram_and_links_the_spec(
    ps: ModuleType, tmp_path: Path
) -> None:
    repo = _repo(tmp_path)
    _architecture(repo)
    sources = ps.find_sources(repo)
    assert sources.architecture.name == "fig-10-architecture-all-elements.html"  # 10 > 2, by number
    assert sources.architecture_spec.name == "ARCHITECTURE_DESIGN_SPEC_01152026.md"
    page = ps.render(repo, repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    panel = _panel(page, "architecture")
    diagram = "../docs/architecture/figures/fig-10-architecture-all-elements.html"
    assert re.search(rf'<iframe[^>]*data-src="{re.escape(diagram)}"', panel)
    assert f'href="{diagram}"' in panel  # open in a new tab
    assert 'href="../docs/architecture/ARCHITECTURE_DESIGN_SPEC_01152026.md"' in panel
    assert "01102026" not in panel and "request-flow" not in panel


def test_architecture_tab_is_optional_for_the_check(ps: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    assert ps.find_sources(repo).architecture is None
    assert not [p for p in ps.check(repo) if "architecture" in p]


def test_markdown_records_render_with_fixed_image_paths(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    status = _panel(page, "status")
    assert "<table>" in status and 'src="00_IMAGES/milestones_01152026.png"' in status
    doc = _panel(page, "documentation")
    assert 'src="../00_DOCUMENTS/figures/fig-01.png"' in doc
    assert "<script>bad()" not in page  # raw HTML in Markdown is escaped
    etl = _panel(page, "etl")
    assert 'src="../00_ETL/00_IMAGES/milestones_01152026.png"' in etl
    assert "ETL Installation Log" in etl and "ETL Architecture Guide" in etl


def test_heading_ids_and_anchor_links_are_scoped_per_record(ps: ModuleType, tmp_path: Path) -> None:
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    status = _panel(page, "status")
    assert 'id="status-what-the-project-is-for"' in status
    assert 'href="#status-what-the-project-is-for"' in status
    assert 'id="guide-topology"' in _panel(page, "etl")


def test_missing_records_show_a_note_not_an_error(ps: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path, tracker=False, docs=False)
    page = ps.render(repo, repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    assert "Not found" in _panel(page, "documentation")
    assert "Not found" in _panel(page, "tracker")
    assert "Not found" in _panel(page, "etl")
    assert "Not found" in _panel(page, "workflow")
    assert "Not found" in _panel(page, "lessons")
    assert "Not found" in _panel(page, "architecture")


def test_no_status_file_still_renders_with_the_tracker_title(ps: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path, docs=False)
    for p in (repo / "00_PROJECT_STATUS").glob("PROJECT_STATUS_*.md"):
        p.unlink()
    page = ps.render(repo, repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    assert "<h1>Fixture Project: Project Summary</h1>" in page
    assert "No status recorded yet" in _panel(page, "overview")
    assert "Not found" in _panel(page, "status")


def test_main_writes_the_page(ps: ModuleType, tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    repo = _repo(tmp_path)
    out = repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html"
    assert ps.main(["--root", str(repo), "--out", str(out)]) == 0
    assert out.is_file() and 'id="tab-overview"' in out.read_text(encoding="utf-8")
    printed = capsys.readouterr().out
    assert "PROJECT_STATUS_01152026.md" in printed and "dashboard.html" in printed


def test_lessons_tab(ps: ModuleType, tmp_path: Path) -> None:
    repo = _repo(tmp_path)
    lessons = repo / "00_LOGS" / "LESSONS"
    lessons.mkdir(parents=True)
    (lessons / "LESSONS_LEARNT_NONTECHNICAL_01122026.md").write_text("# Old Lessons\n")
    (lessons / "LESSONS_LEARNT_NONTECHNICAL_01132026.md").write_text(
        "# Lessons in Plain Words\n\n![Map](figures_01132026/concept-map.png)\n"
    )
    (lessons / "LESSONS_LEARNT_SEMITECHNICAL_01132026.md").write_text("# Lessons for Practitioners\n")
    sources = ps.find_sources(repo)
    assert sources.lessons_nontechnical.name == "LESSONS_LEARNT_NONTECHNICAL_01132026.md"
    page = ps.render(repo, repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    panel = _panel(page, "lessons")
    assert "Lessons in Plain Words" in panel and "Lessons for Practitioners" in panel
    assert "Old Lessons" not in panel
    assert 'src="../00_LOGS/LESSONS/figures_01132026/concept-map.png"' in panel


# ---------- the commit, read from .git files (AC3) ----------


@pytest.fixture
def no_commands(monkeypatch: pytest.MonkeyPatch) -> None:
    """Make every way of starting a program fail, so any call to git is caught."""

    def refuse(*args: object, **kwargs: object) -> None:
        raise AssertionError("a program was started")

    for name in ("run", "Popen", "call", "check_call", "check_output"):
        monkeypatch.setattr(subprocess, name, refuse)


SHA = "89abcdef0123456789abcdef0123456789abcdef"


def _git(repo: Path) -> None:
    (repo / ".git" / "refs" / "heads").mkdir(parents=True)
    (repo / ".git" / "HEAD").write_text("ref: refs/heads/main\n", encoding="utf-8")
    (repo / ".git" / "refs" / "heads" / "main").write_text(SHA + "\n", encoding="utf-8")


def test_page_shows_the_commit_from_git_files_and_starts_no_program(
    ps: ModuleType, tmp_path: Path, no_commands: None
) -> None:
    repo = _repo(tmp_path)
    out = repo / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html"
    assert "HEAD <code>" not in ps.render(repo, out)  # no .git folder: blank
    _git(repo)
    assert f"HEAD <code>{SHA[:7]}</code>" in ps.render(repo, out)
    assert ps.main(["--root", str(repo), "--out", str(out)]) == 0
    assert ps.main(["--root", str(repo), "--check"]) in (0, 1)  # runs, and starts nothing


# ---------- the project these tests live in ----------


def test_real_project_renders_and_has_a_make_target(ps: ModuleType) -> None:
    page = ps.render(ROOT, ROOT / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    for tab in TABS:
        _panel(page, tab)
    makefile = (ROOT / "Makefile").read_text()
    assert re.search(r"^summary:.*\btraceability\b", makefile, re.M)
    overview = _panel(page, "overview")
    # Independent oracle: sum points per raw status straight from the project's own tracker.
    data = yaml.safe_load((ROOT / "00_PROJECT_TRACKER" / "tasks.yaml").read_text(encoding="utf-8"))
    cards = re.split(r'<div class="card c-', overview)[1:]
    checked = 0
    for phase in data["phases"]:
        rows = [t for t in data["tasks"] if t.get("phase") == phase["id"]]
        total = sum(t.get("points") or 0 for t in rows)
        done = sum(t.get("points") or 0 for t in rows if str(t["status"]).strip().lower() == "done")
        review = sum(t.get("points") or 0 for t in rows if str(t["status"]).strip().lower() == "review")
        want = (
            f"{done} done · {review} in review · {total - done - review} to do, of {total} points"
            if total
            else "points not recorded"
        )
        card = next(c for c in cards if f"<h3>{phase['id']} " in c)
        assert want in card, f"{phase['id']}: expected {want!r}"
        checked += 1
    assert checked == len(data["phases"]) >= 1


def test_real_project_check_lists_only_the_records_it_lacks(ps: ModuleType) -> None:
    """The check names a record exactly when the project has no file for it (found by direct globs)."""
    status_dir, docs_dir, etl_dir = ROOT / "00_PROJECT_STATUS", ROOT / "00_DOCUMENTS", ROOT / "00_ETL"
    lacking = {
        "status": not list(status_dir.glob("PROJECT_STATUS_*.md")),
        "documentation": not list(docs_dir.glob("PROJECT_DOCUMENTATION_*.md")),
        "etl log": not list(etl_dir.glob("ETL_INSTALLATION_LOG_*.md")),
        "tracker": not (ROOT / "00_PROJECT_TRACKER" / "dashboard.html").is_file(),
        "matrix": not (status_dir / "TRACEABILITY_MATRIX.html").is_file(),
        "workflow": not (ROOT / WORKFLOW_PAGE).is_file(),
    }
    listed = {p.split(" missing:")[0] for p in ps.check(ROOT) if " missing:" in p}
    assert listed - {"lessons"} == {name for name, absent in lacking.items() if absent}
    assert not [p for p in ps.check(ROOT) if " missing:" not in p], "every problem is a missing record"


# ---------- every tab source present (--check) ----------


def _complete(tmp_path: Path) -> Path:
    """A fixture repo whose every required tab source exists, with a lessons pair and its issue."""
    repo = _repo(tmp_path)
    logs = repo / "00_LOGS"
    (logs / "LESSONS").mkdir(parents=True)
    (logs / "ISSUE-001_x_01132026.md").write_text("---\nid: ISSUE-001\nstatus: resolved\n---\n# x\n")
    for audience in ("NONTECHNICAL", "SEMITECHNICAL"):
        (logs / "LESSONS" / f"LESSONS_LEARNT_{audience}_01142026.md").write_text("# L\n")
    return repo


def test_check_passes_and_writes_nothing(ps: ModuleType, tmp_path: Path) -> None:
    repo = _complete(tmp_path)
    before = {p: p.read_bytes() for p in repo.rglob("*") if p.is_file()}
    assert ps.check(repo) == []
    assert ps.main(["--root", str(repo), "--check"]) == 0
    assert {p: p.read_bytes() for p in repo.rglob("*") if p.is_file()} == before


def test_check_fails_when_workflow_page_missing(ps: ModuleType, tmp_path: Path, capsys) -> None:
    repo = _complete(tmp_path)
    (repo / WORKFLOW_PAGE).unlink()
    before = sorted(p.relative_to(repo) for p in repo.rglob("*"))
    problems = ps.check(repo)
    assert any(p.startswith("workflow") and "missing" in p for p in problems)
    assert len([p for p in problems if p.startswith("workflow")]) == 1  # reported once
    assert ps.main(["--root", str(repo), "--check"]) == 1
    assert "workflow" in capsys.readouterr().out
    assert sorted(p.relative_to(repo) for p in repo.rglob("*")) == before  # a failing check writes nothing


@pytest.mark.parametrize(
    ("what", "expected"),
    [
        (WORKFLOW_PAGE, "workflow missing"),
        ("00_ETL/ETL_INSTALLATION_LOG_01152026.md", "etl log missing"),
        ("00_PROJECT_TRACKER/dashboard.html", "tracker missing"),
        ("00_PROJECT_STATUS/TRACEABILITY_MATRIX.html", "matrix missing"),
        ("00_DOCUMENTS/PROJECT_DOCUMENTATION_01152026.md", "documentation missing"),
    ],
)
def test_check_names_each_required_record(ps: ModuleType, tmp_path: Path, what: str, expected: str) -> None:
    repo = _complete(tmp_path)
    (repo / what).unlink()
    problems = ps.check(repo)
    assert len(problems) == 1 and problems[0].startswith(expected), problems


def test_check_requires_lessons_only_with_lessons_to_tell(ps: ModuleType, tmp_path: Path) -> None:
    repo = _complete(tmp_path)
    for doc in (repo / "00_LOGS" / "LESSONS").glob("*.md"):
        doc.unlink()
    (repo / "00_ETL" / "ETL_ARCHITECTURE_GUIDE_01152026.md").unlink()  # optional: never required
    assert [p for p in ps.check(repo) if p.startswith("lessons")], "lessons pair missing but not reported"
    assert not [p for p in ps.check(repo) if p.startswith("etl guide")]
    issue = repo / "00_LOGS" / "ISSUE-001_x_01132026.md"
    issue.write_text(issue.read_text().replace("status: resolved", "status: open"))
    assert ps.check(repo) == [], "an open issue alone teaches nothing yet"


def test_check_counts_a_workaround_issue_as_a_lesson(ps: ModuleType, tmp_path: Path) -> None:
    repo = _complete(tmp_path)
    for doc in (repo / "00_LOGS" / "LESSONS").glob("*.md"):
        doc.unlink()
    issue = repo / "00_LOGS" / "ISSUE-001_x_01132026.md"
    issue.write_text(issue.read_text().replace("status: resolved", "status: workaround"))
    assert [p for p in ps.check(repo) if p.startswith("lessons")]


def test_the_workflow_build_options_are_gone(ps: ModuleType, tmp_path: Path) -> None:
    """The build-workflow page is shown if it exists, but this template doesn't build or fingerprint it."""
    with pytest.raises(SystemExit) as exc:
        ps.main(["--root", str(_repo(tmp_path)), "--archify-receipt", "-"])
    assert exc.value.code == 2


def _tokens(block: str) -> dict[str, str]:
    return dict(re.findall(r"--([a-z-]+):\s*(#[0-9a-fA-F]{6})", block))


def _contrast(hex_a: str, hex_b: str) -> float:
    def lum(h: str) -> float:
        parts = []
        for i in (1, 3, 5):
            c = int(h[i : i + 2], 16) / 255
            parts.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
        return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]

    la, lb = sorted((lum(hex_a), lum(hex_b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def test_links_and_contents_lists_use_a_contrasting_link_colour(ps: ModuleType, tmp_path: Path) -> None:
    """Links (record contents lists included) get a --link token that reads on both backgrounds."""
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    light = re.search(r":root\{([^}]*)\}", page).group(1)
    dark_media = re.search(
        r'prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{([^}]*)\}', page
    ).group(1)
    dark_forced = re.search(r':root\[data-theme="dark"\]\{([^}]*)\}', page).group(1)
    for block in (light, dark_media, dark_forced):
        tokens = _tokens(block)
        assert "link" in tokens, "no --link token"
        assert _contrast(tokens["link"], tokens["bg"]) >= 4.5, (tokens["link"], tokens["bg"])
        assert _contrast(tokens["link"], tokens["card"]) >= 4.5, (tokens["link"], tokens["card"])
    assert re.search(r"(^|[}\s])a\{color:var\(--link\)", page), "no a{color:var(--link)} rule"
    assert ".doc a{" in page or ".doc a," in page, "contents lists inside records are not covered"


def test_active_tab_text_uses_the_link_colour(ps: ModuleType, tmp_path: Path) -> None:
    """The selected tab's text stands out from the other tabs in the contrasting link colour."""
    page = ps.render(_repo(tmp_path), tmp_path / "00_PROJECT_STATUS" / "PROJECT_SUMMARY.html")
    rule = re.search(r'\.tabs button\[aria-selected="true"\]\{([^}]*)\}', page)
    assert rule, "no selected-tab rule"
    assert "color:var(--link)" in rule.group(1), rule.group(1)
