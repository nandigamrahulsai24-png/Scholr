self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  return self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // This is required to pass the PWA installation criteria for Android
  e.respondWith(fetch(e.request).catch(() => new Response('Offline')));
});
