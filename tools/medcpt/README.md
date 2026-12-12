# MedCPT tools (development only)
*Created: 2026-12-12 00:13 EST*

These scripts make the browser copy of NCBI's MedCPT cross-encoder and the reference scores it is checked against
(SPEC-025 D1, D6, D7). They need PyTorch, so they live outside the site and the test suite: nothing here is shipped,
installed by CI, or imported by the app. Run every command from the repository root.

| File | What it does |
| -- | -- |
| `reference_scores.py` | Scores the 20 synthetic pairs in `eval/medcpt_pairs.json` with NCBI's PyTorch model at the pinned revision and writes `eval/medcpt_reference_scores.json` |
| `convert.py` | Exports the same model to ONNX (full precision and 8-bit; `--fp16-only` adds the fp16 file) in `tools/medcpt/build/`, writes the model card and `conversion_report.json`, and runs a local copy check of both files |
| `common.py` | Paths, the 512-token limit and the order rule (SPEC-025 D5) shared by both |
| `requirements.txt` | The tools' own packages; versions are filled in after the first install |

## Steps

1. **Make the environment** (once):

   ```bash
   uv venv --seed --python 3.11 tools/medcpt/.venv
   source tools/medcpt/.venv/bin/activate
   python -c "import platform; print(platform.machine())"   # must print arm64 on a Mac
   pip install torch transformers onnx onnxruntime numpy click huggingface_hub
   pip freeze | grep -iE '^(torch|transformers|onnx|onnxruntime|numpy|click|huggingface.hub)=='
   ```

   `uv` picks an arm64 Python 3.11 on Apple Silicon. A bare `python3.11` may be an Intel build under Rosetta, and
   PyTorch has no Intel macOS packages, so `pip install torch` would fail with "No matching distribution". Both
   scripts stop with a message if they find themselves on one. If the check prints `x86_64`, delete
   `tools/medcpt/.venv` and make it again from a terminal that isn't running under Rosetta.

   Install with the command above, not `pip install -r requirements.txt`: that file still holds `<pin>`
   placeholders, which pip rejects. Copy the versions printed into `requirements.txt` in place of each `<pin>`.

2. **Score the reference:** `python tools/medcpt/reference_scores.py`. It prints each query's order and its smallest
   score gap, and writes `eval/medcpt_reference_scores.json`. Commit that file.

3. **Convert:** `python tools/medcpt/convert.py`. It prints the size of each file and whether onnxruntime puts each
   query's passages in the reference order. SPEC-025 D1 tries the 8-bit file first; if it differs here, expect the
   browser check to fail on it too, and pin full precision (`MEDCPT_DTYPE = "fp32"`) instead.

4. **Upload** (an outward-facing step, Max only). Create a public model repository under your Hugging Face account
   and upload the whole build folder:

   ```bash
   hf auth login
   hf repo create <name> --repo-type model
   hf upload <account>/<name> tools/medcpt/build . --commit-message "MedCPT cross-encoder ONNX export (SPEC-025 D1)"
   python -c "from huggingface_hub import HfApi; print(HfApi().model_info('<account>/<name>').sha)"
   ```

   The upload prints the folder's address (`.../tree/main/`), not the commit. The last line prints the
   40-character commit the upload made. Record in SPEC-025 D1 the repository name, that commit, and the sha256 of
   the file you pin from `tools/medcpt/build/conversion_report.json`. Then Claude pins
   `MEDCPT_MODEL_REPO`, `MEDCPT_REVISION` and `MEDCPT_DTYPE` in `web/lib/config.ts`, test first.

5. **Run the browser checks** from `web/`:

   ```bash
   npm run build:medcpt-eval && npx playwright test -c playwright.medcpt-live.config.ts
   ```

   This writes `eval/results/rank-run-<time>.json`. It must show the copy check passing for all 4 queries and no
   blocked requests. A failed copy check gets an issue-log entry; the check is never relaxed.

6. **fp16 for WebGPU (SPEC-027 D1).** After step 3, from the repository root with the venv active:

   ```bash
   python tools/medcpt/convert.py --fp16-only
   ```

   It checks that `onnx/model.onnx` is the file the report describes, converts it to `onnx/model_fp16.onnx`
   (inputs and logits keep their types), and runs the local copy check. On `FAIL: do not upload` it stops and
   leaves the report unchanged; open an issue-log entry and go back to Max. On PASS, upload only
   `tools/medcpt/build/onnx/model_fp16.onnx` (as `onnx/model_fp16.onnx`) and `tools/medcpt/build/conversion_report.json`
   with the same `hf upload` command as step 4, then paste the new commit hash from the same `model_info(...).sha` line.

## Rules

- The pairs are synthetic sentences written for the test. Never put abstract text in `eval/`.
- `tools/medcpt/build/` is gitignored: the model goes to Hugging Face, not into git history.
- Write no local paths, account tokens or keys into any committed file.
