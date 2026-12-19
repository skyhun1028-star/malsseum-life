/* ==========================================================================
   말씀생활 · 앱 셸 (라우터 · 첫 화면 · 하단 탭 · 글자 크기)
   첫 화면은 오늘의 말씀 · 성경 보기 · 퀴즈/암송 세 가지에 집중하고,
   찬송가와 교회 지도는 '더보기'로 보낸다.
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};
  var appEl, navEl;
  var current = 'home';

  var TABS = [
    { id: 'home', href: '#/', icon: 'sun', label: '오늘' },
    { id: 'bible', href: '#/bible', icon: 'book', label: '성경' },
    { id: 'quiz', href: '#/quiz', icon: 'quiz', label: '퀴즈' },
    { id: 'memo', href: '#/memo', icon: 'mic', label: '암송' },
    { id: 'more', href: '#/more', icon: 'more', label: '더보기' }
  ];

  /* 어느 화면이 어느 탭을 켤지 — 찬송가·지도·소개는 '더보기' 아래로 묶는다 */
  var TAB_FOR = {
    home: 'home', bible: 'bible', quiz: 'quiz', memo: 'memo',
    more: 'more', hymns: 'more', map: 'more', about: 'more'
  };

  function tabbarHTML() {
    return TABS.map(function (t) {
      return '<a href="' + t.href + '" data-tab="' + t.id + '"' + (t.id === current ? ' class="is-on" aria-current="page"' : '') + '>' +
        Core.icon(t.icon) + t.label + '</a>';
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
    /* 첫 화면 아래에 정적으로 담아 둔 읽을거리(묵상노트·찬송가 이야기 미리보기)는 홈 화면에서만 보인다 */
    var homeRead = document.getElementById('home-read');
    if (homeRead) homeRead.hidden = (r.name !== 'home');
    setTab(TAB_FOR[r.name] || 'home');
    /* 검색 결과에 쓰이는 제목 — 화면이 바뀌어도 핵심 키워드는 남긴다 */
    document.title = (out.title ? out.title + ' · ' : '') + '말씀생활 — 개역한글 성경 퀴즈·암송';
    try { window.scrollTo(0, 0); } catch (e) { /* 구형·특수 환경 */ }
    Core.closeSheet();
  }

  /* ---------------- 기록 요약 ---------------- */
  function quizSummary() {
    var levels = (A.quiz || []);
    var sum = 0, cnt = 0, plays = 0;
    levels.concat([{ id: 'infinite' }]).forEach(function (l) {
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

  /* ---------------- 글자 크기 ---------------- */
  var FONT_STEPS = [
    { v: 'normal', t: '보통', s: '지금 크기', px: 17 },
    { v: 'lg', t: '크게', s: '한 단계 크게', px: 19 },
    { v: 'xl', t: '아주 크게', s: '어르신께 편안하게', px: 22 }
  ];

  function fontSheetHTML() {
    var cur = Core.fontStep();
    var dark = Core.theme() === 'dark';
    return '<h3 style="font-size:18px">글자 크기</h3>' +
      '<p class="small muted" style="margin-top:4px">고른 크기는 이 기기에 저장돼요.</p>' +
      '<div class="fontopts">' +
        FONT_STEPS.map(function (f) {
          return '<button class="fontopt' + (f.v === cur ? ' is-on' : '') + '" data-act="font-set" data-v="' + f.v + '">' +
            '<b style="font-size:' + f.px + 'px">가</b>' +
            '<span>' + f.t + '</span><small>' + f.s + '</small></button>';
        }).join('') +
      '</div>' +
      '<div class="divider"></div>' +
      '<h3 style="font-size:18px">화면 테마</h3>' +
      '<p class="small muted" style="margin-top:4px">기본은 밝은 종이 테마예요. 어두운 곳에서만 어둡게 바꿔 보세요.</p>' +
      '<div class="themerow">' +
        '<button class="themebtn' + (dark ? '' : ' is-on') + '" data-act="theme-set" data-v="light">' + Core.icon('sun') + '밝게</button>' +
        '<button class="themebtn' + (dark ? ' is-on' : '') + '" data-act="theme-set" data-v="dark">' + Core.icon('moon') + '어둡게</button>' +
      '</div>';
  }

  /* 상단 해/달 버튼을 지금 테마에 맞춰 바꾼다 */
  function syncThemeUI() {
    var dark = Core.theme() === 'dark';
    var b = document.querySelector('.appbar [data-act="theme-toggle"]');
    if (!b) return;
    b.innerHTML = Core.icon(dark ? 'sun' : 'moon');
    b.setAttribute('aria-label', dark ? '밝은 테마로 보기' : '어두운 테마로 보기');
    b.setAttribute('title', dark ? '밝은 테마' : '어두운 테마');
  }

  /* ---------------- 첫 화면 ---------------- */
  function startCard(href, icon, title, sub, tone) {
    var icCls = 'start__ic' + (tone ? ' start__ic--' + tone : '');
    return '<a class="start' + (tone === 'gold' ? ' start--rand' : '') + '" href="' + href + '">' +
      '<span class="' + icCls + '" aria-hidden="true">' + Core.icon(icon) + '</span>' +
      '<span class="start__body"><b>' + Core.esc(title) + '</b><small>' + Core.esc(sub) + '</small></span>' +
      '<span class="start__go" aria-hidden="true">' + Core.icon('chevron') + '</span></a>';
  }

  Views.home = function () {
    var vs = (A.verses || []);
    var v = Core.todayVerse();
    var q = quizSummary();
    var m = memoSummary();
    var rd = Core.read.stats();
    var offset = Core.todayOffset().n;
    var ch = (A.churches && A.churches.items) || [];
    var qTotal = (A.quiz || []).reduce(function (n, l) { return n + l.questions.length; }, 0);
    var vTotal = (A.verses || []).length;

    var hero = v ? (
      '<section class="hero" aria-label="오늘의 말씀">' +
        Core.ornament('hero__orn') +
        '<div class="hero__top">' +
          '<div class="hero__kicker">' + Core.icon('calendar') + '오늘의 말씀 · ' + Core.esc(Core.todayLabel()) + '</div>' +
          '<button class="iconbtn iconbtn--sm" data-act="home-next" aria-label="다른 말씀 보기" title="다른 말씀 보기">' + Core.icon('refresh') + '</button>' +
        '</div>' +
        '<p class="hero__text">' + Core.esc(v.text) + '</p>' +
        '<div class="hero__ref">' + Core.esc(v.ref) + '</div>' +
        '<div class="hero__krv">' + Core.krvBadge() + (offset ? '<button class="linkbtn" data-act="home-today">오늘의 말씀으로</button>' : '') + '</div>' +
        '<div class="hero__acts hero__acts--main">' +
          '<button class="btn btn--primary" data-act="home-sing">' + Core.icon('mic') + '노래방으로 외우기</button>' +
          '<button class="btn btn--ghost" data-act="home-blank">' + Core.icon('pencil') + '빈칸 채우기</button>' +
        '</div>' +
        '<div class="hero__acts hero__acts--sub">' +
          '<button class="btn btn--ghost" data-act="verse-save">' + Core.icon('image') + '말씀 카드</button>' +
          '<button class="btn btn--ghost" data-act="verse-share">' + Core.icon('share') + '공유하기</button>' +
          '<a class="btn btn--ghost" href="#/memo/' + encodeURIComponent(v.id) + '">' + Core.icon('arrow') + '암송 전체</a>' +
        '</div>' +
      '</section>'
    ) : '<div class="empty">말씀을 불러오지 못했어요.</div>';

    return {
      title: '오늘의 말씀',
      html:
        hero +
        '<div class="sect"><h2>바로 시작</h2><span class="more">' + Core.esc(Core.greeting()) + '</span></div>' +
        '<div class="startgrid">' +
          startCard('#/bible', 'book', '성경 보기', '개역한글 66권 · 검색과 통독') +
          startCard('#/quiz', 'quiz', '말씀 퀴즈', '4단계 + 무한 랜덤 · ' + qTotal + '문제') +
          startCard('#/memo', 'mic', '암송 트레이너', vTotal + '구절 · 읽기→빈칸→초성→통암송') +
          startCard('#/hymns', 'music', '찬송가', '34곡 목록 · 공식 영상으로 듣기', 'gold') +
        '</div>' +
        '<div class="sect"><h2>나의 기록</h2><span class="more">이 기기에 저장됩니다</span></div>' +
        '<div class="stats stats--4">' +
          '<div class="stat"><b>' + m.done + '<span style="font-size:12px">/' + m.total + '</span></b><small>암송 완료</small></div>' +
          '<div class="stat"><b>' + rd.read + '<span style="font-size:12px">/' + rd.total + '</span></b><small>통독한 장</small></div>' +
          '<div class="stat"><b>' + rd.streak + '<span style="font-size:12px">일</span></b><small>연속 읽기</small></div>' +
          '<div class="stat"><b>' + q.avg + '<span style="font-size:12px">%</span></b><small>퀴즈 평균</small></div>' +
        '</div>' +
        Core.ad('home-mid') +
        '<div class="sect"><h2>이어서</h2><a class="more" href="#/more">전체 보기</a></div>' +
        '<div class="row row--wrap" style="gap:8px">' +
          '<a class="chip" href="#/hymns">' + Core.icon('music') + '찬송가 34곡</a>' +
          '<a class="chip" href="#/map">' + Core.icon('church') + '천안 교회 지도 ' + ch.length + '곳</a>' +
          '<a class="chip" href="#/more">' + Core.icon('more') + '더보기</a>' +
        '</div>' +
        Core.ad('home-bottom')
    };
  };

  /* ---------------- 더보기 ---------------- */
  function themeRowHTML() {
    var dark = Core.theme() === 'dark';
    return '<button class="start' + (dark ? ' start--rand' : '') + '" data-act="theme-toggle" data-theme-row>' +
      '<span class="start__ic' + (dark ? ' start__ic--gold' : '') + '" aria-hidden="true">' + Core.icon(dark ? 'moon' : 'sun') + '</span>' +
      '<span class="start__body"><b>화면 테마</b><small>' +
        (dark ? '어둡게 보는 중 · 누르면 밝게' : '밝게 보는 중 · 누르면 어둡게') +
      '</small></span>' +
      '<span class="start__go" aria-hidden="true">' + Core.icon(dark ? 'sun' : 'moon') + '</span></button>';
  }

  Views.more = function () {
    var ch = (A.churches && A.churches.items) || [];
    return {
      title: '더보기',
      html:
        '<div class="vhead"><h2>더보기</h2><p class="small muted">찬송가와 교회 지도, 앱 설정이에요.</p></div>' +
        '<div class="startlist">' +
          startCard('#/hymns', 'music', '찬송가', '34곡 목록 · 공식 영상으로 듣기', 'gold') +
          startCard('#/map', 'church', '천안 서북구 교회 지도', '정통 교단 교회 ' + ch.length + '곳 · 예배 시간') +
        '</div>' +
        '<div class="sect"><h2>앱 설정</h2></div>' +
        '<div class="startlist">' +
          '<button class="start" data-act="font-sheet">' +
            '<span class="start__ic start__ic--gold" aria-hidden="true">가</span>' +
            '<span class="start__body"><b>글자 크기</b><small>보통 · 크게 · 아주 크게</small></span>' +
            '<span class="start__go" aria-hidden="true">' + Core.icon('chevron') + '</span></button>' +
          themeRowHTML() +
          startCard('articles/index.html', 'book', '묵상노트 · 찬송가 이야기', '성경 묵상 7편 · 찬송가 배경 이야기 5편') +
          startCard('about.html', 'info', '사이트 소개', '목적 · 개역한글 안내 · 교회 지도 기준') +
          '<a class="start" href="guide.html">' +
            '<span class="start__ic" aria-hidden="true">' + Core.icon('info') + '</span>' +
            '<span class="start__body"><b>이용안내</b><small>기능 사용법 · 화면 설정 · 자주 묻는 질문</small></span>' +
            '<span class="start__go" aria-hidden="true">' + Core.icon('chevron') + '</span></a>' +
          '<a class="start" href="privacy.html">' +
            '<span class="start__ic" aria-hidden="true">' + Core.icon('lock') + '</span>' +
            '<span class="start__body"><b>개인정보처리방침</b><small>기록은 이 기기에만 저장됩니다</small></span>' +
            '<span class="start__go" aria-hidden="true">' + Core.icon('chevron') + '</span></a>' +
        '</div>' +
        '<div class="krvbar" style="margin-top:20px">이 앱의 성경 본문은 <b>개역한글(1961)</b>입니다 · <b>개역개정이 아닙니다</b></div>'
    };
  };

  Views.about = function () {
    var vTotal = (A.verses || []).length;
    return {
      title: '앱 소개',
      html:
        '<div class="vhead"><h2>말씀생활</h2><p class="small muted">말씀을 외우고, 찾고, 잇는 하루</p></div>' +
        '<div class="card stack">' +
          '<h3 style="font-size:15px">무엇을 할 수 있나요</h3>' +
          '<p class="small muted">· 오늘의 말씀 — 날짜에 맞춘 구절, 말씀 카드 이미지 저장·공유<br>' +
          '· 말씀 퀴즈 4단계(유년부·청년·장년·성경 고수) + 무한 랜덤 퀴즈(66권에서 매번 새 10문제)<br>' +
          '· 암송 트레이너 — 읽기 → 빈칸 → 초성 → 통암송(성우 낭독 ' + vTotal + '구절, 속도 조절) + 무작위 구절 뽑기(66권에서 새 구절)<br>' +
          '· 개역한글 전체 66권 검색·읽기, 통독 체크와 연속 읽기 기록<br>' +
          '· 글자 크기 조절(보통·크게·아주 크게)<br>' +
          '· 찬송가 34곡 목록과 공식 영상 검색, 천안 서북구 정통 교단 교회 지도</p>' +
          '<div class="divider"></div>' +
          '<h3 style="font-size:15px">성경 본문</h3>' +
          '<p class="small muted">이 앱은 저작권이 만료된 <b>개역한글(1961)</b>을 사용합니다. <b>개역개정이 아닙니다.</b> 개역개정·새번역 등은 대한성서공회의 저작물이라 넣지 않았습니다. 찬송가 가사도 저작권 보호 대상이므로 수록하지 않고 공식 영상으로 연결합니다.</p>' +
          '<div class="divider"></div>' +
          '<h3 style="font-size:15px">교회 지도</h3>' +
          '<p class="small muted">한국 교회협의회·한국기독교총연합회에 속한 정통 교단 소속 교회만 수록합니다. 이단·사이비로 규정된 단체와 교단이 확인되지 않은 곳은 넣지 않습니다. 카드마다 교단과 출처, 확인일을 표시합니다.</p>' +
          '<div class="divider"></div>' +
          '<h3 style="font-size:15px">기록</h3>' +
          '<p class="small muted">퀴즈 점수·암송 단계·통독 기록·글자 크기는 이 기기(브라우저)에만 저장되고 서버로 보내지 않습니다.</p>' +
        '</div>' +
        '<div class="sect"><h2>문의</h2></div>' +
        '<p class="small muted">의견이나 정정할 정보가 있으면 알려 주세요. 교회 정보는 확인되는 대로 고칩니다.</p>'
    };
  };

  /* ---------------- 오늘의 말씀 카드 ---------------- */
  function cardCanvas() {
    var cv = document.getElementById('verseCardCanvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'verseCardCanvas';
      cv.hidden = true;
      cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
    }
    return cv;
  }

  function drawTodayCard() {
    var v = Core.todayVerse();
    if (!v || !window.VerseCard) return null;
    var cv = cardCanvas();
    return window.VerseCard.draw(cv, v, Core.todayLabel()) ? cv : null;
  }

  Actions['verse-save'] = function () {
    var v = Core.todayVerse();
    if (!v) return;
    var cv = drawTodayCard();
    if (!cv) { Core.toast('이 브라우저에서는 카드 이미지를 만들 수 없어요.'); return; }
    var url = '';
    try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; }
    Core.sheet(
      '<h3 style="font-size:16px">오늘의 말씀 카드</h3>' +
      '<p class="small muted" style="margin-top:4px">이미지를 길게 눌러 ‘사진에 저장’하거나, 아래 버튼으로 내려받으세요.</p>' +
      (url ? '<img class="cardpreview" src="' + url + '" alt="오늘의 말씀 카드 미리보기">' : '<div class="empty">미리보기를 만들지 못했어요. 아래 버튼으로 저장해 보세요.</div>') +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn--primary" style="flex:1" data-act="verse-download">이미지 저장</button>' +
        '<button class="btn btn--ghost" data-act="sheet-close">닫기</button>' +
      '</div>'
    );
  };

  Actions['verse-download'] = function () {
    var cv = drawTodayCard();
    if (!cv || !window.VerseCard) { Core.toast('이 브라우저에서는 저장할 수 없어요.'); return; }
    window.VerseCard.download(cv, function (ok) {
      Core.toast(ok ? '말씀 카드 PNG를 저장했어요. (다운로드·사진 앱 확인)' : '저장을 시작하지 못했어요. 이미지를 길게 눌러 저장해 주세요.');
    });
  };

  Actions['verse-share'] = function () {
    var v = Core.todayVerse();
    if (!v) return;
    var cv = drawTodayCard();
    if (!window.VerseCard) { Core.toast('이 브라우저에서는 공유할 수 없어요.'); return; }
    window.VerseCard.share(cv, v, function (res) {
      if (res === 'copied') Core.toast('공유 문구를 복사했어요. 원하는 곳에 붙여넣어 주세요.');
      else if (res === 'failed') Core.toast('공유를 시작하지 못했어요. 화면을 길게 눌러 복사해 주세요.');
    });
  };

  Actions['home-next'] = function () {
    Core.shiftTodayVerse(1);
    window.App.render();
    Core.toast('다른 말씀을 보여 드려요.');
  };
  Actions['home-today'] = function () {
    Core.setTodayOffset(0);
    window.App.render();
    Core.toast('오늘의 말씀으로 돌아왔어요.');
  };

  Actions['font-sheet'] = function () { Core.sheet(fontSheetHTML()); };
  Actions['font-set'] = function (el) {
    Core.setFontStep(el.getAttribute('data-v'));
    Core.closeSheet();
    window.App.render();
    Core.toast('글자 크기를 바꿨어요.');
  };

  Actions['theme-set'] = function (el) {
    var t = Core.setTheme(el.getAttribute('data-v'));
    syncThemeUI();
    window.App.render();
    Core.closeSheet();
    Core.toast(t === 'dark' ? '어두운 테마로 바꿨어요.' : '밝은 테마로 바꿨어요.');
  };
  Actions['theme-toggle'] = function () {
    var t = Core.toggleTheme();
    syncThemeUI();
    window.App.render();
    Core.toast(t === 'dark' ? '어두운 테마로 바꿨어요.' : '밝은 테마로 바꿨어요.');
  };

  /* ---------------- 시작 ---------------- */
  function boot() {
    appEl = document.getElementById('app');
    navEl = document.getElementById('tabbar');
    Core.applyTheme(Core.theme());
    Core.applyFont();
    navEl.innerHTML = tabbarHTML();
    syncThemeUI();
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
