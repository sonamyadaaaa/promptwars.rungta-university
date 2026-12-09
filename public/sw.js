/* Sahayak AI Service Worker (T4.1, Doc 01 §13, Doc 04 §21, FR-084) */

const CACHE_VERSION = "sahayak-shell-v1";
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/help",
  "/offline.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isCacheablePublicGet(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/api/schemes" ||
    url.pathname === "/api/portal-guide"
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authenticated, personal, or AI dynamic routes
  if (
    url.pathname.startsWith("/api/") &&
    url.pathname !== "/api/schemes" &&
    url.pathname !== "/api/portal-guide"
  ) {
    return;
  }

  // Navigation requests: network-first, fallback to cached page -> /offline -> /offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offlineApp = await caches.match("/offline");
          if (offlineApp) return offlineApp;
          return caches.match("/offline.html");
        })
    );
    return;
  }

  // Static assets & public read APIs: stale-while-revalidate
  if (isCacheablePublicGet(url)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((networkResp) => {
            if (networkResp && networkResp.ok) {
              cache.put(request, networkResp.clone());
            }
            return networkResp;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
