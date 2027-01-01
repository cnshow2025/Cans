// 離線快取：安裝後沒有網路也能玩
// 版本號由 scripts/deploy.sh 在上線時換掉；換了版本，手機下次打開就會更新
const CACHE = 'cans-__VERSION__';
const FILES = ['./', 'index.html', 'cans.html', 'roll.html', 'cabinet.html', 'hoop.html', 'bingo.html', 'marble.html', 'air.html', 'style.css', 'park.css', 'roll.css', 'cabinet.css', 'hoop.css', 'bingo.css', 'marble.css', 'air.css', 'manifest.json', 'icon-192.png', 'icon-512.png', 'js/park.js', 'js/pwa.js', 'js/roll.js', 'js/roll-physics.js', 'js/roll-scene.js', 'js/hoop.js', 'js/hoop-physics.js', 'js/hoop-scene.js', 'js/hoop-screen.js', 'js/bingo.js', 'js/bingo-rules.js', 'js/bingo-room.js', 'js/faces.js', 'js/marble.js', 'js/marble-physics.js', 'js/marble-scene.js', 'js/marble-art.js', 'js/air.js', 'js/air-physics.js', 'js/air-scene.js', 'js/air-room.js', 'js/air-net.js', 'js/party.js', 'js/toys.js', 'js/prizes.js', 'js/cabinet.js', 'js/ui.js', 'js/turns.js', 'js/ranks.js', 'js/board.js', 'js/main.js', 'js/levels.js', 'js/plush.js', 'js/physics.js', 'js/scene.js', 'js/sound.js', 'js/swipe.js', 'js/net.js', 'js/room.js', 'js/online.js', 'vendor/peerjs.min.js', 'vendor/qrcode.js', 'vendor/three.js', 'vendor/rapier.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 同一個網域還有其他 App 的快取，只清自己的舊版本
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cans-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
