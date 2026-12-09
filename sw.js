// Buckly - © 2026 Buckly. All rights reserved.
// offline stuff
// CHANGE VERSION EVERY UPDATE or phones keep the old one
const VERSION = 'buckly-v41';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './i18n.js',
  './i18n-fr.js',
  './profiles.js',
  './legal.js',
  './fonts-license.txt',
  './store.js',
  './lock.js',
  './extras.js',
  './brain.js',
  './qrcode.js',
  './backup.js',
  './move.js',
  './invite.js',
  './inbox.js',
  './ask.js',
  './family.js',
  './onboard.js',
  './learn.js',
  './learn-data.js',
  './views.js',
  './app.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './inter-400.woff2',
  './inter-500.woff2',
  './inter-600.woff2',
  './inter-700.woff2',
  './inter-800.woff2',
  './inter-900.woff2'
];

self.addEventListener('install', e => {
  // grab fresh copies, not old ones from the browser cache
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});

// the app tells us when to switch to the new version (the Update button)
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'buckly-fonts').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // fonts
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open('buckly-fonts').then(cache =>
        cache.match(req).then(hit => hit || fetch(req).then(res => { cache.put(req, res.clone()); return res; }))
      )
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // page: internet first, cache if offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // app code (js, css, html): internet first so new pages never mix with old files.
  // falls back to the saved copy when offline or if the internet is too slow
  if (/\.(js|css|html|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(VERSION).then(cache => {
        const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(url.pathname.replace(/^.*\//, './'), res.clone()); return res; });
        const slow = new Promise(r => setTimeout(r, 4000)).then(() => cache.match(req, { ignoreSearch: true }));
        return Promise.race([net.catch(() => cache.match(req, { ignoreSearch: true })), slow.then(hit => hit || net)])
          .then(r => r || net);
      })
    );
    return;
  }

  // pictures and fonts: saved copy first (they rarely change), then refresh it
  e.respondWith(
    caches.open(VERSION).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(hit => {
        const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })
    )
  );
});