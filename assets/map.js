/* ==========================================================================
   천안 교회 지도 — 정통 교단 실데이터 · 태그/지역/교단 필터 · 리스트↔지도
   ========================================================================== */
(function () {
  'use strict';

  var A = window.BIBLE_APP_DATA;
  var Core = window.Core;
  var Views = window.Views = window.Views || {};

  var M = window.MapView = { district: 'all', denom: 'all', tag: 'all', today: false, view: 'list', sel: null };

  function churchData() { return A.churches || { items: [], tags: [], districts: [], meta: {} }; }
  function colorOf(c) {
    if (c.family === '감리교') return '#4E6A48';
    if (c.family === '장로교') return '#A2751F';
    return '#35618E';
  }
  function tagLabel(id) {
    var out = id;
    (churchData().tags || []).forEach(function (t) { if (t.id === id) out = t.label; });
    return out;
  }

  function matches(c) {
    if (M.district !== 'all' && c.district !== M.district) return false;
    if (M.denom !== 'all' && c.denominationShort !== M.denom) return false;
    if (M.tag !== 'all' && (c.tags || []).indexOf(M.tag) === -1) return false;
    if (M.today && !todayServices(c).length) return false;
    return true;
  }

  /* 오늘 요일에 열리는 예배만 골라 준다(라벨 기준) */
  function todayServices(c) {
    var d = new Date().getDay();
    var out = [];
    (c.worship || []).forEach(function (w) {
      var L = w.label;
      var hit = false;
      if (/새벽/.test(L)) hit = true;
      if (d === 0 && /주일|다음세대|유치부|아동부|청소년부|유년부|초등부|청년부|찬양예배/.test(L)) hit = true;
      if (d === 3 && /수요/.test(L)) hit = true;
      if (d === 5 && /금요/.test(L)) hit = true;
      if (d !== 0 && /평일/.test(L)) hit = true;
      if (hit) out.push(w);
    });
    return out;
  }

  function worshipGrid(c) {
    if (!c.worshipVerified && !(c.worship || []).length) {
      return '<div class="notice" style="padding:9px 11px">예배 시간이 아직 확인되지 않았어요. ' +
        (c.phone ? '전화 ' + Core.esc(c.phone) + '로 문의해 주세요.' : '교회로 문의해 주세요.') + '</div>';
    }
    return '<div class="worship">' + (c.worship || []).map(function (w) {
      return '<div><span>' + Core.esc(w.label) + '</span><b>' + Core.esc(w.time) + '</b></div>';
    }).join('') + '</div>' +
      (c.worshipVerified ? '' : '<p class="tiny muted">일부 예배 시간만 확인된 교회예요. 방문 전 전화 확인을 권합니다.</p>');
  }

  function linksHTML(c) {
    var L = Core.mapLinks(c.name + ' ' + c.district, c.lat, c.lng);
    return '<div class="links">' +
      (c.phone ? '<a href="tel:' + Core.esc(c.phone.replace(/[^0-9+]/g, '')) + '">' + Core.icon('phone') + Core.esc(c.phone) + '</a>' : '') +
      '<a href="' + L.naverRoute + '" target="_blank" rel="noopener">네이버 길찾기</a>' +
      '<a href="' + L.kakaoRoute + '" target="_blank" rel="noopener">카카오 길찾기</a>' +
      '<a href="' + L.google + '" target="_blank" rel="noopener">구글 지도</a>' +
      (c.website ? '<a href="' + Core.esc(c.website) + '" target="_blank" rel="noopener">홈페이지</a>' : '') +
    '</div>';
  }

  function cardHTML(c, i) {
    var sel = M.sel === c.id ? ' is-sel' : '';
    var times = (c.worship || []).slice(0, 4);
    return '<article class="churchcard' + sel + '" id="card-' + Core.esc(c.id) + '">' +
      '<div class="churchcard__top">' +
        '<div><h3>' + Core.esc(c.name) + '</h3>' +
          '<p class="tiny muted">' + Core.esc(c.district) + ' · ' + Core.esc(c.address) + '</p></div>' +
        '<span class="badge" style="flex:0 0 auto">' + Core.esc(c.denominationShort) + '</span>' +
      '</div>' +
      '<p class="tiny muted">' + Core.esc(c.denomination) + (c.pastor ? ' · 담임 ' + Core.esc(c.pastor) : '') + '</p>' +
      (times.length ? '<div class="worship">' + times.map(function (w) {
        return '<div><span>' + Core.esc(w.label) + '</span><b>' + Core.esc(w.time) + '</b></div>';
      }).join('') + '</div>' : '') +
      '<div class="row row--wrap" style="gap:5px">' + (c.tags || []).map(function (t) {
        return '<span class="badge badge--line">#' + Core.esc(tagLabel(t)) + '</span>';
      }).join('') + '</div>' +
      '<div class="row" style="gap:6px;margin-top:2px">' +
        '<button class="btn btn--ghost btn--sm" data-act="map-open" data-id="' + Core.esc(c.id) + '">자세히</button>' +
        '<a class="btn btn--ghost btn--sm" href="' + Core.mapLinks(c.name, c.lat, c.lng).naverRoute + '" target="_blank" rel="noopener">길찾기</a>' +
        (c.phone ? '<a class="btn btn--ghost btn--sm" href="tel:' + Core.esc(c.phone.replace(/[^0-9+]/g, '')) + '">전화</a>' : '') +
      '</div>' +
    '</article>';
  }

  function mapSVG(items) {
    /* 결과가 0곳이면 지도 대신 아래 목록 자리의 빈 안내 한 곳만 보여 준다(중복 안내 방지) */
    if (!items.length) return '';
    var W = 340, H = 300, pad = 30, padBottom = 46;
    var lats = items.map(function (c) { return c.lat; });
    var lngs = items.map(function (c) { return c.lng; });
    var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
    var minLng = Math.min.apply(null, lngs), maxLng = Math.max.apply(null, lngs);
    var meanLat = (minLat + maxLat) / 2;
    var kx = Math.cos(meanLat * Math.PI / 180);
    var minX = minLng * kx, maxX = maxLng * kx;
    var spanX = Math.max(maxX - minX, 1e-6), spanY = Math.max(maxLat - minLat, 1e-6);
    var scale = Math.min((W - 2 * pad) / spanX, (H - pad - padBottom) / spanY);
    var ox = (W - spanX * scale) / 2;
    var oy = pad + ((H - pad - padBottom) - spanY * scale) / 2;

    function pt(c) {
      return [ox + (c.lng * kx - minX) * scale, H - (oy + (c.lat - minLat) * scale)];
    }

    /* 개략 구역 표시: 같은 동 교회들의 무게 중심 */
    var zones = {};
    items.forEach(function (c) {
      var p = pt(c);
      if (!zones[c.district]) zones[c.district] = { x: 0, y: 0, n: 0 };
      zones[c.district].x += p[0]; zones[c.district].y += p[1]; zones[c.district].n++;
    });

    var grid = '';
    for (var gx = 20; gx < W; gx += 40) grid += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="' + H + '"/>';
    for (var gy = 20; gy < H; gy += 40) grid += '<line x1="0" y1="' + gy + '" x2="' + W + '" y2="' + gy + '"/>';

    var zoneHTML = Object.keys(zones).map(function (d) {
      var z = zones[d];
      return '<text class="zone-lb" x="' + (z.x / z.n).toFixed(1) + '" y="' + (z.y / z.n - 16).toFixed(1) + '">' + Core.esc(d) + '</text>';
    }).join('');

    var pins = items.map(function (c, i) {
      var p = pt(c);
      // 이름표가 겹치지 않게 위·아래로 번갈아 붙인다
      var below = i % 2 === 0;
      var ly = below ? Math.min(p[1] + 20, H - 8) : Math.max(p[1] - 14, 12);
      var lx = Math.max(42, Math.min(W - 42, p[0]));
      return '<g class="pin' + (M.sel === c.id ? ' is-sel' : '') + '" data-act="map-pin" data-id="' + Core.esc(c.id) + '" tabindex="0" role="button" aria-label="' + Core.esc(c.name) + '">' +
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="8.5" fill="' + colorOf(c) + '"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 3.2).toFixed(1) + '">' + (i + 1) + '</text>' +
        '<text class="label" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '">' + Core.esc(c.name) + '</text>' +
      '</g>';
    }).join('');

    var kmPx = scale * (1000 / 111320);
    var barLen = Math.min(120, Math.max(30, kmPx));
    var barLabel = barLen === kmPx ? '1 km' : (Math.round(barLen / kmPx * 10) / 10) + ' km';

    return '<div class="mapwrap">' +
      '<svg class="mapsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="천안시 서북구 교회 위치 개략도">' +
        '<g class="grid">' + grid + '</g>' +
        zoneHTML +
        pins +
        '<g class="scale" transform="translate(' + (W - barLen - 16) + ',' + (H - 14) + ')">' +
          '<line x1="0" y1="0" x2="' + barLen.toFixed(1) + '" y2="0"></line>' +
          '<line x1="0" y1="-3" x2="0" y2="3"></line>' +
          '<line x1="' + barLen.toFixed(1) + '" y1="-3" x2="' + barLen.toFixed(1) + '" y2="3"></line>' +
          '<text x="' + (barLen / 2).toFixed(1) + '" y="-6" text-anchor="middle">' + barLabel + '</text>' +
        '</g>' +
      '</svg></div>' +
      '<p class="tiny muted" style="margin-top:6px">실제 위·경도 좌표를 비율대로 놓은 개략도예요. 도로·건물은 표시하지 않습니다. 길찾기는 네이버·카카오 지도로 연결됩니다.</p>' +
      '<div class="legend">' +
        '<span><i style="background:#A2751F"></i>장로교</span>' +
        '<span><i style="background:#4E6A48"></i>감리교</span>' +
        '<span><i style="background:#35618E"></i>기타 정통 교단</span>' +
      '</div>';
  }

  function filtersHTML() {
    var d = churchData();
    var districts = [];
    d.items.forEach(function (c) { if (districts.indexOf(c.district) === -1) districts.push(c.district); });
    var denoms = [];
    d.items.forEach(function (c) { if (denoms.indexOf(c.denominationShort) === -1) denoms.push(c.denominationShort); });

    var dchips = ['<button class="chip' + (M.district === 'all' ? ' is-on' : '') + '" data-act="map-district" data-v="all">지역 전체</button>']
      .concat(districts.map(function (x) {
        return '<button class="chip' + (M.district === x ? ' is-on' : '') + '" data-act="map-district" data-v="' + Core.esc(x) + '">' + Core.esc(x) + '</button>';
      })).join('');
    var nchips = ['<button class="chip' + (M.denom === 'all' ? ' is-on' : '') + '" data-act="map-denom" data-v="all">교단 전체</button>']
      .concat(denoms.map(function (x) {
        return '<button class="chip' + (M.denom === x ? ' is-on' : '') + '" data-act="map-denom" data-v="' + Core.esc(x) + '">' + Core.esc(x) + '</button>';
      })).join('');
    var tchips = (d.tags || []).map(function (t) {
      return '<button class="chip chip--tag' + (M.tag === t.id ? ' is-on' : '') + '" data-act="map-tag" data-v="' + Core.esc(t.id) + '">#' + Core.esc(t.label) + '</button>';
    }).join('');

    return '<div class="chips">' + dchips + '</div>' +
      '<div class="chips">' + nchips + '</div>' +
      '<div class="chips">' + tchips +
        '<button class="chip' + (M.today ? ' is-on' : '') + '" data-act="map-today">오늘 예배 있는 곳</button>' +
      '</div>';
  }

  function detailHTML(c) {
    return '<div class="stack">' +
      '<div><h2 style="font-family:var(--serif);font-size:21px">' + Core.esc(c.name) + '</h2>' +
        '<p class="small muted" style="margin-top:4px">' + Core.esc(c.district) + ' · ' + Core.esc(c.address) + '</p></div>' +
      '<div class="row row--wrap" style="gap:6px">' +
        '<span class="badge">' + Core.esc(c.denomination) + '</span>' +
        (c.pastor ? '<span class="badge badge--line">담임 ' + Core.esc(c.pastor) + '</span>' : '') +
        (c.website ? '<a class="badge badge--sage" href="' + Core.esc(c.website) + '" target="_blank" rel="noopener">홈페이지 ↗</a>' : '') +
      '</div>' +
      '<div class="divider" style="margin:0"></div>' +
      '<h3 style="font-size:14px">예배 시간</h3>' + worshipGrid(c) +
      '<h3 style="font-size:14px;margin-top:6px">이런 점이 있어요</h3>' +
      '<ul class="stack" style="gap:6px">' + (c.features || []).map(function (f) {
        return '<li class="small muted" style="padding-left:12px;position:relative"><span style="position:absolute;left:0;color:var(--gold)">·</span>' + Core.esc(f) + '</li>';
      }).join('') + '</ul>' +
      '<div class="row row--wrap" style="gap:5px">' + (c.tags || []).map(function (t) {
        return '<span class="badge badge--line">#' + Core.esc(tagLabel(t)) + '</span>';
      }).join('') + '</div>' +
      '<h3 style="font-size:14px;margin-top:6px">길찾기 · 연락</h3>' + linksHTML(c) +
      '<div class="divider" style="margin:0"></div>' +
      '<p class="tiny muted">출처: ' + (c.sources || []).map(function (s) {
        return s.url ? '<a href="' + Core.esc(s.url) + '" target="_blank" rel="noopener">' + Core.esc(s.label) + '</a>' : Core.esc(s.label);
      }).join(' · ') + '</p>' +
      '<p class="tiny muted">확인 ' + Core.esc(c.updated) + ' · 정보가 다르면 알려 주세요. 확인 후 고칩니다.</p>' +
      '<div class="row" style="gap:8px"><button class="btn btn--ghost btn--block btn--sm" data-act="sheet-close">닫기</button></div>' +
    '</div>';
  }

  function listHTML() {
    var d = churchData();
    var items = d.items.filter(matches);
    return '' +
      '<div class="vhead"><h2>천안 서북구 교회 지도</h2>' +
        '<p class="small muted">정통 교단 소속 ' + d.items.length + '곳. 교단·지역·태그로 골라 보세요. ' +
        '예배 시간은 확인된 것만 표시합니다.</p></div>' +
      '<div class="notice" style="margin-bottom:10px">' +
        '<span class="notice" style="margin:12px 0">' + Core.icon('shield') + '<span><b>정통 교단만 수록</b> · 한국 교회협의회·한국기독교총연합회 회원 교단 소속만 싣습니다. 이단·사이비로 규정된 단체와 교단이 확인되지 않은 곳은 넣지 않았어요.</span></span>' +
      '</div>' +
      filtersHTML() +
      '<div class="spread" style="margin:6px 0 10px">' +
        '<span class="small muted">' + items.length + '곳</span>' +
        '<span class="seg" role="group" aria-label="보기 방식">' +
          '<button data-act="map-view" data-v="list"' + (M.view === 'list' ? ' class="is-on"' : '') + '>리스트</button>' +
          '<button data-act="map-view" data-v="map"' + (M.view === 'map' ? ' class="is-on"' : '') + '>지도</button>' +
        '</span>' +
      '</div>' +
      (M.view === 'map' && items.length ? mapSVG(items) : '') +
      '<div class="stack" style="margin-top:10px">' +
        (items.length ? items.map(cardHTML).join('') : '<div class="empty">조건에 맞는 교회가 없어요. 필터를 바꿔 보세요.</div>') +
      '</div>' +
      Core.ad('map-list') +
      '<p class="tiny muted" style="margin-top:12px">교회 정보는 공개 교회 주소록과 교회 홈페이지를 대조해 정리했습니다(2026-12-15 확인). 예배 시간·담임 목사는 바뀔 수 있으니 방문 전에 교회로 확인해 주세요.</p>';
  }

  Views.map = function () {
    return { title: '교회 지도', html: listHTML() };
  };

  /* ---------------- 액션 ---------------- */
  Actions['map-view'] = function (el) { M.view = el.getAttribute('data-v'); window.App.render(); };
  Actions['map-district'] = function (el) { M.district = el.getAttribute('data-v'); window.App.render(); };
  Actions['map-denom'] = function (el) { M.denom = el.getAttribute('data-v'); window.App.render(); };
  Actions['map-tag'] = function (el) {
    var v = el.getAttribute('data-v');
    M.tag = (M.tag === v) ? 'all' : v;
    window.App.render();
  };
  Actions['map-today'] = function () { M.today = !M.today; window.App.render(); };

  function byId(id) {
    var out = null;
    churchData().items.forEach(function (c) { if (c.id === id) out = c; });
    return out;
  }
  Actions['map-open'] = function (el) {
    var c = byId(el.getAttribute('data-id'));
    if (c) Core.sheet(detailHTML(c));
  };
  Actions['map-pin'] = function (el) {
    var id = el.getAttribute('data-id');
    var c = byId(id);
    if (!c) return;
    M.sel = id;
    window.App.render();
    Core.sheet(detailHTML(c));
  };
  Actions['sheet-close'] = function () { Core.closeSheet(); };

  /* 시트 안에서 길찾기 눌렀을 때 닫기 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('#sheet a, .sheet a, .sheet button[data-act="sheet-close"]') : null;
    if (a && a.tagName === 'A') setTimeout(Core.closeSheet, 120);
  });
})();
