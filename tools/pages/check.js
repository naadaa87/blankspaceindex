/** 무료 방향 진단. 응답은 보관에 동의하고 버튼을 누른 경우에만 전송한다. */
module.exports = (entry) => {
  const body = `
  <section class="check-page">
    <div class="container check-page__grid">
      <aside class="check-side">
        <p class="eyebrow">3분 무료 진단</p>
        <h1 class="h1">이 공간에서<br>무엇부터 확인할까요?</h1>
        <p class="lead">여섯 가지 답으로 지금 확인할 문제와 다음에 할 일을 정리해 드립니다.</p>
        <details class="mobile-guidance">
          <summary>진단 범위와 유의사항</summary>
          <ul><li><b>공간과 상황 선택</b> <span>공실, 임대 중, 창업, 매매 중에서 고르세요.</span></li><li><b>조건 확인</b> <span>아직 모르는 내용은 그대로 남겨도 됩니다.</span></li><li><b>우선순위와 근거 확인</b> <span>결과를 한 장으로 인쇄하거나 PDF로 저장하세요.</span></li></ul>
          <a href="/trust/revisions/#preview-r2">무료 진단 판정 기준 보기 →</a>
        </details>
        <ol class="check-rules" aria-label="진단 단계">
          <li data-vac-step="1"><b>공간과 상황 선택</b><span>공실, 임대 중, 창업, 매매 중에서 고르세요.</span></li>
          <li data-vac-step="2"><b>조건 확인</b><span>아직 모르는 내용은 그대로 남겨도 됩니다.</span></li>
          <li data-vac-step="3"><b>우선순위와 근거 확인</b><span>결과를 한 장으로 인쇄하거나 PDF로 저장하세요.</span></li>
        </ol>
        <p class="muted">회원가입 없이 진행합니다. 보관에 동의하고 결과 받기를 누른 경우에만 답변을 전송합니다.</p>
      </aside>
      <div class="wiz" id="check-app" aria-live="polite">
        <noscript><div class="notice"><p>자바스크립트를 켜고 다시 열어 주세요. <a href="/contact/">문의 페이지</a>에서도 상담을 요청하실 수 있습니다.</p></div></noscript>
      </div>
    </div>
  </section>`;
  return {
    path: entry.path,
    title: entry.title,
    description: '공실, 재계약, 계약·창업, 매매 상황에 따라 먼저 확인할 조건을 정리합니다. 임대 기록이 있으면 단계별 전환율을 확인하고 한 장으로 출력하세요.',
    body,
    bodyClass: 'page-check page-vacancy-check',
    extraBody: '<script src="/assets/js/check.js" defer></script>',
  };
};
