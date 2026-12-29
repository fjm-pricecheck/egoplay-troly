const C = 'egoplay-remote-v9';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  // Lệnh/kết quả Firebase: luôn lấy mạng, không đụng cache
  if (u.hostname.includes('firestore') || u.hostname.includes('googleapis') || u.hostname.includes('ntfy')) return;
  // HTML (vỏ app): ƯU TIÊN MẠNG để luôn lấy bản mới nhất; mất mạng mới dùng cache
  const laHTML = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html');
  if (laHTML) {
    e.respondWith(
      fetch(req).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  // Tài nguyên tĩnh (icon, manifest): dùng cache trước cho nhanh, không có thì tải mạng
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); return res; })));
});
