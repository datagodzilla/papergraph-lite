"""Keep the record of a papergraph-lite-coach session in docs/PaperGraph-Lite-Coach_docs/.

Run from anywhere; paths are resolved from the project root (four folders above this script).

Usage:
    python3 -I coach_session.py start
        Create docs/PaperGraph-Lite-Coach_docs/<YYYY-MM-DD_HHMM>/ with figures/ and
        SESSION_LOG_<mmddyyyy>.md, and print the folder (relative to the project root).

    python3 -I coach_session.py save <session folder> --slug <slug> [--title <title>] --mode <mode>
                                     --asked <Max's request> --source <reply.md> [--late]
        Append the reply in <reply.md> to the session file for <slug> (NN_<slug>_<mmddyyyy>.md,
        created on first use, which needs --title), and add a row to the session log. --late marks a
        reply saved after its turn (a catch-up). Links are rewritten so they work from inside the
        session folder, local absolute paths become <local path>, and the reply's headings move one
        level down under the turn's own heading.

The repository is public: the script strips local paths, but the coach must still keep abstract text,
keys and private email addresses out of every reply it saves.
"""

from __future__ import annotations

import argparse
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
DOCS = Path("docs/PaperGraph-Lite-Coach_docs")
LINK = re.compile(r"(!?\[[^\]]*\]\()([^)\s]+)(\))")
# A local path stands on its own: not inside a URL or a longer path (no word, ":", "/", "." or "~" before it).
LOCAL_PATH = re.compile(r"(?<![\w:/.~-])(?:/Users|/private|/home|/var/folders|/tmp)/[^\s)\]`'\"<>|]*")
FENCE = re.compile(r"^\s*(```|~~~)")
KEEP_AS_IS = ("http://", "https://", "mailto:", "#", "../", "figures/")


def now() -> datetime:
    return datetime.now().astimezone()


def stamp(t: datetime) -> str:
    return t.strftime("%Y-%m-%d %H:%M %Z")


def rewrite(body: str, session_rel: str) -> str:
    """Make project-root links work from the session folder, and drop local absolute paths."""
    prefix = session_rel.rstrip("/") + "/"
    depth = "../" * len(Path(session_rel).parts)

    def fix(m: re.Match[str]) -> str:
        target = m.group(2)
        if target.startswith(prefix):
            target = target[len(prefix):]
        elif not target.startswith(KEEP_AS_IS) and not target.startswith("/"):
            target = depth + target
        return m.group(1) + target + m.group(3)

    def scrub(m: re.Match[str]) -> str:
        path = m.group(0)
        trailing = path[len(path.rstrip(".,;:")):]  # keep the sentence's own punctuation
        return "<local path>" + trailing

    return LOCAL_PATH.sub(scrub, LINK.sub(fix, body))


def demote(body: str) -> str:
    """Push the reply's headings one level down, so they sit under the turn's own `##` heading."""
    out, in_code = [], False
    for line in body.splitlines():
        if FENCE.match(line):
            in_code = not in_code
        elif not in_code and re.match(r"#{1,5} ", line):
            line = "#" + line
        out.append(line)
    return "\n".join(out)


def one_line(text: str) -> str:
    """Max's request for a table cell: one line, with pipes escaped."""
    return " ".join(text.split()).replace("|", "\\|")


def start() -> int:
    t = now()
    base = t.strftime("%Y-%m-%d_%H%M")
    rel, n = DOCS / base, 2
    while (ROOT / rel).exists():  # two sessions in one minute each get their own folder
        rel, n = DOCS / f"{base}-{n}", n + 1
    folder = ROOT / rel
    (folder / "figures").mkdir(parents=True)
    log = folder / f"SESSION_LOG_{t.strftime('%m%d%Y')}.md"
    log.write_text(
        f"# PaperGraph Lite Coach Session, {t.strftime('%Y-%m-%d %H:%M')}\n"
        f"*Created: {stamp(t)}*\n\n"
        "Each coach reply of this session, saved as it was shown. Figures are in `figures/`.\n\n"
        "| # | Saved | Mode | Max asked | File |\n| --- | --- | --- | --- | --- |\n"
    )
    print(rel.as_posix())
    return 0


def save(args: argparse.Namespace) -> int:
    rel = Path(args.session)
    folder = ROOT / rel
    logs = sorted(folder.glob("SESSION_LOG_*.md"))
    if not logs:
        print(f"no session log in {rel}; run `start` first", file=sys.stderr)
        return 1
    slug = re.sub(r"[^a-z0-9-]+", "-", args.slug.lower()).strip("-")
    t = now()
    existing = sorted(folder.glob(f"[0-9][0-9]_{slug}_*.md"))
    if existing:
        path = existing[0]
    else:
        if not args.title:
            print(f"--title is needed for a new topic file ({slug})", file=sys.stderr)
            return 1
        n = len(list(folder.glob("[0-9][0-9]_*.md"))) + 1
        path = folder / f"{n:02d}_{slug}_{t.strftime('%m%d%Y')}.md"
        path.write_text(f"# {args.title}\n*Created: {stamp(t)}*\n")
    body = demote(rewrite(Path(args.source).read_text(), rel.as_posix()))
    late = " (saved late)" if args.late else ""
    asked = one_line(args.asked)
    with path.open("a") as f:
        f.write(
            f'\n---\n\n## Max asked: "{asked}"\n\n*{args.mode}. Saved: {stamp(t)}{late}*\n\n{body.rstrip()}\n'
        )
    rows = sum(1 for line in logs[0].read_text().splitlines() if re.match(r"\| \d+ \|", line))
    with logs[0].open("a") as f:
        f.write(f"| {rows + 1} | {stamp(t)}{late} | {args.mode} | {asked} | [{path.name}]({path.name}) |\n")
    print((rel / path.name).as_posix())
    return 0


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("start")
    s = sub.add_parser("save")
    s.add_argument("session")
    s.add_argument("--slug", required=True)
    s.add_argument("--title", help="heading of a new topic file; ignored when the file exists")
    s.add_argument("--mode", required=True)
    s.add_argument("--asked", required=True)
    s.add_argument("--source", required=True)
    s.add_argument("--late", action="store_true")
    args = p.parse_args(argv)
    return start() if args.cmd == "start" else save(args)


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
