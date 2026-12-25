const CACHE = 'ipva-flow-v3';
const ASSETS = ['./', './index.html', './manifest.json', './favicon.ico', './icons/icon-192x192.png', './icons/icon-512x512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // 代理请求不缓存
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(r => {
    const cp = r.clone(); caches.open(CACHE).then(x => x.put(e.request, cp)); return r;
  }).catch(() => caches.match('./index.html'))));
});
