/**
 * replay-summary-check - SPEC-032 D1: run the stricter summary check over graded summary sentences, offline.
 *
 *   node --import tsx scripts/replay-summary-check.ts --from <graded replay file outside the repo>
 *
 * The file is a JSON list of ReplayItem (lib/answer/summary-replay.ts). It holds abstract text, so it never goes in
 * the repo; this script prints counts only. Exit codes: 0 gate passed, 1 gate failed, 3 invalid input.
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";

import { formatReplay, parseReplayItems, replay } from "@/lib/answer/summary-replay";

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { from: { type: "string" } }, strict: true });
  if (!values.from) {
    console.error("Usage: replay-summary-check --from <replay file>");
    process.exitCode = 3;
    return;
  }
  const report = replay(parseReplayItems(JSON.parse(await readFile(values.from, "utf8"))));
  console.log(formatReplay(report));
  process.exitCode = report.gate.pass ? 0 : 1;
}

main().catch((e: unknown) => {
  // The message names an item index and field at most (parseReplayItems); never item text.
  console.error(`Cannot replay: ${e instanceof Error ? e.message : "unknown error"}; nothing was counted.`);
  process.exitCode = 3;
});
