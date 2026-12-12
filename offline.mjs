import { readdirSync, writeFileSync } from "node:fs";
const dir = process.env.VERCEL ? ".vercel/output/static" : "dist/client";
const files = [
  "/",
  "/worker.js",
  ...["assets", "py"].flatMap((folder) =>
    readdirSync(dir + "/" + folder).map((file) => "/" + folder + "/" + file),
  ),
];
writeFileSync(
  dir + "/sw.js",
  `
const id='fcp-${Date.now()}', files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fcp-')&&k!==id).map(k=>caches.delete(k))))]))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(u.pathname))
 e.respondWith(caches.open(id).then(c=>c.match(u.pathname)).then(hit=>hit||fetch(e.request)))
}
`,
);
