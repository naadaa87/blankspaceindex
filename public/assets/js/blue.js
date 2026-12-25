(() => {
 'use strict';
 const one=(q,root=document)=>root.querySelector(q);
 const all=(q,root=document)=>Array.from(root.querySelectorAll(q));
 const hero=one('.orbit');
 if(hero){
    // Keep the example building, report, and visible inputs in sync. All changes are local.
    const buttons=all('[data-case]');
    const labels=buttons.map((_,i)=>one('[data-example="'+i+'"]'));
    const hits=buttons.map((_,i)=>one('[data-hit="'+i+'"]'));
    let current=0;
    function choose(index){
      current=index;
      buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===index));
        document.getElementById(b.getAttribute('aria-controls')).hidden=i!==index;
      });
    }
    buttons.forEach((button,i)=>{
      button.onclick=()=>choose(i);
      button.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();
        const k=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowLeft'?2:1))%3;
        buttons[k].focus();choose(k);
      };
      const label=labels[i],hit=hits[i];
      label.addEventListener('click',()=>{
        choose(i);buttons[i].focus({preventScroll:true});
      });
      hit.addEventListener('click',()=>label.click());
      for(const node of [label,hit]){
        function light(on){
          label.classList.toggle('illuminated',on);
          hit.classList.toggle('illuminated',on);
        }
        node.addEventListener('pointerenter',()=>light(true));
        node.addEventListener('pointerleave',()=>light(false));
        node.addEventListener('focus',()=>light(true));
        node.addEventListener('blur',()=>light(false));
      }
    });
    const money=x=>x.toLocaleString('ko-KR');
    const stat=(i,text)=>{one('[data-floor-stat="'+i+'"]').textContent=text};
    const explain=(i,text)=>{one('[data-reason="'+i+'"]').textContent=text};
    all('[data-free]').forEach(b=>b.addEventListener('click',()=>{
      const months=+b.dataset.free;
      const enr=3325000-3200000*months/24;
      stat(0,(enr/10000).toFixed(1));
      explain(0,months?'무상 임대 '+months+'개월이면 24개월 동안 내는 월세가 총 '+money(320*months)+'만 원 줄어듭니다.':'무상 임대 기간을 바꾸면 24개월간 아끼는 월세가 표시됩니다.');
    }));
    all('[data-deals]').forEach(b=>b.onclick=()=>{
      const n=+b.dataset.deals;
      all('[data-deals]').forEach(d=>d.setAttribute('aria-pressed',String(d===b)));
      one('[data-rate]').textContent=n?(100*n/7).toFixed(1):'0';
      one('.bsi-funnel>div:last-child em').style.width=(n*10)+'%';
      one('.bsi-funnel>div:last-child b').textContent=n+'팀';
      stat(1,String(n));
      explain(1,n?'방문 7팀 중 1팀이 계약했습니다. 처음 문의한 10팀을 기준으로 계산하면 전환율은 10%입니다.':'방문한 7팀 모두 계약을 보류했습니다. 현장에서 자주 나온 질문과 포기 사유를 먼저 확인하세요.');
    });
    const cost=one('#bsi-cost'),orders=one('#bsi-orders');
    function simulate(){
      const fixed=Number(cost.value),count=Number(orders.value),net=9*count-fixed;
      const min=Math.ceil(fixed/9),diff=count-min;
      for(const [input,value] of [[cost,money(fixed)+'만 원'],[orders,count+'회']]){
        one('output[for="'+input.id+'"]').textContent=value;
        input.setAttribute('aria-valuetext',value);
        input.style.setProperty('--pct',100*(+input.value-(+input.min))/(input.max-input.min)+'%');
      }
      one('#bsi-count').textContent=min;
      one('#bsi-net').textContent=(net>0?'+':'')+money(net);
      one('#bsi-net').parentElement.classList.toggle('negative',net<0);
      stat(2,String(min));
      explain(2,diff<0?'예약이 '+(-diff)+'건 더 들어오면 월 고정비를 충당합니다.':diff?'예약이 손익분기점보다 '+diff+'건 많습니다.':'월 고정비를 충당하는 최소 예약 건수입니다.');
    }
    cost.oninput=orders.oninput=simulate;
    simulate();
    one('[data-case-reset]').onclick=()=>{
      if(current===0)one('[data-free="0"]').click();
      if(current===1)one('[data-deals="0"]').click();
      if(current===2){cost.value=475;orders.value=60;simulate()}
    };
    const dialog=one('#choice'),heading=one('#choice-title'),list=one('.choice-list');
    const answers=all('[data-guide-answer]'),questions=all('[data-pick-index]');
    const firstHeading=heading.textContent;
    let last=0;
    function guide(k=-1){
      heading.textContent=k<0?firstHeading:'이 진단부터 시작해 보세요';
      list.hidden=k>=0;
      answers.forEach((a,i)=>{a.hidden=i!==k});
      dialog.scrollTop=0;
      if(k>=0){last=k;heading.focus({preventScroll:true})}
    }
    one('[data-guide]').onclick=()=>{guide();dialog.showModal();heading.focus({preventScroll:true})};
    questions.forEach((b,i)=>b.onclick=()=>guide(i));
    all('.choice-return').forEach(b=>b.onclick=()=>{guide();questions[last].focus()});
    one('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const {left,right,top,bottom}=dialog.getBoundingClientRect();
      if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)dialog.close();
    });
    dialog.addEventListener('close',()=>one('[data-guide]').focus({preventScroll:true}));
 }

 const burger=one('.nav-burger');
 const nav=all('.nav__item');
 one('#mobile-menu')?.addEventListener('click',e=>{if(e.target.closest('a'))burger.setAttribute('aria-label','메뉴 열기')});
 nav.forEach(item=>{
   item.addEventListener('pointerenter',()=>item.classList.remove('dismissed'));
   item.addEventListener('focusin',()=>item.classList.remove('dismissed'));
 });
 function hideNav(item){
   item.classList.remove('is-open');
   if(item.contains(document.activeElement))one('.nav__link',item).focus();
   item.classList.add('dismissed');
 }
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape')return;
   if(burger.getAttribute('aria-expanded')==='true'){burger.click();burger.focus()}
   nav.forEach(hideNav);
 });
 document.addEventListener('pointerdown',e=>{
    nav.filter(it=>!it.contains(e.target)).forEach(it=>it.classList.remove('is-open'));
 });
 window.addEventListener('resize',()=>{
    if(innerWidth>960&&burger.getAttribute('aria-expanded')==='true')burger.click();
 });
 const filters=all('.topic-filter button');
 if(filters.length) {
    const entries=all('.art-grid .art-card');
    const applyTopic=chosen=>{
        filters.forEach(b=>b.setAttribute('aria-pressed',chosen===b));
        for(const node of entries) node.hidden=!!chosen.dataset.topic && node.dataset.section!==chosen.dataset.topic;
        one('.count-articles').textContent=entries.filter(x=>!x.hidden).length+'편';
    };
    filters.forEach(b=>b.onclick=()=>applyTopic(b));
 }
})();

