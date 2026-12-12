/* Service Worker simples — torna o painel instalável e funciona off-line */
const CACHE = "loader-vpn-v1";
const ASSETS = ["/", "/index.html", "/style.css", "/app.js", "/manifest.json", "/install.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});
self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request))
  );
});
