// 只負責斷線時顯示說明頁。預約資料一律即時向伺服器取得，不快取，避免看到過期的時段
const CACHE = 'lemon-offline-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.add('offline.html'))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lemon-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate' && e.request.method === 'GET') e.respondWith(fetch(e.request).catch(() => caches.match('offline.html'))); });
