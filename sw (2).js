const CACHE_NAME = 'forma-sacra-shell-v130';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=130',
  './vector-import.js?v=130',
  './sections.js?v=130',
  './app.js?v=130',
  './manual.js?v=130',
  './constructions.js?v=130',
  './cymatics.js?v=130',
  './manifest.webmanifest?v=69',
  './forma-sacra-icon.svg',
  './forma-sacra-icon-180.png',
  './forma-sacra-icon-192.png',
  './forma-sacra-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('synergy-shell-') || key.startsWith('forma-sacra-shell-')) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy)); return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone()));
    return response;
  })));
});
