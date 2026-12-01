import { describe, expect, it } from "vitest";

import { checkCspFirst, moveCspFirst } from "../scripts/csp-first.mjs";

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src &#x27;self&#x27;; object-src &#x27;none&#x27;"/>`;
const CHARSET = `<meta charSet="utf-8"/>`;
const CSS = `<link rel="stylesheet" href="/a.css"/>`;
const SCRIPT = `<script src="/a.js" async=""></script>`;
const page = (head: string, body = "<body>hi</body>") => `<!DOCTYPE html><html><head>${head}</head>${body}</html>`;

describe("moveCspFirst", () => {
  it("moves the tag before every resource, unchanged", () => {
    const out = moveCspFirst(page(`${CSS}${SCRIPT}<title>t</title>${CSP}`));
    expect(out).toBe(page(`${CSP}${CSS}${SCRIPT}<title>t</title>`));
  });

  it("puts the tag right after a charset meta that comes first", () => {
    const out = moveCspFirst(page(`${CHARSET}${CSS}${CSP}`));
    expect(out).toBe(page(`${CHARSET}${CSP}${CSS}`));
  });

  it("changes nothing on a second run", () => {
    const input = page(`${CHARSET}${CSS}${SCRIPT}${CSP}`);
    const once = moveCspFirst(input);
    expect(once).not.toBe(input);
    expect(moveCspFirst(once)).toBe(once);
  });

  it("fails when there is no CSP tag", () => {
    expect(() => moveCspFirst(page(`${CHARSET}${CSS}`))).toThrow(/CSP/);
  });

  it("fails when there are two CSP tags", () => {
    expect(() => moveCspFirst(page(`${CSP}${CSS}${CSP}`))).toThrow(/CSP/);
  });

  it("fails when there is no head", () => {
    expect(() => moveCspFirst(`<html><body>${CSP}</body></html>`)).toThrow(/head/);
  });

  it("ignores tag-like text inside an inline script", () => {
    const fake = `<script>var s='${CSP}';</script>`;
    const out = moveCspFirst(page(`${fake}${CSS}${CSP}`));
    expect(out).toBe(page(`${CSP}${fake}${CSS}`));
    expect(() => moveCspFirst(page(`${fake}${CSS}`))).toThrow(/CSP/);
  });
});

describe("checkCspFirst", () => {
  it("lists a resource that loads before the tag", () => {
    expect(checkCspFirst(page(`${CSS}${CSP}`)).length).toBeGreaterThan(0);
    expect(checkCspFirst(page(`${SCRIPT}${CHARSET}${CSP}`)).length).toBeGreaterThan(0);
  });

  it("accepts the tag first, or right after the charset meta", () => {
    expect(checkCspFirst(page(`${CSP}${CSS}`))).toEqual([]);
    expect(checkCspFirst(page(`${CHARSET}${CSP}${CSS}${SCRIPT}`))).toEqual([]);
  });

  it("reports missing and doubled tags", () => {
    expect(checkCspFirst(page(CSS)).length).toBeGreaterThan(0);
    expect(checkCspFirst(page(`${CSP}${CSP}`)).length).toBeGreaterThan(0);
    expect(checkCspFirst("<html></html>").length).toBeGreaterThan(0);
  });
});
