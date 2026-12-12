"""Exports NCBI's MedCPT cross-encoder to ONNX for transformers.js, and checks both files locally (SPEC-025 D1).

Writes tools/medcpt/build/ (gitignored), laid out as transformers.js expects a model repository:
    config.json, tokenizer.json and the other tokenizer files
    onnx/model.onnx             full precision (dtype "fp32")
    onnx/model_quantized.onnx   8-bit dynamic quantization (dtype "q8", tried first)
    README.md                   the model card: source, revision, terms
    conversion_report.json      sha256 and size of each file, and the local copy check per dtype

The local check runs the 20 copy-check pairs through onnxruntime and compares each query's order with
eval/medcpt_reference_scores.json (run reference_scores.py first). It is a preview: the browser copy check in
web/e2e/medcpt-live/ decides (SPEC-025 D7).

Usage (development only, SPEC-025 D6; see tools/medcpt/README.md):
    python tools/medcpt/convert.py
    python tools/medcpt/convert.py --fp16-only    (SPEC-027 D1: adds onnx/model_fp16.onnx to an existing build)
"""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

from common import require_supported_python

require_supported_python()  # before click and torch: an Intel macOS Python can't install them

import click  # noqa: E402
import numpy as np  # noqa: E402
import onnxruntime as ort  # noqa: E402
import torch  # noqa: E402
from onnxruntime.quantization import QuantType, quantize_dynamic  # noqa: E402
from transformers import AutoModelForSequenceClassification, AutoTokenizer  # noqa: E402

import onnx  # noqa: E402
from onnxruntime.transformers.float16 import convert_float_to_float16  # noqa: E402

from common import (  # noqa: E402
    BUILD,
    FP16_PATH,
    FP32_PATH,
    MAX_LENGTH,
    REFERENCE,
    load_pairs,
    local_check_passed,
    order_by_score,
    report_with_fp16,
    source_sha_problem,
)

INPUTS = ("input_ids", "attention_mask", "token_type_ids")
OPSET = 17

MODEL_CARD = """---
license: other
license_name: ncbi-medcpt
license_link: https://huggingface.co/{repo}
base_model: {repo}
library_name: transformers.js
pipeline_tag: text-classification
tags:
- onnx
- medcpt
- cross-encoder
---

# MedCPT Cross-Encoder (ONNX)

An ONNX export of [{repo}](https://huggingface.co/{repo}) at revision `{revision}`, for
[transformers.js](https://github.com/huggingface/transformers.js) in the browser. Made with PaperGraph Lite's
`tools/medcpt/convert.py`.

| File | dtype | What it is |
| -- | -- | -- |
| `onnx/model.onnx` | `fp32` | The original weights, exported unchanged |
| `onnx/model_quantized.onnx` | `q8` | 8-bit dynamic quantization of the same weights |

The model scores a (question, title and abstract) pair; a higher logit means more relevant. The terms of use,
attribution and citation are NCBI's: see the [original model card](https://huggingface.co/{repo}).
"""


class _Logits(torch.nn.Module):
    """Returns only the logits, so the exported graph has one output named `logits`."""

    def __init__(self, model: torch.nn.Module) -> None:
        super().__init__()
        self.model = model

    def forward(self, input_ids: torch.Tensor, attention_mask: torch.Tensor, token_type_ids: torch.Tensor) -> torch.Tensor:
        return self.model(input_ids=input_ids, attention_mask=attention_mask, token_type_ids=token_type_ids).logits


def _export(model: torch.nn.Module, tokenizer, path: Path) -> None:
    sample = tokenizer([["question", "passage"]], return_tensors="pt", padding=True, truncation=True, max_length=MAX_LENGTH)
    axes = {n: {0: "batch", 1: "sequence"} for n in INPUTS}
    kwargs = dict(
        input_names=list(INPUTS),
        output_names=["logits"],
        dynamic_axes={**axes, "logits": {0: "batch"}},
        opset_version=OPSET,
        do_constant_folding=True,
    )
    args = tuple(sample[n] for n in INPUTS)
    try:  # newer torch: keep the TorchScript exporter, which takes dynamic_axes
        torch.onnx.export(_Logits(model), args, str(path), dynamo=False, **kwargs)
    except TypeError:
        torch.onnx.export(_Logits(model), args, str(path), **kwargs)


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _local_check(path: Path, tokenizer, pairs: dict, reference: dict | None) -> dict[str, bool] | None:
    """Each query's order from onnxruntime against NCBI's reference order; None without a reference file."""
    if reference is None:
        return None
    session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    names = {i.name for i in session.get_inputs()}
    verdicts: dict[str, bool] = {}
    for q in pairs["queries"]:
        ids = [p["id"] for p in q["passages"]]
        enc = tokenizer([[q["text"], p["text"]] for p in q["passages"]], padding=True, truncation=True, max_length=MAX_LENGTH, return_tensors="np")
        feeds = {n: np.asarray(enc[n], dtype=np.int64) for n in INPUTS if n in names}
        logits = session.run(["logits"], feeds)[0][:, 0].tolist()
        verdicts[q["id"]] = order_by_score(ids, logits) == order_by_score(ids, [reference["scores"][i] for i in ids])
    return verdicts


