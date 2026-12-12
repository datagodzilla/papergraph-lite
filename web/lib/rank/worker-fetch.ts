// SPEC-025 A2: the allowlist inside the MedCPT worker. The site's content security policy is a <meta> tag, which a
// worker loaded from a URL doesn't inherit, so the worker swaps this guard in for fetch before transformers.js loads.
import { ALLOWED_ORIGINS } from "@/lib/config";
import { OriginNotAllowedError } from "@/lib/net";

type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function urlOf(input: string | URL | Request): string {
  return typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
}

/**
 * Wraps `base` so it reaches only `siteOrigin` and ALLOWED_ORIGINS. Unlike the page's allowedFetch it follows
 * redirects (Hugging Face sends file downloads to its storage host), then rejects a response that ended off the list.
 *
 * Args:
 *   base: The worker's own fetch.
 *   siteOrigin: The site's origin; relative addresses (the ONNX runtime's /ort/ files) resolve against it.
 */
export function makeGuardedFetch(base: Fetch, siteOrigin: string): Fetch {
  const allowed = (origin: string) => origin === siteOrigin || ALLOWED_ORIGINS.includes(origin);
  return async (input, init) => {
    let url: URL;
    try {
      url = new URL(urlOf(input), siteOrigin);
    } catch {
      throw new OriginNotAllowedError(urlOf(input));
    }
    if (!allowed(url.origin)) throw new OriginNotAllowedError(url.href);
    const response = await base(url.href, { ...init, redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer" });
    if (response.url && !allowed(new URL(response.url).origin)) throw new OriginNotAllowedError(response.url);
    return response;
  };
}
