/**
 * 공통 레이아웃 — head / 헤더 / 푸터
 * 디자인: Blank Space Index
 * 페이지 모듈은 { path, title, description, body, bodyClass, extraHead, extraBody } 반환
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SITE } = require('../data/site');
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

const { header, footer } = require('./identity');

const layout = (page) => {
  const title = page.path === '/' ? `${SITE.name} — 공간의 가능성을 지수로 읽다` : `${page.title} — ${SITE.name}`;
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
<meta property="og:image" content="${SITE.origin}${page.ogImage || '/assets/img/og-default.png?v=bsi26w'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg?v=bsi26w">
    <link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico?v=bsi26w">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=bsi26w">
<link rel="preload" href="/assets/fonts/pretendard/woff2-dynamic-subset/PretendardVariable.subset.91.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/diagnostics.css">${rail(page.path) ? '\n<link rel="stylesheet" href="/assets/css/check-guide.css">' : ''}
<link rel="stylesheet" href="/assets/css/blue.css">
<link rel="stylesheet" href="/assets/css/orbit.css">
<meta name="theme-color" content="#ffffff">
${rail(page.path) ? '<link rel="stylesheet" href="/assets/css/assessment.css">' : ''}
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
${header(page.path)}
<main id="main">${rail(page.path)}
${page.body}
${page.docMeta ? `<div class="container"><p class="doc-meta">문서번호 ${page.docMeta.id} · 기준 ${page.docMeta.date} · 이 문서의 개정은 <a href="/trust/revisions/">개정 이력</a>에 기록됩니다.</p></div>` : ''}
  </main>
${footer()}
<script src="/assets/js/blue.js" defer></script>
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
