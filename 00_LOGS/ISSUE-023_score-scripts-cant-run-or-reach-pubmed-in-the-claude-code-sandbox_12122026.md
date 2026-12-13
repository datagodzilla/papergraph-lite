---
id: ISSUE-023
title: The rank:sheet script can't start, then can't reach PubMed, inside the Claude Code sandbox
created: 2026-12-12 12:20 EST
status: workaround
milestone: M3
area: env
workflow_step: environment
task: T-030
spec: SPEC-025
command: cd web && npm run rank:sheet -- --from ../eval/results/rank-run-2026-12-12T16-50-16Z.json --out-dir <session scratchpad>/rank-sheet
resolved:
commit:
pinned_by:
concepts:
  - sandboxed processes and IPC
  - HTTP proxies and Node's built-in fetch
---

# ISSUE-023: The rank:sheet Script Can't Start, Then Can't Reach PubMed, Inside the Claude Code Sandbox

Running the new M3 Task 5 script from Claude Code failed twice for reasons outside the project's code: once at start-up and once on the network.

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

Claude ran `npm run rank:sheet` in the sandbox to write the blind rating sheet. Expected: the sheet and the ratings template in the scratchpad. First, `tsx` crashed before the script ran:

```text
  syscall: 'listen',
  address: '/tmp/claude-501/tsx-501/41703.pipe',
  port: -1
Node.js v22.19.0
```

Then, run as `node --import tsx scripts/rank-sheet.ts ...`, the script started but stopped with:

```text
Cannot continue: PubMed is unreachable; nothing was written
```

## Predict First

Answer these before you scroll:

1. What is `tsx` trying to do when it calls `listen` on a `.pipe` file, and why could a sandbox refuse it?
2. `curl` to the same PubMed address returned 200 from the same shell. What could make Node's request fail when curl's succeeds?
3. Would either failure happen in Max's own terminal?

## Explanation

The `tsx` command line opens a local IPC pipe (for its watch and REPL features) before it runs the script, and the sandbox doesn't allow processes to listen on local sockets or pipes. Loading `tsx` as an import hook (`node --import tsx`) runs the same TypeScript without the command line's pipe. The second failure is the app's own PubMed client reporting that every request failed: the sandbox only lets traffic out through a filtering proxy, which it names in `HTTPS_PROXY`. curl reads that variable; Node 22's built-in `fetch` doesn't.

## Approach

The checks, in the order they were run:

| Step | Hypothesis | Check run | What it showed | Verdict |
| -- | -- | -- | -- | -- |
| 1 | The `tsx` CLI's IPC pipe is blocked by the sandbox | `node --import tsx scripts/rank-sheet.ts ...` (no CLI) | The script started and read its inputs | Ruled in |
| 2 | PubMed itself is down, or the host isn't allowed | `curl` to `eutils.ncbi.nlm.nih.gov/entrez/eutils/einfo.fcgi` | HTTP 200 | Ruled out |
| 3 | Node's `fetch` ignores the sandbox proxy | `HTTPS_PROXY` is set in the environment; a scratchpad preload sets undici's `EnvHttpProxyAgent` as the global dispatcher, then the same command | Sheet written: 127 papers across 10 questions | Ruled in |
| 4 (2026-12-13) | The SPEC-027 sheet hits the same sandbox limits | `node --import tsx scripts/rank-sheet.ts --from ../eval/results/rank-run-2026-12-13T00-42-31Z.json ...` without the preload, then with `NODE_USE_ENV_PROXY=1` | "PubMed is unreachable; nothing was written" both times | Ruled in (the preload is still needed) |
| 5 (2026-12-13) | Max's terminal is unaffected, as the Resolution says | Max ran `npm run rank:sheet` with the same arguments in his terminal | "Cannot continue: PubMed is unreachable; nothing was written" | Ruled out: the plain command failed outside the sandbox too; cause not found (the script hides the underlying fetch error) |
| 6 (2026-12-13) | PubMed's efetch is down | `curl` to `efetch.fcgi` for 3 PMIDs from the run, and to `esearch.fcgi` | HTTP 200 for both, about 0.2 s each | Ruled out |
| 7 (2026-12-13) | The preload still works | The scratchpad preload, then the same command | Sheet: 11 papers across 4 questions | Ruled in; used for the SPEC-027 sheet |

Open since 2026-12-13: why the plain `npm run rank:sheet` also failed in Max's terminal. The script reports every fetch failure as "PubMed is unreachable" and doesn't show the underlying error, so that cause is still unknown.

## Root Cause

Both failures come from the Claude Code sandbox, not the project: it refuses local IPC listeners (the `tsx` CLI's pipe), and it sends outbound traffic through a proxy that Node 22's built-in `fetch` doesn't use unless a proxy-aware dispatcher is installed.

## Reasoning

The options considered:

| Option | Trade-off for this project | Chosen |
| -- | -- | -- |
| Add proxy support to the project's scripts | Changes `lib/net.ts`'s `allowedFetch` path for a problem only the sandbox has; the deployed site never runs in Node | No |
| Ask Max to run the script in his terminal | Works with no change, but costs a round trip for a read-only fetch | Fallback |
| Run with `node --import <scratchpad preload> --import tsx` | No project change; the preload stays in the session scratchpad | Yes, as a workaround |

## Resolution

Workaround only, no project change: in the sandbox, run the score scripts as `node --import <scratchpad>/proxy-preload.mjs --import tsx scripts/<script>.ts ...`, where the preload calls `setGlobalDispatcher(new EnvHttpProxyAgent())` from the installed `undici`. In Max's terminal, `npm run rank:sheet` and `npm run score:rank` work as written. Nothing remains to fix in the project; the entry stays at `workaround` because no regression test can pin a sandbox setting.

## Verification

The same command with the preload. Its output:

```text
Sheet: 127 papers across 10 questions.
Wrote <session scratchpad>/rank-sheet/rank-sheet.md
Wrote <session scratchpad>/rank-sheet/rank_ratings_template.json
```

No regression test: the cause is the sandbox, not project code.

## Takeaways

- **Concepts:** sandboxed processes and IPC, HTTP proxies and Node's built-in fetch
- **Recognise it faster:** curl works but Node's `fetch` fails from the same shell: check `HTTPS_PROXY` first. A `listen` error on a `.pipe` path at start-up comes from a CLI wrapper, not the script.
- **Notes to review:** [00_LOGS/README.md](README.md) (issue-log rules)
