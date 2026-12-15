/* setup.uniquebaby.de – Service Worker: beim zweiten Besuch kommt alles sofort aus dem Cache (auch bei schlechtem Netz).
   HTML: erst Netz (max. 3,5 s), sonst Cache. Dateien mit ?v=…, Bilder, Schriften: Cache zuerst, im Hintergrund aktualisieren. */
const C = 'setup-v7';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('setup-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate' || r.destination === 'document') {
    e.respondWith((async () => {
      const cache = await caches.open(C);
      const net = fetch(r).then(res => { if (res.ok) cache.put(r, res.clone()); return res; });
      try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 3500))]); }
      catch (err) { return (await cache.match(r, { ignoreSearch: true })) || net; }
    })());
    return;
  }
  if (/\.(js|css|woff2|png|webp|jpg|svg)$/.test(u.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(C), hit = await cache.match(r);
      const net = fetch(r).then(res => { if (res.ok) cache.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })());
  }
});
