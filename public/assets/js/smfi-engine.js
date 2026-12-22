/* =====================================================================
   smfi-engine.js — 공간수익화 적합성 평가(SMFI 2.1) 계산 층
   화면과 분리된 순수 함수 모음. 브라우저와 Node에서 동일하게 동작한다.

   종합점수  Sj = 0.30·B + 0.45·Mj + 0.25·Ej − Pj
   · B  : 10개 영역 공통 기반 점수
   · Mj : 모델 j의 가중치 매트릭스를 적용한 적합 점수
   · Ej : 임대 조건·면적·층 기준 경제성 점수
   · Pj : 조건게이트 미해소에 따른 감점
   ===================================================================== */
(function (root, factory) {
  var data = (typeof module === 'object' && module.exports)
    ? require('./smfi-data.js')
    : root.SMFI_DATA;
  var engine = factory(data);
  if (typeof module === 'object' && module.exports) module.exports = engine;
  root.SMFI_ENGINE = engine;
})(typeof window !== 'undefined' ? window : this, function (D) {
  'use strict';

  var A = D.AREAS, Q = D.QUESTIONS, M = D.MODELS, G = D.GATES, C = D.CONST;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v, n) { var p = Math.pow(10, n || 0); return Math.round(v * p) / p; }

  /* ---------- 영역 점수 : 5점 척도 → 0~100 ---------- */
  function areaScores(answers) {
    var out = {};
    A.forEach(function (a) {
      var qs = Q.filter(function (q) { return q.area === a.id; });
      var vals = qs.map(function (q) { return answers[q.id]; })
                   .filter(function (v) { return typeof v === 'number'; });
      out[a.id] = vals.length
        ? round(((vals.reduce(function (x, y) { return x + y; }, 0) / vals.length) - 1) / 4 * 100, 1)
        : 0;
    });
    return out;
  }

  /* ---------- B : 공통 기반 점수 ---------- */
  function baseScore(as) {
    var num = 0, den = 0;
    A.forEach(function (a) { num += a.weight * (as[a.id] || 0); den += a.weight; });
    return round(num / den, 1);
  }

  /* ---------- Mj : 모델별 적합 점수 (가중치 합으로 정규화) ---------- */
  function modelFit(model, as) {
    var num = 0, den = 0;
    model.w.forEach(function (w, i) { num += w * (as[A[i].id] || 0); den += w; });
    return round(num / den, 1);   // den이 100이 아니어도(P12=102) 실제 합으로 나눈다
  }

  /* ---------- 규모 계수 : 면적이 늘면 회전 여력도 늘지만 비례하지는 않는다 ---------- */
  function capFactor(model, area) {
    if (!area || !model.minArea) return 1;
    return clamp(Math.sqrt(area / model.minArea), 0.7, 1.6);
  }

  /* 면적 입력의 정규 단위는 ㎡. 원본 모델 계수의 단위가 검증되기 전까지
     원본 숫자와 평 환산 숫자를 독립 가정으로 시험한다. */
  function sqm(value, unit) {
    if (unit != null && unit !== 'py' && unit !== 'sqm') return NaN;
    return round(Number(value) / (unit === 'py' ? 0.3025 : 1), 4);
  }

  function capacity(model, basic) {
    return Math.round(model.maxUnits * capFactor(model, Number(basic.area)));
  }

  // 월 판매량은 정수, 금액은 원 단위로 계산 후 화면 경계에서만 만원으로 변환.
  function potentialRevenue(model, basic, rate) {
    if (model.revenue === 'sublease') return eligibility(model,basic) ? null : Number(basic.offer);
    return Math.round(capacity(model, basic) * rate) * model.unitPrice / 10000;
  }

  function fixedCost(model, basic) {
    var lease = Number(basic.rent) + Number(basic.maintenance || 0);
    return Math.round(10000 * (basic.other == null ? lease * model.fixedRatio : lease + Number(basic.other))) / 10000;
  }

  /* ---------- Ej : 경제성 점수 ---------- */
  function economyScore(model, basic) {
    var area = Number(basic.area) || 0;
    var rent = Number(basic.rent) || 0;
    var mnt = Number(basic.maintenance) || 0;
    var floor = Number(basic.floor);

    // 1) 해당 가정의 면적 단위당 부담액. 필드명 perPy는 기존 호환용.
    var perPy = area > 0 ? (rent + mnt * 0.5) / area : 99;
    var cap = model.rentCapPy;
    var rentSc = clamp(100 - ((perPy - cap * 0.6) / cap) * 100, 0, 100);

    // 2) 면적 적합
    var areaSc;
    if (area >= model.minArea * 1.5) areaSc = 100;
    else if (area >= model.minArea) areaSc = 70 + (area - model.minArea) / (model.minArea * 0.5) * 30;
    else areaSc = clamp((area - model.minArea * 0.5) / (model.minArea * 0.5) * 70, 0, 70);

    // 3) 층 적합
    var floorSc = 35;
    if (model.floors.indexOf(floor) >= 0) floorSc = 100;
    else if (model.floors.indexOf(floor - 1) >= 0 || model.floors.indexOf(floor + 1) >= 0) floorSc = 65;

    // 4) 수익 성립 가능성 — 기준 시나리오 공헌이익이 고정비를 넘는가
    var base = C.scenarios[1].rate;
    var revMan = potentialRevenue(model, basic, base);
    if (revMan === null) return null;
    var fixedMan = fixedCost(model, basic);
    var ratio = fixedMan > 0 ? Math.round(revMan * 10000 * model.margin) / Math.round(fixedMan * 10000) : 0;
    var viaSc = clamp((ratio - 0.8) / 1.0 * 100, 0, 100);

    // 1층 유동에 의존하는 모델은 층이 어긋나면 수요 자체가 성립하지 않는다
    var raw = 0.30 * rentSc + 0.20 * areaSc + 0.15 * floorSc + 0.35 * viaSc;
    if (model.floorCritical && floorSc < 100) raw *= (floorSc >= 65 ? 0.80 : 0.55);

    return {
      score: round(raw, 1),
      rent: round(rentSc, 0), area: round(areaSc, 0), floor: round(floorSc, 0), via: round(viaSc, 0),
      perPy: round(perPy, 2), ratio: round(ratio, 2), revenue: revMan, fixed: fixedMan
    };
  }

  /* ---------- 게이트 판정 ---------- */
  function gateResult(gates) {
    var blocked = false, penalty = 0, risks = [], unknowns = [];
    G.forEach(function (g) {
      var v = gates[g.id];
      if (v !== 'yes' && v !== 'no') { unknowns.push(g); return; }
      if (v === g.risk) {
        if (g.kind === '절대') { blocked = true; risks.push(g); }
        else { penalty += g.penalty; risks.push(g); }
      }
    });
    return { blocked: blocked, penalty: penalty, risks: risks, unknowns: unknowns };
  }

  /* ---------- 신뢰도 지수 : 자가진단은 C등급(0.50) 기준 ---------- */
  function confidence(answers, gates) {
    var total = 0, filled = 0, unknown = 0;
    Q.forEach(function (q) { total++; if (typeof answers[q.id] === 'number') filled++; });
    G.forEach(function (g) {
      total++;
      if (gates[g.id] !== 'yes' && gates[g.id] !== 'no') unknown++;
      else filled++;
    });
    var k = (filled * C.selfCheckEvidence + unknown * C.unknownEvidence) / (total || 1);
    return {
      index: round(k * 100, 0),
      grade: 'C',                                   // 자가 응답 기준
      answered: filled, unknown: unknown, total: total,
      label: '자가 응답 기준 · 상한 추정치'
    };
  }

  /* ---------- 판정 밴드 ---------- */
  function band(score) {
    for (var i = 0; i < D.BANDS.length; i++) if (score >= D.BANDS[i].min) return D.BANDS[i];
    return D.BANDS[D.BANDS.length - 1];
  }

  /* ---------- 핵심 영역 최저선 ---------- */
  function coreFloor(as) {
    var hit = A.filter(function (a) { return a.core && (as[a.id] || 0) < C.coreFloor; });
    return { triggered: hit.length > 0, areas: hit };
  }

  /* 고정비·매출·회수선은 예비 결과와 가정 변경에서 동일 경로 사용.
     입력 rent/maintenance/other/capex/offer는 만원, unitPrice는 원. */
  function trial(model, basic, change) {
    change = change || {};
    var sub = model.revenue === 'sublease';
    if (sub && eligibility(model, basic)) return null;
    var rent = Number(change.rent == null ? basic.rent : change.rent);
    var nonRent = Math.round((fixedCost(model, basic) - Number(basic.rent)) * 10000);
    // 임대료만 바꿀 때 기존 월세에서 개산한 기타 고정비는 고정한다.
    var fixed = Math.round(rent * 10000) + nonRent;
    var capex = Math.round((change.capex == null ? model.capex : change.capex) * 10000);
    var months = Number(change.months == null ? (basic.months == null ? 36 : basic.months) : change.months);
    var max = sub ? null : capacity(model, basic);
    var units = sub ? null : (change.units == null ? Math.round(max * C.scenarios[1].rate) : Number(change.units));
    var offer = Number(change.offer == null ? basic.offer : change.offer);
    if (!(Number.isInteger(months) && months >= 1 && months <= 240 && Number.isFinite(fixed) &&
          Number.isFinite(capex) && capex >= 0 && rent >= 0 && fixed >= 0)) return null;
    if (sub ? !(Number.isFinite(offer) && offer >= 0) :
        !(Number.isInteger(units) && units >= 0 && units <= max)) return null;
    var price = sub ? Math.round(offer * 10000) : model.unitPrice;
    var revenue = sub ? price : units * price;
    var perUnit = Math.round(price * model.margin);
    var contribution = sub ? perUnit : units * perUnit;
    var profit = contribution - fixed;
    var need = sub ? null : Math.ceil(fixed / perUnit);
    var target = sub ? null : Math.ceil((fixed * months + capex) / (months * perUnit));
    return {
      units: units, rent: rent, revenue: revenue / 10000, fixed: fixed / 10000,
      profit: profit / 10000, beUnits: need, maxUnits: max, months: months,
      beRate: sub ? null : round(100 * need / max, 1), target: target,
      capacityFail: !sub && need > max, targetFail: !sub && target > max,
      shortfall: Math.max(0, capex - profit * months) / 10000,
      payback: profit > 0 ? round(capex / profit, 1) : null,
      // 보수적 표시를 위해 1,000원 단위 내림.
      rentLimit: Math.floor(((contribution - nonRent) * months - capex) / (months * 1000)) / 10,
      capex: capex / 10000, perUnit: perUnit / 10000
    };
  }

  function scenarios(model, basic) {
    var sub = model.revenue === 'sublease';
    var base = trial(model, basic);
    if (base === null) return null;
    var rows = sub ? [Object.assign({ name: '입점 제안', id: 'base' }, base)] : C.scenarios.map(function (s) {
      var units = Math.round(base.maxUnits * s.rate);
      return Object.assign({ id: s.id, name: s.name, rate: s.rate }, trial(model, basic, {units: units}));
    });
    return Object.assign({}, base, {
      kind: sub ? 'sublease' : 'unit', unit: model.unit, rows: rows,
      margin: model.margin, conservativePayback: rows[0].payback
    });
  }

  function score(m, basic, as, B, penalty) {
    var e = economyScore(m, basic);
    var Mj = modelFit(m, as);
    var S = clamp(round(C.weightS.B * B + C.weightS.M * Mj + C.weightS.E * e.score - penalty, 1), 0, 100);
    return {
      id: m.id, name: m.name, group: m.group, note: m.note,
      M: Mj, E: e.score, econ: e, S: S, band: band(S), scenario: scenarios(m, basic)
    };
  }

  function eligibility(m, b) {
    if (m.id === 'P04' && b.stay !== true) return '숙박 운영 근거 확인 필요';
    if (m.id === 'P12' && b.roof !== true) return '옥외 사용 권한·안전 확인 필요';
    if (m.id === 'P13' && !(Number(b.offer) > 0 && Number(b.offer) <= 100000 && b.sublet === true))
      return '전대 동의와 실제 월 제안가 필요';
    return null;
  }

  function checkBasic(b) {
    if (!(b.area >= 5 && b.area <= 3000 && [-1,1,2,3,4].indexOf(b.floor) >= 0)) return false;
    if (!Number.isFinite(b.rent) || b.rent < 0 || b.rent > 100000) return false;
    if (!Number.isFinite(b.maintenance) || b.maintenance < 0 || b.maintenance > 100000) return false;
    if (b.months != null && !(Number.isInteger(b.months) && b.months >= 1 && b.months <= 240)) return false;
    if (b.other != null && !(Number.isFinite(b.other) && b.other >= 0 && b.other <= 100000)) return false;
    return b.rent > 0 || b.other > 0;
  }

  /* 우선순위는 결격 > 필수 자료 > 수지 검토 > 핵심 영역 > 가정 비교.
     비교용 점수는 실행 추천과 분리. 기다리는 상태에는 반환값 자체에 후보가 없다. */
  function evaluate(input) {
    input = input || {};
    var basic = Object.assign({}, input.basic), gates = input.gates || {}, answers = input.answers || {};
    basic.area = sqm(basic.area, basic.areaUnit);
    basic.areaUnit = 'sqm';
    var gr = gateResult(gates);
    var complete = Q.every(function (q) {
      var v = answers[q.id];
      return Number.isInteger(v) && v >= 1 && v <= 5;
    });
    var as = complete ? areaScores(answers) : null;
    var cf = as ? coreFloor(as) : {triggered:false, areas:[]};
    var limit = null;
    if (gr.blocked) limit = 'blocked';
    else if (!complete || !checkBasic(basic)) limit = 'need-input';
    else if (basic.use !== 'ok' || gr.unknowns.length || gates.G1 === 'yes' || gates.G2 === 'no' || gates.G3 === 'no') limit = 'need-doc';
    var result = {
      areaScores: as, base: as ? baseScore(as) : null, gates: gr, core: cf, confidence: confidence(answers, gates),
      ranking: [], top3: [], limit: limit, deferred: [], overall: null, overallBand: null,
      scenario: null, hybrid: [], basic: basic, basis: 'sqm-input/py-sensitivity', tied: []
    };
    if (limit) {
      result.overallBand = {id:'held', name:limit === 'blocked' ? '진행 중단' : '확인 대기'};
      return result;
    }
    var alt = Object.assign({}, basic, {area: round(basic.area * 0.3025, 6)});
    M.forEach(function (m) {
      var reason = eligibility(m, basic);
      if (reason) { result.deferred.push({id:m.id,name:m.name,reason:reason}); return; }
      var r = score(m, basic, as, result.base, gr.penalty);
      r.alt = score(m, alt, as, result.base, gr.penalty);
      var a = r.scenario, b = r.alt.scenario;
      r.reasons = [];
      function flag(left, right, message) {
        if (left || right) r.reasons.push((left && right ? '두 가정 모두 ' : left ? 'A에서는 ' : 'B에서는 ') + message);
      }
      flag(a.capacityFail, b.capacityFail, '손익분기 판매량이 월 한도를 넘습니다.');
      flag(a.profit <= 0, b.profit <= 0, '기준 월 잔액이 0원 이하입니다.');
      flag(a.shortfall, b.shortfall, '목표 기간에 투자비를 회수하기 어렵습니다.');
      r.economicHold = r.reasons.length > 0;
      if (cf.triggered) r.reasons.push('핵심 영역의 점수가 40점에 못 미칩니다.');
      if (gr.risks.length) r.reasons.push('관문별 해소 조건과 비용을 확인해야 합니다.');
      if (Math.min(r.S, r.alt.S) < 65) r.reasons.push('두 가정 중 낮은 점수가 조건부 적합 기준 65점 미만입니다.');
      r.finalBand = {id:'held', name:r.economicHold ? '경제성 재검토' :
        cf.triggered || Math.min(r.S, r.alt.S) < 65 ? '보류' : '조건부 비교'};
      result.ranking.push(r);
    });
    result.ranking.sort(function (a, b) { return b.S - a.S || a.id.localeCompare(b.id); });
    var top = result.ranking[0];
    result.tied = result.ranking.filter(function (r) {return r.S === top.S;}).map(function (r) {return r.id;});
    var altTop = Math.max.apply(null, result.ranking.map(function (r) {return r.alt.S;}));
    result.altTied = result.ranking.filter(function (r) {return r.alt.S === altTop;}).map(function (r) {return r.id;});
    result.top3 = result.ranking.slice(0, 3);
    result.overall = top.S;
    result.overallBand = top.finalBand;
    result.limit = top.economicHold ? 'economy' : cf.triggered ? 'floor' : 'unit-review';
    result.scenario = top.scenario;
    result.hybrid = hybridPairs(result.ranking);
    return result;
  }

  /* ---------- 하이브리드 조합 후보 ---------- */
  function hybridPairs(ranking) {
    var out = [];
    for (var i = 0; i < 3 && i < ranking.length; i++) {
      for (var j = i + 1; j < 4 && j < ranking.length; j++) {
        if (ranking[i].group === ranking[j].group) continue;
        out.push({
          a: ranking[i].name, b: ranking[j].name,
          score: round((ranking[i].S + ranking[j].S) / 2, 1)
        });
      }
    }
    return out.slice(0, 3);
  }

  return {
    areaScores: areaScores, baseScore: baseScore, modelFit: modelFit,
    economyScore: economyScore, capFactor: capFactor, potentialRevenue: potentialRevenue, gateResult: gateResult, confidence: confidence,
    band: band, coreFloor: coreFloor, scenarios: scenarios, evaluate: evaluate,
    sqm: sqm, trial: trial, version: 'SMFI 2.1', revision: 'r2'
  };
});
