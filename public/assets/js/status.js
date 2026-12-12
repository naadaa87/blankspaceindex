/* BLANK SPACE INDEX — 진행 상태 조회
   접수번호와 이메일이 함께 맞아야 열린다. 응답에는 단계와 접수일, 케이스번호까지만 담긴다. */
(function () {
  'use strict';
  var form = document.getElementById('status-form');
  if (!form) return;
  var msg = document.getElementById('status-msg');
  var btn = document.getElementById('status-submit');

  function show(html, cls) {
    msg.innerHTML = '<div class="notice ' + (cls || '') + '" style="margin-top:24px">' + html + '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function steps(j) {
    if (!j.step) return '';
    return '<ol class="status-steps">' + j.steps.map(function (s, i) {
      var state = i + 1 < j.step ? 'is-done' : i + 1 === j.step ? 'is-now' : '';
      return '<li class="' + state + '"><span>' + esc(s.label) + '</span></li>';
    }).join('') + '</ol>';
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var no = (form.elements.no.value || '').trim().toUpperCase().replace(/\s/g, '');
    var email = (form.elements.email.value || '').trim();

    if (!/^[A-Z]-\d{6}-[A-Z0-9]{4}$/.test(no)) {
      show('<p>접수번호 형식을 확인해 주세요. <b>A-261212-MC7G</b> 처럼 영문 한 글자, 날짜 여섯 자리, 영문·숫자 네 자리입니다.</p>');
      form.elements.no.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      show('<p>접수하실 때 적으신 이메일 주소를 넣어 주세요.</p>');
      form.elements.email.focus();
      return;
    }

    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '확인하는 중…';

    fetch('/api/status?no=' + encodeURIComponent(no) + '&email=' + encodeURIComponent(email), {
      headers: { Accept: 'application/json' },
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false }; }).then(function (j) { return { s: r.status, j: j }; });
    }).then(function (res) {
      var j = res.j;
      if (j && j.ok) {
        show('<p class="lbl">' + esc(j.receipt) + ' · ' + esc(j.created_at) + ' 접수</p>' +
          '<p style="font-size:19px;font-weight:700;margin-top:6px;">' + esc(j.kind) +
          (j.index ? ' · ' + esc(j.index) : '') + ' — ' + esc(j.stage_label) + '</p>' +
          steps(j) +
          '<p style="margin-top:14px;">' + esc(j.stage_note) + '</p>' +
          (j.case_no ? '<p style="margin-top:10px;">케이스번호 <b>' + esc(j.case_no) + '</b> 로 공실개발 프로세스에 올라가 있습니다.</p>' : '') +
          '<p class="muted" style="margin-top:14px;">단계는 담당자가 바꿉니다. 표시가 실제와 다르다면 알려 주세요.</p>', 'notice--ok');
        return;
      }
      if (res.s === 404) {
        show('<p>맞는 신청을 찾지 못했습니다. 접수번호와 이메일이 <b>둘 다</b> 접수하실 때와 같아야 합니다.</p>' +
          '<p class="muted" style="margin-top:10px;">회사 메일로 접수하고 개인 메일로 조회하시는 경우가 가장 흔합니다. 접수 확인 메일을 받으신 주소를 넣어 보세요.</p>');
        return;
      }
      if (res.s === 503) {
        show('<p>지금은 조회 기능이 동작하지 않습니다. 접수는 정상으로 남아 있으니 메일로 문의해 주시면 바로 확인해 드립니다.</p>');
        return;
      }
      throw new Error('http_' + res.s);
    }).catch(function (e) {
      show('<p>조회 중 문제가 있었습니다. 잠시 뒤 다시 시도해 주세요.</p>');
      console.warn('status', e);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = old;
    });
  });
})();
