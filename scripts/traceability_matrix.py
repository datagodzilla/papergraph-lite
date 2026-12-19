"""Build the traceability matrix: milestones, decision specs and tasks, coloured red/yellow/green.

Reads, never writes:

* ``00_PROJECT_TRACKER/tasks.yaml``: ``phases`` are the milestones; ``tasks`` carry id, phase,
  title (lane and priority in a ``[Lane, P1]`` suffix), owner, points, status, ``depends_on``,
  evidence and, for ``M<n>.G`` rows, the milestone's exit ``gate``. Status maps ``done`` to green,
  ``in_progress`` and ``review`` to yellow, ``todo`` and ``blocked`` to red.
* ``docs/specs/SPEC-001-project.md``: the project spec. Its section 8 table gives each milestone its
  acceptance criteria (``AC<n>``) through a ``Loop`` or ``Milestone`` column. A table without one
  falls back to the ``AC`` ids named in the milestone's gate task (``M<n>.G`` title or ``gate``
  field); "AC3 to AC5" counts as three ids.
* ``docs/specs/SPEC-002+``: decision specs (the ADR equivalent): title, ``| Status |`` and
  ``| Changes |`` rows, and the tasks (``T-nnn``, ``M<n>.G``) and milestones each names.
  ``SPEC-000`` (the template baseline), ``SPEC-001`` and the ``SPEC-NNN`` template are skipped.
* The newest ``00_PROJECT_STATUS/PROJECT_STATUS_<mmddyyyy>[_HHMM].md``: the State column of its
  modules table gives each milestone's colour ("Signed off" green; "Not run", "Not started",
  "Closed as not passed" or "Gate failed" red; else yellow). Without one, the gate task's status in ``tasks.yaml`` and the
  ``### GATE-M<n> signed off`` lines in ``00_PROJECT_TRACKER/decisions.md`` are used. A phase with
  ``gates: []`` and no gate task has nothing to sign off, so its colour comes from its tasks instead
  (all done green, none started red, else yellow).
* ``.git/HEAD`` and the ref file or ``packed-refs`` it names, for the commit shown in the header.
  No program is ever started, so no ``git`` command runs; without ``.git`` the commit is left out.

Writes one self-contained HTML page (default ``00_PROJECT_STATUS/TRACEABILITY_MATRIX.html``).
Run with ``make traceability``.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any

import yaml

DEFAULT_OUT = "00_PROJECT_STATUS/TRACEABILITY_MATRIX.html"
TRACKER = "00_PROJECT_TRACKER/tasks.yaml"
DECISIONS = "00_PROJECT_TRACKER/decisions.md"
SPECS = "docs/specs"
PROJECT_SPEC = "SPEC-001"
BASELINE_SPEC = "SPEC-000"
NOT_LISTED = "not listed in SPEC-001 section 8"
MAX_RANGE = 100  # an "AC1 to AC999" typo must not list a thousand ids

LABELS = {
    "done": "Completed",
    "limited": "Signed off with known limits",
    "progress": "In progress",
    "todo": "Not completed",
    "unlinked": "No linked work",
}
TRACKER_STATUS = {
    "done": "done",
    "in_progress": "progress",
    "review": "progress",
    "todo": "todo",
    "blocked": "todo",
}

_SUFFIX = re.compile(r"\s*\[([^\[\]]*?)(?:,\s*(P\d))?\]\s*$")
_AC_ID = re.compile(r"\bAC(\d+)\b")
_AC_RANGE = re.compile(r"\bAC(\d+)\s+to\s+AC(\d+)\b")
_SPEC = re.compile(r"\bSPEC-(\d{3})\b")
_TASK_ID = re.compile(r"\b(?:T-\d{3}|M\d\.G)\b")
_MS_ID = re.compile(r"\bM\d\b")
_SPEC_FILE = re.compile(r"^(SPEC-\d{3})-.*\.md$")
_HASH = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")
_GATE_LINE = re.compile(r"GATE-(M\d) signed off")


@dataclass(frozen=True)
class Task:
    """One row of ``tasks.yaml``."""

    id: str
    title: str
    status: str
    milestone: str | None
    requirements: tuple[str, ...]
    specs: tuple[str, ...]
    note: str
    tracker_status: str = "todo"
    lane: str = ""
    priority: str = ""
    owner: str = ""
    points: int = 0
    depends_on: tuple[str, ...] = ()
    is_gate: bool = False
    gate: str = ""


@dataclass(frozen=True)
class Milestone:
    """One phase with its exit gate, acceptance criteria and State."""

    id: str
    name: str
    gate: str
    gate_task: str | None
    criteria: tuple[tuple[str, str], ...]
    state: str
    status: str


@dataclass(frozen=True)
class Spec:
    """One decision spec with the work it links to."""

    id: str
    title: str
    decision: str
    file: str
    tasks: tuple[str, ...]
    milestones: tuple[str, ...]
    amends: tuple[str, ...]
    status: str


@dataclass
class Model:
    """Everything the page shows."""

    project: str
    milestones: list[Milestone]
    tasks: list[Task]
    specs: list[Spec]
    current: str | None
    status_file: str | None
    head: str | None = None
    generated: str = field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d %H:%M"))


# ---------- status rules ----------


def status_from_state(state: str) -> str:
    """Map a status-file State cell to done / progress / todo.

    Bold marks are ignored (the current module's state is bolded). A gate closed as not passed or
    failed is red like one never run: the milestone's exit gate did not pass.
    """
    s = state.replace("**", "").strip().lower()
    if s.startswith("signed off"):
        # A sign-off that carries known limits is "limited", never a full pass.
        return "limited" if ("known limits recorded" in s or "with known limits" in s) else "done"
    if s.startswith(("not run", "not started", "not attempted", "closed as not passed", "gate failed")):
        return "todo"
    return "progress"


def status_from_tracker(status: str) -> str:
    """Map a tracker status (todo, in_progress, review, blocked, done) to a colour."""
    return TRACKER_STATUS.get(status.strip().lower(), "todo")


def rollup(statuses: Iterable[str]) -> str:
    """All completed -> done; none started -> todo; a mix or anything in progress -> progress."""
    # A sign-off with known limits aggregates like work in progress, never as completed.
    known = ("done", "limited", "progress", "todo")
    live = ["progress" if s == "limited" else s for s in statuses if s in known]
    if not live:
        return "unlinked"
    if all(s == "done" for s in live):
        return "done"
    if all(s == "todo" for s in live):
        return "todo"
    return "progress"


# ---------- parsing ----------


def split_title(title: str) -> tuple[str, str, str]:
    """Return (title without suffix, lane, priority) for ``Title [Lane, P1]``."""
    m = _SUFFIX.search(title)
    if not m:
        return title.strip(), "", ""
    return title[: m.start()].strip(), m.group(1).strip(), (m.group(2) or "").strip()


def _note(raw: dict[str, Any]) -> str:
    parts = [f"Tracker status: {raw.get('status', 'todo')}"]
    if raw.get("blocker"):
        parts.append(f"Blocker: {raw['blocker']}")
    if raw.get("next_action"):
        parts.append(f"Next action: {raw['next_action']}")
    evidence = [f"{e.get('kind', '?')} `{e.get('ref', '')}`" for e in raw.get("evidence") or []]
    if evidence:
        parts.append("Evidence: " + ", ".join(evidence))
    if raw.get("actual_finish"):
        parts.append(f"Finished: {raw['actual_finish']}")
    return ". ".join(parts) + "."


def parse_tracker(data: dict[str, Any]) -> tuple[str, list[tuple[str, str]], list[Task]]:
    """Return (project title, [(milestone id, name)], tasks) from a loaded ``tasks.yaml``."""
    config = data.get("config") or {}
    project_block = data.get("project") or {}
    project = str(config.get("title") or project_block.get("name") or "Project")
    phases = [(str(p["id"]), str(p.get("name", ""))) for p in data.get("phases") or []]
    tasks: list[Task] = []
    for raw in data.get("tasks") or []:
        full = str(raw.get("title", ""))
        title, lane, priority = split_title(full)
        tasks.append(
            Task(
                id=str(raw["id"]),
                title=title,
                status=status_from_tracker(str(raw.get("status", "todo"))),
                milestone=str(raw["phase"]) if raw.get("phase") else None,
                requirements=ac_ids(full),
                specs=tuple(sorted({f"SPEC-{n}" for n in _SPEC.findall(full)})),
                note=_note(raw),
                tracker_status=str(raw.get("status", "todo")),
                lane=lane,
                priority=priority,
                owner=str(raw.get("owner", "")),
                points=int(raw.get("points") or 0),
                depends_on=tuple(str(d) for d in raw.get("depends_on") or []),
                is_gate=bool(raw.get("gate")),
                gate=str(raw.get("gate") or ""),
            )
        )
    return project, phases, tasks


def ac_ids(text: str) -> tuple[str, ...]:
    """The ``AC<n>`` ids in ``text``, sorted by number; "AC3 to AC5" counts as AC3, AC4 and AC5."""
    nums = {int(n) for n in _AC_ID.findall(text)}
    for first, last in _AC_RANGE.findall(text):
        low, high = sorted((int(first), int(last)))
        if high - low < MAX_RANGE:
            nums.update(range(low, high + 1))
    return tuple(f"AC{n}" for n in sorted(nums))


def _ac_rows(text: str) -> tuple[list[tuple[str, str, str]], bool]:
    """Rows of the acceptance table as (id, Loop cell, criterion), and whether it has a Loop column.

    A table counts when its header starts with ``#``. The Loop cell is empty when the table has no
    ``Loop`` or ``Milestone`` column. The first row of an id wins.
    """
    rows: list[tuple[str, str, str]] = []
    seen: set[str] = set()
    has_loop = False
    header: list[str] | None = None
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped.startswith("|"):
            header = None
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        if cells[0] == "#":
            header = [c.lower() for c in cells]
            has_loop = has_loop or "loop" in header or "milestone" in header
            continue
        if header is None or not re.fullmatch(r"AC\d+", cells[0]):
            continue
        loop_at = next((i for i, h in enumerate(header) if h in ("loop", "milestone")), None)
        crit_at = header.index("criterion") if "criterion" in header else 2
        loop = cells[loop_at] if loop_at is not None and loop_at < len(cells) else ""
        criterion = cells[crit_at] if crit_at < len(cells) else ""
        if cells[0] not in seen:
            seen.add(cells[0])
            rows.append((cells[0], loop, criterion))
    return rows, has_loop


def parse_criteria(text: str) -> dict[str, list[tuple[str, str]]]:
    """Acceptance criteria rows of SPEC-001 section 8, keyed by the text of the Loop or Milestone cell."""
    out: dict[str, list[tuple[str, str]]] = {}
    for ac, loop, criterion in _ac_rows(text)[0]:
        if loop:
            out.setdefault(loop, []).append((ac, criterion))
    return out


def criteria_for(mid: str, rows: dict[str, list[tuple[str, str]]]) -> list[tuple[str, str]]:
    """The criteria whose Loop cell names milestone ``mid``: ``M1`` itself, or ``1`` for ``M1`` or ``L1``."""
    out: list[tuple[str, str]] = []
    for key, items in rows.items():
        cell = key.strip()
        if cell.upper() == mid.upper() or (cell.isdigit() and mid[1:] == cell):
            out.extend(items)
    return out


def gate_criteria(gate_text: str, listed: dict[str, str]) -> list[tuple[str, str]]:
    """The criteria named by the ``AC`` ids in a gate task's title and ``gate`` field."""
    return [(ac, listed.get(ac, NOT_LISTED)) for ac in ac_ids(gate_text)]


def _status_file(root: Path) -> Path | None:
    def key(p: Path) -> tuple[str, str]:
        m = re.match(r"PROJECT_STATUS_(\d{2})(\d{2})(\d{4})(?:_(\d{4}))?\.md$", p.name)
        return (m.group(3) + m.group(1) + m.group(2), m.group(4) or "") if m else ("", "")

    files = [p for p in (root / "00_PROJECT_STATUS").glob("PROJECT_STATUS_*.md") if key(p)[0]]
    return max(files, key=key) if files else None


def parse_states(text: str) -> dict[str, str]:
    """State column of the status file's modules table, keyed by milestone id.

    Only tables whose header ends in a ``State`` column count, so the tracker's per-module
    count table (``Done | In progress | To do``) is skipped.
    """
    states: dict[str, str] = {}
    in_state_table = False
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped.startswith("|"):
            in_state_table = False
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        if len(cells) < 2:
            continue
        if cells[0].lower() in ("module", "milestone"):
            in_state_table = cells[-1].lower().startswith("state")
            continue
        if not in_state_table:
            continue
        m = re.match(r"^\**(M\d)\b", cells[0])
        if m and m.group(1) not in states:
            states[m.group(1)] = cells[-1].replace("**", "").strip()
    return states


def _header_row(text: str, field_name: str) -> str:
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 2 and cells[0].lower() == field_name.lower():
            return cells[1]
    return ""


def _trim_decision(text: str) -> str:
    """Keep the first clause of a Status cell; close a parenthesis the cut left open."""
    head = re.split(r"(?<=\))[.,;]|;\s|\.\s", text, maxsplit=1)[0].strip()
    if head.count("(") > head.count(")"):
        head += ")"
    return head


def _spec(path: Path, spec_id: str, task_ids: set[str], ms_ids: set[str], tasks: list[Task]) -> Spec:
    text = path.read_text(encoding="utf-8")
    heading = next((ln for ln in text.splitlines() if ln.startswith("# ")), f"# {spec_id}")
    title = re.sub(rf"^#\s*{spec_id}:\s*", "", heading).strip()
    decision = _header_row(text, "Status").replace("**", "").strip() or "not recorded"
    decision = _trim_decision(decision)
    changes = _header_row(text, "Changes")
    amends = tuple(sorted({f"SPEC-{n}" for n in _SPEC.findall(changes)} - {spec_id}))
    named = set(_TASK_ID.findall(text)) & task_ids
    named |= {t.id for t in tasks if spec_id in t.specs}
    mss = set(_MS_ID.findall(text)) & ms_ids
    return Spec(spec_id, title, decision, path.name, tuple(sorted(named)), tuple(sorted(mss)), amends, "")


def decision_specs(root: Path) -> list[tuple[str, Path]]:
    """Decision spec files (SPEC-002 onward); SPEC-000, SPEC-001 and the SPEC-NNN template are skipped."""
    out: list[tuple[str, Path]] = []
    for p in sorted((root / SPECS).glob("SPEC-*.md")):
        m = _SPEC_FILE.match(p.name)
        if m and m.group(1) not in (PROJECT_SPEC, BASELINE_SPEC):
            out.append((m.group(1), p))
    return out


def build_model(root: Path) -> Model:
    """Read the tracker, the specs and the newest status file under ``root``."""
    data = yaml.safe_load((root / TRACKER).read_text(encoding="utf-8")) or {}
    project, phases, tasks = parse_tracker(data)
    project_spec = next((p for p in (root / SPECS).glob(f"{PROJECT_SPEC}-*.md")), None)
    spec_text = project_spec.read_text(encoding="utf-8") if project_spec else ""
    ac_rows, has_loop = _ac_rows(spec_text)
    criteria = parse_criteria(spec_text)
    listed = {ac: criterion for ac, _, criterion in ac_rows}
    status_path = _status_file(root)
    states = parse_states(status_path.read_text(encoding="utf-8")) if status_path else {}
    decisions = root / DECISIONS
    signed: set[str] = set()
    if decisions.is_file():
        signed = set(_GATE_LINE.findall(decisions.read_text(encoding="utf-8")))

    # Phases with ``gates: []`` have no exit gate to sign off, so their colour comes from their tasks.
    gateless = {str(p["id"]) for p in data.get("phases") or [] if not p.get("gates")}

    milestones = []
    for mid, name in phases:
        work = [t for t in tasks if t.milestone == mid and not t.is_gate]
        gate_task = next((t for t in tasks if t.milestone == mid and t.is_gate), None)
        if mid in gateless and gate_task is None and work:
            status = rollup(t.status for t in work)
            n_done = sum(t.status == "done" for t in work)
            state = states.get(mid) or f"{n_done} of {len(work)} tasks done (no gate)"
        elif mid in states:
            state = states[mid]
            status = status_from_state(state)
        elif mid in signed or (gate_task and gate_task.status == "done"):
            state, status = "Signed off (gate task done)", "done"
            if mid in signed:
                state = "Signed off (decisions.md)"
        elif gate_task and gate_task.status == "progress":
            state, status = f"Gate {gate_task.id} {gate_task.tracker_status}", "progress"
        elif any(t.status != "todo" for t in work):
            n_done = sum(t.status == "done" for t in work)
            state, status = f"In progress: {n_done} of {len(work)} tasks done", "progress"
        else:
            state, status = "Not started", "todo"
        if has_loop:
            ms_criteria = criteria_for(mid, criteria)
        else:  # no Loop or Milestone column: the gate task names the criteria
            ms_criteria = gate_criteria(f"{gate_task.title} {gate_task.gate}", listed) if gate_task else []
        milestones.append(
            Milestone(
                mid,
                name,
                gate_task.title if gate_task else "",
                gate_task.id if gate_task else None,
                tuple(ms_criteria),
                state,
                status,
            )
        )
    # A limited milestone is signed off, so the next one is current.
    current = next((m.id for m in milestones if m.status not in ("done", "limited")), None)

    ms_status = {m.id: m.status for m in milestones}
    task_ids = {t.id for t in tasks}
    by_task = {t.id: t for t in tasks}
    raw = {sid: _spec(path, sid, task_ids, set(ms_status), tasks) for sid, path in decision_specs(root)}
    specs = []
    for spec in raw.values():
        linked = spec.tasks
        if not linked:  # an amending spec is carried out by the work of the spec it changes
            linked = tuple(sorted({t for a in spec.amends if a in raw for t in raw[a].tasks}))
        mss = set(spec.milestones) | {m for t in linked if (m := by_task[t].milestone)}
        if linked:
            status = rollup(by_task[t].status for t in linked)
        else:
            status = rollup(ms_status[m] for m in mss)
        specs.append(
            Spec(
                spec.id,
                spec.title,
                spec.decision,
                spec.file,
                linked,
                tuple(sorted(m for m in mss if m)),
                spec.amends,
                status,
            )
        )
    return Model(
        project=project,
        milestones=milestones,
        tasks=tasks,
        specs=specs,
        current=current,
        status_file=status_path.relative_to(root).as_posix() if status_path else None,
        head=_git_head(root),
    )


def _git_dir(root: Path) -> Path | None:
    """The repository folder: ``.git`` itself, or the folder a ``gitdir:`` pointer file names."""
    dot_git = root / ".git"
    if dot_git.is_dir():
        return dot_git
    if dot_git.is_file():
        text = dot_git.read_text(encoding="utf-8").strip()
        if text.startswith("gitdir:"):
            target = Path(text[len("gitdir:") :].strip())
            target = target if target.is_absolute() else root / target
            return target if target.is_dir() else None
    return None


def _read_ref(git: Path, ref: str) -> str | None:
    """The hash a ref names, from its loose file or from ``packed-refs`` (also in a shared folder)."""
    folders = [git]
    common = git / "commondir"
    if common.is_file():
        folders.append((git / common.read_text(encoding="utf-8").strip()).resolve())
    for folder in folders:
        loose = folder / ref
        if loose.is_file():
            return loose.read_text(encoding="utf-8").strip()
    for folder in folders:
        packed = folder / "packed-refs"
        if packed.is_file():
            for line in packed.read_text(encoding="utf-8").splitlines():
                value, _, name = line.partition(" ")
                if not line.startswith(("#", "^")) and name.strip() == ref:
                    return value
    return None


def _git_head(root: Path) -> str | None:
    """The short commit hash of ``HEAD``, read from files under ``.git``; None when it can't be read.

    Runs no program, so it works where ``git`` may not run. A ref that doesn't start with ``refs/``
    or climbs out of the repository is ignored.
    """
    try:
        git = _git_dir(root)
        if git is None:
            return None
        head = (git / "HEAD").read_text(encoding="utf-8").strip()
        if head.startswith("ref:"):
            ref = head[len("ref:") :].strip()
            if not ref.startswith("refs/") or ".." in ref.split("/"):
                return None
            head = _read_ref(git, ref) or ""
        return head[:7] if _HASH.match(head) else None
    except (OSError, ValueError):  # ValueError covers undecodable bytes
        return None


# ---------- rendering ----------


def _e(text: str) -> str:
    return html.escape(text, quote=True)


def _code(text: str) -> str:
    """Escape, then show `backtick` spans as <code>."""
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", _e(text))


def _pill(status: str) -> str:
    return f'<span class="pill s-{status}">{LABELS[status]}</span>'


def _chip(task: Task, link: bool = True) -> str:
    tip = _e(f"{task.title} ({LABELS[task.status]})")
    if not link:
        return f'<span class="chip s-{task.status}" title="{tip}">{_e(task.id)}</span>'
    return f'<a class="chip s-{task.status}" href="#{_e(task.id)}" title="{tip}">{_e(task.id)}</a>'


def _join(items: Iterable[str]) -> str:
    return _e(", ".join(items)) or "—"


def points_text(tasks: Iterable[Task]) -> str:
    """Points split as ``<done> done · <review> in review · <rest> to do, of <total> points``.

    Every task counts, gate tasks included. ``done`` and ``review`` are the raw tracker statuses;
    everything else (todo, in_progress, blocked) is "to do". Without any points the text is
    ``points not recorded``.
    """
    rows = list(tasks)
    total = sum(t.points for t in rows)
    if not total:
        return "points not recorded"
    # Same normalisation as status_from_tracker, so a card never contradicts its own task counts.
    done = sum(t.points for t in rows if t.tracker_status.strip().lower() == "done")
    review = sum(t.points for t in rows if t.tracker_status.strip().lower() == "review")
    return f"{done} done · {review} in review · {total - done - review} to do, of {total} points"


def _counts(tasks: Sequence[Task]) -> str:
    work = [t for t in tasks if not t.is_gate]
    n = {s: sum(t.status == s for t in work) for s in ("done", "progress", "todo")}
    total = sum(n.values())
    pct = round(100 * n["done"] / total) if total else 0
    segs = "".join(
        f'<span class="seg s-{s}" style="flex:{n[s]}"></span>' for s in ("done", "progress", "todo") if n[s]
    )
    return (
        f'<div class="bar" aria-hidden="true">{segs}</div>'
        f'<div class="counts">{n["done"]} completed · {n["progress"]} in progress · '
        f"{n['todo']} not completed · {pct}% of {total}</div>"
        f'<div class="counts">{points_text(tasks)}</div>'
    )


CSS = """
:root{--bg:#faf9f5;--card:#ffffff;--ink:#1f1e1d;--muted:#5f5d58;--line:#e3e0d6;
--done:#1e7b3c;--done-bg:#dcf2e3;--prog:#8a6100;--prog-bg:#fdf0c4;--todo:#b3261e;
--todo-bg:#fbe0dd;--sup:#6b6a66;--sup-bg:#ecebe6;--unl:#4b5c80;--unl-bg:#e3e8f3;--accent:#c96442;
--link:#b4452a}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#1c1b19;--card:#262522;
--ink:#ecebe6;--muted:#b0ada4;--line:#3a3934;--done:#7bd88f;--done-bg:#183a24;--prog:#f3c94f;
--prog-bg:#3d3214;--todo:#f28b82;--todo-bg:#45201d;--sup:#b0ada4;--sup-bg:#33322e;
--unl:#a9bbe6;--unl-bg:#252f45;--link:#fa8072}
}
:root[data-theme="dark"]{--bg:#1c1b19;--card:#262522;--ink:#ecebe6;--muted:#b0ada4;
--line:#3a3934;--done:#7bd88f;--done-bg:#183a24;--prog:#f3c94f;--prog-bg:#3d3214;
--todo:#f28b82;--todo-bg:#45201d;--sup:#b0ada4;--sup-bg:#33322e;--unl:#a9bbe6;--unl-bg:#252f45;
--link:#fa8072}
*{box-sizing:border-box}
a{color:var(--link);text-underline-offset:2px}
a:hover{text-decoration-thickness:2px}
body{margin:0;background:var(--bg);color:var(--ink);
font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{max-width:1240px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:1.6rem;margin:0 0 4px}
h2{font-size:1.2rem;margin:36px 0 10px;border-bottom:2px solid var(--accent);padding-bottom:4px}
h3{font-size:1rem;margin:0 0 4px}
.meta{color:var(--muted);font-size:.85rem}
code{font:.85em ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--sup-bg);
padding:0 3px;border-radius:3px}
.legend{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.pill,.chip{display:inline-block;border-radius:999px;padding:1px 9px;font-size:.78rem;
font-weight:600;white-space:nowrap;text-decoration:none;border:1px solid transparent}
.chip{border-radius:5px;padding:0 6px;margin:1px 2px}
.s-done{background:var(--done-bg);color:var(--done);border-color:var(--done)}
.s-progress{background:var(--prog-bg);color:var(--prog);border-color:var(--prog)}
.s-limited{background:var(--prog-bg);color:var(--prog);border-color:var(--prog);border-style:dashed}
.s-todo{background:var(--todo-bg);color:var(--todo);border-color:var(--todo)}
.s-unlinked{background:var(--unl-bg);color:var(--unl);border-color:var(--unl)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.card{background:var(--card);color:var(--ink);border:1px solid var(--line);
border-left:6px solid var(--line);border-radius:8px;padding:10px 12px}
.card.c-done{border-left-color:var(--done)}
.card.c-progress{border-left-color:var(--prog)}
.card.c-limited{border-left-color:var(--prog)}
.card.c-todo{border-left-color:var(--todo)}
.card .state{font-size:.8rem;color:var(--muted);margin:4px 0}
.bar{display:flex;height:7px;border-radius:4px;overflow:hidden;background:var(--line);
margin-top:6px}
.seg.s-done{background:var(--done)}
.seg.s-progress{background:var(--prog)}
.seg.s-limited{background:var(--prog)}
.seg.s-todo{background:var(--todo)}
.counts{font-size:.75rem;color:var(--muted);margin-top:3px}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:8px;background:var(--card)}
table{border-collapse:collapse;width:100%;font-size:.85rem}
th,td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
th{background:var(--sup-bg)}
td.cell{text-align:center;min-width:64px}
tr.gate td{background:var(--sup-bg)}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;}
.dot.s-done{background:var(--done)}
.dot.s-progress{background:var(--prog)}
.dot.s-limited{background:var(--prog)}
.dot.s-todo{background:var(--todo)}
details.ms{background:var(--card);border:1px solid var(--line);border-radius:8px;margin:8px 0}
details.ms>summary{cursor:pointer;padding:10px 12px}
.goal{padding:0 12px 8px}
.note{color:var(--muted);font-size:.78rem}
details.full>summary{cursor:pointer;color:var(--muted);font-size:.75rem}
.filter{margin:10px 0}
.filter input{width:100%;padding:6px 10px;border:1px solid var(--line);border-radius:6px;
background:var(--card);color:var(--ink)}
tr:target{outline:2px solid var(--accent)}
@media (max-width:640px){td,th{padding:5px}h1{font-size:1.3rem}
}
"""

JS = """
(function(){var box=document.getElementById('q');if(!box)return;
box.addEventListener('input',function(){var q=box.value.toLowerCase();
document.querySelectorAll('tr[data-row]').forEach(function(r){
r.style.display=r.textContent.toLowerCase().indexOf(q)>-1?'':'none';});
if(q)document.querySelectorAll('details.ms').forEach(function(d){d.open=true;});});})();
"""

INTRO = (
    '<p class="meta">Tasks: tracker <code>todo</code> and <code>blocked</code> red, '
    "<code>in_progress</code> and <code>review</code> yellow, <code>done</code> green (only "
    "with evidence). Milestones: the State column of the status file (signed off green, not "
    "started or closed as not passed red, anything else yellow), else the gate task and the decision log. Decision "
    "specs: rolled up from the tasks they name, else from the milestones they name.</p>"
)


def _header(model: Model) -> list[str]:
    if model.status_file:
        src = f"<code>{_e(model.status_file)}</code>"
    else:
        src = "the gate tasks and <code>decisions.md</code>"
    head = f" · HEAD <code>{_e(model.head)}</code>" if model.head else ""
    legend = "".join(_pill(s) for s in LABELS)
    return [
        f"<h1>{_e(model.project)}: Traceability Matrix</h1>",
        f'<p class="meta">Generated {_e(model.generated)}{head} by '
        f"<code>make traceability</code> from <code>{TRACKER}</code>, "
        f"<code>{SPECS}/</code> and {src}. Current milestone: "
        f"<strong>{_e(model.current or 'all signed off')}</strong>. Don't edit by hand; "
        "<code>/project-progress-sync</code> regenerates it.</p>",
        f'<div class="legend">{legend}</div>',
        INTRO,
    ]


def _cards(model: Model, by_ms: dict[str, list[Task]]) -> list[str]:
    out = ['<h2 id="milestones">Milestones</h2><div class="cards">']
    for m in model.milestones:
        cur = " (current)" if m.id == model.current else ""
        out.append(
            f'<div class="card c-{m.status}"><h3>{_e(m.id)} {_e(m.name)}{cur}</h3>'
            f'{_pill(m.status)}<div class="state">{_code(m.state)}</div>'
            f"{_counts(by_ms[m.id])}</div>"
        )
    out.append("</div>")
    return out


def _grid(model: Model, by_task: dict[str, Task]) -> list[str]:
    head = "".join(f"<th>{_e(m.id)}</th>" for m in model.milestones)
    out = [
        '<h2 id="grid">Decisions by Milestone</h2>',
        '<p class="meta">Each row is a decision spec. A cell shows the tasks the spec drives '
        "in that milestone, or a dot (in the milestone's colour) when the spec names the "
        "milestone without a task.</p>",
        f'<div class="scroll"><table><thead><tr><th>Spec</th><th>Status</th>{head}</tr></thead><tbody>',
    ]
    for s in model.specs:
        cells = []
        for m in model.milestones:
            chips = [by_task[t] for t in s.tasks if by_task[t].milestone == m.id]
            if chips:
                inner = "".join(_chip(t) for t in chips)
            elif m.id in s.milestones:
                inner = f'<span class="dot s-{m.status}" title="{LABELS[m.status]}"></span>'
            else:
                inner = ""
            cells.append(f'<td class="cell">{inner}</td>')
        out.append(
            f'<tr data-row><td><a href="#{s.id}">{s.id}</a> {_code(s.title)}</td>'
            f"<td>{_pill(s.status)}</td>{''.join(cells)}</tr>"
        )
    out.append("</tbody></table></div>")
    return out


def _register(model: Model, by_task: dict[str, Task]) -> list[str]:
    out = [
        '<h2 id="specs">Decision Specs</h2><div class="scroll"><table><thead>'
        "<tr><th>Spec</th><th>Decision</th><th>Decision status</th><th>Changes</th>"
        "<th>Milestones</th><th>Tasks</th><th>Implementation</th></tr></thead><tbody>"
    ]
    for s in model.specs:
        chips = "".join(_chip(by_task[t]) for t in s.tasks) or "—"
        out.append(
            f'<tr data-row id="{s.id}"><td><strong>{s.id}</strong></td>'
            f'<td>{_code(s.title)}<div class="note"><code>{SPECS}/{_e(s.file)}</code>'
            f"</div></td><td>{_e(s.decision)}</td><td>{_join(s.amends)}</td>"
            f"<td>{_join(s.milestones)}</td><td>{chips}</td><td>{_pill(s.status)}</td></tr>"
        )
    out.append("</tbody></table></div>")
    return out


def _task_row(t: Task) -> str:
    cls = ' class="gate"' if t.is_gate else ""
    label = ' <span class="note">(exit gate)</span>' if t.is_gate else ""
    return (
        f'<tr data-row id="{_e(t.id)}"{cls}><td>{_chip(t, link=False)}</td>'
        f"<td>{_code(t.title)}{label}"
        '<details class="full"><summary>Full entry</summary>'
        f'<div class="note">{_code(t.note)}</div></details></td>'
        f"<td>{_e(t.lane) or '—'}</td><td>{_e(t.priority) or '—'}</td>"
        f"<td>{_e(t.owner) or '—'}</td><td>{t.points or '—'}</td>"
        f"<td>{_join(t.depends_on)}</td><td>{_join(t.requirements)}</td>"
        f"<td>{_join(t.specs)}</td><td>{_pill(t.status)}</td></tr>"
    )


def _task_rows(model: Model, by_ms: dict[str, list[Task]]) -> list[str]:
    specs_by_ms: dict[str, list[str]] = {}
    for s in model.specs:
        for mid in s.milestones:
            specs_by_ms.setdefault(mid, []).append(s.id)
    out = [
        '<h2 id="tasks">Tasks by Milestone</h2>',
        '<div class="filter"><input id="q" type="search" aria-label="Filter" '
        'placeholder="Filter tasks and specs (for example T-009, AC4, SPEC-002, Harness)"></div>',
    ]
    for m in model.milestones:
        is_open = " open" if m.id == model.current else ""
        criteria = "; ".join(f"{ac}: {text}" for ac, text in m.criteria) or "none listed in SPEC-001 section 8"
        rows = sorted(by_ms[m.id], key=lambda t: t.is_gate)  # gate row last
        out.append(
            f'<details class="ms"{is_open}><summary><strong>{_e(m.id)} {_e(m.name)}</strong> '
            f'{_pill(m.status)} <span class="note">Specs: {_join(specs_by_ms.get(m.id, []))}'
            "</span></summary>"
            f'<div class="goal note"><strong>Exit gate:</strong> {_code(m.gate or "none")}<br>'
            f"<strong>Acceptance criteria:</strong> {_code(criteria)}</div>"
            "<table><thead><tr><th>Task</th><th>Title</th><th>Lane</th><th>Priority</th>"
            "<th>Owner</th><th>Points</th><th>Depends on</th><th>Criteria</th><th>Specs</th>"
            "<th>Status</th></tr></thead><tbody>"
        )
        out.extend(_task_row(t) for t in rows)
        out.append("</tbody></table></details>")
    return out


def render_html(model: Model) -> str:
    """Render the model as one self-contained HTML page."""
    by_ms: dict[str, list[Task]] = {m.id: [] for m in model.milestones}
    for t in model.tasks:
        if t.milestone in by_ms:
            by_ms[t.milestone].append(t)
    by_task = {t.id: t for t in model.tasks}
    out = [
        "<!DOCTYPE html>",
        '<html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>Traceability Matrix</title><style>{CSS}</style></head><body><main>",
    ]
    out += _header(model)
    out += _cards(model, by_ms)
    out += _grid(model, by_task)
    out += _register(model, by_task)
    out += _task_rows(model, by_ms)
    out.append(f"<script>{JS}</script></main></body></html>\n")
    return "\n".join(out)


def main(argv: Sequence[str] | None = None) -> int:
    """Write the page; return 0."""
    parser = argparse.ArgumentParser(description="Build the traceability matrix HTML.")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args(argv)
    root = args.root.resolve()
    out = args.out or root / DEFAULT_OUT
    model = build_model(root)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render_html(model), encoding="utf-8")
    n = {s: sum(t.status == s for t in model.tasks) for s in LABELS}
    print(
        f"wrote {out} | milestones {len(model.milestones)} | specs {len(model.specs)} | tasks "
        f"{n['done']} completed, {n['progress']} in progress, {n['todo']} not completed | "
        f"status from {model.status_file or 'gate tasks and decisions.md'}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
