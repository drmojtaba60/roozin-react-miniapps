const cacheName = "madar-pwa-__VERSION__";
const files = __FILES__;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("madar-pwa-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
      // A previously cached shell may not recognize the new catalog route.
      const tabs = await self.clients.matchAll({ type: "window" });
      await Promise.allSettled(tabs
        .filter(tab => /^\/pwa\/products\/?$/.test(new URL(tab.url).pathname))
        .map(tab => tab.navigate(tab.url)));
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith("/pwa/")
  )
    return;
  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request, { cache: "no-store" });
        if (response.ok) return response;
      } catch {
        // The installed shell remains available offline.
      }
      const cache = await caches.open(cacheName);
      return (await cache.match("/pwa/index.html")) || Response.error();
    })());
    return;
  }
  const path = url.pathname;
  if (files.includes(path))
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) => (await cache.match(path)) || fetch(event.request),
        ),
    );
});
