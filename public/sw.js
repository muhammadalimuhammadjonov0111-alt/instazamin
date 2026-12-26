/* InstaZamin Service Worker — offline-first (Stale-While-Revalidate) */
const CACHE = 'instazamin-v4-shell';
const RUNTIME = 'instazamin-v4-runtime';
const API_CACHE = 'instazamin-v4-api';
const PRECACHE = ['/', '/index.html', '/manifest.json', '/mock/logo.jpg', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => ![CACHE, RUNTIME, API_CACHE].includes(k)).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* Bildirishnoma bosilganda */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification?.data?.url || 'https://instazamin.vercel.app';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          try { client.navigate(url); } catch {}
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

function isApiGet(url, request) {
  if (request.method !== 'GET') return false;
  // Supabase REST read-only (posts/profiles/comments/market etc.)
  if (url.hostname.includes('supabase') && url.pathname.includes('/rest/v1/')) return true;
  // Local API reads
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) return true;
  return false;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        cache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => null);
  if (cached) {
    eventWait(networkPromise);
    return cached;
  }
  const net = await networkPromise;
  if (net) return net;
  return cached || new Response('', { status: 504, statusText: 'Offline' });
}

function eventWait(promise) {
  // best-effort; no-op outside event context
  try { return promise; } catch { return null; }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Supabase auth/storage mutations should never be cached
  if (url.hostname.includes('supabase') && (url.pathname.includes('/auth/') || url.pathname.includes('/storage/'))) {
    return;
  }

  // Navigation: network-first, fallback to cache, then app shell
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(request);
          const cache = await caches.open(CACHE);
          cache.put(request, res.clone()).catch(() => {});
          // also keep index shell fresh
          cache.put('/index.html', res.clone()).catch(() => {});
          return res;
        } catch {
          return (
            (await caches.match(request)) ||
            (await caches.match('/index.html')) ||
            (await caches.match('/')) ||
            new Response('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>InstaZamin</title></head><body style="background:#0b0b10;color:#fff;font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center;padding:24px"><h2>Offline rejim</h2><p>Internet ulanmaganda keshlangan sahifalar ko‘rsatiladi.</p></div></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
          );
        }
      })()
    );
    return;
  }

  // API / Supabase read GET: stale-while-revalidate (offline data)
  if (isApiGet(url, request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(API_CACHE);
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => null);
        if (cached) return cached;
        const net = await fetchPromise;
        return net || new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
      })()
    );
    return;
  }

  // Same-origin static assets: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME);
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => null);
        if (cached) {
          // update in background
          fetchPromise.catch(() => {});
          return cached;
        }
        const net = await fetchPromise;
        if (net) return net;
        // fallback for html/css/js
        return (await caches.match('/index.html')) || new Response('', { status: 504 });
      })()
    );
    return;
  }

  // Cross-origin images/media: cache-first
  if (request.destination === 'image' || request.destination === 'video' || request.destination === 'audio') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const res = await fetch(request);
          if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()).catch(() => {});
          return res;
        } catch {
          return cached || new Response('', { status: 504 });
        }
      })()
    );
  }
});
