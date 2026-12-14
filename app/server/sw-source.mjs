const cacheName = 'atlas-shell-' + BUILD;
const routes = new Set(['/', '/planner', '/offline', '/community', '/field', '/evidence']);
const integrityRequest = path => new Request(path, { cache: 'reload', integrity: INTEGRITY[path] });
async function verifiedAsset(cache, path) {
  const response = await cache.match(path);
  if (!response) return undefined;
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  const actual = 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest)));
  return actual === INTEGRITY[path] ? response : undefined;
}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(Object.keys(INTEGRITY).map(integrityRequest))));
});
self.addEventListener('message', event => {
  if (event.data === 'activate-reviewed-update') event.waitUntil(self.skipWaiting());
  if (event.data === 'repair-shell' && event.ports[0]) {
    event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(Object.keys(INTEGRITY).map(integrityRequest)))
      .then(() => event.ports[0].postMessage(true)).catch(() => event.ports[0].postMessage(false)));
  }
  if (event.data === 'shell-status' && event.ports[0]) {
    event.waitUntil(caches.open(cacheName).then(async cache => {
      const assets = await Promise.all(Object.keys(INTEGRITY).map(path => verifiedAsset(cache, path)));
      event.ports[0].postMessage(assets.every(Boolean));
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
const fallback = () => new Response(
  'Readiness Atlas · Synthetic demonstration. Offline shell unavailable. Use previously distributed physical information and locally authorized preparedness arrangements.',
  { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate' && routes.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const shell = await verifiedAsset(cache, '/index.html');
      if (shell) {
        const scripts = Object.keys(INTEGRITY).filter(path => path.endsWith('.js') || path.endsWith('.css'));
        if ((await Promise.all(scripts.map(path => verifiedAsset(cache, path)))).every(Boolean)) return shell;
      }
      return fetch(request);
    })().catch(fallback));
  } else if (Object.hasOwn(INTEGRITY, url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      await verifiedAsset(cache, url.pathname) ?? fetch(integrityRequest(url.pathname))));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request).then(cached => cached ?? fetch(request)));
  }
});
