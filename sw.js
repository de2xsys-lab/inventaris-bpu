/* Service worker — HANYA aset statis. Permintaan ke script.google.com / drive / googleusercontent tidak pernah disentuh. */
const VERSI = 'ik-1.5.2';
const INTI = ['./', './index.html', './manifest.json', './css/style.css?v=1.5.2', './js/config.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI).catch(() => { }))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;                 // lintas-origin (GAS, Drive, font) → biarkan peramban
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; }   // config selalu terbaru
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(x => { const k = x.clone(); caches.open(VERSI).then(c => c.put('./index.html', k)); return x; }).catch(() => caches.match('./index.html'))); return; }
  e.respondWith(caches.match(r).then(hit => {
    const jar = fetch(r).then(x => { if (x && x.ok) { const k = x.clone(); caches.open(VERSI).then(c => c.put(r, k)); } return x; }).catch(() => hit);
    return hit || jar;                                       // cache-dulu, segarkan di latar
  }));
});
