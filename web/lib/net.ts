import { ALLOWED_ORIGINS } from "./config";

/** Thrown when a request targets an origin that is not on the list. */
export class OriginNotAllowedError extends Error {
  constructor(url: string) {
    super(`Origin not allowed: ${url}`);
    this.name = "OriginNotAllowedError";
  }
}

function ownOrigin(): string | undefined {
  const origin = (globalThis as { location?: { origin?: string } }).location?.origin;
  return origin && origin !== "null" ? origin : undefined;
}

/** The only way app code reaches the network: exact origin match, then fetch with fixed options. */
export async function allowedFetch(url: string, init?: RequestInit): Promise<Response> {
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    throw new OriginNotAllowedError(url);
  }
  const own = ownOrigin();
  if (!ALLOWED_ORIGINS.includes(origin) && origin !== own) {
    throw new OriginNotAllowedError(url);
  }
  return fetch(url, {
    ...init,
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
}

/** Content-Security-Policy for the static site; connect-src comes from ALLOWED_ORIGINS. */
export function cspContent(): string {
  return [
    "default-src 'self'",
    // Next.js puts inline scripts in static pages, so 'unsafe-inline' is needed here.
    // SPEC-015 D1: 'wasm-unsafe-eval' lets the answer model's WebAssembly library compile. 'unsafe-eval' stays out.
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${ALLOWED_ORIGINS.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
