/* Toujours la dernière version de la page : on la redemande au serveur à chaque ouverture
   (GitHub garde sinon une copie 10 min). Sans réseau : la dernière copie reçue. */
const C = 'grilles-page';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (!(r.mode === 'navigate' || u.pathname.endsWith('/') || /\.(html|json)$/.test(u.pathname))) return;
  e.respondWith(fetch(r, { cache: 'no-store' }).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
