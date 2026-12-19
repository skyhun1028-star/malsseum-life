/* 말씀생활 서비스 워커 — 오프라인에서도 앱 껍데기와 담긴 구절이 열립니다.
   · 버전을 올리면 새 캐시로 교체됩니다. (CACHE 이름 변경)
   · 성경 전체 JSON(data/bible-krv.json)은 처음 검색할 때 내려받아 캐시합니다. */
var CACHE = 'malssum-life-v25';
var CORE = [
  './',
  './index.html',
  './assets/app.css',
  './assets/icons.js',
  './assets/core.js',
  './assets/card.js',
  './assets/app.js',
  './assets/quiz.js',
  './assets/memo.js',
  './assets/bible.js',
  './assets/hymns.js',
  './assets/map.js',
  './assets/pages.css',
  './assets/pages.js',
  './about.html',
  './guide.html',
  './privacy.html',
  './articles/index.html',
  './data/verses.js',
  './data/quiz.js',
  './data/hymns.js',
  './data/churches.js',
  './favicon.ico',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* cache:'reload' — 브라우저 HTTP 캐시(최대 10분)에 남은 옛 파일 대신 서버의 최신 파일을 받아 담는다 */
      return Promise.all(CORE.map(function (url) {
        return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
          if (res && res.ok) return c.put(url, res);
        }).catch(function () { /* 일부 실패해도 설치 진행 */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 페이지 이동: 네트워크 우선, 실패하면 해당 페이지 캐시 → 앱 첫 화면 순서로 보여 준다.
  // 캐시에 './index.html' 로 덮어 쓰는 것은 앱 첫 화면(하위 경로의 루트)뿐이다.
  if (req.mode === 'navigate') {
    var scopePath = new URL(self.registration.scope).pathname;
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok && (url.pathname === scopePath || url.pathname === scopePath + 'index.html')) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
        });
      })
    );
    return;
  }

  // 성경 본문: 캐시 우선(한 번 받으면 계속 사용)
  if (url.pathname.indexOf('/data/bible-krv.json') !== -1) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return res;
        });
      })
    );
    return;
  }

  // 그 밖의 정적 파일: 캐시 우선 + 백그라운드 갱신
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
