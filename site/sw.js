/* Offline-ish cache for the Gita reader: page shell + all 700 verses.
   Bump CACHE when site files change materially. */
const CACHE = "ddw-gita-v5"; // v4: Hindi + Gujarati translations (audio/ never precached)
const ASSETS = ["./", "index.html", "style.css", "app.js", "verses.json", "manifest.webmanifest", "panchang.html", "ekadashi.html", "panchang-core.js", "dharma-common.js", "panchang-page.js", "ekadashi-page.js", "festivals.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Chant MP3s are lazy-loaded per verse; never precache or runtime-cache
  // them (700 files) — let the browser HTTP cache handle repeats.
  if (new URL(e.request.url).pathname.includes("/audio/")) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const network = fetch(e.request).then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
