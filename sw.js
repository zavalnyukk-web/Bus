/* Мінімальний service worker: потрібен для встановлення на головний екран і для показу сповіщень. */
/* Офлайн: сторінки, ігри та картинки зберігаються в пам'яті телефону */
var CACHE = 'bus-offline-v1';
var FILES = ["art-c-crouch.png", "art-c-jump.png", "art-face.jpg", "art-head-thumb.png", "art-head-wave.png", "art-head-win.png", "art-legs.png", "art-medal.png", "art-thumb.png", "art-wave.png", "art-win.png", "arturovych.jpg", "basket.html", "fpv.html", "durak.html", "words.html", "chat.html", "photos.html", "sky.html", "gl3d.js", "qol.js", "tilt.js", "bob.html", "buldozer-logo.jpg", "bus-banner.jpg", "bus-header.jpg", "catch.html", "cellar.html", "rhythm.html", "runner.html", "tanks.html", "duel.html", "escape.html", "chess.html", "diff.js", "driver.html", "facts.js", "fizruk-full.jpg", "fizruk-head.jpg", "fizruk.html", "game.html", "goal.html", "gym.jpg", "hockey.html", "icon-192.png", "icon-512.png", "index.html", "kunytsi-head.jpg", "kunytsi-logo.jpg", "manifest.webmanifest", "meta.js", "pong.html", "pool.html", "sfx.js", "stats.html", "stealth.html", "stepanovych.jpg", "track.js", "tracks.js", "volley.html", "config.js", "push-config.js"];
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('bus-offline-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Мережа в пріоритеті (свіжа версія), без мережі — те, що збережено */
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ch) { ch.put(r, c); }); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()); });
  }));
});
/* Команда зі сторінки: завантажити все для гри без інтернету */
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'cache-all') return;
  var port = e.ports && e.ports[0], done = 0, bad = 0;
  caches.open(CACHE).then(function (ch) {
    return Promise.all(FILES.map(function (f) {
      return fetch(f, { cache: 'reload' }).then(function (res) { if (res.ok) return ch.put(f, res); bad++; }).catch(function () { bad++; }).then(function () { done++; if (port) port.postMessage({ done: done, total: FILES.length, bad: bad }); });
    }));
  }).then(function () { if (port) port.postMessage({ finished: true, total: FILES.length, bad: bad }); });
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    if (cs.length) return cs[0].focus();
    return self.clients.openWindow('./');
  }));
});

/* Web Push: показуємо сповіщення, навіть коли сайт закритий */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Шкільний автобус', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'bus', renotify: true, vibrate: [200, 100, 200], data: { url: d.url || './' }
  }));
});
