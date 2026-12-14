/* ==========================================================================
   찬송가 — 목록 · 공식 영상 연결 · 웹 오디오 반주 미리듣기
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};

  var H = window.Hymn = { q: '', theme: 'all', melody: 'amazing', tempo: 1, playing: false };

  function data() {
    return A.hymns || { items: [], melodies: [], themes: [] };
  }
  function ytSearch(title) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent('찬송가 ' + title);
  }

  /* ---------------- 오디오 엔진 ---------------- */
  var Sound = window.Sound = { ctx: null, nodes: [], timer: null };

  function audioCtx() {
    if (!Sound.ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      Sound.ctx = new C();
    }
    if (Sound.ctx.state === 'suspended') Sound.ctx.resume();
    return Sound.ctx;
  }

  var NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freqOf(name) {
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(String(name));
    if (!m) return 440;
    var semi = NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    var oct = Number(m[3]);
    var midi = (oct + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function tone(ctx, when, freq, dur, peak, type) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    var a = Math.min(0.08, dur * 0.2), r = Math.min(0.35, dur * 0.5);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + a);
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(dur, 0.12) + r);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + Math.max(dur, 0.12) + r + 0.02);
    Sound.nodes.push(osc);
  }

  function stopAll() {
    clearTimeout(Sound.timer);
    (Sound.nodes || []).forEach(function (n) { try { n.stop(); } catch (e) {} });
    Sound.nodes = [];
    H.playing = false;
    var btn = document.getElementById('playBtn');
    if (btn) btn.textContent = '▶ 재생';
    var wave = document.getElementById('wave');
    if (wave) Core.$$('i', wave).forEach(function (b) { b.style.height = '12%'; });
  }

  function animateWave() {
    var wave = document.getElementById('wave');
    if (!wave) return;
    var bars = Core.$$('i', wave);
    bars.forEach(function (b) {
      b.style.height = (18 + Math.random() * 78) + '%';
    });
    if (H.playing) Sound.timer = setTimeout(animateWave, 160);
  }

  function playMelody(mel) {
    var ctx = audioCtx();
    if (!ctx) { Core.toast('이 브라우저는 소리를 지원하지 않아요.'); return; }
    stopAll();
    H.playing = true;
    var btn = document.getElementById('playBtn');
    if (btn) btn.textContent = '■ 정지';
    animateWave();

    var spb = 60 / (mel.bpm * H.tempo);
    var t = ctx.currentTime + 0.12;

    if (mel.notes) {
      mel.notes.forEach(function (n) {
        var dur = n[1] * spb;
        tone(ctx, t, freqOf(n[0]), dur * 0.92, 0.16, 'triangle');
        t += dur;
      });
      if (mel.bass) {
        var bt = ctx.currentTime + 0.12;
        mel.bass.forEach(function (n) {
          var dur = n[1] * spb;
          tone(ctx, bt, freqOf(n[0]), dur * 0.95, 0.07, 'sine');
          bt += dur;
        });
      }
      var total = (t - ctx.currentTime) * 1000 + 300;
      Sound.timer = setTimeout(function () { stopAll(); }, total);
    } else if (mel.pad) {
      var when = ctx.currentTime + 0.12;
      mel.pad.forEach(function (bar) {
        var dur = bar.beats * spb;
        bar.chord.forEach(function (note, i) {
          tone(ctx, when + i * 0.09, freqOf(note), dur, 0.05, 'sine');
        });
        when += dur;
      });
      var total2 = (when - ctx.currentTime) * 1000 + 400;
      Sound.timer = setTimeout(function () { stopAll(); }, total2);
    }
  }

  /* ---------------- 화면 ---------------- */
  function playerHTML() {
    var d = data();
    var mel = d.melodies || [];
    var sel = mel.map(function (m) {
      return '<button data-act="hymn-melody" data-v="' + Core.esc(m.id) + '"' + (H.melody === m.id ? ' class="is-on"' : '') + '>' +
        Core.esc(m.title.replace('나 같은 죄인 살리신', '나 같은 죄인')) + '</button>';
    }).join('');
    var cur = mel.filter(function (m) { return m.id === H.melody; })[0] || mel[0] || {};

    return '<div class="card player">' +
      '<div class="spread"><b style="font-size:14px">반주 미리듣기</b>' +
        '<span class="tiny muted">' + Core.esc(cur.subtitle || '') + '</span></div>' +
      '<div class="wave" id="wave" aria-hidden="true">' + new Array(28).fill('<i></i>').join('') + '</div>' +
      '<div class="seg" role="group" aria-label="곡 선택">' + sel + '</div>' +
      '<div class="row" style="gap:10px">' +
        '<button class="btn btn--primary btn--sm" id="playBtn" data-act="hymn-play">' + (H.playing ? '■ 정지' : '▶ 재생') + '</button>' +
        '<label class="row small muted" style="gap:6px;flex:1 1 auto">속도' +
          '<input type="range" min="0.7" max="1.3" step="0.1" value="' + H.tempo + '" data-act="hymn-tempo" style="flex:1 1 auto" aria-label="재생 속도">' +
        '</label>' +
      '</div>' +
      '<p class="tiny muted">' + Core.esc(d.meta ? d.meta.melodyNote : '') + ' 가사는 공식 영상에서 확인해 주세요.</p>' +
    '</div>';
  }

  /* 목록 영역만 갱신한다(검색어 입력 중 한글 조합이 끊기지 않도록) */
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
        '<span class="hitem__no" aria-hidden="true">♪</span>' +
        '<span class="hitem__body"><b>' + Core.esc(h.title) + '</b>' +
          '<small>' + Core.esc((h.themes || []).join(' · ')) + '</small></span>' +
        '<a class="hitem__go" href="' + ytSearch(h.title) + '" target="_blank" rel="noopener">듣기 ↗</a>' +
      '</div>';
    }).join('');

    return '<div class="sect"><h2>찬송가 목록</h2><span class="more">' + items.length + '곡</span></div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="hlist">' + (rows || '<div class="empty">해당하는 찬송가가 없어요.</div>') + '</div>';
  }

  function refreshBody() {
    var box = document.getElementById('hymnBody');
    if (box) box.innerHTML = bodyHTML();
  }

  function listHTML() {
    return '<div class="vhead"><h2>찬송가</h2><p class="small muted">' + Core.esc(data().meta ? data().meta.note : '') + '</p></div>' +
      playerHTML() +
      '<div class="search" style="margin:14px 0 10px"><label class="field"><span aria-hidden="true">🔍</span>' +
        '<input type="search" id="hymnQ" data-live="hymn-input" value="' + Core.esc(H.q) + '" placeholder="찬송가 제목으로 찾기" aria-label="찬송가 검색"></label></div>' +
      '<div id="hymnBody">' + bodyHTML() + '</div>' +
      Core.ad('hymns');
  }

  Views.hymns = function () {
    return { title: '찬송가', html: listHTML() };
  };

  window.addEventListener('hashchange', function () { stopAll(); });

  /* ---------------- 액션 ---------------- */
  Actions['hymn-play'] = function () {
    if (H.playing) { stopAll(); return; }
    var mel = (data().melodies || []).filter(function (m) { return m.id === H.melody; })[0];
    if (!mel) return;
    playMelody(mel);
  };
  Actions['hymn-melody'] = function (el) {
    stopAll();
    H.melody = el.getAttribute('data-v');
    window.App.render();
  };
  Actions['hymn-tempo'] = function (el) {
    H.tempo = Number(el.value) || 1;
  };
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
