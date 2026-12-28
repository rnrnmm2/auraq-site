/* Auraq 관리자 — content.json을 고치고, 방문자용 HTML을 다시 만들어 GitHub에 한 번에 커밋합니다. */
(function () {
  'use strict';
  var R = window.AuraqRender;
  var API = String(window.AURAQ_API || '').replace(/\/+$/, '');
  var BRANCH = 'main';
  var token = '';            // 로그인 정보는 메모리에만 둠 → 창을 닫거나 새로고침하면 로그아웃
  var expireTimer;

  var M = { c: null, legal: { privacy: '', terms: '' } };
  var uploads = {};          // 'assets/uploads/x.jpg' -> dataURL
  var pending = new Set();   // 아직 GitHub에 올리지 않은 업로드 경로
  var dirty = false;
  var cur = 'ko';            // 지금 편집 중인 언어
  localStorage.removeItem('auraq_admin_github'); // 예전 방식으로 저장해 둔 토큰 삭제

  /* ---------- 작은 유틸 ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v == null) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (k) {
        if (k === null || k === undefined || k === false) return;
        e.append(k.nodeType ? k : document.createTextNode(String(k)));
      });
    }
    return e;
  }
  function parentOf(root, path) {
    var ks = path.split('.'), key = ks.pop(), o = root;
    ks.forEach(function (k) { o = o[k]; });
    return [o, key];
  }
  function markDirty() { dirty = true; $('#state').textContent = '저장하지 않은 변경이 있습니다'; }
  function toast(msg, kind) {
    var t = $('#toast');
    t.textContent = msg; t.className = 'toast ' + (kind || ''); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, kind === 'err' ? 9000 : 4500);
  }
  function b64(str) {
    var bytes = new TextEncoder().encode(str), s = '';
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 로그인 (GitHub 토큰은 서버에만 있음) ---------- */
  var session = function () { return token && Date.now() < Number(token.split('.')[0]) ? token : ''; };
  function endSession(message) { token = ''; clearTimeout(expireTimer); showLogin(message); }
  function startSession(value) {
    token = value; clearTimeout(expireTimer);
    expireTimer = setTimeout(function () { endSession('1시간이 지나 자동 로그아웃됐습니다. 다시 로그인하세요.'); }, Number(value.split('.')[0]) - Date.now());
  }
  // 잠자기 등으로 타이머가 늦어진 경우 화면에 돌아올 때 다시 확인
  document.addEventListener('visibilitychange', function () { if (!document.hidden && token && !session()) endSession('1시간이 지나 자동 로그아웃됐습니다. 다시 로그인하세요.'); });

  // 편집 중인 화면을 지우지 않고 위에 덮어 띄움 (만료돼도 작성한 내용 유지)
  function showLogin(message) {
    if ($('#login')) return;
    var id = h('input', { type: 'text', autocomplete: 'username', required: true });
    var pw = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    var err = h('div', { class: 'warn', hidden: !message, text: message || '' });
    var btn = h('button', { type: 'submit', class: 'btn primary', text: '로그인' });
    var form = h('form', { class: 'card' }, h('h2', { text: 'Auraq 관리자 로그인' }), err,
      h('div', { class: 'field' }, h('label', { text: '아이디' }), id),
      h('div', { class: 'field' }, h('label', { text: '비밀번호' }), pw), btn);
    var wrap = h('div', { id: 'login', class: 'login' }, form);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); btn.disabled = true;
      try {
        var r = await fetch(API + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id.value, password: pw.value }) });
        var data = await r.json();
        if (!r.ok) throw new Error(data.message || '로그인 실패');
        startSession(data.session);
        wrap.remove();
        if (!M.c) load(); else toast('다시 로그인했습니다. [GitHub에 저장]을 한 번 더 누르세요.', 'good');
      } catch (e2) {
        err.hidden = false; err.textContent = e2.message === 'Failed to fetch' ? '로그인 서버에 연결할 수 없습니다.' : e2.message;
        btn.disabled = false;
      }
    });
    document.body.append(wrap);
    id.focus();
  }

  async function api(path, opts) {
    var r = await fetch(API + '/github' + path, {
      method: opts.method || 'GET', body: opts.body,
      headers: Object.assign({ Authorization: 'Bearer ' + session() }, opts.body ? { 'Content-Type': 'application/json' } : {})
    });
    if (r.ok) return r;
    var m = ''; try { m = (await r.json()).message; } catch (e) { /* ignore */ }
    if (r.status === 401) { endSession(m); }
    throw new Error(m || '요청 실패 (' + r.status + ')');
  }
  async function gh(path, opts) { return (await api(path, opts || {})).json(); }
  async function ghRaw(path) { return (await api('/contents/' + path, {})).text(); }

  /* ---------- 불러오기 ---------- */
  async function load() {
    if (!API) { $('#app').replaceChildren(h('div', { class: 'warn', text: '로그인 서버 주소(admin/config.js)가 아직 설정되지 않았습니다.' })); return; }
    if (!session()) { showLogin(); return; }
    try {
      M.c = R.normalize(JSON.parse(await ghRaw('content.json')));
      M.legal.privacy = await ghRaw('legal/privacy.md');
      M.legal.terms = await ghRaw('legal/terms.md');
    } catch (e) {
      M.c = null;
      $('#app').replaceChildren(h('div', { class: 'warn', text: '내용을 불러오지 못했습니다: ' + e.message }));
      return;
    }
    draw();
    dirty = false; $('#state').textContent = '변경 없음';
  }

  /* ---------- 입력 필드 ---------- */
  function T(p, l, o) { return Object.assign({ p: p, l: l }, o || {}); }

  function field(parent, key, def) {
    var id = 'f' + Math.random().toString(36).slice(2, 8);
    var wrap = h('div', { class: 'field' });
    var val = parent[key];
    var input;

    if (def.t === 'check') {
      input = h('input', { type: 'checkbox', id: id });
      input.checked = val !== false;
      input.addEventListener('change', function () { parent[key] = input.checked; markDirty(); if (def.onchange) def.onchange(); });
      wrap.append(h('label', { class: 'check', for: id }, input, def.l));
    } else if (def.t === 'image') {
      var thumb = h('img', { class: 'thumb', alt: '' });
      var file = h('input', { type: 'file', accept: 'image/*', id: id });
      var rm = h('button', { type: 'button', class: 'btn sm', text: '이미지 제거' });
      var show = function () {
        var v = parent[key];
        thumb.hidden = !v; rm.hidden = !v;
        if (v) thumb.src = uploads[v] || '../' + v;
      };
      file.addEventListener('change', async function () {
        if (!file.files[0]) return;
        try {
          var url = await toJpegDataUrl(file.files[0], 1400);
          var path = 'assets/uploads/' + Date.now() + '.jpg';
          uploads[path] = url; pending.add(path); parent[key] = path; markDirty(); show();
        } catch (e) { toast('이미지를 처리하지 못했습니다: ' + e.message, 'err'); }
      });
      rm.addEventListener('click', function () { parent[key] = ''; file.value = ''; markDirty(); show(); });
      wrap.append(h('label', { for: id }, def.l), thumb, file, rm);
      show();
    } else {
      if (def.t === 'area' || def.t === 'lines') {
        input = h('textarea', { id: id, rows: def.rows || 3, class: def.mono ? 'mono' : '', spellcheck: def.mono ? 'false' : null });
        input.value = def.t === 'lines' ? (val || []).join('\n') : (val == null ? '' : val);
      } else {
        input = h('input', { type: 'text', id: id, placeholder: def.ph || null });
        input.value = val == null ? '' : val;
      }
      input.addEventListener('input', function () {
        parent[key] = def.t === 'lines' ? input.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) : input.value;
        markDirty(); if (def.onchange) def.onchange();
      });
      wrap.append(h('label', { for: id }, def.l), input);
    }
    if (def.hint) wrap.append(h('p', { class: 'hint', text: def.hint }));
    return wrap;
  }

  function rootField(def) { var po = parentOf(M, def.p); return field(po[0], po[1], def); }

  function toJpegDataUrl(file, max) {
    return createImageBitmap(file).then(function (bmp) {
      var s = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = document.createElement('canvas');
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85);
    });
  }

  /* ---------- 목록 편집기 ---------- */
  function listEditor(def) {
    var arr = parentOf(M, def.path)[0][parentOf(M, def.path)[1]];
    var box = h('div');
    function redraw() {
      box.replaceChildren();
      arr.forEach(function (it, i) { box.append(item(it, i)); });
    }
    function item(it, i) {
      var title = h('span', { text: def.label(it, i) });
      var badge = h('span', { class: 'badge', text: def.badge ? def.badge(it) : '' });
      var refresh = function () { title.textContent = def.label(it, i); badge.textContent = def.badge ? def.badge(it) : ''; };
      var body = h('div', { class: 'item-body' });
      body.append(h('div', { class: 'tools' },
        h('button', { type: 'button', class: 'btn sm', text: '↑ 위로', onclick: function () { move(i, -1); } }),
        h('button', { type: 'button', class: 'btn sm', text: '↓ 아래로', onclick: function () { move(i, 1); } }),
        h('button', { type: 'button', class: 'btn sm danger', text: '삭제', onclick: function () { if (confirm('이 항목을 삭제할까요?')) { arr.splice(i, 1); markDirty(); redraw(); } } })));
      def.fields.forEach(function (f) { body.append(field(f.of ? f.of(it) : it, f.key, Object.assign({}, f, { onchange: refresh }))); });
      var d = h('details', { class: 'item' }, h('summary', {}, title, badge), body);
      if (def.openFirst && i === 0) d.open = true;
      return d;
    }
    function move(i, dir) {
      var j = i + dir; if (j < 0 || j >= arr.length) return;
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t; markDirty(); redraw();
    }
    redraw();
    return h('div', {}, box, h('button', { type: 'button', class: 'btn add', text: '+ ' + def.addLabel, onclick: function () { arr.push(def.blank()); markDirty(); redraw(); box.lastChild.open = true; } }));
  }

  /* ---------- 화면 구성 ---------- */
  function card(title, hint) { return h('section', { class: 'card' }, h('h2', { text: title }), hint ? h('p', { class: 'hint', text: hint }) : null); }

  function draw() {
    var app = $('#app'); app.replaceChildren();
    var P = 'c.langs.' + cur + '.';
    var curLabel = R.LANGS.filter(function (l) { return l.code === cur; })[0].label;

    var c0 = card('로그인됨', '1시간 뒤 자동 로그아웃됩니다. 창을 닫거나 새로고침해도 로그아웃됩니다.');
    c0.append(h('button', { type: 'button', class: 'btn', text: '로그아웃', onclick: function () {
      if (dirty && !confirm('저장하지 않은 변경이 사라집니다. 로그아웃할까요?')) return;
      token = ''; dirty = false; location.reload();
    } }));
    app.append(c0);

    // 편집할 언어 선택
    var langCard = h('section', { class: 'card sticky' },
      h('div', { class: 'langbar' }, h('strong', { text: '편집할 언어' }),
        R.LANGS.map(function (l) {
          return h('button', { type: 'button', class: 'btn sm' + (l.code === cur ? ' on' : ''), text: l.label, onclick: function () {
            if (l.code === cur) return;
            var y = window.scrollY; cur = l.code; draw(); window.scrollTo(0, y);
          } });
        })),
      h('p', { class: 'hint', text: cur === 'ko'
        ? '한국어는 기본 언어입니다. 다른 언어에서 비워 둔 칸은 한국어 내용이 대신 표시됩니다.'
        : curLabel + ' 페이지의 문구를 편집합니다. 비워 둔 칸은 한국어 내용이 대신 표시됩니다. 회사 정보·사이트 주소·방침/약관은 모든 언어 공통(한국어)입니다.' }));
    app.append(langCard);

    // 일반 필드 섹션
    var sections = [
      { title: '1. 사이트 설정', hint: '검색·AI 노출에 쓰이는 기본 정보입니다. 제목·설명은 선택한 언어별로 따로 저장됩니다.', fields: [
        T('c.site.url', '사이트 주소 (도메인) — 모든 언어 공통', { ph: 'https://auraq.co.kr', hint: '도메인을 연결한 뒤 입력하세요. 대표 주소·사이트맵·언어별 주소(hreflang)·공유 이미지에 쓰입니다. 비워 두면 해당 항목은 만들어지지 않습니다.' }),
        T(P + 'meta.title', '검색 결과 제목 (' + curLabel + ')'),
        T(P + 'meta.description', '검색 결과 설명 (' + curLabel + ')', { t: 'area', rows: 3 }),
        T('c.site.headHtml', '추가 Head 코드 — 모든 언어 공통', { t: 'area', rows: 4, mono: true, hint: '네이버·구글·빙 사이트 인증 태그, 분석 코드(GA4 등)를 그대로 붙여넣는 칸입니다. 그대로 <head>에 들어갑니다.' })
      ] },
      { title: '2. 회사 정보 (모든 언어 공통)', hint: '맨 아래 푸터, 개인정보 처리방침·이용약관, 검색용 구조화 데이터에 함께 쓰입니다.', fields: [
        T('c.company.brand', '브랜드명 (영문)'), T('c.company.brandKo', '브랜드명 (한글)'),
        T('c.company.name', '상호 (법적 이름)'), T('c.company.ceo', '대표자명', { hint: '비우면 푸터와 검색용 데이터에서 빠집니다.' }),
        T('c.company.bizNo', '사업자등록번호'), T('c.company.mailOrderNo', '통신판매업 신고번호', { hint: '비우면 푸터에서 빠집니다.' }),
        T('c.company.founded', '사업 개시일', { ph: '2022-12-12' }),
        T('c.company.address', '사업장 주소', { hint: '비우면 푸터와 검색용 데이터에서 빠집니다.' }),
        T('c.company.email', '이메일'), T('c.company.telegram', '텔레그램 아이디 (@ 없이)')
      ] },
      { title: '3. 메인 첫 화면 (' + curLabel + ')', fields: [
        T(P + 'hero.eyebrow', '작은 문구'), T(P + 'hero.slogan', '슬로건', { hint: '쉼표(,) 앞뒤로 두 줄로 나뉘어 표시됩니다.' }),
        T(P + 'hero.sloganSub', '슬로건 아래 보조 문장 (번역)'),
        T(P + 'hero.intro', '회사 소개 한 단락', { t: 'area', rows: 4, hint: '“Auraq는 ~하는 회사입니다” 형태의 정의 문장을 맨 앞에 두면 AI가 답변에 인용하기 좋습니다.' }),
        T(P + 'hero.ctaPrimary', '주 버튼 문구'), T(P + 'hero.ctaSecondary', '보조 버튼 문구')
      ] },
      { title: '4. 브랜드 철학 (' + curLabel + ')', fields: [
        T(P + 'about.title', '섹션 제목'),
        T(P + 'about.auraTitle', '왼쪽 단어'), T(P + 'about.auraDesc', '왼쪽 설명', { t: 'area', rows: 2 }),
        T(P + 'about.quakeTitle', '오른쪽 단어'), T(P + 'about.quakeDesc', '오른쪽 설명', { t: 'area', rows: 2 }),
        T(P + 'about.philosophy', '브랜드 철학 문장', { t: 'area', rows: 3 }),
        T(P + 'about.explain', '철학 설명', { t: 'area', rows: 4 }),
        T(P + 'about.quietLabel', '카드1 라벨'), T(P + 'about.quietTitle', '카드1 제목'), T(P + 'about.quietDesc', '카드1 설명', { t: 'area', rows: 2 }),
        T(P + 'about.seismicLabel', '카드2 라벨'), T(P + 'about.seismicTitle', '카드2 제목'), T(P + 'about.seismicDesc', '카드2 설명', { t: 'area', rows: 2 }),
        T(P + 'about.vision', '비전 문장', { t: 'area', rows: 2 })
      ] },
      { title: '5. 섹션 제목·문구 (' + curLabel + ')', hint: '사업 영역 / 포트폴리오 / 문의 섹션의 제목과 소개문입니다.', fields: [
        T(P + 'about.servicesTitle', '사업 영역 제목'), T(P + 'about.servicesDesc', '사업 영역 소개문', { t: 'area', rows: 2 }),
        T(P + 'about.portfolioTitle', '포트폴리오 제목'), T(P + 'about.portfolioDesc', '포트폴리오 소개문', { t: 'area', rows: 2 }),
        T(P + 'about.contactTitle', '문의 제목'), T(P + 'about.contactDesc', '문의 소개문', { t: 'area', rows: 2 })
      ] }
    ];
    sections.forEach(function (s) {
      var cd = card(s.title, s.hint);
      if (s.title.indexOf('1.') === 0) cd.append(h('div', { class: 'warn', id: 'urlWarn', hidden: !!M.c.site.url, text: '사이트 주소가 비어 있어 사이트맵·대표 주소·언어별 주소·공유 이미지가 만들어지지 않습니다. 도메인이 정해지면 꼭 입력하세요.' }));
      s.fields.forEach(function (f) {
        if (f.p === 'c.site.url') f.onchange = function () { $('#urlWarn').hidden = !!M.c.site.url; };
        cd.append(rootField(f));
      });
      app.append(cd);
    });

    // 목록 섹션
    var cs = card('6. 사업 영역 카드 (' + curLabel + ')', '카드는 위에서부터 01, 02… 순서로 표시됩니다. 언어마다 따로 편집합니다.');
    cs.append(listEditor({ path: P + 'services', addLabel: '사업 영역 추가', openFirst: true,
      label: function (it, i) { return (i + 1) + '. ' + (it.title || '(제목 없음)'); },
      blank: function () { return { tag: '', title: '', desc: '', items: [] }; },
      fields: [{ key: 'tag', l: '작은 영문 라벨' }, { key: 'title', l: '제목' }, { key: 'desc', l: '설명', t: 'area', rows: 2 }, { key: 'items', l: '세부 항목 (한 줄에 하나)', t: 'lines', rows: 5 }] }));
    app.append(cs);

    var inLang = function (it) { return it.tx[cur] || (it.tx[cur] = {}); };
    var cp = card('7. 포트폴리오', '했던 일을 올리는 칸입니다. 사이트에는 날짜가 최신인 것이 맨 위로 보입니다(올리는 순서와 상관없음). 날짜·링크·이미지·공개 여부는 모든 언어 공통이고, 제목·분류·설명은 선택한 언어(' + curLabel + ')로 따로 씁니다. ‘공개’를 켠 항목이 하나라도 있어야 사이트에 포트폴리오 섹션이 나타납니다.');
    cp.append(listEditor({ path: 'c.portfolio', addLabel: '작업물 추가',
      label: function (it) {
        var t = (it.tx[cur] && it.tx[cur].title) || (it.tx.ko && it.tx.ko.title) || '(제목 없음)';
        return (it.date ? it.date + ' · ' : '') + t;
      },
      badge: function (it) { return (it.public === false ? '비공개' : '공개') + ((it.tx[cur] && it.tx[cur].title) ? '' : ' · ' + curLabel + ' 번역 없음'); },
      blank: function () { return { date: new Date().toISOString().slice(0, 7), image: '', link: '', public: true, tx: {} }; },
      fields: [{ key: 'public', l: '사이트에 공개 (모든 언어)', t: 'check' }, { key: 'date', l: '날짜 (예: 2025-03)' },
        { key: 'title', l: '제목 (' + curLabel + ')', of: inLang }, { key: 'category', l: '분류 (' + curLabel + ') 예: 앱 개발, PC 프로그램', of: inLang },
        { key: 'desc', l: '설명 (' + curLabel + ')', t: 'area', rows: 3, of: inLang },
        { key: 'link', l: '링크 (선택, 여러 개는 띄어쓰기로 구분)' }, { key: 'image', l: '이미지 (선택, 자동으로 줄여서 올립니다)', t: 'image' }] }));
    app.append(cp);

    var ch = card('7-1. 연혁', '회사의 주요 이력을 올리는 칸입니다(포트폴리오와 별도 섹션). 날짜가 최신인 것이 맨 위로 보입니다. ‘공개’를 켠 항목이 하나라도 있어야 사이트에 연혁 섹션이 나타납니다.');
    ch.append(listEditor({ path: 'c.history', addLabel: '연혁 추가',
      label: function (it) {
        var t = (it.tx[cur] && it.tx[cur].title) || (it.tx.ko && it.tx.ko.title) || '(제목 없음)';
        return (it.date ? it.date + ' · ' : '') + t;
      },
      badge: function (it) { return (it.public === false ? '비공개' : '공개') + ((it.tx[cur] && it.tx[cur].title) ? '' : ' · ' + curLabel + ' 번역 없음'); },
      blank: function () { return { date: new Date().toISOString().slice(0, 7), public: true, tx: {} }; },
      fields: [{ key: 'public', l: '사이트에 공개 (모든 언어)', t: 'check' }, { key: 'date', l: '날짜 (예: 2025-03)' },
        { key: 'title', l: '제목 (' + curLabel + ')', of: inLang },
        { key: 'desc', l: '설명 (' + curLabel + ', 선택)', t: 'area', rows: 3, of: inLang }] }));
    app.append(ch);

    var cf = card('8. 자주 묻는 질문 (FAQ) (' + curLabel + ')', 'AI 답변·검색에 직접 인용되기 좋은 칸입니다. 화면에 보이는 내용 그대로 검색용 데이터(FAQ 스키마)에도 들어갑니다. 언어마다 따로 편집합니다.');
    cf.append(listEditor({ path: P + 'faq', addLabel: '질문 추가',
      label: function (it, i) { return (i + 1) + '. ' + (it.q || '(질문 없음)'); },
      blank: function () { return { q: '', a: '' }; },
      fields: [{ key: 'q', l: '질문' }, { key: 'a', l: '답변', t: 'area', rows: 3 }] }));
    app.append(cf);

    var cl = card('9. 개인정보 처리방침 · 이용약관 (한국어 원문, 모든 언어 페이지에서 연결)', '## 큰 제목, ### 작은 제목, * 목록, **굵게** 를 쓸 수 있습니다. {{상호}} {{대표}} {{이메일}} {{텔레그램}} {{주소}} 는 회사 정보 값으로 자동 치환됩니다.');
    cl.append(rootField(T('legal.privacy', '개인정보 처리방침', { t: 'area', rows: 14, mono: true })));
    cl.append(rootField(T('legal.terms', '이용약관', { t: 'area', rows: 14, mono: true })));
    app.append(cl);
  }

  /* ---------- 파일 만들기 / 미리보기 / 백업 / 저장 ---------- */
  function usedUploads() {
    var json = JSON.stringify(M.c);
    return Array.from(pending).filter(function (p) { return json.indexOf(p) !== -1; });
  }
  function buildFiles() {
    var date = new Date().toISOString().slice(0, 10);
    var out = R.buildAll(M.c, M.legal, date), files = {};
    Object.keys(out).forEach(function (k) { files[k] = b64(out[k]); });
    files['content.json'] = b64(JSON.stringify(M.c, null, 2) + '\n');
    files['legal/privacy.md'] = b64(M.legal.privacy);
    files['legal/terms.md'] = b64(M.legal.terms);
    usedUploads().forEach(function (p) { files[p] = uploads[p].split(',')[1]; });
    return files;
  }

  function preview() {
    var file = $('#previewPick').value;
    var html = R.buildAll(M.c, M.legal, new Date().toISOString().slice(0, 10))[file];
    var dir = file.indexOf('/') > -1 ? file.slice(0, file.lastIndexOf('/') + 1) : '';
    Object.keys(uploads).forEach(function (p) { html = html.split('../' + p).join(uploads[p]).split(p).join(uploads[p]); });
    html = html.replace('<head>', '<head>\n<base href="' + new URL('../' + dir, location.href).href + '">');
    var w = window.open('', '_blank');
    if (!w) { toast('팝업이 차단됐습니다. 이 사이트의 팝업을 허용해 주세요.', 'err'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }

  function backup() {
    var blob = new Blob([JSON.stringify(M.c, null, 2) + '\n'], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'content-backup-' + new Date().toISOString().slice(0, 10) + '.json' });
    document.body.append(a); a.click(); a.remove();
    toast('content.json 백업을 내려받았습니다.', 'good');
  }

  async function save() {
    if (!M.c) return;
    if (!session()) { showLogin(); return; }
    var btn = $('#btnSave'); btn.disabled = true; btn.textContent = '저장 중…';
    try {
      var files = buildFiles();
      var ref = await gh('/git/ref/heads/' + BRANCH);
      var parentSha = ref.object.sha;
      var parent = await gh('/git/commits/' + parentSha);
      var entries = await Promise.all(Object.keys(files).map(async function (p) {
        var blob = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: files[p], encoding: 'base64' }) });
        return { path: p, mode: '100644', type: 'blob', sha: blob.sha };
      }));
      var tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree: entries }) });
      var commit = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message: '관리자: 콘텐츠 수정 (' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ')', tree: tree.sha, parents: [parentSha] }) });
      await gh('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
      pending.clear(); dirty = false; $('#state').textContent = '저장 완료';
      toast('저장했습니다. 사이트에는 보통 1~2분 뒤 반영됩니다.', 'good');
    } catch (e) {
      toast('저장 실패: ' + e.message, 'err');
    } finally { btn.disabled = false; btn.textContent = 'GitHub에 저장'; }
  }

  $('#btnPreview').addEventListener('click', preview);
  $('#btnBackup').addEventListener('click', backup);
  $('#btnSave').addEventListener('click', save);
  load();
})();
