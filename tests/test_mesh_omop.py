"""MeSH-to-OMOP file builder (M3 Task 7; SPEC-001 R11 and AC16; SPEC-025 D10; SPEC-026).

Every test but the last runs on an in-memory SQLite database attached as ``vocabulary``, holding synthetic concepts
with IDs of 2,000,000,000 and up (no real vocabulary rows). The last test is marked ``live_db``: Max runs it against
``ohdsi_learning`` as ``omop_agent_ro``.
"""

from __future__ import annotations

import importlib.util
import json
import os
import re
import sqlite3
import sys
from pathlib import Path
from types import ModuleType

import pytest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "build_mesh_omop.py"


def _load() -> ModuleType:
    spec = importlib.util.spec_from_file_location("build_mesh_omop", SCRIPT)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules["build_mesh_omop"] = module
    spec.loader.exec_module(module)
    return module


bmo = _load()

# (concept_id, vocabulary_id, standard_concept, concept_code, invalid_reason)
CONCEPTS = [
    (
        2_000_000_001,
        "MeSH",
        None,
        "D000001",
        None,
    ),  # maps to a SNOMED and an RxNorm target (one duplicated)
    (
        2_000_000_002,
        "MeSH",
        None,
        "D000002",
        None,
    ),  # maps only to a non-standard target
    (2_000_000_003, "MeSH", None, "D000003", None),  # only an "Is a" row
    (2_000_000_004, "MeSH", None, "D000004", "D"),  # the MeSH concept itself is invalid
    (2_000_000_005, "MeSH", None, "D000005", None),  # its "Maps to" row is invalid
    (2_000_000_006, "MeSH", None, "C000006", None),  # supplementary concept: left out
    (
        2_000_000_007,
        "MeSH",
        None,
        "D000007",
        None,
    ),  # target missing from the concept table (SPEC-026 D5)
    (2_000_000_008, "MeSH", None, "D000008", None),  # maps only to SNOMED
    (2_000_000_009, "MeSH", None, "D000009", None),  # target is standard but invalid
    (
        2_000_000_010,
        "ICD10",
        None,
        "D000010",
        None,
    ),  # a D code in another vocabulary: not MeSH
    (
        2_000_000_011,
        "MeSH",
        None,
        "d000011",
        None,
    ),  # lower-case d: not a descriptor code
    (2_000_000_101, "SNOMED", "S", "1001", None),
    (2_000_000_102, "SNOMED", None, "1002", None),
    (2_000_000_103, "SNOMED", "S", "1003", None),
    (2_000_000_104, "SNOMED", "S", "1004", "U"),
    (2_000_000_201, "RxNorm", "S", "2001", None),
]
# (concept_id_1, concept_id_2, relationship_id, invalid_reason)
RELATIONSHIPS = [
    (2_000_000_001, 2_000_000_201, "Maps to", None),
    (2_000_000_001, 2_000_000_101, "Maps to", None),
    (2_000_000_001, 2_000_000_201, "Maps to", None),
    (2_000_000_002, 2_000_000_102, "Maps to", None),
    (2_000_000_003, 2_000_000_101, "Is a", None),
    (2_000_000_004, 2_000_000_101, "Maps to", None),
    (2_000_000_005, 2_000_000_101, "Maps to", "D"),
    (2_000_000_006, 2_000_000_101, "Maps to", None),
    (2_000_000_007, 2_000_000_999, "Maps to", None),
    (2_000_000_008, 2_000_000_103, "Maps to", None),
    (2_000_000_009, 2_000_000_104, "Maps to", None),
    (2_000_000_010, 2_000_000_101, "Maps to", None),
    (2_000_000_011, 2_000_000_101, "Maps to", None),
]
VERSIONS = {"mesh": "<synthetic MeSH version>", "vocabulary": "<synthetic release>"}


@pytest.fixture()
def conn() -> sqlite3.Connection:
    c = sqlite3.connect(":memory:")
    c.execute("ATTACH DATABASE ':memory:' AS vocabulary")
    c.execute(
        "CREATE TABLE vocabulary.concept (concept_id INTEGER, concept_name TEXT, vocabulary_id TEXT,"
        " standard_concept TEXT, concept_code TEXT, invalid_reason TEXT)"
    )
    c.execute(
        "CREATE TABLE vocabulary.concept_relationship (concept_id_1 INTEGER, concept_id_2 INTEGER,"
        " relationship_id TEXT, invalid_reason TEXT)"
    )
    c.execute(
        "CREATE TABLE vocabulary.vocabulary (vocabulary_id TEXT, vocabulary_version TEXT)"
    )
    c.executemany(
        "INSERT INTO vocabulary.concept VALUES (?, 'Synthetic name', ?, ?, ?, ?)",
        [(i, v, s, code, inv) for i, v, s, code, inv in CONCEPTS],
    )
    c.executemany(
        "INSERT INTO vocabulary.concept_relationship VALUES (?, ?, ?, ?)", RELATIONSHIPS
    )
    c.executemany(
        "INSERT INTO vocabulary.vocabulary VALUES (?, ?)",
        [
            ("MeSH", VERSIONS["mesh"]),
            ("None", VERSIONS["vocabulary"]),
            ("SNOMED", "<other>"),
        ],
    )
    return c


