/* SMFI 2.1 — interactive weighted sum. An illustration, never a verdict. */
(() => {
  'use strict';
  const el = document.getElementById('composition');
  if (!el) return;
  const weights = window.SMFI_DATA?.CONST.weightS || {B:.30, M:.45, E:.25};
  const metrics = [
    {key:'B', label:'공통 기반', hint:'입지와 시설 등 공간의 기본 조건', color:'#008ebf', glass:'#00adeb', ink:'#006c99', start:82},
    {key:'M', label:'모델 적합도', hint:'업종에 필요한 조건을 갖춘 정도', color:'#245cff', glass:'#235bf6', ink:'#184ee0', start:88},
    {key:'E', label:'경제성', hint:'임대료·면적·층수와 예상 손익', color:'#8050ee', glass:'#8151f8', ink:'#6735d0', start:74}
  ].map(m=>({...m, weight:weights[m.key]}));
  const percent = m=>Math.round(m.weight*100)+'%';
  // Match SMFI's one-decimal total, without rounding each summand first.
  const score = n=>Math.max(0,Math.min(100,Math.round(n*10)/10));
  const baseline = score(metrics.reduce((sum,m)=>sum+m.start*m.weight,0));
  const contribution = n=>n.toFixed(2).replace(/0$/,'');
  el.innerHTML = `
    <div class="cmp-shell">
      <div class="cmp-intro">
        <div>
          <p class="cmp-label">SMFI 2.1 &nbsp; / &nbsp; INDEX MODEL</p>
          <h2>수익화 적합성은 어떻게 계산할까요?</h2>
        </div>
        <a href="/trust/methodology/#formula">평가 산식 보기</a>
      </div>
      <div class="cmp-grid">
        <div class="cmp-graphic">
          <canvas width="600" height="430" tabindex="0" aria-label="평가 요소별 가중치와 점수. 좌우 방향키로 모형을 회전합니다."></canvas>
          <div class="cmp-drag"><svg aria-hidden="true" width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M14 14.5c4-.6 7-2 7-4.5 0-2.7-4.7-5-10-5S1 7.3 1 10s4.7 5 10 5m-3-3 3 3-3 3"/><path d="M11 1v11" stroke-dasharray="2 2"/></svg>드래그하거나 방향키로 회전</div>
        </div>
        <div class="cmp-simulator">
          <div class="cmp-result">
            <div><span>가상 종합점수</span>
              <output aria-live="polite" aria-label="가상 종합점수" aria-describedby="cmp-delta" for="cmp-B cmp-M cmp-E"></output><small> / 100</small>
              <p id="cmp-delta"></p>
            </div>
            <button type="button" class="cmp-reset">예시 복원</button>
          </div>
          <div class="cmp-values">
            ${metrics.map(m=>`<div class="cmp-item" style="--t:${m.color};--ink-tone:${m.ink}">
              <label for="cmp-${m.key}"><strong>${m.label}</strong><span>${percent(m)}</span><b aria-hidden="true"></b></label>
              <input type="range" id="cmp-${m.key}" min="0" max="100" step="1" value="${m.start}" aria-describedby="cmp-hint-${m.key}">
              <div class="cmp-detail"><span id="cmp-hint-${m.key}">${m.hint}</span><strong></strong></div>
            </div>`).join('')}
          </div>
          <p class="cmp-calc" aria-label="가중합 계산식"></p>
          <p class="cmp-foot">필수 조건을 충족하고 감점이 없는 가상 사례입니다. 가중치를 곱한 점수를 더해 소수 첫째 자리까지 표시합니다.</p>
          <a href="/index/smfi/check/" class="cmp-action">내 공간 수익화 진단</a>
        </div>
      </div>
    </div>`;
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const inputs = [...el.querySelectorAll('input')];
  const result = el.querySelector('output');
  const delta = el.querySelector('#cmp-delta');
  const equation = el.querySelector('.cmp-calc');
  const initialAngle = .65;
  let yaw = initialAngle;
  // Orthographic camera around three transparent slabs. Their height encodes
  // weight; the inner fill encodes the proportion awarded for that component.
  function render() {
    if (!ctx) return;
    const ratio = Math.max(1.5,Math.min(3,canvas.clientWidth/600*(window.devicePixelRatio||1)));
    const width = Math.round(600*ratio), height = Math.round(430*ratio);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
    const c=ctx, cx=204, cy=210, half=112, tilt=.34, rise=Math.sqrt(1-tilt*tilt);
    const sin=Math.sin(yaw), cos=Math.cos(yaw);
    c.setTransform(width/600,0,0,height/430,0,0);
    c.clearRect(0,0,600,430);
    function p(x,y,z){return [cx+x*cos-y*sin,cy+(y*cos+x*sin)*tilt-z*rise]}
    function path(nodes,fill,stroke,w=1,close=true){
      c.beginPath();
      nodes.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(close)c.closePath();
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    }
    const line=(nodes,stroke,w=1)=>path(nodes,null,stroke,w,false);
    const face=(z,r=half)=>[p(-r,-r,z),p(r,-r,z),p(r,r,z),p(-r,r,z)];
    const ring=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
    const g=c.createRadialGradient(cx,cy,20,cx,cy,203);
    g.addColorStop(0,'#c2dcff70');g.addColorStop(1,'#c9e4ff00');
    c.fillStyle=g;c.fillRect(0,0,410,430);
    function orbit(z,r,stroke,width,from=0,to=2*Math.PI) {
      c.beginPath();c.ellipse(cx,cy-z*rise,r,r*tilt,0,from+yaw,to+yaw);
      c.lineWidth=width;c.strokeStyle=stroke;c.stroke();
    }
    c.save();
    c.translate(cx,cy+135*rise);
    c.scale(1,tilt);
    const shadow=c.createRadialGradient(0,0,0,0,0,176);
    shadow.addColorStop(0,'#1644da52');shadow.addColorStop(.64,'#5293ee26');shadow.addColorStop(1,'#408aff00');
    ring(0,0,176,shadow);c.restore();
    orbit(-135,184,'#659dffc0',1.25);
    orbit(-135,172,'#408aff60',.9);
    orbit(-135,188,'#3c80f6',2.2,.1,1.3);
    orbit(-135,188,'#3c80f6',2.2,2.8,3.35);
    c.setLineDash([1.5,7]);orbit(-135,195,'#5389f0a0',2);c.setLineDash([]);
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      c.setLineDash([3,4]);line([p(x*half,y*half,-150),p(x*half,y*half,150)],'#6599e78a');c.setLineDash([]);
    }
    for(let i=2;i>=0;i--){
      const m=metrics[i],t=m.glass,top=(1-i)*99+m.weight*77,base=top-m.weight*154;
      const level=base+(top-base)*m.value/100;
      const bottom=face(base), lid=face(top), fill=face(level);
      c.lineJoin='round';
      path(bottom,'#f6fbffb0',t+'88');
      path(bottom,t+'32',t+'aa',1.2);
      const walls=[];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        if((lid[j][1]+lid[k][1])/2 > cy-top*rise)walls.push([j,k]);
        line([bottom[j],lid[j]],t+'99');
      }
      // Only the two front faces are filled. The far faces remain wireframe.
      for(const [j,k] of walls){
        const ramp=c.createLinearGradient(bottom[j][0],0,bottom[k][0],0);
        ramp.addColorStop(0,m.ink+'e6');ramp.addColorStop(.09,t+'ba');
        ramp.addColorStop(.24,t+'60');ramp.addColorStop(.31,'#ffffff55');
        ramp.addColorStop(.55,t+'74');ramp.addColorStop(.94,t+'bb');ramp.addColorStop(1,m.ink+'eb');
        path([bottom[j],bottom[k],lid[k],lid[j]],'#e8f3ffc0',t+'86');
        path([bottom[j],bottom[k],fill[k],fill[j]],ramp,t+'b6',1.2);
        for(let n=1;n<32;n++){
          const a=n/32,interpolate=q=>q[j].map((v,index)=>v+(q[k][index]-v)*a);
          line([interpolate(bottom),interpolate(fill)],n%4?'#ffffff38':'#ffffff88',.85)
        }
      }
      const ramp=c.createLinearGradient(cx-158,cy-level*rise-40,cx+158,cy-level*rise+42);
      ramp.addColorStop(0,t+'bb');ramp.addColorStop(.25,t+'66');ramp.addColorStop(.57,'#ffffff46');ramp.addColorStop(.9,t+'92');ramp.addColorStop(1,t+'bb');
      c.shadowBlur=9*ratio;c.shadowColor=t+'62';
      path(fill,ramp,t+'db',1.35);c.shadowBlur=0;
      for(let n=-7;n<=7;n++){
        const d=n*14;
        line([p(-half,d,level),p(half,d,level)],t+'55',.8);
        line([p(d,-half,level),p(d,half,level)],t+'55',.8);
      }
      path(lid,t+'12',t,1.5);path(face(top,106),null,'#ffffffce',1.3);
      for(const [x,y] of lid){ring(x,y,2.7,t);ring(x,y,1.6,'#fff')}
      const anchor=fill.reduce((a,b)=>b[0]>a[0]?b:a);
      const y=102+i*110;
      line([anchor,[anchor[0]+12,anchor[1]],[395,y],[417,y]],m.color+'ca',1.5);
      ring(...anchor,8,t+'36');ring(...anchor,5.2,m.color);ring(...anchor,3,'#fff');
      c.textBaseline='middle';c.fillStyle='#122948';c.font='640 22px "Pretendard Variable",sans-serif';
      c.fillText(m.label,431,y-14);
      c.fillStyle=m.ink;c.font='715 30px "Pretendard Variable",sans-serif';c.fillText(percent(m),430,y+16);
    }
  }
  function update(){
    const sum=metrics.reduce((subtotal,m,i)=>{
      const input=inputs[i];
      m.value=Number(input.value);
      input.style.setProperty('--pct',m.value+'%');
      const share=contribution(m.value*m.weight)+'점 반영';
      input.setAttribute('aria-valuetext',m.value+'점, 종합점수에 '+share);
      input.parentElement.querySelector('b').textContent=m.value+'점';
      input.parentElement.querySelector('.cmp-detail strong').textContent=share;
      return subtotal+m.value*m.weight;
    },0);
    const points=score(sum).toFixed(1);
    const difference=score(sum)-baseline;
    const change=difference===0 ? '동일' : Math.abs(difference).toFixed(1)+'점 '+(difference>0?'상승':'하락');
    delta.textContent=metrics.every(m=>m.value===m.start)
      ? '점수를 조절해 비교해 보세요.'
      : '처음 '+baseline.toFixed(1)+'점'+(difference===0?'과 동일':'보다 '+change);
    result.textContent=points;
    const relation=Math.abs(sum-score(sum))<1e-8?'  =  ':'  ≈  ';
    equation.textContent=metrics.map(m=>m.value+' × '+m.weight.toFixed(2)).join('  +  ')+relation+points;
    canvas.setAttribute('aria-description',metrics.map(m=>m.label+' 가중치 '+percent(m)+', 입력값 '+m.value+'점').join('. '));
    render();
  }
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,angle:yaw};
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    yaw=drag.angle+(e.clientX-drag.x)*Math.PI*1.6/canvas.clientWidth;
    render();
  });
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/18;render()
  });
  inputs.forEach(input=>input.addEventListener('input',update));
  el.querySelector('.cmp-reset').onclick=()=>{
    yaw=initialAngle;
    metrics.forEach((m,i)=>inputs[i].value=m.start);
    update();
  };
  if(window.ResizeObserver)new ResizeObserver(render).observe(canvas);
  document.fonts?.ready.then(render);
  update();
})();
