"""The issue log in 00_LOGS/ stays consistent: template, entries, IDs and index.

Standard library only, so the same file runs in any project generated from the template.
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOGS = ROOT / "00_LOGS"

KEYS = [
    "id",
    "title",
    "created",
    "status",
    "milestone",
    "area",
    "workflow_step",
    "task",
    "spec",
    "command",
    "resolved",
    "commit",
    "pinned_by",
    "concepts",
]
SECTIONS = [
    "Symptom",
    "Predict First",
    "Explanation",
    "Approach",
    "Root Cause",
    "Reasoning",
    "Resolution",
    "Verification",
    "Takeaways",
]
STATUSES = {"open", "workaround", "resolved"}
ISSUE_NAME = re.compile(r"^(ISSUE-\d{3})_[a-z0-9]+(?:-[a-z0-9]+)*_\d{8}\.md$")
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}")
STEP_ROW = re.compile(r"^\| `([a-z0-9-]+)` \|")


def _frontmatter(path: Path) -> dict[str, str]:
    """Return the top-level `key: value` pairs between the two `---` lines."""
    lines = path.read_text(encoding="utf-8").splitlines()
    assert lines and lines[0] == "---", f"{path.name}: no YAML frontmatter"
    end = lines.index("---", 1)
    pairs: dict[str, str] = {}
    for line in lines[1:end]:
        if line.startswith(("#", " ", "-")) or ":" not in line:
            continue
        key, value = line.split(":", 1)
        pairs[key.strip()] = value.strip()
    return pairs


def _sections(path: Path) -> list[str]:
    """Return the `## ` headings outside code fences, in file order."""
    headings: list[str] = []
    in_fence = False
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("```"):
            in_fence = not in_fence
        elif not in_fence and line.startswith("## "):
            headings.append(line[3:].strip())
    return headings


def _workflow_steps() -> set[str]:
    """Return the step ids listed under `## Workflow Steps` in the log README."""
    steps: set[str] = set()
    in_section = False
    for line in (LOGS / "README.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            in_section = line[3:].strip() == "Workflow Steps"
        elif in_section and (match := STEP_ROW.match(line)):
            steps.add(match.group(1))
    return steps


def _issue_files() -> list[Path]:
    return sorted(LOGS.glob("ISSUE-*.md"))


def _assert_sections_in_order(path: Path) -> None:
    found = [heading for heading in _sections(path) if heading in SECTIONS]
    assert found == SECTIONS, f"{path.name}: sections are {found}, expected {SECTIONS}"


def test_template_has_every_field_and_section() -> None:
    templates = list(LOGS.glob("ISSUE_TEMPLATE_*.md"))
    assert len(templates) == 1, "00_LOGS/ holds exactly one ISSUE_TEMPLATE_<mmddyyyy>.md"
    assert list(_frontmatter(templates[0])) == KEYS
    _assert_sections_in_order(templates[0])


def test_readme_lists_the_workflow_steps() -> None:
    assert len(_workflow_steps()) >= 5, "00_LOGS/README.md needs its Workflow Steps table"


def test_issue_files_follow_the_template() -> None:
    steps = _workflow_steps()
    for path in _issue_files():
        match = ISSUE_NAME.match(path.name)
        assert match, f"{path.name}: expected ISSUE-NNN_<short-kebab-slug>_<mmddyyyy>.md"
        fields = _frontmatter(path)
        assert not set(KEYS) - set(fields), f"{path.name}: missing {sorted(set(KEYS) - set(fields))}"
        assert fields["id"] == match.group(1), f"{path.name}: id does not match the filename"
        assert fields["status"] in STATUSES, f"{path.name}: status {fields['status']!r}"
        assert fields["workflow_step"] in steps, f"{path.name}: workflow_step {fields['workflow_step']!r}"
        if fields["status"] == "resolved":
            assert ISO_DATE.match(fields["resolved"]), f"{path.name}: resolved needs its date"
        _assert_sections_in_order(path)


def test_issue_ids_are_sequential_and_unique() -> None:
    ids = [path.name.split("_", 1)[0] for path in _issue_files()]
    assert ids == [f"ISSUE-{number:03d}" for number in range(1, len(ids) + 1)]


def test_index_lists_every_issue_and_nothing_else() -> None:
    readme = (LOGS / "README.md").read_text(encoding="utf-8")
    linked = set(re.findall(r"\((ISSUE-\d{3}_[^)]+\.md)\)", readme))
    assert linked == {path.name for path in _issue_files()}
