/* eslint-env serviceworker */
/**
 * muuqi store service worker.
 *
 * Served from src/pages/sw.js.ts, which stamps the build id into the constant
 * below. Edit this file, not the generated one.
 *
 * Three strategies, picked by what the request is for:
 *
 *   navigation   network-first. The catalogue changes on deploy and a stale
 *                page is worse than a slow one; the cache is the offline
 *                safety net, not the default source.
 *   /_astro/*    cache-first, forever. Astro content-hashes these, so a given
 *                URL can never change meaning.
 *   other static stale-while-revalidate. Icons, the manifest and the logos
 *                keep their filename across deploys, so they are served fast
 *                but refreshed in the background.
 *
 * Anything cross-origin is left alone: this site has no third-party requests
 * to speak of, and caching someone else's response opaquely hides failures.
 */

const BUILD_ID = '__BUILD_ID__';
const SHELL_CACHE = `muuqi-shell-${BUILD_ID}`;
const ASSET_CACHE = 'muuqi-assets-v1';

const OFFLINE_URL = '/offline/';

// Only stable, unhashed URLs. Hashed assets are picked up at runtime on first
// visit, so the install step stays small and cannot fail on a renamed chunk.
const SHELL = ['/', OFFLINE_URL, '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            // Drop previous builds' shells. The asset cache survives: its
            // entries are content-hashed and still valid.
            .filter((key) => key.startsWith('muuqi-shell-') && key !== SHELL_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/** Content-hashed by the build, so the URL is a permanent identity. */
const isImmutable = (url) => url.pathname.startsWith('/_astro/');

const isStatic = (url) =>
  url.pathname.startsWith('/icons/') ||
  url.pathname.startsWith('/assets/') ||
  url.pathname === '/manifest.webmanifest';

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? (await cache.match(OFFLINE_URL)) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;

  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);

  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);

  // Serve what we have and let the refresh land for next time; with nothing
  // cached, wait for the network.
  if (hit) return hit;
  return (await fresh) ?? Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  if (isImmutable(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (isStatic(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
