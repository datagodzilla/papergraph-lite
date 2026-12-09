import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ALLOWED_ORIGINS } from "../lib/config";
import { OriginNotAllowedError, allowedFetch, cspContent } from "../lib/net";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response("ok"));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("allowedFetch", () => {
  it("rejects origins that are not on the list, without calling fetch", async () => {
    await expect(allowedFetch("https://example.org/x")).rejects.toThrow(OriginNotAllowedError);
    await expect(allowedFetch("https://eutils.ncbi.nlm.nih.gov.evil.test/")).rejects.toThrow(
      OriginNotAllowedError,
    );
    await expect(allowedFetch("http://icite.od.nih.gov/api/pubs")).rejects.toThrow(
      OriginNotAllowedError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects look-alikes of the answer-model hosts (SPEC-014 D3)", async () => {
    await expect(allowedFetch("https://huggingface.co.evil.test/x")).rejects.toThrow(OriginNotAllowedError);
    await expect(allowedFetch("https://cdn.hf.co/x")).rejects.toThrow(OriginNotAllowedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a URL that cannot be parsed", async () => {
    await expect(allowedFetch("not a url")).rejects.toThrow(OriginNotAllowedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("allows both outside origins and forces safe fetch options", async () => {
    await allowedFetch("https://icite.od.nih.gov/api/pubs?pmids=1");
    await allowedFetch("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const init = fetchMock.mock.calls[0][1];
    expect(init.redirect).toBe("error");
    expect(init.credentials).toBe("omit");
    expect(init.referrerPolicy).toBe("no-referrer");
  });

  it("lets the required options win over whatever the caller passes", async () => {
    await allowedFetch("https://icite.od.nih.gov/api/pubs", {
      method: "POST",
      redirect: "follow",
      credentials: "include",
      referrerPolicy: "unsafe-url",
    });
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("error");
    expect(init.credentials).toBe("omit");
    expect(init.referrerPolicy).toBe("no-referrer");
  });

  it("allows the site's own origin when there is a location, and only then", async () => {
    await expect(allowedFetch("https://papergraph.test/data.json")).rejects.toThrow(
      OriginNotAllowedError,
    );
    vi.stubGlobal("location", { origin: "https://papergraph.test" });
    await allowedFetch("https://papergraph.test/data.json");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(allowedFetch("https://papergraph.test.evil.test/")).rejects.toThrow(
      OriginNotAllowedError,
    );
  });
});

describe("cspContent", () => {
  it("lists every allowed origin in connect-src and locks down objects", () => {
    const csp = cspContent();
    for (const o of ALLOWED_ORIGINS) expect(csp).toContain(o);
    // SPEC-014 D3: the three answer-model origins the trial recorded, and nothing else.
    expect(ALLOWED_ORIGINS).toEqual([
      "https://eutils.ncbi.nlm.nih.gov",
      "https://icite.od.nih.gov",
      "https://huggingface.co",
      "https://raw.githubusercontent.com",
      "https://us.aws.cdn.hf.co",
    ]);
    expect(csp).toMatch(
      /connect-src 'self' https:\/\/eutils\.ncbi\.nlm\.nih\.gov https:\/\/icite\.od\.nih\.gov https:\/\/huggingface\.co https:\/\/raw\.githubusercontent\.com https:\/\/us\.aws\.cdn\.hf\.co(;|$)/,
    );
    expect(csp).toContain("object-src 'none'");
    // SPEC-015 D1: WebAssembly may compile (the answer model's library); JavaScript eval stays blocked.
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("default-src 'self'");
  });
});
