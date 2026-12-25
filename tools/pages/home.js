const {photoImg}=require('../partials/photo');
const {tools}=require('../partials/diagnostics');
const {ARTICLES}=require('../data/articles');
const {mark}=require('../partials/identity');

const {twin,glyph}=require('../partials/twin');
const titles=['공실 원인 진단','수익화 적합성','임대료 비교','인허가 확인'];
const details=['매물 문의부터 계약까지, 어느 단계에서 발길이 끊기는지 확인합니다.','공간 조건에 맞는 업종을 찾고, 예상 손익과 손익분기점을 비교합니다.','보증금과 무상 임대 기간을 반영해 월 임대료를 같은 기준으로 비교합니다.','희망 업종에 필요한 건물 용도와 주차, 소방 등 확인 사항을 정리합니다.'];
const stories=[
  ['1층 상가','임대료','월세 320만 원에 보증금까지 더하면?','보증금 5,000만 원을 연 3%로 환산하면 한 달에 12만 5천 원입니다. 24개월 계약 중 월세를 내지 않는 기간을 바꾸며 실제 부담을 비교해 보세요.','내 임대료 계산하기',2],
  ['2층 상가','공실','방문이 계약으로 이어지고 있을까?','한 달 동안 열 팀이 문의하고 일곱 팀이 공간을 둘러봤습니다. 계약 건수를 바꿔 방문 이후의 전환율이 어떻게 달라지는지 확인해 보세요.','내 공실 진단하기',0],
  ['3층 대관 공간','수익성','한 달에 몇 번 예약을 받아야 할까?','예약 1건에 12만 원을 받고 청소비와 소모품비로 3만 원을 씁니다. 월 고정비와 예약 건수를 조정해 매달 남는 금액을 비교해 보세요.','내 공간의 손익 비교하기',1]
];
const picks=[['inquiry-zero','ground-floor-survey'],['unmanned-operation','unmanned-dessert-cafe'],['site-check-value','onsite-measurement']];
const plus=' <svg viewBox="0 0 20 20" aria-hidden="true" width="17" height="17"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="1.6"/></svg>';
const pageIcon='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2.5h9l5 5V21a.5.5 0 0 1-.5.5H5A1 1 0 0 1 4 20.5v-17A1 1 0 0 1 5 2.5ZM14 3v5h5M8 12h7M8 16h5"/></svg>';
const lens='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M4 8V5q0-1 1-1h3m8 0h3q1 0 1 1v3m0 8v3q0 1-1 1h-3M8 20H5q-1 0-1-1v-3M8 12h8"/></svg>';

