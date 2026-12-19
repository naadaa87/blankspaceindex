/**
 * 사이트 검색 — 글·지수·문서를 한 입력창에서 찾는다.
 * 색인은 빌드가 /search-index.json 으로 내보내고, 검색은 브라우저에서만 돈다.
 * 검색어는 서버로 가지 않는다(주소의 ?q= 도 계측에서 제외된다).
 */
const { SITE } = require('../data/site');

module.exports = (entry) => {
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebSite',
    name: 'BLANK SPACE INDEX', url: SITE.origin,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: SITE.origin + '/search/?q={search_term_string}' },
      'query-input': 'required name=search_term_string',
    },
  };
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">사이트 검색</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);">찾는 말을<br>그대로 넣어 보세요</h1>
      <p class="hero__sub" style="max-width:680px;">글 제목과 요약, 지수 설명, 용어, 지원제도 이름까지 한 번에 찾습니다. 검색어는 서버로 보내지 않고 브라우저 안에서만 처리합니다.</p>
    </div>
  </section>
  <section class="section">
    <div class="container" style="max-width:860px;">
      <form class="srch" id="srch" role="search" autocomplete="off">
        <label class="sr-only" for="q">검색어</label>
        <input class="srch__in" type="search" id="q" name="q" placeholder="예: 렌트프리, 정화조, 공실률, 착한임대인" aria-describedby="srch-hint">
        <button class="btn btn--primary" type="submit">검색</button>
      </form>
      <p class="srch__hint" id="srch-hint">두 글자부터 찾습니다. 띄어쓴 말은 모두 들어간 것만 보여 줍니다.</p>
      <div class="srch__chips" id="srch-chips">
        <span class="srch__chips-l">자주 찾는 말</span>
        <button type="button" class="chip" data-q="렌트프리">렌트프리</button>
        <button type="button" class="chip" data-q="유효임대료">유효임대료</button>
        <button type="button" class="chip" data-q="정화조">정화조</button>
        <button type="button" class="chip" data-q="공실률">공실률</button>
        <button type="button" class="chip" data-q="원상복구">원상복구</button>
        <button type="button" class="chip" data-q="지원금">지원금</button>
        <button type="button" class="chip" data-q="용도변경">용도변경</button>
      </div>
      <div id="srch-out" class="srch__out" aria-live="polite"></div>
    </div>
  </section>
  <section class="section section--alt">
    <div class="container" style="max-width:860px;">
      <h2 class="h2">찾는 것이 없다면</h2>
      <p class="p">자료실에는 글이 계속 올라옵니다. 지금 궁금한 것이 글로 없다면 바로 물어보셔도 됩니다.</p>
      <p class="btn-row"><a class="btn btn--primary" href="/apply/?kind=consult">상담 신청</a><a class="btn btn--ghost" href="/insights/">자료실 전체 보기</a><a class="btn btn--ghost" href="/glossary/">용어집</a></p>
    </div>
  </section>`;
  return {
    ...entry, body,
    crumbs: [{ title: '홈', path: '/' }, { title: '사이트 검색', path: '/search/' }],
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
    extraBody: `<script src="/assets/js/search.js" defer></script>`,
  };
};