def _fp16_only(pairs: dict) -> None:
    """Adds onnx/model_fp16.onnx to the existing build, after the local copy check passes (SPEC-027 D1)."""
    report_path = BUILD / "conversion_report.json"
    fp32 = BUILD / FP32_PATH
    if not report_path.exists() or not fp32.exists():
        raise click.ClickException("no build found; run convert.py without --fp16-only first")
    report = json.loads(report_path.read_text(encoding="utf-8"))
    problem = source_sha_problem(report, _sha256(fp32))
    if problem:
        raise click.ClickException(problem)

    fp16 = BUILD / FP16_PATH
    # keep_io_types: the inputs stay int64 and the logits stay float32, so transformers.js feeds it as before.
    onnx.save(convert_float_to_float16(onnx.load(str(fp32)), keep_io_types=True), str(fp16))

    repo, revision = pairs["model"]["repo"], pairs["model"]["revision"]
    reference = json.loads(REFERENCE.read_text(encoding="utf-8")) if REFERENCE.exists() else None
    if reference is not None and reference["model"]["revision"] != revision:
        raise click.ClickException("the reference file was scored at another revision")
    tokenizer = AutoTokenizer.from_pretrained(repo, revision=revision, use_fast=True)
    check = _local_check(fp16, tokenizer, pairs, reference)
    size = fp16.stat().st_size
    if not local_check_passed(check, [q["id"] for q in pairs["queries"]]):
        bad = "no reference file" if check is None else [k for k, v in check.items() if not v]
        click.echo(f"fp16 {size / 1e6:7.1f} MB  differs: {bad}")
        click.echo("FAIL: do not upload (SPEC-027 D1)")
        raise SystemExit(1)
    entry = {"dtype": "fp16", "bytes": size, "sha256": _sha256(fp16), "localCopyCheck": check}
    report_path.write_text(json.dumps(report_with_fp16(report, entry), indent=2) + "\n", encoding="utf-8")
    click.echo(f"fp16 {size / 1e6:7.1f} MB  same order")
    click.echo("PASS: upload onnx/model_fp16.onnx and conversion_report.json (README step 6)")


@click.command()
@click.option("--weight-type", type=click.Choice(["qint8", "quint8"]), default="qint8", show_default=True, help="8-bit weight type.")
@click.option("--fp16-only", is_flag=True, help="Only add onnx/model_fp16.onnx to the existing build (SPEC-027 D1).")
def main(weight_type: str, fp16_only: bool) -> None:
    """Export, quantize, write the model card and report, and run the local copy check."""
    pairs = load_pairs()
    if fp16_only:
        _fp16_only(pairs)
        return
    repo, revision = pairs["model"]["repo"], pairs["model"]["revision"]
    if BUILD.exists():
        shutil.rmtree(BUILD)
    (BUILD / "onnx").mkdir(parents=True)

    tokenizer = AutoTokenizer.from_pretrained(repo, revision=revision, use_fast=True)
    model = AutoModelForSequenceClassification.from_pretrained(repo, revision=revision)
    model.eval()
    tokenizer.save_pretrained(BUILD)  # writes tokenizer.json, which transformers.js reads
    model.config.save_pretrained(BUILD)

    fp32 = BUILD / "onnx" / "model.onnx"
    q8 = BUILD / "onnx" / "model_quantized.onnx"
    _export(model, tokenizer, fp32)
    quantize_dynamic(str(fp32), str(q8), weight_type=QuantType.QInt8 if weight_type == "qint8" else QuantType.QUInt8)
    (BUILD / "README.md").write_text(MODEL_CARD.format(repo=repo, revision=revision), encoding="utf-8")

    reference = json.loads(REFERENCE.read_text(encoding="utf-8")) if REFERENCE.exists() else None
    if reference is not None and reference["model"]["revision"] != revision:
        raise click.ClickException("the reference file was scored at another revision")
    report = {"source": {"repo": repo, "revision": revision}, "opset": OPSET, "q8WeightType": weight_type, "files": {}}
    for dtype, path in (("fp32", fp32), ("q8", q8)):
        check = _local_check(path, tokenizer, pairs, reference)
        report["files"][f"onnx/{path.name}"] = {"dtype": dtype, "bytes": path.stat().st_size, "sha256": _sha256(path), "localCopyCheck": check}
        verdict = "no reference file" if check is None else ("same order" if all(check.values()) else f"differs: {[k for k, v in check.items() if not v]}")
        click.echo(f"{dtype:5} {path.stat().st_size / 1e6:7.1f} MB  {verdict}")
    (BUILD / "conversion_report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    click.echo("wrote tools/medcpt/build/ (upload it as a whole; see README step 4)")


if __name__ == "__main__":
    main()
