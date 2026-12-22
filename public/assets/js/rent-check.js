/* SRVI 2.1 · 사용자 가정으로 환산하는 무료 계산기. 비교 사례가 없으므로 시장 판정은 하지 않는다. */
(function () {
  'use strict';
  const PY = 3.305785;
  const base = { area:52, deposit:5000, rent:320, fee:15, free:0, term:24, rate:3, premium:0, cut:5 };
  const fields = {
    area: ['전용면적', '㎡', 0.0001, 1e6],
    rent: ['월세', '만 원', 0, 1e7],
    deposit: ['보증금', '만 원', 0, 1e8],
    fee: ['월 관리비', '만 원', 0, 1e7],
    free: ['렌트프리', '개월', 0, 1200],
    term: ['계약 기간', '개월', 1, 1200],
    rate: ['연 전환율', '%', 0, 100],
    premium: ['권리금', '만 원', 0, 1e8],
    cut: ['목표 인하율', '%', 0, 50]
  };
  const number = (n, digits = 0) => n.toLocaleString('ko-KR', { maximumFractionDigits:digits });
  const won = (n) => number(Math.round(n) || 0) + '원';
  const months = (n) => number(n, 4) + '개월';

  // 기준 단위는 ㎡, 입력 통화는 만 원. 월 평균·계약 총액은 원 단위 미반올림 값으로 비교한다.
  function calculate(f) {
    for (const [k,[title,unit,min,max]] of Object.entries(fields)) {
      if (!Number.isFinite(f[k]) || f[k] < min || f[k] > max || (k === 'term' && !Number.isInteger(f[k]))) {
        return { key:k, error:title + ' 항목에 ' + number(min,4) + '~' + number(max) + unit + (k === 'term' ? ' 사이 정수를' : ' 범위의 숫자를') + ' 입력해 주세요.' };
      }
    }
    if (f.free > f.term) return {key:'free',error:'무상 기간이 계약 기간보다 깁니다. 렌트프리 개월 수를 확인해 주세요.'};
    const R = f.rent * 10000, D = f.deposit * 10000, M = f.fee * 10000, P = f.premium * 10000;
    const T = f.term, F = f.free, share = (T - F) / T;
    const dep = D * (f.rate / 100) / 12, free = R * F / T;
    const cash = R * share, enr = cash + dep, total = enr + M + P / T;
    const cut = enr * (f.cut / 100), target = enr - cut;
    const stop = F >= T ? '계약 전체가 무상 기간입니다. 월세를 받는 기간이 없어 등가안을 계산할 수 없습니다.'
      : !R ? '월세가 0원입니다. 명목 인하와 추가 무상 기간은 계산할 수 없습니다.'
      : cut > cash + 1e-7 ? '목표 인하액이 계약상 받을 월세보다 큽니다. 인하율을 낮추거나 보증금 조건을 다시 검토하세요.'
      : !cut ? '인하율을 올리면 같은 목표를 달성하는 협상안을 비교할 수 있습니다.' : '';
    const alternatives = stop ? null : {
      rent:Math.max(0, R - cut / share), extra:Math.min(T - F, cut * T / R), support:cut * T
    };
    return { R,D,M,P,T,F,dep,free,cash,enr,total,cut,target,stop,alternatives };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { calculate, base }; return; }
  const app = document.getElementById('rent-app');
  if (!app) return;
  let unit = 'sqm', areaSqm = base.area, example = true;
  function field(key) {
    const [title, suffix, min, max] = fields[key];
    return `<label class="calc-fld"><span class="calc-fld__lbl">${title}</span>
      <span class="calc-fld__in"><input class="wiz__input" type="number" inputmode="${key==='term'?'numeric':'decimal'}"
        data-k="${key}" min="${min}" max="${max}" step="${key==='term'?'1':'any'}" value="${base[key]}" required>
      <b>${suffix}</b></span></label>`;
  }

  app.innerHTML = `<div class="calc">
    <div class="calc__in">
      <div class="calc__head"><p class="eyebrow">01 &nbsp; 계약 조건</p>
        <div class="calc__unit" role="group" aria-label="전용면적 단위">
          <button type="button" class="calc__unit-b is-on" data-unit="sqm" aria-pressed="true">㎡</button>
          <button type="button" class="calc__unit-b" data-unit="py" aria-pressed="false">평</button>
        </div>
      </div>
      <div class="calc__grid">${Object.keys(fields).filter(k => k !== 'cut').map(field).join('')}</div>
      <p class="calc__note">처음 보이는 숫자는 예시입니다. 연 전환율은 보증금을 월 비용으로 바꾸는 가정값입니다. 권리금이 없다면 0을 입력하세요.</p>
      <div class="rg-adjust">${field('cut')}
        <input type="range" min="0" max="50" value="${base.cut}" step="0.5" aria-label="목표 인하율 조절" id="rent-range">
      </div>
      <div class="rg-actions">
        <button type="button" class="btn btn--ghost btn--sm" id="rent-reset">예시 복원</button>
        <a class="link-arrow" href="#rent-result">환산 결과 보기</a>
      </div>
      <p class="rg-message" role="status"></p>
    </div>
    <div class="calc__out" id="rent-result" tabindex="-1"></div>
  </div>`;
  const output = app.querySelector('#rent-result'), slider = app.querySelector('#rent-range');
  const input = k => app.querySelector('[data-k="' + k + '"]');
  const amountRow = (k,v,t) => '<tr><th scope="row">'+k+'</th><td>'+won(v)+'</td><td>'+won(v*t)+'</td></tr>';
  function draw() {
    const f = {};
    Object.keys(fields).forEach(k => {
      const el = input(k);
      el.removeAttribute('aria-invalid');
      f[k] = k === 'area' ? areaSqm : el.valueAsNumber;
    });
    const r = calculate(f);
    const msg = app.querySelector('.rg-message');
    const old = app.querySelector('.bsi-paper');
    if (old) old.remove();
    if (r.error) {
      input(r.key).setAttribute('aria-invalid','true');
      msg.textContent = r.key==='area' && unit==='py'
        ? '평으로 입력한 면적을 환산했을 때 0.0001~1,000,000㎡ 사이여야 합니다.'
        : r.error;
      output.innerHTML = '<p class="calc__limit">계약 조건을 확인하면 환산 결과와 인쇄 버튼이 나타납니다.</p>';
      return;
    }
    msg.textContent = '';
    const {R,D,M,P,T,F,dep,free,cash,enr,total,cut,target,stop,alternatives:a} = r;
    const unitCost = won(enr / f.area) + '/㎡ · ' + won(enr * PY / f.area) + '/평';
    const type = example ? '예시 조건' : '입력 조건';
    const diff = Math.round(enr-R);
    const delta = !diff ? '명목 월세와 동일' : '명목 월세보다 ' + won(Math.abs(diff)) + (diff>0?' 높음':' 낮음');
    const chart = [['명목 월세',R],['평균 월세 수취액',cash],['유효임대료',enr],['총점유비',total]].map(([n,v]) =>
      `<div class="rg-bar"><span>${n}</span><strong>${won(v)}</strong><div aria-hidden="true"><i style="width:${100*v/Math.max(R,total,1)}%"></i></div></div>`).join('');
    const amounts = `<table class="calc__t rg-totals"><caption class="sr-only">월평균과 계약 기간 전체 비용</caption>
      <thead><tr><th scope="col">구분</th><th scope="col">월평균</th><th scope="col">${T}개월 합계</th></tr></thead>
      <tbody>${amountRow('명목 월세',R,T)}${amountRow('무상 차감',-free,T)}
      ${amountRow('월세 수취액',cash,T)}${amountRow('보증금 환산',dep,T)}${amountRow('유효임대료',enr,T)}
      ${amountRow('관리비',M,T)}${amountRow('권리금 환산',P/T,T)}${amountRow('총점유비',total,T)}</tbody></table>`;
    let offers = '<p class="calc__equiv-sub">'+stop+'</p>';
    if (a) {
      const whole = Math.floor(a.extra + 1e-9), rem = Math.max(0, a.support - whole * R);
      offers = `<p class="calc__equiv-sub">유효임대료를 <b>${f.cut}%</b> 낮추면 월 <b>${won(target)}</b>입니다. 인하액은 월평균 ${won(cut)}, 계약 전체 ${won(a.support)}입니다. 아래 세 가지 중 하나를 선택하세요.</p>
        <table class="calc__t calc__t--equiv"><thead><tr><th scope="col">방법</th><th scope="col">변경 조건 · 보증금 유지</th></tr></thead><tbody>
        <tr><th scope="row">월세 조정</th><td>월 <b>${won(a.rent)}</b><em>기존 무상 ${months(F)} 유지</em></td></tr>
        <tr><th scope="row">추가 무상</th><td>약 <b>${months(a.extra)}</b> 추가<em>월세 유지 · 총 ${months(a.extra+F)} 무상${rem >= 0.5 ? '<br>정수 단위로 협의하면 추가 ' + whole + '개월과 잔액 ' + won(rem) + ' 지원' : ''}</em></td></tr>
        <tr><th scope="row">일시 지원</th><td>총 <b>${won(a.support)}</b><em>월세와 무상 기간 모두 유지</em></td></tr></tbody></table>`;
    }
    const printOffers = a ? `<p>목표 월 ${won(target)} · 계약 전체 ${won(a.support)} 인하</p>
      <ul><li>월세 조정안 · 월 ${won(a.rent)}, 기존 무상 기간 유지</li>
      <li>무상 연장안 · 월세 유지, 약 ${months(a.extra)} 추가 면제</li>
      <li>일시 지원안 · 현 조건 유지, ${won(a.support)} 일시 지원</li></ul>`
      : '<p>'+stop+'</p>';
    const foot = '계약 기간에 관리비를 매월 내고 권리금은 전액 소진한다고 가정했습니다. 부가세·이자 변동·현금 지급 시점의 차이는 제외했습니다. 표시는 원 단위로 반올림합니다.';
    output.innerHTML = `<div class="rg-summary">
      <span class="rg-kicker">SRVI 2.1 &nbsp; / &nbsp; ${type} · 시장 비교 미실시</span>
      <h2>월 유효임대료</h2><strong class="calc__big">${won(enr)}</strong>
      <p>${delta} · 전용 ${number(f.area,4)}㎡ 기준</p><p>${unitCost}</p>
      <div class="rg-summary__line"><span>관리비·권리금 포함 월 총점유비</span><strong>${won(total)}</strong></div>
      <button type="button" class="btn btn--ghost btn--sm" data-bsi-print>요약 1장 인쇄 · PDF 저장</button>
    </div>
    <div class="calc__equiv"><h3 class="rg-heading">월세부터 총점유비까지</h3><div class="rg-bars">${chart}</div>
      <p class="calc__equiv-sub">임대인이 월세로 받는 총액은 ${won(cash*T)}입니다. 유효임대료는 이 금액을 ${T}개월로 나누고 보증금의 월 환산액 ${won(dep)}을 더합니다.</p>
      ${amounts}<p class="calc__note">${foot}</p>
    </div>
    <div class="calc__equiv"><h3 class="rg-heading">협상 조건 비교</h3>${offers}
      <button type="button" class="rg-text-btn" id="rent-revise">목표 인하율 다시 설정 ↑</button></div>
    <div class="calc__cmp"><span class="lbl">한 달을 무상으로 내주면</span>
      <p>월세 한 달에 해당하는 ${won(R)}을 계약 기간으로 나누면 월평균 ${won(R/T)}입니다. 공실을 한 달 더 유지할 때는 받지 못하는 월세 외에 관리비 부담과 새 계약 시작일도 함께 비교하세요.</p></div>
    <div class="calc__limit"><p>유사 계약을 대조하지 않은 계산입니다. 시장 적정성은 같은 면적 기준과 층, 계약 시점의 사례를 확보한 뒤 검토하세요. 신청서로 입력 금액이 전달되지 않습니다.</p></div>
    <div class="calc__cta">
      <a class="btn btn--primary" href="/apply/?index=rent" data-kpi="적정임대료 진단 신청 · 간이 체험">적정임대료 진단 신청</a>
      <a class="btn btn--ghost" href="/samples/rent/">5쪽 샘플 보기</a>
    </div>`;
    app.insertAdjacentHTML('beforeend', `<section class="bsi-paper">
      <p>BLANK SPACE INDEX &nbsp; / &nbsp; SRVI 2.1 &nbsp; / &nbsp; ${type} · 무료 환산</p>
      <h1>월 유효임대료 ${won(enr)}</h1><p>${delta} &nbsp; · &nbsp; ${unitCost}</p>
      <h2>계약 조건</h2>
      <p>전용 ${number(f.area,4)}㎡ · 보증금 ${won(D)} · 전환율 연 ${f.rate}% · 월세 ${won(R)}<br>
      관리비 월 ${won(M)} · 권리금 ${won(P)} · 계약 ${months(T)} 중 무상 ${months(F)}</p>
      <h2>계약 기간 환산</h2>${amounts.replace('class="calc__t rg-totals"','')}
      <h2>협상안 비교 · 아래 중 한 가지 선택 · 목표 인하율 ${f.cut}%</h2>${printOffers}
      <p class="paper-foot">시장 비교 미실시 · 관리비 매월 지급, 권리금 전액 소진 가정 · 부가세·시점 차이 제외 · 원 단위 반올림 · ${new Date().toLocaleDateString('ko-KR')}</p>
    </section>`);
  }
  function switchUnit(next) {
    unit = next;
    const el = input('area');
    const unitScale = unit === 'py' ? PY : 1;
    el.min = fields.area[2] / unitScale;
    el.max = fields.area[3] / unitScale;
    if (Number.isFinite(areaSqm)) el.value = Number((areaSqm / unitScale).toPrecision(12));
    el.nextElementSibling.textContent = unit==='py'?'평':'㎡';
    app.querySelectorAll('[data-unit]').forEach(b => {
      b.classList.toggle('is-on', b.dataset.unit===unit);
      b.setAttribute('aria-pressed',String(b.dataset.unit===unit));
    });
  }
  app.addEventListener('input', e => {
    const el=e.target;
    if (el===slider) input('cut').value = el.value;
    else if (el===input('cut') && Number.isFinite(el.valueAsNumber)) slider.value = el.value;
    else if (el===input('area')) areaSqm = el.valueAsNumber * (unit==='py'?PY:1);
    example=false;
    draw();
  });
  app.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.unit) switchUnit(el.dataset.unit);
    if (el.id==='rent-revise') input('cut').focus();
    if (el.id==='rent-reset') {
      for (const k in base) input(k).value = base[k];
      slider.value=base.cut; areaSqm=base.area; example=true;
      switchUnit('sqm'); draw();
    }
  });
  draw();
  /* 계측 — 단계만 보낸다 (응답값·금액은 싣지 않는다) */
  try {
    var sent = false;
    app.addEventListener('input', function () {
      if (sent) return;
      sent = true;
      var b = JSON.stringify({ e: 'index_try', i: 'rent', p: location.pathname });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([b], { type: 'application/json' }));
    });
  } catch (_) {}
})();
