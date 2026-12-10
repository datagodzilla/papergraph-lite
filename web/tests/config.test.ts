// SPEC-011 AC1: the metrics switch is a literal in config.ts, and one function combines it with the test-only build flag.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { prebuiltAppConfig } from "@mlc-ai/web-llm";

import { ANSWER_MODEL_DOWNLOAD_MB, ANSWER_MODEL_ID, SHOW_ANSWER, SHOW_METRICS, answerShown, metricsShown } from "@/lib/config";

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

describe("SHOW_ANSWER (SPEC-019 D1)", () => {
  it("is exported and false", () => {
    expect(SHOW_ANSWER).toBe(false);
  });

  it("is a literal in the source, never computed from the environment", () => {
    const src = readFileSync(join(__dirname, "..", "lib", "config.ts"), "utf8");
    expect(src).toMatch(/export const SHOW_ANSWER(: boolean)? = false;/);
  });
});

describe("answerShown() (SPEC-019 D2)", () => {
  it("is false when the test-only flag is unset or not 1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    expect(answerShown()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "0");
    expect(answerShown()).toBe(false);
  });

  it("is true when the test-only flag is 1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    expect(answerShown()).toBe(true);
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

// SPEC-014 AC1: the pinned answer model and its download estimate.
describe("answer model (SPEC-014 D1, D2)", () => {
  it("pins Llama-3.2-3B and the 1800 MB estimate", () => {
    expect(ANSWER_MODEL_ID).toBe("Llama-3.2-3B-Instruct-q4f16_1-MLC");
    expect(ANSWER_MODEL_DOWNLOAD_MB).toBe(1800);
  });
  it("is a model the installed web-llm package lists, with the SPEC-014 weights and library hosts", () => {
    const entry = prebuiltAppConfig.model_list.find((m) => m.model_id === ANSWER_MODEL_ID);
    expect(entry).toBeDefined();
    expect(new URL(entry!.model).origin).toBe("https://huggingface.co");
    expect(new URL(entry!.model_lib).origin).toBe("https://raw.githubusercontent.com");
  });
});
