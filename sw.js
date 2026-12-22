// Bij elke update CACHE ophogen.
const CACHE = 'hond-v24';
const FILES = ['./','index.html','style.css','data.js','hond.js','art.js','mini.js','lib/three.min.js','wereld.js','loop.js','spel.js','extra.js','levend.js','seizoen.js','game.js','ui.js','doe.js','proef.js','bewaar.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hond-') && k!==CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
    if(resp.ok && new URL(e.request.url).origin===location.origin){ const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return resp;
  }).catch(() => r)));
});
