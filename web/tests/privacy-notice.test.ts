// R17 follow-up (Task 5 minors): the privacy notice names every model host and the download size from config.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PrivacyNotice } from "@/components/privacy-notice";
import { ALLOWED_ORIGINS, ANSWER_MODEL_DOWNLOAD_MB } from "@/lib/config";

const PUBMED_SERVICES = ["eutils.ncbi.nlm.nih.gov", "icite.od.nih.gov"];
const notice = () => renderToStaticMarkup(createElement(PrivacyNotice, { id: "n" }));

// These cover the notice with the answer shown, as in the answer test builds (SPEC-019 D4).
describe("PrivacyNotice model hosts and size", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/config");
    vi.resetModules();
  });

  it("names every allowed origin that is not PubMed or iCite, including us.aws.cdn.hf.co", () => {
    const hosts = ALLOWED_ORIGINS.map((o) => new URL(o).hostname).filter((h) => !PUBMED_SERVICES.includes(h));
    expect(hosts).toContain("us.aws.cdn.hf.co");
    const html = notice();
    for (const h of hosts) expect(html, h).toContain(h);
  });

  it("states the size from ANSWER_MODEL_DOWNLOAD_MB", () => {
    expect(notice()).toContain(`about ${(ANSWER_MODEL_DOWNLOAD_MB / 1000).toFixed(1)} GB`);
  });

  it("follows config: a changed size and a new model host show up without editing the notice", async () => {
    vi.resetModules();
    vi.doMock("@/lib/config", async (orig) => {
      const real = await orig<typeof import("@/lib/config")>();
      return {
        ...real,
        ANSWER_MODEL_DOWNLOAD_MB: 2500,
        ALLOWED_ORIGINS: [...real.ALLOWED_ORIGINS, "https://models.example.test"],
      };
    });
    const { PrivacyNotice: Fresh } = await import("@/components/privacy-notice");
    const html = renderToStaticMarkup(createElement(Fresh, { id: "n" }));
    expect(html).toContain("about 2.5 GB");
    expect(html).not.toContain("1.8 GB");
    expect(html).toContain("models.example.test");
  });
});

// DECISION-SHOW-ANSWER-ON-20261217: the public site shows the answer, so its notice names the model hosts and the
// download size without the test-only flag.
describe("PrivacyNotice on the public site (DECISION-SHOW-ANSWER-ON-20261217)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("names every model host, the size and Built with Llama without the test-only flag", () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_SHOW_ANSWER", "");
    const html = notice();
    expect(html).toContain("Hugging Face");
    expect(html).toContain("Built with Llama");
    expect(html).toContain(`about ${(ANSWER_MODEL_DOWNLOAD_MB / 1000).toFixed(1)} GB`);
    for (const o of ALLOWED_ORIGINS) {
      const h = new URL(o).hostname;
      if (!PUBMED_SERVICES.includes(h)) expect(html, h).toContain(h);
    }
  });
});

// SPEC-019 D3 (ISSUE-020, CI run 48473857266): with the answer off, the notice says nothing about the answer or its
// model hosts, because the site never contacts them. The search paragraphs stay. Since
// DECISION-SHOW-ANSWER-ON-20261217 the off state is the rollback, reached by mocking answerShown().
describe("PrivacyNotice with the answer off (SPEC-019, rollback)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/config");
    vi.resetModules();
  });

  it("has no model paragraph, no Built with Llama and no model host, and keeps the PubMed and iCite text", async () => {
    vi.resetModules();
    vi.doMock("@/lib/config", async (orig) => {
      const real = await orig<typeof import("@/lib/config")>();
      return { ...real, answerShown: () => false };
    });
    const { PrivacyNotice: Off } = await import("@/components/privacy-notice");
    const html = renderToStaticMarkup(createElement(Off, { id: "n" }));
    expect(html).not.toContain("Built with Llama");
    expect(html).not.toMatch(/short answer/i);
    expect(html).not.toContain("Hugging Face");
    for (const o of ALLOWED_ORIGINS) {
      const h = new URL(o).hostname;
      if (!PUBMED_SERVICES.includes(h)) expect(html, h).not.toContain(h);
    }
    expect(html).toContain("Please don&#x27;t enter patient information.");
    expect(html).toContain("PubMed (NCBI)");
    expect(html).toContain("NIH");
  });
});
