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

  function wrapLines(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [], cur = '', i;
    for (i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW || !cur) { cur = t; }
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /* 글자 크기를 줄여 가며 정해진 줄 수 안에 담는다 */
  function fit(ctx, text, maxW, maxLines) {
    var size = 70;
    for (; size >= 40; size -= 2) {
      ctx.font = '600 ' + size + 'px ' + SERIF;
      var lines = wrapLines(ctx, text, maxW);
      if (lines.length <= maxLines) return { size: size, lines: lines };
    }
    ctx.font = '600 40px ' + SERIF;
    return { size: 40, lines: wrapLines(ctx, text, maxW) };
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

    /* 위쪽 장식 · 표제 */
    ctx.fillStyle = 'rgba(162,117,31,.85)';
    ctx.font = '400 34px ' + SERIF;
    ctx.fillText('✦', W / 2, 236);

    ctx.fillStyle = '#A2751F';
    ctx.font = '700 30px ' + SANS;
    ctx.fillText('오 늘 의 말 씀', W / 2, 300);

    if (dateLabel) {
      ctx.fillStyle = 'rgba(91,83,70,.85)';
      ctx.font = '500 25px ' + SANS;
      ctx.fillText(dateLabel, W / 2, 344);
    }

    ctx.strokeStyle = 'rgba(162,117,31,.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 60, 386);
    ctx.lineTo(W / 2 + 60, 386);
    ctx.stroke();

    /* 본문 */
    var maxW = W - 250;
    var f = fit(ctx, verse.text, maxW, 8);
    var lh = f.size * 1.58;
    var blockH = f.lines.length * lh;
    var centerY = 700;
    var top = centerY - blockH / 2 + lh * 0.72;

    ctx.fillStyle = '#241F18';
    ctx.font = '600 ' + f.size + 'px ' + SERIF;
    f.lines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, top + i * lh);
    });

    /* 구절 표기 */
    var refY = top + (f.lines.length - 1) * lh + 92;
    if (refY > 1080) refY = 1080;
    ctx.fillStyle = '#A2751F';
    ctx.font = '700 36px ' + SANS;
    ctx.fillText(String(verse.ref || ''), W / 2, refY);

    /* 아래쪽 구분선 */
    ctx.strokeStyle = 'rgba(162,117,31,.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(160, 1160);
    ctx.lineTo(W - 160, 1160);
    ctx.stroke();

    /* 본문 표기 — 개역한글(개역개정 아님)을 카드에도 분명히 */
    ctx.fillStyle = 'rgba(78,106,72,.95)';
    ctx.font = '700 26px ' + SANS;
    ctx.fillText('본문: 개역한글(1961) · 개역개정 아님', W / 2, 1214);

    ctx.fillStyle = 'rgba(91,83,70,.7)';
    ctx.font = '500 23px ' + SANS;
    ctx.fillText('말씀생활 · 말씀을 외우고, 찾고, 잇는 하루', W / 2, 1252);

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
