/* BLANK SPACE INDEX — 적정임대료 간이 체험 (유효임대료 환산)
   원칙:
   · 계산은 전부 이 브라우저 안에서 끝난다 — 서버로 보내지 않고 저장하지 않는다
   · 시장 범위(밴드) 비교는 하지 않는다. 그것은 계약 사례와 벤치마크가 필요한 정식 진단의 영역이다
   · 보증금 전환율은 이용자가 직접 넣는 가정값이다. 저희 환산 계수가 아니다
   · 금액은 입력을 사실로 전제한 산술 결과이며 적정 여부를 판정하지 않는다 */
(function () {
  'use strict';
  var app = document.getElementById('rent-app');
  if (!app) return;

  var PY = 3.305785;                      /* 1평 = 3.305785㎡ */
  var F = {
    area: 52, deposit: 5000, rent: 320, fee: 15,
    free: 0, term: 24, rate: 3, premium: 0, cut: 5,
  };
  var UNIT = 'sqm';

  function num(v, d) {
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : d;
  }
  function won(n) {
    if (!isFinite(n)) return '-';
    var s = Math.round(n);
    return s.toLocaleString('ko-KR') + '원';
  }
  function manwon(n) {
    if (!isFinite(n)) return '-';
    return (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만원';
  }
  function mon(n) { return (Math.round(n * 10) / 10).toLocaleString('ko-KR'); }

  /* ───────── 계산 ───────── */
  function calc() {
    var areaSqm = UNIT === 'sqm' ? F.area : F.area * PY;
    var A = F.deposit * 1e4;
    var R = F.rent * 1e4;
    var M = F.fee * 1e4;
    var P = F.premium * 1e4;
    var T = Math.max(1, F.term);

    var dep = A * (F.rate / 100) / 12;      /* 보증금 월 환산 가산 */
    var free = R * F.free / T;              /* 렌트프리 월 차감 */
    var enr = R + dep - free;               /* 유효임대료 */
    var prem = P / T;                       /* 권리금 월 환산 (임차인 관점) */

    return {
      areaSqm: areaSqm, R: R, M: M, dep: dep, free: free, enr: enr, prem: prem, T: T,
      diff: enr - R,
      diffPct: R > 0 ? (enr - R) / R * 100 : 0,
      total: enr + M + prem,
      perSqm: areaSqm > 0 ? enr / areaSqm : NaN,
      perPy: areaSqm > 0 ? enr / (areaSqm / PY) : NaN,
      totalPerPy: areaSqm > 0 ? (enr + M) / (areaSqm / PY) : NaN,
    };
  }

  /* ───────── 화면 ───────── */
  function fld(key, label, suffix, hint, step) {
    return '<label class="calc-fld">' +
      '<span class="calc-fld__lbl">' + label + (hint ? '<em>' + hint + '</em>' : '') + '</span>' +
      '<span class="calc-fld__in">' +
      '<input class="wiz__input" type="number" inputmode="decimal" data-k="' + key + '" value="' + F[key] + '"' +
      ' step="' + (step || 1) + '" min="0">' +
      '<b>' + suffix + '</b></span></label>';
  }

  function render() {
    var r = calc();
    var cutAmt = r.enr * F.cut / 100;
    var freeMonths = r.R > 0 ? cutAmt * r.T / r.R : 0;

    app.innerHTML =
      '<div class="calc">' +

      /* 입력 */
      '<div class="calc__in">' +
        '<div class="calc__head">' +
          '<p class="eyebrow">조건 입력</p>' +
          '<div class="calc__unit" role="group" aria-label="면적 단위">' +
            '<button type="button" class="calc__unit-b' + (UNIT === 'sqm' ? ' is-on' : '') + '" data-unit="sqm">㎡</button>' +
            '<button type="button" class="calc__unit-b' + (UNIT === 'py' ? ' is-on' : '') + '" data-unit="py">평</button>' +
          '</div>' +
        '</div>' +
        '<div class="calc__grid">' +
          fld('area', '전용 면적', UNIT === 'sqm' ? '㎡' : '평', '', 0.1) +
          fld('rent', '월 임대료', '만원', '명목') +
          fld('deposit', '보증금', '만원') +
          fld('fee', '관리비', '만원', '월') +
          fld('free', '렌트프리', '개월', '') +
          fld('term', '계약 기간', '개월', '') +
          fld('rate', '보증금 전환율', '%', '연 · 가정값', 0.1) +
          fld('premium', '권리금', '만원', '선택') +
        '</div>' +
        '<p class="calc__note">전환율은 보증금을 월 임대료로 환산할 때 쓰는 <b>이용자 가정값</b>입니다. 저희 진단의 환산 계수가 아니며, 기준시점의 공표 지표에 따라 달라집니다.</p>' +
      '</div>' +

      /* 결과 */
      '<div class="calc__out">' +
        '<div class="calc__hero">' +
          '<span class="lbl">유효임대료(ENR) · 월</span>' +
          '<strong class="calc__big">' + won(r.enr) + '</strong>' +
          '<span class="calc__delta ' + (r.diff > 0 ? 'is-up' : r.diff < 0 ? 'is-down' : '') + '">' +
            '명목 대비 ' + (r.diff >= 0 ? '+' : '−') + won(Math.abs(r.diff)).replace('원', '') + '원 ' +
            '(' + (r.diffPct >= 0 ? '+' : '−') + Math.abs(r.diffPct).toFixed(1) + '%)' +
          '</span>' +
        '</div>' +

        '<table class="calc__t"><caption class="sr-only">유효임대료 환산 내역</caption><tbody>' +
          '<tr><th scope="row">명목 월 임대료</th><td>' + won(r.R) + '</td></tr>' +
          '<tr><th scope="row">보증금 환산 가산<em>' + manwon(F.deposit * 1e4) + ' × 연 ' + F.rate + '% ÷ 12</em></th><td class="is-up">+ ' + won(r.dep) + '</td></tr>' +
          '<tr><th scope="row">렌트프리 차감<em>' + (F.free > 0 ? F.free + '개월 ÷ ' + r.T + '개월' : '없음') + '</em></th><td class="is-down">− ' + won(r.free) + '</td></tr>' +
          '<tr class="calc__t-sum"><th scope="row">유효임대료</th><td>' + won(r.enr) + '</td></tr>' +
        '</tbody></table>' +

        '<div class="calc__kpis">' +
          '<div><span class="lbl">㎡당 월</span><b>' + won(r.perSqm) + '</b></div>' +
          '<div><span class="lbl">평당 월</span><b>' + won(r.perPy) + '</b></div>' +
          '<div><span class="lbl">관리비 포함 총 월부담</span><b>' + won(r.enr + r.M) + '</b></div>' +
          (F.premium > 0
            ? '<div><span class="lbl">권리금 월 환산 포함</span><b>' + won(r.total) + '</b></div>'
            : '<div><span class="lbl">관리비 포함 평당</span><b>' + won(r.totalPerPy) + '</b></div>') +
        '</div>' +

        /* 등가 조합 */
        '<div class="calc__equiv">' +
          '<div class="calc__equiv-head">' +
            '<h3>같은 금액을 내주는 세 가지 방법</h3>' +
            '<label class="calc__cut">유효임대료를 <input class="wiz__input" type="number" data-k="cut" value="' + F.cut + '" min="0" max="50" step="0.5"> % 낮춘다면</label>' +
          '</div>' +
          '<p class="calc__equiv-sub">월 <b>' + won(cutAmt) + '</b>, 연 <b>' + won(cutAmt * 12) + '</b>을 내주는 것과 같습니다. 아래 셋은 유효임대료 기준으로 같은 금액이고, 장부에 남는 명목가와 현금이 나가는 시점만 다릅니다.</p>' +
          '<table class="calc__t calc__t--equiv"><thead><tr><th scope="col">방법</th><th scope="col">조건</th><th scope="col">남는 흔적</th></tr></thead><tbody>' +
            '<tr><th scope="row">명목 인하</th><td>월 임대료 <b>' + won(r.R - cutAmt) + '</b>' +
              '<em>' + manwon(r.R) + ' → ' + manwon(r.R - cutAmt) + '</em></td>' +
              '<td>계약서의 명목가가 내려갑니다. 다음 재계약과 매각 시 기준선이 됩니다.</td></tr>' +
            '<tr><th scope="row">렌트프리</th><td>약 <b>' + mon(freeMonths) + '개월</b> 면제' +
              '<em>' + r.T + '개월 계약 기준 · 기존 ' + F.free + '개월에 더해</em></td>' +
              '<td>명목가는 지켜집니다. 기간이 짧을수록 같은 효과에 더 많은 개월이 듭니다.</td></tr>' +
            '<tr><th scope="row">일시 지원</th><td>총 <b>' + won(cutAmt * r.T) + '</b>' +
              '<em>인테리어·시설 지원 등 계약 기간 전체 환산</em></td>' +
              '<td>명목가가 지켜지고 비용이 초기에 한 번 나갑니다.</td></tr>' +
          '</tbody></table>' +
        '</div>' +

        /* 공실과의 비교 */
        '<div class="calc__cmp">' +
          '<span class="lbl">공실 한 달과 비교하면</span>' +
          '<p>비어 있는 한 달은 명목 임대료 <b>' + won(r.R) + '</b>을 그대로 잃고' +
            (F.fee > 0 ? ' 관리비 부담도 남습니다' : '습니다') + '. ' +
            '같은 ' + r.T + '개월 계약에서 렌트프리 한 달이 유효임대료를 낮추는 폭은 월 <b>' + won(r.R / r.T) + '</b>입니다. ' +
            '공실 한 달의 손실이 렌트프리 ' + r.T + '개월과 맞먹는다는 뜻이고, 계약 기간이 길수록 이 차이는 더 벌어집니다.</p>' +
        '</div>' +

        '<div class="calc__limit">' +
          '<p><b>이 계산기가 하지 않는 것</b> — 지금 조건이 시장 범위의 어디에 있는지는 알려 드리지 않습니다. 그 판단에는 유사 조건의 계약 사례와 지역 벤치마크, 수익 관점의 검증이 필요하고, 적정임대료 진단이 하는 일입니다. 여기 나온 숫자는 입력을 사실로 전제한 산술 결과이며, 적정 여부를 판정하지 않습니다.</p>' +
        '</div>' +

        '<div class="calc__cta">' +
          '<a class="btn btn--primary" href="/apply/?index=rent" data-kpi="적정임대료 진단 신청 · 간이 체험">이 조건으로 적정임대료 진단 신청</a>' +
          '<a class="btn btn--ghost" href="/samples/rent/">결과지 샘플 먼저 보기</a>' +
        '</div>' +
      '</div>' +
      '</div>';
  }

  /* ───────── 입력 반응 ───────── */
  app.addEventListener('input', function (ev) {
    var el = ev.target;
    var k = el.getAttribute && el.getAttribute('data-k');
    if (!k) return;
    var min = k === 'term' ? 1 : 0;
    F[k] = Math.max(min, num(el.value, F[k]));
    var pos = el.selectionStart;
    var active = k;
    render();
    var next = app.querySelector('[data-k="' + active + '"]');
    if (next) {
      try { next.focus({ preventScroll: true }); next.setSelectionRange(pos, pos); } catch (_) { next.focus(); }
    }
  });

  app.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-unit]');
    if (!b) return;
    var u = b.getAttribute('data-unit');
    if (u === UNIT) return;
    /* 단위를 바꾸면 면적 값도 함께 환산한다 */
    F.area = u === 'py' ? Math.round(F.area / PY * 10) / 10 : Math.round(F.area * PY * 10) / 10;
    UNIT = u;
    render();
  });

  render();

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
