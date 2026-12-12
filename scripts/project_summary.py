"""Build the project summary hub: one plain-language page with a tab for every progress record.

Tabs:

* **Overview**: the bottom line, milestone colours (red not completed, yellow in progress,
  green completed), what the project is for and what happens next, from the newest
  ``00_PROJECT_STATUS/PROJECT_STATUS_*.md`` and the traceability model.
* **Traceability matrix** and **Project tracker**: the generated HTML pages
  (``TRACEABILITY_MATRIX.html``, ``00_PROJECT_TRACKER/dashboard.html``) in frames, loaded when
  the tab is first opened.
* **Architecture**: the highest-numbered ``docs/architecture/figures/fig-<n>-architecture*.html``
  diagram in a frame, with a link to the newest ``docs/architecture/ARCHITECTURE_DESIGN_SPEC_*.md``.
  Optional: a project without them shows a note, and ``--check`` doesn't ask for them.
* **Project status**, **Project documentation**, **ETL documentation**: the newest Markdown
  records rendered in place, with image paths and in-page links fixed for the hub's folder.
  A project with no ``00_ETL`` log shows a "not found" note in that tab.
* **Build workflow**: ``00_PROJECT_STATUS/workflow/PROJECT_WORKFLOW.html`` in a frame if it
  exists, or a note. Nothing here builds that page; ``--check`` lists it as missing until it exists.
* **Lessons learnt**: the newest non-technical and semi-technical lessons documents from
  ``00_LOGS/LESSONS/``, or a note until a pair exists.

Reads, never writes, the records, and starts no program. Run with ``make summary`` (it
regenerates the matrix first). ``--check`` reports missing tab sources and writes nothing.
"""

from __future__ import annotations

import argparse
import html
import os
import re
import sys
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from markdown_it import MarkdownIt
from markdown_it.token import Token

sys.path.insert(0, str(Path(__file__).resolve().parent))
import traceability_matrix as tm  # noqa: E402

DEFAULT_OUT = "00_PROJECT_STATUS/PROJECT_SUMMARY.html"
MATRIX = "00_PROJECT_STATUS/TRACEABILITY_MATRIX.html"
WORKFLOW = "00_PROJECT_STATUS/workflow/PROJECT_WORKFLOW.html"
LESSONS = "00_LOGS/LESSONS"
ARCHITECTURE = "docs/architecture"

TABS = (
    ("overview", "Overview"),
    ("traceability", "Traceability matrix"),
    ("architecture", "Architecture"),
    ("status", "Project status"),
    ("documentation", "Project documentation"),
    ("tracker", "Project tracker"),
    ("etl", "ETL documentation"),
    ("workflow", "Build workflow"),
    ("lessons", "Lessons learnt"),
)

_EXTERNAL = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|/|#)", re.I)
_DATED = re.compile(r"_(\d{2})(\d{2})(\d{4})(?:_(\d{4}))?\.md$")
_ARCH_FIG = re.compile(r"^fig-(\d+)-architecture[\w-]*\.html$")


@dataclass(frozen=True)
class Sources:
    """The newest file of each progress record, or None when the project has none."""

    status: Path | None
    documentation: Path | None
    etl_log: Path | None
    etl_guide: Path | None
    tracker: Path | None
    matrix: Path
    workflow: Path | None
    lessons_nontechnical: Path | None = None
    lessons_semitechnical: Path | None = None
    architecture: Path | None = None
    architecture_spec: Path | None = None


def _newest(folder: Path, prefix: str) -> Path | None:
    def key(p: Path) -> tuple[str, str]:
        m = _DATED.search(p.name)
        return (m.group(3) + m.group(1) + m.group(2), m.group(4) or "") if m else ("", "")

    files = [p for p in folder.glob(f"{prefix}_*.md") if key(p)[0]] if folder.is_dir() else []
    return max(files, key=key) if files else None


