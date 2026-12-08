/* オフライン対応: 起動に必要なファイルを事前キャッシュし、あとは「キャッシュ優先＋裏で更新」。
 * ファイルを更新したら VERSION を上げると、古いキャッシュが破棄される。 */
const VERSION = 'yowasetai-v5';
const CORE = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/data.js', 'js/dialogues.js', 'js/engine.js', 'js/cardart.js', 'js/audio.js', 'js/fx.js', 'js/ui.js',
  'assets/enemy_aoi.png', 'assets/enemy_shino.png', 'assets/enemy_hiou.png',
  'assets/icon-192.png', 'assets/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok && res.status === 200) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { net.catch(() => {}); return hit; }
    return (await net) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});
