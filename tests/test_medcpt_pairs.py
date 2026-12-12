"""The MedCPT copy-check pairs (SPEC-025 D7) keep their shape: 4 questions x 5 synthetic passages.

The file is public, so the passages are short synthetic sentences written for the test, never abstract text.
Standard library only: the copy check itself runs in Chrome (web/e2e/medcpt-live/), and NCBI's reference scores
come from tools/medcpt/reference_scores.py in Max's development environment.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
PAIRS = ROOT / "eval" / "medcpt_pairs.json"
SPEC = ROOT / "docs" / "specs" / "SPEC-025-medcpt-experiment-and-omop-builder-setup.md"

QUERIES = 4
PASSAGES_PER_QUERY = 5
MAX_PASSAGE_CHARS = 400
# Things a copied abstract or citation would carry; a synthetic sentence has none of them.
NOT_SYNTHETIC = [
    re.compile(r"\bPMID\b", re.I),
    re.compile(r"\bdoi\b|10\.\d{4,}/", re.I),
    re.compile(r"https?://|www\.", re.I),
    re.compile(r"\b\d{7,8}\b"),  # a PMID-sized number
    re.compile(r"\bet al\b", re.I),
    re.compile(r"\b(BACKGROUND|METHODS|RESULTS|CONCLUSIONS?)\s*:"),  # structured-abstract labels
]


@pytest.fixture(scope="module")
def pairs() -> dict:
    """The parsed pairs file."""
    return json.loads(PAIRS.read_text(encoding="utf-8"))


def _passages(pairs: dict) -> list[dict]:
    return [p for q in pairs["queries"] for p in q["passages"]]


def test_pairs_file_names_spec_model_and_synthetic_source(pairs: dict) -> None:
    """The file says which spec it serves, which NCBI revision scores it, and that its text is synthetic."""
    assert pairs["spec"] == "SPEC-025 D7"
    assert pairs["synthetic"] is True
    assert pairs["model"]["repo"] == "ncbi/MedCPT-Cross-Encoder"
    revision = pairs["model"]["revision"]
    assert re.fullmatch(r"[0-9a-f]{40}", revision)
    assert revision in SPEC.read_text(encoding="utf-8"), "revision must match SPEC-025 D1"


def test_exactly_four_queries_of_five_passages(pairs: dict) -> None:
    """4 x 5 = 20 pairs, as SPEC-025 D7 fixes."""
    assert len(pairs["queries"]) == QUERIES
    for q in pairs["queries"]:
        assert len(q["passages"]) == PASSAGES_PER_QUERY, q["id"]
    assert len(_passages(pairs)) == QUERIES * PASSAGES_PER_QUERY


def test_ids_are_unique_and_passage_ids_name_their_query(pairs: dict) -> None:
    """Query ids and passage ids are unique across the file; a passage id starts with its query id."""
    qids = [q["id"] for q in pairs["queries"]]
    assert len(set(qids)) == len(qids)
    pids = [p["id"] for p in _passages(pairs)]
    assert len(set(pids)) == len(pids)
    for q in pairs["queries"]:
        for p in q["passages"]:
            assert p["id"].startswith(f"{q['id']}-"), p["id"]


def test_texts_are_present_distinct_and_short(pairs: dict) -> None:
    """Every question and passage has text; passages are under 400 characters and differ within a query."""
    for q in pairs["queries"]:
        assert q["text"].strip(), q["id"]
        texts = [p["text"] for p in q["passages"]]
        assert len(set(texts)) == len(texts), q["id"]
        for p in q["passages"]:
            assert p["text"].strip(), p["id"]
            assert len(p["text"]) < MAX_PASSAGE_CHARS, p["id"]


def test_passages_carry_no_citation_or_abstract_markers(pairs: dict) -> None:
    """No PMIDs, DOIs, links, 'et al' or structured-abstract labels: the sentences were written for this test."""
    for p in _passages(pairs):
        for pattern in NOT_SYNTHETIC:
            assert not pattern.search(p["text"]), f"{p['id']}: {pattern.pattern}"


def test_marker_check_catches_a_copied_citation() -> None:
    """The marker patterns do fire on citation-like text, so a pass above means something."""
    copied = "RESULTS: AUC was 0.81 (Smith et al, PMID 12345678, doi 10.1000/xyz)."
    assert sum(bool(p.search(copied)) for p in NOT_SYNTHETIC) >= 4


REFERENCE = ROOT / "eval" / "medcpt_reference_scores.json"
REQUIREMENTS = ROOT / "tools" / "medcpt" / "requirements.txt"


def test_medcpt_reference_scores_cover_every_pair_at_the_pinned_revision() -> None:
    # Made once by tools/medcpt/reference_scores.py (SPEC-025 D7); the browser copy check compares against it.
    pairs = json.loads(PAIRS.read_text(encoding="utf-8"))
    ref = json.loads(REFERENCE.read_text(encoding="utf-8"))
    assert ref["spec"] == "SPEC-025 D7"
    assert ref["model"] == pairs["model"]
    ids = {p["id"] for q in pairs["queries"] for p in q["passages"]}
    assert set(ref["scores"]) == ids
    assert all(isinstance(s, float) and s == s and abs(s) < 1e6 for s in ref["scores"].values())
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", ref["generatedAt"])


def test_medcpt_reference_scores_were_made_with_the_pinned_libraries() -> None:
    ref = json.loads(REFERENCE.read_text(encoding="utf-8"))
    pins = dict(line.split("==") for line in REQUIREMENTS.read_text(encoding="utf-8").splitlines() if "==" in line)
    assert pins["torch"] == ref["versions"]["torch"]
    assert pins["transformers"] == ref["versions"]["transformers"]
