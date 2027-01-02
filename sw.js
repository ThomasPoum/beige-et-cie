// Réseau d'abord, cache en secours : toujours la dernière version en ligne, et le solo reste jouable hors connexion.
const CACHE = 'beige-3', BASE = ['./', 'style.css', 'engine.js', 'sprites.js', 'app.js', 'criee.js', 'stats.js', 'bourse.js', 'agents.js', 'tapis.js', 'direct.js', 'salle.js', 'net.js', 'coop.js', 'site.js', 'lib/qrcode.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((L) => Promise.all(L.filter((k) => k.startsWith('beige-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || (u.origin !== location.origin && !/^fonts\.g/.test(u.hostname))) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
