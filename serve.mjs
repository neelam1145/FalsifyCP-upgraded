import { serve } from "srvx";
import { readdirSync, createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { extname, join } from "node:path";
import app from "./dist/server/server.js";
const root = "dist/client";
const files = new Map(
  readdirSync(root, { recursive: true })
    .filter((file) => statSync(join(root, file)).isFile())
    .map((file) => ["/" + file.replaceAll("\\", "/"), join(root, file)]),
);
const types = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};
const securityHeaders = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
};
serve({
  hostname: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT || 4199),
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/healthz")
      return Response.json({ ok: true }, { headers: securityHeaders });
    const path = files.get(url.pathname);
    if (path && ["GET", "HEAD"].includes(req.method)) {
      return new Response(
        req.method === "HEAD" ? null : Readable.toWeb(createReadStream(path)),
        {
          headers: {
            ...securityHeaders,
            "content-type": types[extname(path)] || "application/octet-stream",
            "content-length": String(statSync(path).size),
            "cache-control":
              url.pathname === "/sw.js"
                ? "no-cache, no-store, must-revalidate"
                : url.pathname.startsWith("/assets/")
                  ? "public,max-age=31536000,immutable"
                  : "no-cache",
          },
        },
      );
    }
    const res = await app.fetch(req);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(securityHeaders)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  },
});
