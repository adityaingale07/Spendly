/* eslint-disable no-restricted-globals */

const CACHE_VERSION = 'spendly-shell-dev';
const FONT_CACHE_VERSION = 'spendly-fonts-v1';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32x32.png',
];

const PRIVATE_PATH_PREFIXES = [
  '/rest/',
  '/auth/',
  '/realtime/',
  '/storage/',
  '/functions/',
  '/graphql/',
  '/api/',
  '/rpc/',
];

function isPrivateOrSensitiveRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (request.headers.has('authorization') || request.headers.has('apikey')) return true;

  const host = url.hostname.toLowerCase();
  if (host.endsWith('.supabase.co') || host.endsWith('.supabase.in')) {
    return true;
  }

  return PRIVATE_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
}

function isStaticFontRequest(url) {
  const host = url.hostname.toLowerCase();
  return host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com';
}

function isCacheableStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.search) return false;
  return (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest'
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const allowedCaches = new Set([CACHE_VERSION, FONT_CACHE_VERSION]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!allowedCaches.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // Never intercept or cache Supabase auth/database traffic, credentialed requests, or mutations
  if (isPrivateOrSensitiveRequest(request, url)) {
    return;
  }

  // Only handle public Google Fonts cross-origin; bypass all other cross-origin requests
  if (url.origin !== self.location.origin) {
    if (!isStaticFontRequest(url)) {
      return;
    }

    event.respondWith(
      caches.open(FONT_CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
    return;
  }

  // SPA navigation: always hit network first (preserves Supabase auth callback params/hashes),
  // never dynamically cache navigation HTML, and fall back to precached shell only when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_VERSION);
        return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
      })
    );
    return;
  }

  // Static app-shell assets only (/assets/*, /icons/*, /manifest.webmanifest)
  if (isCacheableStaticAsset(url)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) {
          return cached;
        }
        const response = await fetch(request);
        if (response && response.ok && (response.type === 'basic' || response.type === 'default')) {
          await cache.put(request, response.clone());
        }
        return response;
      })
    );
  }
});
