(function () {
  'use strict';
  var KIND = { pro: '전문가 진단', smfi: 'SMFI 본 평가', onsite: '현장 점검', consult: '상담' };
  var INDEX = { vacancy: '공실 수익화', rent: '적정임대료', business: '업종 영업 허가' };
  var ROLE = { owner: '임대인·소유자', agent: '중개·관리', tenant: '임차인·창업', other: '그 밖' };
  var GOAL = { lease: '임차인 유치', convert: '용도·업종 전환', monetize: '직접 운영', sell: '매각 준비', check: '조건 확인' };
  var URG = { now: '지금 당장', soon: '한두 달 안', later: '검토 단계' };
  var STAGE = { new: '접수', contacted: '회신함', quoted: '견적·협의', running: '진행 중', done: '완료', closed: '종료' };
  var EVENT = {
    check_start: '무료 진단 시작', check_step: '무료 진단 문항', check_done: '무료 진단 완료',
    check_save: '결과 코드 발급', check_lead: '결과 이메일 받기', check_resume: '결과 다시 열기',
    apply_open: '신청서 열기', apply_submit: '신청 완료', apply_fail: '신청 실패(대체 메일)',
    notify_signup: '출시 알림 신청', verify_lookup: '진위 조회',
  };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var data = { list: [], summary: null };
  var current = null;

  Object.keys(STAGE).forEach(function (k) {
    $('f-stage').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + STAGE[k] + '</option>');
    $('d-stage').insertAdjacentHTML('beforeend', '<option value="' + k + '">' + STAGE[k] + '</option>');
  });

  function api(path, opts) {
    return fetch('/api/admin/' + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}))
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); });
  }

  /* 로그인 */
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    $('login-msg').textContent = '확인하는 중…';
    api('login', { method: 'POST', body: JSON.stringify({ key: $('key').value }) }).then(function (r) {
      if (r.j && r.j.ok) { $('login').classList.add('hide'); $('app').classList.remove('hide'); load(); }
      else if (r.s === 503) $('login-msg').textContent = '관리자 열쇠(ADMIN_KEY)가 아직 설정되지 않았습니다. Cloudflare Pages 설정에서 넣어 주세요.';
      else $('login-msg').textContent = '열쇠가 맞지 않습니다.';
    }).catch(function () { $('login-msg').textContent = '서버에 닿지 못했습니다.'; });
  });
  $('logout').addEventListener('click', function () {
    api('logout', { method: 'POST' }).then(function () { location.reload(); });
  });

  /* 목록 */
  function load() {
    var q = new URLSearchParams();
    if ($('f-stage').value) q.set('stage', $('f-stage').value);
    if ($('f-grade').value) q.set('grade', $('f-grade').value);
    if ($('f-q').value.trim()) q.set('q', $('f-q').value.trim());
    api('data?' + q.toString()).then(function (r) {
      if (!r.j || !r.j.ok) {
        if (r.s === 401) { $('app').classList.add('hide'); $('login').classList.remove('hide'); return; }
        $('rows').innerHTML = '<tr><td colspan="7" class="muted">목록을 불러오지 못했습니다. D1 데이터베이스가 연결되어 있는지 확인해 주세요.</td></tr>';
        return;
      }
      data = r.j;
      draw();
    });
  }
  $('reload').addEventListener('click', load);
  $('f-go').addEventListener('click', load);
  ['f-stage', 'f-grade'].forEach(function (id) { $(id).addEventListener('change', load); });
  $('f-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') load(); });

  function draw() {
    var s = data.summary || {};
    var n = function (arr, k, v) { var f = (arr || []).find(function (x) { return x[k] === v; }); return f ? f.n : 0; };
    var open = n(s.byStage, 'stage', 'new') + n(s.byStage, 'stage', 'contacted');
    var ev = function (name) { var f = (s.events || []).find(function (x) { return x.name === name; }); return f ? f.n : 0; };
    var done = ev('check_done'), submit = ev('apply_submit'), lead = ev('check_lead') + ev('check_save');
    $('kpis').innerHTML =
      kpi(open, '처리 대기', '접수 + 회신함') +
      kpi(n(s.byGrade, 'grade', 'A'), 'A 우선순위', '최근 30일 · 48시간 내 회신') +
      kpi(submit, '신청 완료', '최근 30일') +
      kpi(done, '무료 진단 완료', '최근 30일') +
      kpi(lead, '결과 보관·리드', done ? Math.round(lead / done * 100) + '% 전환' : '최근 30일') +
      kpi((s.checks && s.checks.n) || 0, '결과 저장 건수', '최근 30일');

    var rows = (data.list || []).map(function (x) {
      return '<tr data-id="' + x.id + '">' +
        '<td><b style="font-size:12.5px;letter-spacing:.02em">' + esc(x.receipt) + '</b><br><span class="muted" style="font-size:12px">' + esc(String(x.created_at).slice(5, 16).replace('T', ' ')) + '</span></td>' +
        '<td><span class="g ' + esc(x.grade) + '">' + esc(x.grade) + '</span></td>' +
        '<td>' + esc(KIND[x.kind] || x.kind) + (x.index_slug ? '<br><span class="muted" style="font-size:12px">' + esc(INDEX[x.index_slug] || '') + '</span>' : '') + '</td>' +
        '<td>' + esc(x.name) + '<br><span class="muted" style="font-size:12px">' + esc(ROLE[x.role] || '') + '</span></td>' +
        '<td class="hide-m">' + esc(x.address || '') + (x.floor_area ? '<br><span class="muted" style="font-size:12px">' + esc(x.floor_area) + '</span>' : '') + '</td>' +
        '<td class="hide-m" style="font-size:13px">' + esc(x.phone || '') + '<br><span class="muted" style="font-size:12px">' + esc(x.email || '') + '</span></td>' +
        '<td><span class="st ' + esc(x.stage) + '">' + esc(STAGE[x.stage] || x.stage) + '</span>' + (x.case_no ? '<br><span class="muted" style="font-size:11.5px">' + esc(x.case_no) + '</span>' : '') + '</td>' +
        '</tr>';
    }).join('');
    $('rows').innerHTML = rows || '<tr><td colspan="7" class="muted">아직 신청이 없습니다.</td></tr>';
    $('count').textContent = (data.list || []).length + '건';
    $('rows').querySelectorAll('tr[data-id]').forEach(function (tr) {
      tr.addEventListener('click', function () { open_(parseInt(tr.getAttribute('data-id'), 10)); });
    });

    var evs = (s.events || []).filter(function (e) { return EVENT[e.name]; });
    $('events').innerHTML = evs.length
      ? evs.map(function (e) { return '<div class="ev"><span>' + esc(EVENT[e.name]) + '</span><b>' + e.n + '</b></div>'; }).join('')
      : '<p class="muted">아직 쌓인 계측이 없습니다. 방문이 생기면 여기에 단계별 숫자가 나타납니다.</p>';
  }
  function kpi(v, t, d) { return '<div class="kpi"><b>' + v + '</b><span>' + t + '</span><br><span style="font-size:11.5px">' + d + '</span></div>'; }

  /* 상세 */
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
      (x.mailed ? '' : '<div><b>알림</b><span style="color:var(--a)">알림 메일이 나가지 않았습니다 — 직접 회신해 주세요.</span></div>') +
      (x.message ? '<div><b>남긴 내용</b><span style="white-space:pre-wrap">' + esc(x.message) + '</span></div>' : '');
    $('d-stage').value = x.stage || 'new';
    $('d-grade-sel').value = x.grade || 'C';
    $('d-case').value = x.case_no || '';
    $('d-note').value = x.admin_note || '';
    $('d-msg').textContent = '';
    var subj = '[BLANK SPACE INDEX] ' + (KIND[x.kind] || '') + ' 신청 건 회신 (' + x.receipt + ')';
    var bodyTxt = x.name + '님, 안녕하세요. BLANK SPACE INDEX입니다.\n\n' +
      (KIND[x.kind] || '') + ' 신청(' + x.receipt + ')을 확인했습니다.\n\n';
    $('d-mail').href = x.email ? 'mailto:' + x.email + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(bodyTxt) : '#';
    $('d-mail').style.opacity = x.email ? 1 : .4;
    $('d-tel').href = x.phone ? 'tel:' + String(x.phone).replace(/[^0-9+]/g, '') : '#';
    $('d-tel').style.opacity = x.phone ? 1 : .4;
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
      if (r.j && r.j.ok) { $('d-msg').textContent = '저장했습니다.'; load(); }
      else if (r.j && r.j.fields) $('d-msg').textContent = '형식을 확인해 주세요 — ' + r.j.fields.join(', ') + ' (케이스번호는 GB-2026-005 형식)';
      else $('d-msg').textContent = '저장하지 못했습니다.';
    }).catch(function () { $('d-msg').textContent = '서버에 닿지 못했습니다.'; });
  });

  /* 이미 로그인된 상태면 바로 목록 */
  api('data').then(function (r) {
    if (r.j && r.j.ok) { $('login').classList.add('hide'); $('app').classList.remove('hide'); data = r.j; draw(); }
  }).catch(function () {});
})();
