// SPEC-025 A2, SPEC-027 D4 (M4): the allowlist inside the MedCPT worker. The site's content security policy is a <meta>
// tag, which a worker loaded from a URL doesn't inherit, so the worker swaps these guards in before transformers.js
// loads. What is covered: `fetch` (makeGuardedFetch) and `importScripts` (guardImportScripts). A redirect is checked on
// its final address only, because a worker can't see each hop; the live check covers the hosts in between
// (SPEC-027 D4 M4/M5). Nothing else, such as a nested worker or a WebSocket, is guarded here.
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
  return async (rawInput, init) => {
    // A plain copy of a Request: a subclass can override its `url` getter, but the copy's url is the real one.
    const input = rawInput instanceof Request ? new Request(rawInput) : rawInput;
    let url: URL;
    try {
      url = new URL(urlOf(input), siteOrigin);
    } catch {
      throw new OriginNotAllowedError(urlOf(input));
    }
    if (!allowed(url.origin)) throw new OriginNotAllowedError(url.href);
    const options: RequestInit = { ...init, redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer" };
    // The copy keeps the Request's method, headers and body; its URL is already absolute and has just passed the check.
    const response = await base(input instanceof Request ? input : url.href, options);
    if (response.url && !allowed(new URL(response.url).origin)) throw new OriginNotAllowedError(response.url);
    return response;
  };
}

/**
 * Replaces `scope.importScripts` (when the worker has one) with a version that checks every URL first. If any URL is
 * off the list it throws OriginNotAllowedError and the original is not called at all. Module workers have no
 * importScripts, so nothing changes for them.
 *
 * Args:
 *   scope: The worker's global scope.
 *   siteOrigin: The site's origin; relative addresses resolve against it.
 */
export function guardImportScripts(scope: { importScripts?: (...urls: string[]) => void }, siteOrigin: string): void {
  const original = scope.importScripts;
  if (typeof original !== "function") return;
  const allowed = (origin: string) => origin === siteOrigin || ALLOWED_ORIGINS.includes(origin);
  scope.importScripts = (...urls: string[]) => {
    // Stringify once: the strings checked are the strings passed on (not url.href, which would change how a
    // relative path resolves natively).
    const strs = urls.map(String);
    for (const raw of strs) {
      let url: URL;
      try {
        url = new URL(raw, siteOrigin);
      } catch {
        throw new OriginNotAllowedError(raw);
      }
      if (!allowed(url.origin)) throw new OriginNotAllowedError(url.href);
    }
    return original.apply(scope, strs);
  };
}
