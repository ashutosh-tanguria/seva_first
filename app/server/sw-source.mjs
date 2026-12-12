const cacheName = 'atlas-shell-' + BUILD;
const routes = new Set(['/', '/planner', '/offline', '/community']);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))));
});
self.addEventListener('message', event => {
  if (event.data === 'activate-reviewed-update') event.waitUntil(self.skipWaiting());
  if (event.data === 'shell-status' && event.ports[0]) {
    event.waitUntil(caches.open(cacheName).then(async cache => {
      const keys = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
      event.ports[0].postMessage(ASSETS.every(path => keys.has(path)));
    }).catch(() => event.ports[0].postMessage(false)));
  }
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const older = (await caches.keys()).filter(key => key.startsWith('atlas-shell-') && key !== cacheName);
    await Promise.all(older.slice(0, -1).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate' && routes.has(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      await cache.match('/index.html') ?? fetch(request).catch(() => new Response(
        'Readiness Atlas · Synthetic demonstration. Offline shell unavailable. Use previously distributed physical information and locally authorized preparedness arrangements.',
        { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
      ))));
  } else if (ASSETS.includes(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache => await cache.match(request) ?? fetch(request)));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request).then(cached => cached ?? fetch(request)));
  }
});
