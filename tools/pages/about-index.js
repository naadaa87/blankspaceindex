const { INDEXES, BADGES, PICTOGRAMS } = require('../data/registry');
const { glyph } = require('../partials/twin');
const { assembly, loop } = require('../partials/figures');

const models=[
 ['SVDI','공실 원인','문의부터 계약까지, 어느 단계에서 멈췄을까?'],
 ['SMFI','수익화 적합성','이 공간에 어떤 업종이 잘 맞을까?'],
 ['SRVI','임대료 비교','월세와 무상 임대 기간을 함께 보면 어느 쪽이 유리할까?'],
 ['SCPI','인허가 확인','이곳에서 영업하려면 어떤 조건을 확인해야 할까?']
];
const miniCard = (ix) => {
  const preparing = ix.status === 'preparing';
  return `<a class="index-card${preparing ? ' index-card--preparing' : ''}" href="/index/${ix.slug}/">
      <div class="index-card__top">
        <span class="index-card__icon">${PICTOGRAMS[ix.pictogram]}</span>
        ${preparing ? '<span class="chip chip--muted">준비 중</span>' : '<span class="chip">이용 가능</span>'}
      </div>
      <div><h3 class="index-card__q">${ix.question}</h3>
      <p class="index-card__name">${ix.name}${ix.version ? ` <span class="code-tag">${ix.code} ${ix.version}</span>` : ''}</p></div>
      <div class="index-card__foot"><span class="badge badge--${ix.badge}">${BADGES[ix.badge].label}</span><span class="index-card__cta">상세 보기</span></div>
    </a>`;
};

