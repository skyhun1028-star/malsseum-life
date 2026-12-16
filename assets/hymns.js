/* ==========================================================================
   찬송가 — 목록 · 주제 필터 · 검색 · 공식 영상 연결
   (가사와 반주는 수록하지 않습니다. 재생 기능 없이 목록과 링크만 제공)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};

  var H = window.Hymn = { q: '', theme: 'all' };

  function data() {
    return A.hymns || { items: [], themes: [] };
  }
  function ytSearch(title) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent('찬송가 ' + title);
  }

  /* ---------------- 목록 ---------------- */
  function bodyHTML() {
    var d = data();
    var items = d.items.filter(function (h) {
      if (H.theme !== 'all' && (h.themes || []).indexOf(H.theme) === -1) return false;
      if (H.q && h.title.indexOf(H.q) === -1) return false;
      return true;
    });

    var chips = ['<button class="chip' + (H.theme === 'all' ? ' is-on' : '') + '" data-act="hymn-theme" data-v="all">전체</button>']
      .concat((d.themes || []).map(function (t) {
        return '<button class="chip' + (H.theme === t ? ' is-on' : '') + '" data-act="hymn-theme" data-v="' + Core.esc(t) + '">' + Core.esc(t) + '</button>';
      })).join('');

    var rows = items.map(function (h) {
      return '<div class="hitem">' +
        '<span class="hitem__no" aria-hidden="true">' + Core.icon('note') + '</span>' +
        '<span class="hitem__body"><b>' + Core.esc(h.title) + '</b>' +
          '<small>' + Core.esc((h.themes || []).join(' · ')) + '</small></span>' +
        '<a class="hitem__go" href="' + ytSearch(h.title) + '" target="_blank" rel="noopener">듣기 ↗</a>' +
      '</div>';
    }).join('');

    return '<div class="sect"><h2>찬송가 목록</h2><span class="more">' + items.length + '곡</span></div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="hlist">' + (rows || '<div class="empty">해당하는 찬송가가 없어요.</div>') + '</div>';
  }

  /* 목록 영역만 갱신한다(검색어 입력 중 한글 조합이 끊기지 않도록) */
  function refreshBody() {
    var box = document.getElementById('hymnBody');
    if (box) box.innerHTML = bodyHTML();
  }

  function listHTML() {
    return '<div class="vhead"><h2>찬송가</h2><p class="small muted">' + Core.esc(data().meta ? data().meta.note : '') + '</p></div>' +
      '<div class="search" style="margin:16px 0 12px"><label class="field">' + Core.icon('search') +' +
        '<input type="search" id="hymnQ" data-live="hymn-input" value="' + Core.esc(H.q) + '" placeholder="찬송가 제목으로 찾기" aria-label="찬송가 검색"></label></div>' +
      '<div id="hymnBody">' + bodyHTML() + '</div>' +
      Core.ad('hymns');
  }

  Views.hymns = function () {
    return { title: '찬송가', html: listHTML() };
  };

  /* ---------------- 액션 ---------------- */
  Actions['hymn-theme'] = function (el) { H.theme = el.getAttribute('data-v'); refreshBody(); };

  var tdeb;
  Actions['hymn-input'] = function (el) {
    var v = el.value;
    clearTimeout(tdeb);
    tdeb = setTimeout(function () {
      var inp = document.getElementById('hymnQ');
      if (inp && inp.value !== v) return;
      H.q = v.trim();
      refreshBody();
    }, 180);
  };
})();
