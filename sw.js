/* Lettore di studio: cache dell'applicazione, cosi funziona anche senza rete */
const VER = "lettore-1.5";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VER).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* servizi vocali e simili: mai dalla cache */

  if (req.mode === "navigate") {
    /* prima la rete, cosi gli aggiornamenti arrivano; senza rete, la copia salvata */
    e.respondWith(
      fetch(new Request(req.url, {cache: "no-store"}))
        .then((r) => { const copy = r.clone(); caches.open(VER).then((c) => c.put("./index.html", copy)); return r; })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r && r.status === 200) { const copy = r.clone(); caches.open(VER).then((c) => c.put(req, copy)); }
      return r;
    }).catch(() => hit))
  );
});

self.addEventListener("message", (e) => { if (e.data === "subito") self.skipWaiting(); });
