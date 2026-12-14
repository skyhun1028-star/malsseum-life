/* ==========================================================================
   말씀 퀴즈 — 4단계 (유년부 · 청년·학생 · 장년 · 성경 고수)
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};
  var Quiz = window.Quiz = { sess: null };

  var KEYS = ['A', 'B', 'C', 'D'];

  function levels() { return A.quiz || []; }
  function levelById(id) {
    var out = null;
    levels().forEach(function (l) { if (l.id === id) out = l; });
    return out;
  }
  function best(id) { return Core.store.getNum('ms.quiz.best.' + id, 0); }
  function plays(id) { return Core.store.getNum('ms.quiz.plays.' + id, 0); }

  function start(id) {
    var L = levelById(id);
    if (!L) return;
    Quiz.sess = { id: id, i: 0, picked: -1, results: [] };
    Core.go('#/quiz/play/' + id);
    if (Core.parseRoute().name === 'quiz' && Core.parseRoute().parts[0] === 'play') window.App.render();
  }

  function scoreTitle(p) {
    if (p >= 100) return { t: '만점! 말씀이 마음에 새겨졌어요', e: '🏆' };
    if (p >= 84) return { t: '아주 잘하고 있어요', e: '🌟' };
    if (p >= 67) return { t: '좋아요, 조금만 더', e: '🌿' };
    if (p >= 40) return { t: '한 번 더 읽어 보면 훨씬 좋아져요', e: '🌱' };
    return { t: '다시 도전해 볼까요?', e: '📖' };
  }

  /* ---------------- 목록 ---------------- */
  function listHTML() {
    var avgSum = 0, avgN = 0;
    levels().forEach(function (l) { if (plays(l.id)) { avgSum += best(l.id); avgN++; } });
    var avg = avgN ? Math.round(avgSum / avgN) : 0;

    var cards = levels().map(function (L) {
      var b = best(L.id), p = plays(L.id);
      return '<button class="level" data-act="quiz-start" data-id="' + Core.esc(L.id) + '">' +
        '<span class="level__emoji" aria-hidden="true">' + Core.esc(L.emoji) + '</span>' +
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
      '<div class="vhead"><h2>말씀 퀴즈</h2><p class="small muted">한 단계에 6~7문제, 30초면 끝나요. 틀린 문제는 본문과 함께 다시 보여 줍니다.</p></div>' +
      '<div class="stats" style="margin-bottom:14px">' +
        '<div class="stat"><b>' + avg + '<span style="font-size:12px">%</span></b><small>평균 최고점</small></div>' +
        '<div class="stat"><b>' + levels().reduce(function (s, l) { return s + plays(l.id); }, 0) + '</b><small>푼 횟수</small></div>' +
        '<div class="stat"><b>' + levels().length + '</b><small>단계</small></div>' +
      '</div>' +
      '<div class="levels">' + cards + '</div>' +
      Core.ad('quiz-list') +
      '<p class="tiny muted" style="margin-top:12px">점수는 이 기기에만 저장됩니다. 로그인 없이 바로 시작할 수 있어요.</p>';
  }

  /* ---------------- 문제 풀이 ---------------- */
  function playHTML(id) {
    var L = levelById(id);
    if (!L) return '<div class="empty">단계를 찾지 못했어요. <a href="#/quiz">목록으로</a></div>';
    if (!Quiz.sess || Quiz.sess.id !== id) Quiz.sess = { id: id, i: 0, picked: -1, results: [] };
    var s = Quiz.sess;
    if (s.i >= L.questions.length) return resultHTML(id);

    var q = L.questions[s.i];
    var total = L.questions.length;
    var picked = s.picked;
    var answered = picked !== -1;

    var opts = q.opts.map(function (o, i) {
      var cls = 'opt';
      var mark = '';
      if (answered) {
        if (i === q.a) { cls += ' is-ok'; mark = '✓'; }
        else if (i === picked) { cls += ' is-no'; mark = '✗'; }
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
        '<div class="fb__head ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓ 정답이에요' : '✗ 아쉬워요') + '</div>' +
        (q.verseText ? '<p class="fb__verse">' + Core.esc(q.verseText) + '</p>' : '') +
        '<p class="small muted">' + Core.esc(q.ref) + '</p>' +
        (q.thought ? '<p class="small">' + Core.esc(q.thought) + '</p>' : '') +
        '<button class="btn btn--primary btn--block" data-act="quiz-next">' +
          (s.i + 1 >= total ? '결과 보기' : '다음 문제') + ' →</button>' +
      '</div>';
    }

    return '' +
      '<div class="row" style="margin-bottom:6px">' +
        '<button class="iconbtn" data-act="quiz-exit" aria-label="퀴즈 목록으로">←</button>' +
        '<div class="row" style="gap:6px"><span class="badge">' + Core.esc(L.emoji + ' ' + L.name) + '</span>' +
        '<span class="tiny muted">' + Core.esc(L.level) + '</span></div>' +
      '</div>' +
      '<div class="progress" style="margin-top:10px"><div class="progress__bar" style="width:' +
        Math.round((s.i / total) * 100) + '%"></div></div>' +
      '<div class="qhead"><span>' + (s.i + 1) + ' / ' + total + '</span><span>' + Core.esc(L.name) + '</span></div>' +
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
    var right = 0;
    L.questions.forEach(function (q, i) { if (s.results[i] === true) right++; });
    var pct = Math.round((right / total) * 100);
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
      return '<div class="mark ' + (ok ? 'ok' : 'no') + '"><span>' + (ok ? '✓' : '✗') + '</span>' +
        '<b>' + Core.esc(Core.preview(q.q, 46)) + '</b><span class="tiny">' + Core.esc(q.ref) + '</span></div>';
    }).join('');

    return '' +
      '<div class="vhead"><h2>퀴즈 결과</h2><p class="small muted">' + Core.esc(L.emoji + ' ' + L.name + ' · ' + total + '문제') + '</p></div>' +
      '<div class="card" style="text-align:center">' +
        '<div class="result__big">' + pct + '<span style="font-size:18px">%</span></div>' +
        '<p style="font-weight:700;margin-top:6px">' + st.e + ' ' + Core.esc(st.t) + '</p>' +
        '<p class="small muted">' + total + '문제 중 ' + right + '문제 정답 · 최고 기록 ' + Math.max(pct, best(id)) + '%</p>' +
        '<div class="row" style="gap:8px;margin-top:14px">' +
          '<button class="btn btn--primary" style="flex:1" data-act="quiz-again" data-id="' + Core.esc(id) + '">다시 풀기</button>' +
          '<a class="btn btn--ghost" style="flex:1" href="#/quiz">다른 단계</a>' +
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
})();
