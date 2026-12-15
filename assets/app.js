/* ==========================================================================
   말씀생활 · 앱 셸 (라우터 · 홈 화면 · 하단 탭)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};
  var appEl, navEl;
  var current = 'home';

  var TABS = [
    { id: 'home', href: '#/', icon: '🏠', label: '홈' },
    { id: 'quiz', href: '#/quiz', icon: '📖', label: '퀴즈' },
    { id: 'memo', href: '#/memo', icon: '🎤', label: '암송' },
    { id: 'bible', href: '#/bible', icon: '🔍', label: '검색' },
    { id: 'hymns', href: '#/hymns', icon: '🎵', label: '찬송' },
    { id: 'map', href: '#/map', icon: '⛪', label: '지도' }
  ];

  function tabbarHTML() {
    return TABS.map(function (t) {
      return '<a href="' + t.href + '" data-tab="' + t.id + '"' + (t.id === current ? ' class="is-on" aria-current="page"' : '') + '>' +
        '<span aria-hidden="true">' + t.icon + '</span>' + t.label + '</a>';
    }).join('');
  }

  function setTab(name) {
    current = name;
    Core.$$('[data-tab]', navEl).forEach(function (a) {
      var on = a.getAttribute('data-tab') === name;
      a.classList.toggle('is-on', on);
      if (on) { a.setAttribute('aria-current', 'page'); } else { a.removeAttribute('aria-current'); }
    });
  }

  function render() {
    var r = Core.parseRoute();
    var view = Views[r.name] || Views.home;
    var out = null;
    try {
      out = view(r.parts);
    } catch (err) {
      out = { html: '<div class="empty">화면을 그리는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.</div>' };
      if (window.console) console.error(err);
    }
    appEl.innerHTML = out.html;
    if (out.mount) { try { out.mount(); } catch (e2) { if (window.console) console.error(e2); } }
    setTab(r.name === 'home' ? 'home' : r.name);
    document.title = (out.title ? out.title + ' · ' : '') + '말씀생활';
    try { window.scrollTo(0, 0); } catch (e) { /* 구형·특수 환경 */ }
    Core.closeSheet();
  }

  /* ---------------- 홈 ---------------- */
  function dayIndex(n) {
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    var doy = Math.floor((d - start) / 86400000);
    return ((doy % n) + n) % n;
  }

  function quizSummary() {
    var levels = (A.quiz || []);
    var sum = 0, cnt = 0, plays = 0;
    levels.forEach(function (l) {
      var best = Core.store.getNum('ms.quiz.best.' + l.id, 0);
      var p = Core.store.getNum('ms.quiz.plays.' + l.id, 0);
      if (p > 0) { sum += best; cnt++; }
      plays += p;
    });
    return { avg: cnt ? Math.round(sum / cnt) : 0, plays: plays, levels: levels.length };
  }

  function memoSummary() {
    var vs = (A.verses || []);
    var done = 0;
    vs.forEach(function (v) {
      if (Core.store.getNum('ms.memo.done.' + v.id, 0) >= 4) done++;
    });
    return { done: done, total: vs.length };
  }

  Views.home = function () {
    var vs = (A.verses || []);
    var v = vs.length ? vs[dayIndex(vs.length)] : null;
    var q = quizSummary();
    var m = memoSummary();
    var st = Core.streak();
    var ch = (A.churches && A.churches.items) || [];
    var denoms = [];
    ch.forEach(function (c) {
      if (denoms.indexOf(c.denominationShort) === -1) denoms.push(c.denominationShort);
    });
    var denomCount = denoms.length;

    var hero = v ? (
      '<section class="hero">' +
        '<div class="hero__kicker">오늘의 말씀 · ' + Core.esc(Core.todayLabel()) + '</div>' +
        '<p class="hero__text">' + Core.esc(v.text) + '</p>' +
        '<div class="hero__ref">' + Core.esc(v.ref) + '</div>' +
        '<div class="hero__acts">' +
          '<button class="btn btn--primary btn--sm" data-act="home-sing">🎤 노래방으로 외우기</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="home-blank">빈칸 채우기</button>' +
          '<a class="btn btn--ghost btn--sm" href="#/memo/' + encodeURIComponent(v.id) + '">전체 보기</a>' +
        '</div>' +
      '</section>'
    ) : '<div class="empty">말씀을 불러오지 못했어요.</div>';

    var quick = [
      { icon: '📖', t: '말씀 퀴즈', s: '4단계 · ' + ((A.quiz || []).reduce(function (n, l) { return n + l.questions.length; }, 0)) + '문제', href: '#/quiz' },
      { icon: '🎤', t: '암송 트레이너', s: '읽기 → 빈칸 → 초성 → 통암송', href: '#/memo' },
      { icon: '🔍', t: '말씀 검색', s: '개역한글 전체 66권', href: '#/bible' },
      { icon: '🎵', t: '찬송가', s: '목록 · 공식 영상 검색', href: '#/hymns' },
      { icon: '⛪', t: '교회 지도', s: '천안 서북구 ' + ch.length + '곳', href: '#/map' },
      { icon: '🎯', t: '오늘의 목표', s: '한 구절 통암송', href: '#/memo' }
    ];

    return {
      title: '홈',
      html:
        hero +
        '<div class="sect"><h2>바로 시작</h2><span class="more">' + Core.esc(Core.greeting()) + '</span></div>' +
        '<div class="quick">' +
          quick.map(function (k) {
            return '<a class="qcard" href="' + k.href + '"><span aria-hidden="true">' + k.icon + '</span><b>' +
              Core.esc(k.t) + '</b><small>' + Core.esc(k.s) + '</small></a>';
          }).join('') +
        '</div>' +
        '<div class="sect"><h2>나의 기록</h2><span class="more">이 기기에 저장됩니다</span></div>' +
        '<div class="stats">' +
          '<div class="stat"><b>' + q.avg + '<span style="font-size:12px">%</span></b><small>퀴즈 평균</small></div>' +
          '<div class="stat"><b>' + m.done + '<span style="font-size:12px">/' + m.total + '</span></b><small>암송 완료</small></div>' +
          '<div class="stat"><b>' + st + '<span style="font-size:12px">일</span></b><small>연속 기록</small></div>' +
        '</div>' +
        Core.ad('home-mid') +
        '<div class="sect"><h2>천안 서북구 교회 지도</h2><a class="more" href="#/map">전체 보기 →</a></div>' +
        '<a class="churchcard" href="#/map" style="text-decoration:none">' +
          '<div class="spread"><h3 style="font-size:15px">정통 교단 교회 ' + ch.length + '곳</h3>' +
          '<span class="badge badge--sage">' + denomCount + '개 교단</span></div>' +
          '<p class="small muted">' + Core.esc(denoms.join('·')) + ' 교단과 예배 시간을 한눈에. 맛집 지도처럼 태그로 골라 보세요.</p>' +
          '<div class="row row--wrap">' +
            (A.churches ? A.churches.tags.slice(0, 4).map(function (t) {
              return '<span class="badge badge--line">#' + Core.esc(t.label) + '</span>';
            }).join('') : '') +
          '</div>' +
        '</a>'
    };
  };

  Views.about = function () {
    return {
      title: '앱 소개',
      html:
        '<div class="vhead"><h2>말씀생활</h2><p class="small muted">말씀을 외우고, 노래하고, 찾고, 잇는 하루</p></div>' +
        '<div class="card stack">' +
          '<h3 style="font-size:15px">무엇을 할 수 있나요</h3>' +
          '<p class="small muted">· 말씀 퀴즈 4단계(유년부·청년·장년·성경 고수)<br>' +
          '· 노래방 자막 암송 — 성우 낭독(66구절 전체)과 랩 버전, 마이크 채점(지원 브라우저)<br>' +
          '· 개역한글 전체 66권 검색과 읽기<br>· 찬송가 목록과 공식 영상 검색<br>' +
          '· 천안 서북구 정통 교단 교회 지도</p>' +
          '<div class="divider"></div>' +
          '<h3 style="font-size:15px">저작권</h3>' +
          '<p class="small muted">성경 본문은 저작권이 만료된 개역한글(1961)을 사용합니다. 개역개정·새번역 등은 대한성서공회의 저작물이라 넣지 않았습니다. 찬송가 가사도 저작권 보호 대상이므로 수록하지 않고 공식 영상으로 연결합니다.</p>' +
          '<div class="divider"></div>' +
          '<h3 style="font-size:15px">교회 지도</h3>' +
          '<p class="small muted">한국 교회협의회·한국기독교총연합회에 속한 정통 교단 소속 교회만 수록합니다. 이단·사이비로 규정된 단체와 교단이 확인되지 않은 곳은 넣지 않습니다. 카드마다 교단과 출처, 확인일을 표시합니다.</p>' +
        '</div>' +
        '<div class="sect"><h2>문의</h2></div>' +
        '<p class="small muted">의견이나 정정할 정보가 있으면 알려 주세요. 교회 정보는 확인되는 대로 고칩니다.</p>'
    };
  };

  /* ---------------- 시작 ---------------- */
  function boot() {
    appEl = document.getElementById('app');
    navEl = document.getElementById('tabbar');
    navEl.innerHTML = tabbarHTML();
    window.addEventListener('hashchange', render);
    render();

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.App = { render: render, setTab: setTab };
})();
