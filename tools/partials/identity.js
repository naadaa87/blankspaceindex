/* Shared brand, primary navigation and site map */
const { SITE, NOTICES } = require('../data/site');
const { INDEXES } = require('../data/registry');
const symbol = `<path fill="#51dcff" fill-rule="evenodd" d="M1 9.5 20 0l19 9.5L20 19ZM12.5 9.5 20 13.25l7.5-3.75L20 5.75Z"/>
<path fill="#6553ff" d="M1 12.5 9 16.5v12L18.5 33.25v7L1 31.5Z"/>
<path fill="#55eaff" d="M21.5 21.25 39 12.5v7L21.5 28.25Z"/>
<path fill="#4284ff" d="M21.5 31.25 39 22.5v9L21.5 40.25Z"/>
<path fill="#4284ff" d="M12 18 18.5 21.25v7L12 25Z"/>`;
const mark=`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="41" viewBox="0 0 40 41" aria-hidden="true">${symbol}</svg>`;
const brand=`<a class="bsi-brand" href="/" aria-label="Blank Space Index 홈">${mark}<span>Blank Space Index</span></a>`;
const links=[
  ['평가 지수','/#diagnosis', [['공실 원인 진단','/check/'],['수익화 적합성','/index/smfi/check/'],['임대료 비교','/index/rent/check/'],['인허가 확인','/index/business/check/'],['3D 지수 시뮬레이션','/#composition'],['전체 지수 안내','/about-index/']]],
  ['진단 리포트','/samples/', [['샘플 리포트','/samples/'],['임대료 리포트 열람','/samples/rent/'],['진단 상품과 가격','/products/'],['현장 점검','/products/onsite/'],['종합 심층 진단','/products/deep/'],['진행 상태 조회','/status/'],['리포트 진위 확인','/verify/']]],
  ['인사이트','/insights/', [['공간 인사이트','/insights/'],['공간 운영 사례','/works/'],['지원사업 안내','/support/'],['공간 용어집','/glossary/'],['자주 묻는 질문','/faq/']]],
  ['기업·제휴','/b2b/', [['제휴 안내','/b2b/'],['프랜차이즈','/b2b/#franchise'],['중개·자산관리','/b2b/#broker'],['지자체·공공','/b2b/#public'],['제휴 문의','/b2b/#inquiry']]],
  ['BSI 소개','/company/', [['운영사 소개','/company/'],['지수 체계','/about-index/'],['평가 원칙','/trust/'],['계산 방법','/trust/methodology/'],['검증 현황','/trust/validation/'],['데이터 출처','/trust/data/'],['개정 이력','/trust/revisions/'],['문의하기','/contact/']]]
];
const groupLinks=arr=>arr.map(([title,url])=>`<a href="${url}">${title}</a>`).join('');
function header(current) {
  const active=links.find(([,url,sub])=>url===current||sub.some(s=>s[1]===current))?.[0] ||
    (current.startsWith('/index/')?'평가 지수':current.startsWith('/trust/')?'BSI 소개':current.startsWith('/insights/')?'인사이트':null);
  return `<header class="site-header">
  <div class="site-header__inner">
    ${brand}
    <nav class="nav" aria-label="주 메뉴">${links.map(([title,url,sub])=>`<div class="nav__item"><a class="nav__link${title===active?' is-active':''}" href="${url}">${title}</a><div class="nav-sub">${groupLinks(sub)}</div></div>`).join('')}</nav>
    <div class="bsi-actions">
      <a href="/search/" class="bsi-search" aria-label="사이트 검색"><svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.6" cy="10.6" r="7.45"/><path d="m16 16 5.1 5.1"/></svg></a>
      <a class="bsi-contact" href="/apply/" data-kpi="전문가 상담">전문가 상담</a>
      <button class="nav-burger" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="메뉴 열기"><span></span><span></span><span></span></button>
    </div>
  </div>
  <div class="mobile-menu" id="mobile-menu" hidden>
    ${links.map(([title,url,sub])=>`<button class="mobile-menu__group" type="button" aria-expanded="false">${title} <span class="caret"></span></button><div class="mobile-menu__sub" hidden>${groupLinks(sub)}</div>`).join('')}
    <a href="/apply/" class="btn btn--primary mobile-menu__cta">전문가 상담</a>
  </div>
</header>`;
}
const footer=()=>`<footer class="bsi-end">
  <div class="bsi-wrap">
    <div class="bsi-map">
      <div>${brand}<p>주식회사 블랭크 &nbsp;·&nbsp; 대표 최시준</p><a href="mailto:${SITE.email}">${SITE.email}</a><a href="tel:${SITE.tel}">${SITE.tel}</a></div>
      <div><b>무료 진단</b>${groupLinks(links[0][2])}</div>
      <div><b>리포트</b>${groupLinks(links[1][2].filter((_,i)=>[0,2,5,6].includes(i)))}<a href="/apply/">전문가 상담</a></div>
      <div><b>평가 기준</b>${groupLinks([['신뢰와 검증','/trust/'],['방법론','/trust/methodology/'],['지수별 설명서','/trust/model-cards/'],['자료와 출처','/trust/data/'],['이의와 정정','/trust/governance/']])}</div>
      <div><b>블랭크</b>${groupLinks([['운영사 소개','/company/'],['공간 운영 사례','/works/'],['기업·제휴','/b2b/'],['임대인센터','https://vacancy.co.kr/center']])}</div>
    </div>
    <nav class="bsi-family" aria-label="패밀리 사이트"><b>패밀리 사이트</b>${SITE.family.map(([name,url,desc])=>`<a href="${url}" title="${desc}">${name}</a>`).join('')}</nav>
    <div class="bsi-legals"><p>${NOTICES.disclaimer}</p><p>모든 상담과 진단은 신청서 접수 후 서면 견적으로 진행합니다. 온라인 결제는 받지 않습니다.</p></div>
    <div class="bsi-bottom"><span>© <span data-year>2026</span> BLANK Inc.</span><nav aria-label="약관">${groupLinks([['이용약관','/legal/terms/'],['개인정보처리방침','/legal/privacy/'],['환불 규정','/legal/refund/'],['고지 사항','/legal/notice/']])}</nav></div>
  </div>
</footer>`;
module.exports={header,footer,mark};
