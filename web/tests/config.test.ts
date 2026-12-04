// SPEC-011 AC1: the metrics switch is a literal in config.ts, and one function combines it with the test-only build flag.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHOW_METRICS, metricsShown } from "@/lib/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("SHOW_METRICS (SPEC-011 D3)", () => {
  it("is exported and false", () => {
    expect(SHOW_METRICS).toBe(false);
  });

  it("is a literal in the source, never computed from the environment", () => {
    const src = readFileSync(join(process.cwd(), "lib", "config.ts"), "utf8");
    expect(src).toMatch(/export const SHOW_METRICS(: boolean)? = false;/);
  });
});

describe("metricsShown()", () => {
  it("is false when the test-only flag is unset or not 1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_METRICS", "");
    expect(metricsShown()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_METRICS", "0");
    expect(metricsShown()).toBe(false);
  });

  it("is true when the test-only flag is 1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_METRICS", "1");
    expect(metricsShown()).toBe(true);
  });
});
