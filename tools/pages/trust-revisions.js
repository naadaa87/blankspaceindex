/**
 * 개정 이력 — 지수 버전의 총괄 기록
 * 신용평가사의 방법론 변경 로그 관행을 따른다. versions.js 한 곳을 고치면
 * Model Card와 이 페이지가 함께 갱신된다.
 */
const { VERSIONS } = require('../data/versions');
const { INDEXES } = require('../data/registry');

module.exports = (entry) => {
  const open4 = INDEXES.filter((i) => i.status === 'available');
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">신뢰와 검증 · 개정 이력</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);max-width:800px;">산식이 바뀌면,<br>그 사실이 여기 남습니다</h1>
      <p class="hero__sub" style="max-width:680px;">판정 경계값과 산출 규칙의 조정은 근거와 함께 버전으로 기록됩니다. 이미 발행된 결과지는 발행 당시의 버전을 따르며, 개정으로 소급 변경되지 않습니다.</p>
    </div>
  </section>
  <section class="section section--tight" id="preview-r2">
    <div class="container container--narrow">
      <p class="eyebrow">2026.12.23 · 무료 도구 개정 r2</p>
      <h2 class="h2">계산을 멈추는 조건과 예비 결과의 범위</h2>
      <p class="lead">이번 개정은 무료 도구와 요약본에 적용됩니다. 기존 정식 보고서와 지수의 대분류 가중치는 유지합니다.</p>
      <div class="notice">
        <p><b>공실</b>　최근 30일 동안 같은 팀이 다음 단계에 도달한 비율을 계산합니다. 직전 단계가 0이거나 누락되면 비율을 표시하지 않습니다.</p>
        <p><b>수익화</b>　기본 산식은 공통 30%, 모델 45%, 경제성 25%에서 감점을 뺍니다. 월 판매 한도와 판매량은 각각 정수로 반올림합니다. 필수 조건 미확인 시 점수를 보류합니다. 모델 계수의 면적 단위를 검토 중이므로 ㎡ 기준과 평 기준을 함께 비교하고, 어느 쪽이든 손실이나 목표 회수액 부족이 있으면 경제성을 재검토합니다.</p>
        <p><b>임대료</b>　무상 기간과 보증금을 반영한 월 유효임대료와 관리비를 포함한 점유비를 구분합니다. 시장 적정성은 무료 계산에서 판정하지 않습니다.</p>
        <p><b>인허가</b>　관할 기관에 확인할 순서와 질문을 정리합니다. 허가 가능 여부는 확정하지 않습니다.</p>
      </div>
    </div>
  </section>
  <section class="section section--alt">
    <div class="container" style="max-width:900px;">
      ${open4.map((ix) => `
      <div class="rev-block reveal">
        <h2 class="h2">${ix.name} <span class="code-tag">${ix.code}</span></h2>
        <ol class="rev-list">
          ${VERSIONS[ix.slug].map(([v, note], i) => `<li class="${i === 0 ? 'is-current' : ''}"><span class="rev-list__v num">${v}</span><div><p>${note}</p>${i === 0 ? '<span class="chip chip--green">현행</span>' : ''}</div></li>`).join('')}
        </ol>
      </div>`).join('')}
      <div class="tier-grid reveal" style="margin-top:12px;">
        ${[
          ['사전 고지', '이용에 영향을 주는 개정은 시행 전에 이 페이지와 공지로 알립니다.'],
          ['근거의 기록', '무엇을, 왜 바꿨는지의 요지를 버전마다 남깁니다. 보정 근거는 검증 현황과 연결됩니다.'],
          ['불소급 원칙', '발행된 결과지는 발행 시점의 버전 규칙을 따릅니다. 개정이 기존 판정을 바꾸지 않습니다.'],
        ].map(([t, d]) => `<div class="tier"><b>${t}</b><p>${d}</p></div>`).join('')}
      </div>
      <div class="btn-row reveal"><a class="btn btn--ghost" href="/trust/model-cards/">Model Card에서 버전별 규격 보기</a><a class="btn btn--ghost" href="/trust/validation/">검증 현황 보기</a></div>
    </div>
  </section>`;

  return {
    path: entry.path, title: entry.title, description: entry.desc, body,
    bodyClass: 'page-revisions',
    docMeta: { id: 'BSI-DOC-RV', date: '2026-08' },
  };
};
