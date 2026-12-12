// Serves out/ at /papergraph-lite/ on 127.0.0.1 only, for the browser tests.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const BASE = "/papergraph-lite/";
const PORT = Number(process.env.PORT ?? 3100);
// SERVE_DIR picks the build to serve: "out" is the deployed build, "out-metrics-on" the test-only one (SPEC-011).
const OUT = resolve(process.cwd(), process.env.SERVE_DIR ?? "out");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  // The ONNX runtime's files in the MedCPT eval build (SPEC-025 A1): a module script and its WebAssembly.
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function send(res, status, body = "", type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "content-type": type });
  res.end(body);
}

createServer(async (req, res) => {
  try {
    const raw = (req.url ?? "/").split("?")[0];
    if (raw === "/") {
      res.writeHead(302, { location: BASE });
      return res.end();
    }
    let path;
    try {
      path = decodeURIComponent(raw);
    } catch {
      return send(res, 400, "bad path");
    }
    if (!path.startsWith(BASE) || path.includes("\0") || path.split(/[\\/]/).includes("..")) {
      return send(res, 404, "not found");
    }
    let file = resolve(OUT, path.slice(BASE.length));
    if (file !== OUT && !file.startsWith(OUT + sep)) return send(res, 404, "not found");
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    send(res, 200, body, TYPES[extname(file)] ?? "application/octet-stream");
  } catch {
    send(res, 404, "not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`serving ${OUT} at http://127.0.0.1:${PORT}${BASE}`));
