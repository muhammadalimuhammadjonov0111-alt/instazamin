/* InstaZamin service worker - tezkor va oddiy kesh */
const CACHE = 'instazamin-v3';
const ASSETS = ['/', '/manifest.json', '/mock/logo.jpg', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

/* Bildirishnoma bosilganda — https://instazamin.vercel.app ochilsin */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = 'https://instazamin.vercel.app';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // API va Supabase so'rovlari keshlanmaydi
  if (url.pathname.startsWith('/api') || url.hostname.includes('supabase')) return;

  // Sahifa (HTML) har doim tarmoqdan - yangi versiya darhol ko'rinadi
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/')));
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request)
          .then((res) => {
            if (res.ok && url.origin === self.location.origin) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached)
    )
  );
});
