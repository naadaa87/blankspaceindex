/* BLANK SPACE INDEX — B2B·제휴 접수
   신청 허브와 같은 대장(/api/apply)으로 들어간다. kind 는 b2b, 접수번호는 P 로 시작한다.
   서버가 막히면 같은 내용을 담은 메일 링크로 되돌아간다 — 쓴 내용이 사라지지 않는 것이 먼저다. */
(function () {
  'use strict';
  var form = document.getElementById('b2b-form');
  if (!form) return;

  var MAIL = 'spaceblank0100@gmail.com';
  var msg = document.getElementById('b2b-msg');
  var btn = document.getElementById('b2b-submit');
  var SEG = { fr: '프랜차이즈 · 출점 검토', broker: '중개 · 자산관리', public: '지자체 · 공공', etc: '그 밖의 제휴 논의' };
  var $ = function (n) { return form.elements[n]; };
  var store = (function () { try { return window.localStorage; } catch (_) { return null; } })();

  /* 절별 버튼에서 넘어오면 구분을 미리 골라 둔다 */
  function pick(seg) {
    if (!seg || !SEG[seg]) return;
    $('segment').value = seg;
  }
  document.querySelectorAll('[data-seg]').forEach(function (a) {
    a.addEventListener('click', function () {
      pick(a.getAttribute('data-seg'));
      setTimeout(function () { try { $('segment').focus({ preventScroll: true }); } catch (_) {} }, 420);
    });
  });
  (function () {
    var m = /[?&]seg=([a-z]+)/.exec(location.hash + location.search);
    if (m) pick(m[1]);
  })();

  function clientKey() {
    if (!store) return null;
    try {
      var k = store.getItem('bsi_b2b_key');
      if (!k) {
        var a = new Uint8Array(12); crypto.getRandomValues(a);
        k = Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        store.setItem('bsi_b2b_key', k);
      }
      return k;
    } catch (_) { return null; }
  }

  function gather() {
    var v = function (n) { return ($(n) && $(n).value || '').trim(); };
    var seg = v('segment');
    /* 기관명·규모·일정은 대장에 별도 칸이 없어 내용 맨 위에 이름표를 붙여 넣는다 */
    var head = [
      '구분: ' + (SEG[seg] || ''),
      '기관·회사명: ' + v('org'),
      v('scale') ? '규모: ' + v('scale') : '',
      v('when') ? '희망 일정: ' + v('when') : '',
    ].filter(Boolean).join('\n');
    return {
      kind: 'b2b',
      role: seg === 'broker' ? 'agent' : 'other',
      name: v('name'),
      email: v('email'),
      phone: v('phone'),
      reply_via: 'email',
      message: head + (v('message') ? '\n\n검토 배경:\n' + v('message') : ''),
      agree: $('agree').checked ? 'yes' : '',
      page: location.pathname,
      client_key: clientKey(),
      source: document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer.slice(0, 200) : '',
    };
  }

  function show(html, cls) {
    msg.innerHTML = '<div class="notice ' + (cls || '') + '" style="margin-top:20px">' + html + '</div>';
    msg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function mailFallback(o) {
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[BSI 제휴 문의] ' + (o.name || '')) +
      '&body=' + encodeURIComponent([o.message, '', '담당자: ' + o.name, '이메일: ' + o.email, '연락처: ' + o.phone].join('\n'));
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (form.elements.website && form.elements.website.value) return;
    var o = gather();

    var miss = [];
    if (!$('segment').value) miss.push('어느 자리이신지');
    if (!($('org').value || '').trim()) miss.push('기관·회사명');
    if (!o.name) miss.push('담당자 성함');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email)) miss.push('이메일');
    if (o.agree !== 'yes') miss.push('수집·이용 동의');
    if (miss.length) {
      show('<p>아래 항목을 확인해 주세요 — <b>' + miss.join(', ') + '</b></p>');
      return;
    }

    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '보내는 중…';

    fetch('/api/apply', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o),
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false }; });
    }).then(function (j) {
      if (j && j.ok) {
        form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
        show('<p><b>접수했습니다.</b> 접수번호는 <b style="letter-spacing:.04em">' + (j.receipt || '-') + '</b> 입니다.</p>' +
          '<p>접수 확인은 즉시, 담당자 회신은 영업일 1일 안에 드립니다. ' +
          '<a href="/status/">진행 상태 조회</a>에서 접수번호와 이메일로 지금 어느 단계인지 확인하실 수 있습니다.</p>', 'notice--ok');
        return;
      }
      throw new Error((j && j.error) || 'failed');
    }).catch(function (e) {
      show('<p>지금은 자동 접수가 되지 않았습니다. 쓰신 내용을 그대로 메일에 담아 두었으니 아래 버튼으로 보내 주시면 똑같이 접수됩니다.</p>' +
        '<p class="btn-row" style="margin-top:14px"><a class="btn btn--primary" href="' + mailFallback(o) + '">메일로 보내기</a></p>' +
        '<p class="muted">메일 앱이 열리지 않으면 ' + MAIL + ' 로 보내 주셔도 됩니다.</p>');
      console.warn('b2b', e);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = old;
    });
  });
})();
