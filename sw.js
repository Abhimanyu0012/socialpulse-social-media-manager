const CACHE_NAME = "socialpulse-shell-v1.0.0";
const STATIC_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/tokens.css",
  "./css/components.css",
  "./js/db.js",
  "./js/core.js",
  "./js/analytics-engine.js",
  "./js/analytics-v7.js",
  "./js/intelligence.js",
  "./js/agency-engine.js",
  "./js/assistant.js",
  "./js/backup.js",
  "./js/integrations.js",
  "./js/ui.js",
  "./js/demo-data.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Network-first with cache fallback for static shell assets; never cache user-generated data
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && STATIC_SHELL.some((p) => url.pathname.endsWith(p.replace(/^\.\//, "")))) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
