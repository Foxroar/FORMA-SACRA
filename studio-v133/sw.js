const CACHE_NAME = 'forma-sacra-shell-v170-ask-forma-fullwidth.1';
const APP_SHELL = [
  './index.html',
  './style.css?v=170-ask-forma-fullwidth.1',
  './vector-import.js?v=170-ask-forma-fullwidth.1',
  './sections.js?v=170-ask-forma-fullwidth.1',
  './geometry-lab.js?v=170-ask-forma-fullwidth.1',
  './ask-forma.js?v=170-ask-forma-fullwidth.1',
  './app.js?v=170-ask-forma-fullwidth.1',
  './manual.js?v=170-ask-forma-fullwidth.1',
  './constructions.js?v=170-ask-forma-fullwidth.1',
  './cymatics.js?v=170-ask-forma-fullwidth.1',
  './manifest.webmanifest?v=170-ask-forma-fullwidth.1',
  './forma-sacra-icon.svg',
  './forma-sacra-icon-180.png',
  './forma-sacra-icon-192.png',
  './forma-sacra-icon-512.png'
];

self.addEventListener('install', event => {
  const requests = APP_SHELL.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('synergy-shell-') || key.startsWith('forma-sacra-shell-')) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

const assetUrls = new Set(APP_SHELL.slice(1).map(path => new URL(path, self.registration.scope).href));

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    // Keep the installed offline shell together. A newer online page can use its
    // own asset URLs while the new worker precaches its matching offline shell.
    event.respondWith(fetch(event.request, { cache: 'no-cache' }).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match('./index.html') || Response.error();
    }));
  } else if (assetUrls.has(event.request.url)) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache =>
      await cache.match(event.request) || fetch(event.request)));
  }
});
