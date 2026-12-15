/* Calcule.ai service worker (static export).
 * Hand-rolled: network-first for navigations (crawlers always get fresh
 * HTML), cache-first for hashed static assets. Never touches AdSense /
 * Search Console verification files. */

const CACHE = "calcule-v1";
const STATIC_CACHE = "calcule-static-v1";
const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE_URLS = [
  "/",
  "/offline/",
  "/manifest.webmanifest",
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
  "/calculadora-de-precificacao/hamburgueria-artesanal/",
  "/calculadora-de-precificacao/bolo-de-pote/",
  "/calculadora-de-precificacao/espetinho/",
  "/calculadora-de-precificacao/marmita-fit/",
  "/calculadora-de-precificacao/loja-de-roupas/",
];

const SKIP_PATHS = ["/ads.txt", "/google68a972ea5793aa04.html"];

function isStaticPath(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/pwa/") ||
    pathname === "/icon.svg" ||
    pathname === "/apple-touch-icon.png" ||
    pathname === "/og-image.png"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("calcule-") &&
              key !== CACHE &&
              key !== STATIC_CACHE,
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function networkFirst(event) {
  const request = event.request;
  const cache = await caches.open(CACHE);

  if (!navigator.onLine) {
    return (await cache.match(request)) || (await cache.match("/"));
  }

  try {
    const response = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    if (response.ok && response.type === "basic") {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    return cached || (await cache.match("/offline/"));
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  const pathname = url.pathname;
  if (SKIP_PATHS.some((skip) => pathname === skip)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(event));
    return;
  }

  if (isStaticPath(pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