def _architecture_diagram(folder: Path) -> Path | None:
    """The highest-numbered ``fig-<n>-architecture*.html`` in ``folder``, or None."""
    figs = [(int(m.group(1)), p) for p in folder.glob("fig-*.html") if (m := _ARCH_FIG.match(p.name))]
    return max(figs)[1] if figs else None


def find_sources(root: Path) -> Sources:
    """Locate the records under ``root``."""
    dashboard = root / "00_PROJECT_TRACKER" / "dashboard.html"
    workflow = root / WORKFLOW
    lessons = root / LESSONS
    return Sources(
        status=_newest(root / "00_PROJECT_STATUS", "PROJECT_STATUS"),
        documentation=_newest(root / "00_DOCUMENTS", "PROJECT_DOCUMENTATION"),
        etl_log=_newest(root / "00_ETL", "ETL_INSTALLATION_LOG"),
        etl_guide=_newest(root / "00_ETL", "ETL_ARCHITECTURE_GUIDE"),
        tracker=dashboard if dashboard.is_file() else None,
        matrix=root / MATRIX,
        workflow=workflow if workflow.is_file() else None,
        lessons_nontechnical=_newest(lessons, "LESSONS_LEARNT_NONTECHNICAL"),
        lessons_semitechnical=_newest(lessons, "LESSONS_LEARNT_SEMITECHNICAL"),
        architecture=_architecture_diagram(root / ARCHITECTURE / "figures"),
        architecture_spec=_newest(root / ARCHITECTURE, "ARCHITECTURE_DESIGN_SPEC"),
    )


def sections(text: str) -> dict[str, str]:
    """Split Markdown into ``## `` sections: {heading: body}."""
    out: dict[str, str] = {}
    current: str | None = None
    lines: list[str] = []
    for line in text.splitlines():
        m = re.match(r"^## (.+?)\s*$", line)
        if m:
            if current is not None:
                out[current] = "\n".join(lines).strip()
            current, lines = m.group(1), []
        elif current is not None:
            lines.append(line)
    if current is not None:
        out[current] = "\n".join(lines).strip()
    return out


# ---------- Markdown ----------


def _md() -> MarkdownIt:
    return MarkdownIt("commonmark", {"html": False}).enable(["table", "strikethrough"])


def _slug(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text.lower()).strip()
    return re.sub(r"\s+", "-", text)


def _relink(url: str, doc_dir: Path, out_dir: Path) -> str:
    if not url or _EXTERNAL.match(url):
        return url
    path, sep, frag = url.partition("#")
    new = Path(os.path.relpath(doc_dir / path, out_dir)).as_posix()
    return new + sep + frag


def render_markdown(path: Path, out_dir: Path, prefix: str) -> str:
    """Render one record; scope its heading ids and anchors with ``prefix``."""
    md = _md()
    tokens = md.parse(path.read_text(encoding="utf-8"))
    seen: dict[str, int] = {}
    for i, tok in enumerate(tokens):
        if tok.type == "heading_open" and i + 1 < len(tokens):
            base = _slug(tokens[i + 1].content) or "section"
            n = seen.get(base, 0)
            seen[base] = n + 1
            tok.attrSet("id", f"{prefix}-{base}" + (f"-{n}" if n else ""))
        for child in tok.children or []:
            _fix_child(child, path.parent, out_dir, prefix)
    return str(md.renderer.render(tokens, md.options, {}))


def _fix_child(tok: Token, doc_dir: Path, out_dir: Path, prefix: str) -> None:
    if tok.type == "image":
        tok.attrSet("src", _relink(str(tok.attrGet("src") or ""), doc_dir, out_dir))
    elif tok.type == "link_open":
        href = str(tok.attrGet("href") or "")
        if href.startswith("#") and len(href) > 1:
            tok.attrSet("href", f"#{prefix}-{href[1:]}")
        else:
            tok.attrSet("href", _relink(href, doc_dir, out_dir))


# ---------- page parts ----------


def _e(text: str) -> str:
    return html.escape(text, quote=True)


def _rel(path: Path, out_dir: Path) -> str:
    return Path(os.path.relpath(path, out_dir)).as_posix()