// Low-contrast wave surface. Independent particles, not visitor or market data.
(()=>{
 const cvs=document.getElementById('network'); if(!cvs) return;
 const ctx=cvs.getContext('2d'); if(!ctx)return;
 let w,h,frame,vis=true,then=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 function resize(){
  let d=Math.min(devicePixelRatio,1.6);
  w=cvs.clientWidth;h=cvs.clientHeight;
  cvs.width=Math.round(w*d);cvs.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);draw(0);
 }
 function draw(t){
  ctx.clearRect(0,0,w,h);
  const unit=w/106,depth=h*.035;
  const z=t*.00027;
  for(let j=0;j<14;j++){
   const layer=j/14;
   const hue=212+layer*18;
   ctx.fillStyle='hsla('+hue+',89%,52%,.48)';
   ctx.strokeStyle='hsla('+hue+',89%,52%,.16)';
   const points=[];
   for(let i=-1;i<110;i++){
    const x=i*unit+Math.sin(layer*3)*13;
    const y=h*(.934+layer*.09)+depth*(1.32*Math.sin(x*.009+layer*3+z)+1.43*Math.cos(x*.005-layer*3.4-z*.6));
    points.push([x,y]);
   }
   ctx.beginPath();
   points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
   if(j%2===0)ctx.stroke();
   points.forEach(([x,y],i)=>{
    let a=(i*13+j*107)%79;
    let r=a===0?2.4:0.55+.38*Math.cos(i+z*4);
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   });
  }
  for(let i=0;i<85;i++){
   const x=(Math.sin(i*123.31)+1)*.5*w;
   const y=(((i*6553)%1049)/1050)*h;
   ctx.fillStyle='rgba(37,105,244,'+(.25+.2*Math.sin(i+z*3))+')';
   ctx.fillRect(x,y,i%3?1:2,i%3?1:2);
  }
 }
 function tick(t){
  if(t-then>55){draw(t);then=t}
  frame=requestAnimationFrame(tick);
 }
 function run(){cancelAnimationFrame(frame);if(vis&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);else draw(0)}
 new ResizeObserver(resize).observe(cvs);
 new IntersectionObserver(([entry])=>{vis=entry.isIntersecting;run()}).observe(cvs);
 motion.addEventListener('change',run);document.addEventListener('visibilitychange',run);resize();
})();

