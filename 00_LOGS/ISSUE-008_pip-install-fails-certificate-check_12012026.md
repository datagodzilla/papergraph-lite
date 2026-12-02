---
id: ISSUE-008
title: pip install in the project venv fails the certificate check
created: 2026-12-01 18:59 EST
status: workaround
milestone: M0
area: env
workflow_step: environment
task: T-004
spec: SPEC-002
command: .venv/bin/python -m pip install -r requirements-dev.txt --cache-dir "$TMPDIR/pip-cache"
resolved:
commit:
pinned_by:
concepts:
  - TLS certificate verification
  - pip truststore versus certifi
  - sandboxed processes and the macOS keychain
---

# ISSUE-008: pip install in the project venv fails the certificate check

Plan Task 3's Step 4 needed pytest in the project's own `.venv/`, and the first `pip install` in the sandbox couldn't confirm PyPI's certificate.

<!-- toc -->
## Contents

- [Symptom](#symptom)
- [Predict First](#predict-first)
- [Explanation](#explanation)
- [Approach](#approach)
- [Root Cause](#root-cause)
- [Reasoning](#reasoning)
- [Resolution](#resolution)
- [Verification](#verification)
- [Takeaways](#takeaways)

<!-- /toc -->

## Symptom

Logged after the workaround. The Task 3 agent created `.venv/` with `python3 -m venv .venv` (Python 3.14.7, pip 26.2.1) and ran the command above in the sandbox, with `pypi.org` and `files.pythonhosted.org` on the command's network list. It expected pytest 9.1.1 to install. Instead pip skipped the index and found nothing. Here's the relevant excerpt of the error:

```text
Could not fetch URL https://pypi.org/simple/pytest/: There was a problem confirming the ssl certificate: ('OSStatus -26276',) - skipping
ERROR: No matching distribution found for pytest==9.1.1
```

`.venv/bin/python -m pytest -q` then failed with `No module named pytest`.

## Predict First

Answer these before you scroll:

1. `OSStatus` is a macOS error type, not an OpenSSL one. Which part of the system was pip asking to check the certificate?
2. The network list allowed both PyPI hosts, and the request reached the certificate step. Is this a blocked host, or something else?
3. What are two ways pip can decide whether to trust a certificate?

## Explanation

pip reached PyPI, but the step that checks PyPI's certificate failed. `OSStatus` codes come from Apple's Security framework, so the check was going through macOS's trust store rather than a CA file shipped with pip.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | PyPI's hosts aren't on the sandbox network list | Task 3 agent's run, with `pypi.org` and `files.pythonhosted.org` allowed | The connection reached the certificate check and failed there with `OSStatus -26276` | ruled out: the hosts were reachable |
| 2 | The failure is in pip's system trust store check (truststore, which calls macOS's Security framework), not in the network | Controller reran with `--use-deprecated=legacy-certs`, which makes pip use its bundled certifi CA file, plus the same cache dir and network list | `Successfully installed iniconfig-2.3.1 packaging-26.4 pluggy-1.7.0 pygments-2.21.0 pytest-9.1.1` | ruled in as a workaround; not proved as the root cause |

## Root Cause

Not proved. The working guess is that pip's default certificate check asks the macOS keychain through truststore, and the sandbox stops that request. The same certificates check out against certifi's file. Running the original command outside the sandbox, in Max's terminal, would confirm or rule out the sandbox.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| `--use-deprecated=legacy-certs` for sandbox installs | Uses pip's certifi bundle. Still checks certificates, just against a different CA list. The flag is marked deprecated and may go away in a later pip | yes, for this one install in the sandbox |
| `--trusted-host` or turning off verification | Skips the certificate check entirely | no: unsafe |
| Ask Max to run the install in his own terminal | Proves the cause, but blocks Step 4 until Max replies | no for now; kept as the check that would prove the cause |

## Resolution

Workaround only. The controller installed pytest with `.venv/bin/python -m pip install --cache-dir "$TMPDIR/pip-cache" --use-deprecated=legacy-certs -r requirements-dev.txt`. Nothing in the project changed for this: CI installs with its own runner, which isn't sandboxed. Still to do: run the plain command in Max's terminal to see whether the error is the sandbox's.

## Verification

`.venv/bin/python -m pytest -q`, run after the install. Its output:

```text
.....                                                                    [100%]
5 passed in 0.02s
```

No regression test pins this. It's a sandbox and environment problem, not project code.

## Takeaways

- **Concepts:** TLS certificate verification, pip's truststore (system keychain) versus certifi (bundled CA file), sandboxed processes and system services
- **Recognise it faster:** an `OSStatus` number in a pip SSL error means the macOS trust check failed, not the network. Try `--use-deprecated=legacy-certs` before touching the network list.
- **Notes to review:** [ISSUE-003](ISSUE-003_npm-install-refused_12012026.md) and [ISSUE-005](ISSUE-005_python-lookup-incomplete-read_12012026.md), the earlier sandbox network problems
