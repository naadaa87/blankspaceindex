/**
 * 영업 허가 관문 간이 확인 (/index/business/check/)
 *
 * 공부(公簿)로 확인 가능한 관문만 돌리고, 확정할 수 없는 것은 '확인 필요'로 남긴다.
 * 위음성 0 — 안 되는 것을 된다고 말하지 않는 것이 이 지수의 제1 원칙이다.
 * 계산은 public/assets/js/gate-check.js 가 맡고 이 페이지는 셸만 제공한다.
 */
module.exports = (entry) => {
  const body = `
  <section class="check-page">
    <div class="container check-page__grid">
      <aside class="check-side">
        <p class="eyebrow">SCPI 1.1 · 간이 확인</p>
        <h1 class="h1">계약 전 확인할<br>여덟 가지 조건</h1>
        <p class="lead" style="font-size:16.5px;">영업할 업종과 건물 조건을 입력하면 먼저 확인할 사항과 필요한 서류, 관할 부서에 물어볼 질문을 정리합니다.</p>
        <details class="mobile-guidance">
          <summary>진단 범위와 유의사항</summary>
          <ul><li><b>미확인 조건 구분</b> <span>자가 응답과 참고 기준만 대조합니다. 실제 허가 여부는 관할 기관에서 확인하세요.</span></li><li><b>브라우저 안에서 확인</b> <span>입력값은 서버로 전송되지 않고 판정은 브라우저 안에서 끝납니다.</span></li><li><b>문의용 질문과 점검표</b> <span>질문을 복사하거나 한 장짜리 점검표를 출력해 현장과 민원 창구에서 활용하세요.</span></li></ul>
          <a href="/trust/revisions/#preview-r2">무료 진단 판정 기준 보기 →</a>
        </details>
        <ul class="check-rules">
          <li><b>미확인 조건 구분</b><span>자가 응답과 참고 기준만 대조합니다. 실제 허가 여부는 관할 기관에서 확인하세요.</span></li>
          <li><b>브라우저 안에서 확인</b><span>입력값은 서버로 전송되지 않고 판정은 브라우저 안에서 끝납니다.</span></li>
          <li><b>문의용 질문과 점검표</b><span>질문을 복사하거나 한 장짜리 점검표를 출력해 현장과 민원 창구에서 활용하세요.</span></li>
        </ul>
        <div class="side-formula">
          <span class="lbl">무료 점검의 세 가지 표시</span>
          <p class="formula" style="font-size:15px;">우선 확인 · 추가 확인 · 특이 표기 없음</p>
          <small>특이 표기가 없다는 응답만으로 해당 호실의 영업 가능 여부를 확정할 수 없습니다.</small>
        </div>
        <a class="link-arrow" href="/index/business/">업종 영업 허가신청 진단 전체 보기</a>
      </aside>
      <div id="gate-app" class="calc-host">
        <noscript><div class="notice"><p>이 확인은 브라우저에서 계산됩니다. 자바스크립트를 켠 뒤 이용해 주세요. 관문 여덟 개의 설명은 <a href="/index/business/">업종 영업 허가신청 진단</a> 페이지에 적어 두었습니다.</p></div></noscript>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title,
    description: entry.desc,
    body,
    bodyClass: 'page-check page-gate-check',
    extraBody: '<script src="/assets/js/gate-check.js" defer></script>',
  };
};