# ---------------------------------------------------------------- the mapping rule


def test_only_valid_maps_to_rows_to_valid_standard_targets_count(
    conn: sqlite3.Connection,
) -> None:
    assert bmo.fetch_mappings(conn) == {
        "D000001": [2_000_000_101, 2_000_000_201],
        "D000008": [2_000_000_103],
    }


def test_supplementary_and_non_mesh_codes_are_left_out(
    conn: sqlite3.Connection,
) -> None:
    codes = bmo.fetch_mappings(conn).keys()
    assert "C000006" not in codes and "D000010" not in codes and "d000011" not in codes


def test_a_target_missing_from_the_concept_table_leaves_the_code_unmapped(
    conn: sqlite3.Connection,
) -> None:
    assert "D000007" not in bmo.fetch_mappings(conn)  # SPEC-026 D5


def test_several_targets_come_out_sorted_and_unique(conn: sqlite3.Connection) -> None:
    assert bmo.fetch_mappings(conn)["D000001"] == [2_000_000_101, 2_000_000_201]


def test_excluding_a_vocabulary_drops_its_targets_and_codes_left_empty(
    conn: sqlite3.Connection,
) -> None:
    assert bmo.fetch_mappings(conn, exclude_vocabularies=("SNOMED",)) == {
        "D000001": [2_000_000_201]
    }


def test_versions_come_from_the_vocabulary_table(conn: sqlite3.Connection) -> None:
    assert bmo.fetch_versions(conn) == VERSIONS


def test_a_missing_version_row_is_an_error_not_a_guess(
    conn: sqlite3.Connection,
) -> None:
    conn.execute("DELETE FROM vocabulary.vocabulary WHERE vocabulary_id = 'MeSH'")
    with pytest.raises(ValueError, match="MeSH"):
        bmo.fetch_versions(conn)


# ---------------------------------------------------------------- the file


def test_the_file_shape_and_attribution_follow_spec_026_d4(
    conn: sqlite3.Connection,
) -> None:
    doc = bmo.build_file(
        bmo.fetch_mappings(conn), bmo.fetch_versions(conn), "2026-12-12"
    )
    assert set(doc) == {"meta", "map"}
    assert doc["meta"] == {
        "mesh_version": VERSIONS["mesh"],
        "vocabulary_version": VERSIONS["vocabulary"],
        "built_on": "2026-12-12",
        "attribution": (
            "MeSH descriptor codes courtesy of the U.S. National Library of Medicine (NLM), MeSH <synthetic MeSH version>."
            " Concept IDs from the OHDSI Standardized Vocabularies, Athena release <synthetic release>."
            " Neither NLM nor OHDSI endorses this file. The data may not be current."
        ),
    }
    assert list(doc["map"]) == sorted(doc["map"])
    bmo.validate_file(doc)


@pytest.mark.parametrize(
    "bad_map",
    [
        {"D000001": ["2000000101"]},  # a string ID
        {"D000001": [2000000101.0]},  # a float
        {"D000001": [True]},  # a bool is not an ID
        {"D000001": []},  # an empty list (an unmapped code is absent instead)
        {"D000001": [2, 1]},  # not sorted
        {"D000001": [1, 1]},  # not unique
        {"C000001": [1]},  # a supplementary code
        {"D00000X": [1]},  # a malformed code
    ],
)
def test_the_validator_rejects_bad_maps(bad_map: dict) -> None:
    doc = bmo.build_file({}, VERSIONS, "2026-12-12")
    doc["map"] = bad_map
    with pytest.raises(ValueError):
        bmo.validate_file(doc)


def test_the_validator_rejects_a_concept_name_anywhere() -> None:
    doc = bmo.build_file({"D000001": [1]}, VERSIONS, "2026-12-12")
    doc["meta"]["concept_name"] = "x"
    with pytest.raises(ValueError, match="name"):
        bmo.validate_file(doc)


def test_the_validator_rejects_an_unfilled_attribution() -> None:
    doc = bmo.build_file({"D000001": [1]}, VERSIONS, "2026-12-12")
    doc["meta"][
        "attribution"
    ] = bmo.ATTRIBUTION  # the template, placeholders still in it
    with pytest.raises(ValueError, match="attribution"):
        bmo.validate_file(doc)


