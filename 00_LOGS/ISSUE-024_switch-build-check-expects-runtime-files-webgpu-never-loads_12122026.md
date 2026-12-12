---
id: ISSUE-024
title: The switch-build check expects ONNX runtime files the WebGPU path never loads
created: 2026-12-12 18:27 EST
status: resolved
milestone: M3
area: build
workflow_step: rank
task: T-048
spec: SPEC-027
command: node scripts/check-medcpt-output.mjs out-medcpt-eval (with NEXT_PUBLIC_TEST_MEDCPT=1), read-only on the earlier eval build
resolved: 2026-12-12
commit:
pinned_by: web/tests/check-medcpt-output.test.ts
concepts:
  - onnxruntime-web build variants (jsep, asyncify, jspi, plain)
  - bundler-resolved package subpaths
  - spec facts checked against installed code
---

# ISSUE-024: The Switch-Build Check Expects ONNX Runtime Files the WebGPU Path Never Loads

The M8 build-output check (SPEC-027 D4) allows only `ort-wasm-simd-threaded.jsep.*` in a switch build. The WebGPU bundle that transformers.js loads uses only the `asyncify` files, so the eval build fails the check, and the jsep-only copy would leave the runtime without the file it fetches.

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

Task 7 of the SPEC-027 plan added `web/scripts/check-medcpt-output.mjs`. In switch mode it flags any `ort-wasm-simd-threaded*` file without `.jsep.`, and it requires `ort/ort-wasm-simd-threaded.jsep.{mjs,wasm}`. It also changed `web/scripts/build-medcpt-eval.mjs` to copy only the jsep files. The fresh builds couldn't run in the Claude Code sandbox (Turbopack can't bind a local port, the cause already recorded in ISSUE-001). So the check was run read-only on the earlier `web/out-medcpt-eval/`. It flagged the six non-jsep files in `ort/`, which the new copy filter removes, and a file in `_next/static/media/` that the filter can't remove:

```text
_next/static/media/ort-wasm-simd-threaded.asyncify.0phdreyubz4lg.wasm
_next/static/media/ort.webgpu.bundle.min.2gtd6ccrqc86p.mjs
```

## Predict First

Answer these before you scroll:

1. Why would a bundler put a runtime `.wasm` file in `_next/static/media/` when the app sets its own path for runtime files?
2. Are `jsep` and `asyncify` different devices, or different builds of the same device?
3. If the copy step keeps only the jsep files, what does the browser request when MedCPT loads, and what does it get?

## Explanation

onnxruntime-web ships several builds of its WebAssembly runtime. Each JavaScript bundle is compiled against one of them. The spec assumed the jsep files were "the WebGPU build". In the installed version, both `jsep` and `asyncify` can drive WebGPU, and which one is used depends on the bundle that gets imported. transformers.js imports the WebGPU bundle, and that bundle names only the asyncify files. The app sets `wasmPaths` to `/ort/`, so at load time the runtime asks for `/ort/ort-wasm-simd-threaded.asyncify.{mjs,wasm}`. A jsep-only `/ort/` folder would answer that request with a 404.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The build fails only because the sandbox blocks it | Implementer ran `npm run build` twice | `binding to a port – Operation not permitted (os error 1)` both times; the known ISSUE-001 cause | Ruled in for the build; doesn't explain the file names |
| 2 | Turbopack copies every runtime variant | Check run read-only on the earlier `out-medcpt-eval/` | `_next/static/media/` holds the asyncify wasm and `ort.webgpu.bundle.min.*.mjs` only, not every variant | Ruled out: it bundles one specific variant |
| 3 | transformers.js imports a WebGPU-specific bundle | `grep` of `node_modules/@huggingface/transformers/dist/transformers.web.js` for `onnxruntime-web` | It imports `onnxruntime-web/webgpu` | Ruled in |
| 4 | That bundle uses asyncify, not jsep | `grep -o "ort-wasm-simd-threaded[a-z.]*"` in `ort.webgpu.bundle.min.mjs` and `ort.all.bundle.min.mjs` | webgpu bundle: `asyncify.mjs` ×1, `asyncify.wasm` ×4, no jsep. all bundle: `jsep.mjs` ×1, `jsep.wasm` ×4 | Ruled in: the spec named the wrong variant |
| 5 | With asyncify, the eval build passes | Max ran `npm run build:medcpt-eval` (18:36); check in switch mode | `OK (switch build)` | Ruled in |
| 6 | The public build is clean too | Max ran `npm run build` (18:37); check in public mode | `FAIL (public build)`: `medcpt.worker.*.ts` and the asyncify wasm in `_next/static/media/`. The dynamic `import()` keeps the worker out of the first load, not out of `out/` | A second problem, fixed in Task 7 round 3 (below) |