def _missing(what: str) -> str:
    return f'<p class="missing">Not found: {_e(what)}. The next progress sync will add it.</p>'


def _source_note(path: Path, out_dir: Path, root: Path) -> str:
    rel = _rel(path, out_dir)
    shown = path.relative_to(root).as_posix() if path.is_relative_to(root) else path.name
    return (
        f'<p class="meta">Source: <a href="{_e(rel)}" target="_blank" rel="noopener">'
        f"<code>{_e(shown)}</code></a></p>"
    )


def _frame(path: Path | None, out_dir: Path, title: str, what: str) -> str:
    if path is None or not path.is_file():
        return _missing(what)
    rel = _e(_rel(path, out_dir))
    return (
        f'<p class="meta"><a href="{rel}" target="_blank" rel="noopener">Open {_e(title)} '
        "in a new tab</a></p>"
        f'<iframe title="{_e(title)}" data-src="{rel}"></iframe>'
    )


def _doc(path: Path | None, out_dir: Path, root: Path, prefix: str, what: str) -> str:
    if path is None:
        return _missing(what)
    return (
        _source_note(path, out_dir, root)
        + f'<article class="doc">{render_markdown(path, out_dir, prefix)}</article>'
    )


def _bottom_line(status_sections: dict[str, str]) -> str:
    body = status_sections.get("Status", "")
    paras = [p.strip() for p in re.split(r"\n\s*\n", body) if p.strip()]
    line = next((p for p in paras if p.startswith("**Bottom line:**")), paras[0] if paras else "")
    line = line.replace("**Bottom line:**", "").strip()
    return _md().renderInline(line) if line else "No status recorded yet."


def _bullets(body: str) -> list[str]:
    items = re.findall(r"^(?:[-*]|\d+\.)\s+(.*(?:\n(?![-*]\s|\d+\.\s).+)*)", body, re.M)
    return [" ".join(i.split()) for i in items]


def _purpose(status_sections: dict[str, str]) -> list[str]:
    items = _bullets(status_sections.get("What the Project Is For", ""))
    keep = ("End goal", "Why it matters", "Who uses the result")
    chosen = [i for i in items if any(i.startswith(f"**{k}") for k in keep)] or items[:2]
    return [_md().renderInline(i) for i in chosen]


def _next_steps(status_sections: dict[str, str]) -> list[str]:
    out = []
    for item in _bullets(status_sections.get("Next Steps", ""))[:6]:
        m = re.match(r"\*\*(.+?)\*\*", item)
        lead = (m.group(1) if m else item).rstrip(":.,; ")
        out.append(_md().renderInline(lead))
    return out


def _overview(model: tm.Model, status_sections: dict[str, str]) -> str:
    by_ms: dict[str, list[tm.Task]] = {m.id: [] for m in model.milestones}
    for t in model.tasks:
        if t.milestone in by_ms:
            by_ms[t.milestone].append(t)
    done = sum(m.status == "done" for m in model.milestones)
    cur = next((m for m in model.milestones if m.id == model.current), None)
    cur_text = f"{cur.id} {cur.name}" if cur else (model.current or "all signed off")
    work = [t for t in model.tasks if not t.is_gate]
    n = {s: sum(t.status == s for t in work) for s in ("done", "progress", "todo")}
    legend = "".join(tm._pill(s) for s in ("done", "progress", "todo"))
    cards = []
    for m in model.milestones:
        here = ' <span class="here">we are here</span>' if m.id == model.current else ""
        cards.append(
            f'<div class="card c-{m.status}"><h3>{_e(m.id)} {_e(m.name)}{here}</h3>'
            f'{tm._pill(m.status)}<div class="state">{tm._code(m.state)}</div>'
            f"{tm._counts(by_ms[m.id])}</div>"
        )
    purpose = "".join(f"<li>{p}</li>" for p in _purpose(status_sections))
    steps = "".join(f"<li>{s}</li>" for s in _next_steps(status_sections))
    return (
        f'<div class="bottom"><h2>Where we are</h2><p>{_bottom_line(status_sections)}</p></div>'
        '<div class="kpis">'
        f'<div class="kpi"><b>{done} of {len(model.milestones)}</b>milestones completed</div>'
        f'<div class="kpi"><b>{_e(cur_text)}</b>current milestone</div>'
        f'<div class="kpi"><b>{n["done"]} · {n["progress"]} · {n["todo"]}</b>'
        "tasks in the whole project: completed · in progress · not completed (gates not counted)</div>"
        f'<div class="kpi"><b>{tm.points_text(model.tasks)}</b>in the whole project</div></div>'
        '<h2>Milestones</h2><p class="meta">Green means finished and signed off, yellow means '
        "work is under way, red means not started yet. A task turns green only with recorded "
        f'evidence.</p><div class="legend">{legend}</div>'
        f'<div class="cards">{"".join(cards)}</div>'
        f"<h2>What the project is for</h2><ul>{purpose or '<li>Not recorded.</li>'}</ul>"
        f"<h2>What happens next</h2><ol>{steps or '<li>Not recorded.</li>'}</ol>"
        '<p class="meta">The other tabs hold the full records behind this page.</p>'
    )