/* Navigation only for the currently rendered report. Never cache an answer. */
;(() => {
  'use strict';
  const app = document.querySelector('.page-check :is(#check-app,#rent-app,#gate-app,#smfi-app)');
  if (!app) return;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    if (tag === 'button') el.type = 'button';
    return el;
  };

  // Keep keyboard focus together with the visible section after jumping.
  function jump(target) {
    if (!target) return;
    const details = target.closest('details');
    if (details) details.open = true;
    if (target.tabIndex < 0) target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function shortcut(label, target, up=false) {
    const button = make('button','result-skip',label);
    const mark = make('span','',up?'↑':'↓');
    mark.setAttribute('aria-hidden','true');
    button.append(mark);
    button.addEventListener('click', () => jump(target()));
    return button;
  }
  function itinerary(anchor, entries) {
    if (!anchor) return;
    const strip = make('nav','result-steps');
    strip.setAttribute('aria-label','진단 결과 바로가기');
    for (const [label, target, up] of entries) {
      if (target()) strip.append(shortcut(label, target, up));
    }
    if (strip.childElementCount >= 2) anchor.after(strip);
  }

  // Copy the exact offers and assumptions from this render's one-page summary.
  // Nothing is stored or transmitted. A blocked clipboard falls back to selection.
  function rentCopy(out) {
    const table = out.querySelector('.calc__t--equiv');
    const sheet = app.querySelector('.bsi-paper');
    if (!table || !sheet?.querySelector('ul')) return;
    const group = make('div','result-offer');
    const copy = make('button','result-offer-copy','협상안 복사');
    const feedback = make('span','');
    feedback.setAttribute('role','status');
    group.append(copy, feedback);
    table.after(group);
    copy.addEventListener('click', async () => {
      if (!sheet.isConnected) return;
      const text = Array.from(sheet.children).flatMap(item => {
        if (item.matches('table')) return [];
        if (item.matches('ul')) return Array.from(item.children,(li,i) => (i+1)+'. '+li.textContent);
        if (item.tagName === 'H2' && item.nextElementSibling?.matches('table')) return [];
        const line = item.cloneNode(true);
        line.querySelectorAll('br').forEach(br => br.replaceWith(' · '));
        return [line.textContent.replace(/\s+/g,' ').trim()];
      }).join('\n');
      group.querySelector('textarea')?.remove();
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = '계약 조건과 세 가지 협상안을 복사했습니다.';
      } catch {
        if (!group.isConnected) return;
        feedback.textContent = '아래 내용을 직접 복사하세요.';
        const box = make('textarea','');
        box.setAttribute('aria-label','계약 조건과 협상안');
        box.readOnly = true;
        box.value = text;
        group.append(box);
        box.focus();
        box.select();
      }
    });
  }

  function update() {
    const report = app.querySelector('.wiz__screen--result:not([inert]),.calc__out');
    if (!report) return;
    const get = s => report.querySelector(s);
    const input = () => app.querySelector('.calc__head .eyebrow');
    if (!get('.rg-summary,.vc-focus,.sx-hero')) return;
    if (!get('.result-steps')) {
      if (app.id === 'rent-app') {
        itinerary(get('.rg-summary'),[
          ['비용 내역', () => get('.calc__equiv h3')],
          ['협상안 비교', () => get('#rent-revise')?.closest('.calc__equiv')?.querySelector('h3')],
          ['입력 수정', input, true]
        ]);
        rentCopy(report);
      } else if (app.id === 'gate-app') {
        const flagged = () => get('summary .rg-status--warn')?.closest('summary');
        itinerary(get('.rg-summary'),[
          flagged() ? ['우선 확인', flagged] : ['관문별 근거', () => get('.rg-heading')],
          ['문의 질문', () => get('.calc__equiv h3')],
          ['입력 수정', input, true]
        ]);
      } else if (app.id === 'check-app') {
        itinerary(get('.vc-actions'),[
          ['응답 내역', () => get('.vc-data summary')],
          ['준비 자료', () => get('.res__unresolved')?.previousElementSibling],
          ['연계 진단', () => get('.res__recos')?.previousElementSibling]
        ]);
      } else if (get('.sx-lab')) {
        itinerary(get('.sx-basis'),[
          ['조건 조정', () => get('.sx-lab h3')],
          ['운영안 비교', () => get('.sx-list')?.closest('article')?.querySelector('h3')],
          ['준비 자료', () => get('.sx-evidence h3')]
        ]);
      }
    }
    if (!get('.result-back')) {
      const top = shortcut('결과 요약으로',() => get('.sx-toolbar,.vc-focus,.rg-summary'), true);
      top.classList.add('result-back');
      report.append(top);
    }
  }
  // Calculators replace their output on input. The model selector replaces only
  // the investment panel. Ignore slider updates, print preparation and copy status.
  new MutationObserver(rows => {
    if (rows.some(row => row.target === app || row.target.matches('.calc__out,[data-invest]'))) update();
  }).observe(app, {childList:true,subtree:true});
  update();
})();
