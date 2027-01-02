/* Offline-ish cache for the Gita reader: page shell + all 700 verses.
   Bump CACHE when site files change materially.

   v6 fix (Panchang/Ekadashi not loading on iPhone): Cloudflare Pages
   308-redirects /panchang.html -> /panchang (same for ekadashi.html and
   index.html -> /). The old worker precached the .html URLs, so it stored
   *redirected* responses, then served one for a navigation request —
   browsers reject a redirected service-worker response for navigation,
   so the page never loaded. Rules now:
   - precache only clean paths (./, panchang, ekadashi), never *.html;
   - never cache a response with res.redirected, precache or runtime;
   - navigations are network-first (fresh HTML, old .html links get a
     real redirect to the clean URL) with cache only as offline fallback;
   - activate deletes every older cache, so a poisoned v5 cache is
     dropped as soon as this worker installs. */
const CACHE = "ddw-gita-v7";
const ASSETS = ["./", "panchang", "ekadashi", "style.css", "app.js", "verses.json", "manifest.webmanifest", "panchang-core.js", "dharma-common.js", "panchang-page.js", "ekadashi-page.js", "festivals.json"];

const cacheable = res => !!res && res.ok && !res.redirected;

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(ASSETS.map(asset =>
        fetch(asset).then(res => {
          if (cacheable(res)) return cache.put(asset, res);
        })
      )))
      // Activate even if one asset failed to precache: replacing the old
      // (possibly poisoned) worker matters more; runtime caching fills gaps.
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Offline fallback for a navigation: exact page (ignoring ?date= etc.),
// then its clean-path equivalent for old .html links, then the reader.
async function navigationFallback(request) {
  const hit = await caches.match(request, { ignoreSearch: true });
  if (hit && !hit.redirected) return hit;
  const url = new URL(request.url);
  const clean = url.pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
  if (clean !== url.pathname) {
    const cleanHit = await caches.match(clean, { ignoreSearch: true });
    if (cleanHit && !cleanHit.redirected) return cleanHit;
  }
  return caches.match("./", { ignoreSearch: true });
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Chant MP3s are lazy-loaded per verse; never precache or runtime-cache
  // them (700 files) — let the browser HTTP cache handle repeats.
  if (url.pathname.includes("/audio/")) return;

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(res => {
        // Old .html link: hand the browser a real redirect to the clean
        // URL instead of the redirected response (rejected for navigation).
        if (res.redirected) return Response.redirect(res.url, 302);
        if (cacheable(res)) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(url.pathname, copy));
        }
        return res;
      }).catch(() => navigationFallback(e.request))
    );
    return;
  }

  // Subresources (css/js/json): stale-while-revalidate, but a redirected
  // response is never stored and never served from cache.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const usable = hit && !hit.redirected ? hit : null;
      const network = fetch(e.request).then(res => {
        if (cacheable(res)) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => usable);
      return usable || network;
    })
  );
});
