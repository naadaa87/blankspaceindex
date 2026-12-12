/**
 * 신청서 (/apply)
 *
 * 서버 접수가 원칙이고, 서버가 아직 설정되지 않았거나 통신이 막히면
 * 같은 내용을 담은 메일 링크로 되돌아간다. 쓴 내용이 사라지지 않는 것이 가장 중요하다.
 * 입력값은 브라우저에만 임시로 담아 두어 새로고침해도 날아가지 않게 한다.
 */
(function () {
  'use strict';
  var form = document.getElementById('apply-form');
  if (!form) return;

  var MAIL = 'spaceblank0100@gmail.com';
  var DRAFT = 'bsi_apply_draft';
  var msg = document.getElementById('apply-msg');
  var hint = document.getElementById('apply-hint');
  var btn = document.getElementById('apply-submit');
  var fldIndex = document.getElementById('fld-index');
  var fldSpace = document.getElementById('fld-space');

  var KIND = { pro: '전문가 진단', smfi: 'SMFI 본 평가', onsite: '현장 점검', consult: '상담' };
  var $ = function (n) { return form.elements[n]; };
  var store = (function () { try { return window.localStorage; } catch (_) { return null; } })();

  function track(e, extra) {
    try {
      var b = JSON.stringify(Object.assign({ e: e, p: location.pathname }, extra || {}));
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([b], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', body: b, keepalive: true });
    } catch (_) { /* 계측 실패는 신청에 영향을 주지 않는다 */ }
  }

  /* 유형에 따라 필요한 칸만 보인다 */
  function sync() {
    var k = $('kind').value;
    if (fldIndex) fldIndex.hidden = k !== 'pro';
    if (fldSpace) fldSpace.hidden = k === 'consult';
    var addr = $('address');
    if (addr) addr.required = k && k !== 'consult';
    var idx = $('index_slug');
    if (idx) idx.required = k === 'pro';
    if (hint) hint.textContent = k ? KIND[k] + '으로 접수됩니다. 접수번호가 바로 발급됩니다.' : '접수번호가 바로 발급됩니다.';
  }
  $('kind').addEventListener('change', function () { sync(); save(); });

  /* 카드의 '이 유형으로 신청하기' */
  document.querySelectorAll('[data-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      $('kind').value = b.getAttribute('data-pick');
      sync(); save();
      track('apply_open', { i: b.getAttribute('data-pick') });
      document.getElementById('form').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { try { $('role').focus({ preventScroll: true }); } catch (_) {} }, 420);
    });
  });

  /* 쓰던 내용 보관 — 새로고침·실수로 나가도 남는다 (이 브라우저 안에만) */
  function save() {
    if (!store) return;
    try {
      var o = {};
      ['kind', 'index_slug', 'tier', 'role', 'address', 'floor_area', 'vacancy_months', 'goal', 'urgency', 'message', 'name', 'reply_via', 'phone', 'email']
        .forEach(function (n) { if ($(n)) o[n] = $(n).value; });
      store.setItem(DRAFT, JSON.stringify(o));
    } catch (_) {}
  }
  function restore() {
    if (!store) return;
    try {
      var o = JSON.parse(store.getItem(DRAFT) || 'null');
      if (!o) return;
      Object.keys(o).forEach(function (n) { if ($(n) && o[n]) $(n).value = o[n]; });
    } catch (_) {}
  }
  form.addEventListener('input', save);

  /* 주소에 ?kind= / ?index= 가 붙어 들어오면 미리 골라 둔다 */
  var qs = new URLSearchParams(location.search);
  restore();
  if (KIND[qs.get('kind')]) $('kind').value = qs.get('kind');
  if (qs.get('index') && $('index_slug')) { $('kind').value = 'pro'; $('index_slug').value = qs.get('index'); }
  if (!$('kind').value && location.hash) {
    var h = location.hash.slice(1);
    if (KIND[h]) $('kind').value = h;
  }
  sync();

  function clientKey() {
    if (!store) return null;
    try {
      var k = store.getItem('bsi_apply_key');
      if (!k) {
        var a = new Uint8Array(12); crypto.getRandomValues(a);
        k = Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        store.setItem('bsi_apply_key', k);
      }
      return k;
    } catch (_) { return null; }
  }

  function data() {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === 'website') return;
      if (el.type === 'checkbox') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    o.source = document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer.slice(0, 200) : '';
    o.page = location.pathname + location.search;
    o.client_key = clientKey();
    try { var c = store && store.getItem('bsi_check_code'); if (c) o.check_code = c; } catch (_) {}
    return o;
  }

  function mailFallback(o) {
    var L = ['신청 유형: ' + (KIND[o.kind] || ''), '구분: ' + (o.role || ''), '대상 공간: ' + (o.address || ''),
      '층·면적: ' + (o.floor_area || ''), '공실 기간: ' + (o.vacancy_months || ''),
      '원하시는 것: ' + (o.goal || ''), '시급함: ' + (o.urgency || ''), '',
      '성함: ' + (o.name || ''), '연락처: ' + (o.phone || ''), '이메일: ' + (o.email || ''),
      '회신 수단: ' + (o.reply_via === 'phone' ? '전화' : '이메일'), '', '내용:', o.message || ''];
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[BSI 신청] ' + (KIND[o.kind] || '') + ' · ' + (o.name || '')) +
      '&body=' + encodeURIComponent(L.join('\n'));
  }

  var LABEL = {
    kind: '신청 유형', index_slug: '진단 종류', role: '어떤 입장이신지', address: '대상 공간 주소',
    name: '성함', email: '이메일', phone: '연락처', agree: '수집·이용 동의',
  };

  function show(html, cls) {
    msg.innerHTML = '<div class="notice ' + (cls || '') + '" style="margin-top:20px">' + html + '</div>';
    msg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var o = data();

    // 화면에서 먼저 거른다 — 서버까지 갔다 오지 않아도 되는 것들
    var miss = [];
    if (!o.kind) miss.push('kind');
    if (!o.role) miss.push('role');
    if (o.kind === 'pro' && !o.index_slug) miss.push('index_slug');
    if (o.kind && o.kind !== 'consult' && !o.address) miss.push('address');
    if (!o.name) miss.push('name');
    if (o.reply_via === 'phone' ? String(o.phone || '').replace(/\D/g, '').length < 9 : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email || ''))
      miss.push(o.reply_via === 'phone' ? 'phone' : 'email');
    if (o.agree !== 'yes') miss.push('agree');
    if (miss.length) {
      show('<p>아래 항목을 확인해 주세요 — <b>' + miss.map(function (m) { return LABEL[m] || m; }).join(', ') + '</b></p>');
      var first = form.elements[miss[0]];
      if (first && first.focus) first.focus();
      return;
    }

    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '보내는 중…';

    fetch('/api/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(o),
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'bad_response' }; }).then(function (j) { return { status: r.status, j: j }; });
    }).then(function (res) {
      if (res.j && res.j.ok) {
        track('apply_submit', { i: o.kind });
        try { if (store) store.removeItem(DRAFT); } catch (_) {}
        form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
        show('<p><b>접수했습니다.</b> 접수번호는 <b style="letter-spacing:.04em">' + (res.j.receipt || '-') + '</b> 입니다.</p>' +
          '<p>담당자 회신은 영업일 1일 안에 드립니다. ' + (res.j.confirmed ? '방금 입력하신 이메일로 접수 확인 메일도 보내 드렸습니다. ' : '') +
          '접수번호는 문의하실 때 알려 주시면 빠르게 찾을 수 있습니다.</p>' +
          '<p><a href="/status/">진행 상태 조회</a>에서 접수번호와 이메일을 함께 넣으시면 지금 어느 단계인지 보실 수 있습니다.</p>' +
          '<p class="muted">접수번호만으로는 열람되지 않습니다 — 접수할 때 적으신 이메일이 함께 맞아야 합니다.</p>', 'notice--ok');
        return;
      }
      if (res.j && res.j.error === 'validation' && res.j.fields) {
        show('<p>아래 항목을 확인해 주세요 — <b>' +
          res.j.fields.map(function (f) { return LABEL[f] || f; }).join(', ') + '</b></p>');
        return;
      }
      throw new Error((res.j && res.j.error) || 'http_' + res.status);
    }).catch(function (e) {
      // 서버가 아직 준비되지 않았거나 통신이 막혔다 — 쓴 내용을 그대로 메일로 넘긴다
      track('apply_fail', { i: o.kind });
      var href = mailFallback(o);
      show('<p>지금은 자동 접수가 되지 않았습니다. 쓰신 내용을 그대로 메일에 담아 두었으니 아래 버튼으로 보내 주시면 똑같이 접수됩니다.</p>' +
        '<p class="btn-row" style="margin-top:14px"><a class="btn btn--primary" href="' + href + '">메일로 신청 보내기</a></p>' +
        '<p class="muted">메일 앱이 열리지 않으면 ' + MAIL + ' 로 보내 주셔도 됩니다. 입력하신 내용은 이 브라우저에 남아 있으니 잠시 뒤 다시 시도하셔도 됩니다.</p>');
      console.warn('apply', e);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = old;
    });
  });
})();
