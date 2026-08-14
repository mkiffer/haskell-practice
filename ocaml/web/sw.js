// Precaches everything up front so the app works with the radio off.
// addAll() rejects atomically if any entry 404s, which silently leaves the app with no
// offline cache at all — keep this list in sync with the files that actually exist.
// Bumping CACHE is also what pushes an updated index.html to returning users: changed sw.js
// bytes re-run install, activate drops the old cache, and addAll refetches everything.
//
// The cache name is deliberately unlike the Haskell app's: the two are separate apps served
// from the same origin, and sharing a cache would have each one's activate delete the other's.
const CACHE = 'ml-practice-v2';
const ASSETS = [
  './', './index.html', './problems.js', './lessons.js', './harness.js', './runner.html',
  './vendor/ocaml-toplevel.js', './vendor/codemirror.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // Only this app's own caches: the Haskell app is served from the same origin, and
      // deleting every unrecognised cache here would take its offline copy with it.
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('ml-practice-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first: on a plane there is no network to fall back to.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || fetch(e.request).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      }))
  );
});
