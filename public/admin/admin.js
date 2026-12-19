/**
 * BSI 관리자 — KPI와 신청 관리
 * 인라인 스크립트를 쓰지 않습니다(콘텐츠 보안 정책). 모든 동작은 이 파일에서 붙입니다.
 */
(function () {
  'use strict';

  var KIND = { pro: '전문가 진단', smfi: 'SMFI 본 평가', onsite: '현장 점검', consult: '상담', b2b: 'B2B·제휴' };
  var INDEX = { vacancy: '공실 수익화', rent: '적정임대료', business: '업종 영업 허가' };
  var ROLE = { owner: '임대인·소유자', agent: '중개·관리', tenant: '임차인·창업', other: '그 밖' };
  var GOAL = { lease: '임차인 유치', convert: '용도·업종 전환', monetize: '직접 운영', sell: '매각 준비', check: '조건 확인' };
  var URG = { now: '지금 당장', soon: '한두 달 안', later: '검토 단계' };
  var STAGE = { new: '접수', contacted: '회신함', quoted: '견적·협의', running: '진행 중', done: '완료', closed: '종료' };

  /* 경로를 사람이 읽는 이름으로 */
  var PAGE_NAME = {
    '/': '메인', '/check/': '3분 무료 진단', '/apply/': '신청 허브', '/contact/': '문의',
    '/products/': '상품·가격', '/products/onsite/': '현장 점검', '/products/deep/': '종합 심층',
    '/insights/': '자료실', '/about-index/': '지수 체계', '/faq/': 'FAQ', '/glossary/': '용어 사전',
    '/works/': '실적', '/company/': '운영사', '/b2b/': 'B2B·제휴', '/verify/': '진위 확인',
    '/status/': '진행 조회', '/samples/': '결과지 샘플', '/support/': '지원사업',
    '/trust/': '신뢰와 검증', '/trust/methodology/': '방법론', '/trust/model-cards/': 'Model Card',
    '/trust/validation/': '검증 현황', '/trust/governance/': '거버넌스',
    '/trust/calibration/': '보정과 교정', '/trust/revisions/': '개정 이력', '/trust/data/': '데이터',
    '/index/vacancy/': '공실 수익화 평가 진단', '/index/rent/': '적정임대료 진단',
    '/index/business/': '업종 영업 허가신청 진단', '/index/smfi/': '공간수익화 적합성 평가',
    '/index/cashflow/': '현금흐름 진단(준비 중)', '/index/facility/': '시설·설비 점검(준비 중)',
    '/index/tenant/': '임차인 안정성(준비 중)', '/index/value/': '건물 가치 범위(준비 중)',
    '/index/smfi/check/': 'SMFI 예비 진단', '/index/rent/check/': '유효임대료 계산',
    '/index/business/check/': '여덟 관문 간이 확인',
  };
  var REF_NAME = {
    'naver.com': '네이버', 'search.naver.com': '네이버 검색', 'm.search.naver.com': '네이버 검색(모바일)',
    'google.com': '구글', 'www.google.com': '구글', 'daum.net': '다음', 'search.daum.net': '다음 검색',
    'bing.com': '빙', 'duckduckgo.com': 'DuckDuckGo', 'chatgpt.com': 'ChatGPT', 'perplexity.ai': 'Perplexity',
    'claude.ai': 'Claude', 'vacancy.co.kr': '공백 본사이트', 'choisijun.com': '최시준 홈페이지',
    'instagram.com': '인스타그램', 'facebook.com': '페이스북', 'blog.naver.com': '네이버 블로그',
    'cafe.naver.com': '네이버 카페', 't.co': 'X(트위터)', 'youtube.com': '유튜브',
  };
  var DEV_NAME = { m: '모바일', t: '태블릿', d: '데스크톱', '?': '알 수 없음' };

  /* 화면 이름 대조표 — 빌드가 만든 /admin/pages.json 으로 글 제목까지 덮어쓴다 */
  fetch('/admin/pages.json').then(function (r) { return r.json(); }).then(function (m) {
    Object.keys(m).forEach(function (k) { if (!PAGE_NAME[k]) PAGE_NAME[k] = m[k]; });
  }).catch(function () {});

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var num = function (n) { return (n || 0).toLocaleString('ko-KR'); };
  var pct = function (a, b) { return b ? Math.round((a / b) * 1000) / 10 : 0; };

  function api(path, opts) {
    return fetch('/api/admin/' + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}))
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); });
  }

  /* ================= 로그인 ================= */
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    $('login-msg').textContent = '확인하는 중…';
    api('login', { method: 'POST', body: JSON.stringify({ key: $('key').value }) }).then(function (r) {
      if (r.j && r.j.ok) { enter(); }
      else if (r.s === 503) $('login-msg').textContent = '관리자 열쇠(ADMIN_KEY)가 아직 설정되지 않았습니다. 아래 안내를 펼쳐 보세요.';
      else $('login-msg').textContent = '열쇠가 맞지 않습니다.';
    }).catch(function () { $('login-msg').textContent = '서버에 닿지 못했습니다.'; });
  });
  $('logout').addEventListener('click', function () {
    api('logout', { method: 'POST' }).then(function () { location.reload(); });
  });

  function enter() {
    $('login').classList.add('hide');
    $('app').classList.remove('hide');
    loadKpi();
    loadList();
  }

  /* ================= 탭 ================= */
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]');
    if (!b) return;
    var v = b.getAttribute('data-view');
    Array.prototype.forEach.call($('tabs').children, function (t) { t.classList.toggle('is-on', t === b); });
    $('view-kpi').classList.toggle('hide', v !== 'kpi');
    $('view-apply').classList.toggle('hide', v !== 'apply');
  });
  $('reload').addEventListener('click', function () { loadKpi(); loadList(); });

  /* ================= KPI ================= */
  var days = 30;
  $('kpi-days').addEventListener('click', function (e) {
    var b = e.target.closest('[data-days]');
    if (!b) return;
    days = parseInt(b.getAttribute('data-days'), 10);
    Array.prototype.forEach.call($('kpi-days').children, function (t) { t.classList.toggle('is-on', t === b); });
    loadKpi();
  });

  function loadKpi() {
    $('kpi-tiles').innerHTML = '<p class="muted">불러오는 중…</p>';
    api('kpi?days=' + days).then(function (r) {
      if (!r.j || !r.j.ok) {
        if (r.s === 401) { $('app').classList.add('hide'); $('login').classList.remove('hide'); return; }
        $('kpi-tiles').innerHTML = '<p class="muted">KPI를 불러오지 못했습니다. 데이터베이스 연결을 확인해 주세요.</p>';
        return;
      }
      drawKpi(r.j);
    }).catch(function () {
      $('kpi-tiles').innerHTML = '<p class="muted">서버에 닿지 못했습니다.</p>';
    });
  }

  function delta(now, before) {
    if (!before) return '';
    var d = Math.round(((now - before) / before) * 1000) / 10;
    if (!isFinite(d) || d === 0) return '<span class="d flat">지난 기간과 같음</span>';
    var up = d > 0;
    return '<span class="d ' + (up ? 'up' : 'down') + '">' + (up ? '▲' : '▼') + ' ' + Math.abs(d) + '% <em>지난 기간 대비</em></span>';
  }

  function tile(v, label, sub) {
    return '<div class="tile"><b>' + v + '</b><span class="t">' + label + '</span>' +
      (sub ? '<span class="s">' + sub + '</span>' : '') + '</div>';
  }

  function drawKpi(d) {
    var t = d.total;
    $('kpi-range').textContent = d.days === 1 ? '오늘 (한국시간 기준)' : d.from + ' 부터 오늘까지 ' + d.days + '일';

    var perVisit = t.visits ? Math.round((t.pv / t.visits) * 10) / 10 : 0;
    $('kpi-tiles').innerHTML =
      tile(num(t.visits), '방문자', d.days === 1 ? '오늘 다녀간 사람 수' : delta(t.visits, t.prevVisits)) +
      tile(num(t.pv), '페이지뷰', d.days === 1 ? '오늘 열린 화면 수' : delta(t.pv, t.prevPv)) +
      tile(perVisit, '1방문당 화면', '많을수록 더 둘러봤다는 뜻') +
      tile(pct(t.firsts, t.visits) + '%', '처음 온 방문', num(t.firsts) + '명이 첫 방문') +
      tile(num(t.applies), '신청 접수', '기간 내 들어온 신청·문의') +
      tile(pct(t.applies, t.visits) + '%', '방문 → 신청', '방문자 대비 신청 비율');

    drawChart(d.daily);
    drawFunnel(d);
    drawBars('pages', (d.pages || []).map(function (r) {
      return { label: PAGE_NAME[r.path] || r.path, sub: r.path, n: r.pv, n2: r.visits };
    }), '페이지뷰', '방문자');
    drawBars('refs', (d.refs || []).map(function (r) {
      return { label: r.src === '(직접)' ? '직접 들어옴 · 주소 입력·즐겨찾기' : (REF_NAME[r.src] || r.src), sub: r.src === '(직접)' ? '' : r.src, n: r.visits, n2: r.pv };
    }), '방문자', '페이지뷰');
    drawBars('devs', (d.devs || []).map(function (r) {
      return { label: DEV_NAME[r.dev] || r.dev, sub: '', n: r.visits };
    }), '방문자');
    drawHours(d.hours || []);
    drawApplies(d);
  }

  /* 일별 막대 — 한 계열(페이지뷰). 방문자 수는 짚었을 때 함께 보여 준다. */
  function drawChart(rows) {
    var host = $('chart');
    if (!rows.length) { host.innerHTML = '<p class="muted">아직 쌓인 방문 기록이 없습니다. 계측이 배포된 뒤 방문이 생기면 여기에 나타납니다.</p>'; $('chart-table').innerHTML = ''; return; }
    var W = 980, H = 190, PADL = 40, PADB = 26, PADT = 10;
    var max = Math.max.apply(null, rows.map(function (r) { return r.pv; })) || 1;
    var step = (W - PADL) / rows.length;
    var bw = Math.max(3, Math.min(34, step - 2)); // 막대 사이 2px 간격
    var bars = rows.map(function (r, i) {
      var h = Math.max(2, Math.round(((H - PADB - PADT) * r.pv) / max));
      var x = Math.round(PADL + i * step + (step - bw) / 2);
      var y = H - PADB - h;
      var md = String(r.day).slice(5).replace('-', '.');
      return '<g class="bar"><title>' + md + ' · 페이지뷰 ' + num(r.pv) + ' · 방문자 ' + num(r.visits) + '</title>' +
        '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="3" ry="3"></rect>' +
        '<rect class="hit" x="' + Math.round(PADL + i * step) + '" y="' + PADT + '" width="' + Math.ceil(step) + '" height="' + (H - PADB - PADT) + '"></rect></g>';
    }).join('');
    var ticks = [0, Math.round(max / 2), max].map(function (v) {
      var y = H - PADB - Math.round(((H - PADB - PADT) * v) / max);
      return '<line class="grid" x1="' + PADL + '" y1="' + y + '" x2="' + W + '" y2="' + y + '"></line>' +
        '<text class="ax" x="' + (PADL - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + num(v) + '</text>';
    }).join('');
    var every = Math.ceil(rows.length / 10);
    var xlab = rows.map(function (r, i) {
      if (i % every !== 0 && i !== rows.length - 1) return '';
      return '<text class="ax" x="' + Math.round(PADL + i * step + step / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' +
        String(r.day).slice(5).replace('-', '.') + '</text>';
    }).join('');
    host.innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="일별 페이지뷰 막대 그래프">' +
      ticks + bars + xlab + '</svg>';
    $('chart-note').textContent = '하루 최대 ' + num(max) + ' 페이지뷰';
    $('chart-table').innerHTML = '<table class="mini"><thead><tr><th>날짜</th><th>페이지뷰</th><th>방문자</th></tr></thead><tbody>' +
      rows.slice().reverse().map(function (r) {
        return '<tr><td>' + r.day + '</td><td>' + num(r.pv) + '</td><td>' + num(r.visits) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* 고객 여정 — 방문에서 신청까지 */
  function drawFunnel(d) {
    var e = d.events || {};
    // 신청서는 무료 진단을 거치지 않아도 열 수 있다. 단계가 한 줄로 이어지지 않으므로
    // 각 단계가 어느 단계에서 갈라져 나왔는지(base)를 명시하고 그 기준으로만 비율을 낸다.
    var steps = [
      { k: '방문', n: d.total.visits, why: '사이트에 들어온 사람', base: -1 },
      { k: '무료 진단 시작', n: e.check_start || 0, why: '3분 진단 첫 화면', base: 0 },
      { k: '진단 완료', n: e.check_done || 0, why: '마지막 문항까지', base: 1 },
      { k: '결과 보관·이메일', n: (e.check_save || 0) + (e.check_lead || 0), why: '결과 코드를 받아 감', base: 2 },
      { k: '신청서 열기', n: e.apply_open || 0, why: '신청 유형을 고름 — 진단을 거치지 않아도 열 수 있음', base: 0 },
      { k: '신청 완료', n: e.apply_submit || 0, why: '접수번호 발급', base: 4 },
    ];
    var top = steps[0].n || 1;
    $('funnel').innerHTML = '<ol class="fn">' + steps.map(function (s, i) {
      var w = Math.max(1.5, (s.n / top) * 100);
      var b = s.base >= 0 ? steps[s.base] : null;
      var rate = b ? (b.n ? pct(s.n, b.n) + '% · ' + b.k + ' 대비' : '—') : '';
      return '<li class="' + (s.base > 0 ? 'sub' : '') + '"><div class="fn__h"><b>' + esc(s.k) + '</b><span class="muted">' + esc(s.why) + '</span></div>' +
        '<div class="fn__bar"><i style="width:' + w + '%"></i></div>' +
        '<div class="fn__n"><b>' + num(s.n) + '</b><span class="muted">' + rate + '</span></div></li>';
    }).join('') + '</ol>' +
      '<p class="muted fn__note">무료 진단과 신청서는 사람 수(같은 방문은 한 번)로 셉니다. ' +
      '체험 계산기 사용 ' + num((e.rent_calc || 0) + (e.biz_gate_run || 0)) + '회 · 출시 알림 신청 ' + num(e.notify_signup || 0) + '명 · ' +
      '진행 조회 ' + num(e.status_lookup || 0) + '회 · 진위 확인 ' + num(e.verify_lookup || 0) + '회</p>';
  }

  /* 가로 막대 목록 */
  function drawBars(id, rows, unit, unit2) {
    var host = $(id);
    if (!rows.length) { host.innerHTML = '<p class="muted">아직 기록이 없습니다.</p>'; return; }
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1;
    host.innerHTML = '<ul class="hb">' + rows.map(function (r) {
      return '<li><div class="hb__t"><b>' + esc(r.label) + '</b>' +
        (r.sub ? '<span class="muted">' + esc(r.sub) + '</span>' : '') + '</div>' +
        '<div class="hb__b"><i style="width:' + Math.max(1.5, (r.n / max) * 100) + '%"></i></div>' +
        '<div class="hb__n">' + num(r.n) + '<span class="muted"> ' + unit +
        (r.n2 != null ? ' · ' + num(r.n2) + ' ' + unit2 : '') + '</span></div></li>';
    }).join('') + '</ul>';
  }

  function drawHours(rows) {
    var by = {};
    rows.forEach(function (r) { by[r.hour] = r.pv; });
    var max = Math.max.apply(null, rows.map(function (r) { return r.pv; })) || 1;
    var out = [];
    for (var h = 0; h < 24; h++) {
      var v = by[h] || 0;
      out.push('<li title="' + h + '시 · ' + num(v) + '"><i style="height:' + Math.max(2, (v / max) * 100) + '%"></i>' +
        '<span>' + (h % 6 === 0 ? h : '') + '</span></li>');
    }
    $('hours').innerHTML = '<ul class="hrs">' + out.join('') + '</ul>';
  }

  function drawApplies(d) {
    var box = function (title, rows, map) {
      if (!rows.length) return '<div><h3>' + title + '</h3><p class="muted">없음</p></div>';
      var tot = rows.reduce(function (a, r) { return a + r.n; }, 0);
      return '<div><h3>' + title + '</h3><ul class="kv">' + rows.map(function (r) {
        var k = r.kind || r.grade || r.stage;
        return '<li><span>' + esc((map && map[k]) || k) + '</span><b>' + num(r.n) + '</b>' +
          '<em class="muted">' + pct(r.n, tot) + '%</em></li>';
      }).join('') + '</ul></div>';
    };
    $('applies').innerHTML =
      box('유형별', d.byKind || [], KIND) +
      box('우선순위', d.byGrade || [], { A: 'A · 48시간 내', B: 'B · 3영업일', C: 'C · 자료 수령 후' }) +
      box('진행 단계 (전체)', d.byStage || [], STAGE);
  }

  /* ================= 신청 관리 ================= */
  var data = { list: [] };
  var current = null;

  Object.keys(STAGE).forEach(function (k) {
    $('f-stage').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + STAGE[k] + '</option>');
    $('d-stage').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + STAGE[k] + '</option>');
  });

  function loadList() {
    var q = new URLSearchParams();
    if ($('f-stage').value) q.set('stage', $('f-stage').value);
    if ($('f-grade').value) q.set('grade', $('f-grade').value);
    if ($('f-q').value.trim()) q.set('q', $('f-q').value.trim());
    api('data?' + q.toString()).then(function (r) {
      if (!r.j || !r.j.ok) {
        if (r.s === 401) { $('app').classList.add('hide'); $('login').classList.remove('hide'); return; }
        $('rows').innerHTML = '<tr><td colspan="7" class="muted">목록을 불러오지 못했습니다.</td></tr>';
        return;
      }
      data = r.j;
      drawList();
    });
  }
  $('f-go').addEventListener('click', loadList);
  ['f-stage', 'f-grade'].forEach(function (id) { $(id).addEventListener('change', loadList); });
  $('f-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') loadList(); });

  function drawList() {
    var rows = (data.list || []).map(function (x) {
      return '<tr data-id="' + x.id + '">' +
        '<td><b class="rcp">' + esc(x.receipt) + '</b><br><span class="muted sm">' + esc(String(x.created_at).slice(5, 16).replace('T', ' ')) + '</span></td>' +
        '<td><span class="g ' + esc(x.grade) + '">' + esc(x.grade) + '</span></td>' +
        '<td>' + esc(KIND[x.kind] || x.kind) + (x.index_slug ? '<br><span class="muted sm">' + esc(INDEX[x.index_slug] || '') + '</span>' : '') + '</td>' +
        '<td>' + esc(x.name) + '<br><span class="muted sm">' + esc(ROLE[x.role] || '') + '</span></td>' +
        '<td class="hide-m">' + esc(x.address || '') + (x.floor_area ? '<br><span class="muted sm">' + esc(x.floor_area) + '</span>' : '') + '</td>' +
        '<td class="hide-m sm">' + esc(x.phone || '') + '<br><span class="muted">' + esc(x.email || '') + '</span></td>' +
        '<td><span class="st ' + esc(x.stage) + '">' + esc(STAGE[x.stage] || x.stage) + '</span>' + (x.case_no ? '<br><span class="muted sm">' + esc(x.case_no) + '</span>' : '') + '</td>' +
        '</tr>';
    }).join('');
    $('rows').innerHTML = rows || '<tr><td colspan="7" class="muted">아직 신청이 없습니다.</td></tr>';
    $('count').textContent = (data.list || []).length + '건';
    $('rows').querySelectorAll('tr[data-id]').forEach(function (tr) {
      tr.addEventListener('click', function () { open_(parseInt(tr.getAttribute('data-id'), 10)); });
    });
  }

  function open_(id) {
    var x = (data.list || []).find(function (r) { return r.id === id; });
    if (!x) return;
    current = x;
    $('d-grade').className = 'g ' + x.grade;
    $('d-grade').textContent = x.grade;
    $('d-title').textContent = (KIND[x.kind] || x.kind) + ' · ' + x.name;
    var row = function (k, v) { return v ? '<div><b>' + k + '</b><span>' + esc(v) + '</span></div>' : ''; };
    $('d-rows').innerHTML =
      row('접수번호', x.receipt) +
      row('접수 시각', String(x.created_at).replace('T', ' ').slice(0, 16)) +
      row('우선순위', x.grade + ' (' + x.score + '/15) — ' + (x.grade === 'A' ? '48시간 내 회신 + 현장 일정' : x.grade === 'B' ? '3영업일 안에 회신' : '자료 수령 후 또는 파트너 연결')) +
      row('지수·단계', (INDEX[x.index_slug] || '') + (x.tier ? ' · ' + (x.tier === 'pro' ? 'Pro' : 'Standard') : '')) +
      row('신청자', x.name + ' · ' + (ROLE[x.role] || '')) +
      row('대상 공간', x.address) +
      row('층·면적', x.floor_area) +
      row('공실 기간', x.vacancy_months) +
      row('원하시는 것', GOAL[x.goal]) +
      row('시급함', URG[x.urgency]) +
      row('회신 수단', x.reply_via === 'phone' ? '전화' : '이메일') +
      row('연락처', x.phone) +
      row('이메일', x.email) +
      row('무료 진단', x.check_code) +
      row('마케팅 수신', x.marketing ? '동의' : '') +
      row('유입', x.source) +
      (x.mailed ? '' : '<div><b>알림</b><span class="warn">알림 메일이 나가지 않았습니다 — 직접 회신해 주세요.</span></div>') +
      (x.message ? '<div><b>남긴 내용</b><span class="pre">' + esc(x.message) + '</span></div>' : '');
    $('d-stage').value = x.stage || 'new';
    $('d-grade-sel').value = x.grade || 'C';
    $('d-case').value = x.case_no || '';
    $('d-note').value = x.admin_note || '';
    $('d-msg').textContent = '';
    var subj = '[BLANK SPACE INDEX] ' + (KIND[x.kind] || '') + ' 신청 건 회신 (' + x.receipt + ')';
    var bodyTxt = x.name + '님, 안녕하세요. BLANK SPACE INDEX입니다.\n\n' +
      (KIND[x.kind] || '') + ' 신청(' + x.receipt + ')을 확인했습니다.\n\n';
    $('d-mail').href = x.email ? 'mailto:' + x.email + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(bodyTxt) : '#';
    $('d-mail').classList.toggle('off', !x.email);
    $('d-tel').href = x.phone ? 'tel:' + String(x.phone).replace(/[^0-9+]/g, '') : '#';
    $('d-tel').classList.toggle('off', !x.phone);
    $('dlg').showModal();
  }

  $('d-close').addEventListener('click', function () { $('dlg').close(); });

  $('d-save').addEventListener('click', function () {
    if (!current) return;
    $('d-msg').textContent = '저장하는 중…';
    api('apply', {
      method: 'POST',
      body: JSON.stringify({ id: current.id, stage: $('d-stage').value, grade: $('d-grade-sel').value, case_no: $('d-case').value.trim(), note: $('d-note').value }),
    }).then(function (r) {
      if (r.j && r.j.ok) { $('d-msg').textContent = '저장했습니다.'; loadList(); }
      else if (r.j && r.j.fields) $('d-msg').textContent = '형식을 확인해 주세요 — ' + r.j.fields.join(', ') + ' (케이스번호는 GB-2026-005 형식)';
      else $('d-msg').textContent = '저장하지 못했습니다.';
    }).catch(function () { $('d-msg').textContent = '서버에 닿지 못했습니다.'; });
  });

  /* ================= 검색엔진 알림 (IndexNow) ================= */
  var INDEXNOW_KEY = 'b32a0c713f8157cb11ebaa1f56c30a1a';
  $('indexnow').addEventListener('click', function () {
    var btn = this, out = $('indexnow-out');
    btn.disabled = true;
    out.textContent = '보내는 중…';
    api('indexnow', { method: 'POST', body: JSON.stringify({ key: INDEXNOW_KEY }) }).then(function (r) {
      var j = r.j || {};
      if (j.ok) out.textContent = '주소 ' + num(j.count) + '건을 알렸습니다. 반영까지는 보통 하루 안팎 걸립니다.';
      else if (j.error === 'key_file_missing') out.textContent = '열쇠 파일이 응답되지 않습니다. 배포가 끝났는지 확인해 주세요.';
      else if (j.error === 'unauthorized') out.textContent = '다시 로그인해 주세요.';
      else out.textContent = '보내지 못했습니다 — ' + (j.error || ('응답 ' + (j.status || r.s)));
    }).catch(function () { out.textContent = '서버에 닿지 못했습니다.'; })
      .then(function () { btn.disabled = false; });
  });

  /* 이미 로그인된 상태면 바로 들어간다 */
  api('kpi?days=30').then(function (r) {
    if (r.j && r.j.ok) { $('login').classList.add('hide'); $('app').classList.remove('hide'); drawKpi(r.j); loadList(); }
  }).catch(function () {});
})();
