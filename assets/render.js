/*
 * Auraq 렌더러 — content.json → 정적 HTML/텍스트 파일들 (5개 언어)
 * 브라우저(관리자 페이지)와 Node(제작자/build.js) 양쪽에서 같은 코드를 씁니다.
 * 방문자용 페이지는 JS 없이도 내용이 전부 HTML에 들어 있어서 AI 검색 봇이 그대로 읽습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AuraqRender = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
  var one = function (s) { return String(s == null ? '' : s).replace(/\s*\n\s*/g, ' '); };
  var base = function (c) { return String((c.site && c.site.url) || '').trim().replace(/\/+$/, ''); };
  var pageUrl = function (c, p) { return base(c) ? base(c) + '/' + p : p; };
  var tgName = function (c) { return String(c.company.telegram || '').replace(/^@/, ''); };
  var tgUrl = function (c) { return 'https://t.me/' + tgName(c); };

  /* ---------- 언어 / 화면 문구 ---------- */
  var LANGS = [
    { code: 'ko', label: '한국어', short: 'KO', locale: 'ko_KR', bcp: 'ko-KR', dir: '' },
    { code: 'en', label: 'English', short: 'EN', locale: 'en_US', bcp: 'en', dir: 'en/' },
    { code: 'ja', label: '日本語', short: 'JA', locale: 'ja_JP', bcp: 'ja', dir: 'ja/' },
    { code: 'zh', label: '简体中文', short: '中文', locale: 'zh_CN', bcp: 'zh-CN', dir: 'zh/' },
    { code: 'es', label: 'Español', short: 'ES', locale: 'es_ES', bcp: 'es', dir: 'es/' }
  ];
  var langOf = function (code) { return LANGS.filter(function (l) { return l.code === code; })[0] || LANGS[0]; };
  var homePath = function (code) { return langOf(code).dir; };            // '' | 'en/' ...
  var relPrefix = function (code) { return code === 'ko' ? '' : '../'; };  // 현재 페이지에서 사이트 루트까지

  var UI = {
    ko: { skip: '본문 바로가기', menuOpen: '메뉴 열기', menuClose: '메뉴 닫기', nav: { about: '소개', services: '사업 영역', portfolio: '포트폴리오', history: '연혁', faq: 'FAQ', contact: '문의' }, historyTitle: '연혁', mainMenu: '주요 메뉴', home: '홈', themeLabel: '화면 모드', theme: { system: '시스템', dark: '다크', light: '라이트' }, langLabel: '언어', faqTitle: '자주 묻는 질문', more: '자세히 보기', download: '다운로드', f: { address: '주소', company: '상호', ceo: '대표', bizNo: '사업자등록번호', mailOrder: '통신판매업 신고번호', email: '이메일' }, policyNav: '약관 및 정책', privacy: '개인정보 처리방침', terms: '이용약관', symbolAlt: '브랜드 심볼', logoAlt: '로고' },
    en: { skip: 'Skip to content', menuOpen: 'Open menu', menuClose: 'Close menu', nav: { about: 'About', services: 'Business', portfolio: 'Portfolio', history: 'History', faq: 'FAQ', contact: 'Contact' }, historyTitle: 'History', mainMenu: 'Main menu', home: 'Home', themeLabel: 'Display mode', theme: { system: 'System', dark: 'Dark', light: 'Light' }, langLabel: 'Language', faqTitle: 'Frequently Asked Questions', more: 'Learn more', download: 'Download', f: { address: 'Address', company: 'Company', ceo: 'CEO', bizNo: 'Business Reg. No.', mailOrder: 'Mail-order Business Report No.', email: 'Email' }, policyNav: 'Terms and policies', privacy: 'Privacy Policy (Korean)', terms: 'Terms of Use (Korean)', symbolAlt: 'brand symbol', logoAlt: 'logo' },
    ja: { skip: '本文へ移動', menuOpen: 'メニューを開く', menuClose: 'メニューを閉じる', nav: { about: '紹介', services: '事業領域', portfolio: 'ポートフォリオ', history: '沿革', faq: 'FAQ', contact: 'お問い合わせ' }, historyTitle: '沿革', mainMenu: 'メインメニュー', home: 'ホーム', themeLabel: '表示モード', theme: { system: 'システム', dark: 'ダーク', light: 'ライト' }, langLabel: '言語', faqTitle: 'よくある質問', more: '詳しく見る', download: 'ダウンロード', f: { address: '所在地', company: '商号', ceo: '代表者', bizNo: '事業者登録番号', mailOrder: '通信販売業申告番号', email: 'メール' }, policyNav: '規約とポリシー', privacy: 'プライバシーポリシー(韓国語)', terms: '利用規約(韓国語)', symbolAlt: 'ブランドシンボル', logoAlt: 'ロゴ' },
    zh: { skip: '跳到正文', menuOpen: '打开菜单', menuClose: '关闭菜单', nav: { about: '简介', services: '业务领域', portfolio: '作品集', history: '沿革', faq: 'FAQ', contact: '联系' }, historyTitle: '沿革', mainMenu: '主菜单', home: '首页', themeLabel: '显示模式', theme: { system: '系统', dark: '深色', light: '浅色' }, langLabel: '语言', faqTitle: '常见问题', more: '了解更多', download: '下载', f: { address: '地址', company: '公司名称', ceo: '代表', bizNo: '事业者登记号码', mailOrder: '通信销售业申报号码', email: '邮箱' }, policyNav: '条款与政策', privacy: '隐私政策(韩语)', terms: '使用条款(韩语)', symbolAlt: '品牌标志', logoAlt: '标志' },
    es: { skip: 'Saltar al contenido', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', nav: { about: 'Nosotros', services: 'Negocios', portfolio: 'Portafolio', history: 'Historia', faq: 'FAQ', contact: 'Contacto' }, historyTitle: 'Historia', mainMenu: 'Menú principal', home: 'Inicio', themeLabel: 'Modo de pantalla', theme: { system: 'Sistema', dark: 'Oscuro', light: 'Claro' }, langLabel: 'Idioma', faqTitle: 'Preguntas frecuentes', more: 'Más información', download: 'Descargar', f: { address: 'Dirección', company: 'Razón social', ceo: 'Representante', bizNo: 'N.º de registro empresarial', mailOrder: 'N.º de venta por correspondencia', email: 'Correo' }, policyNav: 'Términos y políticas', privacy: 'Política de privacidad (coreano)', terms: 'Términos de uso (coreano)', symbolAlt: 'símbolo de la marca', logoAlt: 'logotipo' }
  };

  var LEGAL = {
    privacy: { file: 'privacy.html', ko: '개인정보 처리방침' },
    terms: { file: 'terms.html', ko: '이용약관' }
  };

  var ICON = {
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 7.5l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M21 4L3 11l6 2.5L11.5 20l2.7-5.2L21 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    system: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 20h8M12 16v4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };

  /* ---------- 데이터 정리 ---------- */
  // 예전 구조(언어 구분 없음)도 읽을 수 있게 변환하고, 빠진 칸을 채웁니다.
  function normalize(c) {
    if (c.hero && !c.langs) {
      var ko = { meta: { title: c.site.title, description: c.site.description }, hero: Object.assign({}, c.hero), about: c.about, services: c.services, faq: c.faq };
      ko.hero.sloganSub = ko.hero.sloganKo; delete ko.hero.sloganKo;
      c = {
        site: { url: c.site.url, headHtml: c.site.headHtml }, company: c.company, langs: { ko: ko },
        portfolio: (c.portfolio || []).map(function (p) {
          return { date: p.date, image: p.image, link: p.link, public: p.public, tx: { ko: { title: p.title, category: p.category, desc: p.desc } } };
        })
      };
    }
    c.langs = c.langs || {};
    LANGS.forEach(function (l) {
      var b = c.langs[l.code] = c.langs[l.code] || {};
      b.meta = b.meta || {}; b.hero = b.hero || {}; b.about = b.about || {};
      b.services = b.services || []; b.faq = b.faq || [];
    });
    c.portfolio = c.portfolio || [];
    c.portfolio.forEach(function (p) { p.tx = p.tx || {}; });
    c.history = c.history || [];
    c.history.forEach(function (p) { p.tx = p.tx || {}; });
    return c;
  }

  // 해당 언어 문구. 비어 있는 칸은 한국어로 대신 채웁니다.
  function tx(c, lang) {
    var ko = c.langs.ko, l = c.langs[lang] || {};
    var mg = function (a, b) {
      var o = {};
      Object.keys(a || {}).forEach(function (k) { o[k] = (b && b[k] != null && b[k] !== '') ? b[k] : a[k]; });
      return o;
    };
    return {
      meta: mg(ko.meta, l.meta), hero: mg(ko.hero, l.hero), about: mg(ko.about, l.about),
      services: (l.services && l.services.length) ? l.services : ko.services,
      faq: (l.faq && l.faq.length) ? l.faq : ko.faq
    };
  }
  function works(c, lang, key) {
    return (c[key || 'portfolio'] || []).map(function (p, i) { return { p: p, i: i }; })
      .filter(function (o) { return o.p.public !== false; })
      .sort(function (a, b) {
        var x = String(a.p.date || ''), y = String(b.p.date || '');
        return x === y ? b.i - a.i : (x < y ? 1 : -1);
      })
      .map(function (o) {
        var p = o.p, t = p.tx || {}, k = t.ko || {}, l = t[lang] || {};
        return { date: p.date, image: p.image, link: p.link, title: l.title || k.title || '', category: l.category || k.category || '', desc: l.desc || k.desc || '' };
      });
  }
  // 링크 칸에 주소를 띄어쓰기로 여러 개 넣으면 스토어 이름 버튼으로 나눠 보여 줌
  var STORES = { 'chromewebstore.google.com': 'Chrome', 'microsoftedge.microsoft.com': 'Edge', 'store.whale.naver.com': 'Whale', 'addons.mozilla.org': 'Firefox', 'addons.opera.com': 'Opera', 'apps.apple.com': 'App Store', 'play.google.com': 'Google Play', 'creators.ogq.me': 'OGQ마켓', 'store.line.me': 'LINE 스토어' };
  function workLinks(link, more, download) {
    var urls = String(link || '').split(/\s+/).filter(Boolean);
    var a = urls.map(function (url) {
      var host = (url.split('/')[2] || url);
      var font = url.match(/-(Light|Regular|Bold)\.zip$/); // 글꼴 파일: 굵기 이름을 붙인 다운로드 버튼
      var os = url.match(/-(win\.exe|mac-arm64\.dmg|mac-x64\.dmg)$/); // PC 프로그램: Windows·Mac 따로 다운로드 버튼
      var osName = os ? { 'win.exe': 'Windows', 'mac-arm64.dmg': 'Mac (Apple)', 'mac-x64.dmg': 'Mac (Intel)' }[os[1]] : '';
      var htmlFile = /\/releases\/download\/[^?#]+\.html$/.test(url); // 릴리스의 .html 파일(피클 미니앱 등): 다운로드 버튼
      var refund = /#refund$/.test(url); // 주소 끝에 #refund 를 붙이면 '환불 정책' 버튼
      return '<a class="more" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(refund ? '환불 정책' : osName ? osName + ' ' + download : font ? font[1] + ' ' + download : host === 'drive.google.com' || htmlFile ? download : host === 'pickle.com' ? 'Pickle에서 받기' : urls.length > 1 ? STORES[host] || host : more) + ' ' + ICON.arrow + '</a>';
    }).join('');
    return urls.length > 1 ? '<div class="work-links">' + a + '</div>' : a;
  }
  var assetPath = function (rel, p) { return /^(https?:)?\/\/|^data:/.test(p) ? p : rel + p; };

  /* ---------- 아주 작은 마크다운 → HTML (법적 문서용) ---------- */
  function mdToHtml(md, vars) {
    var text = String(md || '').replace(/\{\{([^}]+)\}\}/g, function (m, k) {
      k = k.trim();
      return vars && vars[k] !== undefined ? vars[k] : m;
    });
    var inline = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); };
    var out = [], list = null;
    var close = function () { if (list) { out.push('</' + list + '>'); list = null; } };
    text.replace(/\r/g, '').split('\n').forEach(function (raw) {
      var l = raw.trim(), m;
      if (!l) { close(); return; }
      if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { close(); out.push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'); }
      else if ((m = l.match(/^[*-]\s+(.*)$/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push('<li>' + inline(m[1]) + '</li>'); }
      else if ((m = l.match(/^\d+\.\s+(.*)$/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push('<li>' + inline(m[1]) + '</li>'); }
      else { close(); out.push('<p>' + inline(l) + '</p>'); }
    });
    close();
    return out.join('\n');
  }

  function legalVars(c) {
    return { '상호': c.company.name, '대표': c.company.ceo, '이메일': c.company.email, '텔레그램': '@' + tgName(c), '주소': c.company.address };
  }

  /* ---------- JSON-LD (AEO/GEO) ---------- */
  function jsonLd(c, lang) {
    var b = base(c), co = c.company, t = tx(c, lang), L = langOf(lang);
    var orgId = (b ? b + '/' : '') + '#org';
    var org = {
      '@type': 'Organization',
      '@id': orgId,
      name: co.brand,
      alternateName: co.brandKo,
      legalName: co.name,
      description: t.hero.intro,
      slogan: t.hero.slogan,
      knowsAbout: t.services.reduce(function (a, s) { return a.concat(s.items || []); }, []),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: co.brand + ' — ' + (t.about.servicesTitle || ''),
        itemListElement: t.services.map(function (s) {
          return { '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.desc } };
        })
      }
    };
    if (b) { org.url = b + '/' + homePath(lang); org.logo = b + '/assets/favicon.png'; org.image = b + '/assets/og-image.jpg'; }
    if (co.founded) org.foundingDate = co.founded;
    if (co.ceo) org.founder = { '@type': 'Person', name: co.ceo };
    if (co.email) {
      org.email = co.email;
      org.contactPoint = { '@type': 'ContactPoint', contactType: 'customer support', email: co.email, availableLanguage: LANGS.map(function (l) { return l.bcp; }) };
    }
    if (co.address) org.address = { '@type': 'PostalAddress', streetAddress: co.address, addressCountry: 'KR' };
    if (tgName(c)) org.sameAs = [tgUrl(c)];

    var site = { '@type': 'WebSite', '@id': (b ? b + '/' : '') + '#website', name: co.brand + '(' + co.brandKo + ')', inLanguage: L.bcp, publisher: { '@id': orgId } };
    if (b) site.url = b + '/' + homePath(lang);
    var graph = [org, site];

    var faq = t.faq.filter(function (f) { return f.q && f.a; });
    if (faq.length) {
      graph.push({
        '@type': 'FAQPage', inLanguage: L.bcp,
        mainEntity: faq.map(function (f) { return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }; })
      });
    }
    return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
  }

  /* ---------- 공통 조각 ---------- */
  var THEME_BOOT = "(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('auraq-theme');if(t==='dark'||t==='light')d.setAttribute('data-theme',t)}catch(e){}})();";

  function head(c, lang, o) {
    var b = base(c), t = tx(c, lang), L = langOf(lang), rel = relPrefix(lang), h = [];
    var title = o.title || t.meta.title, desc = o.desc || t.meta.description;
    h.push('<meta charset="utf-8">');
    h.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
    h.push('<title>' + esc(title) + '</title>');
    h.push('<meta name="description" content="' + esc(desc) + '">');
    h.push('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">');
    h.push('<meta name="color-scheme" content="dark light">');
    h.push('<meta name="theme-color" content="#0b0f19" media="(prefers-color-scheme: dark)">');
    h.push('<meta name="theme-color" content="#f5f7fb" media="(prefers-color-scheme: light)">');
    h.push('<script>' + THEME_BOOT + '</script>');
    if (b) h.push('<link rel="canonical" href="' + esc(pageUrl(c, o.path)) + '">');
    if (b && o.alternates) {
      LANGS.forEach(function (l) { h.push('<link rel="alternate" hreflang="' + l.bcp + '" href="' + esc(b + '/' + l.dir) + '">'); });
      h.push('<link rel="alternate" hreflang="x-default" href="' + esc(b + '/') + '">');
    }
    h.push('<link rel="icon" type="image/png" href="' + rel + 'assets/favicon.png">');
    h.push('<link rel="apple-touch-icon" href="' + rel + 'assets/favicon.png">');
    h.push('<meta property="og:type" content="website">');
    h.push('<meta property="og:site_name" content="' + esc(c.company.brand) + '">');
    h.push('<meta property="og:locale" content="' + L.locale + '">');
    if (o.alternates) LANGS.forEach(function (l) { if (l.code !== lang) h.push('<meta property="og:locale:alternate" content="' + l.locale + '">'); });
    h.push('<meta property="og:title" content="' + esc(title) + '">');
    h.push('<meta property="og:description" content="' + esc(desc) + '">');
    if (b) {
      h.push('<meta property="og:url" content="' + esc(pageUrl(c, o.path)) + '">');
      h.push('<meta property="og:image" content="' + esc(b + '/assets/og-image.jpg') + '">');
      h.push('<meta name="twitter:image" content="' + esc(b + '/assets/og-image.jpg') + '">');
    }
    h.push('<meta name="twitter:card" content="summary_large_image">');
    h.push('<link rel="stylesheet" href="' + rel + 'assets/style.css">');
    if (o.jsonld) h.push('<script type="application/ld+json">\n' + jsonLd(c, lang) + '\n</script>');
    if (c.site.headHtml && c.site.headHtml.trim()) h.push('<!-- 관리자 추가 코드 -->\n' + c.site.headHtml.trim());
    return '<head>\n' + h.join('\n') + '\n</head>';
  }

  function brandMark(c) {
    var name = c.company.brand || '';
    return esc(name.slice(0, -1)) + '<span class="q">' + esc(name.slice(-1)) + '</span>';
  }

  function langMenu(lang) {
    var u = UI[lang], cur = langOf(lang), pre = relPrefix(lang);
    return '<details class="lang"><summary aria-label="' + esc(u.langLabel + ': ' + cur.label) + '">' + ICON.globe + '<span>' + esc(cur.short) + '</span></summary>' +
      '<ul class="lang-list">' + LANGS.map(function (l) {
        return '<li><a href="' + pre + (l.dir + 'index.html') + '" lang="' + l.code + '" hreflang="' + l.bcp + '"' + (l.code === lang ? ' aria-current="true"' : '') + '>' + esc(l.label) + '</a></li>';
      }).join('') + '</ul></details>';
  }

  function themeSwitch(lang) {
    var u = UI[lang];
    var b = function (k, icon) {
      return '<button type="button" data-theme-set="' + k + '" aria-pressed="false" title="' + esc(u.theme[k]) + '" aria-label="' + esc(u.theme[k]) + '">' + icon + '</button>';
    };
    return '<div class="theme" role="group" aria-label="' + esc(u.themeLabel) + '">' + b('system', ICON.system) + b('dark', ICON.moon) + b('light', ICON.sun) + '</div>';
  }

  function header(c, lang, o) {
    var u = UI[lang], t = tx(c, lang), p = o.home ? '' : 'index.html';
    var links = [[u.nav.about, '#about'], [u.nav.services, '#services']];
    if (works(c, lang).length) links.push([u.nav.portfolio, '#portfolio']);
    if (works(c, lang, 'history').length) links.push([u.nav.history, '#history']);
    if (t.faq.length) links.push([u.nav.faq, '#faq']);
    links.push([u.nav.contact, '#contact']);
    return '<a class="skip" href="#main">' + esc(u.skip) + '</a>\n' +
      '<header class="site-header" id="top"><div class="wrap bar">\n' +
      '<a class="brand" href="' + (o.home ? '#top' : 'index.html') + '" aria-label="' + esc(c.company.brand + ' ' + u.home) + '">' + brandMark(c) + '</a>\n' +
      '<nav id="nav" class="nav" aria-label="' + esc(u.mainMenu) + '">' + links.map(function (l) { return '<a href="' + p + l[1] + '">' + esc(l[0]) + '</a>'; }).join('') + '</nav>\n' +
      '<div class="ctrl">' + (o.noLang ? '' : langMenu(lang)) + themeSwitch(lang) +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav" data-open="' + esc(u.menuOpen) + '" data-close="' + esc(u.menuClose) + '" aria-label="' + esc(u.menuOpen) + '"><span></span><span></span></button></div>\n' +
      '</div></header>';
  }

  function footer(c, lang) {
    var u = UI[lang], co = c.company, rel = relPrefix(lang), rows = [];
    if (co.name) rows.push([u.f.company, co.name]);
    if (co.ceo) rows.push([u.f.ceo, co.ceo]);
    if (co.bizNo) rows.push([u.f.bizNo, co.bizNo]);
    if (co.mailOrderNo) rows.push([u.f.mailOrder, co.mailOrderNo]);
    if (co.address) rows.push([u.f.address, co.address]);
    if (co.email) rows.push([u.f.email, co.email]);
    return '<footer class="site-footer"><div class="wrap">\n' +
      '<div class="foot-top"><a class="brand" href="index.html">' + brandMark(c) + '</a>' +
      '<nav class="foot-links" aria-label="' + esc(u.policyNav) + '"><a href="' + rel + 'privacy.html" lang="ko">' + esc(u.privacy) + '</a><a href="' + rel + 'terms.html" lang="ko">' + esc(u.terms) + '</a></nav></div>\n' +
      '<address class="foot-info">' + rows.map(function (r) { return '<span><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</span>'; }).join('') + '</address>\n' +
      '<p class="copy">&copy; ' + new Date().getFullYear() + ' ' + esc(co.name || co.brand) + '. All rights reserved.</p>\n' +
      '</div></footer>\n<script src="' + rel + 'assets/site.js" defer></script>';
  }

  /* ---------- 메인 페이지 (언어별) ---------- */
  function renderIndex(c, lang) {
    var u = UI[lang], t = tx(c, lang), h = t.hero, a = t.about, co = c.company, L = langOf(lang), rel = relPrefix(lang);
    var parts = String(h.slogan || '').split(/,\s*/);
    var sloganHtml = parts.length > 1
      ? '<span class="h1-a">' + esc(parts[0]) + ',</span> <span class="h1-b">' + esc(parts.slice(1).join(', ')) + '</span>'
      : '<span class="h1-b">' + esc(h.slogan) + '</span>';

    var services = t.services.map(function (s, i) {
      return '<article class="card service reveal">' +
        '<div class="svc-top"><span class="num">' + String(i + 1).padStart(2, '0') + '</span><span class="tag">' + esc(s.tag) + '</span></div>' +
        '<h3>' + esc(s.title) + '</h3><p>' + br(s.desc) + '</p>' +
        '<ul class="checks">' + (s.items || []).map(function (x) { return '<li>' + ICON.check + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' +
        '</article>';
    }).join('\n');

    var ws = works(c, lang);
    var portfolio = ws.length ? '<section class="section" id="portfolio"><div class="wrap">' +
      '<header class="sec-head reveal"><p class="eyebrow">Portfolio</p><h2>' + esc(a.portfolioTitle) + '</h2><p class="sub">' + br(a.portfolioDesc) + '</p></header>' +
      '<div class="grid works">' + ws.map(function (w) {
        return '<article class="card work reveal">' +
          (w.image ? '<img class="work-img" src="' + esc(assetPath(rel, w.image)) + '" alt="' + esc(w.title) + '" loading="lazy">' : '') +
          '<div class="work-body"><p class="meta">' + (w.date ? '<time datetime="' + esc(w.date) + '">' + esc(w.date) + '</time>' : '') +
          (w.date && w.category ? ' · ' : '') + esc(w.category) + '</p>' +
          '<h3>' + esc(w.title) + '</h3><p>' + br(w.desc) + '</p>' +
          workLinks(w.link, u.more, u.download) +
          '</div></article>';
      }).join('\n') + '</div></div></section>' : '';

    var hs = works(c, lang, 'history');
    var history = hs.length ? '<section class="section" id="history"><div class="wrap narrow">' +
      '<header class="sec-head reveal"><p class="eyebrow">History</p><h2>' + esc(u.historyTitle) + '</h2></header>' +
      '<ol class="timeline reveal">' + hs.map(function (w) {
        return '<li><time datetime="' + esc(w.date) + '">' + esc(w.date) + '</time><div><h3>' + esc(w.title) + '</h3>' + (w.desc ? '<p>' + br(w.desc) + '</p>' : '') + '</div></li>';
      }).join('\n') + '</ol></div></section>' : '';

    var faqs = t.faq.filter(function (f) { return f.q && f.a; });
    var faq = faqs.length ? '<section class="section" id="faq"><div class="wrap narrow">' +
      '<header class="sec-head reveal"><p class="eyebrow">FAQ</p><h2>' + esc(u.faqTitle) + '</h2></header>' +
      '<div class="faq reveal">' + faqs.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + br(f.a) + '</p></details>'; }).join('\n') + '</div></div></section>' : '';

    var contactBtns = '';
    if (co.email) contactBtns += '<a class="btn primary" href="mailto:' + esc(co.email) + '">' + ICON.mail + ' ' + esc(co.email) + '</a>';
    if (tgName(c)) contactBtns += '<a class="btn ghost" href="' + esc(tgUrl(c)) + '" target="_blank" rel="noopener">' + ICON.send + ' Telegram @' + esc(tgName(c)) + '</a>';

    var body = '<body class="home">\n' + header(c, lang, { home: true }) + '\n<main id="main">\n' +
      '<section class="hero"><div class="wrap hero-grid">' +
      '<div class="hero-copy">' +
      '<p class="eyebrow">' + esc(h.eyebrow) + '</p>' +
      '<h1><span class="sr-only">' + esc(co.brand) + '(' + esc(co.brandKo) + ') — </span>' + sloganHtml + '</h1>' +
      '<p class="slogan-sub">' + esc(h.sloganSub) + '</p>' +
      '<p class="lead">' + br(h.intro) + '</p>' +
      '<div class="cta"><a class="btn primary" href="#contact">' + esc(h.ctaPrimary) + ' ' + ICON.arrow + '</a><a class="btn ghost" href="#services">' + esc(h.ctaSecondary) + '</a></div>' +
      '</div>' +
      '<div class="hero-visual"><div class="ripples" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<figure class="plate"><img src="' + rel + 'assets/symbol.jpg" width="1000" height="844" alt="' + esc(co.brand + '(' + co.brandKo + ') ' + u.symbolAlt) + '" fetchpriority="high"></figure></div>' +
      '</div></section>\n' +

      '<section class="section" id="about"><div class="wrap">' +
      '<header class="sec-head reveal"><p class="eyebrow">Brand</p><h2>' + esc(a.title) + '</h2></header>' +
      '<div class="formula reveal">' +
      '<div class="card f-card"><p class="f-word">' + esc(a.auraTitle) + '</p><p>' + br(a.auraDesc) + '</p></div>' +
      '<span class="op" aria-hidden="true">+</span>' +
      '<div class="card f-card"><p class="f-word">' + esc(a.quakeTitle) + '</p><p>' + br(a.quakeDesc) + '</p></div>' +
      '<span class="op" aria-hidden="true">=</span>' +
      '<div class="card f-card result"><p class="f-word">' + brandMark(c) + '</p><p>' + esc(co.brandKo) + '</p></div>' +
      '</div>' +
      '<blockquote class="philosophy reveal"><p>' + br(a.philosophy) + '</p></blockquote>' +
      '<p class="explain reveal">' + br(a.explain) + '</p>' +
      '<div class="grid two story reveal">' +
      '<article class="card"><p class="tag">' + esc(a.quietLabel) + '</p><h3>' + esc(a.quietTitle) + '</h3><p>' + br(a.quietDesc) + '</p></article>' +
      '<article class="card"><p class="tag">' + esc(a.seismicLabel) + '</p><h3>' + esc(a.seismicTitle) + '</h3><p>' + br(a.seismicDesc) + '</p></article>' +
      '</div>' +
      '<p class="vision reveal"><span class="eyebrow">Vision</span>' + br(a.vision) + '</p>' +
      '<figure class="banner reveal"><img src="' + rel + 'assets/logo.jpg" width="1200" height="571" alt="' + esc(co.brand + ' ' + u.logoAlt + ' — ' + h.slogan) + '" loading="lazy"></figure>' +
      '</div></section>\n' +

      '<section class="section alt" id="services"><div class="wrap">' +
      '<header class="sec-head reveal"><p class="eyebrow">Business</p><h2>' + esc(a.servicesTitle) + '</h2><p class="sub">' + br(a.servicesDesc) + '</p></header>' +
      '<div class="grid two">' + services + '</div></div></section>\n' +
      portfolio + '\n' + history + '\n' + faq + '\n' +

      '<section class="section" id="contact"><div class="wrap narrow">' +
      '<div class="card contact reveal"><p class="eyebrow">Contact</p><h2>' + esc(a.contactTitle) + '</h2><p>' + br(a.contactDesc) + '</p>' +
      '<div class="cta center">' + contactBtns + '</div></div></div></section>\n' +
      '</main>\n' + footer(c, lang) + '\n</body>';

    return '<!doctype html>\n<html lang="' + L.bcp + '">\n' + head(c, lang, { path: homePath(lang), jsonld: true, alternates: true }) + '\n' + body + '\n</html>\n';
  }

  /* ---------- 약관/방침 페이지 (한국어 원문) ---------- */
  function renderLegal(c, kind, md) {
    var L = LEGAL[kind], title = L.ko + ' | ' + c.company.brand;
    var body = '<body class="legal-page">\n' + header(c, 'ko', { home: false, noLang: true }) + '\n<main id="main"><div class="wrap narrow"><article class="legal">' +
      '<h1>' + esc(L.ko) + '</h1>\n' + mdToHtml(md, legalVars(c)) + '</article></div></main>\n' + footer(c, 'ko') + '\n</body>';
    return '<!doctype html>\n<html lang="ko-KR">\n' + head(c, 'ko', { path: L.file, title: title, desc: c.company.brand + ' ' + L.ko }) + '\n' + body + '\n</html>\n';
  }

  /* ---------- robots / sitemap / llms ---------- */
  function renderRobots(c) {
    var bots = ['*', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
      'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'Googlebot'];
    var out = '# AI 검색·답변 봇을 포함해 모든 봇의 접근을 허용합니다. (관리자 페이지만 제외)\n' +
      bots.map(function (b) { return 'User-agent: ' + b; }).join('\n') + '\nAllow: /\nDisallow: /admin/\n';
    if (base(c)) out += '\nSitemap: ' + base(c) + '/sitemap.xml\n';
    else out += '\n# 사이트 주소가 비어 있어 Sitemap 줄을 넣지 못했습니다. 관리자 > 사이트 설정에서 주소를 입력하세요.\n';
    return out;
  }

  function renderSitemap(c, date) {
    if (!base(c)) return '<?xml version="1.0" encoding="UTF-8"?>\n<!-- 사이트 주소가 비어 있습니다. 관리자 > 사이트 설정에서 주소를 입력하세요. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n';
    var b = base(c);
    var alts = LANGS.map(function (l) { return '<xhtml:link rel="alternate" hreflang="' + l.bcp + '" href="' + esc(b + '/' + l.dir) + '"/>'; }).join('') +
      '<xhtml:link rel="alternate" hreflang="x-default" href="' + esc(b + '/') + '"/>';
    var urls = LANGS.map(function (l) {
      return '  <url><loc>' + esc(b + '/' + l.dir) + '</loc><lastmod>' + date + '</lastmod><priority>' + (l.code === 'ko' ? '1.0' : '0.9') + '</priority>' + alts + '</url>';
    }).concat(['privacy.html', 'terms.html'].map(function (p) {
      return '  <url><loc>' + esc(b + '/' + p) + '</loc><lastmod>' + date + '</lastmod><priority>0.3</priority></url>';
    }));
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls.join('\n') + '\n</urlset>\n';
  }

  function renderLlms(c) {
    var co = c.company, t = tx(c, 'ko'), L = [];
    L.push('# ' + co.brand + ' (' + co.brandKo + ')', '', '> ' + one(t.hero.intro), '');
    L.push('## 회사 정보');
    L.push('- 상호: ' + co.name);
    if (co.ceo) L.push('- 대표: ' + co.ceo);
    if (co.founded) L.push('- 사업 개시: ' + co.founded);
    if (co.address) L.push('- 사업장: ' + co.address);
    if (co.email) L.push('- 이메일: ' + co.email);
    if (tgName(c)) L.push('- 텔레그램: @' + tgName(c));
    L.push('- 슬로건: ' + t.hero.slogan + ' (' + t.hero.sloganSub + ')', '');
    L.push('## 브랜드 의미', '- ' + t.about.auraTitle + ': ' + one(t.about.auraDesc), '- ' + t.about.quakeTitle + ': ' + one(t.about.quakeDesc), '- ' + one(t.about.philosophy), '');
    L.push('## 사업 영역');
    t.services.forEach(function (s) { L.push('- **' + s.title + '**: ' + one(s.desc) + ' (' + (s.items || []).join(', ') + ')'); });
    L.push('');
    var ws = works(c, 'ko');
    if (ws.length) {
      L.push('## 포트폴리오');
      ws.forEach(function (w) { L.push('- ' + (w.date ? w.date + ' ' : '') + w.title + (w.category ? ' [' + w.category + ']' : '') + ': ' + one(w.desc) + (w.link ? ' (' + w.link + ')' : '')); });
      L.push('');
    }
    var hs = works(c, 'ko', 'history');
    if (hs.length) {
      L.push('## 연혁');
      hs.forEach(function (w) { L.push('- ' + w.date + ' ' + w.title + (w.desc ? ': ' + one(w.desc) : '')); });
      L.push('');
    }
    var faqs = t.faq.filter(function (f) { return f.q && f.a; });
    if (faqs.length) {
      L.push('## 자주 묻는 질문');
      faqs.forEach(function (f) { L.push('**Q. ' + f.q + '**', 'A. ' + one(f.a), ''); });
    }
    L.push('## Languages / 언어별 페이지');
    LANGS.forEach(function (l) { L.push('- [' + l.label + '](' + (base(c) ? base(c) + '/' + l.dir : (l.dir || './')) + ')'); });
    L.push('', '## 기타 페이지');
    L.push('- [개인정보 처리방침](' + pageUrl(c, 'privacy.html') + ') (한국어)');
    L.push('- [이용약관](' + pageUrl(c, 'terms.html') + ') (한국어)', '');
    return L.join('\n');
  }

  function buildAll(c, legal, date) {
    c = normalize(c);
    var out = {};
    LANGS.forEach(function (l) { out[l.dir + 'index.html'] = renderIndex(c, l.code); });
    out['privacy.html'] = renderLegal(c, 'privacy', legal.privacy);
    out['terms.html'] = renderLegal(c, 'terms', legal.terms);
    out['robots.txt'] = renderRobots(c);
    out['sitemap.xml'] = renderSitemap(c, date);
    out['llms.txt'] = renderLlms(c);
    return out;
  }

  return { esc: esc, LANGS: LANGS, UI: UI, normalize: normalize, mdToHtml: mdToHtml, jsonLd: jsonLd, renderIndex: renderIndex, renderLegal: renderLegal,
    renderRobots: renderRobots, renderSitemap: renderSitemap, renderLlms: renderLlms, buildAll: buildAll };
});