module.exports = (entry) => {
  const body = `
  <!-- ① 시장 근거 -->
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">지수 체계 소개</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,46px);max-width:820px;">공간을 판단하는<br>여덟 가지 지수</h1>
      <p class="hero__sub" style="max-width:680px;">지금 이용할 수 있는 네 가지 진단과 준비 중인 지수를 소개합니다. 각 지수가 답하는 질문과 판단 기준을 확인해 보세요.</p>

    </div>
  </section>

  <!-- ③ 지수 지도와 연동 -->
  <section class="section">
    <div class="container">
      <div class="section-head reveal"><p class="eyebrow">이용 가능</p><h2 class="h1">네 가지 진단</h2>
      <p class="lead">공실 원인을 종합적으로 평가할 때는 수익화 적합성도 함께 살펴봅니다. <a class="model-jump" href="/#composition">3D로 계산해 보기 ↗</a></p></div>
      <div class="index-grid">
        ${models.map(([code,name,q],i)=>{const ix=INDEXES.find(v=>v.code===code);return `<a class="index-card bsi-ix" href="/index/${ix.slug}/"><div class="index-card__top"><span>${code} ${ix.version}</span>${glyph(i)}</div><h3>${name}</h3><p>${q}</p><strong>평가 기준 보기 <span aria-hidden="true">↗</span></strong></a>`}).join('')}
      </div>
      <h2 class="h1" style="margin:60px 0 28px">준비 중인 지수</h2>
      <div class="index-grid">
        ${INDEXES.filter(i=>i.status==='preparing').map(miniCard).join('')}
      </div>
      </div></section><section class="section"><div class="container"><div class="section-head reveal" style="margin-bottom:24px;">
        <p class="eyebrow">상황에서 출발하기</p>
        <h3 class="h2">상황별 추천 진단</h3>
      </div>
      <div class="sp-wrap reveal">
        <table class="table sp-table">
          <thead><tr><th>지금 상황</th><th style="width:22%;">먼저 볼 지수</th><th>그 이유</th><th style="width:12%;"></th></tr></thead>
          <tbody>
            ${[
              ['공실이 6개월을 넘겼다', '공실 수익화 평가 진단', '임대료를 조정하기 전에 문의와 방문 중 어디에서 이탈하는지 확인합니다.', '/index/vacancy/'],
              ['재계약 협상이 다가온다', '적정임대료 진단', '보증금과 무상 임대 기간을 월 단위로 환산해 재계약 조건을 비교합니다.', '/index/rent/'],
              ['계약·창업을 앞두고 있다', '업종 영업 허가신청 진단', '계약 전에 영업에 필요한 건물 용도와 설비 조건을 확인합니다.', '/index/business/'],
              ['용도 전환·직접 운영을 고민한다', '공실 수익화 평가 진단 · 본 평가', '14개 운영 모델의 적합도와 예상 손익을 비교합니다.', '/index/smfi/'],
              ['매입을 검토 중이다', '적합성 평가 + 적정임대료', '운영하려는 업종이 공간에 맞는지, 가정한 임대료로 손익이 맞는지 봅니다.', '/index/smfi/'],
              ['원격 결과에 확인 불가가 남았다', '현장 점검', '도면과 실제 치수가 일치하는지 현장에서 측정하고 사진으로 남깁니다.', '/products/onsite/'],
            ].map(([sit, ix, why, href]) => `<tr><th scope="row">${sit}</th><td><b>${ix}</b></td><td>${why}</td><td><a class="link-arrow" href="${href}" style="margin-top:0;">보기</a></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="grid-2 reveal" style="display:grid;grid-template-columns:minmax(0,6fr) minmax(0,6fr);gap:56px;align-items:center;margin-top:72px;">
        <div>
          <p class="eyebrow">지수는 서로를 돕습니다</p>
          <h3 class="h2">여러 지수를 함께 보는 이유</h3>
          <p class="lead" style="font-size:16.5px;">같은 공실이라도 임대료 부담이 문제일 때와 영업 허가가 어려울 때는 해결책이 달라집니다. 임대 조건, 인허가, 업종별 손익을 나란히 놓고 어떤 조건을 먼저 조정할지 판단합니다.</p>
        </div>
        <figure class="layer-figure">${assembly()}</figure>
      </div>
    </div>
  </section>

  <!-- ④ Standard·Pro와 3계층 -->
  <section class="section section--alt">
    <div class="container">
      <div class="section-head reveal"><p class="eyebrow">검토 범위</p><h2 class="h1">자료를 확인하는 세 단계</h2>
      <p class="lead">입력한 조건으로 계산할 수 있는 항목과 전문가 검토 또는 현장 확인이 필요한 항목을 구분합니다.</p></div>
      <div class="tier-grid reveal">
        ${[
          ['L1', '원격 자동', '입력한 조건과 지수별 기준을 바탕으로 예상 범위와 먼저 점검할 항목을 안내합니다.', '무료 진단 · Standard'],
          ['L2', '심층 분석', '평가자가 원자료를 확인한 뒤 비교 사례를 고릅니다. 임대료나 수요가 달라지면 결과가 얼마나 바뀌는지 분석합니다.', 'Pro · 본 평가'],
          ['L3', '현장 검증', '도면만으로 알기 어려운 출입 동선과 설비 상태를 현장에서 확인하고, 실측값과 사진을 리포트에 담습니다.', '현장 점검 결합'],
        ]
          .map(
            ([code, t, d, u]) => `<div class="tier"><span class="tier__code num">${code}</span><b>${t}</b><p>${d}</p><span class="chip chip--muted">${u}</span></div>`
          )
          .join('')}
      </div>
      <p class="muted reveal" style="margin-top:20px;">결과지에서 어디까지 확인했는지 살펴보세요.</p>
    </div>
  </section>

  <!-- ⑤ 순환과 통제 -->
  <section class="section">
    <div class="container">
      <div class="grid-2 reveal" style="display:grid;grid-template-columns:minmax(0,6fr) minmax(0,6fr);gap:56px;align-items:center;">
        <div>
          <p class="eyebrow">평가에서 실행까지</p>
          <h2 class="h1">진단으로 끝나지 않는 이유</h2>
          <p class="lead">블랭크는 공간을 기획하고 직접 운영합니다. 진단 이후에는 문의, 방문, 계약 건수가 어떻게 달라졌는지 살펴봅니다. 이 기록은 다음 평가의 기준을 검토할 때 쓰입니다.</p>
          <p class="lead" style="font-size:16px;">고객은 평가 근거를 열람할 수 있습니다. 이후 블랭크에 시공이나 운영을 맡기더라도 평가 결과는 달라지지 않습니다.</p>
          <a class="link-arrow" href="/company/">이해상충 통제 장치 자세히 보기</a>
        </div>
        <figure class="layer-figure">${loop()}</figure>
      </div>
    </div>
  </section>

  <!-- 분기 -->
  <section class="section section--alt final-cta section--tight">
    <div class="container">
      <div class="section-head section-head--center reveal">
        <h2 class="h1">어디서부터 시작할까요</h2>
        <p class="lead">내 공간의 상태가 궁금하면 3분 진단부터, 특정 질문이 있다면 해당 지수로 바로 가시면 됩니다.</p>
        <div class="btn-row">
          <a class="btn btn--primary btn--lg" href="/check/">3분 무료 진단 시작하기</a>
          <a class="btn btn--ghost btn--lg" href="/index/vacancy/">공실 수익화 평가 진단 보기</a>
        </div>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title,
    description: entry.desc,
    body,
    bodyClass: 'page-about-index',
  };
};
