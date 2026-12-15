/* ==========================================================================
   암송 트레이너 — 읽기 · 빈칸 · 초성 · 통암송(노래방 + 마이크 채점)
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
  var RAP_VOICE_BOOST = 1.18;   /* 랩 버전: 성우 목소리를 살짝 리듬 타게 */
  var RAP_BEAT_VOLUME = 0.3;    /* 목소리를 덮지 않을 만큼만 */
  var BEAT_SRC = 'audio/rap_beat.mp3';

  var Memo = window.Memo = { filter: 'all', only: 'all', step: 1, puz: null,
    speed: 'normal', mode: 'read', sound: true };

  function verses() { return A.verses || []; }
  function verseById(id) {
    var out = null;
    verses().forEach(function (v) { if (v.id === id) out = v; });
    return out;
  }
  function stepOf(id) { return Core.store.getNum('ms.memo.step.' + id, 1); }
  function isDone(id) { return Core.store.getNum('ms.memo.done.' + id, 0) >= 4; }
  function touchStep(id, n) {
    var cur = stepOf(id);
    if (n > cur) Core.store.setStr('ms.memo.step.' + id, n);
    Core.markDay();
  }
  function complete(id) {
    Core.store.setStr('ms.memo.step.' + id, 4);
    Core.store.setStr('ms.memo.done.' + id, 4);
    Core.markDay();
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
      '<div class="stats" style="margin-bottom:12px">' +
        '<div class="stat"><b>' + done + '<span style="font-size:12px">/' + all.length + '</span></b><small>통암송 완료</small></div>' +
        '<div class="stat"><b>' + Core.streak() + '<span style="font-size:12px">일</span></b><small>연속 기록</small></div>' +
        '<div class="stat"><b>' + all.length + '</b><small>암송 구절</small></div>' +
      '</div>' +
      '<div class="chips">' + chips + '</div>' +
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
        (p.ok ? '✓ 정확해요!' : '✗ 빈칸을 다시 확인해 보세요.') + '</div>' +
        '<p class="small muted">' + Core.esc(v.ref) + '</p>' +
        (p.ok && p.step < 4 ? '<button class="btn btn--primary btn--block btn--sm" data-act="memo-nextstep">' +
          (p.step === 2 ? '초성 단계로 →' : '통암송으로 →') + '</button>' : '') +
        '</div>' : '');
  }

  function reciteHTML(v) {
    var done = isDone(v.id);
    return '' +
      (done ? '<div class="notice">✅ 이 구절은 통암송을 마쳤어요. 다시 해도 기록은 그대로 남습니다.</div>' : '') +
      '<div id="kara" class="kara" data-verse="' + Core.esc(v.id) + '">' +
        '<div class="kara__stage"><div class="kara__text" id="karaText">' + v.text.split(/\s+/).map(function (w, i) {
          return '<span class="kw" data-i="' + i + '">' + Core.esc(w) + '</span> ';
        }).join('') + '</div><div class="kara__count" id="karaCount" hidden></div></div>' +
        '<div class="kara__bar"><i id="karaBar"></i></div>' +
        '<div class="kara__ctrl">' +
          '<button class="btn btn--primary" data-act="kara-toggle" data-id="' + Core.esc(v.id) + '">▶ 시작</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="kara-reset">처음부터</button>' +
          '<button class="btn btn--ghost btn--sm" id="karaSound" data-act="kara-sound">' +
            (Memo.sound ? '🔇 소리 끄기' : '🔊 소리 켜기') + '</button>' +
        '</div>' +
        '<div class="kara__ctrl">' +
          '<span class="seg" role="group" aria-label="읽기 방식">' +
            '<button data-act="kara-mode" data-v="read"' + (Memo.mode === 'read' ? ' class="is-on"' : '') + '>🎙️ 일반 낭독</button>' +
            '<button data-act="kara-mode" data-v="rap"' + (Memo.mode === 'rap' ? ' class="is-on"' : '') + '>🎧 랩 버전</button>' +
          '</span>' +
          '<span class="seg" role="group" aria-label="속도">' +
            '<button data-act="kara-speed" data-v="slow"' + (Memo.speed === 'slow' ? ' class="is-on"' : '') + '>느리게 0.75x</button>' +
            '<button data-act="kara-speed" data-v="normal"' + (Memo.speed === 'normal' ? ' class="is-on"' : '') + '>보통 1.0x</button>' +
            '<button data-act="kara-speed" data-v="fast"' + (Memo.speed === 'fast' ? ' class="is-on"' : '') + '>빠르게 1.25x</button>' +
          '</span>' +
        '</div>' +
        '<p class="tiny muted" id="karaHint" style="text-align:center;margin-top:8px">' +
          (Memo.mode === 'rap'
            ? '비트 위에 리듬을 타고 읽어요. 성우 목소리가 살짝 빨라집니다.'
            : '성우 목소리에 맞춰 자막이 넘어가요. 소리를 끄면 자막만 여유롭게 진행됩니다.') +
        '</p>' +
        '<div class="mic" id="micBox"><i class="mic__dot"></i><span id="micMsg">마이크 채점을 켜면 읽는 말을 듣고 점수를 매겨 드려요.</span></div>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button class="btn btn--ghost btn--sm" data-act="kara-mic" data-id="' + Core.esc(v.id) + '">🎙 마이크 채점 시작</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="memo-done" data-id="' + Core.esc(v.id) + '">다 외웠어요</button>' +
        '</div>' +
      '</div>' +
      '<div id="karaResult"></div>';
  }

  function detailHTML(id) {
    stopKara();   /* 화면이 다시 그려지면 재생 중이던 성우 음성·비트도 멈춘다 */
    var v = verseById(id);
    if (!v) return '<div class="empty">구절을 찾지 못했어요. <a href="#/memo">목록으로</a></div>';
    var st = Memo.step || stepOf(v.id);
    var all = verses();
    var idx = all.map(function (x) { return x.id; }).indexOf(id);
    var prev = idx > 0 ? all[idx - 1] : null;
    var next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;

    var stepNames = ['읽기', '빈칸', '초성', '통암송'];
    var tabs = stepNames.map(function (label, i) {
      var n = i + 1;
      var cls = 'stepp' + (n === st ? ' is-active' : (st > n ? ' is-done' : ''));
      return '<button class="' + cls + '" data-act="memo-step" data-n="' + n + '">' + (st > n ? '✓ ' : '') + label + '</button>';
    }).join('');

    var body = '';
    if (st === 1) {
      body = '<p class="vtext">' + Core.esc(v.text) + '</p>' +
        '<div class="row row--wrap" style="gap:8px;margin-top:16px">' +
          '<button class="btn btn--primary" data-act="memo-step" data-n="2">빈칸으로 익히기 →</button>' +
          '<button class="btn btn--ghost" data-act="memo-step" data-n="4">🎤 노래방으로 외우기</button>' +
        '</div>';
    } else if (st === 2 || st === 3) {
      body = puzzleHTML(v, st);
    } else {
      body = reciteHTML(v);
    }

    return '' +
      '<div class="row" style="margin-bottom:8px">' +
        '<button class="iconbtn" data-act="memo-back" aria-label="목록으로">←</button>' +
        '<div style="flex:1 1 auto"><div class="vitem__ref">' + Core.esc(v.ref) + '</div>' +
        '<div class="tiny muted">' + Core.esc(v.theme) + ' · 단계 ' + st + '/4</div></div>' +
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
     · 랩 버전은 붐뱁 비트(audio/rap_beat.mp3)를 0.3 볼륨으로 깔고 목소리를 1.18배로 올린다.
     · iOS Safari는 탭(클릭) 처리 안에서 play()를 불러야 소리가 난다 → 시작은 항상 버튼 클릭에서 출발한다. */
  var Kara = window.Kara = {
    timer: null, idx: -1, running: false, verse: null, words: [],
    recognition: null, transcript: '', micOn: false, micPaused: false,
    voice: null, beat: null, raf: null, watch: null, synced: false
  };

  function karaEls() {
    return {
      stage: document.getElementById('karaText'),
      count: document.getElementById('karaCount'),
      bar: document.getElementById('karaBar'),
      box: document.getElementById('kara'),
      result: document.getElementById('karaResult'),
      micBox: document.getElementById('micBox'),
      micMsg: document.getElementById('micMsg')
    };
  }

  function karaRoot() { return document.getElementById('kara'); }

  function speedFactor() { return SPEEDS[Memo.speed] || SPEEDS.normal; }

  /* 성우 목소리 재생 배율 — 랩 버전은 살짝 빠르게 */
  function voiceRate() { return speedFactor() * (Memo.mode === 'rap' ? RAP_VOICE_BOOST : 1); }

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
    if (btn) btn.textContent = playing ? '⏸ 멈춤' : '▶ 시작';
  }

  function updateSound() {
    var btn = document.getElementById('karaSound');
    if (btn) btn.textContent = Memo.sound ? '🔇 소리 끄기' : '🔊 소리 켜기';
  }

  function beatOn() {
    if (!Memo.sound || Memo.mode !== 'rap' || !Kara.running) return;
    if (!Kara.beat) {
      try {
        Kara.beat = new Audio(BEAT_SRC);
        Kara.beat.loop = true;
        Kara.beat.preload = 'auto';
      } catch (e) { Kara.beat = null; }
    }
    if (!Kara.beat) return;
    Kara.beat.volume = RAP_BEAT_VOLUME;
    try {
      var p = Kara.beat.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function beatOff() {
    if (!Kara.beat) return;
    try { Kara.beat.pause(); } catch (e) {}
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
    beatOff();
    Kara.synced = false;
  }

  function stopKara() {
    clearTimeout(Kara.timer);
    Kara.timer = null;
    Kara.running = false;
    Kara.idx = -1;
    stopAudio();
    stopMic();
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
    if (!v) return false;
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
      a.playbackRate = voiceRate();
      /* iOS Safari: 이 함수는 반드시 버튼 클릭 처리 중에 불린다 */
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { if (Kara.running) startTimer(); });
    } catch (e) {
      return false;
    }
    if (Memo.mode === 'rap') beatOn();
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
    Kara.transcript = '';
    var els = karaEls();
    if (els.stage) els.stage.hidden = false;
    if (els.count) els.count.hidden = true;
    if (els.result) els.result.innerHTML = '';
    setPlayLabel(true);
    if (Kara.micOn) startMic();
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
    stopMic();
    if (Kara.micOn && Kara.transcript) {
      showScore(scoreOf(Kara.verse.text, Kara.transcript), Kara.transcript);
    } else if (Kara.micOn) {
      if (els.result) els.result.innerHTML = '<div class="notice notice--warn">음성을 듣지 못했어요. 마이크 권한과 주변 소음을 확인하고 다시 시도해 보세요.</div>';
    } else {
      if (els.result) els.result.innerHTML = '<div class="notice">따라 읽기 완료! 스스로 외웠다면 아래 <b>다 외웠어요</b>를 눌러 주세요.</div>';
    }
  }

  function normalize(s) {
    return String(s || '').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      for (j = 0; j <= b.length; j++) prev[j] = cur[j];
    }
    return prev[b.length];
  }

  function scoreOf(target, heard) {
    var t = normalize(target), h = normalize(heard);
    if (!h) return 0;
    var dist = levenshtein(t, h);
    var charSim = Math.max(0, 1 - dist / Math.max(t.length, h.length, 1));
    var tw = target.split(/\s+/).map(normalize).filter(Boolean);
    var hw = heard.split(/\s+/).map(normalize).filter(Boolean);
    var hit = 0;
    tw.forEach(function (w) {
      for (var i = 0; i < hw.length; i++) {
        if (hw[i] && (hw[i].indexOf(w) !== -1 || w.indexOf(hw[i]) !== -1) && hw[i].length >= 1) { hit++; hw[i] = ''; break; }
      }
    });
    var cover = tw.length ? hit / tw.length : 0;
    return Math.max(0, Math.min(100, Math.round(100 * (0.55 * charSim + 0.45 * cover))));
  }

  function gradeOf(s) {
    if (s >= 95) return '완벽해요! 말씀이 입에 붙었어요 🏆';
    if (s >= 85) return '훌륭해요! 거의 다 외웠어요 🌟';
    if (s >= 70) return '좋아요. 한 번만 더 읽으면 완벽해요 🌿';
    if (s >= 50) return '조금 더 천천히, 또박또박 읽어 보세요 🌱';
    return '다시 도전해 볼까요? 자막을 보며 한 번 더 읽어요 📖';
  }

  function showScore(score, heard) {
    var els = karaEls();
    if (!els.result) return;
    els.result.innerHTML = '<div class="scorecard"><b>' + score + '</b><span style="font-size:14px">점</span>' +
      '<div class="grade">' + gradeOf(score) + '</div>' +
      '<p class="heard">들은 말: ' + Core.esc(Core.preview(heard, 120)) + '</p>' +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn--primary btn--sm" style="flex:1" data-act="kara-again">다시 하기</button>' +
        (score >= 70 ? '<button class="btn btn--ghost btn--sm" style="flex:1" data-act="memo-done" data-id="' + Core.esc(Kara.verse.id) + '">암송 완료로 저장</button>' : '') +
      '</div></div>';
    if (score >= 70) {
      touchStep(Kara.verse.id, 4);
    }
  }

  window.addEventListener('hashchange', function () { stopKara(); });

  /* ---------------- 음성 인식 ---------------- */
  function SR() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function startMic() {
    var R = SR();
    var els = karaEls();
    if (!R) {
      if (els.micBox) {
        els.micBox.classList.remove('is-live');
        if (els.micMsg) els.micMsg.textContent = '이 브라우저는 음성 인식을 지원하지 않아요. 자막을 따라 읽는 모드로 진행합니다.';
      }
      return;
    }
    stopMic();
    try {
      var rec = new R();
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = function (ev) {
        var out = '';
        for (var i = 0; i < ev.results.length; i++) out += ev.results[i][0].transcript + ' ';
        Kara.transcript = out.trim();
        if (els.micMsg) els.micMsg.textContent = '듣는 중: ' + Core.preview(Kara.transcript, 60);
      };
      rec.onerror = function (ev) {
        if (els.micBox) els.micBox.classList.remove('is-live');
        if (els.micMsg) els.micMsg.textContent = ev.error === 'not-allowed'
          ? '마이크 권한이 꺼져 있어요. 브라우저 설정에서 마이크를 허용해 주세요.'
          : '음성 인식이 중단됐어요. 자막을 따라 읽어도 좋아요.';
      };
      rec.onend = function () { Kara.recognition = null; };
      rec.start();
      Kara.recognition = rec;
      Kara.micOn = true;
      if (els.micBox) els.micBox.classList.add('is-live');
      if (els.micMsg) els.micMsg.textContent = '듣고 있어요. 구절을 소리 내어 읽어 보세요.';
    } catch (e) {
      if (els.micMsg) els.micMsg.textContent = '마이크를 켜지 못했어요. 자막을 따라 읽어 주세요.';
    }
  }

  function stopMic() {
    if (Kara.recognition) {
      try { Kara.recognition.stop(); } catch (e) {}
      Kara.recognition = null;
    }
    var els = karaEls();
    if (els.micBox) els.micBox.classList.remove('is-live');
  }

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
    Core.toast('암송 완료로 기록했어요. 🎉');
    window.App.render();
  };

  Actions['kara-toggle'] = function () {
    if (Kara.running) {
      clearTimeout(Kara.timer);
      Kara.timer = null;
      Kara.running = false;
      stopAudio();
      stopMic();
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
    if (els.micMsg) els.micMsg.textContent = '마이크 채점을 켜면 읽는 말을 듣고 점수를 매겨 드려요.';
  };
  /* 속도 버튼 — 재생 중이면 성우 목소리 playbackRate도 함께 바뀐다(자막과 목소리가 같이 느려짐) */
  Actions['kara-speed'] = function (el) {
    Memo.speed = el.getAttribute('data-v') || 'normal';
    markSeg('kara-speed', Memo.speed);
    if (Kara.voice && Kara.running && Kara.synced) {
      try { Kara.voice.playbackRate = voiceRate(); } catch (e) {}
    }
  };

  /* 읽기 방식 — 일반 낭독 / 랩 버전(비트 + 살짝 빠른 목소리) */
  Actions['kara-mode'] = function (el) {
    Memo.mode = el.getAttribute('data-v') === 'rap' ? 'rap' : 'read';
    markSeg('kara-mode', Memo.mode);
    var hint = document.getElementById('karaHint');
    if (hint) {
      hint.textContent = Memo.mode === 'rap'
        ? '비트 위에 리듬을 타고 읽어요. 성우 목소리가 살짝 빨라집니다.'
        : '성우 목소리에 맞춰 자막이 넘어가요. 소리를 끄면 자막만 여유롭게 진행됩니다.';
    }
    if (!Kara.running) return;
    if (Memo.mode === 'rap') {
      if (Kara.voice && Kara.synced) { try { Kara.voice.playbackRate = voiceRate(); } catch (e) {} }
      beatOn();
    } else {
      beatOff();
      if (Kara.voice && Kara.synced) { try { Kara.voice.playbackRate = voiceRate(); } catch (e) {} }
    }
  };

  /* 소리 켜기/끄기 — 끄면 자막만 예전처럼 여유로운 속도로 흐른다 */
  Actions['kara-sound'] = function () {
    Memo.sound = !Memo.sound;
    updateSound();
    if (!Memo.sound) beatOff();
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
  Actions['kara-mic'] = function () {
    if (Kara.recognition) {
      stopMic();
      var v = Kara.verse || verseById(Core.parseRoute().parts[0]);
      if (v && Kara.transcript) showScore(scoreOf(v.text, Kara.transcript), Kara.transcript);
      else Core.toast('아직 들은 말이 없어요. 구절을 소리 내어 읽어 보세요.');
      return;
    }
    if (!SR()) {
      Core.toast('이 브라우저는 음성 인식을 지원하지 않아요. 자막 따라 읽기를 이용해 주세요.');
      return;
    }
    Kara.micOn = true;
    Kara.transcript = '';
    if (!Kara.verse) Kara.verse = verseById(Core.parseRoute().parts[0]);
    if (Memo.sound) {
      /* 마이크가 성우 목소리를 듣고 점수를 주지 않도록 소리를 끈다 */
      Memo.sound = false;
      updateSound();
      beatOff();
      if (Kara.running) startTimer();
      Core.toast('채점하는 동안에는 소리를 꺼 두었어요.');
    }
    startMic();
    Core.toast('마이크를 켰어요. 구절을 소리 내어 읽어 보세요.');
  };
  Actions['kara-again'] = function () {
    Actions['kara-reset']();
    startKara();
  };

  /* 홈에서 오늘의 말씀으로 바로 이동 */
  function todayVerse() {
    var vs = verses();
    if (!vs.length) return null;
    var d = new Date(), start = new Date(d.getFullYear(), 0, 0);
    return vs[Math.floor((d - start) / 86400000) % vs.length];
  }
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
