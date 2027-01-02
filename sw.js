// Keeps the last page for when there is no signal. Tries the network first so a new status shows up.
const BOX = 'pc-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || /(github(usercontent)?|nubsnob)\.com$/.test(new URL(e.request.url).hostname)) return;   // the live status must never come from the saved copy
  const page = e.request.mode === 'navigate', key = page ? new URL('./', self.registration.scope).href : e.request;
  const net = fetch(e.request, page ? { cache: 'no-cache' } : undefined).then(async r => { if (r.ok || r.type === 'opaque') { const c = await caches.open(BOX); await c.put(key, r.clone()); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await caches.match(key); if (!old) return net;
    if (!page) return old;
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(() => r(old), 4000))]);
  })());
});
