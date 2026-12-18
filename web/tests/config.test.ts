// SPEC-011 AC1: the metrics switch is a literal in config.ts, and one function combines it with the test-only build flag.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { prebuiltAppConfig } from "@mlc-ai/web-llm";

import { checkInput } from "@/lib/guards/input";
import { checkScope } from "@/lib/guards/scope";

import {
  ALLOWED_ORIGINS,
  ANSWER_MODEL_DOWNLOAD_MB,
  ANSWER_MODEL_ID,
  EXAMPLE_QUESTIONS,
  EVAL_RANK_TIMEOUT_S,
  MEDCPT_DTYPE,
  MEDCPT_MODEL_REPO,
  MEDCPT_REVISION,
  METRIC_LABEL_TIMEOUT_S,
  RANK_TIMEOUT_S,
  SHOW_ANSWER,
  SHOW_MEDCPT,
  SHOW_METRICS,
  answerMetricsShown,
  answerShown,
  medcptPinned,
  medcptShown,
  metricLabelTimeoutS,
  metricsShown,
  rankTimeoutS,
} from "@/lib/config";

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

// SPEC-019 D1 as changed by DECISION-SHOW-ANSWER-ON-20261217: the answer is on for the public site.
describe("SHOW_ANSWER (SPEC-019 D1, DECISION-SHOW-ANSWER-ON-20261217)", () => {
  it("is exported and true", () => {
    expect(SHOW_ANSWER).toBe(true);
  });

  it("is a literal in the source, never computed from the environment", () => {
    const src = readFileSync(join(__dirname, "..", "lib", "config.ts"), "utf8");
    expect(src).toMatch(/export const SHOW_ANSWER(: boolean)? = true;/);
  });
});

describe("answerShown() (SPEC-019 D2)", () => {
  it("is true without the test-only flag, as on the public site", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    expect(answerShown()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "0");
    expect(answerShown()).toBe(true);
  });

  it("is true when the test-only flag is 1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    expect(answerShown()).toBe(true);
  });

  it("still combines the switch with the flag, so setting SHOW_ANSWER back to false turns the answer off (rollback)", () => {
    const src = readFileSync(join(__dirname, "..", "lib", "config.ts"), "utf8");
    expect(src).toContain('return SHOW_ANSWER || process.env.NEXT_PUBLIC_TEST_SHOW_ANSWER === "1";');
  });
});

describe("answerMetricsShown() (SPEC-030 D2)", () => {
  it("is true on the public site: the answer is shown and SHOW_ANSWER_METRICS is true", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    expect(answerMetricsShown()).toBe(true);
  });

  it("is true when the answer is shown through the test-only flag", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
    expect(answerMetricsShown()).toBe(true);
  });

  it("still follows answerShown(), so the scores leave with the answer on a rollback (SPEC-030 D1)", () => {
    const src = readFileSync(join(__dirname, "..", "lib", "config.ts"), "utf8");
    expect(src).toContain("return answerShown() && SHOW_ANSWER_METRICS;");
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

// SPEC-025 D9: the MedCPT switch is off on deployed builds; only the test-only flag shows it.
describe("SHOW_MEDCPT and medcptShown() (SPEC-025 D9, AC1)", () => {
  it("SHOW_MEDCPT is a literal false in the source", () => {
    expect(SHOW_MEDCPT).toBe(false);
    const src = readFileSync(join(process.cwd(), "lib", "config.ts"), "utf8");
    expect(src).toMatch(/export const SHOW_MEDCPT(: boolean)? = false;/);
  });

  it("medcptShown() is true only with NEXT_PUBLIC_TEST_MEDCPT=1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    expect(medcptShown()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "0");
    expect(medcptShown()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    expect(medcptShown()).toBe(true);
  });
});

describe("ranking budget (SPEC-025 D4, A3)", () => {
  it("the site keeps 60 s and the eval build gets 180 s", () => {
    expect(RANK_TIMEOUT_S).toBe(60);
    expect(EVAL_RANK_TIMEOUT_S).toBe(180);
  });

  it("rankTimeoutS() gives the eval budget only with NEXT_PUBLIC_TEST_MEDCPT=1", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "");
    expect(rankTimeoutS()).toBe(60);
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "0");
    expect(rankTimeoutS()).toBe(60);
    vi.stubEnv("NEXT_PUBLIC_TEST_MEDCPT", "1");
    expect(rankTimeoutS()).toBe(180);
  });
});

// SPEC-025 D1: Max uploaded the converted file on 2026-12-12 (plan Task 4); the site loads it by repository commit.
describe("MedCPT model pins (SPEC-025 D1, D3)", () => {
  it("pin the uploaded repository at its fp16 commit (SPEC-027 D1), and medcptPinned() says so", () => {
    expect(MEDCPT_MODEL_REPO).toBe("datagodzilla/MedCPT-Cross-Encoder-ONNX");
    expect(MEDCPT_REVISION).toMatch(/^[0-9a-f]{40}$/); // a commit, never a branch name such as "main"
    expect(MEDCPT_REVISION).toBe("df98c9787f19058d557407b362beff54e608c0b0"); // SPEC-027 D1: was cfc791bc... (8-bit)
    expect(MEDCPT_DTYPE).toBe("fp16"); // SPEC-027 D1: was "q8"
    expect(medcptPinned()).toBe(true);
  });

  it("the model host is already on the allowlist (D3: https://huggingface.co)", () => {
    expect(ALLOWED_ORIGINS).toContain("https://huggingface.co");
  });
});

describe("EXAMPLE_QUESTIONS (SPEC-030 D7)", () => {
  it("are the three questions, in order", () => {
    expect([...EXAMPLE_QUESTIONS]).toEqual([
      "How well does the LACE index predict hospital readmission compared with machine learning models?",
      "Does vitamin D supplementation reduce fracture risk in older adults?",
      "How do SGLT2 inhibitors compare with DPP-4 inhibitors for heart failure hospitalization in type 2 diabetes?",
    ]);
  });

  it("each passes the input guard and the scope guard, so a click never ends in a refusal", () => {
    for (const q of EXAMPLE_QUESTIONS) {
      expect(checkInput(q).ok).toBe(true);
      expect(checkScope(q).inScope).toBe(true);
    }
  });
});

describe("METRIC_LABEL_TIMEOUT_S (SPEC-031 D9)", () => {
  it("METRIC_LABEL_TIMEOUT_S is null until SPEC-031's amendment", () => {
    expect(METRIC_LABEL_TIMEOUT_S).toBeNull();
  });
});

// SPEC-031 D9, T5-R1: the test-only timeout flag; with neither the literal nor the flag set there is no timeout.
describe("metricLabelTimeoutS()", () => {
  it("is null without the test-only flag, and for a flag that is empty, 0, negative or not a number", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S", "");
    expect(metricLabelTimeoutS()).toBeNull();
    for (const bad of ["0", "-5", "abc"]) {
      vi.stubEnv("NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S", bad);
      expect(metricLabelTimeoutS()).toBeNull();
    }
  });

  it("is the flag's value when the flag is set", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_METRIC_LABEL_TIMEOUT_S", "120");
    expect(metricLabelTimeoutS()).toBe(120);
  });
});
