/**
 * 신청 허브 (/apply) — 제작지시서 7.3절
 *
 * 네 갈래(전문가 진단 · 본 평가 · 현장 점검 · 상담)를 한 폼으로 받는다.
 * 접수는 서버(/api/apply)로 가고, 접수번호가 바로 뜬다.
 * 서버 설정이 아직 없거나 통신이 막히면 같은 내용을 담은 메일 링크로 되돌아간다 — 신청이 사라지지 않게.
 */
const { SITE } = require('../data/site');
const { INDEXES } = require('../data/registry');
const { PRICING, label } = require('../data/pricing');

const KINDS = [
  {
    id: 'pro', chip: 'Standard · Pro', t: '전문가 진단 신청', code: '지수 선택형',
    d: '공실 수익화 · 적정임대료 · 업종 영업 허가신청 중에서 고릅니다. Standard는 즉시형, Pro는 자료 검증과 검토자 서명이 들어갑니다.',
    docs: ['원하는 지수와 단계', 'Pro 희망 시 — 임대차계약서·관리비 내역 등 보유 자료', '의뢰 목적 한 줄'],
  },
  {
    id: 'smfi', chip: '본 평가', t: 'SMFI 본 평가 신청', code: 'SMFI 2.1',
    d: '이 공간으로 무엇을 해야 하는가 — 5단계 파이프라인 전체를 수행하는 케이스형 평가입니다. 범위 확인 후 견적으로 진행합니다.',
    docs: ['공간 개요(층·면적·현재 상태)', '검토 배경(전환 검토 / 매입 검토 / 장기 공실)', '희망 납기'],
  },
  {
    id: 'onsite', chip: '현장', t: '현장 점검 사전 신청', code: 'P5',
    d: '7개 영역 약 100개 항목의 실측·촬영. 수도권부터 순차 수행합니다. 신청을 남겨 주시면 권역이 열리는 순서대로 연락드립니다.',
    docs: ['점검 범위(점포 / 층 / 건물 전체)', '목표 업종(있는 경우)', '출입 조건(열쇠 보관처 · 임차인 점유 여부)'],
  },
  {
    id: 'consult', chip: '상담', t: '상담 신청', code: 'B2B 포함',
    d: '무엇부터 해야 할지 모르겠을 때, 또는 프랜차이즈·중개·지자체의 제휴 논의가 필요할 때 — 상황을 먼저 들려주세요.',
    docs: ['상담 주제(진단 선택 / 실행 전환 / B2B·제휴)', '상황 요약 두세 줄'],
  },
];

const sel = (name, label, opts, req) => `
  <label class="fld">
    <span>${label}${req ? '' : ' <em>선택</em>'}</span>
    <select class="wiz__input" name="${name}"${req ? ' required' : ''}>
      <option value="">선택해 주세요</option>
      ${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}
    </select>
  </label>`;

const txt = (name, label, ph, req, type = 'text') => `
  <label class="fld">
    <span>${label}${req ? '' : ' <em>선택</em>'}</span>
    <input class="wiz__input" type="${type}" name="${name}" placeholder="${ph}"${req ? ' required' : ''}${type === 'tel' ? ' inputmode="tel"' : ''} autocomplete="${
  name === 'name' ? 'name' : name === 'email' ? 'email' : name === 'phone' ? 'tel' : 'off'}">
  </label>`;

