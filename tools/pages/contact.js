/**
 * 문의 (/contact) — 6.10절
 * 서버 접수 폼. 용건을 고르면 그 갈래로 접수되고 접수번호가 바로 나온다.
 * 접수는 신청과 같은 대장(bsi_apply)으로 들어가 관리자 화면 한 곳에서 처리된다.
 */
const { SITE } = require('../data/site');

const TOPICS = [
  { id: 'service', chip: '일반', t: '서비스 · 진단 문의', d: '진단 선택이 어렵거나, 결과의 해석이 궁금하거나, 이용 중 막히는 것이 있을 때 — 상황을 두세 줄로 적어 주시면 됩니다.' },
  { id: 'b2b', chip: '제휴', green: true, t: 'B2B · 제휴 문의', d: '프랜차이즈 출점 검토, 중개·자산관리 협업, 지자체 용역 — 조직 단위의 논의는 이쪽으로 주세요. 규격과 제안서로 답합니다.' },
  { id: 'notify', chip: '알림', muted: true, t: '출시 알림 신청', d: '준비 중인 지수(현금흐름·시설·임차인·가치 범위)가 열리면 이메일로 한 번 알려 드립니다. 각 지수 상세 화면에서 바로 신청하셔도 됩니다.' },
  { id: 'dispute', chip: '이의', muted: true, t: '이의 · 정정 요청', d: '받으신 결과에 동의하기 어렵다면 발행 번호와 함께 보내 주세요. 근거를 열람하실 수 있고, 검토 결과와 정정 여부를 회신드립니다.' },
];

module.exports = (entry) => {
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">문의</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);">궁금한 것을<br>그대로 보내 주세요</h1>
      <p class="hero__sub" style="max-width:640px;">용건을 고르고 아래에 적어 주시면 바로 접수됩니다. 접수번호가 즉시 발급되고, 영업일 1일 안에 회신드립니다.</p>
    </div>
  </section>

  <section class="section section--alt">
    <div class="container">
      <div class="apply-grid">
        ${TOPICS.map((x) => `<div class="apply-card reveal" id="${x.id}">
          <div class="prod__head"><span class="chip${x.green ? ' chip--green' : x.muted ? ' chip--muted' : ''}">${x.chip}</span><h2 class="h2">${x.t}</h2></div>
          <p class="prod__desc">${x.d}</p>
          <button class="btn ${x.muted ? 'btn--ghost' : 'btn--primary'}" type="button" data-topic="${x.id}" data-kpi="문의 시작 · ${x.t}">이 용건으로 문의하기</button>
        </div>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="form">
    <div class="container container--narrow">
      <div class="section-head reveal">
        <p class="eyebrow">문의서</p>
        <h2 class="h1">무엇을 도와드릴까요</h2>
      </div>

      <form class="smfi-form reveal" id="contact-form" data-kpi="문의서" novalidate>
        <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
        <label class="fld"><span>용건 *</span>
          <select class="wiz__input" name="topic" required>
            <option value="">선택해 주세요</option>
            ${TOPICS.map((t) => `<option value="${t.id}">${t.t}</option>`).join('')}
          </select>
        </label>
        <label class="fld"><span>문의 내용 *</span>
          <textarea class="wiz__input" name="message" rows="6" required placeholder="상황을 두세 줄로 적어 주시면 충분합니다. 이의·정정 요청이시면 결과지의 발행 번호를 함께 적어 주세요."></textarea>
        </label>
        <label class="fld"><span>대상 공간 또는 회사·기관 <em>선택</em></span>
          <input class="wiz__input" type="text" name="address" placeholder="예) 서울 동대문구 장한로 25 / 또는 회사명">
        </label>
        <div class="qblock">
          <p class="qblock__t">연락받으실 방법</p>
          <div class="fld-row" style="margin-top:14px;">
            <label class="fld"><span>성함 *</span><input class="wiz__input" type="text" name="name" required autocomplete="name"></label>
            <label class="fld"><span>회신 수단 *</span>
              <select class="wiz__input" name="reply_via" required><option value="email">이메일</option><option value="phone">전화</option></select>
            </label>
          </div>
          <div class="fld-row">
            <label class="fld"><span>연락처 <em>선택</em></span><input class="wiz__input" type="tel" name="phone" placeholder="010-0000-0000" inputmode="tel" autocomplete="tel"></label>
            <label class="fld"><span>이메일 <em>선택</em></span><input class="wiz__input" type="email" name="email" placeholder="name@example.com" autocomplete="email"></label>
          </div>
          <label class="agree"><input type="checkbox" name="agree" value="yes" required>
            <span>접수와 회신을 위해 입력한 내용을 수집·이용하는 데 동의합니다. 보관 기간과 항목은 <a href="/legal/privacy/">개인정보 처리방침</a>에 적혀 있습니다. <b>(필수)</b></span></label>
        </div>
        <div class="wiz__foot">
          <button class="btn btn--primary" type="submit" id="contact-submit">문의 보내기</button>
          <span class="muted">접수번호가 바로 발급됩니다.</span>
        </div>
        <div id="contact-msg" role="status" aria-live="polite"></div>
      </form>

      <p class="muted reveal" style="margin-top:22px;">메일이 편하시면 ${SITE.email} 로 보내 주셔도 같습니다. 보내 주신 정보는 접수와 회신 목적으로만 사용합니다.</p>
      <div class="btn-row reveal"><a class="btn btn--ghost" href="/faq/">먼저 FAQ에서 찾아보기</a></div>
    </div>
  </section>`;

  return {
    path: entry.path, title: entry.title, description: entry.desc, body,
    bodyClass: 'page-contact',
    extraBody: '<script src="/assets/js/contact.js" defer></script>',
  };
};
