/* ==========================================================================
   말씀생활 · 커스텀 라인 아이콘 (인라인 SVG)
   OS 기본 이모지 대신 쓰는 24×24 스트로크 아이콘 모음.
   색은 currentColor 를 따라가므로 글자색만 바꾸면 테마에 맞춰진다.
   사용법: Core.icon('book')            → <svg class="ic">…
          Core.icon('mic', {size:22})  → 크기 지정
   ========================================================================== */
(function () {
  'use strict';

  var Core = window.Core = window.Core || {};

  var P = {
    /* 탭 · 메뉴 */
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/>',
    moon: '<path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8 8.6 8.6 0 1 0 20.2 14.6Z"/>',
    book: '<path d="M12 6.6C10.4 5.2 8.3 4.6 5.4 4.6H4v13.2h2.6c2.6 0 4.4.6 5.4 2 1-1.4 2.8-2 5.4-2H20V4.6h-1.4c-2.9 0-5 .6-6.6 2Z"/><path d="M12 6.6v13.2"/>',
    quiz: '<circle cx="12" cy="12" r="8.4"/><path d="M9.7 9.5a2.4 2.4 0 0 1 4.7.6c0 1.7-2.4 1.9-2.4 3.5"/><circle cx="12" cy="16.8" r=".95" fill="currentColor" stroke="none"/>',
    mic: '<rect x="9.1" y="3.2" width="5.8" height="10.2" rx="2.9"/><path d="M5.9 11.4a6.1 6.1 0 0 0 12.2 0"/><path d="M12 17.5V20.8"/><path d="M9.3 20.8h5.4"/>',
    more: '<circle cx="5.6" cy="12" r="1.35"/><circle cx="12" cy="12" r="1.35"/><circle cx="18.4" cy="12" r="1.35"/>',
    grid: '<rect x="3.8" y="3.8" width="7" height="7" rx="2"/><rect x="13.2" y="3.8" width="7" height="7" rx="2"/><rect x="3.8" y="13.2" width="7" height="7" rx="2"/><rect x="13.2" y="13.2" width="7" height="7" rx="2"/>',

    /* 이동 */
    chevron: '<path d="M9.6 5.6 16 12l-6.4 6.4"/>',
    arrow: '<path d="M4.6 12h14.6"/><path d="M13.6 6.4 19.4 12l-5.8 5.6"/>',
    arrowLeft: '<path d="M19.4 12H4.8"/><path d="M10.4 6.4 4.6 12l5.8 5.6"/>',
    refresh: '<path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.2"/><path d="M19.6 4.6v4.2h-4.2"/>',

    /* 말씀 카드 · 공유 · 필기 */
    image: '<rect x="3.4" y="5" width="17.2" height="14" rx="2.6"/><circle cx="8.5" cy="10.1" r="1.5"/><path d="M4.4 17.4l4.8-4.4 3.4 3 2.8-2.4 4.2 3.8"/>',
    share: '<path d="M12 15.4V4.2"/><path d="M8.3 7.9 12 4.2l3.7 3.7"/><path d="M6.2 12.4H4.6v7.4h14.8v-7.4h-1.6"/>',
    pencil: '<path d="M4.5 19.5l4.2-.9 9.5-9.5a2 2 0 0 0-2.8-2.8L5.9 15.8l-1.4 3.7Z"/><path d="M14.4 7.6l2.8 2.8"/>',
    play: '<path d="M8.2 5.4 18.4 12 8.2 18.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2"/>',
    pause: '<path d="M9 5.4v13.2M15 5.4v13.2" stroke-width="2.2"/>',

    /* 음악 · 찬송 · 교회 */
    music: '<path d="M9.8 17.2V5.9l8-1.6v11.3"/><ellipse cx="7.4" cy="17.9" rx="2.5" ry="2"/><ellipse cx="15.4" cy="16.3" rx="2.5" ry="2"/>',
    note: '<path d="M10.4 17.2V5.9l7.2-1.4v11.2"/><circle cx="7.8" cy="17.8" r="2.4"/><circle cx="15" cy="16.4" r="2.4"/>',
    church: '<path d="M12 3.2v3.4"/><path d="M10.2 4.9h3.6"/><path d="M6 20.6v-7.2l6-3.6 6 3.6v7.2"/><path d="M9.9 20.6v-4.2h4.2v4.2"/>',
    volumeOn: '<path d="M4.6 9.6h3l4.2-3.4v11.6l-4.2-3.4h-3z"/><path d="M15 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M17.4 7a7.6 7.6 0 0 1 0 10"/>',
    volumeOff: '<path d="M4.6 9.6h3l4.2-3.4v11.6l-4.2-3.4h-3z"/><path d="M15.2 10.2l4.4 4.4M19.6 10.2l-4.4 4.4"/>',

    /* 검색 · 닫기 · 확인 */
    search: '<circle cx="10.9" cy="10.9" r="6.3"/><path d="M15.6 15.6 20.2 20.2"/>',
    x: '<path d="M6.6 6.6l10.8 10.8M17.4 6.6 6.6 17.4"/>',
    check: '<path d="M4.9 12.6 9.4 17.1 19.1 6.9"/>',
    checkCircle: '<circle cx="12" cy="12" r="8.4"/><path d="M8.1 12.2l2.7 2.7 5.2-5.4"/>',
    xCircle: '<circle cx="12" cy="12" r="8.4"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',

    /* 안내 · 보안 */
    info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11.2v5"/><circle cx="12" cy="8.1" r=".95" fill="currentColor" stroke="none"/>',
    lock: '<rect x="4.8" y="10.4" width="14.4" height="9.8" rx="2.6"/><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4"/><path d="M12 14.4v2.2"/>',
    shield: '<path d="M12 3.4 18.4 5.9v5.4c0 4.2-2.7 7.3-6.4 8.9-3.7-1.6-6.4-4.7-6.4-8.9V5.9Z"/><path d="M9.2 12.1l2.1 2.1 3.6-3.9"/>',
    phone: '<path d="M6.7 3.8h2.8l1.3 3.4-1.9 1.3a10.2 10.2 0 0 0 6.3 6.3l1.3-1.9 3.4 1.3v2.8a1.9 1.9 0 0 1-2.1 1.9C11.2 18.9 4.9 12.6 4.7 5.9a1.9 1.9 0 0 1 2-2.1Z"/>',
    leaf: '<path d="M4.4 19.7c-1.6-8.5 4.5-15.3 15.2-15.3 0 9.5-5.1 15.3-12.4 15.3Z"/><path d="M4.4 19.7C7 15 10.7 11.6 15.6 9.4"/>',
    sprout: '<path d="M12 20.2v-7.6"/><path d="M12 12.6C12 9.4 9.6 7 6.4 7c0 3.2 2.4 5.6 5.6 5.6Z"/><path d="M12 12.6c0-2.8 2-5 4.8-5 0 2.8-2 5-4.8 5Z"/>',
    flame: '<path d="M12 20.2c3.3 0 5.9-2.4 5.9-5.6 0-4.4-5.9-11-5.9-11s-5.9 6.6-5.9 11c0 3.2 2.6 5.6 5.9 5.6Z"/><path d="M12 20.2c1.5 0 2.7-1.1 2.7-2.6 0-2-2.7-4.7-2.7-4.7s-2.7 2.7-2.7 4.7c0 1.5 1.2 2.6 2.7 2.6Z"/>',
    crown: '<path d="M4.6 8.2 7.7 11.8 12 5.4l4.3 6.4 3.1-3.6-1.3 9.5H5.9Z"/>',
    sparkle: '<path d="M11.6 3.6l1.7 4.5 4.5 1.7-4.5 1.7-1.7 4.5-1.7-4.5L5.4 9.8l4.5-1.7z"/><path d="M17.9 14.9l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
    star: '<path d="M12 3.9l2.55 5.2 5.75.8-4.15 4.05.98 5.75L12 16.9l-5.13 2.8.98-5.75L3.7 9.9l5.75-.8z"/>',
    trophy: '<path d="M8.1 4.6h7.8v4.5a3.9 3.9 0 0 1-7.8 0z"/><path d="M8.1 6H5.4v1.5a3 3 0 0 0 2.9 3"/><path d="M15.9 6h2.7v1.5a3 3 0 0 1-2.9 3"/><path d="M12 13v3.4"/><path d="M9.4 16.4h5.2l.6 4H8.8z"/>',
    infinity: '<path d="M12 12c-1.7-2.7-3-3.8-4.7-3.8a3.8 3.8 0 0 0 0 7.6c1.7 0 3-1.1 4.7-3.8 1.7-2.7 3-3.8 4.7-3.8a3.8 3.8 0 0 1 0 7.6c-1.7 0-3-1.1-4.7-3.8Z"/>',
    shuffle: '<path d="M3.8 6.6h3c1.6 0 2.7.8 3.5 2.1l2.4 4.3c.8 1.3 1.9 2.1 3.5 2.1h2.7"/><path d="M3.8 17.3h3c1.6 0 2.7-.8 3.5-2.1"/><path d="M16.6 12.9l2.9 2.2-2.9 2.2"/><path d="M14.5 9.1l2.1-2.5h2.9"/><path d="M16.6 4.4l2.9 2.2-2.9 2.2"/>',
    calendar: '<rect x="3.8" y="5.4" width="16.4" height="14.8" rx="2.6"/><path d="M3.8 10h16.4"/><path d="M8.2 3.4v3.6M15.8 3.4v3.6"/>',
    heart: '<path d="M12 19.6s-7.4-4.3-7.4-9.4a4.2 4.2 0 0 1 7.4-2.7 4.2 4.2 0 0 1 7.4 2.7c0 5.1-7.4 9.4-7.4 9.4Z"/>'
  };

  Core.icons = P;

  Core.icon = function (name, opts) {
    var body = P[name] || P.book;
    opts = opts || {};
    var cls = 'ic' + (opts.cls ? ' ' + opts.cls : '');
    var st = opts.size ? ' style="width:' + opts.size + 'px;height:' + opts.size + 'px"' : '';
    return '<svg class="' + cls + '" ' + 'viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
      ' stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' +
      ' aria-hidden="true" focusable="false"' + st + '>' + body + '</svg>';
  };

  /* 오늘의 말씀 카드 장식 — 은은한 보태니컬 잎 가지 */
  Core.ornament = function (cls) {
    return '<svg class="' + (cls || 'orn') + '" viewBox="0 0 220 220" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">' +
      '<path d="M30 212C70 172 104 134 176 52" opacity=".45"/>' +
      '<g fill="currentColor" stroke="none" opacity=".13">' +
        '<ellipse cx="72" cy="168" rx="28" ry="11" transform="rotate(-38 72 168)"/>' +
        '<ellipse cx="106" cy="132" rx="27" ry="10.5" transform="rotate(-38 106 132)"/>' +
        '<ellipse cx="140" cy="96" rx="25" ry="10" transform="rotate(-38 140 96)"/>' +
        '<ellipse cx="170" cy="64" rx="22" ry="9" transform="rotate(-38 170 64)"/>' +
        '<ellipse cx="86" cy="130" rx="25" ry="10" transform="rotate(26 86 130)"/>' +
        '<ellipse cx="120" cy="94" rx="24" ry="9.5" transform="rotate(26 120 94)"/>' +
        '<ellipse cx="152" cy="60" rx="22" ry="9" transform="rotate(26 152 60)"/>' +
      '</g>' +
      '<g opacity=".4">' +
        '<ellipse cx="72" cy="168" rx="28" ry="11" transform="rotate(-38 72 168)"/>' +
        '<ellipse cx="106" cy="132" rx="27" ry="10.5" transform="rotate(-38 106 132)"/>' +
        '<ellipse cx="140" cy="96" rx="25" ry="10" transform="rotate(-38 140 96)"/>' +
        '<ellipse cx="170" cy="64" rx="22" ry="9" transform="rotate(-38 170 64)"/>' +
        '<ellipse cx="86" cy="130" rx="25" ry="10" transform="rotate(26 86 130)"/>' +
        '<ellipse cx="120" cy="94" rx="24" ry="9.5" transform="rotate(26 120 94)"/>' +
        '<ellipse cx="152" cy="60" rx="22" ry="9" transform="rotate(26 152 60)"/>' +
      '</g>' +
    '</svg>';
  };
})();
