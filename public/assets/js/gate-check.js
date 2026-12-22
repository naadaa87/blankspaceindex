/* SCPI 1.1 · 입력한 조건과 참고 기준만 대조한다.
   대장·고시 도면·관할 회신을 조회할 수 없으므로 자동 허가/불가 판정을 하지 않는다. */
(function () {
  'use strict';
  const SEWAGE = {
    food:['일반음식점',60], cafe:['휴게음식점 등',35], office:['사무소·일반 소매점·학원·미용원',15],
    none:['공실·모름',null]
  };
  const PARK = {
    amuse:['위락시설',100], sales:['판매·업무·의료·운동·문화집회시설',150],
    nbh:['제1종·제2종 근린생활시설 · 숙박시설',200], etc:['그 밖의 건축물',300],
    factory:['수련시설·공장',350], unknown:['모름·별도 기준 대상',null]
  };
  const BIZ = {
    food:['일반음식점','food'], cafe:['휴게음식점·제과점','cafe'], shop:['일반 소매점','office'],
    office:['사무소','office'], academy:['학원','office'], beauty:['미용원','office'], other:['그 밖·아직 미정',null]
  };
  const FLOORS = { b1:'지하층', f1:'지상 1층', up:'2층 이상' };
  const YESNO = {yes:'예', no:'아니오', unknown:'모름'};
  const ST = { ok:'특이 표기 없음', warn:'우선 확인', neutral:'추가 확인' };
  const base = {
    biz:'food', area:100, floor:'b1', door:'unknown', duplex:'no', illegal:'unknown',
    useFrom:'nbh', useTo:'same', prev:'none', school:'unknown'
  };
  const fmt = (v, n=4) => v.toLocaleString('ko-KR',{maximumFractionDigits:n});
  const optionsFrom = obj => Object.fromEntries(Object.entries(obj).map(([k,v])=> [k,v[0]]));
  const fields = {
    biz:['계획 업종',optionsFrom(BIZ)], area:['영업장 바닥면적 합계'],
    floor:['영업장이 있는 층',FLOORS], door:['주 출입구와 외부 지면이 직접 이어지나요?',YESNO],
    duplex:['내부 계단으로 연결된 복층인가요?',YESNO], illegal:['대장에 위반건축물 표기가 있나요?',YESNO],
    useFrom:['현재 건축물대장 용도',optionsFrom(PARK)],
    useTo:['변경 예정 용도',{same:'변경 없음',...optionsFrom(PARK)}],
    prev:['직전 용도 · 오수량 비교',optionsFrom(SEWAGE)], school:['주변에 학교가 있나요?',YESNO]
  };

  function evaluate(s) {
    if (!Number.isFinite(s.area) || s.area < 0.0001 || s.area > 1e6) {
      return {error:'영업장 면적에 0.0001~1,000,000㎡ 범위의 숫자를 입력해 주세요.'};
    }
    const g = [];
    function add(n,st,who,doc,note,ask) { g.push({n,st,who,doc,note,ask}); }
    const [business, category] = BIZ[s.biz];
    const biz = s.biz === 'other' ? '계획 중인 업종' : business;
    const floor = FLOORS[s.floor], area = fmt(s.area,8) + '㎡';
    const food = s.biz === 'food' || s.biz === 'cafe';
    const before = PARK[s.useFrom], after = s.useTo === 'same' ? before : PARK[s.useTo];
    const unknown = !before[1] || !after[1], change = !unknown && s.useFrom !== s.useTo && s.useTo !== 'same';

    add('용도지역·조례','neutral','시·군·구 도시계획 부서','토지이용계획확인서',
      '주소별 용도지역, 지구단위계획과 조례를 대조해야 합니다. 이 화면에서는 주소를 조회하지 않습니다.',
      '이 주소의 용도지역과 지구단위계획에서 ' + biz + ' 영업에 어떤 제한이 있나요?');

    add('건물 용도',change?'warn':'neutral','시·군·구 건축 부서','건축물대장·층별 평면도',
      unknown ? '대장 용도나 변경 후 용도가 확정되지 않았습니다. 먼저 용도 분류를 확인하세요.'
        : change ? before[0]+'에서 '+after[0]+'로 변경할 계획입니다. 주차·오수 기준도 함께 확인하세요.'
        : '현재 선택한 용도는 '+before[0]+'입니다. 같은 분류 안에서도 업종별 세부 용도와 필요한 절차가 다를 수 있습니다.',
      '해당 호실에서 '+biz+' 영업을 하려면 용도변경이나 대장 기재 변경이 필요한가요?');

    add('위반건축물 표기',s.illegal==='yes'?'warn':s.illegal==='no'?'ok':'neutral',
      '시·군·구 건축 부서','최신 건축물대장·시정 내역',
      s.illegal==='yes' ? '위반건축물 표기가 있다고 답했습니다. 시정명령의 이행과 허가 제한 요청 여부를 먼저 확인하세요.'
      : s.illegal==='no' ? '표기가 없다는 사용자 응답입니다. 대장 원본이나 실제 증축·구획 상태를 확인한 결과는 아닙니다.'
      : '위반 표기 여부를 확인하지 못했습니다. 건축물대장과 현장 상태를 대조하세요.',
      s.illegal==='no' ? '' : '위반 내역과 시정명령 이행 여부, 건축법 제79조에 따른 영업 제한 요청이 있는지 확인해 주시겠습니까?');

    const old = SEWAGE[s.prev][1], now = category && SEWAGE[category][1];
    const rising = old && now && now > old;
    let water = '업종이 정해지지 않아 산정량을 표시하지 않습니다.';
    if (now) {
      water = area+' × 하루 '+now+'L/㎡를 적용한 예시는 하루 '+fmt(s.area*now,2)+'L입니다. ';
      if (old) water += '직전 용도와 비교해 '+(old===now?'같습니다. ': '하루 '+fmt(Math.abs(now-old)*s.area,2)+'L '+(rising?'증가':'감소')+'합니다. ');
      water += '실제 적용 면적과 세부 업종, 옥외영업장 및 공공하수도 연결 여부를 확인하세요. 정화조 처리대상인원은 별도 산정합니다.';
    }
    add('정화조·오수',rising?'warn':'neutral','시·군·구 하수 담당','시설 신고서·건물 전체 산정표',
      water,'현재 용도를 '+biz+'으로 바꿨을 때 건물 전체 오수 처리량과 정화조 처리대상인원에 여유가 있나요?');

    let park = unknown ? '용도 분류를 확정한 뒤 추가 주차 수요를 계산하세요.' : '현재 입력된 대분류에 변화가 없습니다. 세부 용도와 조례상 기준을 확인하세요.';
    let more = false;
    if (change) {
      const from = s.area/before[1], to = s.area/after[1];
      more = to > from;
      park = '시설면적을 입력 면적과 같다고 가정한 단순 비교입니다. '+before[1]+'㎡당 1대에서 '+after[1]+'㎡당 1대로 바뀌면 '+
        fmt(from,3)+'대 → '+fmt(to,3)+'대입니다. 실제 의무 대수는 세부 용도, 공용면적, 조례, 건물 전체 합산과 끝수 처리에 따라 달라집니다.';
    }
    add('주차',more?'warn':'neutral','시·군·구 주차 담당','부설주차장 도면·설치 현황',
      park,'계획 용도에 맞는 시설면적과 조례 기준으로 산정할 때 주차장을 추가 확보해야 하나요?');

    let flag='neutral', fire, ask;
    if (food) {
      const threshold = s.floor==='b1'?66:100;
      const above = s.area >= threshold;
      const near = Math.abs(s.area-threshold)<0.00000001 && s.area!==threshold;
      const intro = floor+' 영업장 면적은 '+area+'입니다. '+(above?'면적 기준('+threshold+'㎡ 이상)에 해당합니다. ':'입력값이 '+threshold+'㎡ 미만입니다. ');
      if (!above) {
        fire = intro+'신고 면적과 실제 영업장 바닥면적 합계가 일치하는지, 다른 소방·피난 요건이 있는지 확인하세요.';
        ask = '도면상 면적과 층을 기준으로 다중이용업에 해당하나요? 별도로 필요한 피난 시설은 무엇인가요?';
      } else if (s.duplex==='yes') {
        flag='warn';
        fire=intro+'내부 계단으로 연결된 복층으로 답했습니다. 출입구가 외부 지면에 연결되더라도 복층 관련 규정을 먼저 검토하세요.';
        ask='내부 계단이 있는 복층에서 다중이용업 해당 여부와 완비증명에 필요한 시설을 확인해 주시겠습니까?';
      } else if (s.door==='unknown' || s.duplex==='unknown') {
        fire=intro+'주 출입구의 외부 지면 직접 연결 여부 또는 내부 계단 구조가 미확인입니다. 도면과 출입구 사진으로 예외 적용 여부를 확인하세요.';
        ask='주 출입구가 외부 지면과 직접 연결되는지, 내부 계단과 층 구조를 고려하면 다중이용업 제외 조건이 적용되는지 확인해 주시겠습니까?';
      } else if (s.door==='yes') {
        fire=intro+'외부 지면과 직접 연결된 주 출입구가 있다고 답했습니다. '+(s.floor==='f1'?'1층 출입구와 실제 동선을':'층 표기와 별도로 지상과 직접 접하는 층인지')+' 도면에서 검토해야 합니다.';
        ask='출입구, 층의 지면 접촉과 내부 구조를 확인했을 때 다중이용업 제외 조건에 해당하나요?';
      } else {
        flag='warn';
        fire=intro+'주 출입구가 외부 지면과 직접 연결되지 않는다고 답했습니다. 공사 전에 다중이용업 해당 여부와 안전시설을 확인하세요.';
        ask='주 출입구가 외부 지면과 바로 연결되지 않습니다. 안전시설 설치신고와 완비증명이 필요한가요?';
      }
      if (near) fire+=' 화면 표시는 반올림되며 비교에는 입력 원값을 씁니다.';
    } else {
      fire = s.biz==='academy' ? '학원은 수용인원과 같은 건물의 다른 시설을 추가 확인해야 합니다.' : '업종별 적용 기준과 건물 전체의 소방·피난 요건을 확인하세요.';
      ask=biz+'에 적용되는 소방·피난 시설 기준과 추가로 제출할 자료가 무엇인가요?';
    }
    add('소방·피난',flag,'관할 소방서','층별 평면도·출입구 사진',fire, floor+' '+area+'입니다. '+ask);

    add('학교 주변 제한',s.school==='yes'?'warn':'neutral','교육지원청','교육환경보호구역 고시 도면',
      '학교 인접 여부는 사용자가 입력한 정보입니다. 학교 경계와 출입문, 설립예정지를 포함한 고시 도면으로 보호구역을 확인하세요.',
      '이 주소가 교육환경보호구역에 포함되나요? '+biz+' 영업은 금지 또는 심의 대상인가요?');
    add('지역 개별 규정','neutral','시·군·구 영업 담당','업종별 신고서·자치법규',
      '세부 업태와 지역이 정해져야 적용 조례와 신고 서류를 확인할 수 있습니다.',
      biz+' 영업에 적용되는 추가 요건, 관할 부서와 구비 서류를 알려 주시겠습니까?');

    return {g,food,summary:business+' · '+floor+' · '+area};
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports={evaluate,base}; return; }
  const app = document.getElementById('gate-app');
  if (!app) return;

  function field([key,[title,options]]) {
    const el = key==='area'
      ? '<input class="wiz__input" type="number" data-s="area" inputmode="decimal" value="100" min="0.0001" max="1000000" step="any" required><b>㎡</b>'
      : '<select class="wiz__input" data-s="'+key+'">'+Object.entries(options).map(([value,text])=>
         '<option value="'+value+'"'+ (value===base[key]?' selected':'')+'>'+text+'</option>').join('')+'</select>';
    return '<label class="calc-fld"><span class="calc-fld__lbl">'+title+'</span><span class="calc-fld__in">'+el+'</span></label>';
  }
  app.innerHTML = `<div class="calc">
    <div class="calc__in">
      <div class="calc__head"><p class="eyebrow">01 &nbsp; 업종과 영업장 조건</p></div>
      <div class="calc__grid">${Object.entries(fields).map(field).join('')}</div>
      <p class="calc__note">초기값은 가상의 예시입니다. 확인하지 못한 조건은 ‘모름’을 선택하세요. 면적은 영업장 기준으로 입력하며 주차와 오수 산정에는 다른 면적이 적용될 수 있습니다.</p>
      <div class="rg-actions"><button type="button" class="btn btn--ghost btn--sm" id="gate-reset">예시 복원</button><a class="link-arrow" href="#gate-result">여덟 관문 보기</a></div>
      <p class="rg-message" role="status"></p>
    </div>
    <div class="calc__out" id="gate-result" tabindex="-1"></div>
  </div>`;

  const output=app.querySelector('#gate-result'), area = app.querySelector('[data-s="area"]');
  let example=true;
  function render() {
    const s = {};
    app.querySelectorAll('[data-s]').forEach(el=>{s[el.dataset.s] = el===area ? el.valueAsNumber : el.value;});
    const {error,g,food,summary}=evaluate(s);
    const paper = app.querySelector('.bsi-paper');
    if (paper) paper.remove();
    const message = app.querySelector('.rg-message');
    message.textContent=error||'';
    if (error) {
      area.setAttribute('aria-invalid','true');
      output.innerHTML='<p class="calc__limit">면적을 확인하면 다음 단계와 질문 목록이 나타납니다.</p>';
      return;
    }
    area.removeAttribute('aria-invalid');
    const tally={warn:0,neutral:0,ok:0};
    g.forEach(x=>{tally[x.st]++;});
    const priority=g.filter(x=>x.st==='warn');
    const first=priority[0]||g.find(x=>x.ask);
    const today = new Date().toLocaleDateString('ko-KR');
    const title=priority.length?'우선 확인 '+priority.length+'건 · 판단 보류':'추가 확인 필요 · 판단 보류';
    const details='출입구 직결 '+YESNO[s.door]+' · 내부 계단 복층 '+YESNO[s.duplex]+' · 위반 표기 '+YESNO[s.illegal]+' · 학교 인접 '+YESNO[s.school];
    const label=example?'예시 조건':'사용자 응답';
    const asks=[...priority,...g.filter(x=>x.st!=='warn'&&x.ask)];
    const task = food ? '현장에서는 배기 덕트 경로와 외벽·옥상 사용 동의도 따로 확인하세요.' : '업종에 필요한 전력·급배수와 실제 피난 동선을 현장에서도 확인하세요.';
    const opened=new Set(Array.from(output.querySelectorAll('details[open]')).map(el=>el.id));
    const isFirst=!output.querySelector('details');
    const messageText = '영업 허가 여부는 관할 기관에서 결정합니다. 대장·조례·회신 원본을 조회하지 않은 사전 점검입니다.';
    const rowClass=st=>'rg-status rg-status--'+st;
    output.innerHTML=`<div class="rg-summary">
      <span class="rg-kicker">SCPI 1.1 &nbsp; / &nbsp; ${label} · 8개 관문</span>
      <h2 class="rg-gate-title">${title}</h2><p>${summary}</p><p>${details}</p>
      <div class="rg-meter" aria-hidden="true">${g.map((x,i)=>'<i class="'+rowClass(x.st)+'">'+(i+1)+'</i>').join('')}</div>
      <p class="rg-counts">${Object.keys(tally).map(k=>'<span>'+ST[k]+' <b>'+tally[k]+'</b></span>').join('')}</p>
      <div class="rg-summary__line"><span>먼저 준비할 자료</span><strong>${first.doc}</strong></div>
      <p>${first.n} · ${first.who}</p>
      <button type="button" class="btn btn--ghost btn--sm" data-bsi-print>점검표 1장 인쇄 · PDF 저장</button>
    </div>
    <div class="calc__limit"><p>${messageText} ${task}</p></div>
    <div class="rg-actions"><h3 class="rg-heading">관문별 근거와 질문</h3><button type="button" class="rg-text-btn" id="gate-all">모두 펼치기</button></div>
    <div class="calc__gates">
      ${g.map((x,i)=>`<details class="rg-gate" id="scpi-${i+1}" ${(isFirst ? x===first : opened.has('scpi-'+(i+1)))?'open':''}>
        <summary><span>0${i+1}</span><strong>${x.n}</strong><b class="${rowClass(x.st)}">${ST[x.st]}</b></summary>
        <div class="rg-detail"><p>${x.note}</p><p><b>${x.who}</b> · ${x.doc}</p>
          ${x.ask?'<div class="calc-gate__ask"><span>확인할 질문</span>'+x.ask+'</div>':''}
        </div>
      </details>`).join('')}
    </div>
    <div class="calc__equiv"><div class="calc__equiv-head"><h3>관할 문의용 질문 ${asks.length}개</h3>
      <button class="btn btn--ghost btn--sm" type="button" id="gate-copy">질문 전체 복사</button></div>
      <p class="calc__note">접수할 주소와 호실을 별도로 기재하고 해당 기관의 질문만 골라 사용하세요.</p>
      <p id="gate-feedback" role="status"></p><textarea hidden readonly aria-label="복사용 질문 목록"></textarea></div>
    <div class="calc__cta"><a class="btn btn--primary" href="/apply/?index=business" data-kpi="업종 허가 진단 신청 · 간이 체험">관할 확인 포함 진단 신청</a>
      <a class="btn btn--ghost" href="/index/business/">여덟 관문 설명 보기</a></div>
    <div class="calc__cmp"><span class="lbl">참고 기준 · 국가법령정보센터</span>
      <p>오수는 환경부고시 제2025-165호 별표, 주차는 2026. 8. 25. 개정 별표의 일부 분류로 단순 비교했습니다. 예외와 지역별 기준은 계약 전에 관할과 확인하세요.</p>
      <p class="rg-links">
        <a href="https://law.go.kr/LSW/flDownload.do?flSeq=157950723">오수발생량 산정표</a>
        <a href="https://www.law.go.kr/LSW/flDownload.do?flSeq=168526235">부설주차장 설치기준</a>
        <a href="https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1032281923">다중이용업소법 시행령 제2조</a>
        <a href="https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&amp;lsJoLnkSeq=1032218689">건축법 제79조</a>
        <a href="https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1015133173">교육환경법 제8조</a>
      </p>
    </div>`;
    const all = output.querySelector('#gate-all'), items=Array.from(output.querySelectorAll('details'));
    const sync = ()=> {all.textContent = items.every(el=>el.open) ? '모두 접기':'모두 펼치기';};
    items.forEach(el=>el.addEventListener('toggle',sync));
    sync();
    all.addEventListener('click',()=> {
      const expand=!items.every(el=>el.open);
      items.forEach(el=>{el.open=expand;});sync();
    });
    const copy=output.querySelector('#gate-copy'), feedback=output.querySelector('#gate-feedback');
    const text = summary+' · '+details+'\n\n'+asks.map((x,i)=>(i+1)+'. ['+x.who+'] '+x.ask).join('\n\n');
    copy.addEventListener('click',async()=>{
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent='질문 목록을 복사했습니다.';
      } catch (_) {
        const box=output.querySelector('textarea');
        if (!box) return;
        box.value=text;box.hidden=false;box.focus();box.select();
        feedback.textContent='아래 선택한 문장을 직접 복사해 주세요.';
      }
    });
    app.insertAdjacentHTML('beforeend',`<section class="bsi-paper">
      <p>BLANK SPACE INDEX &nbsp; / &nbsp; SCPI 1.1 &nbsp; / &nbsp; ${label} · 무료 사전 점검</p>
      <h1>${title}</h1><p>${summary}<br>${details}</p>
      <h2>관문별 확인처와 준비 자료</h2>
      <table><thead><tr><th>관문</th><th>상태</th><th>문의처</th><th>준비 자료</th></tr></thead><tbody>
      ${g.map((x,i)=>'<tr><th>'+(i+1)+'. '+x.n+'</th><td>'+ST[x.st]+'</td><td>'+x.who+'</td><td>'+x.doc+'</td></tr>').join('')}
      </tbody></table>
      <h2>먼저 물어볼 질문</h2>
      <ul>${asks.slice(0,3).map(x=>'<li><b>'+x.n+'</b> · '+x.ask+'</li>').join('')}</ul>
      <p>${task}</p><p class="paper-foot">${messageText} · ${today}</p>
    </section>`);
  }
  app.addEventListener('input',()=>{example=false;render();});
  app.querySelector('#gate-reset').addEventListener('click',()=>{
    app.querySelectorAll('[data-s]').forEach(el=>{el.value=base[el.dataset.s];});
    example=true;output.innerHTML='';render();
  });
  render();
  try {
    var sent = false;
    app.addEventListener('input', function () {
      if (sent) return;
      sent = true;
      var b = JSON.stringify({ e: 'index_try', i: 'business', p: location.pathname });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([b], { type: 'application/json' }));
    });
  } catch (_) {}
})();
