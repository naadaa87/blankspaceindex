/* BLANK SPACE INDEX — 영업 허가 관문 간이 확인
   원칙(위음성 0):
   · 안 되는 것을 된다고 말하지 않는다. 확정할 수 없는 값은 '통과'로 처리하지 않고 '확인 필요'로 남긴다
   · 계산은 전부 이 브라우저 안에서 끝난다 — 서버로 보내지 않고 저장하지 않는다
   · 공부(公簿) 기준의 사전 스크리닝이며 인허가를 보장하지 않는다. 최종 판단은 관할 행정청에 있다
   · 수치의 출처와 기준시점은 화면 하단에 그대로 적는다 */
(function () {
  'use strict';
  var app = document.getElementById('gate-app');
  if (!app) return;

  /* ───────── 기준값 ─────────
     오수발생량 — 환경부고시 제2025-165호(2025. 10. 1. 시행) 별표, 1일 오수발생량 L/㎡
     주차 분모 — 「주차장법 시행령」 별표 1, 법제처 찾기쉬운 생활법령정보 2026. 10. 15. 기준시점 */
  var SEWAGE = {
    food:   { t: '일반음식점', v: 60 },
    cafe:   { t: '휴게음식점·제과점', v: 35 },
    office: { t: '사무소·소매점·학원·미용원', v: 15 },
    none:   { t: '공실·모름', v: null },
  };
  var PARK = {
    amuse:  { t: '위락시설', v: 100 },
    sales:  { t: '판매·업무·의료·운동·문화집회시설', v: 150 },
    nbh:    { t: '제1종·제2종 근린생활시설 · 숙박시설', v: 200 },
    etc:    { t: '그 밖의 건축물', v: 300 },
    factory:{ t: '수련시설 · 공장', v: 350 },
    unknown:{ t: '모름', v: null },
  };
  var BIZ = {
    food:  { t: '일반음식점', sew: 'food',   multi: true },
    cafe:  { t: '휴게음식점 · 제과점', sew: 'cafe', multi: true },
    shop:  { t: '소매점', sew: 'office', multi: false },
    office:{ t: '사무소', sew: 'office', multi: false },
    academy:{ t: '학원', sew: 'office', multi: 'capacity' },
    beauty:{ t: '미용원', sew: 'office', multi: false },
    other: { t: '그 밖 · 아직 미정', sew: null, multi: 'unknown' },
  };

  var S = {
    biz: 'food', area: 100, floor: 'b1', door: 'unknown', duplex: 'no',
    useFrom: 'nbh', useTo: 'same', prev: 'none', illegal: 'unknown', school: 'unknown',
  };

  var ST = {
    ok:      ['CLEAR', '공부 기준 통과'],
    warn:    ['CONDITIONAL', '조건 충족 시 가능'],
    neutral: ['UNVERIFIED', '확인 필요'],
    fail:    ['BLOCK', '결격'],
  };

  function num(v, d) { var n = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : d; }
  function cars(area, denom) { return denom ? area / denom : null; }
  function fmt(n, dg) { return (Math.round(n * Math.pow(10, dg || 0)) / Math.pow(10, dg || 0)).toLocaleString('ko-KR'); }

  /* ───────── 관문 판정 ───────── */
  function gates() {
    var b = BIZ[S.biz], g = [];
    var bizName = b.t;
    var floorT = S.floor === 'b1' ? '지하층' : S.floor === 'f1' ? '지상 1층' : '2층 이상';

    /* 1 — 용도지역·조례 */
    g.push({
      n: '용도지역·조례', st: 'neutral',
      p: ['용도지역과 지구단위계획, 지방자치단체 조례는 주소마다 다르고 이 화면의 입력만으로는 확인할 수 없습니다. 같은 건물·같은 면적이라도 지역에 따라 허용 업종이 달라집니다.'],
      ask: '이 주소의 용도지역에서 ' + bizName + ' 영업이 허용되는지, 지구단위계획이나 조례로 제한되는 업종이 있는지 확인 부탁드립니다.',
    });

    /* 2 — 건물 용도 */
    var changing = S.useTo !== 'same' && S.useTo !== S.useFrom;
    if (S.useFrom === 'unknown') {
      g.push({
        n: '건물 용도', st: 'neutral',
        p: ['건축물대장의 용도를 모르는 상태입니다. 대장 용도는 정부24나 세움터에서 바로 열람할 수 있고, 이 관문의 출발점입니다.'],
        ask: '건축물대장상 이 호실의 용도가 무엇인지, ' + bizName + ' 영업에 용도변경이 필요한지 확인 부탁드립니다.',
      });
    } else if (changing) {
      g.push({
        n: '건물 용도', st: 'warn',
        p: [PARK[S.useFrom].t + '에서 ' + PARK[S.useTo].t + '으로 용도를 바꾸는 상황입니다. 용도변경은 그 자체로 끝나지 않고 <b>주차와 정화조를 다시 계산하게 만듭니다</b> — 아래 두 관문이 이 변경에 따라 움직입니다.'],
        ask: PARK[S.useFrom].t + '을 ' + PARK[S.useTo].t + '으로 용도변경할 때 필요한 절차와 추가로 요구되는 사항을 알려 주시기 바랍니다.',
      });
    } else {
      g.push({
        n: '건물 용도', st: 'neutral',
        p: ['용도변경 없이 현재 용도(' + PARK[S.useFrom].t + ') 그대로 쓰시는 경우입니다. 다만 업종별로 허용되는 세부 용도는 조례와 관할 해석에 따라 달라져, 대장 용도가 같다는 사실만으로 통과로 처리하지 않습니다.'],
        ask: '현재 대장 용도인 ' + PARK[S.useFrom].t + ' 상태에서 ' + bizName + ' 영업 신고가 가능한지 확인 부탁드립니다.',
      });
    }

    /* 3 — 위반건축물 표기 */
    if (S.illegal === 'yes') {
      g.push({
        n: '위반건축물 표기', st: 'warn',
        p: ['대장에 위반건축물로 표기된 상태입니다. 「건축법」 제79조 제2항은 허가권자가 시정명령을 받고 이행하지 않은 건축물에 대해 다른 법령에 따른 영업이나 그 밖의 행위의 허가·면허·인가·등록·지정 등을 하지 않도록 요청할 수 있게 하고 있어, <b>영업 인허가가 막힐 수 있는 관문</b>입니다.',
            '표기 자체보다 시정명령의 이행 여부가 기준입니다. 위반 부분이 내 호실과 무관하더라도 같은 건축물이면 영향을 받을 수 있으니, 해소 계획과 부담 주체를 계약 조건에 적어 두시는 편이 안전합니다.'],
        ask: '이 건축물의 위반 내용과 시정명령 이행 여부, 그리고 「건축법」 제79조 제2항에 따라 영업 인허가가 제한되는 상태인지 확인 부탁드립니다.',
      });
    } else if (S.illegal === 'no') {
      g.push({
        n: '위반건축물 표기', st: 'ok',
        p: ['대장에 위반건축물 표기가 없는 상태입니다. 대장 기준의 통과이며, 현장이 대장과 다르면 결과도 달라집니다 — 무단 증축이나 가설물은 대장에 아직 반영되지 않은 경우가 있습니다.'],
        ask: '',
      });
    } else {
      g.push({
        n: '위반건축물 표기', st: 'neutral',
        p: ['건축물대장 첫 장 우측 상단의 위반건축물 표기를 확인하지 못한 상태입니다. 정부24에서 대장을 열람하면 바로 보입니다.'],
        ask: '이 건축물에 위반건축물 표기나 진행 중인 시정명령이 있는지 확인 부탁드립니다.',
      });
    }

    /* 4 — 정화조·오수 */
    var sewNew = b.sew ? SEWAGE[b.sew].v : null;
    var sewOld = SEWAGE[S.prev].v;
    if (sewNew == null) {
      g.push({
        n: '정화조·오수', st: 'neutral',
        p: ['업종이 정해지면 1㎡당 1일 오수발생량이 정해지고, 거기에 면적을 곱한 값이 이 호실의 산정량이 됩니다. 업종을 먼저 정하셔야 계산이 됩니다.'],
        ask: '이 건물에 설치된 개인하수처리시설의 종류와 신고 용량, 현재 입주 용도들로 산정되는 오수발생량의 합계를 알려 주시기 바랍니다.',
      });
    } else {
      var litNew = sewNew * S.area;
      var lines = ['' + bizName + '은 1일 오수발생량이 1㎡당 ' + sewNew + '리터로 산정됩니다. ' + fmt(S.area, 1) + '㎡면 이 호실의 산정량은 <b>1일 ' + fmt(litNew) + '리터</b>입니다.'];
      var st4 = 'neutral';
      if (sewOld != null) {
        var litOld = sewOld * S.area;
        var diff = litNew - litOld;
        if (diff > 0) {
          lines.push('직전 용도(' + SEWAGE[S.prev].t + ', ' + sewOld + '리터)보다 <b>1일 ' + fmt(diff) + '리터 늘어납니다</b>' +
            (sewOld > 0 ? ' — 약 ' + fmt(litNew / litOld, 1) + '배' : '') + '. 늘어난 양이 건물에 설치된 용량 안에 들어가는지가 이 관문의 전부입니다.');
          st4 = 'warn';
        } else if (diff < 0) {
          lines.push('직전 용도(' + SEWAGE[S.prev].t + ', ' + sewOld + '리터)보다 오히려 줄어듭니다. 용량 측면에서는 유리한 방향이지만, 건물 전체 합계는 다른 호실의 용도에도 달려 있어 통과로 확정하지 않습니다.');
        } else {
          lines.push('직전 용도와 산정 기준이 같아 이 호실의 산정량은 달라지지 않습니다.');
        }
      }
      lines.push('용량은 호실이 아니라 <b>건물 단위로 공유</b>됩니다. 같은 건물에 이미 음식점이 있다는 사실은 가능하다는 근거가 아니라 남은 여유가 줄었다는 신호입니다. 면적도 계약서 숫자가 아니라 공용부분을 제외한 기준으로 셉니다.');
      g.push({
        n: '정화조·오수', st: st4, p: lines,
        ask: '이 건물에 설치된 개인하수처리시설의 신고 용량과, 현재 입주 용도들의 오수발생량 합계에 ' + bizName + ' ' + fmt(S.area, 1) + '㎡(1일 ' + fmt(litNew) + '리터)를 더해도 용량 안에 들어오는지 확인 부탁드립니다.',
      });
    }

    /* 5 — 주차 */
    if (!changing) {
      g.push({
        n: '주차', st: 'neutral',
        p: ['용도변경이 없으면 「주차장법 시행령」 제6조 제4항의 추가 확보 산정은 발생하지 않습니다. 다만 설치기준은 지방자치단체 조례로 2분의 1 범위에서 강화·완화될 수 있어, 조례 기준으로 다시 확인해야 합니다.'],
        ask: '이 자리에서 용도변경 없이 영업할 때 부설주차장 추가 확보 의무가 없는지, 관할 조례의 설치기준을 알려 주시기 바랍니다.',
      });
    } else if (PARK[S.useFrom].v == null || PARK[S.useTo].v == null) {
      g.push({
        n: '주차', st: 'neutral',
        p: ['변경 전·후 용도가 정해지면 면적을 용도별 분모로 나눠 요구 대수를 계산할 수 있습니다. 확보해야 하는 양은 변경 후 전부가 아니라 <b>변경 전과의 차이</b>입니다.'],
        ask: '용도변경 시 추가로 확보해야 하는 부설주차장 대수를 관할 조례 기준으로 산정해 주시기 바랍니다.',
      });
    } else {
      var cOld = cars(S.area, PARK[S.useFrom].v), cNew = cars(S.area, PARK[S.useTo].v);
      var dC = cNew - cOld;
      var p5 = ['「주차장법 시행령」 별표 1의 분모로 나누면 ' + PARK[S.useFrom].t + '은 ' + PARK[S.useFrom].v + '㎡당 1대, ' +
        PARK[S.useTo].t + '은 ' + PARK[S.useTo].v + '㎡당 1대입니다. ' + fmt(S.area, 1) + '㎡를 각각 나누면 <b>' +
        fmt(cOld, 2) + '대 → ' + fmt(cNew, 2) + '대</b>로 산정됩니다.'];
      if (dC > 0) {
        p5.push('같은 시행령 제6조 제4항에 따라 그 차이인 <b>약 ' + fmt(dC, 2) + '대</b>를 추가로 확보해야 합니다. 끝수 처리와 복합용도 합산 방식은 관할 기준을 따릅니다. 차이가 한 대뿐이어도 둘 자리가 없으면 계획은 거기서 멈춥니다.');
      } else {
        p5.push('변경 후 요구 대수가 늘지 않아 추가 확보 의무는 발생하지 않는 방향입니다. 다만 조례로 기준이 강화될 수 있어 통과로 확정하지 않습니다.');
      }
      p5.push('대지 안에 자리가 없으면 부설주차장 규모가 300대 이하일 때 부지 인근에 설치하는 길이 있고, 인근의 범위는 시·군·구 조례가 정합니다.');
      g.push({
        n: '주차', st: dC > 0 ? 'warn' : 'neutral', p: p5,
        ask: PARK[S.useFrom].t + '을 ' + PARK[S.useTo].t + '으로 바꿀 때 ' + fmt(S.area, 1) + '㎡ 기준으로 추가 확보해야 하는 주차 대수가 몇 대인지, 인근 설치가 가능한 범위는 어디까지인지 확인 부탁드립니다.',
      });
    }

    /* 6 — 소방·피난 (다중이용업) */
    var thr = S.floor === 'b1' ? 66 : 100;
    if (b.multi === true) {
      var exempt = (S.floor === 'f1') && S.door === 'yes' && S.duplex === 'no';
      if (S.area >= thr) {
        if (exempt) {
          g.push({
            n: '소방·피난', st: 'warn',
            p: ['면적은 기준(' + thr + '㎡)을 넘지만, 「다중이용업소의 안전관리에 관한 특별법 시행령」 제2조제1호가목 단서의 제외 대상에 들어갈 수 있는 구조입니다 — 지상 1층이고 주된 출입구가 건축물 외부의 지면과 직접 연결되며 내부계단 복층이 아닌 경우입니다.',
                '다만 면적 산정은 계약서 숫자가 아니라 공용 계단·복도를 제외한 영업장 기준이고, 출입구가 내부 복도나 로비를 거치는지는 도면으로 판단합니다. 기준선 근처라면 관할에 맞춰 보셔야 합니다.'],
            ask: '영업장 ' + fmt(S.area, 1) + '㎡, 지상 1층, 주된 출입구가 외부 지면과 직접 연결된 구조에서 ' + bizName + '이 다중이용업에 해당하는지, 안전시설등 완비증명이 필요한지 확인 부탁드립니다.',
          });
        } else {
          g.push({
            n: '소방·피난', st: 'warn',
            p: ['같은 시행령 제2조제1호가목은 휴게음식점·제과점·일반음식점의 영업장 바닥면적 합계가 <b>100㎡ 이상</b>(영업장이 지하층이면 <b>66㎡ 이상</b>)이면 다중이용업으로 봅니다. ' +
                floorT + '에 ' + fmt(S.area, 1) + '㎡이면 <b>기준선을 넘습니다</b>.',
                S.floor === 'b1'
                  ? '지하층은 면제 단서(지상 1층 또는 지상과 직접 접하는 층 + 외부 지면과 직접 연결된 주된 출입구)를 쓸 수 없고, 같은 시행령 [별표 1의2]는 간이스프링클러설비 설치 대상으로 지하층에 설치된 영업장을 들고 있습니다. 공사의 성격이 지상과 달라집니다.'
                  : (S.duplex === 'yes'
                      ? '내부계단으로 연결된 복층구조는 가목 단서의 제외 대상에서 아예 빠져 있어, 1층에 걸쳐 있고 각 층에 외부 출입구가 있어도 다중이용업에 해당한다는 것이 법제처 해석(안건번호 23-1156, 2024. 1. 22. 회신)입니다.'
                      : '2층 이상은 면제 단서의 대상이 아닙니다. 단서는 지상 1층 또는 지상과 직접 접하는 층만 대상으로 하므로, 면적 기준을 넘으면 그대로 해당됩니다.'),
                '해당되면 공사 전에 소방서에 안전시설등 설치신고를 하고, 안전시설등 완비증명서를 받은 뒤 관계기관의 허가·등록·신고를 거치는 순서가 됩니다. 증명서에는 영업장 설치층과 사용면적, <b>구획된 실의 수</b>가 적히므로 칸막이를 다 세운 뒤에 상의하면 다시 뜯는 공사가 됩니다.'],
            ask: '영업장 ' + floorT + ' ' + fmt(S.area, 1) + '㎡에서 ' + bizName + '을 하려 합니다. 다중이용업 해당 여부와 설치해야 하는 안전시설등, 설치신고 절차를 확인 부탁드립니다.',
          });
        }
      } else {
        g.push({
          n: '소방·피난', st: 'neutral',
          p: [floorT + ' 기준선은 ' + thr + '㎡이고 입력하신 면적은 ' + fmt(S.area, 1) + '㎡로 <b>기준선 아래</b>입니다. 이대로면 가목의 면적 요건에 닿지 않습니다.',
              '다만 면적은 「건축법 시행령」 제119조제1항제3호에 따라 산정한 영업장 바닥면적이고, 계약서나 분양 자료의 임대 면적과 다를 수 있습니다. 기준선과의 차이가 ' + fmt(thr - S.area, 1) + '㎡뿐이어서 통과로 확정하지 않습니다.'],
          ask: '영업장 ' + floorT + ' ' + fmt(S.area, 1) + '㎡로 ' + bizName + '을 하려 합니다. 영업장 바닥면적 산정 기준으로도 다중이용업 기준선 아래인지 확인 부탁드립니다.',
        });
      }
    } else if (b.multi === 'capacity') {
      g.push({
        n: '소방·피난', st: 'neutral',
        p: ['학원은 면적이 아니라 <b>수용인원</b>이 기준이고, 같은 건축물에 다른 다중이용업이나 학원이 함께 있는지에 따라서도 달라집니다. 이 화면의 입력만으로는 판단하지 않습니다.'],
        ask: '학원 ' + fmt(S.area, 1) + '㎡를 계획하고 있습니다. 수용인원 기준으로 다중이용업에 해당하는지, 같은 건축물의 다른 영업장이 판단에 영향을 주는지 확인 부탁드립니다.',
      });
    } else if (b.multi === 'unknown') {
      g.push({
        n: '소방·피난', st: 'neutral',
        p: ['업종이 정해지면 다중이용업 해당 여부를 볼 수 있습니다. 음식점 계열은 면적과 층, 주된 출입구의 구조로 갈리고, 노래연습장·PC방·목욕장 등은 업종 자체가 열거되어 있습니다.'],
        ask: '계획 중인 업종이 다중이용업에 해당하는지, 해당되면 어떤 안전시설등이 필요한지 확인 부탁드립니다.',
      });
    } else {
      g.push({
        n: '소방·피난', st: 'neutral',
        p: [bizName + '은 음식점 계열의 면적·층 기준이 그대로 적용되는 업종이 아닙니다. 다만 건물 전체의 소방 기준과 피난 동선은 별개로 적용되고, 용도변경이 끼면 소방 기준이 함께 올라오는 경우가 많습니다.'],
        ask: bizName + ' 영업에 적용되는 소방시설 기준과 피난 요건, 용도변경에 따라 추가되는 소방 기준이 있는지 확인 부탁드립니다.',
      });
    }

    /* 7 — 학교 주변 제한 */
    if (S.school === 'yes') {
      g.push({
        n: '학교 주변 제한', st: 'warn',
        p: ['교육환경보호구역 안이거나 경계 근처입니다. 기준점이 둘입니다 — 절대보호구역은 <b>학교출입문에서 직선거리 50미터</b>, 상대보호구역은 <b>학교경계등에서 직선거리 200미터</b>입니다. 재는 출발점이 다르니 지도에서 직접 재 본 숫자로 판단하지 마시고 교육감이 고시한 도면을 보셔야 합니다.',
            '금지되는 행위와 시설은 「교육환경 보호에 관한 법률」 제9조에 열거되어 있고, 상대보호구역에서는 심의를 거쳐 허용되는 경우가 있습니다.'],
        ask: '이 주소가 교육환경보호구역에 포함되는지, 절대보호구역인지 상대보호구역인지, 그리고 ' + bizName + ' 영업이 금지 또는 심의 대상인지 고시 도면 기준으로 확인 부탁드립니다.',
      });
    } else if (S.school === 'no') {
      g.push({
        n: '학교 주변 제한', st: 'neutral',
        p: ['주변에 학교가 없다고 보신 상태입니다. 다만 유치원과 특수학교, 신설 예정 학교까지 포함되고 기준점이 학교출입문과 학교용지 경계로 나뉘어 있어, 체감 거리로는 멀어 보이는 자리도 구역에 걸리는 경우가 있습니다. 통과로 확정하지 않습니다.'],
        ask: '이 주소가 교육환경보호구역에 포함되지 않는지 고시 도면으로 확인 부탁드립니다.',
      });
    } else {
      g.push({
        n: '학교 주변 제한', st: 'neutral',
        p: ['학교 인접 여부를 확인하지 못한 상태입니다. 교육환경보호구역은 교육감이 설정·고시하므로 관할 교육지원청에서 도면으로 확인하는 것이 가장 빠릅니다.'],
        ask: '이 주소가 교육환경보호구역에 포함되는지, 포함되면 ' + bizName + '이 제한 대상인지 확인 부탁드립니다.',
      });
    }

    /* 8 — 지역 개별 규정 */
    g.push({
      n: '지역 개별 규정', st: 'neutral',
      p: ['자치법규는 지역마다 다르고 개정도 잦습니다. 같은 업종이 어떤 구에서는 되고 옆 구에서는 조건이 붙습니다. 조례 자료가 확보되지 않은 지역은 이 관문을 통과로 처리하지 않고 확인 필요로 남깁니다.'],
      ask: '이 주소에 적용되는 조례 중 ' + bizName + ' 영업에 추가 조건을 두는 규정이 있는지 확인 부탁드립니다.',
    });

    return g;
  }

  /* ───────── 화면 ───────── */
  function sel(key, label, opts) {
    return '<label class="calc-fld"><span class="calc-fld__lbl">' + label + '</span>' +
      '<span class="calc-fld__in"><select class="wiz__input" data-s="' + key + '">' +
      opts.map(function (o) {
        return '<option value="' + o[0] + '"' + (S[key] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></span></label>';
  }

  function render() {
    var G = gates();
    var tally = { ok: 0, warn: 0, neutral: 0, fail: 0 };
    G.forEach(function (x) { tally[x.st]++; });
    var asks = G.filter(function (x) { return x.ask; });

    app.innerHTML =
      '<div class="calc">' +
      '<div class="calc__in">' +
        '<div class="calc__head"><p class="eyebrow">조건 입력</p></div>' +
        '<div class="calc__grid">' +
          sel('biz', '하려는 업종', Object.keys(BIZ).map(function (k) { return [k, BIZ[k].t]; })) +
          '<label class="calc-fld"><span class="calc-fld__lbl">영업장 면적</span><span class="calc-fld__in">' +
            '<input class="wiz__input" type="number" inputmode="decimal" data-s="area" value="' + S.area + '" min="0" step="0.1"><b>㎡</b></span></label>' +
          sel('floor', '영업장이 있는 층', [['b1', '지하층'], ['f1', '지상 1층'], ['up', '2층 이상']]) +
          sel('door', '주된 출입구가 건물 외부 지면과 직접 연결되나요', [['yes', '예'], ['no', '아니오 — 내부 복도·로비를 거칩니다'], ['unknown', '모름']]) +
          sel('duplex', '내부계단으로 연결된 복층인가요', [['no', '아니오'], ['yes', '예']]) +
          sel('illegal', '대장에 위반건축물 표기가 있나요', [['no', '없습니다'], ['yes', '있습니다'], ['unknown', '모름']]) +
          sel('useFrom', '현재 대장 용도', Object.keys(PARK).map(function (k) { return [k, PARK[k].t]; })) +
          sel('useTo', '바꾸려는 용도', [['same', '변경 없음']].concat(Object.keys(PARK).filter(function (k) { return k !== 'unknown'; }).map(function (k) { return [k, PARK[k].t]; }))) +
          sel('prev', '직전에 쓰던 용도 (정화조 비교용)', Object.keys(SEWAGE).map(function (k) { return [k, SEWAGE[k].t]; })) +
          sel('school', '주변에 학교가 있나요 (직선 200m 안)', [['no', '없습니다'], ['yes', '있습니다·가까워 보입니다'], ['unknown', '모름']]) +
        '</div>' +
        '<p class="calc__note">모르는 항목은 <b>모름</b>으로 두셔도 됩니다. 그만큼 확인 필요로 남을 뿐이고, 모름을 통과로 바꾸지는 않습니다.</p>' +
      '</div>' +

      '<div class="calc__out">' +
        '<div class="calc__tally">' +
          '<div><b style="color:var(--v-ok)">' + tally.ok + '</b><span>공부 기준 통과</span></div>' +
          '<div><b style="color:var(--v-warn)">' + tally.warn + '</b><span>조건 충족 시 가능</span></div>' +
          '<div><b style="color:var(--v-neutral)">' + tally.neutral + '</b><span>확인 필요</span></div>' +
          '<div><b style="color:var(--v-fail)">' + tally.fail + '</b><span>결격</span></div>' +
        '</div>' +

        '<div class="calc__gates">' +
          G.map(function (x, i) {
            return '<div class="calc-gate">' +
              '<span class="calc-gate__st calc-gate__st--' + x.st + '">' + ST[x.st][0] + '</span>' +
              '<div><b class="calc-gate__ttl">' + (i + 1) + '. ' + x.n + ' <span class="muted" style="font-weight:500;font-size:12.5px">· ' + ST[x.st][1] + '</span></b>' +
              x.p.map(function (t) { return '<p>' + t + '</p>'; }).join('') +
              (x.ask ? '<div class="calc-gate__ask"><span>관할에 이렇게 물어보세요</span>' + x.ask + '</div>' : '') +
              '</div></div>';
          }).join('') +
        '</div>' +

        '<div class="calc__equiv">' +
          '<div class="calc__equiv-head"><h3>관할에 물어볼 질문 ' + asks.length + '개</h3>' +
            '<button class="btn btn--ghost btn--sm" type="button" id="gate-copy">질문 전체 복사</button></div>' +
          '<p class="calc__equiv-sub">그대로 읽거나 민원 창구에 붙여 넣으시면 됩니다. 건축물대장과 평면도를 같이 들고 가시면 대화가 짧아집니다.</p>' +
        '</div>' +

        '<div class="calc__limit">' +
          '<p><b>공부 기준 사전 스크리닝 · 관할 제출용 아님</b> — 이 확인은 입력하신 값을 사실로 전제한 산술과 조문 대조이며, 인허가를 보장하지 않습니다. 인허가의 최종 판단 권한은 언제나 관할 행정청에 있습니다. 안 되는 것을 된다고 말하지 않기 위해, 확정할 수 없는 항목은 통과로 처리하지 않고 확인 필요로 남깁니다.</p>' +
        '</div>' +

        '<div class="calc__cta">' +
          '<a class="btn btn--primary" href="/apply/?index=business" data-kpi="업종 허가 진단 신청 · 간이 체험">관할 확인까지 포함한 진단 신청</a>' +
          '<a class="btn btn--ghost" href="/index/business/">관문 여덟 개 설명 보기</a>' +
        '</div>' +

        '<div class="calc__cmp">' +
          '<span class="lbl">이 화면이 쓴 기준과 출처</span>' +
          '<p>· 오수발생량 — 환경부 고시 「건축물의 용도별 오수발생량 및 정화조 처리대상인원 산정방법」 별표 [시행 2025. 10. 1.] [환경부고시 제2025-165호]<br>' +
          '· 주차 설치기준 — 「주차장법 시행령」 별표 1 및 제6조 제4항, 법제처 찾기쉬운 생활법령정보 화면 표시 기준시점 2026. 10. 15.<br>' +
          '· 다중이용업 — 「다중이용업소의 안전관리에 관한 특별법 시행령」 제2조제1호가목 및 [별표 1의2](개정 2020. 12. 1.), 법제처 법령해석 23-0149(2023. 5. 11.)·23-1156(2024. 1. 22.)<br>' +
          '· 위반건축물 — 「건축법」 제79조 [시행 2026. 11. 12.] [법률 제21880호]<br>' +
          '· 학교 주변 — 「교육환경 보호에 관한 법률」 [시행 2026. 6. 3.] [법률 제21148호] 제9조<br>' +
          '조문과 기준은 개정될 수 있습니다. 계약이나 신청 전에 국가법령정보센터의 현행 조문과 관할 조례를 함께 확인하시기 바랍니다.</p>' +
        '</div>' +
      '</div>' +
      '</div>';

    var copy = document.getElementById('gate-copy');
    if (copy) {
      copy.addEventListener('click', function () {
        var txt = asks.map(function (x, i) { return (i + 1) + '. ' + x.ask; }).join('\n\n');
        var done = function () { copy.textContent = '복사했습니다'; setTimeout(function () { copy.textContent = '질문 전체 복사'; }, 2200); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { copy.textContent = '복사가 안 됩니다'; });
        } else {
          var ta = document.createElement('textarea');
          ta.value = txt; ta.setAttribute('readonly', '');
          ta.style.position = 'absolute'; ta.style.left = '-9999px';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (_) { copy.textContent = '복사가 안 됩니다'; }
          document.body.removeChild(ta);
        }
      });
    }
  }

  app.addEventListener('input', function (ev) {
    var el = ev.target, k = el.getAttribute && el.getAttribute('data-s');
    if (!k) return;
    if (k === 'area') {
      var pos = el.selectionStart;
      S.area = Math.max(0, num(el.value, S.area));
      render();
      var next = app.querySelector('[data-s="area"]');
      if (next) { try { next.focus({ preventScroll: true }); next.setSelectionRange(pos, pos); } catch (_) { next.focus(); } }
      return;
    }
    S[k] = el.value;
    render();
    var again = app.querySelector('[data-s="' + k + '"]');
    if (again) { try { again.focus({ preventScroll: true }); } catch (_) {} }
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
