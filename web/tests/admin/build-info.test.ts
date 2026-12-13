import { describe, expect, it } from "vitest";
import { buildInfo } from "@/lib/admin/build-info";
import { SHOW_ANSWER, SHOW_MEDCPT, SHOW_METRICS } from "@/lib/config";

const now = new Date("2026-12-13T10:00:00Z");
const noGit = () => {
  throw new Error("git should not be called");
};
const ci = {
  GITHUB_ACTIONS: "true",
  GITHUB_SHA: "0123456789abcdef0123456789abcdef01234567",
  GITHUB_SERVER_URL: "https://github.com",
  GITHUB_REPOSITORY: "owner/repo",
  GITHUB_RUN_ID: "4242",
};

describe("buildInfo", () => {
  it("is local with no GITHUB_ACTIONS, using git rev-parse", () => {
    let seen: string[] = [];
    const info = buildInfo({}, (args) => {
      seen = args;
      return "abc1234";
    }, now);
    expect(seen).toEqual(["rev-parse", "--short", "HEAD"]);
    expect(info.kind).toBe("local");
    expect(info.commit).toBe("abc1234");
    expect(info.runUrl).toBeNull();
    expect(info.builtAt).toBe("2026-12-13T10:00:00.000Z");
  });

  it("gives no run link when a CI run variable is missing, never \"undefined/…\" (M4-T4a)", () => {
    for (const key of ["GITHUB_SERVER_URL", "GITHUB_REPOSITORY", "GITHUB_RUN_ID"] as const) {
      const env: Record<string, string | undefined> = { ...ci, GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/main" };
      delete env[key];
      expect(buildInfo(env, noGit, now).runUrl, key).toBeNull();
    }
  });

  it("is a deploy build only for a push to main, with the run link", () => {
    const info = buildInfo({ ...ci, GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/main" }, noGit, now);
    expect(info.kind).toBe("deploy");
    expect(info.commit).toBe("0123456");
    expect(info.runUrl).toBe("https://github.com/owner/repo/actions/runs/4242");
  });

  it("is not a deploy build for a pull request", () => {
    const info = buildInfo({ ...ci, GITHUB_EVENT_NAME: "pull_request", GITHUB_REF: "refs/pull/7/merge" }, noGit, now);
    expect(info.kind).toBe("ci-not-deploy");
    expect(info.runUrl).toBe("https://github.com/owner/repo/actions/runs/4242");
  });

  it("is not a deploy build for a push to another branch", () => {
    const info = buildInfo({ ...ci, GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/dev" }, noGit, now);
    expect(info.kind).toBe("ci-not-deploy");
  });

  it("reports the three switch constants", () => {
    expect(buildInfo({}, () => "abc1234", now).switches).toEqual({
      metrics: SHOW_METRICS,
      answer: SHOW_ANSWER,
      medcpt: SHOW_MEDCPT,
    });
  });
});
