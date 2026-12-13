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

/** A path as `git log --name-only` prints it: relative to the repository root that `realGitExec` runs in, with "/". */
export function repoPathOf(abs: string): string {
  return path.relative(repoRoot, abs).split(path.sep).join("/");
}

/**
 * Short hash of the adding commit for every file under `dir`, from ONE `git log` (final review I1).
 * Keys are repository-relative paths (see repoPathOf). Git prints the newest commit first, so the first hash seen for a
 * path is kept, the same answer as `-1` in findAddedCommit. Layout: a hash, a blank line, the files, then the next hash
 * with no separator. A hash line is hex with no "/"; every path under a folder holds a "/".
 */
export function findAddedCommits(dir: string, exec: GitExec): Map<string, string> {
  const out = exec(["log", "--diff-filter=A", "--format=%h", "--name-only", "--", dir]);
  const found = new Map<string, string>();
  let hash = "";
  for (const raw of out.split("\n")) {
    const line = raw.trim();
    if (line === "") continue;
    if (/^[0-9a-f]{7,40}$/.test(line)) hash = line;
    else if (hash !== "" && !found.has(line)) found.set(line, hash);
  }
  return found;
}
