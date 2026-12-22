/** Homepage. Cards route to client-side tools, stories are fixed examples. */
const {photoImg,imageLd}=require('../partials/photo');
const {tools,catalog}=require('../partials/diagnostics');
const {TRACK}=require('../data/site');
const {INDEXES}=require('../data/registry');
const atlas=require('../partials/atlas');
const samples=[
  {floor:3,title:'수익화',tag:'월 손익분기점',value:'53',unit:'회',copy:'고정비 475만 원 ÷ 회당 공헌이익 9만 원',slug:'smfi'},
  {floor:2,title:'공실',tag:'방문 후 계약',value:'0',unit:'/ 7팀',copy:'최근 30일 방문 7팀 중 계약 0팀',slug:'vacancy'},
  {floor:1,title:'임대료',tag:'월 유효임대료',value:'332.5',unit:'만 원',copy:'월세 320만 원 + 보증금 환산 12.5만 원',slug:'rent'}
];
const photos=['ground-floor-survey','plan-review-with-crew','onsite-measurement'];
module.exports=(entry)=>{
 const body=`
 <section class="ax-hero" aria-labelledby="hero-title">
  <div class="container ax-grid">
   <div class="ax-copy">
    <p class="ax-kicker"><span></span>BLANK SPACE INDEX</p>
    <h1 id="hero-title">이 공간, 어떻게 써야<br><em>수익이 날까요?</em></h1>
    <p class="ax-intro">공실 원인과 업종별 손익, 임대료와 인허가까지.<br>계약 전에 내 공간의 조건으로 비교해 보세요.</p>
    <div class="ax-actions">
     <a href="/check/" class="ax-primary" data-kpi="무료 진단 시작 · 메인">3분 무료 진단 <span aria-hidden="true">→</span></a>
     <a href="#ax-preview" class="ax-outline">결과 예시 보기</a>
    </div>
    <div class="ax-by">회원가입 없이 이용 <i></i> 진단별 A4 요약 인쇄</div>
   </div>
   <div class="ax-map" data-floor="1" aria-label="가상 건물의 층별 진단 예시" role="group">
    ${atlas()}
    <div class="ax-pins">${samples.map(x=>`<button type="button" data-story="${x.floor}" aria-pressed="${x.floor===1}" aria-controls="ax-readout"><b>${x.floor}F</b> ${x.title}</button>`).join('')}</div>
    <div class="ax-readout" id="ax-readout" aria-live="polite">${samples.map(x=>{
      const t=tools.find(o=>o.slug===x.slug);
      return `<a href="${t.href}" data-info="${x.floor}" ${x.floor===1?'':'hidden'} aria-label="가상 사례 ${x.tag} ${x.value}${x.unit}. ${x.copy}. ${t.short} 시작">
      <span class="ax-read-meta"><span>가상 사례 &nbsp; / &nbsp; ${t.code}</span><b>${x.tag}</b></span>
      <span class="ax-value">${x.value}<small>${x.unit}</small></span>
      <span class="ax-explain">${x.copy}</span><span class="ax-jump" aria-hidden="true">↗</span></a>`;
    }).join('')}</div>
   </div>
  </div>
 </section>
 <section class="ax-zone" aria-labelledby="index-title">
  <div class="container">
   <div class="ax-heading"><div><p class="ax-kicker">01 &nbsp; / &nbsp; DIAGNOSTICS</p><h2 id="index-title">어떤 결정을 앞두고 계세요?</h2></div><a href="/about-index/">지수 체계 살펴보기 →</a></div>
   ${catalog()}
   <div class="ax-links"><b>준비 중</b>${INDEXES.filter(x=>x.status==='preparing').map(t=>`<a href="/index/${t.slug}/">${t.name}</a>`).join('')}</div>
  </div>
 </section>
 <section id="ax-preview" class="ax-zone ax-alt" aria-labelledby="ax-report">
   <div class="container ax-preview">
    <div class="ax-description">
     <p class="ax-kicker">02 &nbsp; / &nbsp; REPORT PREVIEW</p>
     <h2 id="ax-report">보증금과 렌트프리,<br>월세로 바꾸면 얼마일까요?</h2>
     <p>월세 320만 원에 보증금 5,000만 원인 가상 매물입니다. 무상 임대 기간을 바꾸면 같은 계약도 한 달에 얼마씩 부담하는지 달라집니다.</p>
     <a href="/index/rent/check/" class="btn btn--primary">내 임대 조건으로 계산하기 &nbsp; →</a>
     <a href="/samples/rent/" class="link-arrow">5쪽짜리 결과지 열람 · 인쇄</a>
    </div>
    <article class="ax-sheet" aria-label="유효임대료 환산 예시">
      <div class="ax-letter"><b>BSI &nbsp; / &nbsp; SRVI 2.1</b><span>가상 계산 예시</span></div>
      <div class="ax-lead"><span>무상 임대 기간</span><div role="group" aria-label="24개월 중 무상 임대 기간">${[0,1,2].map(n=>`<button type="button" data-free="${n}" aria-pressed="${n===0}">${n?n+'개월':'없음'}</button>`).join('')}</div></div>
      <p style="margin-top:14px">월 유효임대료</p><div class="ax-amount" aria-live="polite"><b data-enr>3,325,000</b> 원</div>
      <div class="ax-chart" aria-hidden="true"><i data-rent-bar></i><i></i></div>
      <dl><div><dt>월 임대료</dt><dd>3,200,000원</dd></div><div><dt>보증금 연 3% 환산</dt><dd>+125,000원</dd></div><div><dt>무상 임대 할인분</dt><dd data-rebate>0원</dd></div></dl>
      <p>전용 52㎡ &nbsp;·&nbsp; 24개월 계약 &nbsp;·&nbsp; 관리비와 부가세 별도</p>
    </article>
   </div>
 </section>
 <section class="ax-zone" aria-labelledby="track-title">
   <div class="container">
    <div class="ax-heading"><div><p class="ax-kicker">03 &nbsp; / &nbsp; FIELDWORK</p><h2 id="track-title">현장에서 확인하는 세 가지</h2></div><a href="/works/">블랭크의 공간 사례 →</a></div>
    <div class="ax-scenes">${[
      ['동선과 접근성','비슷한 임대료의 이웃 매장과 비교해 보행자가 출입구를 찾기 쉬운지 봅니다.','/index/vacancy/'],
      ['실제 사용할 면적','도면 위 기둥과 통로를 제외하고 좌석이나 룸을 얼마나 배치할 수 있는지 검토합니다.','/index/smfi/'],
      ['추가 공사 범위','천장 높이와 전기·배기 경로를 확인해 공사비가 커질 항목을 추립니다.','/products/onsite/']
     ].map(([title,desc,href],i)=>`<a href="${href}">${photoImg(photos[i],{sizes:'(max-width:720px) 90vw, 380px'})}<h3>${title} <span>↗</span></h3><p>${desc}</p></a>`).join('')}</div>
    <div class="ax-record">블랭크는 2015년부터 ${TRACK.spaces.num}여 개 공간을 기획하고 운영해 왔습니다. <a href="/company/">운영사 소개 →</a></div>
   </div>
 </section>
 <section class="ax-zone ax-guide" aria-labelledby="how-title">
  <div class="container ax-guide-grid">
   <div><p class="ax-kicker">04 &nbsp; / &nbsp; NEXT STEPS</p><h2 id="how-title">진단 결과를 가지고<br>다음 결정을 내릴 때</h2>
    <p>필요한 검토 범위와 비용을 먼저 확인하세요. 진단 이후 공간 기획과 운영은 블랭크의 공실개발 서비스 공백에서 별도로 상담할 수 있습니다.</p>
    <a href="/products/">상품과 가격 보기 →</a> <a href="https://vacancy.co.kr" rel="noopener">공백 바로가기 ↗</a>
   </div>
   <div class="ax-list">
   ${[
    ['/trust/methodology/','산식과 판단 근거','각 지수가 어떤 자료를 사용하는지 확인합니다.'],
    ['/trust/validation/','검증 현황','지수별 검증 단계와 적용 한계를 확인합니다.'],
    ['/samples/','결과지 규격','무료 요약과 정식 보고서의 차이를 살펴봅니다.'],
    ['/apply/#pro','전문가 검토 신청','서류와 현장 확인이 필요한 사안을 의뢰합니다.'],
    ['/b2b/','법인·기관 제휴','여러 후보지나 상권을 같은 기준으로 비교합니다.']
    ].map(([url,title,desc])=>`<a href="${url}"><b>${title}</b><span>${desc}</span><i>↗</i></a>`).join('')}
   </div>
  </div>
 </section>`;
 return {path:entry.path,title:entry.title,description:entry.desc,body,bodyClass:'page-home',
   ogTitle:'BLANK SPACE INDEX — 공실과 임대 조건, 업종별 수익성 진단',ogImage:'/assets/img/og/share-home.jpg',
   extraHead:`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'ImageGallery',name:'블랭크의 공간 진단',url:'https://blankspaceindex.com/',image:photos.map(s=>imageLd(s))})}</script>`};
};
