"""Shared paths and rules for the MedCPT tools (SPEC-025 D5, D6, D7). Development only; never shipped or run in CI."""

from __future__ import annotations

import json
import platform
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
PAIRS = ROOT / "eval" / "medcpt_pairs.json"
REFERENCE = ROOT / "eval" / "medcpt_reference_scores.json"
BUILD = Path(__file__).resolve().parent / "build"
# SPEC-025 D5: NCBI's model limit, as PaperGraph's RERANK_MAX_LENGTH.
MAX_LENGTH = 512


def platform_problem(system: str, machine: str, executable: str) -> str | None:
    """Says why this Python can't run the tools, or None if it can.

    PyTorch publishes no Intel (x86_64) macOS wheels, so an Intel Python on a Mac, such as a Homebrew build under
    Rosetta, fails at `pip install torch` with "No matching distribution".

    Args:
        system: platform.system(), for example "Darwin".
        machine: platform.machine(), for example "arm64".
        executable: sys.executable, named in the message so the wrong interpreter is easy to find.

    Returns:
        The message to stop with, or None.
    """
    if system == "Darwin" and machine == "x86_64":
        return (
            f"This Python is an Intel (x86_64) build: {executable}\n"
            "PyTorch has no Intel macOS packages, so these tools need an arm64 Python on this Mac.\n"
            "Make the venv as tools/medcpt/README.md step 1 shows, and check that it prints arm64."
        )
    return None


def require_supported_python() -> None:
    """Stops with platform_problem's message before PyTorch or click is imported. Call it first in each script."""
    problem = platform_problem(platform.system(), platform.machine(), sys.executable)
    if problem:
        sys.exit(problem)


def load_pairs() -> dict[str, Any]:
    """Reads eval/medcpt_pairs.json, which also names the model repository and the pinned revision."""
    return json.loads(PAIRS.read_text(encoding="utf-8"))


def order_by_score(ids: list[str], scores: list[float]) -> list[str]:
    """Highest score first after rounding to 4 decimals; equal rounded scores keep the input order (SPEC-025 D5).

    Args:
        ids: Passage ids in the pairs file's order.
        scores: One score per id.

    Returns:
        The ids, best first.
    """
    if len(ids) != len(scores):
        raise ValueError(f"score count {len(scores)} != {len(ids)}")
    ranked = sorted(range(len(ids)), key=lambda i: (-round(float(scores[i]), 4), i))
    return [ids[i] for i in ranked]


def smallest_gap(scores: list[float]) -> float:
    """The smallest difference between two scores of one query: a small gap is an order an 8-bit copy may flip."""
    s = sorted(scores)
    return min(b - a for a, b in zip(s, s[1:]))
