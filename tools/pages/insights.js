/**
 * 자료실 허브 — 6.8절. 창간 5편으로 시작.
 */
const { ARTICLES } = require('../data/articles');
const SEO = require('../partials/seo');

module.exports = (entry) => {
  const body = `
  <section class="dhero">
    <div class="container">
      <p class="eyebrow">자료실</p>
      <h1 class="h-display" style="font-size:clamp(30px,3.8vw,44px);max-width:800px;">공간 인사이트</h1>
      <p class="hero__sub" style="max-width:680px;">매물 검토부터 임대료 협상, 공간 운영까지 현장에서 자주 만나는 질문을 다룹니다.</p>
    </div>
  </section>

  <section class="section section--alt">
    <div class="container">
      <div class="topic-filter" role="group" aria-label="주제별로 보기"><button type="button" aria-pressed="true" data-topic="">전체</button>${[...new Set(ARTICLES.map(a=>a.section))].map(t=>'<button type="button" aria-pressed="false" data-topic="'+t+'">'+t+'</button>').join('')}</div><span class="sr-only count-articles" aria-live="polite">${ARTICLES.length}편</span><div class="art-grid">
        ${ARTICLES.map(
          (a) => `<a class="art-card reveal" data-section="${a.section}" href="/insights/${a.slug}/">
          <span class="lbl" style="color:var(--teal);">${a.section || '자료실'}</span>
          <h2 class="h2">${a.title}</h2>
          <p>${a.summary}</p>
          <span class="art-card__meta"><span class="num">${a.date}</span><span>${a.read}</span><span class="index-card__cta">읽기</span></span>
        </a>`
        ).join('\n        ')}
      </div>

    </div>
  </section>`;

  const ldList = SEO.itemList(ARTICLES.map((a) => ({ path: `/insights/${a.slug}/`, title: a.title })), entry.path);
  const ldBc = SEO.breadcrumb([{ name: '홈', path: '/' }, { name: '자료실', path: '/insights/' }]);
  return {
    path: entry.path, title: entry.title, description: entry.desc, body,
    bodyClass: 'page-insights',
    extraHead: `${SEO.ld(ldList)}${SEO.ld(ldBc)}`,
  };
};
