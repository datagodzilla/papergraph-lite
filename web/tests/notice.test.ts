// SPEC-014 AC4: the Llama 3.2 Community License asks for its Notice text and the licence wherever the model is made
// available (s.1.b.i(A), (iii)). The repository's NOTICE carries both.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const notice = readFileSync(join(__dirname, "..", "..", "NOTICE"), "utf8");

describe("NOTICE (SPEC-014 D4)", () => {
  it("carries Meta's Notice sentence word for word", () => {
    expect(notice).toContain(
      "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.",
    );
  });
  it("links the licence and the Acceptable Use Policy, and says Built with Llama", () => {
    expect(notice).toContain("https://www.llama.com/llama3_2/license/");
    expect(notice).toContain("https://www.llama.com/llama3_2/use-policy/");
    expect(notice).toContain("Built with Llama");
  });
});
