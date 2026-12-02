/* 방문자 페이지용 작은 스크립트: 화면 모드(시스템/다크/라이트) + 모바일 메뉴 + 언어 메뉴 닫기 + 등장 효과
   (없어도 내용은 전부 보입니다) */
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  /* ---- 화면 모드: 'system'은 저장하지 않고 기기 설정을 따름 ---- */
  var KEY = 'auraq-theme';
  var read = function () {
    try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : 'system'; } catch (e) { return 'system'; }
  };
  var apply = function (t) {
    if (t === 'dark' || t === 'light') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
  };
  apply(read());
  document.querySelectorAll('[data-theme-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-theme-set');
      try { if (t === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch (e) { /* 저장 불가 환경 */ }
      apply(t);
    });
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(read()); }); // 다른 탭과 동기화

  /* ---- 모바일 메뉴 ---- */
  var btn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', btn.getAttribute(open ? 'data-close' : 'data-open'));
    };
    btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---- 언어 메뉴: 바깥을 누르거나 Esc로 닫기 ---- */
  var lang = document.querySelector('details.lang');
  if (lang) {
    document.addEventListener('click', function (e) { if (!lang.contains(e.target)) lang.removeAttribute('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lang.removeAttribute('open'); });
  }

  /* ---- 포트폴리오 사진 크게 보기: 누르면 확대, 아무 곳이나 누르거나 Esc로 닫기 ---- */
  var zoom = document.createElement('dialog');
  if (zoom.showModal) {
    zoom.className = 'zoom';
    zoom.innerHTML = '<button type="button" aria-label="Close">×</button><img alt="">';
    document.body.appendChild(zoom);
    zoom.addEventListener('click', function () { zoom.close(); });
    document.querySelectorAll('.work-img').forEach(function (img) {
      img.classList.add('zoomable');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      var open = function () {
        var big = zoom.querySelector('img');
        big.src = img.src;
        big.alt = img.alt;
        zoom.showModal();
      };
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });
  }

  /* ---- 스크롤 등장 효과 ---- */
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
})();
