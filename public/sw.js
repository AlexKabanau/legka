/* Лёгка — сервис-воркер. Версию менять при выпуске, чтобы сбросить старый кэш. */
const VERSION = 'legka-v1';
const SCOPE = self.registration.scope; // например https://user.github.io/legka/

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) =>
      c.addAll([SCOPE, SCOPE + 'plan/', SCOPE + 'data/recipes.json', SCOPE + 'icons/icon-192.png']).catch(() => {}),
    ),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return;

  // страницы: сеть, при отсутствии сети — кэш
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match(SCOPE + 'plan/') || caches.match(SCOPE))),
    );
    return;
  }

  // файлы: кэш, затем сеть с подкладыванием в кэш (имена в _next/static содержат хэш)
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
