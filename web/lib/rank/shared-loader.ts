// SPEC-027 D3 / K1 and M7: one MedCPT scorer per page, loaded at most once at a time, with a time limit on loading and
// recovery from a crash. It holds no model code: the page passes in how to load (see components/results/rank-switch.tsx).
import type { PairScorer } from "@/lib/rank/medcpt";

/** How one load is started. It must stop work when `signal` aborts, and call `onCrash` if its worker dies after it is ready. */
export type ScorerLoad = (control: { signal: AbortSignal; onCrash: () => void }) => Promise<PairScorer>;

/** The load did not finish inside the budget (SPEC-027 D3). The page shows PubMed's order with the fallback label. */
export class MedcptLoadTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`MedCPT did not load within ${timeoutMs} ms`);
    this.name = "MedcptLoadTimeoutError";
  }
}

/**
 * Wraps `load` so that every caller shares one load. The time limit starts with the load, not with a caller, so turning
 * the switch off and on again never restarts it. A rejection, a timeout or a crash clears the cache, but only if that
 * load is still the current one; a late signal from a replaced load changes nothing.
 *
 * Args:
 *   load: Starts one load of the scorer.
 *   timeoutMs: The load budget in milliseconds, or null for none (the MedCPT eval build, which measures the load).
 */
export function makeSharedLoader(load: ScorerLoad, timeoutMs: number | null): () => Promise<PairScorer> {
  let current: Promise<PairScorer> | null = null;

  return () => {
    if (current) return current;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const promise: Promise<PairScorer> = new Promise<PairScorer>((resolve, reject) => {
      const forget = () => {
        if (current === promise) current = null;
      };
      let settled = false;
      if (timeoutMs !== null) {
        timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          forget();
          abort.abort();
          reject(new MedcptLoadTimeoutError(timeoutMs));
        }, timeoutMs);
      }
      load({ signal: abort.signal, onCrash: forget }).then(
        (scorer) => {
          clearTimeout(timer);
          if (settled) return; // the budget already ran out: stays rejected
          settled = true;
          resolve(scorer);
        },
        (error: unknown) => {
          clearTimeout(timer);
          if (settled) return;
          settled = true;
          forget();
          reject(error instanceof Error ? error : new Error(String(error)));
        },
      );
    });
    current = promise;
    return promise;
  };
}

/** SPEC-027 D3: 4 times the measured cold load, rounded up to the next 30 s. Returns seconds. */
export function loadBudgetFromColdLoad(coldLoadMs: number): number {
  return Math.ceil((4 * coldLoadMs) / 1000 / 30) * 30;
}
