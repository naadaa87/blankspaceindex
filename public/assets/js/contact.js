/**
 * 문의서 (/contact)
 * 신청서와 같은 대장으로 들어간다 (kind=consult). 서버가 막히면 메일 링크로 되돌아간다.
 */
(function () {
  'use strict';
  var form = document.getElementById('contact-form');
  if (!form) return;

  var MAIL = 'spaceblank0100@gmail.com';
  var TOPIC = { service: '서비스·진단 문의', b2b: 'B2B·제휴 문의', notify: '출시 알림 신청', dispute: '이의·정정 요청' };
  var msg = document.getElementById('contact-msg');
  var btn = document.getElementById('contact-submit');
  var $ = function (n) { return form.elements[n]; };

  document.querySelectorAll('[data-topic]').forEach(function (b) {
    b.addEventListener('click', function () {
      $('topic').value = b.getAttribute('data-topic');
      document.getElementById('form').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { try { $('message').focus({ preventScroll: true }); } catch (_) {} }, 420);
    });
  });

  var qs = new URLSearchParams(location.search);
  if (TOPIC[qs.get('topic')]) $('topic').value = qs.get('topic');
  else if (TOPIC[location.hash.slice(1)]) $('topic').value = location.hash.slice(1);

  function show(html, cls) {
    msg.innerHTML = '<div class="notice ' + (cls || '') + '" style="margin-top:20px">' + html + '</div>';
    msg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var topic = $('topic').value, message = $('message').value.trim(), name = $('name').value.trim();
    var via = $('reply_via').value, email = $('email').value.trim(), phone = $('phone').value.trim();
    var miss = [];
    if (!topic) miss.push('용건');
    if (!message) miss.push('문의 내용');
    if (!name) miss.push('성함');
    if (via === 'phone' ? phone.replace(/\D/g, '').length < 9 : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) miss.push(via === 'phone' ? '연락처' : '이메일');
    if (!$('agree').checked) miss.push('수집·이용 동의');
    if (miss.length) { show('<p>아래 항목을 확인해 주세요 — <b>' + miss.join(', ') + '</b></p>'); return; }

    var payload = {
      kind: 'consult', role: 'other', name: name, reply_via: via, email: email, phone: phone,
      address: $('address').value.trim(),
      message: '[' + (TOPIC[topic] || topic) + ']\n' + message,
      agree: 'yes', source: document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer.slice(0, 200) : '',
      page: location.pathname + location.search,
    };

    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '보내는 중…';
    fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'fail');
        form.querySelectorAll('input, select, textarea, button').forEach(function (el) { el.disabled = true; });
        show('<p><b>접수했습니다.</b> 접수번호는 <b style="letter-spacing:.04em">' + (j.receipt || '-') + '</b> 입니다.</p>' +
          '<p>영업일 1일 안에 회신드립니다.' + (j.confirmed ? ' 입력하신 이메일로 접수 확인도 보내 드렸습니다.' : '') + '</p>', 'notice--ok');
      })
      .catch(function () {
        var href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[' + (TOPIC[topic] || '문의') + '] ' + name) +
          '&body=' + encodeURIComponent([message, '', '성함: ' + name, '연락처: ' + phone, '이메일: ' + email].join('\n'));
        show('<p>지금은 자동 접수가 되지 않았습니다. 쓰신 내용을 메일에 담아 두었으니 아래 버튼으로 보내 주시면 똑같이 접수됩니다.</p>' +
          '<p class="btn-row" style="margin-top:14px"><a class="btn btn--primary" href="' + href + '">메일로 문의 보내기</a></p>');
      })
      .then(function () { btn.disabled = false; btn.textContent = old; });
  });
})();
