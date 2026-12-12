// M3 Task 4: the local test server must send the ONNX runtime's files with types the browser accepts. A module script
// served as application/octet-stream is refused, and WebAssembly streaming compile needs application/wasm, so the
// MedCPT live run would fall back for a reason that has nothing to do with the model. The server listens when
// imported, so its type table is read from the source.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(path.resolve(__dirname, "..", "scripts", "serve-static.mjs"), "utf8");

describe("serve-static.mjs content types", () => {
  it("serves .mjs as JavaScript and .wasm as application/wasm", () => {
    expect(src).toMatch(/"\.mjs":\s*"text\/javascript; charset=utf-8"/);
    expect(src).toMatch(/"\.wasm":\s*"application\/wasm"/);
  });
  it("keeps the existing types", () => {
    expect(src).toMatch(/"\.js":\s*"text\/javascript; charset=utf-8"/);
    expect(src).toMatch(/"\.html":\s*"text\/html; charset=utf-8"/);
  });
});
