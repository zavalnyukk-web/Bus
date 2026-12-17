/* Мінімальний service worker: потрібен для встановлення на головний екран і для показу сповіщень. */
/* Офлайн: сторінки, ігри та картинки зберігаються в пам'яті телефону */
var CACHE = 'bus-offline-v1';
var FILES = ["art-c-crouch.png", "art-c-jump.png", "art-face.jpg", "art-head-thumb.png", "art-head-wave.png", "art-head-win.png", "art-legs.png", "art-medal.png", "art-thumb.png", "art-wave.png", "art-win.png", "arturovych.jpg", "basket.html", "fpv.html", "durak.html", "words.html", "chat.html", "photos.html", "sky.html", "gl3d.js", "qol.js", "tilt.js", "bob.html", "buldozer-logo.jpg", "bus-banner.jpg", "bus-header.jpg", "catch.html", "cellar.html", "rhythm.html", "runner.html", "bike.html", "snake.html", "tetris.html", "arturovych.html", "tanks.html", "duel.html", "escape.html", "chess.html", "diff.js", "driver.html", "facts.js", "fizruk-full.jpg", "fizruk-head.jpg", "fizruk.html", "game.html", "goal.html", "gym.jpg", "hockey.html", "icon-192.png", "icon-512.png", "index.html", "kunytsi-head.jpg", "kunytsi-logo.jpg", "manifest.webmanifest", "meta.js", "pong.html", "pool.html", "sfx.js", "stats.html", "stealth.html", "stepanovych.jpg", "track.js", "tracks.js", "volley.html", "config.js", "push-config.js"];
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

/* Web Push: показуємо сповіщення, навіть коли сайт закритий.
   Сервер шле порожній push; текст (тривога або повідомлення) беремо з бази. */
self.window = self; try { importScripts('config.js'); } catch (x) {}
function showN(title, body, tag, urgent) {
  return self.registration.showNotification(title, {
    body: body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: tag || 'bus', renotify: true,
    requireInteraction: !!urgent, vibrate: urgent ? [600, 200, 600, 200, 600] : [200, 100, 200], data: { url: './' }
  });
}
function fromDb() {
  var C = self.CONFIG;
  if (!C || !C.dbUrl || String(C.dbUrl).indexOf('ВАШ') !== -1) return showN('Шкільний автобус', 'Нове повідомлення. Відкрийте сайт.', 'bus');
  var b = C.dbUrl + '/bus/' + C.key, g = function (n) { return fetch(b + '/' + n + '.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }); };
  return Promise.all([g('alert'), g('notice')]).then(function (a) {
    var al = a[0], nt = a[1], now = Date.now();
    if (al && al.ts && now - al.ts < 8 * 3600 * 1000) return showN('🚨 Повітряна тривога', al.text || 'Рух автобуса може бути призупинено. Слідкуйте за повідомленнями.', 'air', true);
    if (nt && nt.text && nt.ts && now - nt.ts < 30 * 60 * 1000) return showN('Шкільний автобус', nt.text, 'notice', false);
    return showN('Шкільний автобус', 'Сповіщення працюють ✅', 'bus', false);
  });
}
self.addEventListener('push', function (e) {
  var d = null; try { d = e.data ? e.data.json() : null; } catch (x) { d = e.data ? { body: e.data.text() } : null; }
  if (d && (d.title || d.body)) e.waitUntil(showN(d.title || 'Шкільний автобус', d.body || '', d.tag, !!d.urgent || d.tag === 'air'));
  else e.waitUntil(fromDb());
});