def test_run_writes_a_valid_file_with_no_names_and_returns_aggregate_counts(
    conn: sqlite3.Connection, tmp_path: Path
) -> None:
    out = tmp_path / "local" / "mesh_omop.json"
    counts = bmo.run(conn, out, exclude_vocabularies=(), built_on="2026-12-12")
    text = out.read_text(encoding="utf-8")
    assert "name" not in text
    bmo.validate_file(json.loads(text))
    assert counts == {
        "mesh_version": VERSIONS["mesh"],
        "vocabulary_version": VERSIONS["vocabulary"],
        "descriptor_codes": 7,  # valid MeSH D codes: D000001-3, D000005, D000007-9 (not D000004, C000006, d000011)
        "mapped_codes": 2,
        "target_ids": 3,
        "targets_by_vocabulary": {"RxNorm": 1, "SNOMED": 2},
    }


# ---------------------------------------------------------------- where the file goes (SPEC-026)


def test_the_default_output_is_under_data_local_and_data_local_is_gitignored() -> None:
    # Anchored to the repository root, so it doesn't depend on where the script runs (final review I2).
    assert bmo.DEFAULT_OUT == ROOT / "data" / "local" / "mesh_omop.json"
    lines = (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()
    assert "/data/local/" in lines  # SPEC-026 D1, AC1


def test_make_omop_file_runs_the_builder_as_the_read_only_role() -> None:
    makefile = (ROOT / "Makefile").read_text(encoding="utf-8")
    target = re.search(r"^omop-file:.*\n((?:\t.*\n)+)", makefile, re.M)
    assert target, "Makefile needs an omop-file target"
    recipe = target.group(1)
    assert "scripts/build_mesh_omop.py" in recipe
    assert "PGUSER=omop_agent_ro" in recipe and "PGDATABASE=ohdsi_learning" in recipe
    # An exported OHDSI_DB_URL would win over PGUSER in the CLI, so the target clears it.
    assert re.search(r"(^|\s)OHDSI_DB_URL=\s", recipe)
    assert "PGPASSWORD" not in makefile  # Unix socket, no password (SPEC-025 D10)


def test_the_omop_requirements_list_the_two_tools_and_warn_about_unfilled_pins() -> (
    None
):
    text = (ROOT / "requirements-omop.txt").read_text(encoding="utf-8")
    assert re.search(r"^psycopg\[binary\]==", text, re.M)
    assert re.search(r"^click==8\.5\.1$", text, re.M)
    if "<pin>" in text:
        assert (
            "don't" in text.lower() and "pip install -r" in text
        )  # the ISSUE-style trap from tools/medcpt


def test_the_builder_imports_click_and_psycopg_only_inside_the_cli() -> None:
    src = SCRIPT.read_text(encoding="utf-8")
    top_level_imports = [
        line for line in src.splitlines() if re.match(r"^(import|from)\s", line)
    ]
    assert not any("click" in line or "psycopg" in line for line in top_level_imports)


# ---------------------------------------------------------------- live (Max's terminal)


@pytest.mark.live_db
def test_live_build_from_ohdsi_learning_validates() -> None:
    psycopg = pytest.importorskip("psycopg")
    # The Unix socket as the read-only role, no password (SPEC-025 D10), unless OHDSI_DB_URL names another DSN.
    with psycopg.connect(
        os.environ.get("OHDSI_DB_URL") or "dbname=ohdsi_learning user=omop_agent_ro"
    ) as live:
        doc = bmo.build_file(
            bmo.fetch_mappings(live), bmo.fetch_versions(live), "2026-12-12"
        )
    bmo.validate_file(doc)
    assert doc["map"], "no MeSH code mapped: check the vocabulary schema"


@pytest.mark.parametrize(
    "inside",
    [
        "web/public/mesh_omop.json",
        "WEB/public/mesh_omop.json",
        "data/mesh_omop.json",
        "mesh_omop.json",
    ],
)
def test_check_out_path_refuses_the_repository_outside_data_local_regression(
    inside: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Final review I2: SPEC-026 D1 allows the file only in data/local/; the repository is public.
    monkeypatch.chdir(
        ROOT / "scripts"
    )  # relative paths resolve from here, not the root
    for out in (ROOT / inside, Path("..") / inside):
        with pytest.raises(ValueError, match="data/local"):
            bmo.check_out_path(out)


def test_run_checks_the_output_path_before_writing_regression(
    conn: sqlite3.Connection, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Final review I2. Writes are blocked here, so a missing check fails without touching the repository.
    def no_write(*_args: object, **_kwargs: object) -> None:
        raise AssertionError("run() wrote before checking the output path")

    monkeypatch.setattr(Path, "write_text", no_write)
    monkeypatch.setattr(Path, "mkdir", no_write)
    with pytest.raises(ValueError, match="data/local"):
        bmo.run(
            conn,
            ROOT / "web" / "public" / "mesh_omop.json",
            exclude_vocabularies=(),
            built_on="2026-12-12",
        )


def test_check_out_path_allows_data_local_and_places_outside_the_repository(
    tmp_path: Path,
) -> None:
    assert bmo.check_out_path(bmo.DEFAULT_OUT) == bmo.DEFAULT_OUT
    assert bmo.check_out_path(tmp_path / "x.json") == (tmp_path / "x.json").resolve()