CSS = """
.tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:2px solid var(--line);margin:18px 0 0;
position:sticky;top:0;background:var(--bg);z-index:2;padding-top:6px}
.tabs button{font:inherit;font-size:.9rem;border:1px solid var(--line);border-bottom:none;
background:var(--card);color:var(--muted);padding:7px 12px;border-radius:8px 8px 0 0;
cursor:pointer}
.tabs button[aria-selected="true"]{color:var(--link);font-weight:600;
box-shadow:inset 0 3px 0 var(--link)}
section[role="tabpanel"]{padding-top:6px}
iframe{width:100%;height:calc(100vh - 170px);min-height:480px;border:1px solid var(--line);
border-radius:8px;background:var(--card)}
.bottom{background:var(--card);border:1px solid var(--line);border-left:6px solid var(--accent);
border-radius:8px;padding:4px 16px 8px;margin-top:14px}
.bottom h2{border:none;margin:10px 0 0}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;
color:var(--muted);font-size:.85rem}
.kpi b{display:block;color:var(--ink);font-size:1.25rem}
.here{font-size:.7rem;font-weight:600;color:var(--accent);text-transform:uppercase;
letter-spacing:.04em}
.missing{background:var(--todo-bg);color:var(--todo);border-radius:8px;padding:10px 12px}
.doc{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 20px 20px;
overflow-wrap:anywhere}
.doc img{max-width:100%;height:auto}
.doc table{display:block;overflow-x:auto}
.doc pre{overflow-x:auto;background:var(--sup-bg);padding:10px;border-radius:6px}
.doc pre code{background:none;padding:0}
.doc h1{margin-top:14px}
.subnav{display:flex;gap:10px;margin:8px 0}
.doc a,.subnav a,.kpis a{color:var(--link)}
.doc a:visited{color:var(--link);opacity:.85}
"""

JS = """
(function(){var tabs=[].slice.call(document.querySelectorAll('[role="tab"]'));
function show(id,push){var found=false;tabs.forEach(function(t){
var on=t.getAttribute('aria-controls')==='tab-'+id;if(on)found=true;
t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;
var p=document.getElementById(t.getAttribute('aria-controls'));p.hidden=!on;
if(on){p.querySelectorAll('iframe[data-src]').forEach(function(f){
if(!f.getAttribute('src'))f.setAttribute('src',f.getAttribute('data-src'));});
}
});
if(!found&&id!=='overview')return show('overview',false);
if(push&&history.replaceState)history.replaceState(null,'','#'+id);}
tabs.forEach(function(t,i){t.addEventListener('click',function(){
show(t.getAttribute('aria-controls').slice(4),true);});
t.addEventListener('keydown',function(ev){var d=ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0;
if(!d)return;var n=tabs[(i+d+tabs.length)%tabs.length];n.focus();n.click();});});
var h=(location.hash||'').slice(1);var panel=null;
if(h){var el=document.getElementById(h);if(el){panel=el.closest('[role="tabpanel"]');}
}
if(panel){show(panel.id.slice(4),false);if(el!==panel)el.scrollIntoView();}else{show(h||'overview',false);}
document.addEventListener('click',function(ev){var a=ev.target.closest('a[href^="#"]');if(!a)return;
var t=document.getElementById(a.getAttribute('href').slice(1));if(!t)return;
var p=t.closest('[role="tabpanel"]');if(p&&p.hidden)show(p.id.slice(4),false);});})();
"""


