const CACHE_NAME = 'moto-974-pwa-v40-icon';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
const ENGINE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    // Best effort: mise en cache du moteur 3D pour les lancements hors connexion suivants.
    try {
      const response = await fetch(ENGINE_URL, {mode: 'cors'});
      if (response.ok) await cache.put(ENGINE_URL, response.clone());
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('moto-974-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
        return response;
      } catch (_) {
        if (request.mode === 'navigate') return (await caches.match('./index.html'));
        return new Response('Hors connexion', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
  } else if (request.url === ENGINE_URL) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(ENGINE_URL);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(ENGINE_URL, response.clone());
        return response;
      } catch (_) {
        if (cached) return cached;
        throw new Error('Moteur 3D indisponible hors connexion');
      }
    })());
  }
});
