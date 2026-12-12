"""The MedCPT tools stop early, with a clear message, on a Python that can't install PyTorch (SPEC-025 D6).

Regression (fix-it round, 2026-12-12): on Max's Apple Silicon Mac `/usr/local/bin/python3.11` is an Intel (x86_64)
build under Rosetta, and PyTorch publishes no Intel macOS wheels, so `pip install torch` fails with "No matching
distribution". `requirements.txt` also held `<pin>` placeholders that `pip install -r` rejects.

Standard library only: the tools themselves need PyTorch and never run here or in CI. These tests cover only the
guard in tools/medcpt/common.py, which is stdlib, and the install instructions.
"""

from __future__ import annotations

import importlib.util
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools" / "medcpt"
SCRIPTS = ["reference_scores.py", "convert.py"]


def _common():
    spec = importlib.util.spec_from_file_location("medcpt_common", TOOLS / "common.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.mark.parametrize(
    ("system", "machine"),
    [("Darwin", "arm64"), ("Linux", "x86_64"), ("Linux", "aarch64"), ("Windows", "AMD64")],
)
def test_medcpt_platform_problem_accepts_platforms_with_torch_wheels(system: str, machine: str) -> None:
    assert _common().platform_problem(system, machine, "/env/bin/python") is None


def test_medcpt_platform_problem_rejects_intel_macos_regression() -> None:
    message = _common().platform_problem("Darwin", "x86_64", "/env/bin/python")
    assert message is not None
    assert "x86_64" in message and "arm64" in message
    assert "/env/bin/python" in message  # names the interpreter that was picked up
    assert "tools/medcpt/README.md" in message  # says where the fix is


@pytest.mark.parametrize("script", SCRIPTS)
def test_medcpt_script_stops_before_heavy_imports_on_intel_macos_regression(script: str) -> None:
    # Fake an Intel macOS Python. The test venv has neither click nor torch, so reaching the guard message proves
    # the check runs before them: without it the script dies on ModuleNotFoundError instead.
    runner = (
        "import platform, runpy, sys\n"
        "platform.system = lambda: 'Darwin'\n"
        "platform.machine = lambda: 'x86_64'\n"
        f"sys.path.insert(0, {str(TOOLS)!r})\n"
        f"runpy.run_path({str(TOOLS / script)!r}, run_name='__main__')\n"
    )
    done = subprocess.run([sys.executable, "-I", "-c", runner], capture_output=True, text=True, timeout=60)
    assert done.returncode != 0
    assert "ModuleNotFoundError" not in done.stderr
    assert "arm64" in done.stderr and "tools/medcpt/README.md" in done.stderr


def test_medcpt_requirements_warns_against_install_while_pins_are_placeholders_regression() -> None:
    text = (TOOLS / "requirements.txt").read_text(encoding="utf-8")
    if "<pin>" not in text:
        pytest.skip("pins filled: the file can be installed with pip install -r")
    header = text.split("\n\n")[0] if "\n\n" in text else "\n".join(text.splitlines()[:6])
    assert "Don't run `pip install -r`" in header


def test_medcpt_readme_makes_the_venv_with_an_arm64_python_regression() -> None:
    readme = (TOOLS / "README.md").read_text(encoding="utf-8")
    step1 = readme.split("2. **Score the reference:**")[0]
    assert "python3.11 -m venv" not in step1  # the bare name can resolve to the Intel build
    assert "uv venv --seed --python 3.11 tools/medcpt/.venv" in step1
    assert "platform.machine()" in step1 and "arm64" in step1


def test_medcpt_readme_reads_the_commit_hash_from_the_hub_regression() -> None:
    # `hf upload` of a folder prints the folder URL (.../tree/main/), not the commit, so step 4 must say how to get
    # the 40-character commit SPEC-025 D1 pins.
    readme = (TOOLS / "README.md").read_text(encoding="utf-8")
    step4 = readme.split("4. **Upload**")[1].split("5. **Run the browser checks**")[0]
    assert "prints the commit URL" not in step4
    assert "HfApi().model_info(" in step4 and ".sha" in step4