def render(root: Path, out: Path) -> str:
    """Render the hub page that will be written to ``out``."""
    root = root.resolve()
    out_dir = out.resolve().parent
    src = find_sources(root)
    model = tm.build_model(root)
    status_text = src.status.read_text(encoding="utf-8") if src.status else ""
    status_sections = sections(status_text)
    title_line = next((ln for ln in status_text.splitlines() if ln.startswith("# ")), "")
    project = title_line[2:].split(":")[0].strip() or model.project

    etl_parts = []
    if src.etl_log or src.etl_guide:
        etl_parts.append(
            '<div class="subnav"><a href="#etl-log">Installation log</a>'
            '<a href="#etl-guide">Architecture guide</a></div>'
        )
    etl_parts.append(
        '<div id="etl-log">'
        + _doc(src.etl_log, out_dir, root, "log", "ETL installation log (00_ETL)")
        + '</div><div id="etl-guide">'
        + _doc(src.etl_guide, out_dir, root, "guide", "ETL architecture guide (00_ETL)")
        + "</div>"
    )
    lessons_parts = []
    if src.lessons_nontechnical or src.lessons_semitechnical:
        lessons_parts.append(
            '<div class="subnav"><a href="#lessons-plain">Non-technical</a>'
            '<a href="#lessons-semi">Semi-technical</a></div>'
        )
    lessons_what = "lessons learnt, {}-technical (00_LOGS/LESSONS)"
    lessons_parts.append(
        '<div id="lessons-plain">'
        + _doc(src.lessons_nontechnical, out_dir, root, "lessons-plain", lessons_what.format("non"))
        + '</div><div id="lessons-semi">'
        + _doc(src.lessons_semitechnical, out_dir, root, "lessons-semi", lessons_what.format("semi"))
        + "</div>"
    )
    panels = {
        "overview": _overview(model, status_sections),
        "traceability": _frame(src.matrix, out_dir, "Traceability matrix", "the matrix (make traceability)"),
        "architecture": (_source_note(src.architecture_spec, out_dir, root) if src.architecture_spec else "")
        + _frame(
            src.architecture,
            out_dir,
            "Architecture diagram",
            "the architecture diagram (docs/architecture/figures/fig-<n>-architecture*.html, /archify)",
        ),
        "status": _doc(src.status, out_dir, root, "status", "project status (00_PROJECT_STATUS)"),
        "documentation": _doc(
            src.documentation, out_dir, root, "doc", "project documentation (00_DOCUMENTS)"
        ),
        "tracker": _frame(src.tracker, out_dir, "Project tracker", "tracker dashboard (00_PROJECT_TRACKER)"),
        "etl": "".join(etl_parts),
        "workflow": _frame(
            src.workflow,
            out_dir,
            "Build workflow",
            "the build workflow diagram (00_PROJECT_STATUS/workflow)",
        ),
        "lessons": "".join(lessons_parts),
    }
    status_name = src.status.name if src.status else "no status file"
    head = f" · HEAD <code>{_e(model.head)}</code>" if model.head else ""
    buttons = "".join(
        f'<button role="tab" id="btn-{k}" aria-controls="tab-{k}" '
        f'aria-selected="{"true" if k == "overview" else "false"}">{_e(label)}</button>'
        for k, label in TABS
    )
    bodies = "".join(
        f'<section role="tabpanel" id="tab-{k}" aria-labelledby="btn-{k}"'
        f"{'' if k == 'overview' else ' hidden'}>{panels[k]}</section>"
        for k, _ in TABS
    )
    return "\n".join(
        [
            "<!DOCTYPE html>",
            '<html lang="en"><head><meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            f"<title>Project Summary</title><style>{tm.CSS}{CSS}</style></head><body><main>",
            f"<h1>{_e(project)}: Project Summary</h1>",
            f'<p class="meta">Generated {_e(model.generated)}{head} from '
            f"<code>{_e(status_name)}</code> and the other progress records by "
            "<code>make summary</code>. Don't edit by hand; run it again to refresh.</p>",
            f'<nav class="tabs" role="tablist" aria-label="Records">{buttons}</nav>',
            bodies,
            f"<script>{JS}</script></main></body></html>\n",
        ]
    )


