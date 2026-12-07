/* Seilplaner – Offline-Cache */
const CACHE = 'srht-1.78.0';
const CORE = ['./', './index.html', './pod.js', './dlk.js', './solver.js', './sim.js', './templates.js', './devices.js', './qr.js', './qrdec.js', './sharedz.js', './share.js', './manifest.json', './fonts/Barlow-Regular.woff', './fonts/Barlow-Medium.woff', './fonts/Barlow-SemiBold.woff', './fonts/BarlowCondensed-SemiBold.woff', './fonts/BarlowCondensed-Bold.woff', './icon-192.png', './icon-512.png', './icon-180.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.endsWith('version.json')) return; // immer aus dem Netz
  if (url.origin === location.origin) {
    // Netz zuerst (aktuelle Version), bei Offline aus dem Cache
    // Netz zuerst und dabei den HTTP-Cache umgehen (GitHub Pages cacht bis zu 10 min)
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; })));
  }
});
