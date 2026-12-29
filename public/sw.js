/* LIBO service worker — app shell + safe read-through caching for poor connectivity.
   Never caches auth, check-ins, redemptions or any non-GET request. */
const VERSION = "libo-sw-v2";
const SHELL = ["/map", "/explore", "/quests", "/rewards", "/profile", "/icon.svg"];
const API_CACHEABLE = [/^\/api\/(me|meta|kins|quests|rewards|explore|passport|badges)(\/|$|\?)/, /^\/api\/businesses\/[^/]+$/, /^\/api\/media\//];
const API_NEVER = [/^\/api\/auth/, /^\/api\/checkins/, /^\/api\/redemptions/, /redeem/, /checkin-code/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (API_NEVER.some((r) => r.test(url.pathname))) return;

  // Network-first for pages and API; fall back to cache when offline.
  const cacheable = req.mode === "navigate" || url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/map/") || API_CACHEABLE.some((r) => r.test(url.pathname + url.search));
  if (!cacheable) return;
  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/map/") || url.pathname.startsWith("/api/media/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("/map") : Response.error()))),
  );
});
