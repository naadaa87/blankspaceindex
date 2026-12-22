/**
 * SMFI 예비 진단 — 실제 산식으로 계산되는 자가진단
 * 계산은 public/assets/js/smfi-engine.js, 데이터는 smfi-data.js가 맡는다.
 * 이 페이지는 셸만 제공하고, 화면 구성은 smfi-check.js가 그린다.
 */
const D = require('../../public/assets/js/smfi-data.js');

module.exports = (entry) => {
  const body = `
  <section class="check-page">
    <div class="container check-page__grid">
      <aside class="check-side">
        <p class="eyebrow">SMFI 2.1 · 예비 진단 r2</p>
        <h1 class="h1">어떤 운영 방식이<br>내 공간에 맞을까요?</h1>
        <p class="lead" style="font-size:16.5px;">권리와 용도부터 확인한 뒤 운영안별로 월 손익과 투자비 회수에 필요한 판매량을 비교합니다. 필수 조건이 확인되지 않으면 먼저 필요한 자료를 안내합니다.</p>
        <details class="mobile-guidance">
          <summary>진단 범위와 유의사항</summary>
          <ul><li><b>약 5분 · ${D.GATES.length + D.QUESTIONS.length}문항</b> <span>기본 정보 → 결격 확인 ${D.GATES.length}개 → 영역별 ${D.QUESTIONS.length}문항.</span></li><li><b>저장되지 않습니다</b> <span>응답은 서버로 전송되지 않고 계산은 브라우저 안에서 끝납니다.</span></li><li><b>상한 추정치입니다</b> <span>자가 응답은 증거등급 C입니다. 모델별 면적 계수의 단위가 검증될 때까지 두 가지 가정을 함께 표시합니다.</span></li></ul>
          <a href="/trust/revisions/#preview-r2">무료 진단 판정 기준 보기 →</a>
        </details>
        <ul class="check-rules">
          <li><b>약 5분 · ${D.GATES.length + D.QUESTIONS.length}문항</b><span>기본 정보 → 결격 확인 ${D.GATES.length}개 → 영역별 ${D.QUESTIONS.length}문항.</span></li>
          <li><b>저장되지 않습니다</b><span>응답은 서버로 전송되지 않고 계산은 브라우저 안에서 끝납니다.</span></li>
          <li><b>상한 추정치입니다</b><span>자가 응답은 증거등급 C입니다. 모델별 면적 계수의 단위가 검증될 때까지 두 가지 가정을 함께 표시합니다.</span></li>
        </ul>
        <div class="side-formula">
          <span class="lbl">종합점수 산식</span>
          <p class="formula">S<sub>j</sub> = 0.30·B + 0.45·M<sub>j</sub> + 0.25·E<sub>j</sub> − P<sub>j</sub></p>
          <small>B 공통 기반 · M 모델 적합 · E 경제성 · P 감점</small>
        </div>
        <a class="link-arrow" href="/trust/methodology/">계산 기준 전체 보기</a>
      </aside>
      <div class="wiz" id="smfi-app">
        <noscript><div class="notice"><p>이 진단은 브라우저에서 계산됩니다. 자바스크립트를 켠 뒤 이용해 주세요.</p></div></noscript>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title,
    description: entry.desc,
    body,
    bodyClass: 'page-check page-smfi-check',
    extraBody:
      '<script src="/assets/js/smfi-data.js" defer></script>' +
      '<script src="/assets/js/smfi-engine.js" defer></script>' +
      '<script src="/assets/js/smfi-check.js" defer></script>',
  };
};
