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
        <h1 class="h1">계약 전에<br>걸릴 곳을 먼저</h1>
        <p class="lead" style="font-size:16.5px;">용도와 정화조, 주차, 소방, 학교 주변 제한 — 계약서에 도장을 찍은 뒤에 알게 되는 관문들을 지금 훑어 봅니다. 모르는 항목은 모르는 대로 두셔도 됩니다.</p>
        <ul class="check-rules">
          <li><b>통과를 남발하지 않습니다</b><span>확정할 수 없는 값은 통과로 처리하지 않고 확인 필요로 남깁니다. 안 되는 것을 된다고 말하지 않는 쪽이 먼저입니다.</span></li>
          <li><b>저장되지 않습니다</b><span>입력값은 서버로 전송되지 않고 판정은 브라우저 안에서 끝납니다.</span></li>
          <li><b>질문 문장까지 드립니다</b><span>관할에 그대로 물어보실 문장을 관문마다 만들어 드립니다. 복사해서 민원 창구에 넣으시면 됩니다.</span></li>
        </ul>
        <div class="side-formula">
          <span class="lbl">판정 네 단계</span>
          <p class="formula" style="font-size:15px;">CLEAR · CONDITIONAL · UNVERIFIED · BLOCK</p>
          <small>공부 기준 통과 · 조건 충족 시 가능 · 확인 필요 · 결격</small>
        </div>
        <a class="link-arrow" href="/index/business/">업종 영업 허가신청 진단 전체 보기</a>
      </aside>
      <div id="gate-app" class="calc-host" aria-live="polite">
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