const guideIcon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M16.5 7.5l-2.6 6.4-6.4 2.6 2.6-6.4 6.4-2.6Z" stroke-linejoin="round"/></svg>';
const guides=[
 ['임대인','문의는 오는데 계약이 안 돼요',0,'문의, 방문, 계약 중 어느 단계에서 사람이 줄었는지 먼저 살펴보세요. 월세를 조정하기 전에 매물 설명과 실제 공간이 일치하는지도 확인해 보세요.','최근 한 달 문의·방문·계약 건수','다른 매물과 조건을 비교하고 싶다면',2],
 ['운영자','빈 공간에 맞는 업종을 찾고 싶어요',1,'공간의 크기와 시설, 월 고정비를 기준으로 14개 운영 모델을 비교합니다. 손익분기점을 넘기려면 얼마나 팔아야 하는지도 함께 살펴보세요.','전용면적, 월 임대료, 층수와 설비 상태','후보 업종을 정했다면',3],
 ['임대차','보증금과 월세가 다른 계약을 비교해요',2,'보증금과 무상 임대 기간을 월 단위로 바꿔 비교합니다. 관리비를 포함한 비용과 같은 금액이 되는 협상 조건도 확인할 수 있습니다.','보증금, 월세, 관리비, 계약 기간','직접 운영할 계획이라면',1],
 ['예비 창업자','계약 전에 영업 조건부터 확인하고 싶어요',3,'하려는 업종과 건물 조건을 바탕으로 관할 부서에 물어볼 항목을 먼저 정리합니다. 확인되지 않은 조건은 계약 전에 해당 부서에 문의하세요.','계획 업종, 영업장 면적, 건축물대장','계약 조건도 함께 검토하려면',2]
];
function guide(){
 return `<dialog class="choice" id="choice" aria-labelledby="choice-title">
   <button type="button" class="choice-x" aria-label="진단 선택 가이드 닫기" data-close><svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
   <div class="choice-heading">${guideIcon} 진단 선택 가이드</div>
   <h2 id="choice-title" tabindex="-1">지금 어떤 고민이 있으신가요?</h2>
   <div class="choice-list">
   ${guides.map(([info,question],i)=>`<button type="button" data-pick-index="${i}"><b>0${i+1}</b><span>${question}</span><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11h16m-6-6 6 6-6 6"/></svg></button>`).join('')}
   </div>
   ${guides.map(([info,question,k,reason,prepare,next,more],i)=>`<div data-guide-answer="${i}" class="choice-detail" hidden>
     <div class="choice-sub">${tools[k].code} ${tools[k].version} &nbsp;·&nbsp; 무료 진단</div>
     <p>${reason}</p>
     <div class="choice-prepare"><b>미리 준비하면 좋은 것</b>${prepare}</div>
     <a class="bsi-pill primary" href="${tools[k].href}" data-kpi="추천 진단 · ${titles[k]}">${titles[k]} 시작하기 <span aria-hidden="true">↗</span></a>
     <p class="choice-other">${next} <a href="${tools[more].href}">${tools[more].short} ↗</a></p>
     <button type="button" class="choice-return">← 다른 고민 선택하기</button>
   </div>`).join('')}
 </dialog>`;
}

function specimen(i){
 if(i===0)return `<div class="ax-lead"><span>무상 임대 기간</span><div role="group" aria-label="24개월 중 무상 임대 기간">${[0,1,2].map(n=>`<button type="button" data-free="${n}" aria-pressed="${n===0}">${n?n+'개월':'없음'}</button>`).join('')}</div></div>
      <p class="metric-name">월 유효임대료</p><div class="ax-amount" aria-live="polite"><b data-enr>3,325,000</b> 원</div>
      <div class="ax-chart" aria-hidden="true"><i data-rent-bar></i><i></i></div>
      <dl><div><dt>월 임대료</dt><dd>3,200,000원</dd></div><div><dt>보증금 연 3% 환산</dt><dd>+125,000원</dd></div><div><dt>월평균 할인액</dt><dd data-rebate>0원</dd></div></dl>
      <div class="case-answer" data-reason="0" aria-live="polite">무상 임대 기간을 바꾸면 24개월간 아끼는 월세가 표시됩니다.</div>
      <p>전용 52㎡ · 계약 24개월 · 관리비와 부가세 별도</p>`;
 if(i===1)return `<div class="ax-lead"><span>방문 후 계약</span><div role="group" aria-label="방문 7팀 중 계약한 팀 수">${[0,1].map(n=>`<button type="button" data-deals="${n}" aria-pressed="${!n}">${n}팀</button>`).join('')}</div></div>
      <p class="metric-name">방문 후 계약 전환율</p><div class="ax-amount" aria-live="polite"><b data-rate>0</b> %</div>
      <div class="bsi-funnel">${[['문의',10],['방문',7],['계약',0]].map(([a,b])=>`<div><span>${a}</span><i><em style="width:${b*10}%"></em></i><b>${b}팀</b></div>`).join('')}</div>
      <div class="case-answer" data-reason="1" aria-live="polite">방문한 7팀 모두 계약을 보류했습니다. 현장에서 자주 나온 질문과 포기 사유를 먼저 확인하세요.</div>
      <p>최근 30일 · 같은 기간 방문한 팀 중 계약한 비율입니다.</p>`;
 return `<label class="bsi-slider" for="bsi-cost">월 고정비 <output for="bsi-cost">475만 원</output></label><input type="range" id="bsi-cost" aria-label="월 고정비(만 원)" value="475" min="100" max="1000" step="25">
 <label class="bsi-slider" for="bsi-orders">월 예약 건수 <output for="bsi-orders">60회</output></label><input type="range" id="bsi-orders" aria-label="월 예약 건수" value="60" min="0" max="150" step="1">
 <div class="case-totals" aria-live="polite"><div><p class="metric-name">월 손익분기점</p><div class="ax-amount"><b id="bsi-count">53</b> 회</div></div><div><p class="metric-name">예상 월 손익</p><div class="ax-amount"><b id="bsi-net">+65</b> 만 원</div></div></div>
 <div class="case-answer" data-reason="2">예약이 손익분기점보다 7건 많습니다.</div>
 <dl><div><dt>예약 1회 매출</dt><dd>120,000원</dd></div><div><dt>예약 1회 변동비</dt><dd>30,000원</dd></div></dl><p>1회당 9만 원이 남는다는 가정입니다. 세금과 초기 투자비는 제외했습니다.</p>`;
}

module.exports=(entry)=>{
const body=`
<section class="orbit" aria-labelledby="orbit-title">
 <canvas id="network" aria-hidden="true"></canvas>
 <div class="bsi-wrap space">
   <div class="tagline">
    <div class="spectrum"><svg viewBox="0 0 35 22" width="35" height="22" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M2 10v2M8 6v10M14 2v18M20 5v12M26 8v6M32 10v2"/></svg>SPATIAL INTELLIGENCE</div>
    <h1 id="orbit-title">공간의 가능성을<br><em>지수로 읽다.</em></h1>
    <p>공실 원인부터 업종별 수익성까지.<br>네 가지 평가 지수로 내 공간을 진단해 보세요.</p>
    <div class="bsi-buttons">
      <a class="bsi-pill primary" href="/check/" data-kpi="무료 진단 시작">${lens}3분 무료 진단</a>
      <a class="bsi-pill clear" href="#ax-preview">${pageIcon}리포트 미리보기</a>
    </div>
    <button type="button" class="guide-trigger" data-guide aria-haspopup="dialog" aria-controls="choice">${guideIcon} 어떤 진단부터 시작할까요? <span aria-hidden="true">→</span></button>
   </div>
   ${twin()}
 </div>
</section>
${guide()}
<section class="bsi-wrap bsi-tools" id="diagnosis" aria-labelledby="index-title">
  <div class="bsi-title"><h2 id="index-title">공간 평가 지수</h2><a href="/about-index/">전체 지수 보기${plus}</a></div>
  <div class="bsi-toolgrid">${tools.map((t,i)=>`<a href="${t.href}" class="bsi-tool" data-kpi="진단 선택 · ${titles[i]}">
    <div class="tool-top"><div><span>${t.code}</span><h3>${titles[i]}</h3></div>${glyph(i)}</div><p>${details[i]}</p>
    <div class="tool-route">진단 시작<span>${t.version}</span></div>
    </a>`).join('')}</div>
</section>
<section id="composition" aria-label="수익화 적합성 지수 구성"></section>
<section class="bsi-reports" id="ax-preview" aria-label="층별 진단 리포트 예시">
  <div class="bsi-wrap">
    <div class="bsi-title"><h2>진단 리포트 미리보기</h2><a href="/samples/">샘플 리포트${plus}</a></div>
    <div class="cases-bar"><div class="bsi-tabs" role="group" aria-label="가상 사례 선택">${stories.map(([label,name],i)=>`<button type="button" data-case="${i}" aria-pressed="${!i}" aria-controls="case-${i}">${i+1}F &nbsp;${name}</button>`).join('')}</div>
    <button type="button" data-case-reset aria-label="선택한 층의 예시 복원"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v5h5M3.5 7a7 7 0 1 1 .7 7"/></svg>예시 복원</button></div>
    ${stories.map(([floor,name,title,copy,action,tool],i)=>`<div class="bsi-lab" id="case-${i}"${i?' hidden':''}>
      <div class="bsi-info"><span>${floor} · 가상 사례</span><h3>${title}</h3><p>${copy}</p>
        <a class="bsi-pill primary" href="${tools[tool].href}">${action}</a>
        ${i===0?`<a class="bsi-text" href="/samples/rent/">${pageIcon} 5쪽 리포트 열람·인쇄</a>`:''}
      </div>
      <article class="ax-sheet" aria-label="${name} 리포트 예시"><div class="ax-letter"><b>${mark}${tools[tool].code} ${tools[tool].version}</b><span>가상 계산 예시</span></div>${specimen(i)}</article>
    </div>`).join('')}
  </div>
</section>
<section class="bsi-wrap bsi-insights">
  <div class="bsi-title"><h2>공간 인사이트</h2><a href="/insights/">전체 글 보기${plus}</a></div>
  <div class="bsi-features">
    ${picks.map(([slug,img])=>{const a=ARTICLES.find(a=>a.slug===slug);return `<a href="/insights/${slug}/"><div>${photoImg(img,{sizes:'(max-width:680px) 90vw, 400px'})}</div><p>${a.section} <span>${a.read} 읽기</span></p><h3>${a.title}</h3></a>`}).join('')}
  </div>
</section>
<section class="basis"><div class="bsi-wrap"><div><h2>이 지수는 어떻게 산출하나요?</h2><p>각 지수의 계산 방법과 사용한 자료, 검증이 끝난 범위를 확인하세요.</p></div><nav aria-label="평가 근거"><a href="/trust/methodology/">계산 방법 <span>↗</span></a><a href="/trust/data/">데이터 출처 <span>↗</span></a><a href="/trust/validation/">검증 현황 <span>↗</span></a></nav></div></section>
<section class="bsi-consult"><div class="bsi-wrap"><h2>현장에서 확인해야 할 조건이 있다면</h2><p>블랭크의 공간 기획자와 함께 도면과 실제 공간을 대조해 보세요.</p><div class="bsi-buttons"><a class="bsi-pill light" href="/apply/">전문가 상담 신청</a><a class="bsi-pill clear" href="/products/">상품과 가격 보기</a></div></div></section>`;
return {path:entry.path,title:entry.title,description:entry.desc,body,bodyClass:'page-home',ogTitle:'Blank Space Index — 공간의 가능성을 지수로 읽다.',extraBody:'<script src="/assets/js/smfi-data.js" defer></script><script src="/assets/js/composition.js" defer></script>',extraHead:'<link rel="preload" as="image" href="/assets/img/blue/twin.webp"><link rel="stylesheet" href="/assets/css/composition.css">'};
};
