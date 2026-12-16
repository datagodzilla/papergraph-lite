import { createHash } from "node:crypto";
import type { ScorerWeights } from "@/lib/evidence/metric-scorer";

/** sha256 (hex) of the weights' JSON text. Node only: the page never imports this file. */
export function weightsSha256(weights: ScorerWeights): string {
  return createHash("sha256").update(JSON.stringify(weights)).digest("hex");
}
