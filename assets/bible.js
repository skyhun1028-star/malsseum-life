/* ==========================================================================
   말씀 검색 — 개역한글 66권 (지연 로딩) · 구절 바로가기 · 장 읽기
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};

  var ABBR = {
    '창세기': '창', '출애굽기': '출', '레위기': '레', '민수기': '민', '신명기': '신',
    '여호수아': '수', '사사기': '삿', '룻기': '룻', '사무엘상': '삼상', '사무엘하': '삼하',
    '열왕기상': '왕상', '열왕기하': '왕하', '역대상': '대상', '역대하': '대하', '에스라': '스',
    '느헤미야': '느', '에스더': '에', '욥기': '욥', '시편': '시', '잠언': '잠',
    '전도서': '전', '아가': '아', '이사야': '사', '예레미야': '렘', '예레미야애가': '애',
    '에스겔': '겔', '다니엘': '단', '호세아': '호', '요엘': '욜', '아모스': '암',
    '오바댜': '옵', '요나': '욘', '미가': '미', '나훔': '나', '하박국': '합',
    '스바냐': '습', '학개': '학', '스가랴': '슥', '말라기': '말',
    '마태복음': '마', '마가복음': '막', '누가복음': '눅', '요한복음': '요',
    '사도행전': '행', '로마서': '롬', '고린도전서': '고전', '고린도후서': '고후',
    '갈라디아서': '갈', '에베소서': '엡', '빌립보서': '빌', '골로새서': '골',
    '데살로니가전서': '살전', '데살로니가후서': '살후', '디모데전서': '딤전', '디모데후서': '딤후',
    '디도서': '딛', '빌레몬서': '몬', '히브리서': '히', '야고보서': '약',
    '베드로전서': '벧전', '베드로후서': '벧후', '요한1서': '요일', '요한2서': '요이',
    '요한3서': '요삼', '유다서': '유', '요한계시록': '계'
  };

  // 66권 정경 순서(데이터 로드 전에도 장절 이동에 쓸 수 있도록 고정)
  var BOOK_NAMES = [
    '창세기',
    '출애굽기',
    '레위기',
    '민수기',
    '신명기',
    '여호수아',
    '사사기',
    '룻기',
    '사무엘상',
    '사무엘하',
    '열왕기상',
    '열왕기하',
    '역대상',
    '역대하',
    '에스라',
    '느헤미야',
    '에스더',
    '욥기',
    '시편',
    '잠언',
    '전도서',
    '아가',
    '이사야',
    '예레미야',
    '예레미야애가',
    '에스겔',
    '다니엘',
    '호세아',
    '요엘',
    '아모스',
    '오바댜',
    '요나',
    '미가',
    '나훔',
    '하박국',
    '스바냐',
    '학개',
    '스가랴',
    '말라기',
    '마태복음',
    '마가복음',
    '누가복음',
    '요한복음',
    '사도행전',
    '로마서',
    '고린도전서',
    '고린도후서',
    '갈라디아서',
    '에베소서',
    '빌립보서',
    '골로새서',
    '데살로니가전서',
    '데살로니가후서',
    '디모데전서',
    '디모데후서',
    '디도서',
    '빌레몬서',
    '히브리서',
    '야고보서',
    '베드로전서',
    '베드로후서',
    '요한1서',
    '요한2서',
    '요한3서',
    '유다서',
    '요한계시록'
  ];

  var Bible = window.Bible = {
    data: null, loading: false, error: null, q: '', results: null, scope: 'all',
    test: 'OT', bookIdx: -1, note: '', searched: false
  };

  function bookShort(name) { return ABBR[name] || name; }
  function findBook(query) {
    var q = String(query || '').replace(/\s+/g, '');
    if (!q) return -1;
    for (var i = 0; i < BOOK_NAMES.length; i++) {
      if (BOOK_NAMES[i] === q || ABBR[BOOK_NAMES[i]] === q) return i;
    }
    // 부분 일치(예: '요한' → 요한복음 / 요한1서)
    for (var j = 0; j < BOOK_NAMES.length; j++) {
      if (BOOK_NAMES[j].indexOf(q) === 0) return j;
    }
    return -1;
  }

  function parseRef(str) {
    var m = String(str || '').trim().match(/^(.+?)\s*(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) return null;
    var bi = findBook(m[1]);
    if (bi < 0) return null;
    return { book: bi, chapter: Number(m[2]), verse: Number(m[3]), to: m[4] ? Number(m[4]) : null };
  }

  /* 66권 본문 준비 — 여러 곳(성경 보기·무한 랜덤 퀴즈·무작위 암송)이 같은 다운로드를 나눠 쓴다.
     기다리는 콜백은 모두 모아 두었다가 한 번에 알린다(부르는 쪽이 여러 개여도 요청은 한 번). */
  var waiters = [];
  function notify(okStatus) {
    var list = waiters;
    waiters = [];
    list.forEach(function (fn) { try { fn(okStatus); } catch (e) {} });
  }

  function load(cb) {
    if (Bible.data) { if (cb) cb(true); return; }
    if (cb) waiters.push(cb);
    if (Bible.loading) return;
    Bible.loading = true;
    Bible.error = null;
    fetch('data/bible-krv.json', { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        Bible.data = d;
        Bible.loading = false;
        notify(true);
        window.App.render();
      })
      .catch(function (err) {
        Bible.loading = false;
        Bible.error = String(err && err.message || err);
        notify(false);
        window.App.render();
      });
  }
  Bible.load = load;
  Bible.hasData = function () { return !!Bible.data; };

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function highlight(text, q) {
    var safe = Core.esc(text);
    if (!q) return safe;
    try {
      return safe.replace(new RegExp(escapeRe(Core.esc(q)), 'gi'), function (m) { return '<mark>' + m + '</mark>'; });
    } catch (e) { return safe; }
  }

  function searchInData(q) {
    var out = [];
    var needle = q.replace(/\s+/g, '');
    if (needle.length < 1) return out;
    var books = Bible.data.books;
    for (var b = 0; b < books.length; b++) {
      var chs = books[b].chapters;
      for (var c = 0; c < chs.length && out.length < 80; c++) {
        var vs = chs[c];
        for (var v = 0; v < vs.length; v++) {
          if (vs[v].replace(/\s+/g, '').indexOf(needle) !== -1) {
            out.push({ book: b, chapter: c + 1, verse: v + 1, text: vs[v] });
            if (out.length >= 80) break;
          }
        }
      }
    }
    return out;
  }

  function searchInSample(q) {
    var out = [], needle = q.replace(/\s+/g, '');
    (A.verses || []).forEach(function (v) {
      if (v.text.replace(/\s+/g, '').indexOf(needle) !== -1) {
        out.push({ bookName: v.book, chapter: v.chapter, verse: v.verse, text: v.text, ref: v.ref, id: v.id });
      }
    });
    return out;
  }

  function doSearch(q) {
    Bible.q = q;
    Bible.searched = true;
    if (!q) { Bible.results = null; return; }
    if (Bible.data) {
      Bible.results = { full: true, items: searchInData(q) };
    } else {
      Bible.results = { full: false, items: searchInSample(q) };
    }
  }

  /* ---------------- 통독 진도 ---------------- */
  function chapterLabel(key) {
    var p = String(key).split(':');
    var bi = Number(p[0]), ci = Number(p[1]);
    return bookName(bi) + ' ' + ci + '장';
  }

  function readProgressHTML() {
    var s = Core.read.stats();
    return '<div class="card stack" style="margin-top:12px">' +
      '<div class="spread"><b style="font-size:14px">성경 통독 진도</b>' +
        '<span class="tiny muted">' + s.read + ' / ' + s.total + '장 · ' + s.pct + '%</span></div>' +
      '<div class="progress"><div class="progress__bar" style="width:' + s.pct + '%"></div></div>' +
      '<div class="row row--wrap" style="gap:6px">' +
        '<span class="badge badge--sage">연속 읽기 ' + s.streak + '일</span>' +
        '<span class="badge badge--line">' + (s.today ? '오늘 읽었어요' : '오늘은 아직') + '</span>' +
        (s.last ? '<span class="badge badge--line">최근 ' + Core.esc(chapterLabel(s.last)) + '</span>' : '') +
      '</div>' +
      '<p class="tiny muted">권을 골라 장을 읽고 <b>읽음 완료</b>를 누르면 기록돼요. 초기화하지 않는 한 이 기기에 계속 남습니다.</p>' +
    '</div>';
  }

  /* ---------------- 검색 홈 ---------------- */
  function homeHTML() {
    return '<div class="vhead"><h2>성경 보기</h2>' +
      '<p class="small muted">개역한글 66권 · 31,102절. “요 3:16”처럼 장절을 바로 입력해도 됩니다.</p></div>' +
      Core.krvNote() +
      '<div class="search"><label class="field">' + Core.icon('search') +' +
        '<input type="search" id="bibleQ" data-live="bible-input" value="' + Core.esc(Bible.q) + '" ' +
        'placeholder="단어·구절·장절 (예: 사랑, 시 23:1)" aria-label="성경 검색" autocomplete="off"></label>' +
        '<button class="iconbtn" data-act="bible-clear" aria-label="지우기">' + Core.icon('x') + '</button>' +
      '</div>' +
      '<div id="bibleBody">' + bodyHTML() + '</div>' +
      Core.ad('bible');
  }

  /* 검색 결과 영역만 다시 그린다(입력 중 한글 조합이 끊기지 않도록) */
  function refreshBody() {
    var box = document.getElementById('bibleBody');
    if (box) box.innerHTML = bodyHTML();
  }

  function bodyHTML() {
    var ref = parseRef(Bible.q);
    var body = '';

    if (Bible.q) {
      if (ref) {
        /* 장절을 바로 입력한 경우 — 이동 안내만 보여 주고,
           "요 3:16"이라는 글자를 그대로 찾은 결과(0곳)는 감춘다(모순되는 안내 방지) */
        var refLabel = bookName(ref.book) + ' ' + ref.chapter + ':' + (ref.to ? ref.verse + '-' + ref.to : ref.verse);
        body += '<div class="notice" style="margin-top:12px">' +
          Core.esc(refLabel) + '으로 이동합니다. ' +
          '<a href="#/bible/read/' + ref.book + '/' + ref.chapter + '/' + ref.verse + '">바로 열기 →</a></div>';
        if (Bible.loading) {
          body += '<div class="loading"><i class="spinner"></i>성경 본문을 불러오는 중이에요…</div>';
        }
        if (Bible.error) {
          body += '<div class="notice notice--warn" style="margin-top:12px">전체 성경을 불러오지 못했어요(' + Core.esc(Bible.error) + ').</div>';
        }
        return body;
      }
      if (!Bible.data && !Bible.loading) {
        body += '<div class="card stack" style="margin-top:12px">' +
          '<b style="font-size:14px">전체 성경 검색을 켜시겠어요?</b>' +
          '<p class="small muted">지금은 앱에 담긴 ' + (A.verses ? A.verses.length : 0) + '개 구절에서만 찾았어요. 66권 전체(4.3MB)를 한 번만 내려받으면 모든 절을 검색할 수 있어요.</p>' +
          '<button class="btn btn--primary btn--sm" data-act="bible-load">성경 66권 불러오기</button>' +
        '</div>';
      }
      if (Bible.loading) {
        body += '<div class="loading"><i class="spinner"></i>성경 본문을 불러오는 중이에요…</div>';
      }
      if (Bible.error) {
        body += '<div class="notice notice--warn" style="margin-top:12px">전체 성경을 불러오지 못했어요(' + Core.esc(Bible.error) + '). 담긴 구절에서 계속 찾아 드릴게요.</div>';
      }
      var res = Bible.results;
      if (res) {
        var cut = res.items.length >= 80; /* 80곳에서 잘린 경우 — 80곳이 전부라고 읽히지 않게 */
        body += '<div class="qhead"><span>' +
          (cut ? (res.full ? '전체 성경' : '담긴 구절') + '에서 상위 80곳 표시 · 더 구체적인 단어로 찾아보세요'
               : (res.full ? '전체 성경' : '담긴 구절') + '에서 ' + res.items.length + '곳') +
          '</span><span class="tiny muted">' + Core.esc(Bible.q) + '</span></div>';
        if (!res.items.length) {
          body += '<div class="empty">검색 결과가 없어요. 다른 단어로 찾아보세요.</div>';
        } else {
          body += '<div class="results">' + res.items.map(function (it) {
            var bi = it.ref ? findBook(it.bookName) : it.book;
            var refName = it.ref || (bookName(bi) + ' ' + it.chapter + ':' + it.verse);
            return '<button class="hit" data-act="bible-open" data-b="' + bi + '" data-c="' + it.chapter + '" data-v="' + it.verse + '">' +
              '<span class="hit__ref">' + Core.esc(refName) + '</span>' +
              '<span class="hit__text">' + highlight(it.text, Bible.q) + '</span></button>';
          }).join('') + '</div>';
        }
      }
    } else {
      body +=
        '<div class="sect"><h2>성경 찾아보기</h2><span class="more">' + (Bible.data ? '66권' : '준비 중') + '</span></div>' +
        readProgressHTML() +
        '<div style="margin-top:12px">' + bookBrowserHTML() + '</div>' +
        '<div class="sect"><h2>암송 구절에서 찾기</h2><span class="more">' + (A.verses ? A.verses.length + '개' : '') + '</span></div>' +
        '<div class="vlist">' + (A.verses || []).slice(0, 5).map(function (v) {
          return '<a class="vitem" href="#/memo/' + encodeURIComponent(v.id) + '"><span class="vitem__top">' +
            '<span class="vitem__ref">' + Core.esc(v.ref) + '</span><span class="badge badge--line">' + Core.esc(v.theme) + '</span></span>' +
            '<span class="vitem__text">' + Core.esc(v.text) + '</span></a>';
        }).join('') + '</div>';
    }

    return body;
  }

  function bookName(i) {
    if (Bible.data && Bible.data.books[i]) return Bible.data.books[i].name;
    return BOOK_NAMES[i] || '';
  }

  function bookBrowserHTML() {
    if (!Bible.data) {
      return '<div class="card stack">' +
        '<p class="small muted">성경 66권을 한 번 내려받으면 권·장을 골라 읽고, 모든 절을 검색할 수 있어요. (약 4.3MB, 처음 한 번만)</p>' +
        '<button class="btn btn--primary btn--sm" data-act="bible-load">성경 66권 불러오기</button>' +
      '</div>';
    }
    var books = Bible.data.books;
    var ot = [], nt = [];
    books.forEach(function (b, i) { (i < 39 ? ot : nt).push({ b: b, i: i }); });
    var list = Bible.test === 'OT' ? ot : nt;
    var grid = list.map(function (x) {
      return '<button data-act="bible-book" data-i="' + x.i + '">' + Core.esc(x.b.name) + '</button>';
    }).join('');
    return '<div class="seg" role="group" aria-label="구약 신약" style="margin-bottom:10px">' +
        '<button data-act="bible-test" data-v="OT"' + (Bible.test === 'OT' ? ' class="is-on"' : '') + '>구약 39권</button>' +
        '<button data-act="bible-test" data-v="NT"' + (Bible.test === 'NT' ? ' class="is-on"' : '') + '>신약 27권</button>' +
      '</div>' +
      '<div class="bookgrid">' + grid + '</div>';
  }

  /* ---------------- 책 · 장 선택 ---------------- */
  function bookHTML(idx) {
    var b = Bible.data && Bible.data.books[idx];
    if (!b) return '<div class="empty">책을 찾지 못했어요. <a href="#/bible">검색으로</a></div>';
    var chs = b.chapters.map(function (_, i) {
      var on = Core.read.isRead(idx, i + 1);
      return '<button' + (on ? ' class="is-read"' : '') + ' data-act="bible-chap" data-b="' + idx + '" data-c="' + (i + 1) + '">' + (on ? Core.icon('check') : '') + (i + 1) + '</button>';
    }).join('');
    return '<div class="row" style="margin-bottom:8px"><button class="iconbtn" data-act="bible-home" aria-label="검색으로">' + Core.icon('arrowLeft') + '</button>' +
      '<div><div class="vitem__ref">' + Core.esc(b.name) + '</div>' +
      '<div class="tiny muted">' + (idx < 39 ? '구약' : '신약') + ' · ' + b.chapters.length + '장</div></div></div>' +
      '<div class="chapgrid">' + chs + '</div>';
  }

  /* ---------------- 읽기 ---------------- */
  function readHTML(bi, ci, vi) {
    var b = Bible.data && Bible.data.books[bi];
    if (!b) return '<div class="empty">본문을 찾지 못했어요. <a href="#/bible">검색으로</a></div>';
    var ch = b.chapters[ci - 1];
    if (!ch) return '<div class="empty">장을 찾지 못했어요.</div>';
    var prevCh = ci > 1 ? ci - 1 : null;
    var nextCh = ci < b.chapters.length ? ci + 1 : null;
    var prevBook = (ci === 1 && bi > 0) ? bi - 1 : null;
    var readOn = Core.read.isRead(bi, ci);
    var rs = Core.read.stats();

    var verses = ch.map(function (t, i) {
      return '<div class="rverse" id="v' + (i + 1) + '">' +
        '<span class="n">' + (i + 1) + '</span>' +
        '<span class="t">' + Core.esc(t) + '</span></div>';
    }).join('');

    return '<div class="row" style="margin-bottom:8px"><button class="iconbtn" data-act="bible-bookgo" data-b="' + bi + '" aria-label="장 목록">' + Core.icon('arrowLeft') + '</button>' +
      '<div style="flex:1 1 auto"><div class="vitem__ref">' + Core.esc(b.name + ' ' + ci + '장') + '</div>' +
      '<div class="tiny muted">개역한글 · ' + ch.length + '절</div></div>' +
      '<span class="tiny muted">' + (bi < 39 ? '구약' : '신약') + '</span></div>' +
      '<div class="krvbar">본문: <b>개역한글(1961)</b> · <b>개역개정 아님</b></div>' +
      '<div class="reader">' + verses + '</div>' +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">' +
        '<button class="btn ' + (readOn ? 'btn--primary' : 'btn--ghost') + ' btn--sm" data-act="bible-done" data-b="' + bi + '" data-c="' + ci + '">' +
          (readOn ? Core.icon('check') + '읽음 완료 (취소)' : Core.icon('check') + '이 장 읽음 완료') + '</button>' +
        '<span class="tiny muted" id="readMeta">통독 ' + rs.read + '/' + rs.total + ' · 연속 ' + rs.streak + '일</span>' +
      '</div>' +
      '<div class="row" style="gap:8px;margin-top:10px;justify-content:space-between">' +
        (prevCh ? '<a class="btn btn--ghost btn--sm" href="#/bible/read/' + bi + '/' + prevCh + '">← ' + prevCh + '장</a>'
          : (prevBook !== null ? '<a class="btn btn--ghost btn--sm" href="#/bible/read/' + prevBook + '/' + Bible.data.books[prevBook].chapters.length + '">← ' + Core.esc(bookShort(bookName(prevBook))) + ' 마지막 장</a>' : '<span></span>')) +
        (nextCh ? '<a class="btn btn--ghost btn--sm" href="#/bible/read/' + bi + '/' + nextCh + '">' + nextCh + '장 →</a>'
          : (bi < Bible.data.books.length - 1 ? '<a class="btn btn--ghost btn--sm" href="#/bible/read/' + (bi + 1) + '/1">' + Core.esc(bookShort(bookName(bi + 1))) + ' 1장 →</a>' : '<span></span>')) +
      '</div>' +
      '<div class="row" style="gap:8px;margin-top:10px">' +
        '<button class="btn btn--ghost btn--sm" data-act="bible-copy" data-b="' + bi + '" data-c="' + ci + '">이 장 복사</button>' +
        '<a class="btn btn--ghost btn--sm" href="#/bible">검색으로</a>' +
      '</div>' +
      Core.ad('bible-read');
  }

  /* ---------------- 라우트 ---------------- */
  Views.bible = function (parts) {
    if (parts[0] === 'read') {
      if (!Bible.data) {
        load();
        return {
          title: '본문',
          html: '<div class="loading"><i class="spinner"></i>성경 본문을 불러오는 중이에요…</div>'
        };
      }
      return { title: '본문', html: readHTML(Number(parts[1]), Number(parts[2]), Number(parts[3])) };
    }
    if (parts[0] === 'book') {
      if (!Bible.data) { load(); return { title: '성경', html: '<div class="loading"><i class="spinner"></i>불러오는 중…</div>' }; }
      return { title: '성경', html: bookHTML(Number(parts[1])) };
    }
    return {
      title: '검색',
      html: homeHTML(),
      mount: function () {
        var inp = document.getElementById('bibleQ');
        if (inp && document.activeElement !== inp && Bible.q && inp.value === Bible.q) {
          /* 유지 */
        }
        if (Bible.data && !Bible.results && Bible.q) doSearch(Bible.q);
      }
    };
  };

  // 읽기 화면 진입 시 해당 절로 스크롤
  window.addEventListener('hashchange', function () {
    var r = Core.parseRoute();
    if (r.name === 'bible' && r.parts[0] === 'read' && r.parts[3]) {
      setTimeout(function () {
        var el = document.getElementById('v' + r.parts[3]);
        if (el && el.scrollIntoView) {
          try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
        }
      }, 60);
    }
  });

  /* ---------------- 액션 ---------------- */
  var deb;
  Actions['bible-input'] = function (el) {
    var v = el.value;
    clearTimeout(deb);
    deb = setTimeout(function () {
      if (parseRef(v) && !Bible.data) load();
      doSearch(v.trim());
      var inp = document.getElementById('bibleQ');
      if (inp && inp.value !== v) return; // 그 사이 입력이 바뀌었으면 건너뜀
      refreshBody();
    }, 200);
  };
  Actions['bible-clear'] = function () { Bible.q = ''; Bible.results = null; Bible.searched = false; window.App.render(); };
  Actions['bible-load'] = function () { load(); window.App.render(); };
  Actions['bible-test'] = function (el) { Bible.test = el.getAttribute('data-v'); window.App.render(); };
  Actions['bible-book'] = function (el) { Core.go('#/bible/book/' + el.getAttribute('data-i')); };
  Actions['bible-done'] = function (el) {
    var bi = Number(el.getAttribute('data-b')), ci = Number(el.getAttribute('data-c'));
    var on = Core.read.toggle(bi, ci);
    el.innerHTML = Core.icon('check') + (on ? '읽음 완료 (취소)' : '이 장 읽음 완료');
    el.classList.toggle('btn--primary', on);
    el.classList.toggle('btn--ghost', !on);
    var meta = document.getElementById('readMeta');
    if (meta) {
      var s = Core.read.stats();
      meta.textContent = '통독 ' + s.read + '/' + s.total + ' · 연속 ' + s.streak + '일';
    }
    Core.toast(on ? '이 장을 읽음으로 기록했어요. (' + chapterLabel(bi + ':' + ci) + ')' : '읽음 표시를 취소했어요.');
  };
  Actions['bible-chap'] = function (el) {
    Core.go('#/bible/read/' + el.getAttribute('data-b') + '/' + el.getAttribute('data-c'));
  };
  Actions['bible-bookgo'] = function (el) { Core.go('#/bible/book/' + el.getAttribute('data-b')); };
  Actions['bible-open'] = function (el) {
    Core.go('#/bible/read/' + el.getAttribute('data-b') + '/' + el.getAttribute('data-c') +
      (el.getAttribute('data-v') ? '/' + el.getAttribute('data-v') : ''));
    var r = Core.parseRoute();
    if (r.parts[3]) {
      setTimeout(function () {
        var node = document.getElementById('v' + r.parts[3]);
        if (node && node.scrollIntoView) { try { node.scrollIntoView({ block: 'center' }); } catch (e) {} }
      }, 80);
    }
  };
  Actions['bible-home'] = function () { Core.go('#/bible'); };
  Actions['bible-copy'] = function (el) {
    var b = Bible.data.books[Number(el.getAttribute('data-b'))];
    var ci = Number(el.getAttribute('data-c'));
    var text = b.name + ' ' + ci + '장\n' + b.chapters[ci - 1].map(function (t, i) { return (i + 1) + ' ' + t; }).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { Core.toast('이 장을 복사했어요.'); },
        function () { Core.toast('복사하지 못했어요.'); });
    } else {
      Core.toast('이 브라우저는 복사를 지원하지 않아요.');
    }
  };
})();
