import { describe, expect, it } from "vitest";
import { findAddedCommit } from "@/lib/admin/git";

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