_LESSON_STATUS = re.compile(r"^status:\s*(resolved|workaround)\s*$", re.M)


def _has_lessons_to_tell(root: Path) -> bool:
    """Whether the issue log holds a resolved or workaround issue, so a lessons pair is due."""
    logs = root / "00_LOGS"
    return any(_LESSON_STATUS.search(p.read_text(encoding="utf-8")) for p in logs.glob("ISSUE-*.md"))


def check(root: Path) -> list[str]:
    """Problems with the hub's tab sources: one line each, empty when every required tab has its source.

    Required: status, documentation, ETL log, tracker, matrix and the build workflow page; the lessons
    pair once the issue log has a lesson to tell. The architecture guide is optional. Writes nothing.
    """
    src = find_sources(root)
    problems = [
        f"{name} missing: {where}"
        for name, found, where in (
            ("status", src.status, "00_PROJECT_STATUS/PROJECT_STATUS_*.md"),
            ("documentation", src.documentation, "00_DOCUMENTS/PROJECT_DOCUMENTATION_*.md"),
            ("etl log", src.etl_log, "00_ETL/ETL_INSTALLATION_LOG_*.md"),
            ("tracker", src.tracker, "00_PROJECT_TRACKER/dashboard.html"),
            ("matrix", src.matrix if src.matrix.is_file() else None, MATRIX),
            ("workflow", src.workflow, WORKFLOW),
        )
        if found is None
    ]
    if _has_lessons_to_tell(root) and not (src.lessons_nontechnical and src.lessons_semitechnical):
        problems.append(f"lessons missing: {LESSONS}/LESSONS_LEARNT_*.md")
    return problems


def main(argv: Sequence[str] | None = None) -> int:
    """Write the page and return 0; with ``--check``, write nothing and return 1 on any problem."""
    parser = argparse.ArgumentParser(description="Build the project summary hub HTML.")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--check", action="store_true", help="report missing tab sources only")
    args = parser.parse_args(argv)
    root = args.root.resolve()
    if args.check:
        problems = check(root)
        for line in problems:
            print(f"hub check: {line}")
        print(f"hub check: {'FAIL' if problems else 'OK'} ({len(problems)} problem(s))")
        return 1 if problems else 0
    out = args.out or root / DEFAULT_OUT
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render(root, out), encoding="utf-8")
    src = find_sources(root)
    found = {
        "status": src.status,
        "documentation": src.documentation,
        "etl log": src.etl_log,
        "etl guide": src.etl_guide,
        "tracker": src.tracker,
        "matrix": src.matrix if src.matrix.is_file() else None,
        "workflow": src.workflow,
        "lessons": src.lessons_nontechnical,
        "architecture": src.architecture,
    }
    parts = " | ".join(f"{k} {v.name if v else 'MISSING'}" for k, v in found.items())
    print(f"wrote {out} | {parts}")
    problems = check(root)
    print(f"hub check: {'OK' if not problems else 'FAIL: ' + '; '.join(problems)}")  # the page is written either way
    return 0


if __name__ == "__main__":
    sys.exit(main())
