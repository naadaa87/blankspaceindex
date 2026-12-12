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
        <h1 class="h1">명목이 아니라<br>실제로 얼마인지</h1>
        <p class="lead" style="font-size:16.5px;">보증금과 렌트프리, 관리비까지 넣으면 이 조건의 유효임대료가 나옵니다. 재계약이나 신규 계약에서 무엇을 내주든 같은 금액이 되는 조합도 함께 보여 드립니다.</p>
        <ul class="check-rules">
          <li><b>입력하는 즉시 계산됩니다</b><span>문항을 넘길 필요 없이 숫자를 바꾸면 결과가 따라옵니다.</span></li>
          <li><b>저장되지 않습니다</b><span>입력값은 서버로 전송되지 않고 계산은 브라우저 안에서 끝납니다.</span></li>
          <li><b>시장 범위는 보지 않습니다</b><span>지금 조건이 시장의 어디에 있는지는 계약 사례와 벤치마크가 필요합니다. 여기서는 환산만 합니다.</span></li>
        </ul>
        <div class="side-formula">
          <span class="lbl">유효임대료 환산</span>
          <p class="formula">ENR = R + (D·r ÷ 12) − (R·F ÷ T)</p>
          <small>R 명목 월 임대료 · D 보증금 · r 연 전환율 · F 렌트프리 개월 · T 계약 개월</small>
        </div>
        <a class="link-arrow" href="/index/rent/">적정임대료 진단 전체 보기</a>
      </aside>
      <div id="rent-app" class="calc-host" aria-live="polite">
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
