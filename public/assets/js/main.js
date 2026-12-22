/* BLANK SPACE INDEX — 공통 인터랙션
   원칙: 상태 변화의 이해를 돕는 최소한만. 장식 스크립트는 두지 않는다. */
(function () {
  'use strict';

  /* ---------- 계측 ----------
     쿠키를 쓰지 않습니다. 방문 구분은 탭이 열려 있는 동안만 남는 임시 번호로 하고,
     보내는 것은 화면 경로·유입 도메인·화면 폭까지입니다.
     검색어, 주소의 물음표 뒤, 이름·연락처는 보내지 않습니다. */
  var SID = (function () {
    try {
      var k = sessionStorage.getItem('bsi_sid');
      if (!k) {
        var a = new Uint8Array(8);
        crypto.getRandomValues(a);
        k = Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        sessionStorage.setItem('bsi_sid', k);
      }
      return k;
    } catch (_) { return null; }
  })();

  function send(payload) {
    try {
      var body = JSON.stringify(payload);
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
    } catch (_) { /* 계측 실패는 화면에 영향을 주지 않는다 */ }
  }
  // 다른 화면 스크립트(진단·신청서)도 같은 통로를 씁니다
  window.bsiTrack = function (name, extra) {
    send(Object.assign({ e: name, s: SID, p: location.pathname }, extra || {}));
  };

  (function pageview() {
    if (navigator.webdriver) return;
    var first = 0;
    try {
      if (!localStorage.getItem('bsi_seen')) { first = 1; localStorage.setItem('bsi_seen', '1'); }
    } catch (_) {}
    send({
      e: 'pv', s: SID, p: location.pathname,
      r: (function () { try { return new URL(document.referrer).origin; } catch (_) { return ''; } })(), w: window.innerWidth || 0, f: first,
    });
    // 어느 갈래의 글을 읽는지까지만 따로 센다
    var path = location.pathname;
    if (/^\/insights\/.+/.test(path)) window.bsiTrack('insight_view');
    else if (/^\/trust\//.test(path)) window.bsiTrack('trust_view');
    else if (/^\/support\//.test(path)) window.bsiTrack('support_view');
  })();

  /* 모바일 메뉴 */
  var burger = document.querySelector('.nav-burger');
  var menu = document.getElementById('mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      burger.setAttribute('aria-label', open ? '메뉴 열기' : '메뉴 닫기');
      menu.hidden = open;
      menu.classList.toggle('is-open', !open);
      document.body.style.overflow = open ? '' : 'hidden';
    });
    /* 그룹 아코디언 */
    menu.querySelectorAll('.mobile-menu__group').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        var sub = btn.nextElementSibling;
        if (sub) sub.hidden = open;
      });
    });
    /* 링크 이동 시 메뉴 닫기 */
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        burger.setAttribute('aria-expanded', 'false');
        menu.hidden = true;
        menu.classList.remove('is-open');
        document.body.style.overflow = '';
      }
    });
  }

  /* 데스크톱 드롭다운 — 터치·키보드 대응: 링크는 이동, 첫 탭에서는 하위 열림 */
  document.querySelectorAll('.nav__item').forEach(function (item) {
    var link = item.querySelector('.nav__link');
    if (!link) return;
    link.addEventListener('touchend', function (e) {
      if (!item.classList.contains('is-open')) {
        e.preventDefault();
        document.querySelectorAll('.nav__item.is-open').forEach(function (o) { o.classList.remove('is-open'); });
        item.classList.add('is-open');
      }
    }, { passive: false });
  });

  /* 연도 자동화 */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* 배지 설명 — 클릭 시 단계 설명 레이어 (4.3절) */
  var BADGE_DESC = {
    expert: 'Expert-designed · 전문가 설계 — 10년의 실행 경험과 공인 방법론으로 설계되었으며, 실제 사례 보정을 앞둔 단계입니다.',
    pilot: 'Pilot-calibrated · 파일럿 보정 — 파일럿 표본으로 1차 보정을 마친 단계입니다.',
    backtested: 'Backtested · 실증 검증 — 홀드아웃 검증을 통과해 성능 요약을 공개하는 단계입니다.'
  };
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.badge[data-badge]');
    if (!b) { closePop(); return; }
    e.preventDefault();
    if (pop && pop._for === b) { closePop(); return; }
    closePop();
    pop = document.createElement('div');
    pop._for = b;
    pop.className = 'badge-pop';
    pop.setAttribute('role', 'note');
    pop.textContent = BADGE_DESC[b.getAttribute('data-badge')] || '';
    document.body.appendChild(pop);
    var r = b.getBoundingClientRect();
    pop.style.cssText = 'position:fixed;z-index:120;max-width:300px;background:#20262A;color:#F2F5F4;font-size:13px;line-height:1.6;padding:12px 14px;border-radius:6px;box-shadow:0 10px 32px rgba(29,35,39,.28);';
    var top = r.bottom + 8;
    var left = Math.min(Math.max(12, r.left), window.innerWidth - 312);
    pop.style.top = top + 'px';
    pop.style.left = left + 'px';
  });
  window.addEventListener('scroll', closePop, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
  /* 섹션 리빌 — 미세한 등장 모션 (reduced-motion 시 CSS에서 즉시 표시) */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 4 * 60, 180) + 'ms';
      io.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* FAQ 검색 필터 — 질문·답변 텍스트 매칭, 빈 카테고리는 함께 숨김 */
  var faqQ = document.getElementById('faq-q');
  if (faqQ) {
    var cats = [].slice.call(document.querySelectorAll('.faq-cat'));
    var items = [].slice.call(document.querySelectorAll('.faq-cat details'));
    var count = document.getElementById('faq-count');
    var total = items.length;
    faqQ.addEventListener('input', function () {
      var q = faqQ.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (d) {
        var hit = !q || d.textContent.toLowerCase().indexOf(q) !== -1;
        d.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      cats.forEach(function (c) {
        var any = [].slice.call(c.querySelectorAll('details')).some(function (d) { return d.style.display !== 'none'; });
        c.style.display = any ? '' : 'none';
      });
      if (count) count.textContent = q ? shown + ' / ' + total + '문' : '';
    });
  }

  /* 진위 확인 폼 — 온라인 조회는 정식 오픈과 함께. 지금은 정중한 안내로 응답 */
  var vf = document.querySelector('[data-verify]');
  if (vf) {
    vf.addEventListener('submit', function (e) {
      e.preventDefault();
      var no = (vf.no.value || '').trim().toUpperCase();
      var note = document.querySelector('[data-verify-note]');
      note.classList.add('is-active');
      if (!no) { note.textContent = '발행 번호를 입력해 주세요.'; return; }
      if (!/^BSI-[A-Z]{3,5}-\d{4}-\d{4}$/.test(no)) {
        note.textContent = '발행 번호 형식이 다릅니다. 예시 형식(BSI-SRVI-2609-0184)을 확인해 주세요. 형식이 다른 문서를 받으셨다면 위·변조 가능성이 있으니 이메일로 문서 사진과 함께 알려 주세요.';
        return;
      }
      note.textContent = '조회하는 중…';
      fetch('/api/verify?no=' + encodeURIComponent(no)).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'fail');
        if (!j.found) {
          note.textContent = '그 번호로 발행된 문서가 확인되지 않습니다. 번호를 다시 확인해 주시고, 번호가 맞는데도 조회되지 않으면 위·변조 가능성이 있으니 아래 창구로 알려 주세요.';
          return;
        }
        if (j.revoked) {
          note.textContent = '이 번호로 발행된 문서가 있으나 정정·회수되었습니다(' + j.issued_at + ' 발행). 최신본은 발행 대상자에게 다시 전달되었으니 원본 보유자에게 확인해 주세요.';
          return;
        }
        note.textContent = '확인되었습니다 — ' + (j.index_name || j.index_code || '') +
          (j.tier ? ' · ' + j.tier : '') + ' · ' + j.issued_at + ' 발행' + (j.engine ? ' (' + j.engine + ')' : '') +
          '. 결과의 내용은 발행 대상자의 동의 없이 공개되지 않습니다.';
      }).catch(function () {
        note.textContent = '지금은 온라인 조회가 되지 않습니다. 아래 이메일 대조 창구로 보내 주시면 영업일 1일 안에 발행 사실을 회신드립니다.';
      });
    });
  }
  /* 준비 중 지수 — 출시 알림 신청 */
  document.querySelectorAll('[data-notify]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('[data-notify-msg]');
      var btn = f.querySelector('button[type=submit]');
      var email = (f.email.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = '이메일 주소를 다시 확인해 주세요.'; f.email.focus(); return; }
      if (!f.agree.checked) { msg.textContent = '보관 동의를 체크해 주세요.'; return; }
      btn.disabled = true; msg.textContent = '신청하는 중…';
      fetch('/api/notify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, index_slug: f.getAttribute('data-notify'), agree: 'yes', website: f.website.value }),
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error('fail');
        f.innerHTML = '<p class="prep-msg">신청되었습니다. 출시되면 ' + email.replace(/(^.).*(@.*$)/, '$1***$2') + ' 로 한 번 알려 드립니다.</p>';
      }).catch(function () {
        btn.disabled = false;
        msg.innerHTML = '지금은 신청이 되지 않았습니다. <a href="/contact/">문의 페이지</a>에서 지수 이름과 함께 남겨 주시면 같은 안내를 드립니다.';
      });
    });
  });
})();