## Root Cause

SPEC-027 D4 (M8), and the plan's Task 7 that follows it, state that the WebGPU runtime files are `ort-wasm-simd-threaded.jsep.*`. The installed onnxruntime-web's `webgpu` bundle, which transformers.js 4.3.2 imports, loads `ort-wasm-simd-threaded.asyncify.*` instead. The spec's fact was never checked against the installed package.

## Reasoning

The options considered (the decision belongs to Max, through a SPEC-027 amendment):

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| A. Amend D4 to name the asyncify files: the switch build holds only `ort-wasm-simd-threaded.asyncify.*`, the copy filter keeps only those, and the check enforces it | Matches what transformers.js loads today. No bundler aliasing. The check stays just as strict, with a corrected file name | Yes: Max chose it, 2026-12-12 18:33 (SPEC-027 amendment A1) |
| B. Keep jsep: alias `onnxruntime-web/webgpu` to the `all` bundle in `next.config.ts` | Overrides the library's own import, and that override must be kept through every transformers.js upgrade. The all bundle is larger. It also loads the CPU code path, which D4 says is gone | No |
| C. Allow both variants | Loosens the check. Ruled out: the plan says the check must not be loosened | No |

## Resolution

Max accepted SPEC-027 amendment A1 (decision AMEND-SPEC-027-A1-20261212). The switch build may hold only `ort-wasm-simd-threaded.asyncify.*`. `web/scripts/build-medcpt-eval.mjs` copies only `/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/`, and `web/scripts/check-medcpt-output.mjs` enforces the rule, just as strictly as before.

The first public build then showed the second problem (Approach step 6). Task 7 round 3 fixed it:
- `web/next.config.ts` always defines `NEXT_PUBLIC_TEST_MEDCPT` (`""` unless the caller sets it), so Next inlines it.
- `web/components/results/rank-switch.tsx` (`loadMedcptForBuild`) runs the worker import only inside `if (process.env.NEXT_PUBLIC_TEST_MEDCPT === "1")`. In a public build that folds to false and the worker graph is dropped.

The Claude Code sandbox still can't run Turbopack builds (ISSUE-001), so Max runs them in his terminal.

## Verification

Max ran `npm run build` (public, copy kept at 18:44) and then `npm run build:medcpt-eval` (18:45) after round 3. The check's output on each:

```text
check-medcpt-output: OK (public build)
check-medcpt-output: OK (switch build)
```

The public output holds no `medcpt.worker`, `ort-wasm*`, `ort.webgpu.bundle` or `turbopack-worker` file. The eval output holds `ort/ort-wasm-simd-threaded.asyncify.{mjs,wasm}`, the bundler's asyncify wasm and the worker.

Pinned by `web/tests/check-medcpt-output.test.ts` (the rules and the CLI) and `web/tests/rank/medcpt-build-guard.test.ts` (the build-time guard). Still to confirm in Task 10's live run: on WebGPU, the runtime requests only the asyncify files.

## Takeaways

- **Concepts:** onnxruntime-web build variants; package subpath imports (`onnxruntime-web/webgpu`) choose which runtime files a bundle fetches.
- **Recognise it faster:** before a spec names a runtime file, grep the bundle the library actually imports for the file names it fetches.
- **Notes to review:** SPEC-027 D4; `web/lib/rank/medcpt-scorer.ts` (`wasmPaths`).
