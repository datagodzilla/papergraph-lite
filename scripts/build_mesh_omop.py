"""Build the MeSH-to-OMOP file: MeSH descriptor codes mapped to standard OMOP concept_id values.

SPEC-001 R11 and AC16, SPEC-025 D10, SPEC-026 (the file stays local). Max runs it from the repository root:

    make omop-file PY=.venv/bin/python

which reads ``vocabulary.concept``, ``vocabulary.concept_relationship`` and ``vocabulary.vocabulary`` in
``ohdsi_learning`` as ``omop_agent_ro`` over the Unix socket (no password), writes ``data/local/mesh_omop.json``
(gitignored, never published) and prints aggregate counts only. The file holds whole-number IDs and no concept names;
a code absent from ``map`` is unmapped.

Options: ``--out PATH``, ``--exclude-vocabulary VOCAB`` (repeatable), ``--dsn DSN`` (default: ``OHDSI_DB_URL`` if set,
else the libpq ``PG*`` environment). ``click`` and ``psycopg`` (``requirements-omop.txt``) are imported only by the
command line, so the tests need neither.
"""

from __future__ import annotations

import json
import os
import re
from collections import Counter
from collections.abc import Mapping, Sequence
from datetime import date
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
LOCAL_DIR = REPO_ROOT / "data" / "local"
# Anchored to the repository root, so the default doesn't depend on the current directory (SPEC-026 D1).
DEFAULT_OUT = LOCAL_DIR / "mesh_omop.json"

#: SPEC-026 D4: the exact attribution, filled with the versions read from the vocabulary table.
ATTRIBUTION = (
    "MeSH descriptor codes courtesy of the U.S. National Library of Medicine (NLM), MeSH {mesh_version}."
    " Concept IDs from the OHDSI Standardized Vocabularies, Athena release {vocabulary_version}."
    " Neither NLM nor OHDSI endorses this file. The data may not be current."
)

DESCRIPTOR = re.compile(r"^D\d+$")

# One query, with vocabulary-qualified names and no parameters, so it runs unchanged on Postgres and on the SQLite
# test database. A row counts only when both concepts are valid, the relationship is a valid "Maps to", and the target
# exists as a standard concept (so a target missing from the concept table drops out: SPEC-026 D5).
MAPPING_SQL = """
SELECT c1.concept_code, c2.concept_id, c2.vocabulary_id
FROM vocabulary.concept AS c1
JOIN vocabulary.concept_relationship AS cr ON cr.concept_id_1 = c1.concept_id
JOIN vocabulary.concept AS c2 ON c2.concept_id = cr.concept_id_2
WHERE c1.vocabulary_id = 'MeSH'
  AND c1.invalid_reason IS NULL
  AND c1.concept_code LIKE 'D%'
  AND cr.relationship_id = 'Maps to'
  AND cr.invalid_reason IS NULL
  AND c2.standard_concept = 'S'
  AND c2.invalid_reason IS NULL
"""

DESCRIPTOR_SQL = """
SELECT c.concept_code
FROM vocabulary.concept AS c
WHERE c.vocabulary_id = 'MeSH' AND c.invalid_reason IS NULL AND c.concept_code LIKE 'D%'
"""

VERSION_SQL = """
SELECT v.vocabulary_id, v.vocabulary_version
FROM vocabulary.vocabulary AS v
WHERE v.vocabulary_id IN ('MeSH', 'None')
"""


def _rows(conn: Any, sql: str) -> list[tuple[Any, ...]]:
    """Run a query on a DB-API connection (sqlite3 or psycopg) and return every row."""
    cur = conn.cursor()
    try:
        cur.execute(sql)
        return list(cur.fetchall())
    finally:
        cur.close()


def fetch_mapping_rows(
    conn: Any, exclude_vocabularies: Sequence[str] = ()
) -> list[tuple[str, int, str]]:
    """Valid (MeSH descriptor code, standard target concept_id, target vocabulary) rows, excluded vocabularies dropped.

    LIKE is case-insensitive on SQLite, so the descriptor pattern is re-checked here.
    """
    excluded = set(exclude_vocabularies)
    return [
        (str(code), int(target), str(vocab))
        for code, target, vocab in _rows(conn, MAPPING_SQL)
        if DESCRIPTOR.match(str(code)) and vocab not in excluded
    ]


def fetch_mappings(
    conn: Any, exclude_vocabularies: Sequence[str] = ()
) -> dict[str, list[int]]:
    """MeSH descriptor code -> sorted, unique standard concept_id values. Codes with no valid target are absent."""
    targets: dict[str, set[int]] = {}
    for code, target, _vocab in fetch_mapping_rows(conn, exclude_vocabularies):
        targets.setdefault(code, set()).add(target)
    return {code: sorted(ids) for code, ids in sorted(targets.items())}


def fetch_versions(conn: Any) -> dict[str, str]:
    """{"mesh": MeSH's vocabulary_version, "vocabulary": the release version}, from ``vocabulary.vocabulary``.

    Raises:
        ValueError: a version row is missing or blank; versions are never guessed.
    """
    found = {vid: (ver or "").strip() for vid, ver in _rows(conn, VERSION_SQL)}
    out = {"mesh": found.get("MeSH", ""), "vocabulary": found.get("None", "")}
    if not out["mesh"]:
        raise ValueError("no MeSH row with a version in vocabulary.vocabulary")
    if not out["vocabulary"]:
        raise ValueError(
            "no 'None' row (the vocabulary release) with a version in vocabulary.vocabulary"
        )
    return out


