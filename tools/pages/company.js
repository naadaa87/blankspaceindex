/**
 * 운영사·신뢰 구조 — 6.7절
 * 평가하는 회사가 실행도 한다는 구조를 숨기지 않고 먼저 말한다.
 */
const { SITE } = require('../data/site');
const { photo, photoImg } = require('../partials/photo');
const { loop } = require('../partials/figures');

module.exports = (entry) => {
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">운영사 · 신뢰 구조</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);max-width:840px;">Blank Space Index를<br>만드는 사람들</h1>
      <p class="hero__sub" style="max-width:700px;">주식회사 블랭크는 2015년부터 상업 공간을 기획하고 시공·운영해 왔습니다. 현장에서 임대 조건과 운영 방식을 결정할 때 쓰던 기준을 여덟 가지 지수로 정리했습니다.</p>
      <div class="btn-row"><a class="btn btn--ghost" href="${SITE.corpSite}/" rel="noopener">블랭크 공식 홈페이지 보기</a><a class="btn btn--ghost" href="${SITE.companySite}" rel="noopener">공백 · vacancy.co.kr 보기</a><a class="btn btn--ghost" href="mailto:${SITE.email}">채용 · 일반 문의</a></div>
    </div>
  </section>

  <section class="section section--alt">
    <div class="container">
      <div class="grid-2 reveal" style="display:grid;grid-template-columns:minmax(0,6fr) minmax(0,6fr);gap:56px;align-items:center;">
        <div>
          <p class="eyebrow">평가 → 실행 → 데이터</p>
          <h2 class="h1">현장 경험이 평가 기준이 되기까지</h2>
          <p class="lead">340여 개 공간을 기획·개발·운영하며 얻은 경험을 진단 항목에 반영했습니다. 각 지수의 예측 정확도는 별도의 검증 절차를 거쳐 공개합니다.</p>
        </div>
        <figure class="layer-figure">${loop()}</figure>
      </div>
      <div class="ph-split reveal" style="margin-top:44px;">
        ${photo('plan-review-with-crew', { sizes: '(max-width: 820px) 100vw, 52vw', ratio: '4/3' })}
        <div>
          <p class="eyebrow">같은 팀이 이어서 합니다</p>
          <h3 class="h2" style="margin-top:6px;">판단한 사람이 현장에 갑니다</h3>
          <p class="p">진단서를 쓴 사람과 공사 범위를 정하는 사람이 다르면, 리포트의 '확인 필요'는 현장에서 사라집니다. 저희는 실측과 시공, 오픈과 운영을 같은 팀이 이어서 맡습니다. 그래서 판정이 틀리면 저희 손해로 돌아옵니다.</p>
          <p class="p">이 구조는 이해상충을 만듭니다. 숨기지 않고 아래에 적어 두었습니다.</p>
        </div>
      </div>
    </div>
  </section>


  <section class="section">
    <div class="container">
      <div class="section-head reveal"><p class="eyebrow">이해상충</p><h2 class="h1">먼저 인정할 것</h2></div>
      <div class="admit reveal">
        <p>평가를 수행하는 회사가 ‘적합’ 판정 이후의 구축·운영 사업까지 맡습니다. 판정이 후속 매출로 이어지는 구조 자체가 이해상충입니다. 진단비를 프로젝트 계약에서 공제하는 제도 역시 밖에서 보면 적합 판정을 낼수록 유리한 구조로 읽힐 수 있습니다.</p>
        <p>이 구조를 없앨 수는 없습니다. 평가와 실행을 같은 회사가 하기 때문에 진단이 실행 가능한 수준까지 구체적일 수 있고, 그게 이 서비스의 실질적인 강점이기도 합니다. <b>없앨 수 없는 이해상충은 부인할 것이 아니라 공개하고 통제해야 합니다.</b></p>
      </div>
      <div class="quote-bar reveal" style="margin-top:24px;"><span class="quote-bar__mark">“</span><p>‘부적합’을 자신 있게 말할 수 있는 회사만이 ‘적합’으로 신뢰받습니다. 판정 분포는 그 자신감을 증명하는 회계 장부입니다.<small>운영 원칙</small></p></div>
    </div>
  </section>
  <section class="section">
    <div class="container">
      <div class="section-head reveal"><p class="eyebrow">이해상충 통제</p><h2 class="h1">구조의 위험을 관리하는 다섯 장치</h2>
      <p class="lead">"적합 판정이 공사를 만들어 내는 것 아니냐"는 질문은 정당합니다. 답은 장치로 합니다.</p></div>
      <div class="tile-grid reveal">
        ${[
          ['판정 불변', '판정은 이후 수주 여부와 무관하게 바뀌지 않습니다. 부적합·보류에도 재평가 유인이나 환불 조건이 붙지 않습니다.'],
          ['산출과 해석의 분리', '점수를 산출하는 쪽과 판정을 해석·확정하는 쪽을 나누고, Pro·본 평가는 검토자 서명으로 발행됩니다.'],
          ['판정 분포의 공시', '적합 일변도의 분포는 그 자체가 경고 신호입니다. 분기 내부 집계를 거쳐, 표본 규모가 갖춰지면 대외 공개합니다.'],
          ['근거 열람권', '고객은 자신의 평가가 어떤 근거로 나왔는지 열람할 수 있습니다. 이의 접수와 정정 이력 공개가 이어집니다.'],
        ].map(([t, d]) => `<div class="tile"><h3>${t}</h3><p>${d}</p></div>`).join('')}
        <div class="tile" style="grid-column:1/-1;"><h3>공제의 정의</h3><p>프로젝트 계약 시의 진단비 공제는 판정에 대한 보상이 아니라 요금 제도이며, 이 정의가 약관에 명시됩니다. 진단이 정직해야 실행 의뢰가 온다 — 이것이 저희 사업이 성립하는 순서입니다.</p></div>
      </div>
      <div class="btn-row reveal"><a class="btn btn--ghost" href="/trust/governance/">거버넌스 자세히 보기</a><a class="btn btn--ghost" href="/works/">실행의 기록 보기</a></div>
    </div>
  </section>`;

  return { path: entry.path, title: entry.title, description: entry.desc, body, bodyClass: 'page-company' };
};
