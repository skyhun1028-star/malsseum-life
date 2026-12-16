/* ==========================================================================
   말씀생활 · 공용 코어 (유틸 · 저장소 · 라우터 · 시트 · 광고 자리)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA = window.BIBLE_APP_DATA || {};
  var Core = window.Core = window.Core || {};   /* icons.js 가 먼저 만든 자리를 덮어쓰지 않는다 */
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
  Core.streakOf = function (days) {
    if (!days || !days.length) return 0;
    var set = {}, i;
    for (i = 0; i < days.length; i++) set[days[i]] = 1;
    var d = new Date(), n = 0;
    if (!set[Core.todayKey(d)]) d.setDate(d.getDate() - 1);
    while (set[Core.todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  Core.streak = function () {
    return Core.streakOf(Core.store.getJSON('ms.days', []));
  };

  /* ---------------- 오늘의 말씀 (날짜 기준 + 다른 말씀 보기) ---------------- */
  Core.dayOfYear = function (d) {
    d = d || new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  };
  Core.todayOffset = function () {
    var st = Core.store.getJSON('ms.today.offset', null);
    var key = Core.todayKey();
    if (!st || st.d !== key || typeof st.n !== 'number') st = { d: key, n: 0 };
    return st;
  };
  Core.setTodayOffset = function (n) {
    Core.store.setJSON('ms.today.offset', { d: Core.todayKey(), n: n });
  };
  Core.todayVerse = function () {
    var vs = (A.verses || []);
    if (!vs.length) return null;
    var n = Core.todayOffset().n;
    var i = ((Core.dayOfYear() + n) % vs.length + vs.length) % vs.length;
    return vs[i];
  };
  Core.shiftTodayVerse = function (delta) {
    var vs = (A.verses || []);
    if (!vs.length) return null;
    Core.setTodayOffset(Core.todayOffset().n + (delta || 1));
    return Core.todayVerse();
  };

  /* ---------------- 본문 표기 (개역한글 · 개역개정 아님) ---------------- */
  Core.KRV = '개역한글(1961)';
  Core.krvBadge = function (extra) {
    return '<span class="krvbadge' + (extra ? ' ' + extra : '') + '">' +
      (Core.icon ? Core.icon('book') : '') + '개역한글판 · 개역개정 아님</span>';
  };
  Core.krvNote = function () {
    return '<div class="krvbar">본문은 저작권이 끝난 <b>개역한글(1961)</b>입니다 · <b>개역개정이 아닙니다</b></div>';
  };

  /* ---------------- 통독 기록 (읽은 장 · 연속 읽기 일수) ---------------- */
  var READ_KEY = 'ms.read.chapters';
  var READ_DAYS = 'ms.read.days';
  var TOTAL_CHAPTERS = 1189;   /* 개역한글 66권 전체 장 수 */
  function readKey(b, c) { return b + ':' + c; }
  Core.read = {
    total: TOTAL_CHAPTERS,
    list: function () {
      var l = Core.store.getJSON(READ_KEY, []);
      return Object.prototype.toString.call(l) === '[object Array]' ? l : [];
    },
    isRead: function (b, c) { return Core.read.list().indexOf(readKey(b, c)) !== -1; },
    /* 읽음 표시를 켜거나 끈다 → 지금 읽은 상태를 돌려준다 */
    toggle: function (b, c) {
      var l = Core.read.list(), k = readKey(b, c), i = l.indexOf(k), on;
      if (i === -1) { l.push(k); on = true; } else { l.splice(i, 1); on = false; }
      Core.store.setJSON(READ_KEY, l);
      if (on) Core.read.markDay();
      return on;
    },
    markDay: function () {
      var days = Core.store.getJSON(READ_DAYS, []);
      var t = Core.todayKey();
      if (days[days.length - 1] !== t) {
        days.push(t);
        if (days.length > 400) days = days.slice(-400);
        Core.store.setJSON(READ_DAYS, days);
      }
    },
    isTodayRead: function () {
      var days = Core.store.getJSON(READ_DAYS, []);
      return days.indexOf(Core.todayKey()) !== -1;
    },
    stats: function () {
      var l = Core.read.list();
      var days = Core.store.getJSON(READ_DAYS, []);
      return {
        read: l.length,
        total: TOTAL_CHAPTERS,
        pct: Math.min(100, Math.round(l.length / TOTAL_CHAPTERS * 1000) / 10),
        streak: Core.streakOf(days),
        today: Core.read.isTodayRead(),
        last: l.length ? l[l.length - 1] : ''
      };
    }
  };

  /* ---------------- 화면 테마 ----------------
     기본값은 언제나 밝은 종이 테마. OS·브라우저의 다크 모드 설정은 무시하고,
     오른쪽 위 해/달 버튼(또는 더보기 → 화면 테마)으로 고를 때만 어두워진다. */
  var THEMES = { light: '#FAF6EC', dark: '#17181B' };
  Core.theme = function () {
    var v = Core.store.getStr('ms.theme', 'light');
    return THEMES[v] ? v : 'light';
  };
  function paintThemeColor(v) {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', THEMES[v] || THEMES.light);
  }
  Core.applyTheme = function (v) {
    var t = THEMES[v] ? v : 'light';
    try { document.documentElement.setAttribute('data-theme', t); } catch (e) {}
    paintThemeColor(t);
    return t;
  };
  Core.setTheme = function (v) {
    var t = THEMES[v] ? v : 'light';
    Core.store.setStr('ms.theme', t);
    return Core.applyTheme(t);
  };
  Core.toggleTheme = function () { return Core.setTheme(Core.theme() === 'dark' ? 'light' : 'dark'); };
  /* 첫 페인트 전에 저장된 테마를 입힌다(깜빡임 방지) */
  try { document.documentElement.setAttribute('data-theme', Core.theme()); } catch (e) {}

  /* ---------------- 글자 크기 ---------------- */
  var FONT_STEPS = ['normal', 'lg', 'xl'];
  Core.fontStep = function () {
    var v = Core.store.getStr('ms.font', 'normal');
    return FONT_STEPS.indexOf(v) === -1 ? 'normal' : v;
  };
  Core.applyFont = function (v) {
    var step = FONT_STEPS.indexOf(v) === -1 ? Core.fontStep() : v;
    try { document.documentElement.setAttribute('data-fs', step); } catch (e) {}
  };
  Core.setFontStep = function (v) {
    Core.store.setStr('ms.font', v);
    Core.applyFont(v);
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
    sheetEl.removeAttribute('aria-hidden');
    sheetEl.removeAttribute('inert');
    sheetBg.classList.add('is-on');
    sheetEl.classList.add('is-on');
    sheetEl.scrollTop = 0;
  };
  Core.closeSheet = function () {
    if (!sheetEl) return;
    sheetBg.classList.remove('is-on');
    sheetEl.classList.remove('is-on');
    /* 닫힌 시트가 화면 낭독기·초점 이동에 남지 않도록 */
    sheetEl.setAttribute('aria-hidden', 'true');
    sheetEl.setAttribute('inert', '');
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
