/**
 * 공통 레이아웃 — head / 헤더 / 푸터
 * 디자인: Modern Proptech Intelligence (무드보드 기준)
 * 페이지 모듈은 { path, title, description, body, bodyClass, extraHead, extraBody } 반환
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SITE, NAV, CTA, NOTICES } = require('../data/site');
const { INDEXES } = require('../data/registry');
const SEO = require('./seo');
const { rail } = require('./diagnostics');

/* 에셋 주소에 내용 해시를 붙인다.
   style.css 와 main.js 는 이름이 그대로라 CDN·브라우저가 옛 파일을 몇 시간 들고 있다.
   고친 내용이 바로 반영되도록 파일이 바뀔 때만 주소가 바뀌게 한다. */
const ASSET_ROOT = path.join(__dirname, '..', '..', 'public');
const assetHash = new Map();
const stamp = (href) => {
  const rel = href.replace(/^\//, '');
  if (!assetHash.has(rel)) {
    let h = '';
    try { h = crypto.createHash('sha1').update(fs.readFileSync(path.join(ASSET_ROOT, rel))).digest('hex').slice(0, 8); }
    catch (_) { h = ''; }
    assetHash.set(rel, h);
  }
  const h = assetHash.get(rel);
  return h ? `${href}?v=${h}` : href;
};
const stampAll = (html) => html.replace(/(["'])(\/assets\/(?:css|js)\/[A-Za-z0-9._-]+\.(?:css|js))\1/g, (m, q, href) => q + stamp(href) + q);

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* 브랜드 마크 — 시안의 북마크 글리프 */
const MARK_SVG = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 4.6C6 3.72 6.72 3 7.6 3h8.8c.88 0 1.6.72 1.6 1.6V21l-6-4.05L6 21V4.6Z" fill="currentColor"/></svg>`;

const navLinks = (currentPath) => {
  const isActive = (item) =>
    item.match.some((m) => (m === '/' ? currentPath === '/' : currentPath.startsWith(m)));

  return NAV.map((item) => {
    const active = isActive(item) ? ' is-active' : '';
    if (!item.children) {
      return `<div class="nav__item"><a class="nav__link${active}" href="${item.href}">${item.label}</a></div>`;
    }
    const groups = item.children
      .map((g) => {
        const links = g.links
          .map(
            (l) =>
              `<a href="${l.href}"${l.preparing ? ' class="is-preparing"' : ''}>${l.label}${
                l.preparing ? ' <span class="code-tag">준비 중</span>' : ''
              }</a>`
          )
          .join('');
        return `<div class="nav-sub__group">${
          g.label ? `<div class="nav-sub__label">${g.label}</div>` : ''
        }${links}</div>`;
      })
      .join('');
    return `<div class="nav__item">
      <a class="nav__link${active}" href="${item.href}">${item.label} <span class="caret"></span></a>
      <div class="nav-sub">${groups}</div>
    </div>`;
  }).join('\n      ');
};

const mobileMenu = () => {
  const groups = NAV.map((item) => {
    if (!item.children) return `<a href="${item.href}" style="font-weight:600;">${item.label}</a>`;
    const sub = item.children
      .map((g) => {
        const links = g.links
          .map((l) => `<a href="${l.href}"${l.preparing ? ' class="is-preparing"' : ''}>${l.label}</a>`)
          .join('');
        return `${g.label ? `<div class="nav-sub__label">${g.label}</div>` : ''}${links}`;
      })
      .join('');
    return `<button class="mobile-menu__group" aria-expanded="false">${item.label} <span class="caret"></span></button>
      <div class="mobile-menu__sub" hidden>${sub}</div>`;
  }).join('\n      ');
  return `${groups}
      <a class="btn btn--primary mobile-menu__cta" href="${CTA.href}" data-kpi="무료 진단 · 모바일 메뉴">${CTA.label}</a>`;
};

const footer = () => {
  const availableLinks = INDEXES.filter((i) => i.status === 'available' && i.listed !== false)
    .map((i) => `<li><a href="/index/${i.slug}/">${i.name}</a></li>` +
      // 간이 체험이 있는 지수는 바로 눌러 볼 수 있게 한 줄 더 둔다
      (i.trial ? `<li><a href="${i.trial.href}" class="is-sub">└ ${i.trial.label} · 무료</a></li>` : ''))
    .join('');
  const preparingLinks = INDEXES.filter((i) => i.status === 'preparing' && i.listed !== false)
    .map((i) => `<li><a class="is-preparing" href="/index/${i.slug}/">${i.name}</a></li>`)
    .join('');
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-tagline">
        <p>${SITE.tagline}</p>
        <span class="code-tag">blankspaceindex.com</span>
      </div>
      <div class="footer-grid">
        <div class="footer-brand">
          <div class="brand">
            <span class="brand__mark">${MARK_SVG}</span>
            <span class="brand__text">
              <span class="brand__name" style="color:#F2F5F4;">BLANK SPACE INDEX</span>
              <span class="brand__sub" style="color:#93A19C;">by 공백 · 주식회사 블랭크</span>
            </span>
          </div>
          <p>공간·상업용 부동산 통합 평가 체계.<br>공실 진단과 수익화 평가, 현장 확인과 실행까지 —<br>모든 결과에 근거와 한계를 함께 적습니다.</p>
          <p style="margin-top:12px;">문의 <a href="mailto:${SITE.email}" style="color:#C6CFCC;">${SITE.email}</a></p>
        </div>
        <div class="footer-col">
          <span class="lbl">지수와 진단</span>
          <ul>
            <li><a href="/check/">3분 무료 진단</a></li>
            ${availableLinks}
          </ul>
        </div>
        <div class="footer-col">
          <span class="lbl">준비 중</span>
          <ul>${preparingLinks}</ul>
          <span class="lbl" style="margin-top:22px;">실행은 공백이 합니다</span>
          <ul>
            <li><a href="${SITE.companySite}" rel="noopener" data-kpi="공백 본사이트 이동">공백 · vacancy.co.kr</a></li>
            <li><a href="${SITE.companySite}/center" rel="noopener" data-kpi="임대인센터 이동">임대인센터 로그인</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <span class="lbl">회사와 신뢰</span>
          <ul>
            <li><a href="/trust/">신뢰와 검증</a></li>
            <li><a href="/works/">실적·레퍼런스</a></li>
            <li><a href="/company/">운영사 소개</a></li>
            <li><a href="/b2b/">B2B·제휴</a></li>
            <li><a href="/insights/">자료실</a></li>
            <li><a href="/faq/">자주 묻는 질문</a></li>
            <li><a href="/samples/">샘플 결과지</a></li>
            <li><a href="/verify/">리포트 진위 확인</a></li>
            <li><a href="/status/">진행 상태 조회</a></li>
            <li><a href="/glossary/">용어집</a></li>
            <li><a href="/support/">지원사업·지원금 안내</a></li>
            <li><a href="/search/">사이트 검색</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-legal">
        <p><strong>감정평가와의 구분</strong> — ${NOTICES.appraisal}</p>
        <p>${NOTICES.disclaimer}</p>
        <p class="footer-biz">
          <span><b>상호</b> ${SITE.biz.company}</span>
          <span><b>대표</b> ${SITE.biz.ceo}</span>
          <span><b>문의</b> ${SITE.tel} · <a href="mailto:${SITE.email}">${SITE.email}</a></span>
          ${SITE.biz.regNo ? `<span><b>사업자등록번호</b> ${SITE.biz.regNo}</span>` : ''}
          ${SITE.biz.mailOrderNo ? `<span><b>통신판매업</b> ${SITE.biz.mailOrderNo}</span>` : ''}
          ${SITE.biz.address ? `<span><b>주소</b> ${SITE.biz.address}</span>` : ''}
        </p>
        ${SITE.biz.regNo && SITE.biz.mailOrderNo ? '' : '<p style="margin-top:8px;color:#93A19C;">사업자등록번호·통신판매업 신고번호·주소는 온라인 결제 개시에 맞춰 이 자리에 표기됩니다. 지금은 결제를 받지 않고, 신청은 접수 후 서면 견적으로 진행합니다.</p>'}
      </div>
      <div class="footer-bottom">
        <span>© <span data-year>2026</span> BLANK Inc. · BLANK SPACE INDEX</span>
        <nav>
          <a href="/legal/terms/">이용약관</a>
          <a href="/legal/privacy/"><strong style="color:#C6CFCC;">개인정보처리방침</strong></a>
          <a href="/legal/refund/">환불 규정</a>
          <a href="/legal/notice/">고지 사항</a>
        </nav>
      </div>
    </div>
  </footer>`;
};

const layout = (page) => {
  const title = page.path === '/' ? `${SITE.name} — ${SITE.shortDesc}` : `${page.title} — ${SITE.name}`;
  const canonical = SITE.origin + page.path;
  const ogTitle = page.ogTitle || title;

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="referrer" content="strict-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description || SITE.desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(page.description || SITE.desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.origin}${page.ogImage || '/assets/img/og-default.png'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
    <link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/pretendard/woff2-dynamic-subset/PretendardVariable.subset.0.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/diagnostics.css">${rail(page.path) ? '\n<link rel="stylesheet" href="/assets/css/check-guide.css">' : ''}
${SEO.ld(SEO.organization())}${SEO.ld(SEO.website())}
<link rel="alternate" type="application/rss+xml" title="BLANK SPACE INDEX 자료실" href="/rss.xml">
    <link rel="alternate" type="text/plain" title="llms.txt — AI 크롤러용 사이트 요약" href="/llms.txt">
    ${SITE.verify.google ? `<meta name="google-site-verification" content="${SITE.verify.google}">` : ''}
    ${SITE.verify.naver ? `<meta name="naver-site-verification" content="${SITE.verify.naver}">` : ''}
    ${SITE.verify.bing ? `<meta name="msvalidate.01" content="${SITE.verify.bing}">` : ''}
    ${page.crumbs ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: page.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.title, item: SITE.origin + c.path })) })}</script>` : ''}
    ${page.extraHead || ''}
</head>
<body${page.bodyClass ? ` class="${page.bodyClass}"` : ''}>
<a class="skip-link" href="#main">본문으로 건너뛰기</a>
<header class="site-header">
  <div class="site-header__inner">
    <a class="brand" href="/" aria-label="BLANK SPACE INDEX 홈">
      <span class="brand__mark">${MARK_SVG}</span>
      <span class="brand__text">
        <span class="brand__name">BLANK SPACE INDEX</span>
        <span class="brand__sub">by 공백</span>
      </span>
    </a>
    <nav class="nav" aria-label="주 메뉴">
      ${navLinks(page.path)}
    </nav>
    <a class="btn btn--primary btn--sm header-cta" href="${CTA.href}" data-kpi="무료 진단 · 상단 고정">${CTA.label}</a>
    <button class="nav-burger" aria-expanded="false" aria-controls="mobile-menu" aria-label="메뉴 열기">
      <span></span><span></span><span></span>
    </button>
  </div>
  <div class="mobile-menu" id="mobile-menu" hidden>
    ${mobileMenu()}
  </div>
</header>
<main id="main">${rail(page.path)}
${page.body}
${page.docMeta ? `<div class="container"><p class="doc-meta">문서번호 ${page.docMeta.id} · 기준 ${page.docMeta.date} · 이 문서의 개정은 <a href="/trust/revisions/">개정 이력</a>에 기록됩니다.</p></div>` : ''}
  </main>
${footer()}
<script src="/assets/js/main.js" defer></script>
<script src="/assets/js/diagnostics.js" defer></script>
${page.extraBody || ''}
<!-- Cloudflare Web Analytics(쿠키 없는 방문 통계). 배포 후 대시보드에서 토큰을 발급받아 아래 주석을 해제하세요.
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "YOUR_TOKEN"}'></script> -->
<script defer src="https://choisijun.com/k1.js" integrity="sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6" crossorigin="anonymous"></script>
</body>
</html>`;
  return stampAll(html);
};

module.exports = { layout, esc };
