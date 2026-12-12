/**
 * 진행 상태 조회 (/status/) — 마이페이지 최소판
 *
 * 계정을 만들지 않고도 내 신청이 어느 단계인지 본다.
 * 접수번호 하나만으로는 열리지 않는다 — 접수할 때 적은 이메일이 함께 맞아야 한다.
 */
const { SITE } = require('../data/site');

module.exports = (entry) => {
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">진행 상태</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);">내 신청이<br>지금 어느 단계인지</h1>
      <p class="hero__sub" style="max-width:680px;">접수번호와 접수하실 때 적으신 이메일을 함께 넣어 주세요. 두 가지가 맞아야 열립니다 — 번호만으로는 열람되지 않습니다.</p>
    </div>
  </section>

  <section class="section">
    <div class="container container--narrow">
      <form class="smfi-form reveal" id="status-form" novalidate>
        <div class="fld-row">
          <label class="fld"><span>접수번호 *</span>
            <input class="wiz__input" type="text" name="no" placeholder="예) A-261212-MC7G" required autocomplete="off" spellcheck="false"></label>
          <label class="fld"><span>접수 시 적으신 이메일 *</span>
            <input class="wiz__input" type="email" name="email" placeholder="name@example.com" required autocomplete="email"></label>
        </div>
        <div class="wiz__foot">
          <button class="btn btn--primary" type="submit" id="status-submit">진행 상태 확인</button>
          <span class="muted">접수 확인 메일에 접수번호가 적혀 있습니다.</span>
        </div>
        <div id="status-msg" role="status" aria-live="polite"></div>
      </form>

      <div class="notice" style="margin-top:40px;">
        <p><b>접수번호를 잃어버리셨다면</b> — 접수하실 때 쓰신 이메일로 <a href="mailto:${SITE.email}">${SITE.email}</a> 에 보내 주시면 찾아 드립니다. 성함과 대략의 접수 시기를 함께 적어 주시면 빠릅니다.</p>
        <p style="margin-top:12px;">결과지의 진위를 확인하시려면 <a href="/verify/">리포트 진위 확인</a>을, 새로 신청하시려면 <a href="/apply/">신청 허브</a>를 이용해 주세요.</p>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title,
    description: entry.desc,
    body,
    bodyClass: 'page-status',
    extraBody: '<script src="/assets/js/status.js" defer></script>',
  };
};