def count_descriptors(conn: Any) -> int:
    """How many valid MeSH concepts have a descriptor code (D followed by digits)."""
    return sum(
        1 for (code,) in _rows(conn, DESCRIPTOR_SQL) if DESCRIPTOR.match(str(code))
    )


def build_file(
    mappings: Mapping[str, list[int]], versions: Mapping[str, str], built_on: str
) -> dict[str, Any]:
    """The file: ``{"meta": {...}, "map": {code: [ids]}}``, codes sorted, attribution filled (SPEC-026 D4)."""
    return {
        "meta": {
            "mesh_version": versions["mesh"],
            "vocabulary_version": versions["vocabulary"],
            "built_on": built_on,
            "attribution": ATTRIBUTION.format(
                mesh_version=versions["mesh"], vocabulary_version=versions["vocabulary"]
            ),
        },
        "map": {code: sorted(set(ids)) for code, ids in sorted(mappings.items())},
    }


def _keys(x: Any) -> list[str]:
    if isinstance(x, Mapping):
        return [str(k) for k in x] + [k for v in x.values() for k in _keys(v)]
    if isinstance(x, list):
        return [k for v in x for k in _keys(v)]
    return []


def validate_file(doc: Mapping[str, Any]) -> None:
    """Check the AC16 rules before the file is written.

    Raises:
        ValueError: a name key anywhere, a bad meta block, a malformed code, or IDs that aren't sorted, unique,
            non-empty lists of whole numbers.
    """
    if any("name" in k for k in _keys(doc)):
        raise ValueError("the file must hold no concept names")
    if set(doc) != {"meta", "map"}:
        raise ValueError("the file must have exactly 'meta' and 'map'")
    meta = doc["meta"]
    if not isinstance(meta, Mapping) or set(meta) != {
        "mesh_version",
        "vocabulary_version",
        "built_on",
        "attribution",
    }:
        raise ValueError(
            "meta must hold mesh_version, vocabulary_version, built_on and attribution"
        )
    if not all(isinstance(v, str) and v for v in meta.values()):
        raise ValueError("meta values must be non-empty strings")
    if "{" in meta["attribution"] or "}" in meta["attribution"]:
        raise ValueError("attribution still has an unfilled placeholder")
    mapping = doc["map"]
    if not isinstance(mapping, Mapping):
        raise ValueError("map must be an object")
    for code, ids in mapping.items():
        if not isinstance(code, str) or not DESCRIPTOR.match(code):
            raise ValueError(f"{code!r} is not a MeSH descriptor code")
        if not isinstance(ids, list) or not ids:
            raise ValueError(
                f"{code}: IDs must be a non-empty list (an unmapped code is left out)"
            )
        if not all(type(i) is int for i in ids):
            raise ValueError(f"{code}: every ID must be a whole number")
        if ids != sorted(set(ids)):
            raise ValueError(f"{code}: IDs must be sorted and unique")


def check_out_path(out: Path) -> Path:
    """The resolved output path, or ValueError if it is in the repository but not under data/local/.

    The repository is public and the file is mostly SNOMED mappings (SPEC-026 D1), so inside the
    repository only the gitignored data/local/ is allowed; paths outside the repository are allowed.
    Compared case-insensitively, because macOS disks usually are.
    """
    resolved = out.expanduser().resolve()
    path, repo, local = (str(p).casefold() for p in (resolved, REPO_ROOT, LOCAL_DIR))
    in_repo = path == repo or path.startswith(repo + os.sep)
    if in_repo and not path.startswith(local + os.sep):
        raise ValueError(
            f"inside the repository the file may go only to data/local/ (SPEC-026 D1), not {out}"
        )
    return resolved


def run(
    conn: Any,
    out: Path,
    exclude_vocabularies: Sequence[str] = (),
    built_on: str | None = None,
) -> dict[str, Any]:
    """Build, validate and write the file; return aggregate counts only (no codes, IDs or names)."""
    out = check_out_path(out)
    rows = fetch_mapping_rows(conn, exclude_vocabularies)
    mappings = fetch_mappings(conn, exclude_vocabularies)
    versions = fetch_versions(conn)
    doc = build_file(mappings, versions, built_on or date.today().isoformat())
    validate_file(doc)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        json.dumps(doc, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8"
    )
    unique_targets = {(t, v) for _c, t, v in rows}
    return {
        "mesh_version": versions["mesh"],
        "vocabulary_version": versions["vocabulary"],
        "descriptor_codes": count_descriptors(conn),
        "mapped_codes": len(mappings),
        "target_ids": len(unique_targets),
        "targets_by_vocabulary": dict(
            sorted(Counter(v for _t, v in unique_targets).items())
        ),
    }


def main() -> None:
    """Command line (Click). Imports click and psycopg here, so importing this module needs neither."""
    import click
    import psycopg

    @click.command()
    @click.option(
        "--out", type=click.Path(path_type=Path), default=DEFAULT_OUT, show_default=True
    )
    @click.option(
        "--exclude-vocabulary",
        "exclude",
        multiple=True,
        help="Drop targets in this vocabulary (repeatable).",
    )
    @click.option(
        "--dsn",
        default=lambda: os.environ.get("OHDSI_DB_URL", ""),
        help="Default: OHDSI_DB_URL, else PG* variables.",
    )
    def cli(out: Path, exclude: tuple[str, ...], dsn: str) -> None:
        with psycopg.connect(dsn) as conn:
            counts = run(conn, out, exclude)
        click.echo(f"Wrote {out} (local only, SPEC-026; never commit or publish it).")
        for key, value in counts.items():
            click.echo(f"  {key}: {value}")

    cli()


if __name__ == "__main__":
    main()
