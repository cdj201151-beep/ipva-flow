const CACHE = 'ipva-flow-v4';
const ASSETS = ['./', './index.html', './manifest.json', './favicon.ico', './icons/icon-192x192.png', './icons/icon-512x512.png', './icons/apple-touch-icon.png', './lib/xlsx.min.js', './lib/tesseract.min.js', './lib/worker.min.js', './lib/tesseract-core-simd-lstm.wasm.js', './lib/tesseract-core-lstm.wasm.js', './tessdata/chi_sim.traineddata.gz', './tessdata/eng.traineddata.gz'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(()=>{})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(x => x.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match('./index.html'))));
});
