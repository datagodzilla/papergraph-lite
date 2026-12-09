import path from "node:path";

/** The shared Chrome profile (and so the model cache): MODEL_TRIAL_CACHE_DIR, else a fixed folder under the temp dir. Never deleted by the trial. */
export function cacheDir(env: string | undefined, tmp: string): string {
  return env ? env : path.join(tmp, "papergraph-model-trial-cache");
}

/**
 * The browser keeps cached weights per origin, and an origin includes the port, so the local harness server must
 * listen on the same port every run or the cache would never be warm.
 */
export const HARNESS_PORT_DEFAULT = 47831;
export function harnessPort(env: string | undefined): number {
  const n = Number(env);
  return Number.isInteger(n) && n > 1024 && n < 65536 ? n : HARNESS_PORT_DEFAULT;
}

/** Every run's full log (stage lines, page errors, crashes, the outer error), overwritten each run. Outside the repo. */
export function runLogPath(tmp: string): string {
  return path.join(tmp, "papergraph-model-trial-last-run.log");
}
