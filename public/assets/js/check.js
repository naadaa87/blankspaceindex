/* BLANK SPACE INDEX — 무료 방향 진단
   답변은 보관 동의 후 직접 결과를 요청할 때만 전송한다. 화면 별칭은 제외한다.
   유료 지수 점수와 별도로 사용자 응답 및 단계별 기록에 한해 안내한다. */
(function () {
  'use strict';
  var app = document.getElementById('check-app');
  if (!app) return;

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── 데이터 ───────── */
  var SITUATIONS = [
    { key: 'vacant', label: '공실이다', desc: '비어 있는 공간을 갖고 있습니다' },
    { key: 'leased', label: '임대 중이다', desc: '임차인이 있고, 조건·재계약을 봅니다' },
    { key: 'startup', label: '계약·창업을 검토한다', desc: '들어갈 자리를 알아보고 있습니다' },
    { key: 'trade', label: '매입·매도를 검토한다', desc: '사거나 팔 물건을 보고 있습니다' },
  ];

  var COMMON_Q = [
    {
      id: 'floor', q: '공간은 몇 층에 있나요?',
      opts: [
        { v: 'b', label: '지하' },
        { v: '1', label: '1층' },
        { v: 'up', label: '2층 이상' },
        { v: 'whole', label: '건물 전체·단독' },
      ],
    },
    {
      id: 'size', q: '전용 면적은 어느 정도인가요?',
      opts: [
        { v: 's', label: '33㎡ 미만' },
        { v: 'm', label: '33㎡ 이상 66㎡ 미만' },
        { v: 'l', label: '66㎡ 이상 165㎡ 미만' },
        { v: 'xl', label: '165㎡ 이상' },
      ],
    },
  ];

  var BRANCH_Q = {
    vacant: [
      {
        id: 'period', q: '공실이 얼마나 이어졌나요?',
        opts: [
          { v: 'lt3', label: '3개월 미만' },
          { v: 'm3', label: '3개월 이상 6개월 미만' },
          { v: 'm6', label: '6개월 이상 12개월 미만' },
          { v: 'y1', label: '12개월 이상' },
        ],
      },
      {
        id: 'inquiry', q: '최근 30일에 처음 본 팀 중 몇 팀이 문의했나요?',
        opts: [
          { v: 'none', label: '없었습니다' },
          { v: 'few', label: '1~2팀' },
          { v: 'some', label: '3팀 이상' },
        ],
      },
      {
        id: 'visit', q: '그중 현장을 방문한 팀이 있었나요?',
        opts: [
          { v: 'none', label: '없었습니다' },
          { v: 'no_deal', label: '있었지만 계약은 안 됐습니다' },
          { v: 'visited', label: '있었습니다 · 계약 성사 또는 결과 미확인' },
        ],
      },
      {
        id: 'cut', q: '임대료를 내린 적이 있나요?',
        opts: [
          { v: 'no', label: '없습니다' },
          { v: 'once', label: '한 번 내렸습니다' },
          { v: 'multi', label: '두 번 이상 내렸습니다' },
        ],
      },
    ],
    leased: [
      {
        id: 'renew', q: '재계약 시점이 언제쯤인가요?',
        opts: [
          { v: 'in6', label: '6개월 안' },
          { v: 'in12', label: '6개월 초과 1년 이내' },
          { v: 'later', label: '그 이후' },
        ],
      },
      {
        id: 'feel', q: '지금 임대료, 시장 대비 어떤 느낌인가요?',
        opts: [
          { v: 'low', label: '낮은 것 같습니다' },
          { v: 'mid', label: '비슷한 것 같습니다' },
          { v: 'high', label: '높은 것 같습니다' },
        ],
      },
      {
        id: 'free', q: '렌트프리 등 조건을 제공하고 있나요?',
        opts: [
          { v: 'no', label: '아니요' },
          { v: 'yes', label: '네, 제공 중입니다' },
        ],
      },
      {
        id: 'issue', q: '임차인의 연체나 이슈가 있나요?',
        opts: [
          { v: 'no', label: '없습니다' },
          { v: 'some', label: '가끔 있습니다' },
          { v: 'often', label: '잦습니다' },
        ],
      },
    ],
    startup: [
      {
        id: 'biz', q: '어떤 업종을 계획하고 있나요?',
        opts: [
          { v: 'food', label: '음식점 · 카페' },
          { v: 'retail', label: '소매 · 판매' },
          { v: 'service', label: '서비스 · 사무' },
          { v: 'tbd', label: '아직 정하지 않았습니다' },
        ],
      },
      {
        id: 'stage', q: '지금 어느 단계인가요?',
        opts: [
          { v: 'look', label: '자리를 알아보는 중' },
          { v: 'target', label: '특정 매물을 검토 중' },
          { v: 'sign', label: '가계약·계약 직전' },
        ],
      },
      {
        id: 'history', q: '그 자리, 이전에 어떤 업종이 있었나요?',
        opts: [
          { v: 'same', label: '같은 업종이 있었습니다' },
          { v: 'diff', label: '다른 업종이 있었습니다' },
          { v: 'new', label: '신축이거나 오래 비어 있었습니다' },
        ],
      },
      {
        id: 'permit', q: '용도·인허가 관련 확인은 하셨나요?',
        opts: [
          { v: 'done', label: '확인했습니다' },
          { v: 'part', label: '일부만 확인했습니다' },
          { v: 'no', label: '아직 안 했습니다' },
        ],
      },
    ],
    trade: [
      {
        id: 'dir', q: '어느 쪽을 검토하시나요?',
        opts: [
          { v: 'buy', label: '매입' },
          { v: 'sell', label: '매도' },
        ],
      },
      {
        id: 'stage', q: '지금 어느 단계인가요?',
        opts: [
          { v: 'look', label: '물건을 탐색 중' },
          { v: 'target', label: '특정 물건을 검토 중' },
          { v: 'nego', label: '가격 협상 중' },
        ],
      },
      {
        id: 'occupy', q: '현재 임대 상태는 어떤가요?',
        opts: [
          { v: 'vacant', label: '공실이 있습니다' },
          { v: 'full', label: '전부 임대 중입니다' },
        ],
      },
      {
        id: 'plan', q: '직접 운영·용도 전환도 검토하시나요?',
        opts: [
          { v: 'keep', label: '임대를 유지할 생각입니다' },
          { v: 'convert', label: '직접 운영·용도 전환을 봅니다' },
          { v: 'tbd', label: '아직 정하지 않았습니다' },
        ],
      },
    ],
  };


  var READS = {
    vacant: { href: '/insights/eight-causes/', t: '임대료를 내리기 전에 확인할 여덟 가지' },
    leased: { href: '/insights/effective-rent/', t: '보증금과 렌트프리까지 계산한 진짜 임대료' },
    startup: { href: '/insights/permit-gates/', t: '그 자리에 그 업종이 안 되는 이유' },
    trade: { href: '/insights/average-illusion/', t: '평균 공실률의 착시' },
  };

  /* 방향 안내는 입력 사실·확인 가설·다음 행동으로 구분한다. 유료 채점과 분리한다. */
  var RULES = {
    vacant: {
      finding: vacancyFinding,
      signals: [
        { when: function (a) { return a.cut === 'multi'; }, t: '반복된 임대료 인하', d: '두 번 이상 인하했습니다. 인하 전후의 같은 기간에 문의와 방문이 각각 얼마나 달라졌는지 비교하세요.' },
        { when: function (a) { return a.period === 'm6' || a.period === 'y1'; }, t: '6개월 이상 공실', d: '모집을 중단한 기간과 실제 매물을 내놓은 기간을 나눠 경과를 살펴보세요.' },
        { when: function (a) { return a.floor === 'b'; }, t: '지하층', d: '거리에서 보이는 출입구와 간판, 환기 시설을 방문자의 동선에 맞춰 확인하세요.' }
      ],
      unresolved: function () { return ['채널별 게시 이력과 문의·방문·철회 사유', '건축물대장상 용도와 실제 배기·급배수·전기 조건', '비슷한 층·면적의 실질 임대 조건']; },
      reco: function () { return [
        { slug: 'vacancy', why: '가격, 시설, 접근성 등 여덟 가지 원인을 비교합니다.' },
        { slug: 'rent', why: '임대료를 바꾸기 전에 보증금과 무상 기간까지 같은 기준으로 맞춰 봅니다.' }
      ]; }
    },
    leased: {
      finding: function (_, a) {
        if (a.issue === 'often') return ['입금 내역부터 대조하세요', '연체 등 임차인 관련 문제가 잦다고 답했습니다.', '계약상 납입일과 실제 입금일을 대조하고 미수금과 해결된 건을 나누세요.'];
        if (a.renew === 'in6') return ['재계약 전에 비교 조건을 맞추세요', '재계약까지 6개월 이내라고 답했습니다.', '계약서의 보증금, 임대료, 무상 기간을 정리하고 같은 층·면적의 계약과 비교하세요.'];
        return ['실질 임대료를 비교하세요', '시장과의 차이는 계약 조건을 확인해야 판단할 수 있습니다.', '현재 계약과 주변 사례의 부가세·관리비 포함 여부를 통일하고 보증금과 무상 기간을 반영하세요.'];
      },
      signals: [
        { when: function (a) { return a.free === 'yes'; }, t: '무상 기간 적용', d: '임대료를 받지 않는 개월 수를 계약 기간에 나눠 월평균 수취액을 확인하세요.' },
        { when: function (a) { return a.issue === 'some'; }, t: '간헐적인 임차인 이슈', d: '계약상 납입일과 입금 내역을 확인해 일회성인지 반복되는지 구분하세요.' },
        { when: function (a) { return a.feel === 'high' || a.feel === 'low'; }, t: '체감 임대료 차이', d: '등록된 호가와 최근 성사된 계약을 구분해야 실제 차이를 판단할 수 있습니다.' }
      ],
      unresolved: function () { return ['현 계약서와 부속 합의서', '관리비 중 실비에 해당하는 항목', '유사 면적의 최근 계약 사례']; },
      reco: function () { return [{ slug: 'rent', why: '보증금과 무상 기간을 반영한 임대 조건을 비교합니다.' }]; }
    },
    startup: {
      finding: function (_, a) {
        if (a.stage === 'sign' && a.permit !== 'done') return ['계약 전에 인허가를 확인하세요', '계약 직전이지만 용도와 인허가 확인이 남아 있습니다.', '해당 층의 건축물대장과 예정 영업 내용을 준비해 관할 부서에 가능 여부와 추가 요건을 문의하세요.'];
        if (a.biz === 'tbd' || a.biz === 'unknown') return ['업종 후보를 먼저 좁히세요', '검토할 업종이 아직 정해지지 않았습니다.', '후보별로 필요한 전력·배기·동선을 적고 실제 공간에 갖춰진 조건과 대조하세요.'];
        return ['계획한 영업 범위를 대조하세요', '이전 업종과 같아도 영업 방식에 따라 확인할 항목이 달라집니다.', '도면과 영업 계획을 준비하고 관할 부서의 안내와 현장 설비가 일치하는지 확인하세요.'];
      },
      signals: [
        { when: function (a) { return a.biz === 'food'; }, t: '음식점·카페 설비', d: '조리 방식에 필요한 배기 경로와 급배수, 전력 용량을 확인하세요.' },
        { when: function (a) { return a.history === 'diff' || a.history === 'new'; }, t: '이전 영업 조건 확인 필요', d: '현재 대장상 용도와 실제 공간의 변경 이력을 확인하세요.' },
        { when: function (a) { return a.floor === 'b'; }, t: '지하층', d: '도면에서 피난 동선과 환기 경로를 먼저 살펴보세요.' }
      ],
      unresolved: function () { return ['건축물대장과 해당 층 도면', '예정 업종의 영업 범위와 관할 부서의 안내', '현장 소방·피난·설비 상태']; },
      reco: function (a) {
        var list = [{ slug: 'business', why: '예정 업종에 맞는 여덟 가지 확인 항목을 살펴봅니다.' }];
        if (a.biz === 'tbd' || a.biz === 'unknown') list.unshift({ slug: 'smfi', why: '14가지 수익 모델과 경제성을 검토합니다.' });
        return list;
      }
    },
    trade: {
      finding: function (_, a) {
        if (a.dir === 'buy' && a.plan === 'convert') return ['전환 비용과 운영 조건을 확인하세요', '직접 운영이나 용도 전환을 전제로 매입을 검토하고 있습니다.', '관할 부서에 용도 조건을 확인하고 공사비·영업 준비 기간을 임대 유지안과 비교하세요.'];
        if (a.dir === 'sell') return ['임대 현황과 수취액을 정리하세요', '매도 협의에는 실제 수취액과 향후 지출 근거가 필요합니다.', '호실별 임대차 내역과 입금 기록을 대조하고 남은 무상 기간과 예정 수선비를 적으세요.'];
        return ['임대수입의 근거를 확인하세요', '제시된 가격을 검토하려면 실제 임대 현황과 운영비를 알아야 합니다.', '호실별 월세와 실제 입금액을 비교하고 공실과 수선비를 따로 반영하세요.'];
      },
      signals: [
        { when: function (a) { return a.dir === 'buy' && a.stage === 'nego' && a.plan === 'tbd'; }, t: '활용 계획 미정', d: '임대 유지와 전환 시나리오의 비용을 같은 기간으로 맞춰 비교하세요.' },
        { when: function (a) { return a.occupy === 'vacant'; }, t: '공실 포함', d: '공실 호실의 예상 임대료는 현재 들어오는 수입과 구분해야 합니다.' }
      ],
      unresolved: function () { return ['호실별 임대차 내역과 실제 입금액', '시설 점검 이력과 향후 수선비', '대장상 용도와 실제 운영 상태']; },
      reco: function (a) {
        var rent = { slug: 'rent', why: '현재 임대료와 향후 수입 가정의 기준을 맞춥니다.' };
        if (a.dir !== 'sell' && (a.plan === 'convert' || a.plan === 'tbd')) return [{ slug: 'smfi', why: '운영안별 수익성과 필요한 조건을 확인합니다.' }, rent];
        return [rent, { slug: 'business', why: '목표 임차 업종이 있다면 관련 조건을 확인합니다.' }];
      }
    }
  };

  var INDEX_META = {
    vacancy: { name: '공실 수익화 평가 진단', time: '9문항 · 5분', href: '/index/vacancy/' },
    rent: { name: '적정임대료 진단', time: '7문항 · 5분', href: '/index/rent/' },
    business: { name: '업종 영업 허가신청 진단', time: '2+α문항 · 3분', href: '/index/business/' },
    smfi: { name: '공실 수익화 평가 진단 · 본 평가', time: '3·4단계 · 상담', href: '/index/smfi/' },
  };

  /* ───────── 상태 ───────── */
  var state = emptyState();
  function emptyState() { return { addr: '', situation: null, answers: {}, counts: {}, asOf: '', step: 0 }; }

  /* 계측 — 이벤트 이름과 단계 번호까지만 보낸다. 응답 내용·주소는 싣지 않는다. */
  var SID = (function () {
    try {
      var k = sessionStorage.getItem('bsi_sid');
      if (!k) { var a = new Uint8Array(8); crypto.getRandomValues(a); k = Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); sessionStorage.setItem('bsi_sid', k); }
      return k;
    } catch (_) { return null; }
  })();
  function track(name, step) {
    try {
      var body = JSON.stringify({ e: name, n: step == null ? undefined : String(step), s: SID, p: location.pathname });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', body: body, keepalive: true });
    } catch (_) { /* 계측 실패는 진단에 영향을 주지 않는다 */ }
  }
  var flow = []; // 동적 화면 목록

  function buildFlow() {
    flow = [{ type: 'addr' }, { type: 'situation' }];
    COMMON_Q.forEach(function (q) { flow.push({ type: 'q', q: q }); });
    (BRANCH_Q[state.situation] || []).forEach(function (q) { flow.push({ type: 'q', q: q }); });
    if (state.situation === 'vacant') flow.push({ type: 'counts' });
    flow.push({ type: 'calc' });
    flow.push({ type: 'result' });
  }

  /* ───────── 렌더 ───────── */
  function el(html) {
    var d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstChild;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var qTotal = function () { return flow.filter(function (f) { return f.type === 'q'; }).length; };
  var qIndex = function () {
    var n = 0;
    for (var i = 0; i < state.step; i++) if (flow[i].type === 'q') n++;
    return n;
  };

  function header(showProgress) {
    var pct = 0, label = '';
    if (showProgress) {
      var t = qTotal();
      var i = Math.min(qIndex() + 1, t);
      pct = Math.round(i * 100 / t);
      label = '문항 ' + i + ' / ' + t;
    }
    return (
      '<div class="wiz__top">' +
      (state.step > 0
        ? '<button type="button" class="wiz__back" data-back aria-label="이전으로">&larr; 이전</button>'
        : '<span></span>') +
      (state.addr ? '<span class="wiz__addr" title="' + esc(state.addr) + '">' + esc(state.addr) + '</span>' : '<span></span>') +
      '</div>' +
      (showProgress
        ? '<div class="wiz__meta"><span class="lbl">' + label + '</span><span class="lbl" style="color:var(--slate);">숫자 키로 선택 가능</span></div><div class="wiz__bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>'
        : '')
    );
  }

  function screenAddr() {
    return el(
      '<div class="wiz__screen">' + header(false) +
        '<p class="vc-tag">01　/　공간 선택</p><h2 class="wiz__q">어디를 살펴볼까요?</h2>' +
        '<p class="wiz__hint">비워 두고 바로 시작해도 됩니다. 별칭은 이 화면에만 표시합니다.</p>' +
        '<form class="wiz__addrform" data-addrform>' +
          '<input class="wiz__input" type="text" name="addr" maxlength="60" autocomplete="off" placeholder="예시　건대 2층 상가 (선택)" value="' + esc(state.addr) + '" aria-label="공간 별칭 (선택)">' +
          '<button class="btn btn--primary" type="submit">진단 시작</button>' +
        '</form>' +
        '<p class="wiz__note">주소 검색이나 건축물대장 조회는 하지 않습니다. 상세 주소나 연락처는 적지 마세요.</p>' +
      '</div>'
    );
  }

  function screenSituation() {
    return el(
      '<div class="wiz__screen">' + header(false) +
        '<h2 class="wiz__q">지금 상황과 가장 가까운 것은요?</h2>' +
        '<div class="opts" role="group" aria-label="상황 선택">' +
          SITUATIONS.map(function (s, i) {
            return (
              '<button type="button" class="opt" data-sit="' + s.key + '"><i class="opt__key num">' + (i + 1) + '</i><span><b>' + s.label + '</b><small>' + s.desc + '</small></span></button>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function screenQuestion(q) {
    var opts = q.opts.slice();
    if (q.id === 'visit' && state.answers.inquiry === 'none') opts = opts.slice(0, 1);
    opts.push({ v: 'unknown', label: '모르겠습니다', muted: true });
    return el(
      '<div class="wiz__screen">' + header(true) +
        '<h2 class="wiz__q">' + esc(q.q) + '</h2>' +
        '<div class="opts" role="group" aria-label="' + esc(q.q) + '">' +
          opts.map(function (o, i) {
            return (
              '<button type="button" aria-pressed="' + (state.answers[q.id] === o.v) + '" class="opt' + (o.muted ? ' opt--muted' : '') + '" data-q="' + q.id + '" data-v="' + o.v + '"><i class="opt__key num">' + (i + 1) + '</i><span><b>' + esc(o.label) + '</b></span></button>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function screenCalc() {
    return el(
      '<div class="wiz__screen wiz__screen--calc">' + header(false) +
        '<h2 class="wiz__q">확인하고 있습니다</h2>' +
        '<ul class="calc" data-calc>' +
          ['입력 내용 정리', '위험 신호 대조', '확인이 필요한 항목 분류'].map(function (t) { return '<li><i></i>' + t + '</li>'; }).join('') +
        '</ul>' +
        '<p class="wiz__note">계산은 이 브라우저 안에서 끝납니다.</p>' +
      '</div>'
    );
  }

  // 30일 동안 동일한 모집단을 추적한 기록만 사용한다. 누락과 실제 0을 구별한다.
  var STAGES = [
    ['exposure', '노출'], ['inquiry', '문의'], ['visit', '방문'], ['negotiation', '협상'], ['contract', '계약']
  ];
  function today() {
    var date = new Date();
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function screenCounts() {
    return el(
      '<div class="wiz__screen">' + header(false) +
      '<p class="vc-tag">선택 입력 · 공실</p><h2 class="wiz__q">최근 30일간 몇 팀이 다녀갔나요?</h2>' +
      '<p class="wiz__hint">같은 기간에 이 매물을 처음 본 팀만 따라가며 각 단계에 도달한 팀 수를 적으세요. 한 팀은 단계마다 한 번만 셉니다.</p>' +
      '<form data-vc-form novalidate>' +
      '<p class="vc-tip">모르는 칸은 비워 두세요. 노출은 중복 조회를 뺀 팀 수가 있을 때만 적습니다. 실제로 없었다면 0을 입력하세요.</p>' +
      STAGES.map(function (s, i) {
        var num = state.counts[s[0]];
        return '<label class="vc-field"><span><i>0' + (i + 1) + '</i>' + s[1] + '</span>' +
          '<input aria-describedby="vc-error" aria-label="' + s[1] + ' 팀 수" type="text" inputmode="numeric" autocomplete="off" name="' + s[0] +
          '" placeholder="미확인" value="' + (num == null ? '' : num) + '">팀</label>';
      }).join('') +
      '<p id="vc-error" role="alert"></p><div class="vc-actions">' +
      '<button class="btn btn--primary" type="submit">결과 확인하기</button>' +
      '<button class="btn btn--ghost" type="button" data-vc-skip>기록 없이 보기</button></div></form></div>'
    );
  }

  function countError(c, a) {
    var last;
    for (var i = 0; i < STAGES.length; i++) {
      var s = STAGES[i], v = c[s[0]];
      if (v == null) continue;
      if (!Number.isInteger(v) || v < 0 || v > 9999999) return [s[0], s[1] + ' 수는 0~9,999,999 사이의 정수로 적어 주세요.'];
      if (last && c[last[0]] < v) return [s[0], s[1] + ' 팀이 ' + last[1] + ' 팀보다 많습니다. 같은 기간과 대상인지 확인해 주세요.'];
      last = s;
    }
    if ((a.inquiry === 'none' && c.inquiry > 0) ||
        (a.inquiry === 'few' && c.inquiry != null && (c.inquiry < 1 || c.inquiry > 2)) ||
        (a.inquiry === 'some' && c.inquiry != null && c.inquiry < 3))
      return ['inquiry', '문의를 선택한 구간과 팀 수가 다릅니다. 기록을 고치거나 이전 문항에서 답을 바꿔 주세요.'];
    if ((a.visit === 'none' && c.visit > 0) || ((a.visit === 'no_deal' || a.visit === 'visited') && c.visit === 0))
      return ['visit', '방문 여부와 팀 수가 다릅니다. 기록 또는 이전 답변을 확인해 주세요.'];
    if (a.visit === 'no_deal' && c.contract > 0)
      return ['contract', '앞에서 계약이 없다고 답했습니다. 계약 수나 이전 답변을 확인해 주세요.'];
    // 일부 칸만 채워도, 다른 응답에서 확인된 범위를 위반할 수 없다.
    var least = Math.max(a.inquiry === 'some' ? 3 : a.inquiry === 'few' ? 1 : 0, (a.visit === 'no_deal' || a.visit === 'visited') ? 1 : 0);
    var most = a.inquiry === 'none' ? 0 : a.inquiry === 'few' ? 2 : Infinity;
    if (c.exposure != null && c.exposure < least) return ['exposure', '노출 수가 앞에서 답한 문의 또는 방문 수보다 적습니다. 중복을 뺀 노출 수를 모르면 비워 두세요.'];
    for (var j = 2; j < STAGES.length; j++) {
      var k = STAGES[j][0];
      if (c[k] > (a.visit === 'none' ? 0 : most)) return [k, '앞서 선택한 문의·방문 수보다 다음 단계의 팀이 많습니다. 이전 답변을 확인해 주세요.'];
    }
    return null;
  }

  function bindCounts(node) {
    var form = node.querySelector('[data-vc-form]');
    var error = form.querySelector('[role=alert]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (app.lastElementChild !== node) return;
      var counts = {};
      STAGES.forEach(function (s) {
        var input = form.elements[s[0]], entry = input.value.trim();
        input.removeAttribute('aria-invalid');
        if (entry !== '') counts[s[0]] = /^\d+$/.test(entry) ? Number(entry) : NaN;
      });
      var issue = countError(counts, state.answers);
      if (issue) {
        error.textContent = issue[1];
        form.elements[issue[0]].setAttribute('aria-invalid', 'true');
        form.elements[issue[0]].focus();
        return;
      }
      state.counts = counts;
      next();
    });
    form.querySelector('[data-vc-skip]').addEventListener('click', function () {
      if (app.lastElementChild !== node) return;
      state.counts = {};
      next();
    });
  }

  function stageRows(c) {
    var max = 0;
    STAGES.forEach(function (s) { max = Math.max(max, c[s[0]] || 0); });
    return STAGES.map(function (s, i) {
      var n = c[s[0]], prev = i > 0 && c[STAGES[i - 1][0]];
      var ratio = n != null && prev > 0 ? (n / prev * 100) : null;
      return {
        name: s[1], value: n == null ? '미확인' : n.toLocaleString('ko-KR') + '팀',
        width: n && max ? 100 * n / max : 0, missing: n == null,
        rate: !i ? '기준' : ratio == null ? '계산 불가' :
          ratio > 0 && ratio < 0.1 ? '0.1% 미만' : ratio > 99.9 && ratio < 100 ? '99.9% 초과' : ratio.toFixed(1) + '%'
      };
    });
  }
  function stageChart(rows) {
    return '<div class="vc-chart"><div class="vc-row vc-legend"><span>단계</span><span>최근 30일</span><span>팀 수</span><span>전환율</span></div>' +
      rows.map(function (r) {
        return '<div class="vc-row"><strong>' + r.name + '</strong><span class="vc-track' + (r.missing ? ' is-empty' : '') + '" aria-hidden="true">' +
          '<span style="width:' + r.width + '%"></span></span><span>' + r.value + '</span><span>' + r.rate + '</span></div>';
      }).join('') +
      '<p>최대 팀 수를 기준으로 막대를 그렸습니다. 전환율은 바로 앞 단계 대비 비율입니다. 앞 단계가 0이거나 두 값 중 하나라도 모르면 계산할 수 없습니다.</p></div>';
  }
  // 전체 평균이나 임의의 정상 범위는 적용하지 않는다. 관찰된 사실과 확인할 가설을 구분한다.
  function vacancyFinding(c, a) {
    if (a.inquiry === 'none' && (a.visit === 'no_deal' || a.visit === 'visited'))
      return ['기록 기간을 맞춰 주세요', '문의가 없었지만 방문 기록이 있습니다. 예전 응답의 집계 기간이 다를 수 있습니다.', '최근 30일에 동일한 매물을 처음 본 팀을 기준으로 문의와 방문을 다시 확인하세요.'];
    if (c.contract > 0) return ['계약 기록을 확인하세요', '계약한 팀이 있습니다. 입주 예정일과 아직 비어 있는 호실을 나눠 기록하세요.', '진행 중인 계약은 다음 공실 진단의 모집 대상에서 빼세요.'];
    if (c.negotiation > 0 && (c.contract === 0 || a.visit === 'no_deal'))
      return ['협상 후 계약이 없었습니다', '협상한 ' + c.negotiation.toLocaleString('ko-KR') + '팀이 계약까지 이어지지 않았습니다.', '협상 중인 팀과 철회한 팀을 구분하고, 보증금·원상복구·입주일 중 합의하지 못한 조건을 적으세요.'];
    if (c.visit > 0 || a.visit === 'no_deal' || a.visit === 'visited' || c.negotiation > 0) {
      if (c.negotiation > 0) return ['협상 이후를 확인하세요', '협상한 팀이 있으나 계약 결과를 확인하지 못했습니다.', '협의 중인 팀을 구분하고 계약 여부를 확인한 뒤 다시 비교하세요.'];
      var visits = c.visit > 0 ? c.visit.toLocaleString('ko-KR') + '팀이 방문' : '방문한 팀이 있';
      if (c.negotiation === 0) return ['방문 후 협상이 없었습니다', visits + (c.visit > 0 ? '했지만' : '지만') + ' 조건 협상으로 이어지지 않았습니다.', '방문 메모에서 전력·배기·특약 관련 질문과 실제 거절 사유를 구분한 뒤 현장에서 다시 확인하세요.'];
      return ['방문 이후를 확인하세요', visits + (c.visit > 0 ? '했습니다.' : '습니다.') + (c.contract === 0 || a.visit === 'no_deal' ? ' 계약은 없었고 협상 여부는 미확인입니다.' : ' 협상·계약 여부는 미확인입니다.'), '중개사에게 방문 후 제안한 조건과 돌아온 답을 요청하세요. 전력·배기 등 설비에 관한 질문도 따로 모으세요.'];
    }
    if (c.inquiry > 0 || a.inquiry === 'few' || a.inquiry === 'some') {
      if (c.visit === 0 || a.visit === 'none') return ['문의 후 방문이 없었습니다', '문의가 있었지만 현장 방문으로 이어지지 않았습니다.', '층수·출입 동선·주차 정보를 보완하고 예약한 팀과 실제로 방문한 팀을 나눠 기록하세요.'];
      return ['방문 여부를 확인하세요', '문의한 팀이 방문했는지 확인되지 않았습니다.', '같은 팀의 중복 문의를 합치고 방문 예약과 실제 방문 기록을 대조하세요.'];
    }
    if (c.exposure > 0 && (c.inquiry === 0 || a.inquiry === 'none'))
      return ['노출 후 문의가 없었습니다', '매물을 본 팀은 있었지만 문의가 없었습니다.', '비슷한 층과 면적의 임대 조건을 비교하세요. 대표 사진과 임대 조건 중 한 가지만 바꾸고 반응을 살펴보세요.'];
    if (a.inquiry === 'none' || c.inquiry === 0 || c.exposure === 0)
      return ['매물이 제대로 보이는지 확인하세요', c.exposure === 0 ? '기록상 매물을 확인한 팀이 없습니다.' : '문의가 없었고 실제 노출 수는 확인되지 않았습니다.', '중개 채널별 게재일과 대표 사진, 연락처를 대조하고 실제로 매물을 본 팀 수를 확인하세요.'];
    return ['문의 기록부터 정리하세요', '현재 기록만으로는 어느 단계에서 멈췄는지 알기 어렵습니다.', '한 호실의 최근 30일 문의와 방문을 중복 없이 적고, 상담이 끝난 팀과 진행 중인 팀을 나누세요.'];
  }

  var BRIEF = {
    vacant: ['공실', '공실 점검'],
    leased: ['임대 중', '재계약 점검'],
    startup: ['계약·창업', '계약 전 점검'],
    trade: ['매입·매도', '매매 조건 점검']
  };
  var LABELS = {
    floor: '위치', size: '전용면적', period: '공실 기간', inquiry: '문의', visit: '방문', cut: '임대료 인하',
    renew: '재계약', feel: '체감 임대료', free: '무상 기간', issue: '연체 등',
    biz: '업종', stage: '검토 단계', history: '이전 업종', permit: '인허가 확인',
    dir: '거래 구분', occupy: '임대 상태', plan: '활용 계획'
  };
  function reportAnswers(a) {
    return COMMON_Q.concat(BRANCH_Q[state.situation]).map(function (q) {
      var choice = q.opts.find(function (o) { return o.v === a[q.id]; });
      return [LABELS[q.id], choice ? choice.label : '미확인'];
    });
  }
  function countsSummary(rows) {
    return rows.map(function (r) { return r.name + ' ' + r.value + ' (' + r.rate + ')'; }).join(' → ');
  }

  function screenResult() {
    var situation = state.situation, R = RULES[situation], a = state.answers;
    var finding = R.finding(state.counts, a);
    var answers = reportAnswers(a);
    var known = answers.filter(function (r) { return r[1] !== '미확인'; }).length;
    var rows = situation === 'vacant' && Object.keys(state.counts).length ? stageRows(state.counts) : null;
    var signals = R.signals.filter(function (s) { return s.when(a); }).slice(0, 2);
    var unresolved = R.unresolved(a);
    var recos = R.reco(a).slice(0, 2);
    var brief = BRIEF[situation], asOf = state.asOf || '기준일 미기록';
    var limits = '입력하신 내용에 따른 무료 안내입니다. 현장·서류 대조나 정식 지수 판정은 포함하지 않습니다.';
    var signalsText = signals.length ? signals.map(function (s) { return s.t; }).join(' · ') : '응답 범위에서 추가 신호를 찾지 못했습니다.';
    var nextNames = recos.map(function (r) { return INDEX_META[r.slug].name; }).join(' · ');
    var answerText = answers.map(function (r) { return r.join('  '); }).join(' / ');
    var summary = [
      '[BLANK SPACE INDEX 무료 진단] ' + brief[1] + ' · ' + asOf, answerText,
      finding[0], finding[1], rows ? '최근 30일 · 직전 단계 대비 전환율\n' + countsSummary(rows) : '',
      '우선 조치  ' + finding[2], '참고 신호  ' + signalsText,
      '추가 확인  ' + unresolved.join(' / '), '연계 진단  ' + nextNames, limits
    ].filter(Boolean).join('\n');

    // 같은 화면 데이터로 요약본을 구성한다. 별칭과 연락처는 보관·복사·인쇄에서 제외한다.
    var paper = '<section class="bsi-paper">' +
      '<p>BLANK SPACE INDEX　 /　 3분 무료 진단　 ·　 ' + asOf + '</p>' +
      '<h1>' + brief[1] + '</h1><h2>' + esc(finding[0]) + '</h2><p>' + esc(finding[1]) + '</p>' +
      '<h2>입력 조건</h2><p>' + esc(answerText) + '</p>' +
      (rows ? '<h2>최근 30일 임대 기록</h2><table><thead><tr><th>단계</th><th>중복 제외</th><th>직전 단계 대비 전환율</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr><th>' + r.name + '</th><td>' + r.value + '</td><td>' + r.rate + '</td></tr>'; }).join('') +
        '</tbody></table><p>바로 앞 단계가 0이거나 두 값 중 하나라도 모르면 전환율을 계산할 수 없습니다.</p>' : '') +
      '<h2>먼저 할 일</h2><p>' + esc(finding[2]) + '</p><h2>참고 신호</h2><p>' + esc(signalsText) + '</p>' +
      '<h2>추가로 확인할 자료</h2><ul>' + unresolved.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
      '<p><strong>연계 진단　</strong>' + esc(nextNames) + '</p><p class="paper-foot">' + limits + '　blankspaceindex.com</p></section>';

    return el(
      '<div class="wiz__screen wiz__screen--result">' +
        '<div class="wiz__top">' +
          '<button type="button" class="wiz__back" data-back>&larr; 답변 수정</button>' +
          (state.addr ? '<span class="wiz__addr">' + esc(state.addr) + '</span>' : '') +
          '<span class="vc-complete">진단 완료</span>' +
        '</div>' +
        '<div class="vc-focus"><p>' + brief[1] + '　 /　 ' + asOf + '</p><h2 tabindex="-1" data-vc-title>' + esc(finding[0]) + '</h2>' +
          '<p>' + esc(finding[1]) + '</p></div>' +
        '<div class="vc-task"><strong>먼저 할 일</strong><p>' + esc(finding[2]) + '</p></div>' +
        '<div class="vc-actions">' +
          '<button type="button" class="btn btn--primary" data-bsi-print>한 장 인쇄 · PDF 저장</button>' +
          '<button type="button" class="btn btn--ghost" data-copy>결과 요약 복사</button></div>' +
        (rows ? '<h3 class="vc-sub">임대 진행 흐름</h3>' + stageChart(rows) : '') +
        '<details class="vc-data"' + (rows ? '' : ' open') + '><summary>응답 내역 <span>확인한 문항 ' + known + ' / ' + answers.length + '</span></summary>' +
          '<dl>' + answers.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl></details>' +
        '<h3 class="vc-sub">함께 살필 신호</h3>' +
        (signals.length ? '<div class="res__signals">' + signals.map(function (s) {
          return '<div class="res__signal"><strong>' + esc(s.t) + '</strong><p>' + esc(s.d) + '</p></div>';
        }).join('') + '</div>' : '<p class="muted">' + signalsText + ' 아래 항목은 별도로 확인하세요.</p>') +
        '<h3 class="vc-sub">추가로 확인할 자료</h3>' +
        '<ul class="res__unresolved">' + unresolved.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
        '<p class="wiz__note">' + limits + '</p><h3 class="vc-sub">이어서 살펴볼 진단</h3>' +
        '<div class="res__recos">' + recos.map(function (r) {
          var m = INDEX_META[r.slug];
          return '<a class="reco" href="' + m.href + '"><div><span class="vc-link">' + (r.slug === 'smfi' ? '본 평가' : '셀프 진단') + '</span>' +
            '<b>' + m.name + '</b><p>' + esc(r.why) + '</p></div><span class="reco__meta"><span class="code-tag">' + m.time + '</span><span class="index-card__cta">자세히 보기</span></span></a>';
        }).join('') + '</div>' +
        '<p class="res__read">관련 글　<a href="' + READS[situation].href + '">' + READS[situation].t + '</a></p>' +
        '<div class="res__keep" data-keep>' +
          '<p class="eyebrow">결과 보관 · 선택</p>' +
          '<p class="res__keep-d">결과 코드를 발급하면 90일 동안 다시 열 수 있습니다. 코드가 있는 사람은 누구나 볼 수 있으니 주의하세요. 이메일을 적으면 요약과 코드를 함께 보내 드립니다.</p>' +
          '<div class="res__keep-row">' +
            '<input class="wiz__input" type="email" maxlength="120" data-keep-mail placeholder="name@example.com (선택)" autocomplete="email" aria-label="결과를 받을 이메일">' +
            '<button type="button" class="btn btn--primary" data-keep-go data-kpi="진단 결과 받기">결과 받기</button>' +
          '</div>' +
          '<label class="agree"><input type="checkbox" data-keep-agree><span>보관과 발송을 위한 답변·이메일(선택)의 수집과 이용에 동의합니다. 공간 별칭은 제외합니다. <a href="/legal/privacy/">처리방침</a></span></label>' +
          '<p class="res__keep-msg" data-keep-msg role="status" aria-live="polite"></p>' +
        '</div>' +
        '<div class="res__actions"><button type="button" class="btn btn--ghost" data-restart>처음부터 다시</button></div>' +
        '<textarea class="sr-only" aria-label="복사용 결과 요약" data-summary readonly>' + esc(summary) + '</textarea>' + paper +
      '</div>'
    );
  }

  /* ───────── 전환 ───────── */
  var busy = false;
  function show(step, dir) {
    if (!flow[step]) return;
    var prev = state.step;
    state.step = step;
    if (step !== prev) {
      var ft = flow[step] && flow[step].type;
      if (ft === 'q' || ft === 'situation') track('check_step', step);
      else if (ft === 'result') track('check_done');
    }
    var f = flow[step];
    var rank = f.type === 'result' ? 3 : (f.type === 'addr' || f.type === 'situation') ? 1 : 2;
    document.querySelectorAll('[data-vac-step]').forEach(function (item) {
      if (+item.dataset.vacStep === rank) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    if (f.type === 'calc') state.asOf = today();
    var node =
      f.type === 'addr' ? screenAddr()
      : f.type === 'situation' ? screenSituation()
      : f.type === 'q' ? screenQuestion(f.q)
      : f.type === 'counts' ? screenCounts()
      : f.type === 'calc' ? screenCalc()
      : screenResult();

    while (app.childElementCount > 1) app.firstElementChild.remove();
    var old = app.firstElementChild;
    if (REDUCED || !old) {
      app.innerHTML = '';
      app.appendChild(node);
    } else {
      node.classList.add(dir === 'back' ? 'is-enter-back' : 'is-enter');
      app.appendChild(node);
      old.setAttribute('inert', '');
      var obsolete = old.querySelector('.bsi-paper');
      if (obsolete) obsolete.remove();
      old.classList.add(dir === 'back' ? 'is-exit-back' : 'is-exit');
      setTimeout(function () { old.remove(); node.classList.remove('is-enter', 'is-enter-back'); }, 210);
    }
    bind(node, f);
    /* 전환 후 위저드 상단 정렬 — 모바일에서 다음 문항이 시야에 오도록 */
    if (state.step > 0 || dir === 'back') {
      var top = app.getBoundingClientRect().top + window.pageYOffset - 84;
      if (Math.abs(window.pageYOffset - top) > 40) window.scrollTo({ top: top, behavior: REDUCED ? 'auto' : 'smooth' });
    }
    var first = f.type === 'result' ? node.querySelector('[data-vc-title]') : node.querySelector('h2, .opt');
    if (first && first.tagName === 'H2') first.tabIndex = -1;
    if (first && f.type !== 'calc') first.focus({ preventScroll: true });
    if (f.type === 'calc') runCalc(node);
    app.setAttribute('data-step-type', f.type);
  }

  function next() { if (state.step < flow.length - 1) show(state.step + 1, 'fwd'); }
  function back() {
    if (state.step === 0) return;
    var target = state.step - 1;
    if (flow[target] && flow[target].type === 'calc') target--; // 결과에서 뒤로 → 마지막 문항
    show(target, 'back');
  }

  function pick(btn, cb) {
    if (busy || !app.lastElementChild.contains(btn)) return;
    busy = true;
    btn.classList.add('is-picked');
    setTimeout(function () { busy = false; cb(); }, REDUCED ? 40 : 300);
  }

  function bind(node, f) {
    var backBtn = node.querySelector('[data-back]');
    if (backBtn) backBtn.addEventListener('click', function () {
      if (!busy && app.lastElementChild === node) back();
    });
    if (f.type === 'counts') bindCounts(node);

    if (f.type === 'addr') {
      node.querySelector('[data-addrform]').addEventListener('submit', function (e) {
        e.preventDefault();
        if (app.lastElementChild !== node) return;
        state.addr = e.target.addr.value.trim();
        next();
      });
    }
    if (f.type === 'situation') {
      node.querySelectorAll('[data-sit]').forEach(function (b) {
        b.addEventListener('click', function () {
          pick(b, function () {
            if (state.situation !== b.dataset.sit) {
              state.answers = {};
              state.counts = {};
            }
            state.situation = b.dataset.sit;
            buildFlow();
            show(2, 'fwd'); // 공통 문항 시작
          });
        });
      });
    }
    if (f.type === 'q') {
      node.querySelectorAll('[data-q]').forEach(function (b) {
        b.addEventListener('click', function () {
          pick(b, function () {
            state.answers[b.getAttribute('data-q')] = b.getAttribute('data-v');
            next();
          });
        });
      });
    }
    if (f.type === 'result') {
      node.querySelector('[data-restart]').addEventListener('click', function () {
        state = emptyState();
        if (CODE) history.replaceState(null, '', location.pathname);
        buildFlow();
        show(0, 'back');
      });
      /* 결과 보관 — 코드 발급(+이메일) */
      var keep = node.querySelector('[data-keep]');
      if (keep) {
        var kGo = keep.querySelector('[data-keep-go]');
        var kMail = keep.querySelector('[data-keep-mail]');
        var kAgree = keep.querySelector('[data-keep-agree]');
        var kMsg = keep.querySelector('[data-keep-msg]');
        kGo.addEventListener('click', function () {
          var mail = (kMail.value || '').trim();
          if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) { kMsg.textContent = '이메일 주소를 다시 확인해 주세요.'; kMail.focus(); return; }
          if (!kAgree.checked) { kMsg.textContent = '수집·이용에 동의해 주셔야 보관할 수 있습니다.'; kAgree.focus(); return; }
          kGo.disabled = true; kMsg.textContent = '보관하는 중…';
          var ta = node.querySelector('[data-summary]');
          fetch('/api/check', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              result: { situation: state.situation, answers: state.answers, counts: state.counts, asOf: state.asOf },
              summary: mail && ta ? ta.value : '', email: mail, agree: 'yes'
            }),
          }).then(function (r) { return r.json(); }).then(function (j) {
            if (!j || !j.ok || !/^BSI-[A-Z0-9]{6}$/.test(j.code)) throw new Error((j && j.error) || 'fail');
            try { window.localStorage.setItem('bsi_check_code', j.code); } catch (_) {}
            track(mail ? 'check_lead' : 'check_save');
            var url = location.origin + '/check/?code=' + encodeURIComponent(j.code);
            keep.innerHTML = '<p class="eyebrow" style="margin-bottom:10px;">결과 보관</p>' +
              '<p class="res__keep-d">결과 코드는 <b style="letter-spacing:.06em">' + j.code + '</b> 입니다. 아래 주소로 90일 동안 같은 결과를 다시 열 수 있습니다.</p>' +
              '<p class="res__keep-url"><a href="' + url + '">' + url + '</a></p>' +
              (j.mailed ? '<p class="res__keep-msg">입력하신 이메일로도 보내 드렸습니다.</p>' : mail ? '<p class="res__keep-msg">메일을 보내지 못했습니다. 위의 코드를 따로 보관하세요.</p>' : '') +
              '<p class="res__keep-msg">전문가 진단을 신청하실 때 이 결과가 자동으로 이어집니다.</p>';
          }).catch(function (e) {
            kGo.disabled = false;
            kMsg.textContent = '지금은 보관이 되지 않았습니다. 위의 ‘결과 요약 복사’로 내용을 담아 두셔도 됩니다.';
            console.warn('check save', e);
          });
        });
      }

      var copyBtn = node.querySelector('[data-copy]');
      copyBtn.addEventListener('click', function () {
        var ta = node.querySelector('[data-summary]');
        var done = function () {
          copyBtn.textContent = '복사되었습니다';
          setTimeout(function () { copyBtn.textContent = '결과 요약 복사'; }, 1800);
        };
        function manual() {
          ta.select();
          try { if (document.execCommand('copy')) { done(); return; } } catch (_) {}
          ta.className = 'vc-manual';
          ta.focus();
          ta.select();
          copyBtn.textContent = '아래 요약을 직접 복사하세요';
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, manual);
        else manual();
      });
    }
  }

  function runCalc(node) {
    var items = node.querySelectorAll('[data-calc] li');
    var i = 0;
    (function tick() {
      if (app.lastElementChild !== node) return;
      if (i > 0) items[i - 1].classList.add('is-done');
      if (i < items.length) {
        items[i].classList.add('is-on');
        i++;
        setTimeout(tick, REDUCED ? 20 : 200);
      } else {
        setTimeout(function () { if (app.lastElementChild === node) next(); }, REDUCED ? 20 : 160);
      }
    })();
  }

  /* 키보드 숫자 선택 */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || !/^[1-9]$/.test(e.key)) return;
    var t = flow[state.step] && flow[state.step].type;
    if (t !== 'q' && t !== 'situation') return;
    var btns = app.lastElementChild.querySelectorAll('.opt');
    var idx = parseInt(e.key, 10) - 1;
    if (btns[idx]) btns[idx].click();
  });

  /* 시작 — ?code= 로 들어오면 보관해 둔 결과를 그대로 다시 연다 */
  var CODE = new URLSearchParams(location.search).get('code') || '';
  if (/^BSI-[A-Z0-9]{6}$/.test(CODE)) {
    app.innerHTML = '<div class="wiz__screen"><p class="eyebrow">결과 불러오는 중</p><p class="lead">보관해 둔 진단 결과를 여는 중입니다.</p></div>';
    fetch('/api/check?code=' + encodeURIComponent(CODE)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.result) throw new Error((j && j.error) || 'not_found');
      var saved = j.result;
      if (!SITUATIONS.some(function (s) { return s.key === saved.situation; }) || !saved.answers) throw new Error('invalid');
      var resumed = emptyState();
      resumed.situation = saved.situation;
      COMMON_Q.concat(BRANCH_Q[saved.situation]).forEach(function (q) {
        var answer = saved.answers[q.id];
        if (answer !== 'unknown' && !q.opts.some(function (o) { return o.v === answer; })) throw new Error('invalid');
        resumed.answers[q.id] = answer;
      });
      if (saved.situation === 'vacant' && saved.counts) {
        STAGES.forEach(function (s) {
          var value = saved.counts[s[0]];
          if (value != null) resumed.counts[s[0]] = value;
        });
        if (countError(resumed.counts, resumed.answers)) throw new Error('invalid');
      }
      if (typeof saved.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.asOf)) resumed.asOf = saved.asOf;
      state = resumed;
      buildFlow();
      track('check_resume');
      show(flow.length - 1, 'fwd');
    }).catch(function (e) {
      var gone = String(e && e.message) === 'expired';
      app.innerHTML = '<div class="wiz__screen"><p class="eyebrow">결과를 찾지 못했습니다</p>' +
        '<p class="lead">' + (gone ? '보관 기간 90일이 지나 결과가 지워졌습니다.' : '그 코드로 보관된 결과가 없습니다. 코드를 다시 확인해 주세요.') + '</p>' +
        '<p class="btn-row"><a class="btn btn--primary" href="/check/">진단 다시 시작하기</a></p></div>';
    });
  } else {
    buildFlow();
    track('check_start');
    show(0, 'fwd');
  }
})();