module.exports = (entry) => {
  const live = INDEXES.filter((i) => i.status === 'available' && i.listed !== false);
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">신청 허브</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);">무엇을 진행할지<br>여기서 고르시면 됩니다</h1>
      <p class="hero__sub" style="max-width:680px;">네 갈래 중 하나를 골라 아래에서 바로 신청하시면 됩니다. 접수번호가 즉시 발급되고 접수 확인 메일이 바로 나갑니다. 담당자 회신은 <b>영업일 1일 안에</b> 드리고, 자료가 갖춰지면 영업일 3일 안에 1차 검토 방향을 회신드립니다.</p>
    </div>
  </section>

  <section class="section section--alt">
    <div class="container">
      <div class="apply-grid">
        ${KINDS.map((x) => `<div class="apply-card reveal" id="${x.id}">
          <div class="prod__head"><span class="chip">${x.chip}</span><h2 class="h2">${x.t}</h2><span class="code-tag">${x.code}</span></div>
          <p class="prod__desc">${x.d}</p>
          <div class="apply-docs"><span class="lbl">신청 시 알려 주시면 좋은 것</span><ul>${x.docs.map((d) => `<li>${d}</li>`).join('')}</ul></div>
          <button class="btn btn--primary" type="button" data-pick="${x.id}" data-kpi="신청 시작 · ${x.t}">이 유형으로 신청하기</button>
        </div>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="form">
    <div class="container container--narrow">
      <div class="section-head reveal">
        <p class="eyebrow">신청서</p>
        <h2 class="h1">신청 내용을 알려 주세요</h2>
        <p class="lead">별표가 없는 칸은 비워 두셔도 됩니다. 모르는 항목은 모르는 대로 두셔도 접수됩니다 — 그만큼 확인할 범위가 넓어질 뿐입니다.</p>
      </div>

      <form class="smfi-form reveal" id="apply-form" data-kpi="진단 신청서" novalidate>
        <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">

        ${sel('kind', '신청 유형 *', KINDS.map((k) => [k.id, k.t]), true)}

        <div id="fld-index" hidden>
          ${sel('index_slug', '어느 진단을 원하시나요 *', live.map((i) => [i.slug, i.name]), false)}
          ${sel('tier', '단계', [['standard', `Standard · 셀프 진단 (${label(PRICING.standard.vacancy).main})`], ['pro', 'Pro · 전문가 진단']], false)}
        </div>

        ${sel('role', '어떤 입장이신가요 *', [['owner', '임대인·소유자'], ['agent', '중개·관리'], ['tenant', '임차인·창업 준비'], ['other', '그 밖']], true)}

        <div id="fld-space">
          ${txt('address', '대상 공간 주소 *', '예) 서울 동대문구 장한로 25', false)}
          <div class="fld-row">
            ${txt('floor_area', '층 · 면적', '예) 2층 165㎡', false)}
            ${txt('vacancy_months', '공실 기간', '예) 8개월', false)}
          </div>
          ${sel('goal', '무엇을 원하시나요', [['lease', '임차인을 빨리 들이고 싶다'], ['convert', '용도·업종을 바꿔 보고 싶다'], ['monetize', '직접 운영해 수익을 내고 싶다'], ['sell', '매각을 준비한다'], ['check', '지금 조건이 맞는지 확인하고 싶다']], false)}
          ${sel('urgency', '언제까지 결정하셔야 하나요', [['now', '지금 당장'], ['soon', '한두 달 안'], ['later', '아직 검토 단계']], false)}
        </div>

        <label class="fld">
          <span>더 알려 주실 내용 <em>선택</em></span>
          <textarea class="wiz__input" name="message" rows="5" placeholder="지금까지 해 보신 일, 걸리는 점, 희망 일정 등 — 두세 줄이면 충분합니다."></textarea>
        </label>

        <div class="qblock">
          <p class="qblock__t">연락받으실 방법</p>
          <div class="fld-row" style="margin-top:14px;">
            ${txt('name', '성함 *', '', true)}
            ${sel('reply_via', '회신 수단 *', [['email', '이메일'], ['phone', '전화']], true)}
          </div>
          <div class="fld-row">
            ${txt('phone', '연락처', '010-0000-0000', false, 'tel')}
            ${txt('email', '이메일', 'name@example.com', false, 'email')}
          </div>
          <label class="agree"><input type="checkbox" name="agree" value="yes" required>
            <span>접수와 회신을 위해 입력한 내용을 수집·이용하는 데 동의합니다. 보관 기간과 항목은 <a href="/legal/privacy/">개인정보 처리방침</a>에 적혀 있습니다. <b>(필수)</b></span></label>
          <label class="agree"><input type="checkbox" name="marketing" value="yes">
            <span>새 지수 출시와 자료실 소식을 이메일로 받겠습니다. <em>(선택 · 언제든 해지)</em></span></label>
        </div>

        <div class="wiz__foot">
          <button class="btn btn--primary" type="submit" id="apply-submit">신청서 보내기</button>
          <span class="muted" id="apply-hint">접수번호가 바로 발급됩니다.</span>
        </div>
        <div id="apply-msg" role="status" aria-live="polite"></div>
      </form>
    </div>
  </section>

  <section class="section section--alt">
    <div class="container">
      <div class="section-head reveal"><p class="eyebrow">접수 후에는</p><h2 class="h1">진행은 이 순서로 갑니다</h2>
      <p class="lead">접수하시면 아래 순서대로 진행 상황을 알려 드립니다. 각 단계에서 무엇이 필요한지는 그때 함께 안내합니다.</p></div>
      <ol class="flow-bar reveal">
        ${['접수', '확인 연락', '자료 확인', '평가 중', '검토 중', '발행'].map((s, i) => `<li${i === 0 ? ' class="is-on"' : ''}><i class="num">${i + 1}</i>${s}</li>`).join('')}
      </ol>
      <div class="grid-2 reveal" style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:36px;">
        <div class="tile"><h3>견적과 납기</h3><p>표준 범위는 확인 즉시 견적을 드리고, 건물 단위·복수 호실은 영업일 1일 안에 안내합니다. 납기는 상품 기준 영업일 3~10일이며, 자료 제출이 늦어지는 기간은 납기에서 제외됩니다.</p></div>
        <div class="tile"><h3>공제</h3><p>Standard 결제액은 같은 지수의 Pro 전환 시 전액 공제되고, 유료 진단 비용은 이후 실행 프로젝트 계약 시 ${PRICING.credit.toProject} 공제됩니다. 공제 예정액은 견적서에 적어 드립니다.</p></div>
      </div>
      <div class="notice reveal" style="margin-top:26px;">
        <p>결제는 지금 받지 않습니다. 범위와 견적을 서면으로 확인하신 뒤 진행 여부를 정하시면 됩니다. 온라인 결제는 통신판매업 신고와 전자결제 심사를 마치는 대로 이 화면에서 열립니다.</p>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path, title: entry.title, description: entry.desc, body,
    bodyClass: 'page-apply',
    extraBody: '<script src="/assets/js/apply.js" defer></script>',
  };
};
