/* ==========================================================================
   말씀생활 · 공용 코어 (유틸 · 저장소 · 라우터 · 시트 · 광고 자리)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA = window.BIBLE_APP_DATA || {};
  var Core = window.Core = {};
  window.Actions = window.Actions || {};

  /* ---------------- 유틸 ---------------- */
  Core.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  Core.$ = function (sel, root) { return (root || document).querySelector(sel); };
  Core.$$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  Core.preview = function (t, n) {
    t = String(t || '');
    return t.length > n ? t.slice(0, n).replace(/\s+$/, '') + '…' : t;
  };
  Core.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  /* ---------------- 저장소 ---------------- */
  var mem = {};
  function ls() {
    try {
      if (window.localStorage) { window.localStorage.getItem('__t'); return window.localStorage; }
    } catch (e) { /* 사생활 보호 모드 등 */ }
    return null;
  }
  Core.store = {
    getStr: function (k, d) {
      try { var s = ls(); var v = s ? s.getItem(k) : mem[k]; return (v === null || v === undefined) ? d :String(v); }
      catch (e) { return d; }
    },
    setStr: function (k, v) {
      try { var s = ls(); if (s) { s.setItem(k, String(v)); } else { mem[k] = String(v); } } catch (e) { mem[k] = String(v); }
    },
    getNum: function (k, d) {
      var n = Number(Core.store.getStr(k, d == null ? 0 : d));
      return isFinite(n) ? n : (d == null ? 0 : d);
    },
    getJSON: function (k, d) {
      var raw = Core.store.getStr(k, null);
      if (!raw) return d;
      try { return JSON.parse(raw); } catch (e) { return d; }
    },
    setJSON: function (k, v) { Core.store.setStr(k, JSON.stringify(v)); }
  };

  Core.todayKey = function (d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  };
  Core.markDay = function () {
    var days = Core.store.getJSON('ms.days', []);
    var t = Core.todayKey();
    if (days[days.length - 1] !== t) {
      days.push(t);
      if (days.length > 120) days = days.slice(-120);
      Core.store.setJSON('ms.days', days);
    }
  };
  Core.streak = function () {
    var days = Core.store.getJSON('ms.days', []);
    if (!days.length) return 0;
    var set = {}, i;
    for (i = 0; i < days.length; i++) set[days[i]] = 1;
    var d = new Date(), n = 0;
    if (!set[Core.todayKey(d)]) d.setDate(d.getDate() - 1);
    while (set[Core.todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };

  /* ---------------- 알림 / 시트 ---------------- */
  var toastEl, toastTimer;
  Core.toast = function (msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2000);
  };

  var sheetBg, sheetEl;
  function ensureSheet() {
    if (sheetEl) return;
    sheetBg = document.createElement('div');
    sheetBg.className = 'sheetbg';
    sheetBg.setAttribute('data-act', 'sheet-close');
    sheetEl = document.createElement('div');
    sheetEl.className = 'sheet';
    sheetEl.setAttribute('role', 'dialog');
    sheetEl.setAttribute('aria-modal', 'true');
    document.body.appendChild(sheetBg);
    document.body.appendChild(sheetEl);
  }
  Core.sheet = function (html) {
    ensureSheet();
    sheetEl.innerHTML = '<div class="sheet__grip"></div>' + html;
    sheetBg.classList.add('is-on');
    sheetEl.classList.add('is-on');
    sheetEl.scrollTop = 0;
  };
  Core.closeSheet = function () {
    if (!sheetEl) return;
    sheetBg.classList.remove('is-on');
    sheetEl.classList.remove('is-on');
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') Core.closeSheet();
  });

  /* ---------------- 광고 자리 ----------------
     실제 게시 시: <div class="ad" data-ad="..."> 안의 <b>AD</b> 줄을 지우고
     애드센스 <ins class="adsbygoogle" …> 코드로 바꿉니다. */
  Core.ad = function (name) {
    return '<div class="ad" data-ad="' + Core.esc(name) + '" aria-hidden="true">' +
      '<b>AD</b><span>광고 영역</span></div>';
  };

  /* ---------------- 라우터 ---------------- */
  Core.parseRoute = function () {
    var h = String(location.hash || '').replace(/^#\/?/, '');
    var p = h ? h.split('/').filter(function (x) { return x !== ''; }) : [];
    function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
    return { name: dec(p[0] || 'home'), parts: p.slice(1).map(dec) };
  };
  Core.go = function (hash) {
    if (location.hash === hash) { window.dispatchEvent(new Event('hashchange')); return; }
    location.hash = hash;
  };

  /* ---------------- 이벤트 위임 ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var fn = window.Actions[el.getAttribute('data-act')];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest ? e.target.closest('[data-act][role="button"], .mapsvg [data-act]') : null;
    if (!el) return;
    var fn = window.Actions[el.getAttribute('data-act')];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest ? e.target.closest('select[data-act], input[data-act]') : null;
    if (!el) return;
    var fn = window.Actions[el.getAttribute('data-act')];
    if (fn) fn(el, e);
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest ? e.target.closest('input[data-live], textarea[data-live]') : null;
    if (!el) return;
    var fn = window.Actions[el.getAttribute('data-live')];
    if (fn) fn(el, e);
  });

  /* ---------------- 날짜/시간 표기 ---------------- */
  Core.todayLabel = function () {
    var d = new Date();
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + w + '요일';
  };
  Core.greeting = function () {
    var h = new Date().getHours();
    if (h < 5) return '늦은 밤에도 함께합니다';
    if (h < 11) return '좋은 아침입니다';
    if (h < 17) return '평안한 오후입니다';
    if (h < 22) return '좋은 저녁입니다';
    return '오늘도 수고 많으셨습니다';
  };

  /* ---------------- 네이버/카카오 지도 링크 ---------------- */
  Core.mapLinks = function (name, lat, lng) {
    var q = encodeURIComponent(name);
    return {
      naver: 'https://map.naver.com/p/search/' + q,
      kakao: 'https://map.kakao.com/link/search/' + q,
      google: 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng,
      naverRoute: 'https://map.naver.com/p/directions/-/-/-/transit?c=' + lng + ',' + lat + ',15,0,0,0,dh',
      kakaoRoute: 'https://map.kakao.com/link/to/' + q + ',' + lat + ',' + lng
    };
  };
})();
