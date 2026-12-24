// Uygulama dosyalarını cihazda saklar (hızlı açılış); veriler her zaman canlı gelir.
// Her yayında numarayı index.html'deki REVEA_V ve ?v= değerleriyle birlikte artır.
const CACHE = 'revea-v27';
const Q = '?v=27';
const FILES = ['/vendor/supabase-2.45.4.js', '/config.js', '/db.js', '/i18n.js', '/auth.js', '/home.js', '/ship.js', '/report.js', '/tasks.js', '/people.js', '/reports.js'].map((f) => f + Q);
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg', '/vendor/inter-latin-wght-normal.woff2', '/vendor/inter-latin-ext-wght-normal.woff2', ...FILES];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  // Sürüm numaralı dosyalar ve yazı tipleri değişmez: önce cihazdaki kopya
  if (u.searchParams.has('v') || u.pathname.startsWith('/vendor/')) {
    e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => keep(e.request, r))));
    return;
  }
  // Sayfanın kendisi her zaman internetten; internet yoksa cihazdaki kopya
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => keep(e.request, r)).catch(() => caches.match(e.request).then((m) => m || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});

// Günlük rapor bildirimi
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'REVEA', { body: d.body || '', tag: d.tag || 'revea', icon: 'icon.svg', badge: 'icon.svg', data: { url: d.url || './#rapor' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './#rapor';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.navigate ? c.navigate(url) : null; return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
