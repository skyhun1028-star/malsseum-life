/* ==========================================================================
   오늘의 말씀 카드 — Canvas로 카드 그림을 그려 PNG 저장·공유를 돕는다.
   · 외부 라이브러리·폰트 요청 없음(기기에 있는 글꼴 사용)
   · 카드 아래에는 항상 '개역한글(1961) · 개역개정 아님'을 적는다.
   ========================================================================== */
(function () {
  'use strict';

  var Core = window.Core;
  var W = 1080, H = 1350;
  var SANS = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';
  var SERIF = '"Hahmlet","Nanum Myeongjo","Apple SD Gothic Neo","Noto Serif KR",serif';

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /* 낱말 하나가 한 줄 폭보다 길면 글자 단위로 끊는다 */
  function breakWord(ctx, word, maxW) {
    var out = [], cur = '', i, t;
    for (i = 0; i < word.length; i++) {
      t = cur + word.charAt(i);
      if (!cur || ctx.measureText(t).width <= maxW) cur = t;
      else { out.push(cur); cur = word.charAt(i); }
    }
    if (cur) out.push(cur);
    return out;
  }

  function wrapLines(ctx, text, maxW) {
    var words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    var lines = [], cur = '';
    function add(word) {
      if (!cur) {
        if (ctx.measureText(word).width <= maxW) { cur = word; return; }
        var parts = breakWord(ctx, word, maxW);
        var k;
        for (k = 0; k < parts.length - 1; k++) lines.push(parts[k]);
        cur = parts[parts.length - 1] || '';
        return;
      }
      var t = cur + ' ' + word;
      if (ctx.measureText(t).width <= maxW) { cur = t; return; }
      lines.push(cur);
      cur = '';
      add(word);
    }
    words.forEach(add);
    if (cur) lines.push(cur);
    return lines;
  }

  /* 카드 본문 배치값 — 카드 안 상하 여백이 남지 않게 글자를 최대한 키운다 */
  var LINE_H = 1.56;      /* 줄간격(글자 크기 배수) */
  var MAX_SIZE = 84;      /* 짧은 구절도 너무 커지지 않도록 */
  var MIN_SIZE = 36;      /* 아주 긴 구절의 하한 */
  var AREA_TOP = 392;     /* 본문이 들어가는 세로 구간 */
  var AREA_BOTTOM = 1112;
  var REF_GAP = 84;       /* 마지막 줄 ~ 장절 */
  var REF_SIZE = 42;

  /* 글자 크기를 키워 가며 폭·높이 안에 담기는 가장 큰 크기를 찾는다 */
  function fit(ctx, text, maxW, maxH) {
    var size, lines, lh, h;
    for (size = MAX_SIZE; size >= MIN_SIZE; size -= 2) {
      ctx.font = '600 ' + size + 'px ' + SERIF;
      lines = wrapLines(ctx, text, maxW);
      lh = size * LINE_H;
      h = (lines.length - 1) * lh + size * 0.93;   /* 첫 줄 글자 위 ~ 마지막 줄 글자 아래 */
      if (h <= maxH) return { size: size, lines: lines, lh: lh, h: h };
    }
    ctx.font = '600 ' + MIN_SIZE + 'px ' + SERIF;
    lines = wrapLines(ctx, text, maxW);
    lh = MIN_SIZE * LINE_H;
    return { size: MIN_SIZE, lines: lines, lh: lh, h: (lines.length - 1) * lh + MIN_SIZE * 0.93 };
  }

  function draw(canvas, verse, dateLabel) {
    if (!canvas || !verse || !canvas.getContext) return false;
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { return false; }
    if (!ctx || !ctx.measureText) return false;

    canvas.width = W;
    canvas.height = H;

    /* 배경 */
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FBF7EE');
    bg.addColorStop(0.5, '#F6EEDA');
    bg.addColorStop(1, '#EFE2C7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(W * 0.88, 0, 20, W * 0.88, 0, 720);
    glow.addColorStop(0, 'rgba(162,117,31,.20)');
    glow.addColorStop(1, 'rgba(162,117,31,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    var glow2 = ctx.createRadialGradient(W * 0.04, H, 20, W * 0.04, H, 640);
    glow2.addColorStop(0, 'rgba(78,106,72,.12)');
    glow2.addColorStop(1, 'rgba(78,106,72,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    /* 테두리 */
    ctx.strokeStyle = 'rgba(162,117,31,.42)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 52, 52, W - 104, H - 104, 46);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(162,117,31,.16)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, 74, 74, W - 148, H - 148, 34);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    /* 위쪽 장식 · 표제 — 작은 잎 가지(이모지 글자 대신 직접 그림) */
    (function sprig(cx, cy) {
      ctx.save();
      ctx.strokeStyle = 'rgba(162,117,31,.7)';
      ctx.fillStyle = 'rgba(162,117,31,.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy + 8);
      ctx.quadraticCurveTo(cx, cy - 14, cx + 34, cy + 8);
      ctx.stroke();
      function leaf(x, y, rot, rx, ry) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      leaf(cx - 20, cy - 2, -0.7, 13, 6);
      leaf(cx + 20, cy - 2, 0.7, 13, 6);
      leaf(cx, cy - 16, 0, 8, 11);
      ctx.restore();
    })(W / 2, 206);

    ctx.fillStyle = '#A2751F';
    ctx.font = '700 34px ' + SANS;
    ctx.fillText('오 늘 의 말 씀', W / 2, 282);

    if (dateLabel) {
      ctx.fillStyle = 'rgba(91,83,70,.85)';
      ctx.font = '500 28px ' + SANS;
      ctx.fillText(dateLabel, W / 2, 330);
    }

    ctx.strokeStyle = 'rgba(162,117,31,.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 70, 372);
    ctx.lineTo(W / 2 + 70, 372);
    ctx.stroke();

    /* 본문 — 폭·높이에 맞는 가장 큰 글자 크기로 */
    var maxW = W - 200;
    var capRef = REF_SIZE * 0.72;          /* 장절 글자의 실제 높이 */
    var maxH = AREA_BOTTOM - AREA_TOP - REF_GAP - capRef;
    var f = fit(ctx, verse.text, maxW, maxH);
    var lh = f.lh;
    var groupH = f.h + REF_GAP + capRef;
    var groupTop = AREA_TOP + Math.max(0, (AREA_BOTTOM - AREA_TOP - groupH) / 2);

    ctx.fillStyle = '#241F18';
    ctx.font = '600 ' + f.size + 'px ' + SERIF;
    var top = groupTop + f.size * 0.78;    /* 첫 줄 기준선 */
    f.lines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, top + i * lh);
    });

    /* 구절 표기 */
    var refY = groupTop + f.h + REF_GAP + capRef;
    ctx.fillStyle = '#A2751F';
    ctx.font = '700 ' + REF_SIZE + 'px ' + SANS;
    ctx.fillText(String(verse.ref || ''), W / 2, refY);

    /* 아래쪽 구분선 */
    ctx.strokeStyle = 'rgba(162,117,31,.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(150, 1146);
    ctx.lineTo(W - 150, 1146);
    ctx.stroke();

    /* 본문 표기 — 개역한글(개역개정 아님)을 카드에도 분명히 */
    ctx.fillStyle = 'rgba(78,106,72,.95)';
    ctx.font = '700 31px ' + SANS;
    ctx.fillText('본문: 개역한글(1961) · 개역개정 아님', W / 2, 1202);

    ctx.fillStyle = 'rgba(91,83,70,.7)';
    ctx.font = '500 26px ' + SANS;
    ctx.fillText('말씀생활 · 말씀을 외우고, 찾고, 잇는 하루', W / 2, 1246);

    return true;
  }

  function toBlob(canvas, cb) {
    try {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) { cb(b); }, 'image/png');
        return;
      }
    } catch (e) { /* 구형 브라우저 */ }
    cb(null);
  }

  function toDataURL(canvas) {
    try { return canvas.toDataURL('image/png') || ''; } catch (e) { return ''; }
  }

  function fileName() {
    return 'today-verse-' + Core.todayKey() + '.png';
  }

  /* 저장 — 받을 수 있는 환경이면 내려받기, 아니면 길게 눌러 저장하도록 미리보기 */
  function download(canvas, cb) {
    toBlob(canvas, function (blob) {
      var url = '';
      if (blob) {
        try { url = URL.createObjectURL(blob); } catch (e) { url = ''; }
      }
      if (!url) url = toDataURL(canvas);
      if (!url) { if (cb) cb(false); return; }
      try {
        var a = document.createElement('a');
        a.href = url;
        a.download = fileName();
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (blob) setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
        if (cb) cb(true);
      } catch (e) { if (cb) cb(false); }
    });
  }

  function shareText(verse) {
    var url = location.origin + location.pathname;
    return '"' + verse.text + '"\n' + verse.ref + ' · 개역한글(1961, 개역개정 아님)\n말씀생활 ' + url;
  }

  function copyText(text, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { cb(false); });
      return;
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var okCopy = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      cb(!!okCopy);
    } catch (e) { cb(false); }
  }

  /* 공유 — 이미지 파일 공유 → 글 공유 → 문구 복사 순으로 시도 */
  function share(canvas, verse, cb) {
    var text = shareText(verse);
    function plain() {
      if (navigator.share) {
        try {
          navigator.share({ title: '오늘의 말씀 · 말씀생활', text: text })
            .then(function () { if (cb) cb('shared'); }, function () { if (cb) cb('cancel'); });
          return;
        } catch (e) { /* 아래 복사로 */ }
      }
      copyText(text, function (ok) { if (cb) cb(ok ? 'copied' : 'failed'); });
    }
    if (!canvas || !window.File || !navigator.canShare) { plain(); return; }
    toBlob(canvas, function (blob) {
      if (!blob) { plain(); return; }
      var file = null;
      try { file = new window.File([blob], fileName(), { type: 'image/png' }); } catch (e) { file = null; }
      if (!file || !navigator.canShare({ files: [file] })) { plain(); return; }
      try {
        navigator.share({ files: [file], text: text })
          .then(function () { if (cb) cb('shared'); }, function () { if (cb) cb('cancel'); });
      } catch (e) { plain(); }
    });
  }

  window.VerseCard = {
    draw: draw, download: download, share: share, shareText: shareText,
    fileName: fileName, W: W, H: H
  };
})();
