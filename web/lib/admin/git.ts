import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { GitExec } from "./types";

// web/lib/admin/ -> web/lib/ -> web/ -> repository root
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** The real git, run from the repository root. Read-only calls only. */
export const realGitExec: GitExec = (args) => execFileSync("git", args, { encoding: "utf8", cwd: repoRoot });

/** Short hash of the commit that added `file`, or null when git prints nothing (SPEC-029 D11). */
export function findAddedCommit(file: string, exec: GitExec): string | null {
  const out = exec(["log", "--diff-filter=A", "--format=%h", "-1", "--", file]).trim();
  return out === "" ? null : out;
}
