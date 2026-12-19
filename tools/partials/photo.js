/**
 * 사진 출력 — srcset 으로 화면 크기에 맞는 파일만 내려받게 한다.
 * width·height 를 반드시 넣어 로딩 중 레이아웃이 흔들리지 않게 한다.
 */
const { PHOTOS } = require('../data/photos');
const { SITE } = require('../data/site');

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * @param {string} slug  PHOTOS 의 키
 * @param {object} o     { sizes, eager, className, ratio }
 *   sizes    — 화면에서 이 사진이 차지하는 폭 (CSS sizes 속성). 기본 100vw
 *   eager    — 첫 화면에 보이는 사진이면 true (지연 로딩을 끄고 우선 내려받는다)
 *   className— 바깥 figure 에 붙일 클래스
 *   ratio    — 잘라서 보여 줄 가로세로 비 (예: '16/9'). 비우면 원본 비율
 */
/** 사진 <img> 하나만 — 기존 레이아웃 안에 그대로 끼워 넣을 때 쓴다. */
function photoImg(slug, o = {}) {
  const p = PHOTOS[slug];
  if (!p) throw new Error(`사진 정의 없음: ${slug}`);
  const base = `/assets/img/photo/${slug}`;
  const srcset = p.sizes.map((w) => `${base}-${w}.webp ${w}w`).join(', ');
  const fallback = `${base}-${p.sizes[p.sizes.length - 1]}.webp`;
  return `<img src="${fallback}" srcset="${srcset}" sizes="${esc(o.sizes || '100vw')}" width="${p.w}" height="${p.h}" alt="${esc(o.alt || p.alt)}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}${o.className ? ` class="${o.className}"` : ''}>`;
}

function photo(slug, o = {}) {
  const p = PHOTOS[slug];
  if (!p) throw new Error(`사진 정의 없음: ${slug}`);
  const base = `/assets/img/photo/${slug}`;
  const srcset = p.sizes.map((w) => `${base}-${w}.webp ${w}w`).join(', ');
  const fallback = `${base}-${p.sizes[p.sizes.length - 1]}.webp`;
  const sizes = o.sizes || '100vw';
  const cls = ['ph', o.className].filter(Boolean).join(' ');
  const style = o.ratio ? ` style="aspect-ratio:${o.ratio}"` : '';
  return `<figure class="${cls}"${style}><img src="${fallback}" srcset="${srcset}" sizes="${esc(sizes)}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></figure>`;
}

/** 구조화 데이터용 ImageObject — 검색에서 사진 자체가 결과로 잡히게 한다. */
function imageLd(slug, pagePath) {
  const p = PHOTOS[slug];
  if (!p) return null;
  const big = p.sizes[p.sizes.length - 1];
  return {
    '@type': 'ImageObject',
    contentUrl: `${SITE.origin}/assets/img/photo/${slug}-${big}.webp`,
    url: `${SITE.origin}/assets/img/photo/${slug}-${big}.webp`,
    width: p.w, height: p.h,
    caption: p.alt,
    representativeOfPage: !!pagePath,
    creditText: '주식회사 블랭크',
    copyrightNotice: '© 주식회사 블랭크',
  };
}

module.exports = { photo, photoImg, imageLd, PHOTOS };
