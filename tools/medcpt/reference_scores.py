"""Scores the copy-check pairs with NCBI's own PyTorch MedCPT cross-encoder (SPEC-025 D7).

Writes eval/medcpt_reference_scores.json: the raw logits by passage id, the model revision and the library versions.
The browser copy check (web/e2e/medcpt-live/copy-and-run.spec.ts) must put each query's passages in the same order.

Usage (development only, SPEC-025 D6; see tools/medcpt/README.md):
    python tools/medcpt/reference_scores.py            # refuses to overwrite an existing file
    python tools/medcpt/reference_scores.py --force
"""

from __future__ import annotations

import json
import platform
from datetime import datetime, timezone

from common import require_supported_python

require_supported_python()  # before click and torch: an Intel macOS Python can't install them

import click  # noqa: E402
import torch  # noqa: E402
import transformers  # noqa: E402
from transformers import AutoModelForSequenceClassification, AutoTokenizer  # noqa: E402

from common import MAX_LENGTH, REFERENCE, load_pairs, order_by_score, smallest_gap  # noqa: E402


@click.command()
@click.option("--force", is_flag=True, help="Overwrite an existing reference file.")
def main(force: bool) -> None:
    """Score the 20 pairs with NCBI's model at the pinned revision and write the reference file."""
    if REFERENCE.exists() and not force:
        raise click.ClickException(f"{REFERENCE.name} exists; pass --force to replace it")
    pairs = load_pairs()
    repo, revision = pairs["model"]["repo"], pairs["model"]["revision"]
    tokenizer = AutoTokenizer.from_pretrained(repo, revision=revision)
    model = AutoModelForSequenceClassification.from_pretrained(repo, revision=revision)
    model.eval()

    scores: dict[str, float] = {}
    for q in pairs["queries"]:
        ids = [p["id"] for p in q["passages"]]
        encoded = tokenizer(
            [[q["text"], p["text"]] for p in q["passages"]],
            truncation=True,
            padding=True,
            return_tensors="pt",
            max_length=MAX_LENGTH,
        )
        with torch.no_grad():
            logits = model(**encoded).logits.squeeze(dim=1).tolist()
        scores.update(dict(zip(ids, logits)))
        click.echo(f"{q['id']}: {' > '.join(order_by_score(ids, logits))}  (smallest gap {smallest_gap(logits):.4f})")

    out = {
        "spec": "SPEC-025 D7",
        "model": {"repo": repo, "revision": revision},
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "versions": {"python": platform.python_version(), "torch": torch.__version__, "transformers": transformers.__version__},
        "scores": scores,
    }
    REFERENCE.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    click.echo(f"wrote eval/{REFERENCE.name}")


if __name__ == "__main__":
    main()
