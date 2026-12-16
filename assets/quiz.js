/* ==========================================================================
   말씀 퀴즈 — 4단계 (유년부 · 청년·학생 · 장년 · 성경 고수)
                + ♾️ 무한 랜덤 퀴즈 (개역한글 66권에서 매번 새 10문제)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};
  var Quiz = window.Quiz = { sess: null };

  var KEYS = ['A', 'B', 'C', 'D'];
  var INF = 'infinite';          /* 무한 랜덤 퀴즈의 단계 id (기록도 이 이름으로 저장) */
  var INF_COUNT = 10;            /* 한 세트 문제 수 */

  function levels() { return A.quiz || []; }
  function levelById(id) {
    if (id === INF) {
      var s = Quiz.sess;
      if (s && s.id === INF && s.qs && s.qs.length) {
        return { id: INF, emoji: '♾️', name: '무한 랜덤', level: '성경 66권',
          desc: '개역한글 66권에서 매번 새로 뽑는 10문제', questions: s.qs };
      }
      return null;
    }
    var out = null;
    levels().forEach(function (l) { if (l.id === id) out = l; });
    return out;
  }
  function best(id) { return Core.store.getNum('ms.quiz.best.' + id, 0); }
  function plays(id) { return Core.store.getNum('ms.quiz.plays.' + id, 0); }
  function newSess(id) { return { id: id, i: 0, picked: -1, results: [], qs: null }; }

  function start(id) {
    if (id === INF) {
      Quiz.sess = newSess(INF);      /* qs 는 문제 화면에서 성경 데이터가 준비되면 채운다 */
      Core.go('#/quiz/play/' + INF);
      if (Core.parseRoute().name === 'quiz' && Core.parseRoute().parts[0] === 'play') window.App.render();
      return;
    }
    var L = levelById(id);
    if (!L) return;
    Quiz.sess = newSess(id);
    Core.go('#/quiz/play/' + id);
    if (Core.parseRoute().name === 'quiz' && Core.parseRoute().parts[0] === 'play') window.App.render();
  }

  var LEVEL_ICON = { kid: 'sprout', teen: 'flame', adult: 'leaf', master: 'crown', infinite: 'infinity' };
  function levelIcon(L) { return LEVEL_ICON[(L && L.id) || ''] || 'quiz'; }

  function scoreTitle(p) {
    if (p >= 100) return { t: '만점! 말씀이 마음에 새겨졌어요', e: 'trophy' };
    if (p >= 84) return { t: '아주 잘하고 있어요', e: 'star' };
    if (p >= 67) return { t: '좋아요, 조금만 더', e: 'leaf' };
    if (p >= 40) return { t: '한 번 더 읽어 보면 훨씬 좋아져요', e: 'sprout' };
    return { t: '다시 도전해 볼까요?', e: 'book' };
  }

  /* ======================================================================
     ♾️ 무한 랜덤 퀴즈 — 개역한글 66권(data/bible-krv.json)에서 즉석 생성
     · (a) 이 구절은 어느 성경일까요? — 뜻이 분명한 28~95자 구절 + 책 이름 4개
     · (b) 빈칸 말씀 채우기 — 2~5글자 핵심 어절 하나를 ____ 로 가리고 4지선다
     ====================================================================== */
  function bibleData() {
    return (window.Bible && window.Bible.data) ? window.Bible.data : null;
  }
  function ensureBible(cb) {
    if (bibleData()) { cb(true); return; }
    if (window.Bible && window.Bible.load) { window.Bible.load(cb); return; }
    cb(false);
  }

  /* 빈칸 후보에서 빼는 흔한 기능어 */
  var STOP = {};
  ('그리고 그러나 그러므로 이러하므로 이는 그것 너희 우리 자기 이런 저런 하시니라 하시되 것이요 있는 모두 모든 하나 같이 하여 어느 그가 내가 네가 우리가 저가 저희 그들이 나의 너의 그의').split(' ')
    .forEach(function (w) { if (w) STOP[w] = 1; });
  /* 어느 구절에나 나오는 말은 빈칸으로 내도 답이 보이지 않는다 → 후보에서 제외 */
  ('여호와께서 여호와의 여호와가 여호와는 여호와를 여호와로 하나님이 하나님께서 하나님의 하나님은 하나님을 예수께서 예수님이 예수님의 이스라엘 이스라엘의 사람들이 사람에게 사람의 저희가 저희에게 저희의 너희가 너희에게 너희의 그들이 그들에게 그들의 이르시되 가라사대 말씀하시되 그러므로 이러므로 하였더라 되어지되').split(' ')
    .forEach(function (w) { if (w) STOP[w] = 1; });
  /* 수를 한글로 적은 어절(일백이십팔·삼천·오백 등)은 빈칸 문제로 어색하다 */
  var NUMWORD = /^[일이삼사오육칠팔구십백천만억조]{2,}(째|번|명|개|년|월|일|달|리|척|자|배|사람|이|가|을|를|에|의|도|와|과|로)?$/;
  /* 서술형 어미로 끝나는 어절(마땅하도다·있으리라)은 빈칸 답으로 어색하다 → 명사·핵심 어절만 */
  var VERB_END = /(니라|리라|로다|도다|더라|하니|하시|하며|하고|하되|하여|하였|하리|되니|되었|되리|으니|으며|으되|으리|시니|시되|이니|이라|리요|으라|하라|한다|이다|이다마는)$/;

  /* 뜻이 분명한 문장인지 — 문장 끝이 서술형이고, 족보·수치 나열이 아닌 것 */
  function meaningful(t) {
    if (t.indexOf('[') !== -1 || t.indexOf(']') !== -1) return false;   /* 시편 표제 */
    if ((t.match(/아들/g) || []).length >= 2) return false;             /* 족보 */
    if ((t.match(/[0-9]/g) || []).length > 3) return false;             /* 수치 나열 */
    var toks = t.split(/\s+/);
    if (toks.length < 5) return false;
    var own = 0;
    toks.forEach(function (w) { if (/의$/.test(w)) own++; });
    if (own >= 4) return false;
    var last = toks[toks.length - 1];
    return /(니라|리라|로다|하라|더라|하니|시니|되|이라|하며|하고)$/.test(last);
  }

  function cleanText(raw) {
    return String(raw || '').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }

  var POOL = null;
  function pool() {
    if (POOL) return POOL;
    var data = bibleData();
    if (!data) return null;
    var book = [], blank = [];
    data.books.forEach(function (bk, bi) {
      (bk.chapters || []).forEach(function (chs, ci) {
        (chs || []).forEach(function (raw, vi) {
          var t = cleanText(raw);
          if (t.length < 22 || t.length > 95) return;
          var item = { bi: bi, ci: ci + 1, vi: vi + 1, text: t, key: bi + ':' + (ci + 1) + ':' + (vi + 1) };
          if (t.length <= 85 && !hasNumWord(t)) blank.push(item);
          if (t.length >= 28 && meaningful(t)) book.push(item);
        });
      });
    });
    POOL = { book: book, blank: blank, names: data.books.map(function (b) { return b.name; }) };
    return POOL;
  }

  function refOf(it, names) { return names[it.bi] + ' ' + it.ci + ':' + it.vi; }

  function core(w) { return String(w || '').replace(/[^가-힣]/g, ''); }
  function appears(text, w) { return text.indexOf(w) !== -1; }
  function possibleWord(w) {
    var c = core(w);
    if (c.length < 2 || c.length > 5) return false;
    if (w.length > 7 || STOP[w]) return false;
    if (NUMWORD.test(w) || VERB_END.test(c)) return false;
    return true;
  }

  /* 수를 한글로 적은 어절이 섮인 구절은 암송·빈칸 문제로 피한다 */
  function hasNumWord(t) {
    var toks = t.split(/\s+/);
    for (var i = 0; i < toks.length; i++) { if (NUMWORD.test(toks[i])) return true; }
    return false;
  }

  /* 구절 안에서 빈칸으로 쓸 만한 어절 하나(2~5글자 내용어, 그 구절에 한 번만 나오는 말) */
  function pickWord(it) {
    var toks = it.text.split(/\s+/);
    var cand = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i];
      if (!possibleWord(w)) continue;
      var same = 0;
      for (var j = 0; j < toks.length; j++) { if (toks[j] === w) same++; }
      if (same !== 1) continue;
      cand.push({ i: i, w: w, score: core(w).length });
    }
    if (!cand.length) return null;
    cand.sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    return cand[0];
  }

  /* 사무엘상/사무엘하, 요한복음/요한1서처럼 이름이 겹치는 책은 보기로 같이 두지 않는다 */
  function tooClose(a, b) {
    if (!a || !b || a === b) return true;
    var n = Math.min(a.length, b.length), k = 0;
    while (k < n && a.charAt(k) === b.charAt(k)) k++;
    return k >= 2;
  }

  function pickFrom(arr, n) {
    var out = [], used = {};
    var guard = 0;
    while (out.length < n && guard++ < 400) {
      var x = arr[Math.floor(Math.random() * arr.length)];
      if (!x || used[x.key]) continue;
      used[x.key] = 1;
      out.push(x);
    }
    return out;
  }

  function bookQuestion(it, names) {
    var correct = names[it.bi];
    var others = [];
    var guard = 0;
    while (others.length < 3 && guard++ < 300) {
      var n = names[Math.floor(Math.random() * names.length)];
      if (tooClose(correct, n) || others.indexOf(n) !== -1) continue;
      others.push(n);
    }
    if (others.length < 3) return null;
    var opts = Core.shuffle([correct].concat(others));
    return {
      kind: 'book',
      q: '“' + it.text + '” — 이 구절은 어느 성경 책일까요?',
      opts: opts,
      a: opts.indexOf(correct),
      ref: refOf(it, names),
      verseText: it.text
    };
  }

  function blankQuestion(it, sources, names) {
    var w = pickWord(it);
    if (!w) return null;
    var toks = it.text.split(/\s+/);
    toks[w.i] = '____';
    var shown = toks.join(' ');
    var distract = [];
    var guard = 0;
    while (distract.length < 3 && guard++ < 240) {
      var other = sources[Math.floor(Math.random() * sources.length)];
      if (!other || other.key === it.key) continue;
      var w2 = pickWord(other);
      if (!w2) continue;
      if (w2.w === w.w || distract.indexOf(w2.w) !== -1) continue;
      if (Math.abs(core(w2.w).length - core(w.w).length) > 2) continue;   /* 보기 길이를 비슷하게 */
      if (appears(it.text, w2.w)) continue;       /* 보기에 정답·본문 낱말이 겹치지 않게 */
      distract.push(w2.w);
    }
    if (distract.length < 3) return null;
    var opts = Core.shuffle([w.w].concat(distract));
    return {
      kind: 'blank',
      q: '“' + shown + '” — 빈칸에 들어갈 말은?',
      opts: opts,
      a: opts.indexOf(w.w),
      ref: refOf(it, names),
      verseText: it.text
    };
  }

  /* 새 세트 만들기 — 어느 성경(책 맞히기)과 빈칸 채우기를 반씩 섞는다 */
  function buildInfiniteQuiz(n) {
    n = n || INF_COUNT;
    var p = pool();
    if (!p || !p.names.length || !p.book.length) return null;
    var half = Math.floor(n / 2);
    var qs = [], used = {};
    var books = pickFrom(p.book, half);
    books.forEach(function (it) {
      var q = bookQuestion(it, p.names);
      if (q) { qs.push(q); used[it.key] = 1; }
    });
    var rest = pickFrom(p.blank, (n - qs.length) * 3);
    rest.forEach(function (it) {
      if (qs.length >= n || used[it.key]) return;
      var q = blankQuestion(it, p.blank, p.names);
      if (q) { qs.push(q); used[it.key] = 1; }
    });
    if (qs.length < n) {                 /* 후보가 좁은 환경(테스트용 데이터 등)에서 마저 채운다 */
      var more = pickFrom(p.book.concat(p.blank), n * 4);
      more.forEach(function (it) {
        if (qs.length >= n || used[it.key]) return;
        var q = bookQuestion(it, p.names) || blankQuestion(it, p.blank, p.names);
        if (q) { qs.push(q); used[it.key] = 1; }
      });
    }
    if (!qs.length) return null;
    return Core.shuffle(qs).slice(0, n);
  }
  Quiz.buildInfinite = buildInfiniteQuiz;    /* 테스트·점검용 */

  function infiniteReady() {
    if (!Quiz.sess || Quiz.sess.id !== INF) Quiz.sess = newSess(INF);
    if (!Quiz.sess.qs || !Quiz.sess.qs.length) Quiz.sess.qs = buildInfiniteQuiz(INF_COUNT);
    return Quiz.sess.qs && Quiz.sess.qs.length ? Quiz.sess.qs : null;
  }

  /* ---------------- 목록 ---------------- */
  function infiniteCardHTML() {
    var b = best(INF), p = plays(INF);
    return '<button class="level level--inf" data-act="quiz-start" data-id="' + INF + '">' +
      '<span class="level__emoji" aria-hidden="true">' + Core.icon('infinity') + '</span>' +
      '<span class="level__body">' +
        '<h3>무한 랜덤 퀴즈 <span class="badge badge--seal">성경 66권</span></h3>' +
        '<p>어느 성경일까요? · 빈칸 채우기 — 매번 새로 뽑는 10문제</p>' +
        '<span class="level__meta"><span>10문제</span>' +
          (p ? '<span>· 최고 ' + b + '%</span><span>· ' + p + '회</span>' : '<span>· 아직 기록 없음</span>') +
        '</span>' +
      '</span>' +
      '<span class="level__go">' + (p ? '다시' : '시작') + ' →</span>' +
    '</button>';
  }

  function listHTML() {
    var avgSum = 0, avgN = 0;
    levels().forEach(function (l) { if (plays(l.id)) { avgSum += best(l.id); avgN++; } });
    var avg = avgN ? Math.round(avgSum / avgN) : 0;

    var cards = levels().map(function (L) {
      var b = best(L.id), p = plays(L.id);
      return '<button class="level" data-act="quiz-start" data-id="' + Core.esc(L.id) + '">' +
        '<span class="level__emoji" aria-hidden="true">' + Core.icon(levelIcon(L)) + '</span>' +
        '<span class="level__body">' +
          '<h3>' + Core.esc(L.name) + ' <span class="badge badge--line">' + Core.esc(L.level) + '</span></h3>' +
          '<p>' + Core.esc(L.desc) + '</p>' +
          '<span class="level__meta"><span>' + L.questions.length + '문제</span>' +
            (p ? '<span>· 최고 ' + b + '%</span><span>· ' + p + '회</span>' : '<span>· 아직 기록 없음</span>') +
          '</span>' +
        '</span>' +
        '<span class="level__go">' + (p ? '다시' : '시작') + ' →</span>' +
      '</button>';
    }).join('');

    return '' +
      '<div class="vhead"><h2>말씀 퀴즈</h2><p class="small muted">4단계는 한 단계에 6~7문제, 30초면 끝나요. 무한 랜덤은 매번 새 10문제예요. 틀린 문제는 본문과 함께 다시 보여 줍니다.</p></div>' +
      '<div class="stats" style="margin-bottom:14px">' +
        '<div class="stat"><b>' + avg + '<span style="font-size:12px">%</span></b><small>평균 최고점</small></div>' +
        '<div class="stat"><b>' + levels().reduce(function (s, l) { return s + plays(l.id); }, 0) + '</b><small>푼 횟수</small></div>' +
        '<div class="stat"><b>4<span style="font-size:12px">+∞</span></b><small>단계</small></div>' +
      '</div>' +
      '<div class="levels">' + infiniteCardHTML() + cards + '</div>' +
      Core.ad('quiz-list') +
      '<p class="tiny muted" style="margin-top:12px">점수는 이 기기에만 저장됩니다. 로그인 없이 바로 시작할 수 있어요. 무한 랜덤은 처음 한 번만 성경 66권(4.3MB)을 내려받아요.</p>';
  }

  /* ---------------- 문제 풀이 ---------------- */
  function infiniteLoadingHTML() {
    var err = window.Bible && window.Bible.error;
    return '' +
      '<div class="row" style="margin-bottom:10px">' +
        '<button class="iconbtn" data-act="quiz-exit" aria-label="퀴즈 목록으로">' + Core.icon('arrowLeft') + '</button>' +
        '<div class="row" style="gap:6px"><span class="badge">' + Core.icon('infinity') + '무한 랜덤 퀴즈</span>' +
        '<span class="tiny muted">성경 66권</span></div>' +
      '</div>' +
      (err
        ? '<div class="notice notice--warn">성경 본문을 불러오지 못했어요(' + Core.esc(err) + '). 잠시 후 다시 시도해 주세요.</div>' +
          '<button class="btn btn--primary btn--sm" style="margin-top:10px" data-act="quiz-infinite-load">다시 불러오기</button>'
        : '<div class="loading"><i class="spinner"></i>성경 66권에서 문제를 뽑는 중이에요…</div>' +
          '<p class="tiny muted">처음 한 번만 성경 본문(4.3MB)을 내려받아요. 그 뒤에는 바로 시작됩니다.</p>');
  }

  function playHTML(id) {
    var L = levelById(id);
    if (id === INF && !L) {
      if (!bibleData()) { ensureBible(function () {}); return infiniteLoadingHTML(); }
      if (!infiniteReady()) {
        return '<div class="empty">문제를 만들지 못했어요. <a href="#/quiz">퀴즈 목록으로</a></div>';
      }
      L = levelById(INF);
    }
    if (!L) return '<div class="empty">단계를 찾지 못했어요. <a href="#/quiz">목록으로</a></div>';
    if (!Quiz.sess || Quiz.sess.id !== id) Quiz.sess = newSess(id);
    var s = Quiz.sess;
    var total = L.questions.length;
    if (s.i >= total) return resultHTML(id);

    var q = L.questions[s.i];
    var picked = s.picked;
    var answered = picked !== -1;
    var inf = id === INF;

    var opts = q.opts.map(function (o, i) {
      var cls = 'opt';
      var mark = '';
      if (answered) {
        if (i === q.a) { cls += ' is-ok'; mark = Core.icon('check'); }
        else if (i === picked) { cls += ' is-no'; mark = Core.icon('x'); }
      } else if (i === picked) { cls += ' is-pick'; }
      return '<button class="' + cls + '" data-act="quiz-pick" data-idx="' + i + '"' + (answered ? ' aria-disabled="true"' : '') + '>' +
        '<span class="opt__key">' + (mark || KEYS[i]) + '</span>' +
        '<span>' + Core.esc(o) + '</span>' +
      '</button>';
    }).join('');

    var fb = '';
    if (answered) {
      var ok = picked === q.a;
      fb = '<div class="fb">' +
        '<div class="fb__head ' + (ok ? 'ok' : 'no') + '">' + Core.icon(ok ? 'checkCircle' : 'xCircle') + (ok ? '정답이에요' : '아쉬워요') + '</div>' +
        (q.verseText ? '<p class="fb__verse">' + Core.esc(q.verseText) + '</p>' : '') +
        '<p class="small muted">' + Core.esc(q.ref) + ' · 개역한글' + (q.kind === 'book' ? ' · 정답: ' + Core.esc(q.opts[q.a]) : '') + '</p>' +
        (q.thought ? '<p class="small">' + Core.esc(q.thought) + '</p>' : '') +
        '<button class="btn btn--primary btn--block" data-act="quiz-next">' +
          (s.i + 1 >= total ? '결과 보기' : '다음 문제') + ' →</button>' +
      '</div>';
    }

    return '' +
      '<div class="row" style="margin-bottom:6px">' +
        '<button class="iconbtn" data-act="quiz-exit" aria-label="퀴즈 목록으로">' + Core.icon('arrowLeft') + '</button>' +
        '<div class="row" style="gap:6px"><span class="badge">' + Core.icon(levelIcon(L)) + Core.esc(L.name) + '</span>' +
        '<span class="tiny muted">' + Core.esc(L.level) + '</span></div>' +
      '</div>' +
      '<div class="progress" style="margin-top:10px"><div class="progress__bar" style="width:' +
        Math.round((s.i / total) * 100) + '%"></div></div>' +
      '<div class="qhead"><span>' + (s.i + 1) + ' / ' + total + '</span><span>' + Core.esc(L.name) +
        (inf && q.kind ? ' · ' + (q.kind === 'book' ? '어느 성경' : '빈칸 채우기') : '') + '</span></div>' +
      '<p class="question">' + Core.esc(q.q) + '</p>' +
      '<div class="opts">' + opts + '</div>' +
      fb;
  }

  /* ---------------- 결과 ---------------- */
  function resultHTML(id) {
    var L = levelById(id);
    if (!L) return '<div class="empty">결과를 찾지 못했어요. <a href="#/quiz">목록으로</a></div>';
    var s = Quiz.sess;
    if (!s || s.id !== id) return '<div class="empty">결과가 없어요. <a href="#/quiz">다시 시작하기</a></div>';
    var total = L.questions.length;
    var inf = id === INF;
    var right = 0;
    L.questions.forEach(function (q, i) { if (s.results[i] === true) right++; });
    var pct = total ? Math.round((right / total) * 100) : 0;
    var st = scoreTitle(pct);

    if (!s.saved) {
      s.saved = true;
      var prev = best(id);
      if (pct > prev) Core.store.setStr('ms.quiz.best.' + id, pct);
      Core.store.setStr('ms.quiz.plays.' + id, plays(id) + 1);
      Core.markDay();
    }

    var marks = L.questions.map(function (q, i) {
      var ok = s.results[i] === true;
      return '<div class="mark ' + (ok ? 'ok' : 'no') + '">' + Core.icon(ok ? 'check' : 'x') +
        '<b>' + Core.esc(Core.preview(q.q, 46)) + '</b><span class="tiny">' + Core.esc(q.ref) + '</span></div>';
    }).join('');

    return '' +
      '<div class="vhead"><h2>' + (inf ? '무한 랜덤 퀴즈 결과' : '퀴즈 결과') + '</h2>' +
        '<p class="small muted">' + Core.esc(L.name + ' · ' + total + '문제') + '</p></div>' +
      '<div class="card" style="text-align:center">' +
        '<div class="result__big">' + pct + '<span style="font-size:18px">%</span></div>' +
        '<p style="font-weight:700;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:7px">' +
          Core.icon(st.e, { size: 22 }) + Core.esc(st.t) + '</p>' +
        '<p class="small muted">' + total + '문제 중 ' + right + '문제 정답 · 최고 기록 ' + Math.max(pct, best(id)) + '%</p>' +
        '<div class="row" style="gap:8px;margin-top:14px">' +
          '<button class="btn btn--primary" style="flex:1" data-act="quiz-again" data-id="' + Core.esc(id) + '">' +
            (inf ? '새 문제 10개 다시 풀기' : '다시 풀기') + '</button>' +
          '<a class="btn btn--ghost" style="flex:1" href="#/quiz">' + (inf ? '퀴즈 목록' : '다른 단계') + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="sect"><h2>문제 다시 보기</h2></div>' +
      '<div class="marks">' + marks + '</div>' +
      Core.ad('quiz-result');
  }

  /* ---------------- 라우트 ---------------- */
  Views.quiz = function (parts) {
    if (parts[0] === 'play') return { title: '퀴즈', html: playHTML(parts[1]) };
    if (parts[0] === 'result') return { title: '퀴즈 결과', html: resultHTML(parts[1]) };
    return { title: '퀴즈', html: listHTML() };
  };

  /* ---------------- 액션 ---------------- */
  Actions['quiz-start'] = function (el) { start(el.getAttribute('data-id')); };

  Actions['quiz-pick'] = function (el) {
    var s = Quiz.sess;
    if (!s || s.picked !== -1) return;
    var idx = Number(el.getAttribute('data-idx'));
    var L = levelById(s.id);
    if (!L) return;
    s.picked = idx;
    s.results[s.i] = (idx === L.questions[s.i].a);
    window.App.render();
  };

  Actions['quiz-next'] = function () {
    var s = Quiz.sess;
    if (!s) { Core.go('#/quiz'); return; }
    var L = levelById(s.id);
    if (!L) { Core.go('#/quiz'); return; }
    s.i++;
    s.picked = -1;
    if (s.i >= L.questions.length) {
      Core.go('#/quiz/result/' + s.id);
      window.App.render();
    } else {
      window.App.render();
    }
  };

  Actions['quiz-again'] = function (el) { start(el.getAttribute('data-id')); };
  Actions['quiz-exit'] = function () { Core.go('#/quiz'); };

  /* 성경 본문을 못 받았을 때 다시 시도 */
  Actions['quiz-infinite-load'] = function () {
    if (window.Bible && window.Bible.load) {
      window.Bible.load(function (ok) { if (!ok) Core.toast('성경 본문을 불러오지 못했어요.'); });
    }
    window.App.render();
  };
})();
