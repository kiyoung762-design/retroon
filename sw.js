/* 루미(LUMI) 서비스 워커 — 앱 껍데기와 샘플 사진을 캐시해 오프라인에서도 열린다.
   사진은 이 기기의 브라우저 안에서만 처리되고 서버로 보내지 않는다. */
const CACHE = 'retroon-shell-v21';
const FILES = [
  './',
  './index.html',
  './privacy.html',
  './css/app.css?v=21',
  './vendor/qrcode.js?v=21',
  './js/app.js?v=21',
  './js/pro-gate.js?v=21',
  './js/ai-studio.js?v=21',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/icon-32.png',
  './icons/icon-16.png',
  './assets/splash_cover.jpg?v=21',
  './assets/audio/intro_ko.mp3?v=21',
  './assets/audio/intro_en.mp3?v=21',
  './assets/audio/intro_ja.mp3?v=21',
  './assets/samples/cafe-latte.jpg',
  './assets/samples/seoul-night.jpg',
  './assets/samples/sunset-beach.jpg',
  './assets/samples/daily-walk.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 폰트 등 외부 요청은 그대로 둔다

  // 페이지 이동은 네트워크 우선(새 버전 바로 반영) → 실패 시 캐시
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) (await caches.open(CACHE)).put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // 정적 자산: 캐시 우선 + 뒤에서 조용히 갱신
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) {
      fetch(req).then((r) => { if (r && r.ok) caches.open(CACHE).then((c) => c.put(req, r)); }).catch(() => {});
      return hit;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) (await caches.open(CACHE)).put(req, fresh.clone());
      return fresh;
    } catch (err) {
      return Response.error();
    }
  })());
});
