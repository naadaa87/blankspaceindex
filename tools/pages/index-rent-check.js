/**
 * 적정임대료 간이 체험 (/index/rent/check/)
 *
 * 보증금·렌트프리·관리비를 반영한 유효임대료 환산을 브라우저 안에서 계산한다.
 * 시장 범위 비교는 하지 않는다 — 계약 사례와 벤치마크가 필요한 정식 진단의 영역이다.
 * 계산은 public/assets/js/rent-check.js 가 맡고 이 페이지는 셸만 제공한다.
 */
module.exports = (entry) => {
  const body = `
  <section class="check-page">
    <div class="container check-page__grid">
      <aside class="check-side">
        <p class="eyebrow">SRVI 2.1 · 간이 체험</p>
        <h1 class="h1">월세와 무상 기간을<br>같은 기준으로</h1>
        <p class="lead" style="font-size:16.5px;">매달 주고받는 월세와 계약 전체의 점유비를 구분해 계산합니다. 월세를 낮출지, 무상 기간을 늘릴지 비교해 보세요.</p>
        <details class="mobile-guidance">
          <summary>진단 범위와 유의사항</summary>
          <ul><li><b>변경 즉시 재계산</b> <span>보증금과 연 전환율, 계약 개월 수를 실제 조건에 맞추세요.</span></li><li><b>브라우저 안에서 계산</b> <span>입력 금액을 서버에 전송하거나 저장하지 않습니다. 결과는 한 장으로 출력할 수 있습니다.</span></li><li><b>시장 적정성은 별도 검토</b> <span>실제 계약 사례를 대조하기 전에는 적정 가격 범위를 표시하지 않습니다.</span></li></ul>
          <a href="/trust/revisions/#preview-r2">무료 진단 판정 기준 보기 →</a>
        </details>
        <ul class="check-rules">
          <li><b>변경 즉시 재계산</b><span>보증금과 연 전환율, 계약 개월 수를 실제 조건에 맞추세요.</span></li>
          <li><b>브라우저 안에서 계산</b><span>입력 금액을 서버에 전송하거나 저장하지 않습니다. 결과는 한 장으로 출력할 수 있습니다.</span></li>
          <li><b>시장 적정성은 별도 검토</b><span>실제 계약 사례를 대조하기 전에는 적정 가격 범위를 표시하지 않습니다.</span></li>
        </ul>
        <div class="side-formula">
          <span class="lbl">유효임대료 환산</span>
          <p class="formula">ENR = R + (D·r ÷ 12) − (R·F ÷ T)</p>
          <small>R 명목 월 임대료 · D 보증금 · r 연 전환율 ÷ 100 · F 렌트프리 개월 · T 계약 개월</small>
        </div>
        <a class="link-arrow" href="/index/rent/">적정임대료 진단 전체 보기</a>
      </aside>
      <div id="rent-app" class="calc-host">
        <noscript><div class="notice"><p>이 계산은 브라우저에서 이루어집니다. 자바스크립트를 켠 뒤 이용해 주세요. 환산식은 왼쪽에 적어 두었습니다.</p></div></noscript>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title,
    description: entry.desc,
    body,
    bodyClass: 'page-check page-rent-check',
    extraBody: '<script src="/assets/js/rent-check.js" defer></script>',
  };
};
