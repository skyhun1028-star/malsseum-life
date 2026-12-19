/* ==========================================================================
   암송 트레이너 — 읽기 · 빈칸 · 초성 · 통암송(성우 낭독 노래방)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};

  var CHOSUNG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  /* 노래방 속도 — 화면의 속도 버튼이 이 배율을 바꾼다.
     · 보통(1.0x)일 때 어절 하나가 900ms: 소리 내어 또박또박 따라 읽는 템포.
       (이전 기본값 470ms는 너무 빨라 따라 읽기 어려웠다 → 약 1.9배 느리게)
     · 성우 음성이 없거나 소리를 껐을 때는 이 배율로 자막이 넘어간다. */
  var SPEED_BASE_MS = 900;
  var SPEEDS = { slow: 0.75, normal: 1, fast: 1.25 };

  /* 무작위 뽑기 구절의 라우트 id. 뽑은 구절은 기기에 저장하지 않고 이 화면 안에서만 산다. */
  var RAND_ID = 'rand';

  var Memo = window.Memo = { filter: 'all', only: 'all', step: 1, puz: null,
    speed: 'normal', sound: true,
    rand: null, randStep: 1, randLoading: false };

  function verses() { return A.verses || []; }
  function isRandom(id) { return id === RAND_ID; }
  function verseById(id) {
    if (isRandom(id)) return Memo.rand;
    var out = null;
    verses().forEach(function (v) { if (v.id === id) out = v; });
    return out;
  }
  function stepOf(id) {
    if (isRandom(id)) return Memo.randStep || 1;
    return Core.store.getNum('ms.memo.step.' + id, 1);
  }
  function isDone(id) {
    if (isRandom(id)) return false;    /* 무작위 구절은 기록에 쌓지 않는다 */
    return Core.store.getNum('ms.memo.done.' + id, 0) >= 4;
  }
  function touchStep(id, n) {
    if (isRandom(id)) {
      if (n > (Memo.randStep || 1)) Memo.randStep = n;
      Core.markDay();
      return;
    }
    var cur = stepOf(id);
    if (n > cur) Core.store.setStr('ms.memo.step.' + id, n);
    Core.markDay();
  }
  function complete(id) {
    if (isRandom(id)) { Memo.randStep = 4; Core.markDay(); return; }
    Core.store.setStr('ms.memo.step.' + id, 4);
    Core.store.setStr('ms.memo.done.' + id, 4);
    Core.markDay();
  }

  /* ---------------- 무작위 구절 뽑기 (개역한글 66권) ---------------- */
  function bibleData() {
    return (window.Bible && window.Bible.data) ? window.Bible.data : null;
  }
  function ensureBible(cb) {
    if (bibleData()) { cb(true); return; }
    if (window.Bible && window.Bible.load) { window.Bible.load(cb); return; }
    cb(false);
  }

  var RAND_STOP = {};
  ('그리고 그러나 그러므로 이러하므로 이는 그것 너희 우리 자기 이런 저런 하시니라 하시되 것이요 있는 모두 모든 하나 같이 하여 어느 그가 내가 네가 우리가 저가 저희 ' +
   '여호와께서 여호와의 여호와가 여호와는 여호와를 하나님이 하나님께서 하나님의 예수께서 예수님이 이스라엘 사람들이 사람에게 저희가 저희에게 너희가 너희에게 이르시되 가라사대 말씀하시되').split(' ')
    .forEach(function (w) { if (w) RAND_STOP[w] = 1; });
  var RAND_NUM = /^[일이삼사오육칠팔구십백천만억조]{2,}(째|번|명|개|년|월|일|달|리|척|자|배|사람|이|가|을|를|에|의|도|와|과|로)?$/;
  var RAND_VERB_END = /(니라|리라|로다|도다|더라|하니|하시|하며|하고|하되|하여|하였|하리|되니|되었|되리|으니|으며|으되|으리|시니|시되|이니|이라|리요|으라|하라|한다|이다)$/;

  function coreOf(w) { return String(w || '').replace(/[^가-힣]/g, ''); }

  /* 암송하기 좋은 길이(22~85자)의 구절에서, 빈칸으로 쓸 어절을 고른다 */
  function pickBlankWords(text) {
    var toks = String(text || '').split(/\s+/);
    var need = toks.length <= 3 ? 1 : (toks.length <= 7 ? 2 : 3);
    var cand = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i], c = coreOf(w);
      if (c.length < 2 || c.length > 5 || w.length > 7 || RAND_STOP[w]) continue;
      if (RAND_NUM.test(w) || RAND_VERB_END.test(c)) continue;
      var same = 0;
      for (var j = 0; j < toks.length; j++) { if (toks[j] === w) same++; }
      if (same !== 1) continue;
      cand.push({ i: i, w: w, score: c.length });
    }
    cand.sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    var chosen = [];
    for (var k = 0; k < cand.length && chosen.length < need; k++) {
      var far = true;
      for (var m = 0; m < chosen.length; m++) {
        if (Math.abs(chosen[m].i - cand[k].i) <= 1) { far = false; break; }
      }
      if (far) chosen.push(cand[k]);
    }
    chosen.sort(function (a, b) { return a.i - b.i; });
    return chosen.map(function (c) { return c.w; });
  }

  var RAND_POOL = null;
  function randPool() {
    if (RAND_POOL) return RAND_POOL;
    var data = bibleData();
    if (!data) return null;
    var out = [];
    data.books.forEach(function (bk, bi) {
      (bk.chapters || []).forEach(function (chs, ci) {
        (chs || []).forEach(function (raw, vi) {
          var t = String(raw || '').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
          if (t.length < 22 || t.length > 85) return;
          var toks = t.split(/\s+/);
          if (toks.length < 4) return;
          if ((t.match(/아들/g) || []).length >= 2) return;   /* 족보 */
          if ((t.match(/[0-9]/g) || []).length > 3) return;   /* 수치 나열 */
          if (toks.some(function (w) { return RAND_NUM.test(w); })) return;  /* 칠 세·사십 년 같은 수 */
          var last = toks[toks.length - 1];
          if (!/(니라|리라|로다|하라|더라|하니|시니|되|이라|하며|하고)$/.test(last)) return;
          out.push({ bi: bi, ci: ci + 1, vi: vi + 1, text: t });
        });
      });
    });
    RAND_POOL = out;
    return out;
  }

  function refOf(it) {
    var data = bibleData();
    var name = data && data.books[it.bi] ? data.books[it.bi].name : '';
    return name + ' ' + it.ci + ':' + it.vi;
  }

  /* 무작위 구절 하나 — 성우 mp3가 없는 구절이라 noAudio 로 표시한다 */
  function pickRandomVerse() {
    var p = randPool();
    var data = bibleData();
    if (!p || !p.length || !data) return null;
    var guard = 0;
    while (guard++ < 300) {
      var it = p[Math.floor(Math.random() * p.length)];
      var ref = refOf(it);
      if (Memo.rand && Memo.rand.ref === ref) continue;
      var blanks = pickBlankWords(it.text);
      if (!blanks.length) continue;
      var bookName = data.books[it.bi].name;
      /* 뽑힌 구절이 이미 담아 둔 암송 구절이면 그 구절의 성우 낭독·빈칸을 그대로 쓴다 */
      var curated = null;
      verses().forEach(function (x) {
        if (!curated && x.book === bookName && x.chapter === it.ci && x.verse === it.vi) curated = x;
      });
      if (curated) {
        return {
          id: RAND_ID, ref: ref, abbr: curated.abbr || '', book: bookName,
          chapter: it.ci, verse: it.vi, theme: '무작위',
          text: curated.text, blanks: (curated.blanks && curated.blanks.length) ? curated.blanks : blanks,
          audio: curated.audio || '', noAudio: !curated.audio, random: true
        };
      }
      return {
        id: RAND_ID, ref: ref, abbr: '', book: bookName,
        chapter: it.ci, verse: it.vi, theme: '무작위',
        text: it.text, blanks: blanks, audio: '', noAudio: true, random: true
      };
    }
    return null;
  }

  function drawRand() {
    var v = pickRandomVerse();
    if (!v) { Core.toast('구절을 뽑지 못했어요. 다시 시도해 주세요.'); return false; }
    Memo.rand = v;
    Memo.randStep = 1;
    Memo.puz = null;
    Memo.step = 1;
    Core.go('#/memo/' + RAND_ID);
    if (Core.parseRoute().name === 'memo') window.App.render();
    Core.toast('무작위 구절을 뽑았어요. ' + v.ref);
    return true;
  }

  function chosung(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) out += CHOSUNG[Math.floor((code - 0xAC00) / 588)];
      else out += str.charAt(i);
    }
    return out;
  }

  /* ---------------- 목록 ---------------- */
  function listHTML() {
    var all = verses();
    var themes = [];
    all.forEach(function (v) { if (themes.indexOf(v.theme) === -1) themes.push(v.theme); });
    var done = all.filter(function (v) { return isDone(v.id); }).length;

    var items = all.filter(function (v) {
      if (Memo.filter !== 'all' && v.theme !== Memo.filter) return false;
      if (Memo.only === 'done' && !isDone(v.id)) return false;
      if (Memo.only === 'todo' && isDone(v.id)) return false;
      return true;
    });

    var chips = ['<button class="chip' + (Memo.filter === 'all' ? ' is-on' : '') + '" data-act="memo-filter" data-v="all">전체</button>']
      .concat(themes.map(function (t) {
        return '<button class="chip' + (Memo.filter === t ? ' is-on' : '') + '" data-act="memo-filter" data-v="' + Core.esc(t) + '">' + Core.esc(t) + '</button>';
      })).join('');

    var cards = items.map(function (v) {
      var st = stepOf(v.id), finished = isDone(v.id);
      var dots = [1, 2, 3, 4].map(function (n) {
        return '<i class="dot' + (st >= n ? ' on' : '') + '"></i>';
      }).join('');
      return '<button class="vitem' + (finished ? ' is-done' : '') + '" data-act="memo-open" data-id="' + Core.esc(v.id) + '">' +
        '<span class="vitem__top"><span class="vitem__ref">' + Core.esc(v.ref) + '</span>' +
          '<span class="badge badge--line">' + Core.esc(v.theme) + '</span></span>' +
        '<span class="vitem__text">' + Core.esc(v.text) + '</span>' +
        '<span class="dots" aria-label="암송 단계 ' + st + '/4">' + dots + (finished ? ' <span class="tiny" style="color:var(--sage);margin-left:6px">완료</span>' : '') + '</span>' +
      '</button>';
    }).join('');

    return '' +
      '<div class="vhead"><h2>암송 트레이너</h2><p class="small muted">읽고, 빈칸을 채우고, 초성만 보고, 마지막엔 노래방처럼 외워요.</p></div>' +
      '<button class="start start--rand" data-act="memo-rand">' +
        '<span class="start__ic start__ic--gold" aria-hidden="true">' + Core.icon('shuffle') + '</span>' +
        '<span class="start__body"><b>무작위 구절 암송 뽑기</b>' +
          '<small>성경 66권에서 바로 뽑아 읽기 → 빈칸 → 초성 → 통암송 · 매번 새 구절</small></span>' +
        '<span class="start__go" aria-hidden="true">→</span></button>' +
      (Memo.randLoading ? '<div class="loading"><i class="spinner"></i>성경 66권에서 구절을 뽑는 중이에요…</div>' : '') +
      '<div class="stats" style="margin:12px 0">' +
        '<div class="stat"><b>' + done + '<span style="font-size:12px">/' + all.length + '</span></b><small>통암송 완료</small></div>' +
        '<div class="stat"><b>' + Core.streak() + '<span style="font-size:12px">일</span></b><small>연속 기록</small></div>' +
        '<div class="stat"><b>' + all.length + '</b><small>암송 구절</small></div>' +
      '</div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="sect"><h2>' + verses().length + '구절 목록</h2><span class="more">성우 낭독 mp3</span></div>' +
      '<div class="row" style="gap:6px;margin:4px 0 12px">' + 
        '<button class="chip' + (Memo.only === 'all' ? ' is-on' : '') + '" data-act="memo-only" data-v="all">전체</button>' +
        '<button class="chip' + (Memo.only === 'todo' ? ' is-on' : '') + '" data-act="memo-only" data-v="todo">외우는 중</button>' +
        '<button class="chip' + (Memo.only === 'done' ? ' is-on' : '') + '" data-act="memo-only" data-v="done">완료</button>' +
      '</div>' +
      '<div class="vlist">' + (cards || '<div class="empty">해당하는 구절이 없어요.</div>') + '</div>' +
      Core.ad('memo-list');
  }

  /* ---------------- 상세 ---------------- */
  function puzzleFor(v, step) {
    if (Memo.puz && Memo.puz.id === v.id && Memo.puz.step === step) return Memo.puz;
    var toks = v.text.split(/\s+/);
    var used = {};
    var positions = [];
    v.blanks.forEach(function (b) {
      for (var i = 0; i < toks.length; i++) {
        if (toks[i] === b && !used[i]) { used[i] = 1; positions.push(i); return; }
      }
    });
    var answers = positions.map(function () { return null; });
    var pool = Core.shuffle(v.blanks.map(function (w, i) { return { w: w, idx: i }; }));
    Memo.puz = { id: v.id, step: step, toks: toks, positions: positions, answers: answers, pool: pool, checked: false, ok: false };
    return Memo.puz;
  }

  function puzzleHTML(v, step) {
    var p = puzzleFor(v, step);
    var isCho = step === 3;
    var html = '';
    var pi = 0;
    for (var i = 0; i < p.toks.length;) {
      var slotIdx = p.positions.indexOf(i);
      if (slotIdx !== -1) {
        var val = p.answers[slotIdx];
        var cls = 'slot';
        if (p.checked) cls += p.ok ? ' is-ok' : (val ? ' is-ok' : ' is-no');
        if (val) cls += ' is-filled';
        html += '<button class="' + cls + '" data-act="memo-slot" data-i="' + slotIdx + '" aria-label="빈칸 ' + (slotIdx + 1) + '">' +
          Core.esc(val || (isCho ? chosung(v.blanks[slotIdx]) : '　')) + '</button>';
        i += 1;
      } else {
        html += Core.esc(p.toks[i]) + ' ';
        i += 1;
      }
    }
    var pool = p.pool.map(function (c, i) {
      var usedNow = p.answers.indexOf(c.w) !== -1;
      return '<button class="wordchip' + (usedNow ? ' is-used' : '') + '" data-act="memo-word" data-i="' + i + '">' + Core.esc(c.w) + '</button>';
    }).join('');

    return '<p class="tiny muted" style="margin-bottom:10px">' +
        (isCho ? '초성만 보고 단어를 맞춰 보세요.' : '빈칸에 들어갈 단어를 골라 보세요.') +
        ' 빈칸을 다시 누르면 지워집니다.</p>' +
      '<div class="blankbox">' + html + '</div>' +
      '<div class="pool">' + pool + '</div>' +
      '<div class="row" style="gap:8px;margin-top:16px">' +
        '<button class="btn btn--primary" style="flex:1" data-act="memo-check">확인하기</button>' +
        '<button class="btn btn--ghost" data-act="memo-reset">다시</button>' +
      '</div>' +
      (p.checked ? '<div class="fb"><div class="fb__head ' + (p.ok ? 'ok' : 'no') + '">' +
        Core.icon(p.ok ? 'checkCircle' : 'xCircle') + (p.ok ? '정확해요!' : '빈칸을 다시 확인해 보세요.') + '</div>' +
        '<p class="small muted">' + Core.esc(v.ref) + '</p>' +
        (p.ok && p.step < 4 ? '<button class="btn btn--primary btn--block btn--sm" data-act="memo-nextstep">' +
          (p.step === 2 ? '초성 단계로 →' : '통암송으로 →') + '</button>' : '') +
        '</div>' : '');
  }

  function reciteHTML(v) {
    var done = isDone(v.id);
    var silent = !!v.noAudio;   /* 무작위 뽑기 구절: 성우 mp3 가 없어 자막 따라 읽기로 진행 */
    return '' +
      (done ? '<div class="notice">' + Core.icon('checkCircle') + '<span>이 구절은 통암송을 마쳤어요. 다시 해도 기록은 그대로 남습니다.</span></div>' : '') +
      '<div id="kara" class="kara" data-verse="' + Core.esc(v.id) + '">' +
        '<div class="kara__stage"><div class="kara__text" id="karaText">' + v.text.split(/\s+/).map(function (w, i) {
          return '<span class="kw" data-i="' + i + '">' + Core.esc(w) + '</span> ';
        }).join('') + '</div><div class="kara__count" id="karaCount" hidden></div></div>' +
        '<div class="kara__bar"><i id="karaBar"></i></div>' +
        '<div class="kara__ctrl">' +
          '<button class="btn btn--primary" data-act="kara-toggle" data-id="' + Core.esc(v.id) + '">' + Core.icon('play') + '시작</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="kara-reset">처음부터</button>' +
          (silent ? '' :
            '<button class="btn btn--ghost btn--sm" id="karaSound" data-act="kara-sound">' +
              Core.icon(Memo.sound ? 'volumeOff' : 'volumeOn') + (Memo.sound ? '소리 끄기' : '소리 켜기') + '</button>') +
        '</div>' +
        '<div class="kara__ctrl">' +
          '<span class="seg" role="group" aria-label="속도">' +
            '<button data-act="kara-speed" data-v="slow"' + (Memo.speed === 'slow' ? ' class="is-on"' : '') + '>느리게 0.75x</button>' +
            '<button data-act="kara-speed" data-v="normal"' + (Memo.speed === 'normal' ? ' class="is-on"' : '') + '>보통 1.0x</button>' +
            '<button data-act="kara-speed" data-v="fast"' + (Memo.speed === 'fast' ? ' class="is-on"' : '') + '>빠르게 1.25x</button>' +
          '</span>' +
        '</div>' +
        '<p class="tiny muted" id="karaHint" style="text-align:center;margin-top:8px">' +
          (silent
            ? '무작위 뽑기 구절은 자막 따라 읽기로 진행됩니다(성우 음성 없음). 속도를 골라 또박또박 소리 내어 읽어 보세요.'
            : '성우 목소리에 맞춰 자막이 넘어가요. 소리를 끄면 자막만 여유롭게 진행됩니다.') +
        '</p>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button class="btn btn--ghost btn--sm" data-act="memo-done" data-id="' + Core.esc(v.id) + '">다 외웠어요</button>' +
          (silent ? '<button class="btn btn--ghost btn--sm" data-act="memo-rand">' + Core.icon('shuffle') + '다른 구절 뽑기</button>' : '') +
        '</div>' +
      '</div>' +
      '<div id="karaResult"></div>';
  }

  function detailHTML(id) {
    stopKara();   /* 화면이 다시 그려지면 재생 중이던 성우 음성도 멈춘다 */
    var v = verseById(id);
    if (isRandom(id) && !v) {
      return '<div class="empty">아직 뽑은 구절이 없어요. <a href="#/memo">암송 목록에서 무작위 뽑기</a>를 눌러 주세요.</div>';
    }
    if (!v) return '<div class="empty">구절을 찾지 못했어요. <a href="#/memo">목록으로</a></div>';
    var rand = !!v.random;
    var st = Memo.step || stepOf(v.id);
    var all = verses();
    var idx = all.map(function (x) { return x.id; }).indexOf(id);
    var prev = (!rand && idx > 0) ? all[idx - 1] : null;
    var next = (!rand && idx >= 0 && idx < all.length - 1) ? all[idx + 1] : null;

    var stepNames = ['읽기', '빈칸', '초성', '통암송'];
    var tabs = stepNames.map(function (label, i) {
      var n = i + 1;
      var cls = 'stepp' + (n === st ? ' is-active' : (st > n ? ' is-done' : ''));
      return '<button class="' + cls + '" data-act="memo-step" data-n="' + n + '">' + (st > n ? Core.icon('check') : '') + label + '</button>';
    }).join('');

    var body = '';
    if (st === 1) {
      body = '<p class="vtext">' + Core.esc(v.text) + '</p>' +
        '<div class="row row--wrap" style="gap:8px;margin-top:16px">' +
          '<button class="btn btn--primary" data-act="memo-step" data-n="2">빈칸으로 익히기 →</button>' +
          '<button class="btn btn--ghost" data-act="memo-step" data-n="4">' + Core.icon('mic') + '노래방으로 외우기</button>' +
        '</div>';
    } else if (st === 2 || st === 3) {
      body = puzzleHTML(v, st);
    } else {
      body = reciteHTML(v);
    }

    return '' +
      '<div class="row" style="margin-bottom:8px">' +
        '<button class="iconbtn" data-act="memo-back" aria-label="목록으로">' + Core.icon('arrowLeft') + '</button>' +
        '<div style="flex:1 1 auto"><div class="vitem__ref">' + Core.esc(v.ref) + '</div>' +
        '<div class="tiny muted">' + Core.esc(v.theme) + ' · 단계 ' + st + '/4' + (rand ? ' · 성우 음성 없음' : '') + '</div></div>' +
        (rand ? '<button class="btn btn--ghost btn--sm" data-act="memo-rand">' + Core.icon('shuffle') + '다른 구절</button>' : '') +
        (isDone(v.id) ? '<span class="badge badge--sage">완료</span>' : '') +
      '</div>' +
      '<div class="steps">' + tabs + '</div>' +
      body +
      '<div class="row" style="gap:8px;margin-top:22px">' +
        (prev ? '<a class="btn btn--ghost btn--sm" href="#/memo/' + encodeURIComponent(prev.id) + '">← ' + Core.esc(prev.ref) + '</a>' : '<span></span>') +
        (next ? '<a class="btn btn--ghost btn--sm" style="margin-left:auto" href="#/memo/' + encodeURIComponent(next.id) + '">' + Core.esc(next.ref) + ' →</a>' : '') +
      '</div>' +
      Core.ad('memo-detail');
  }

  /* ---------------- 노래방 엔진 ----------------
     · 성우 낭독 mp3(audio/verses/vNNN.mp3)를 재생하며 자막 하이라이트를 audio.currentTime/duration 에 맞춘다.
     · 소리를 껐거나 음성 파일을 못 쓰면 예전처럼 타이머로 자막만 진행한다(속도 버튼 배율 적용).
     · iOS Safari는 탭(클릭) 처리 안에서 play()를 불러야 소리가 난다 → 시작은 항상 버튼 클릭에서 출발한다. */
  var Kara = window.Kara = {
    timer: null, idx: -1, running: false, verse: null, words: [],
    voice: null, raf: null, watch: null, synced: false
  };

  function karaEls() {
    return {
      stage: document.getElementById('karaText'),
      count: document.getElementById('karaCount'),
      bar: document.getElementById('karaBar'),
      box: document.getElementById('kara'),
      result: document.getElementById('karaResult')
    };
  }

  function karaRoot() { return document.getElementById('kara'); }

  function speedFactor() { return SPEEDS[Memo.speed] || SPEEDS.normal; }

  /* 소리가 없을 때 어절 하나가 머무는 시간(ms) */
  function wordMs() { return Math.round(SPEED_BASE_MS / speedFactor()); }

  /* 낭독 오디오를 다시 만들면 이 값을 올린다 — 브라우저·서비스워커가 옛 파일을 계속 쓰지 않도록 */
  var AUDIO_VERSION = '2';

  function audioSrc(v) {
    var p = v.audio;
    if (!p) {
      var i = verses().map(function (x) { return x.id; }).indexOf(v.id) + 1;
      p = i > 0 ? 'audio/verses/v' + ('00' + i).slice(-3) + '.mp3' : '';
    }
    return p ? p + '?v=' + AUDIO_VERSION : '';
  }

  function markSeg(act, val) {
    var root = karaRoot();
    if (!root) return;
    Core.$$('[data-act="' + act + '"]', root).forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-v') === val);
    });
  }

  function setPlayLabel(playing) {
    var root = karaRoot();
    var btn = root ? root.querySelector('[data-act="kara-toggle"]') : null;
    if (btn) btn.innerHTML = playing ? Core.icon('pause') + '멈춤' : Core.icon('play') + '시작';
  }

  function updateSound() {
    var btn = document.getElementById('karaSound');
    if (btn) btn.innerHTML = Core.icon(Memo.sound ? 'volumeOff' : 'volumeOn') + (Memo.sound ? '소리 끄기' : '소리 켜기');
  }

  function stopAudio() {
    clearTimeout(Kara.watch);
    Kara.watch = null;
    if (Kara.raf) {
      try { cancelAnimationFrame(Kara.raf); } catch (e) {}
      Kara.raf = null;
    }
    if (Kara.voice) {
      try { Kara.voice.onended = null; Kara.voice.pause(); } catch (e) {}
    }
    Kara.synced = false;
  }

  function stopKara() {
    clearTimeout(Kara.timer);
    Kara.timer = null;
    Kara.running = false;
    Kara.idx = -1;
    stopAudio();
  }

  function paintWords(upTo) {
    Core.$$('#karaText .kw').forEach(function (w, i) {
      w.classList.toggle('is-past', i < upTo);
      w.classList.toggle('is-now', i === upTo);
      w.classList.toggle('is-done', upTo >= 0 && i < upTo);
    });
  }

  /* 음성이 실제로 흐르고 있는지 확인 — 막히면 타이머 진행으로 넘긴다.
     (담기는 중이라 아직 시간이 없으면 몇 번 더 기다린다) */
  function watchSync(tries) {
    clearTimeout(Kara.watch);
    Kara.watch = setTimeout(function () {
      if (!Kara.running) return;
      var a = Kara.voice;
      var ready = a && !a.paused && isFinite(a.duration) && a.duration > 0 && a.currentTime > 0;
      if (ready) { Kara.synced = true; syncLoop(); return; }
      if (a && !a.paused && (tries || 0) < 4) { watchSync((tries || 0) + 1); return; }
      startTimer();
    }, 700);
  }

  /* 어절마다 글자 수가 달라서, 음성 시간을 글자 수 비율로 나눠 자막 위치를 잡는다 */
  function buildAcc() {
    var w = Kara.words, n = w.length, acc = [], total = 0, i;
    for (i = 0; i < n; i++) { total += Math.max(1, String(w[i]).length); acc.push(total); }
    for (i = 0; i < n; i++) acc[i] = acc[i] / (total || 1);
    return acc;
  }

  function syncLoop() {
    if (!Kara.running || !Kara.synced) return;
    var a = Kara.voice;
    var n = Kara.words.length;
    var dur = a && isFinite(a.duration) ? a.duration : 0;
    if (dur > 0 && n) {
      var p = Math.max(0, Math.min(1, a.currentTime / dur));
      var acc = Kara.acc || (Kara.acc = buildAcc());
      var idx = 0;
      while (idx < n - 1 && acc[idx] < p) idx++;
      if (idx !== Kara.idx) { Kara.idx = idx; paintWords(idx); }
      var els = karaEls();
      if (els.bar) els.bar.style.width = Math.round(p * 100) + '%';
    }
    Kara.raf = requestAnimationFrame(syncLoop);
  }

  /* 소리 없이 자막만 — 여유로운 속도(보통 900ms/어절)로 진행 */
  function startTimer() {
    clearTimeout(Kara.timer);
    Kara.timer = null;
    stopAudio();
    if (!Kara.running) return;
    var n = Kara.words.length;
    (function step() {
      if (!Kara.running) return;
      Kara.idx++;
      if (Kara.idx >= n) { finishKara(); return; }
      paintWords(Kara.idx);
      var els = karaEls();
      if (els.bar) els.bar.style.width = Math.round(((Kara.idx + 1) / n) * 100) + '%';
      Kara.timer = setTimeout(step, wordMs());
    })();
  }

  /* 성우 음성 재생 시작. fromRatio(0~1) 위치에서 이어 틀 수 있다. */
  function startAudio(v, fromRatio) {
    if (!v || v.noAudio) return false;   /* 무작위 뽑기 구절은 mp3 가 없다 → 자막 타이머로 */
    var a = Kara.voice;
    if (!a) {
      try {
        a = Kara.voice = new Audio();
        a.preload = 'auto';
      } catch (e) { return false; }
    }
    var src = audioSrc(v);
    if (!src) return false;
    /* 자막 타이머·이전 반복 프레임이 겹치지 않게 정리 */
    clearTimeout(Kara.timer);
    Kara.timer = null;
    if (Kara.raf) {
      try { cancelAnimationFrame(Kara.raf); } catch (e) {}
      Kara.raf = null;
    }
    Kara.synced = false;
    a.onended = function () { if (Kara.running) finishKara(); };
    a.onerror = function () { if (Kara.running) startTimer(); };
    a.onloadedmetadata = function () {
      var r = fromRatio || 0;
      if (r > 0 && isFinite(a.duration) && a.duration > 0) {
        try { a.currentTime = r * a.duration; } catch (e) {}
      }
    };
    try {
      a.pause();
      a.src = src;
      a.playbackRate = speedFactor();
      /* iOS Safari: 이 함수는 반드시 버튼 클릭 처리 중에 불린다 */
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (Kara.running) startTimer(); });
    } catch (e) {
      return false;
    }
    watchSync();
    return true;
  }

  function startKara() {
    var box = document.getElementById('kara');
    if (!box) return;
    var v = verseById(box.getAttribute('data-verse'));
    if (!v) return;
    stopKara();
    Kara.verse = v;
    Kara.words = v.text.split(/\s+/);
    Kara.acc = null;
    Kara.running = true;
    Kara.idx = -1;
    var els = karaEls();
    if (els.stage) els.stage.hidden = false;
    if (els.count) els.count.hidden = true;
    if (els.result) els.result.innerHTML = '';
    setPlayLabel(true);
    /* 탭 이벤트 안에서 곧바로 성우 음성을 재생한다(모바일 자동재생 차단 회피) */
    if (Memo.sound && startAudio(v, 0)) return;
    startTimer();
  }

  function finishKara() {
    Kara.running = false;
    clearTimeout(Kara.timer);
    Kara.timer = null;
    stopAudio();
    paintWords(Kara.words.length);
    var els = karaEls();
    if (els.bar) els.bar.style.width = '100%';
    setPlayLabel(false);
    if (els.result) els.result.innerHTML = '<div class="notice">따라 읽기 완료! 스스로 외웠다면 아래 <b>다 외웠어요</b>를 눌러 주세요.</div>';
  }

  window.addEventListener('hashchange', function () { stopKara(); });

  /* ---------------- 라우트 ---------------- */
  Views.memo = function (parts) {
    if (!parts.length) {
      Memo.step = 0;
      return { title: '암송', html: listHTML() };
    }
    var v = verseById(parts[0]);
    if (v && !Memo.step) Memo.step = stepOf(v.id);
    return { title: v ? v.ref : '암송', html: detailHTML(parts[0]) };
  };

  /* 라우트 이동 시 노래방 정지 */
  window.addEventListener('hashchange', function () { stopKara(); Memo.puz = null; });

  /* ---------------- 액션 ---------------- */
  Actions['memo-filter'] = function (el) { Memo.filter = el.getAttribute('data-v'); Memo.step = 0; window.App.render(); };
  Actions['memo-only'] = function (el) { Memo.only = el.getAttribute('data-v'); Memo.step = 0; window.App.render(); };
  Actions['memo-open'] = function (el) {
    var id = el.getAttribute('data-id');
    Memo.puz = null; Memo.step = stepOf(id);
    Core.go('#/memo/' + encodeURIComponent(id));
  };
  Actions['memo-back'] = function () { Memo.step = 0; Core.go('#/memo'); };
  Actions['memo-nextstep'] = function () {
    var p = Memo.puz;
    if (!p) return;
    Memo.step = Math.min(4, p.step + 1);
    Memo.puz = null;
    window.App.render();
  };
  Actions['memo-step'] = function (el) {
    Memo.step = Number(el.getAttribute('data-n'));
    Memo.puz = null;
    window.App.render();
  };

  Actions['memo-word'] = function (el) {
    var p = Memo.puz;
    if (!p) return;
    var i = Number(el.getAttribute('data-i'));
    var word = p.pool[i].w;
    var slot = p.answers.indexOf(null);
    if (slot === -1) slot = p.answers.indexOf(word);
    if (slot === -1) return;
    p.answers[slot] = word;
    p.checked = false;
    window.App.render();
  };

  Actions['memo-slot'] = function (el) {
    var p = Memo.puz;
    if (!p) return;
    var i = Number(el.getAttribute('data-i'));
    if (p.answers[i] !== null) { p.answers[i] = null; p.checked = false; window.App.render(); }
  };

  Actions['memo-check'] = function () {
    var p = Memo.puz;
    if (!p) return;
    var v = verseById(p.id);
    var ok = p.answers.every(function (a, i) { return a === v.blanks[i]; });
    p.checked = true;
    p.ok = ok;
    if (ok) {
      var nextStep = Math.min(4, p.step + 1);
      touchStep(p.id, nextStep);
      Core.toast('정확해요! ' + (nextStep === 4 ? '이제 통암송에 도전해 보세요.' : '다음 단계로 넘어갈 수 있어요.'));
      if (nextStep === 4) Memo.step = 4;
    }
    window.App.render();
  };

  Actions['memo-reset'] = function () {
    var p = Memo.puz;
    if (!p) return;
    p.answers = p.answers.map(function () { return null; });
    p.checked = false;
    p.pool = Core.shuffle(p.pool);
    window.App.render();
  };

  Actions['memo-done'] = function (el) {
    var id = el.getAttribute('data-id');
    complete(id);
    Core.toast(isRandom(id) ? '무작위 구절도 외웠어요! 다음 구절을 뽑아 보세요.' : '암송 완료로 기록했어요.');
    window.App.render();
  };

  /* 🔀 무작위 구절 암송 — 성경 66권에서 22~85자 구절을 뽑아 4단계로 연습 */
  Actions['memo-rand'] = function () {
    if (Memo.randLoading) return;
    if (!bibleData()) {
      Memo.randLoading = true;
      Core.toast('성경 66권을 처음 한 번만 내려받아요…');
      window.App.render();
      ensureBible(function (ok) {
        Memo.randLoading = false;
        if (!ok) {
          Core.toast('성경 본문을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
          window.App.render();
          return;
        }
        drawRand();
      });
      return;
    }
    drawRand();
  };

  Actions['kara-toggle'] = function () {
    if (Kara.running) {
      clearTimeout(Kara.timer);
      Kara.timer = null;
      Kara.running = false;
      stopAudio();
      setPlayLabel(false);
      Core.toast('잠시 멈췄어요.');
      return;
    }
    startKara();
  };
  Actions['kara-reset'] = function () {
    stopKara();
    paintWords(-1);
    var els = karaEls();
    if (els.bar) els.bar.style.width = '0%';
    if (els.result) els.result.innerHTML = '';
  };
  /* 속도 버튼 — 재생 중이면 성우 목소리 playbackRate도 함께 바뀐다(자막과 목소리가 같이 느려짐) */
  Actions['kara-speed'] = function (el) {
    Memo.speed = el.getAttribute('data-v') || 'normal';
    markSeg('kara-speed', Memo.speed);
    if (Kara.voice && Kara.running && Kara.synced) {
      try { Kara.voice.playbackRate = speedFactor(); } catch (e) {}
    }
  };

  /* 소리 켜기/끄기 — 끄면 자막만 예전처럼 여유로운 속도로 흐른다 */
  Actions['kara-sound'] = function () {
    Memo.sound = !Memo.sound;
    updateSound();
    if (!Kara.running) return;
    if (Memo.sound) {
      var n = Kara.words.length || 1;
      var ratio = Kara.idx > 0 ? Kara.idx / n : 0;
      clearTimeout(Kara.timer);
      Kara.timer = null;
      if (startAudio(Kara.verse, ratio)) return;
    }
    startTimer();
  };
  Actions['kara-again'] = function () {
    Actions['kara-reset']();
    startKara();
  };

  /* 홈에서 오늘의 말씀으로 바로 이동 */
  function todayVerse() { return Core.todayVerse(); }
  Actions['home-sing'] = function () {
    var v = todayVerse();
    if (!v) return;
    Memo.step = 4;
    Core.go('#/memo/' + encodeURIComponent(v.id));
  };
  Actions['home-blank'] = function () {
    var v = todayVerse();
    if (!v) return;
    Memo.step = 2;
    Core.go('#/memo/' + encodeURIComponent(v.id));
  };
})();
