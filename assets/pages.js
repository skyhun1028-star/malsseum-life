/* 말씀생활 · 정적 페이지(소개·이용안내·개인정보처리방침·묵상노트·찬송가 이야기) 공용 스크립트
   · 앱과 같은 저장소 키(ms.theme, ms.font)를 써서 화면 테마와 글자 크기가 이어집니다.
   · 첫 페인트 전에 head 의 인라인 스크립트가 같은 값을 먼저 입힙니다. */
(function () {
  var root = document.documentElement;
  var THEME_COLOR = { light: '#FAF6EC', dark: '#17181B' };
  var STEPS = ['normal', 'lg', 'xl'];
  var STEP_NAMES = { normal: '보통', lg: '크게', xl: '아주 크게' };

  function storeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* 시크릿 모드 등 */ }
  }

  function paintTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[t]);
    var btn = document.querySelector('[data-act="theme-toggle"]');
    if (btn) {
      var label = t === 'dark' ? '밝은 테마로 보기' : '어두운 테마로 보기';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', t === 'dark' ? '밝은 테마' : '어두운 테마');
    }
  }

  function paintFont(step) {
    var s = STEPS.indexOf(step) === -1 ? 'normal' : step;
    root.setAttribute('data-fs', s);
    var btn = document.querySelector('[data-act="font-toggle"]');
    if (btn) {
      btn.setAttribute('aria-label', '글자 크기 조절 · 지금 ' + STEP_NAMES[s]);
      btn.setAttribute('title', '글자 크기 · ' + STEP_NAMES[s]);
    }
    return s;
  }

  var theme = storeGet('ms.theme') === 'dark' ? 'dark' : 'light';
  var font = paintFont(storeGet('ms.font') || 'normal');
  paintTheme(theme);

  var themeBtn = document.querySelector('[data-act="theme-toggle"]');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      storeSet('ms.theme', theme);
      paintTheme(theme);
    });
  }

  var fontBtn = document.querySelector('[data-act="font-toggle"]');
  if (fontBtn) {
    fontBtn.addEventListener('click', function () {
      font = STEPS[(STEPS.indexOf(font) + 1) % STEPS.length];
      storeSet('ms.font', font);
      paintFont(font);
    });
  }
})();
