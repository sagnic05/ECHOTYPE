/* Offline support: try the network first, fall back to the cached copy. */
const CACHE = 'echotype-v2';
const FILES = [
  './', 'index.html',
  'css/style.css', 'css/animations.css', 'css/responsive.css',
  'js/wordbank.js', 'js/content.js', 'js/storage.js', 'js/typing-engine.js', 'js/analysis.js', 'js/progression.js',
  'js/charts.js', 'js/keyboard.js', 'js/results.js', 'js/statistics.js', 'js/practice.js', 'js/app.js',
  'assets/favicon.svg', 'assets/logo.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('echotype-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
    }
    return response;
  }).catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || Response.error())));
});
