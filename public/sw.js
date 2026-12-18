/* Yaba's offline helper. Keeps the shop's own photos and the site shell so the site still opens with no internet.
   Payments, login and admin calls are never cached. */
const SHELL = 'yabas-shell-v3'; // bumped: clears any broken copies saved by older versions
const PHOTOS = 'yabas-photos-v1';
const PHOTO_HOSTS = ['res.cloudinary.com', '.supabase.co', 'images.yabasjewellers.com'];

// A built file must be a real file. When a file is missing, the host answers with the home page (status 200),
// and saving that as a style sheet or script leaves the site unstyled until the visitor clears site data.
const realFile = (r) => !!r && r.ok && !/text\/html/i.test(r.headers.get('content-type') || '');

// Install: save the home page plus every built file it uses, so the whole shop opens with no internet.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.add('/yabas_logo.png').catch(() => {});
    try {
      const res = await fetch('/', { cache: 'no-cache' });
      const html = await res.clone().text();
      await c.put('/', res);
      const files = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])];
      await Promise.all(files.map((f) => fetch(f).then((r) => { if (realFile(r)) return c.put(f, r); }).catch(() => {})));
    } catch { /* offline during install: the shop still works online */ }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL, PHOTOS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pages: online first, saved copy when offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); if (url.pathname === '/') { caches.open(SHELL).then((c) => c.put('/', r.clone())); } } return r; })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('/'))));
    return;
  }
  // Our own built files (hashed names, safe to keep)
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req).then((hit) => (realFile(hit) ? hit : fetch(req).then((r) => { if (realFile(r)) { const copy = r.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); } return r; }))));
    return;
  }
  // Our own pictures (logo, banners)
  if (url.origin === self.location.origin && req.destination === 'image') {
    const isImg = (r) => !!r && r.ok && /^image\//i.test(r.headers.get('content-type') || '');
    e.respondWith(caches.match(req).then((hit) => (isImg(hit) ? hit : fetch(req).then((r) => { if (isImg(r)) { const copy = r.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); } return r; }))));
    return;
  }
  // Photos: show saved copy at once, refresh it quietly in the background
  const isPhoto = req.destination === 'image' && PHOTO_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(h));
  if (isPhoto && !url.pathname.includes('/auth/') ) {
    e.respondWith(caches.open(PHOTOS).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
