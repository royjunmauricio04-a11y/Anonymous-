/* Anonymous: service worker (v2)
   - network first, so new deploys show up right away
   - keeps a copy of every page/script/style it loads, so the app still opens with a weak or no signal
   - handles taps on notifications (opens the app) */
var CACHE = 'anon-shell-v20-36';
var SHELL = [
  './',
  './index.html',
  './send.html',
  './style.css',
  './app.js',
  './send.js',
  './push.js',
  './config.js',
  './card-style.js',
  './love.html',
  './love-create.html',
  './love-code-studio.html',
  './love-code-site.html',
  './love-code-studio.js',
  './love-code-import.js',
  './love-studio-canvas.js',
  './love-studio-templates.js',
  './love-studio-runtime.js',
  './love-recipient-document.js',
  './love-safe-code.js',
  './install.html',
  './install.js',
  './site.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './favicon.svg'
];
var CACHEABLE = /\.(?:html|js|css|png|svg|ico|webmanifest)$/i;

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* add one by one: a single missing file must not stop the rest from being cached */
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('anon-shell-') === 0 && k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  /* never touch API / auth / other sites */
  if (url.origin !== self.location.origin) return;
  if (/\/rest\/v1\/|\/auth\/v1\/|\/functions\/v1\/|supabase/i.test(url.pathname)) return;
  /* the Digital Asset Links file must always come fresh from the server */
  if (url.pathname.indexOf('/.well-known/') === 0) return;

  e.respondWith(
    fetch(req).then(function (res) {
      var isPage = req.mode === 'navigate' && (/\.html$|\/$/.test(url.pathname) || /^\/install\/?$/.test(url.pathname));
      if (res && res.ok && (isPage || CACHEABLE.test(url.pathname))) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        /* /install has a clean URL but its canonical cached page is install.html. */
        if (req.mode === 'navigate' && /^\/install\/?$/.test(url.pathname)) {
          return caches.match('./install.html').then(function (installPage) { return installPage || caches.match('./index.html'); });
        }
        /* offline page load of a link like send.html?to=name */
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var target = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) {
          var nav = null;
          try { if (typeof list[i].navigate === 'function') nav = list[i].navigate(target).catch(function () {}); } catch (x) {}
          return nav ? Promise.all([nav, list[i].focus()]) : list[i].focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});

/* Web Push (v20): payloads come from the send-push edge function.
   Format: { title, body, tag, url } - the URL points at the Inbox. */
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Anonymous', {
      body: d.body || 'You have a new anonymous song in your Inbox.',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: d.tag || 'anon-inbox',
      renotify: true,
      data: { url: d.url || './index.html#inbox' }
    })
  );
});
