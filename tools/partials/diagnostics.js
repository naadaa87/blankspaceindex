const { INDEXES } = require('../data/registry');
const tools = [
  ['vacancy','/check/','공실 원인','왜 계약으로 이어지지 않을까?', '문의부터 계약까지, 어느 단계에서 발길이 끊기는지 확인합니다.',
    '<path d="M3 5h45v6H3zM3 16h34v6H3zM3 27h20v6H3z" fill="currentColor" opacity=".14"/><path d="M3 8h42M3 19h30M3 30h16" stroke-width="5"/><path d="M41 22v11m-5-5 5 5 5-5"/>'],
  ['smfi','/index/smfi/check/','수익화 적합성','어떤 업종이 수지를 맞출까?', '공간 조건과 모델별 매출, 손익분기점을 함께 비교합니다.',
    '<path d="M5 34V16l12-6 13 6v18m-13-24v24M3 34h47M29 16V8l9-5 9 5v26M38 3v31"/><path d="M17 10v24h13V16Z" fill="currentColor" opacity=".2"/>'],
  ['rent','/index/rent/check/','임대료 비교','실질 월세는 얼마일까?', '보증금과 무상 임대 기간을 월 금액으로 바꿔 조건을 비교합니다.',
    '<path d="M4 34V5M4 34h44M12 33V23h6v10M24 33V16h6v17M36 33V9h6v24" fill="currentColor" fill-opacity=".15"/><path d="M9 17 24 9l6 1L43 2m-5 0h5v5"/>'],
  ['business','/index/business/check/','인허가 확인','계약 전에 뭘 확인해야 할까?', '건축물대장과 소방·주차 기준 등 관할에 물어볼 항목을 정리합니다.',
    '<path d="M22 2 40 8v8q-1 13-18 20Q5 29 4 16V8Z" fill="currentColor" fill-opacity=".09"/><path d="m14 17 6 6 10-11" stroke-width="3"/>'],
].map(([slug,href,name,question,detail,shape])=>({...INDEXES.find(x=>x.slug===slug),slug,href,short:name,question,detail,shape}));
function rail(current) {
  if (!tools.some(t=>t.href===current)) return '';
  return `<nav aria-label="무료 진단 종류" class="ax-rail"><div class="container">${tools.map(t=>
    `<a href="${t.href}"${t.href===current?' aria-current="page"':''}><span>${t.code}</span>${t.short}</a>`).join('')}</div></nav>`;
}
function catalog() {
  return `<div class="ax-cards">${tools.map(t=>`<a class="ax-card" href="${t.href}">
    <div class="ax-top"><svg width="50" height="38" viewBox="0 0 52 38" stroke-linejoin="round" stroke-linecap="round" stroke="currentColor" fill="none" stroke-width="1.9" aria-hidden="true">${t.shape}</svg>
    <span>${t.code} <small>${t.version}</small></span></div>
    <h3>${t.short}</h3><p>${t.detail}</p><strong>무료 진단 <span aria-hidden="true">↗</span></strong>
    </a>`).join('')}</div>`;
}
module.exports={tools,rail,catalog};
