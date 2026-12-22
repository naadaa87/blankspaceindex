/* =====================================================================
   smfi-check.js — SMFI 예비 진단 화면 층
   계산은 smfi-engine.js가, 데이터는 smfi-data.js가 맡는다.
   이 파일은 묻고 보여 주기만 한다 — 점수를 만들거나 고치지 않는다.
   응답은 서버로 전송·저장되지 않고 이 브라우저 안에서만 계산된다.
   ===================================================================== */
(function () {
  'use strict';
  var app = document.getElementById('smfi-app');
  if (!app || !window.SMFI_DATA || !window.SMFI_ENGINE) return;

  var D = window.SMFI_DATA, E = window.SMFI_ENGINE;
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { step: 0, basic: {}, gates: {}, answers: {}, result: null };

  var USES = [
    { v: 'ok', label: '확인했고, 검토 중인 용도에 맞습니다' },
    { v: 'change', label: '맞지 않아 용도변경이 필요합니다' },
    { v: 'unknown', label: '아직 확인하지 못했습니다' },
  ];
  var FLOORS = [
    { v: -1, label: '지하' }, { v: 1, label: '1층' },
    { v: 2, label: '2층' }, { v: 3, label: '3층' }, { v: 4, label: '4층 이상' },
  ];

  /* ── 화면 구성: 기본정보 → 게이트 6 → 문항 20(영역별 2) → 결과 ── */
  function flow() {
    var f = [{ type: 'basic' }];
    D.GATES.forEach(function (g) { f.push({ type: 'gate', g: g }); });
    D.AREAS.forEach(function (a) {
      var qs = D.QUESTIONS.filter(function (q) { return q.area === a.id; });
      f.push({ type: 'area', area: a, qs: qs });
    });
    f.push({ type: 'result' });
    return f;
  }
  var F = flow();

  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function num(v) { return (Math.round(v * 10) / 10).toLocaleString('ko-KR'); }
  function man(v) { return Number(v).toLocaleString('ko-KR'); }

  /* ── 진행 표시 ── */
  function head(label, pct) {
    return '<div class="wiz__top">' +
      (state.step > 0 ? '<button type="button" class="wiz__back" data-back>&larr; 이전</button>' : '<span></span>') +
      '<span class="wiz__addr">' + (state.basic.name ? esc(state.basic.name) : '') + '</span></div>' +
      '<div class="wiz__meta"><span class="lbl">' + label + '</span><span class="lbl" style="color:var(--slate);">응답은 저장되지 않습니다</span></div>' +
      '<div class="wiz__bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>';
  }

  /* ── 1. 기본 정보 ── */
  function screenBasic() {
    var b = state.basic;
    return el('<div class="wiz__screen">' + head('기본 정보', 0) +
      '<h2 class="wiz__q">공간의 조건을 알려 주세요</h2>' +
      '<p class="wiz__hint">전용면적과 월 비용을 입력해 주세요. 모델별 수지는 부가세를 제외한 금액으로 비교합니다.</p>' +
      '<form class="smfi-form" data-basic>' +
        '<label class="fld"><span>공간 별칭 <em>선택 · 요약에 포함</em></span>' +
          '<input class="wiz__input" name="name" type="text" maxlength="48" autocomplete="off" placeholder="예) ○○동 상가 2층" value="' + esc(b.name || '') + '"></label>' +
        '<div class="fld-row sx-meters">' +
          '<label class="fld"><span>전용면적</span><input class="wiz__input" name="area" type="number" min="0.01" step="any" required placeholder="60" value="' + (b.area || '') + '"></label>' +
          '<label class="fld"><span>단위</span><select class="wiz__input" name="areaUnit"><option value="sqm">㎡</option><option value="py"' + (b.areaUnit === 'py' ? ' selected' : '') + '>평</option></select></label>' +
          '<label class="fld"><span>층</span><select class="wiz__input" name="floor" required>' +
            '<option value="">선택</option>' +
            FLOORS.map(function (f) { return '<option value="' + f.v + '"' + (String(b.floor) === String(f.v) ? ' selected' : '') + '>' + f.label + '</option>'; }).join('') +
          '</select></label>' +
        '</div>' +
        '<output class="sx-help" data-area-hint>전용면적 5~3,000㎡ 이내</output>' +
        '<div class="fld-row">' +
          '<label class="fld"><span>월 임대료 <em>만원</em></span><input class="wiz__input" name="rent" type="number" min="0" max="100000" step="1" required placeholder="300" value="' + (b.rent == null ? '' : b.rent) + '"></label>' +
          '<label class="fld"><span>월 관리비 <em>만원</em></span><input class="wiz__input" name="maintenance" type="number" min="0" max="100000" step="1" required placeholder="없으면 0" value="' + (b.maintenance == null ? '' : b.maintenance) + '"></label>' +
        '</div>' +
        '<div class="fld-row">' +
          '<label class="fld"><span>기타 월 고정비 <em>만원</em></span><input class="wiz__input" name="other" type="number" min="0" max="100000" step="1" placeholder="비우면 개산" value="' + (b.other == null ? '' : b.other) + '"></label>' +
          '<label class="fld"><span>회수 목표 <em>영업 개월</em></span><input class="wiz__input" name="months" type="number" min="1" max="240" step="1" required value="' + (b.months || 36) + '"></label>' +
        '</div>' +
        '<p class="sx-help" data-cost-hint>기타 고정비는 월세와 관리비를 제외한 인건비·청소비 등입니다. 월세가 없으면 꼭 입력하세요.</p>' +
        '<label class="fld"><span>건축물 용도 확인 여부</span><select class="wiz__input" name="use" required>' +
          '<option value="">선택</option>' +
          USES.map(function (u) { return '<option value="' + u.v + '"' + (b.use === u.v ? ' selected' : '') + '>' + u.label + '</option>'; }).join('') +
        '</select></label>' +
        '<details class="sx-extra"' + (b.stay || b.roof || b.sublet || b.offer ? ' open' : '') + '><summary>숙박·옥외·전대를 검토 중이라면</summary>' +
          '<p>확인한 경우만 선택해 주세요. 근거가 없으면 해당 모델의 수지 계산을 보류합니다.</p>' +
          ['stay','roof','sublet'].map(function (k,i) {
            return '<label><input type="checkbox" name="' + k + '"' + (b[k] ? ' checked' : '') + '>' +
              ['이 공간에서 숙박 영업이 가능한 근거를 확인했습니다.','옥외 공간의 사용 권한과 안전 조건을 확인했습니다.','소유자의 전대 동의를 확인했습니다.'][i] + '</label>';
          }).join('') +
          '<label class="fld"><span>입점자가 제안한 월 전대료 <em>만원</em></span><input class="wiz__input" type="number" name="offer" min="1" max="100000" step="1" value="' + (b.offer || '') + '" placeholder="제안이 없으면 비워두세요"></label>' +
        '</details>' +
        '<button class="btn btn--primary btn--lg" type="submit">시작하기</button>' +
      '</form>' +
      '<p class="wiz__note">자가 응답으로 계산합니다. 계수 단위를 확인하는 동안 모델 추천은 보류합니다.</p>' +
    '</div>');
  }

  /* ── 2. 하드게이트 ── */
  function screenGate(g, idx) {
    var pct = Math.round((idx / (D.GATES.length + D.AREAS.length)) * 100);
    var yes = g.risk === 'yes';
    return el('<div class="wiz__screen">' + head('결격 확인 ' + (idx + 1) + ' / ' + D.GATES.length, pct) +
      '<p class="gate-tag"><span class="chip' + (g.kind === '절대' ? '' : ' chip--muted') + '">' + g.id + ' · ' + g.kind + '게이트</span> ' + esc(g.name) + '</p>' +
      '<h2 class="wiz__q">' + esc(g.q) + '</h2>' +
      '<p class="wiz__hint">' + esc(g.hint) + '</p>' +
      '<div class="opts">' +
        '<button type="button" class="opt" data-gate="' + g.id + '" data-v="yes"><i class="opt__key num">1</i><span><b>예</b></span></button>' +
        '<button type="button" class="opt" data-gate="' + g.id + '" data-v="no"><i class="opt__key num">2</i><span><b>아니오</b></span></button>' +
        '<button type="button" class="opt opt--muted" data-gate="' + g.id + '" data-v="unknown"><i class="opt__key num">3</i><span><b>모르겠습니다</b><small>확인 필요 항목으로 남고, 신뢰도에 반영됩니다</small></span></button>' +
      '</div>' +
      '<p class="wiz__note">' + (yes ? '"예"가 위험 신호인 항목입니다.' : '"아니오"가 위험 신호인 항목입니다.') + ' 결격은 점수로 덮지 않고 따로 판정합니다.</p>' +
    '</div>');
  }

  /* ── 3. 영역별 문항(2문항 한 화면) ── */
  function screenArea(a, qs, idx) {
    var pct = Math.round(((D.GATES.length + idx) / (D.GATES.length + D.AREAS.length)) * 100);
    return el('<div class="wiz__screen">' + head('영역 ' + (idx + 1) + ' / ' + D.AREAS.length + ' · ' + esc(a.name), pct) +
      '<p class="gate-tag"><span class="chip chip--muted">' + a.id + ' · 가중치 ' + a.weight + '</span> ' + esc(a.desc) + '</p>' +
      qs.map(function (q) {
        return '<div class="qblock" data-q="' + q.id + '">' +
          '<h3 class="qblock__t">' + esc(q.t) + '</h3>' +
          '<p class="qblock__d">' + esc(q.d) + '</p>' +
          '<div class="scale" role="group" aria-label="' + esc(q.t) + '">' +
            q.opts.map(function (o, i) {
              var v = 5 - i;
              return '<button type="button" class="scale__b" aria-pressed="false" data-ans="' + q.id + '" data-v="' + v + '">' +
                '<i>' + v + '</i><span>' + esc(o) + '</span></button>';
            }).join('') +
          '</div></div>';
      }).join('') +
      '<div class="wiz__foot"><button type="button" class="btn btn--primary" data-next disabled>다음</button>' +
      '<span class="wiz__note" style="margin:0;">두 문항 모두 답하면 넘어갑니다</span></div>' +
    '</div>');
  }

  /* ── 4. 결과 ── 화면과 복사본, 출력본이 동일한 판정·가정 값을 읽는다. */
  function cash(v) {
    return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR', {maximumFractionDigits:4}) + '만 원';
  }
  function money(v) { return cash(v).replace(/^\+/, ''); }
  function incidentList(r) {
    const list = [];
    if (r.limit === 'need-input') list.push(['입력 보완','면적, 임대료, 기타 비용과 20개 응답을 확인해 주세요.']);
    if (r.basic.use !== 'ok') list.push(['건축물 용도',r.basic.use === 'change' ?
      '용도변경이 필요합니다. 관할 부서와 변경 가능 여부 및 소요 비용을 확인하세요.' :
      '건축물대장 전유부와 검토 중인 영업의 용도를 대조하세요.']);
    r.gates.risks.concat(r.gates.unknowns).forEach(function (g) {
      const risk = r.gates.risks.includes(g);
      list.push([g.id + ' ' + g.name + (risk ? ' · 위험 응답' : ' · 미확인'),risk ? g.msgRisk : g.msgUnk]);
    });
    if (r.core.triggered) list.push(['핵심 영역 40점 미만', r.core.areas.map(a => a.name).join(', ') + ' 자료를 보완하세요. 점수가 높아도 판정은 최대 보류입니다.']);
    if (r.basic.months > 36 && state.gates.G12 === 'yes') list.push(['계약 기간 재확인','3년을 초과하는 목표입니다. 실제 영업 가능 개월 수를 계약서로 확인하세요.']);
    return list;
  }

  function screenResult() {
    const r = state.result, b = r.basic, c = r.confidence;
    const issues = incidentList(r), available = r.ranking.length > 0;
    const request = `<article class="sx-panel sx-request"><div class="sx-title"><h3>다시 비교하려면</h3></div>
      <ol><li>소유자와 계약 담당자에게 등기사항, 사용 동의 범위, 임대 가능 기간을 확인하세요.</li>
        <li>건축물대장과 관할 부서에 해당 영업에 필요한 조건을 문의하고 피난 동선을 현장에서 확인하세요.</li>
        <li>이력을 확인한 관문만 수정하세요. 다른 호실은 처음부터 새로 진단하세요.</li></ol>
      <button type="button" class="btn btn--ghost" data-gate-edit>관문 응답 다시 확인</button></article>`;
    const modelChoice = available ? `
      <div class="sx-selects">
        <label>비교할 운영안
          <select class="wiz__input" data-model>${r.ranking.map(m => `<option value="${m.id}">${m.id} · ${esc(m.name)}</option>`).join('')}</select>
        </label>
        <label>면적 계수 가정
          <select class="wiz__input" data-unit>
            <option value="sqm">A · 기존 입력값 기준</option><option value="py">B · 평 환산 가정</option>
          </select>
        </label>
      </div>
      <div data-invest></div>
      ${comparison(r)}` : '';
    const issuePanel = `<article class="sx-panel sx-evidence">
      <div class="sx-title"><h3>확인할 자료</h3><span>예비 관문 6 / 전체 12</span></div>
      <p class="sx-note">위험 응답 ${r.gates.risks.length}건 · 미확인 ${c.unknown}건 · 구조·접근 등 본 평가 전용 6개 관문은 미점검입니다.</p>
      ${issues.map(row => `<div class="sx-issue"><b>${esc(row[0])}</b><p>${esc(row[1])}</p></div>`).join('')}
      ${!issues.length ? '<div class="sx-issue"><b>응답상 위험 신호 없음</b><p>등기사항과 소유자 동의, 영업 조건은 계약 전에 서류로 대조하세요.</p></div>' : ''}
    </article>`;
    const wait = `<div class="sx-hero"><div class="sx-overline">SMFI 2.1 &nbsp; / &nbsp; ${r.overallBand.name}</div>
      <h2>${r.limit === 'blocked' ? '권리관계와 소유자 동의부터 확인하세요.' : '필수 조건을 확인한 뒤 다시 비교하세요.'}</h2>
      <p>모델 순위와 수익 전망은 표시하지 않습니다. 아래 항목을 확인한 뒤 답변을 수정하세요.</p></div>`;
    return el(`<div class="wiz__screen wiz__screen--result sx-report">
      <div class="sx-toolbar">
        <div><button type="button" class="wiz__back" data-back>← 답변 수정</button>
          <button type="button" class="wiz__back" data-edit>기본 정보 수정</button></div>
        <button class="btn btn--primary" type="button" data-bsi-print>한 장 요약 인쇄 · PDF</button>
      </div>
      <div class="sx-identity"><span>${esc(b.name || '내 공간')} · ${man(b.area)}㎡ · ${FLOORS.find(f => f.v === b.floor).label}</span>
        <span>자가 응답 C · 신뢰도 지수 ${c.index}/100</span></div>
      ${available ? modelChoice : wait}
      <div class="sx-pair">${issuePanel}${available ? areaPanel(r) : request}</div>
      <div class="sx-legal">신뢰도 지수는 답변의 근거 수준을 나타내며 성공 확률을 뜻하지 않습니다. 예비 응답은 서류·현장 확인을 거치지 않았습니다. 이 결과는 브라우저를 벗어나면 사라집니다.</div>
      <div class="res__actions">
        <button type="button" class="btn btn--primary" data-copy>결과 요약 복사</button>
        ${available ? '<a class="btn btn--ghost" href="/apply/">본 평가 상담하기</a>' : '<a class="btn btn--ghost" href="/trust/methodology/">확인 기준 보기</a>'}
        <button type="button" class="btn btn--ghost" data-restart>처음부터 다시</button>
      </div>
      <textarea class="sr-only" aria-label="복사용 요약" data-summary readonly></textarea>
      <section class="bsi-paper"></section>
    </div>`);
  }

  function areaPanel(r) {
    if (!r.areaScores) return '';
    return `<article class="sx-panel"><div class="sx-title"><h3>공통 기반</h3><span>${num(r.base)}점 / 100</span></div>
      <p class="sx-note">핵심 영역에는 최저선 40점을 세로선으로 표시합니다.</p>
      <div class="abars">${D.AREAS.map(a => {
        const v = r.areaScores[a.id], low = a.core && v < D.CONST.coreFloor;
        return `<div class="abar ${low ? 'abar--low' : ''}"><em>${esc(a.name)}${a.core ? ' <i class="abar__core">핵심</i>' : ''}</em>
          <span class="abar__t ${a.core ? 'sx-floor' : ''}"><span style="width:${v}%"></span></span><b>${num(v)}</b></div>`;
      }).join('')}</div></article>`;
  }

  function comparison(r) {
    const changed = r.tied.join() !== r.altTied.join();
    const ties = r.tied.length > 1 || r.altTied.length > 1;
    return `<article class="sx-panel">
      <div class="sx-title"><h3>운영안별 비교</h3><span>${r.ranking.length}개 계산 · ${r.deferred.length}개 확인 대기</span></div>
      <p class="sx-note">A의 점수순입니다. ${changed ? '면적 계수 가정에 따라 최고점 후보가 달라집니다.' : '두 가정의 최고점 후보가 같습니다.'} ${ties ? '같은 점수는 공동 후보로 표시합니다.' : ''} 행을 누르면 해당 운영안으로 다시 비교합니다.</p>
      <div class="sx-list">${r.ranking.map(m => `<button type="button" data-compare="${m.id}" class="sx-row" aria-pressed="false">
        <span><b>${esc(m.name)}</b><small>${m.id} · ${esc(m.finalBand.name)}</small></span>
        <span><small>A · ${num(m.S)}점</small><b>${cash(m.scenario.profit)}</b></span>
        <span><small>B · ${num(m.alt.S)}점</small><b>${cash(m.alt.scenario.profit)}</b></span>
        <span aria-hidden="true">↗</span></button>`).join('')}</div>
      <p class="sx-note">가정 A·B별 기준 월 잔액입니다. 위에서 조정한 월세와 판매량은 이 표에 반영되지 않습니다.</p>
      ${r.deferred.length ? `<div class="sx-issue"><b>계산을 보류한 운영안</b>${r.deferred.map(d => `<p>${d.id} ${esc(d.name)} · ${esc(d.reason)}</p>`).join('')}</div>` : ''}
    </article>`;
  }

  function slider(k, label, min, max, value, suffix) {
    return `<label class="sx-slider"><span>${label}<output data-value="${k}">${man(value)}${suffix}</output></span>
      <input data-control="${k}" data-suffix="${suffix}" type="range" min="${min}" max="${max}" step="1" value="${value}"></label>`;
  }

  function investment(r, m, alternate, model) {
    const x = alternate ? m.alt : m, s = x.scenario, b = r.basic;
    const sub = s.kind === 'sublease';
    const fees = Math.round((s.fixed-b.rent-b.maintenance)*10000)/10000;
    return `<div class="sx-hero">
      <div class="sx-overline">SMFI 2.1 &nbsp; / &nbsp; ${alternate ? 'B · 평 환산 가정' : 'A · 기존 입력값 기준'}</div>
      <h2>${esc(m.name)} · ${esc(m.finalBand.name)}</h2>
      <p>${esc(m.reasons.join(' ') || '서류와 현장 수요를 확인한 뒤 단가와 비용을 검토하세요.')}</p>
      <div class="sx-facts">
        <div><span>운영안 예비 점수</span><b>${num(x.S)}점</b><small>공통 ${num(r.base)} · 적합 ${num(x.M)} · 경제 ${num(x.E)}</small></div>
        <div><span>기준 월 잔액</span><b>${cash(s.profit)}</b><small>${sub ? '전대 제안액' : '55% 가정 · 월 ' + man(s.units) + s.unit} 기준</small></div>
        <div><span>${sub ? '입점 제안액' : '운영 손익분기'}</span><b>${sub ? money(s.revenue) : man(s.beUnits) + s.unit}</b><small>${sub ? '전대 동의 자가 확인' : man(s.beRate) + '% · 월 한도 ' + man(s.maxUnits) + s.unit}</small></div>
      </div>
    </div>
    <div class="sx-basis"><b>면적 계수 단위 확인 전 · 실행 추천 보류</b>
      <p>A는 전용 ${man(b.area)}㎡의 숫자를 그대로, B는 약 ${man(b.area*.3025)}평의 숫자를 모델에 적용한 시험입니다. 두 가정의 기준 월 잔액은 각각 ${cash(m.scenario.profit)}, ${cash(m.alt.scenario.profit)}입니다. 실제 매출이나 예상 범위를 뜻하지 않습니다.</p>
    </div>
    <div class="sx-pair sx-lab">
      <article class="sx-panel">
        <div class="sx-title"><h3>운영 조건 바꾸기</h3><button type="button" data-reset>기준안 복원</button></div>
        <p class="sx-note">월세를 바꿔도 관리비(${money(b.maintenance)})와 기타 고정비(${money(fees)})는 그대로입니다. ${b.other == null ? '기타 비용은 기존 월세와 관리비 합계의 ' + num((model.fixedRatio - 1)*100) + '%로 잡았습니다.' : '직접 입력한 비용입니다.'}</p>
        ${slider('rent','월세',0,Math.max(500,2*b.rent),b.rent,'만 원')}
        ${sub ? slider('offer','전대 제안액',0,Math.max(500,2*b.offer),b.offer,'만 원') : slider('units','월 판매량',0,s.maxUnits,s.units,s.unit)}
        ${slider('months','회수 목표',1,Math.max(120,b.months),b.months,'개월')}
        <div class="sx-line"><span>초기 투자비 가정</span><strong>${money(s.capex)}</strong></div>
        <div class="sx-line"><span>${sub ? '전대 수입 반영률' : '판매 단가 · 공헌이익률'}</span><strong>${sub ? '' : man(model.unitPrice) + '원 · '}${num(model.margin * 100)}%</strong></div>
      </article>
      <article class="sx-panel sx-balance" data-balance aria-live="polite" aria-atomic="true"></article>
    </div>
    <details class="sx-panel sx-math">
      <summary>계산 근거와 ${sub ? '전대' : '가동률별'} 기준 수지 보기</summary>
      <p>${esc(model.note)} ${model.id === 'P14' ? '개별 운영안의 매출을 단순 합산하지 않습니다. 시간 중복과 공간 전환 비용은 현장에서 확인하세요.' : ''}</p>
      <p>종합 ${num(x.S)}점 = 0.30 × ${num(r.base)} + 0.45 × ${num(x.M)} + 0.25 × ${num(x.E)} − ${r.gates.penalty}점. 경제성은 임대 부담 30%, 면적 20%, 층 15%, 수익 성립 35%에 ${model.floorCritical ? '층 의존 계수를 적용합니다.' : '따라 계산합니다.'} 단계별 반올림이 적용됩니다.</p>
      <p>월 고정비 ${money(s.fixed)}. 월 잔액은 월 매출 × ${num(s.margin*100)}%에서 월 고정비를 뺍니다. ${sub ? '원계약과 동의 범위를 확인하세요.' : '판매량은 월 한도 × 가동률을 정수로 반올림합니다. 판매 한도와 가동률은 가정입니다.'}</p>
      ${s.rows.map(row => `<div class="sx-line"><span>${row.name} ${sub ? '' : man(row.rate*100)+'% · '+man(row.units)+s.unit}</span><span>매출 ${money(row.revenue)}</span><strong>잔액 ${cash(row.profit)}</strong></div>`).join('')}
    </details>`;
  }

  // Screen and print share one zero-based scale. An infeasible target can exceed capacity.
  function unitBars(s, t) {
    if (s.kind === 'sublease') return '';
    const u = s.unit;
    const scale = Math.max(t.maxUnits, t.target, t.beUnits, 1);
    return [['현재 판매',t.units],['손익분기',t.beUnits],['목표 회수',t.target],['판매 한도',t.maxUnits]].map(row =>
      `<div class="sx-rail"><span>${row[0]}</span><i><i style="width:${100*row[1]/scale}%"></i></i><b>${man(row[1])}${u}</b></div>`).join('');
  }

  function balance(s, trial) {
    const t = trial, sub = s.kind === 'sublease', u = s.unit;
    const subtitle = t.capacityFail ? '손익분기에 월 한도보다 ' + man(t.beUnits - t.maxUnits) + u + ' 더 필요합니다.' :
      t.targetFail ? '목표 회수에 월 한도보다 ' + man(t.target - t.maxUnits) + u + ' 더 필요합니다.' :
      t.shortfall > 0 ? (sub ? '목표 기간 안에 회수가 어렵습니다.' : '회수 목표까지 월 ' + man(t.target - t.units) + u + ' 더 필요합니다.') :
        '이 가정에서는 목표 기간 안에 회수할 수 있습니다.';
    return `<div class="sx-title"><h3>조정한 월 잔액</h3><span>${t.months}개월 목표</span></div>
      <strong class="sx-money">${cash(t.profit)}</strong><p class="sx-note">기준 대비 ${cash(Math.round((t.profit-s.profit)*10000)/10000)} · 조정 후 월 고정비 ${money(t.fixed)}</p>
      <p class="sx-turn">${subtitle}</p>
      <div class="sx-rails">${unitBars(s,t)}</div>
      <div class="sx-line"><span>목표 기간의 회수 부족액</span><strong>${money(t.shortfall)}</strong></div>
      <div class="sx-line"><span>단순 회수</span><strong>${t.payback === null || t.capacityFail ? '산출 불가' : man(t.payback) + '개월'}</strong></div>
      <div class="sx-line"><span>목표 회수 월세 상한</span><strong>${t.rentLimit < 0 ? '월세 0원도 부족' : money(t.rentLimit)}</strong></div>
      <p class="sx-note">회수는 초기 투자비 ÷ 월 잔액입니다. 월세 상한은 천 원 단위로 내립니다. 세금·금융비·공사 기간과 잔존가치는 제외합니다. 예비 점수는 유지됩니다.</p>`;
  }

  // 이 목록 하나로 복사·인쇄를 작성한다. 보류일 때 모델 관련 정보는 넘기지 않는다.
  function writeSummary(node, r, date, m, alternate, t) {
    const b = r.basic, c = r.confidence;
    const title = m ? m.name + ' · ' + m.finalBand.name : r.overallBand.name;
    const lines = [
      ['대상', (b.name || '내 공간') + ' · 전용 ' + man(b.area) + '㎡ · ' + FLOORS.find(f => f.v === b.floor).label],
      ['입력', '월세 ' + money(b.rent) + ' · 관리비 ' + money(b.maintenance) + ' · 영업 ' + b.months + '개월 목표'],
      ['증거', '자가 응답 C · 신뢰도 지수 ' + c.index + '/100 · 성공 확률과 별개'],
      ['관문', '위험 ' + r.gates.risks.length + '건 · 미확인 ' + c.unknown + '건 · 본 평가 전용 6건 미점검']
    ];
    const requests = {
      G1:'대장 위반 표기와 원상복구 여부 확인', G2:'관할 부서에 용도 및 영업 절차 문의',
      G3:'비상구·피난 동선 현장 점검', G5:'최근 3년 이력과 보수 기록 요청',
      G11:'등기사항과 소유자의 서면 동의 확인', G12:'계약 기간과 갱신 조건 협의'
    };
    let comparisonPanel = '', unitPanel = '';
    const warnings = incidentList(r).map(row => row[0] + ' / ' + (requests[row[0].split(' ')[0]] || row[1]));
    if (m) {
      const x = alternate ? m.alt : m, s = x.scenario, sub = s.kind === 'sublease';
      comparisonPanel = `<div class="sx-paper-compare">${[m,m.alt].map((row,i) =>
        `<div><span>${i ? 'B · 평 환산' : 'A · 기존 입력값'} · 기준 월 잔액</span><strong>${cash(row.scenario.profit)}</strong></div>`
      ).join('')}</div>`;
      if (!sub) unitPanel = `<div class="sx-paper-bars"><h2>조정 조건의 월 판매량 · ${t.months}개월 회수 목표</h2>${unitBars(s,t)}</div>`;
      lines.push(
        ['비교 가정', (alternate ? 'B · 평 환산' : 'A · 기존 입력값') + ' · ' + m.id + ' · 예비 ' + num(x.S) + '점'],
        ['기준 월 잔액', 'A ' + cash(m.scenario.profit) + ' / B ' + cash(m.alt.scenario.profit)],
        ['기준 조건', (sub ? '제안액 ' + money(s.revenue) : '가동 55% · ' + man(s.units) + s.unit) + ' · 월 고정비 ' + money(s.fixed) + ' · 초기비 ' + money(s.capex)],
        ['조정 조건', '월세 ' + money(t.rent) + ' · ' + (sub ? '제안액 ' + money(t.revenue) : '월 ' + man(t.units) + s.unit) + ' · ' + t.months + '개월 목표'],
        ['조정 월 잔액', cash(t.profit) + ' · 월 매출 ' + money(t.revenue) + ' × ' + num(s.margin*100) + '% − 고정비 ' + money(t.fixed)],
        ['목표 회수', '부족액 ' + money(t.shortfall) + ' · ' + (t.rentLimit < 0 ? '월세 0원도 부족' : '월세 상한 ' + money(t.rentLimit))]
      );
      if (!sub) lines.push(['월 판매', '손익분기 ' + man(t.beUnits) + s.unit + ' · 목표 회수 ' + man(t.target) + s.unit + ' · 한도 ' + man(t.maxUnits) + s.unit]);
      warnings.unshift('면적 계수 단위 검증 전으로 실행 추천을 보류합니다. A와 B는 동일 면적의 서로 다른 계수 가정입니다.', ...m.reasons);
      if (t.targetFail) warnings.push('조정한 조건에서 목표 회수 판매량이 월 한도를 초과합니다.');
    } else warnings.unshift('검토 조건이 해소되기 전에는 모델 점수와 수익 전망을 제시하지 않습니다.');
    const brand = 'BLANK SPACE INDEX    /    SMFI 2.1 · 예비 계산 r2    /    ' + date;
    const foot = '자가 응답 참고용 · 발행 정본과 구분됩니다. 손익은 가정값이며 세금·금융비·공사 기간과 잔존가치를 제외합니다.';
    // Money and volume rows are presented graphically, with exact number labels.
    const facts = lines.filter(row => row[0] !== '기준 월 잔액' && row[0] !== '월 판매');
    node.querySelector('.bsi-paper').innerHTML = `<p>${esc(brand)}</p><h1>공간수익화 적합성 평가</h1><h2>${esc(title)}</h2>
      ${comparisonPanel}
      <dl class="sx-factsheet">${facts.map(row => `<dt>${esc(row[0])}</dt><dd>${esc(row[1])}</dd>`).join('')}</dl>
      ${unitPanel}
      <h2>확인할 조건</h2><ul>${warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul><p class="paper-foot">${esc(foot)}</p>`;
    node.querySelector('.bsi-paper').classList.toggle('sx-compact', warnings.length > 6 || (b.name || '').length > 24);
    node.querySelector('[data-summary]').value = [brand,'공간수익화 적합성 평가 · ' + title].concat(lines.map(row => row.join(' / ')),warnings,foot).join('\n');
  }

  function bindResult(node) {
    const r = state.result;
    const date = new Date().toLocaleDateString('ko-KR', { timeZone:'Asia/Seoul' });
    const find = selector => node.querySelector(selector);
    find('[data-edit]').addEventListener('click', () => show(0,'back'));
    const gateEdit = find('[data-gate-edit]');
    if (gateEdit) gateEdit.addEventListener('click', () => show(1,'back'));
    const copy = find('[data-copy]');
    copy.addEventListener('click', async function () {
      const ta = find('[data-summary]');
      try {
        await navigator.clipboard.writeText(ta.value);
        copy.textContent = '복사되었습니다';
      } catch (_) {
        ta.classList.remove('sr-only');
        ta.focus(); ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) { /* 수동 복사 */ }
        if (ok) { ta.classList.add('sr-only'); copy.focus(); }
        copy.textContent = ok ? '복사되었습니다' : '아래 문장을 복사하세요';
      }
      setTimeout(() => {copy.textContent='결과 요약 복사';},2000);
    });
    if (!r.ranking.length) { writeSummary(node, r, date); return; }
    const select = find('[data-model]'), unit = find('[data-unit]');
    function updateModel() {
      const m = r.ranking.find(x => x.id === select.value);
      const model = D.MODELS.find(x => x.id === select.value);
      const alternate = unit.value === 'py';
      const s = alternate ? m.alt.scenario : m.scenario;
      const basis = alternate ? Object.assign({}, r.basic, {area: Math.round(r.basic.area*.3025*1e6)/1e6}) : r.basic;
      find('[data-invest]').innerHTML = investment(r,m,alternate,model);
      node.querySelectorAll('[data-compare]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.compare === m.id)));
      const controls = node.querySelectorAll('[data-control]');
      function refresh() {
        const change = {};
        controls.forEach(input => {
          change[input.dataset.control] = Number(input.value);
          find('[data-value="' + input.dataset.control + '"]').textContent = man(input.value) + input.dataset.suffix;
        });
        const t = E.trial(model, basis, change);
        find('[data-balance]').innerHTML = balance(s,t);
        writeSummary(node,r,date,m,alternate,t);
      }
      controls.forEach(input => input.addEventListener('input', refresh));
      find('[data-reset]').addEventListener('click', function () {
        controls.forEach(input => {input.value = input.defaultValue;});
        refresh();
      });
      refresh();
    }
    node.querySelectorAll('[data-compare]').forEach(btn => btn.addEventListener('click',function () {
      select.value = btn.dataset.compare;
      updateModel();
      select.focus({preventScroll:true});
      select.scrollIntoView({block:'center', behavior:REDUCED ? 'instant' : 'smooth'});
    }));
    select.addEventListener('change',updateModel);
    unit.addEventListener('change',updateModel);
    updateModel();
  }


  /* ── 전환 ── */
  function show(step, dir) {
    state.step = step;
    var f = F[step], node;
    if (f.type === 'basic') node = screenBasic();
    else if (f.type === 'gate') node = screenGate(f.g, F.slice(0, step).filter(function (x) { return x.type === 'gate'; }).length);
    else if (f.type === 'area') node = screenArea(f.area, f.qs, F.slice(0, step).filter(function (x) { return x.type === 'area'; }).length);
    else { state.result = E.evaluate({ basic: state.basic, gates: state.gates, answers: state.answers }); node = screenResult(); }

    app.parentElement.classList.toggle('sx-results', f.type === 'result');
    var old = app.lastElementChild;
    if (old) old.inert = true;
    if (REDUCED || !old) { app.innerHTML = ''; app.appendChild(node); }
    else {
      node.classList.add(dir === 'back' ? 'is-enter-back' : 'is-enter');
      app.appendChild(node);
      old.classList.add(dir === 'back' ? 'is-exit-back' : 'is-exit');
      setTimeout(function () { old.remove(); node.classList.remove('is-enter', 'is-enter-back'); }, 210);
    }
    bind(node, f);
    node.tabIndex = -1;
    if (step > 0 || old) {
      node.focus({preventScroll:true});
      var top = app.getBoundingClientRect().top + window.pageYOffset - 84;
      if (f.type === 'result' || Math.abs(window.pageYOffset - top) > 12) {
        window.scrollTo({top:top, behavior:REDUCED || f.type === 'result' ? 'instant' : 'smooth'});
      }
    }
  }
  function next() { if (state.step < F.length - 1) show(state.step + 1, 'fwd'); }
  function back() { if (state.step > 0) show(state.step - 1, 'back'); }

  var busy = false;
  function pick(btn, cb) {
    if (busy) return; busy = true; btn.classList.add('is-picked');
    setTimeout(function () { busy = false; cb(); }, REDUCED ? 40 : 260);
  }

  function bind(node, f) {
    var b = node.querySelector('[data-back]'); if (b) b.addEventListener('click', function () { if (!busy) back(); });

    if (state.result && (f.type === 'gate' || f.type === 'area')) {
      var review = el('<button class="btn btn--ghost sx-review" type="button">현재 답변으로 결과 다시 보기</button>');
      review.addEventListener('click', function () { if (!busy) show(F.length - 1, 'fwd'); });
      node.appendChild(review);
    }
    if (f.type === 'basic') {
      var fd = node.querySelector('[data-basic]').elements;
      function validate() {
        var area = E.sqm(fd.area.value, fd.areaUnit.value);
        var valid = area >= 5 && area <= 3000;
        fd.area.setCustomValidity(!fd.area.value || valid ? '' : '전용면적은 5~3,000㎡ 범위에서 입력해 주세요.');
        node.querySelector('[data-area-hint]').textContent = valid ? '전용 ' + man(area) + '㎡  ·  약 ' + man(area * .3025) + '평' : '전용면적 5~3,000㎡ 이내';
        var owner = fd.rent.value === '0' || (fd.rent.value !== '' && Number(fd.rent.value) === 0);
        fd.other.required = owner;
        fd.other.min = owner ? 1 : 0;
        node.querySelector('[data-cost-hint]').textContent = owner ?
          '월세가 없을 때는 인건비·청소비 등의 기타 고정비를 1만원 이상 입력해 주세요. 임대를 놓을 때의 순수입도 따로 비교하세요.' :
          '기타 고정비는 월세와 관리비를 제외한 인건비·청소비 등입니다. 비워 두면 모델별 비율로 계산합니다.';
      }
      node.querySelector('[data-basic]').addEventListener('input', validate);
      validate();
      node.querySelector('[data-basic]').addEventListener('submit', function (e) {
        e.preventDefault();
        validate();
        if (!e.target.reportValidity()) return;
        if (state.basic.name !== fd.namedItem('name').value.trim() || state.basic.floor !== Number(fd.floor.value) ||
            E.sqm(state.basic.area, state.basic.areaUnit) !== E.sqm(fd.area.value, fd.areaUnit.value)) {
          // 대상을 바꾸면 이전 공간의 응답이 섞이지 않는다.
          state.gates = {}; state.answers = {}; state.result = null;
        }
        state.basic = {
          name: fd.namedItem('name').value.trim(),
          area: Number(fd.area.value), areaUnit: fd.areaUnit.value,
          floor: Number(fd.floor.value), rent: Number(fd.rent.value), maintenance: Number(fd.maintenance.value),
          other: fd.other.value === '' ? null : Number(fd.other.value), months: Number(fd.months.value),
          stay: fd.stay.checked, roof: fd.roof.checked, sublet: fd.sublet.checked, offer: Number(fd.offer.value),
          use: fd.use.value
        };
        next();
      });
    }
    if (f.type === 'gate') {
      node.querySelectorAll('[data-gate]').forEach(function (btn) {
        if (state.gates[f.g.id] === btn.dataset.v) btn.classList.add('is-picked');
        btn.setAttribute('aria-pressed', String(state.gates[f.g.id] === btn.dataset.v));
        btn.addEventListener('click', function () {
          btn.setAttribute('aria-pressed', 'true');
          pick(btn, function () { state.gates[btn.getAttribute('data-gate')] = btn.getAttribute('data-v'); next(); });
        });
      });
    }
    if (f.type === 'area') {
      var nextBtn = node.querySelector('[data-next]');
      var check = function (auto) {
        var done = f.qs.every(function (q) { return typeof state.answers[q.id] === 'number'; });
        nextBtn.disabled = !done;
        if (auto && !state.result && done && !nextBtn.dataset.auto) { nextBtn.dataset.auto = '1'; setTimeout(function () { if (!nextBtn.disabled && !node.inert && F[state.step] === f) next(); }, REDUCED ? 60 : 420); }
      };
      node.querySelectorAll('[data-ans]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var qid = btn.getAttribute('data-ans');
          state.answers[qid] = Number(btn.getAttribute('data-v'));
          node.querySelectorAll('[data-ans="' + qid + '"]').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed','false'); });
          btn.classList.add('is-on'); btn.setAttribute('aria-pressed','true');
          check(true);
        });
      });
      f.qs.forEach(function (q) {
        var v = state.answers[q.id];
        if (typeof v === 'number') {
          var sel = node.querySelector('[data-ans="' + q.id + '"][data-v="' + v + '"]');
          if (sel) { sel.classList.add('is-on'); sel.setAttribute('aria-pressed','true'); }
        }
      });
      nextBtn.addEventListener('click', next);
      check();
    }
    if (f.type === 'result') {
      node.querySelector('[data-restart]').addEventListener('click', function () {
        state = { step: 0, basic: {}, gates: {}, answers: {}, result: null };
        show(0, 'back');
      });
      bindResult(node);
    }
  }

  show(0, 'fwd');
})();
