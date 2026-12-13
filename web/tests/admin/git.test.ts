import { describe, expect, it } from "vitest";
import { findAddedCommit, findAddedCommits } from "@/lib/admin/git";

describe("findAddedCommit", () => {
  it("returns the short hash git prints", () => {
    expect(findAddedCommit("/x/file.json", () => "abc1234\n")).toBe("abc1234");
  });

  it("returns null when git prints nothing", () => {
    expect(findAddedCommit("/x/file.json", () => "")).toBeNull();
    expect(findAddedCommit("/x/file.json", () => "\n")).toBeNull();
  });

  it("asks git for the adding commit only", () => {
    let seen: string[] = [];
    findAddedCommit("/x/file.json", (args) => {
      seen = args;
      return "abc1234";
    });
    expect(seen).toEqual(["log", "--diff-filter=A", "--format=%h", "-1", "--", "/x/file.json"]);
  });
});

describe("findAddedCommits (one git call for a folder)", () => {
  // The real layout of `git log --diff-filter=A --format=%h --name-only -- dir`, newest commit first:
  // a hash, a blank line, the files, then the next hash with no separator.
  const out = [
    "d1101fe",
    "",
    "eval/results/b.json",
    "7e69288",
    "",
    "eval/results/a.json",
    "eval/results/b.json",
    "ce9a3c4",
    "",
    "eval/results/c.json",
    "",
  ].join("\n");

  it("asks git once, for the adding commits and names under the folder", () => {
    const calls: string[][] = [];
    findAddedCommits("/x/results", (args) => (calls.push(args), out));
    expect(calls).toEqual([["log", "--diff-filter=A", "--format=%h", "--name-only", "--", "/x/results"]]);
  });

  it("keeps the first (newest) hash seen for each path", () => {
    const map = findAddedCommits("/x/results", () => out);
    expect(Object.fromEntries(map)).toEqual({
      "eval/results/a.json": "7e69288",
      "eval/results/b.json": "d1101fe",
      "eval/results/c.json": "ce9a3c4",
    });
  });

  it("gives an empty map for empty output", () => {
    expect(findAddedCommits("/x/results", () => "").size).toBe(0);
    expect(findAddedCommits("/x/results", () => "\n").size).toBe(0);
  });
});
