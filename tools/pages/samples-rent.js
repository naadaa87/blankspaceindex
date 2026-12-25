/**
 * 샘플 결과지 — 적정임대료 진단(SRVI 2.1) Standard 5면 전체
 * 리포트 공통 규격 6요소를 실제 지면으로 구현한다. 모든 수치는 가상의 예시.
 * 인쇄 시 면 단위로 A4에 앉도록 print CSS와 짝을 이룬다.
 */
module.exports = (entry) => {
  const NO = 'BSI-SRVI-2609-SAMPLE';
  const pageFoot = (n) => `<div class="doc__foot"><span>${NO}</span><span>적정임대료 진단 · SRVI 2.1 · Standard</span><span class="num">${n} / 5</span></div>`;

  // 막대 길이는 같은 표 안의 최댓값을 기준으로 산출한다. 흑백 출력 시에도 항목과 수치를 남긴다.
  const bars = (heading, rows) => {
    const max = Math.max(...rows.map(r => r[1]));
    return `<section style="margin-top:30px;padding:20px 22px;border:1px solid #cddfde;border-radius:12px;background:#f6faf9;">
      <p class="lbl" style="margin:0 0 15px;color:#006e61;">${heading}</p>
      ${rows.map(([title,value,active])=>`<div style="margin-top:12px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:13.5px;color:#102a38;">
          <span>${title}</span><strong class="num">${value.toLocaleString('ko-KR')}원</strong>
        </div>
        <div aria-hidden="true" style="margin-top:6px;height:7px;border-radius:5px;background:#e1ebed;overflow:hidden;">
          <div style="width:${value*100/max}%;border-top:7px solid ${active?'#006e61':'#7894a0'};"></div>
        </div>
      </div>`).join('')}
    </section>`;
  };

  const body = `
  <section class="section section--alt" style="padding-top:56px;">
    <div class="container doc-wrap">
      <div class="doc-toolbar reveal">
        <div><p class="eyebrow" style="margin-bottom:6px;">샘플 결과지 · 전 수치는 가상의 예시</p>
        <h1 class="h2" style="font-size:22px;">적정임대료 진단 리포트 · 5쪽</h1></div>
        <div class="btn-row" style="margin:0;">
          <button class="btn btn--ghost" type="button" data-bsi-print>인쇄 · PDF 저장</button>
          <a class="btn btn--primary" href="/index/rent/check/">임대료 계산하기</a>
        </div>
      </div>

      <!-- 표지 -->
      <article class="doc doc--cover reveal" aria-label="샘플 결과지 표지">
        <span class="doc__wm" aria-hidden="true">SAMPLE</span>
        <div class="doc__brand"><img src="/assets/img/favicon.svg?v=bsi26w" width="28" height="29" alt="">Blank Space Index</div>
        <p class="doc__kind">적정임대료 진단 결과지 <span class="code-tag">SRVI 2.1 · Standard</span></p>
        <h2 class="doc__title">서울 ○○구 ○○로 12, 1층 101호</h2>
        <dl class="doc__issue">
          <div><dt>발행 번호</dt><dd class="num">${NO}</dd></div>
          <div><dt>발행일</dt><dd class="num">2026-09-14</dd></div>
          <div><dt>기준시점</dt><dd>2026년 2분기 가정 · 가상 계약 사례</dd></div>
          <div><dt>결과 유효기간</dt><dd>샘플 전용 · 실제 발행 효력 없음</dd></div>
          <div><dt>문서의 용도</dt><dd>본인 참고 전용 — 제3자 제시용이 아닙니다</dd></div>
        </dl>
        <div class="doc__premise">
          <span class="lbl">이 결과의 전제</span>
          <p>가상 조건으로 계산했습니다. 전용 52㎡ · 1층 · 근린생활시설 · 준공 2009년 · 현재 조건 보증금 5,000만 원 / 월 320만 원 / 관리비 별도 15만 원 / 렌트프리 없음 / 24개월 계약 / 전환율 연 3%.</p>
        </div>
        ${pageFoot(1)}
      </article>

      <!-- 1면: 결론 -->
      <article class="doc reveal">
        <span class="doc__wm" aria-hidden="true">SAMPLE</span>
        <h3 class="doc__h">1 · 결론 — 시장 밴드 위의 내 위치</h3>
        <div class="spec-range" style="margin-top:8px;">
          <span class="lbl">유효임대료 기준 · ㎡당 월 환산</span>
          <div class="spec-range__bar" style="margin-top:30px;">
            <span class="spec-range__zone" style="left:16%;width:58%;"></span>
            <span class="spec-range__me" style="left:73.79%;top:-24px;"><i style="position:absolute;left:50%;top:20px;height:32px;border-left:2px solid currentColor;"></i>현재 63,942원</span>
            <span class="spec-range__tick" style="left:16%;">하단 48,000원</span>
            <span class="spec-range__tick" style="left:74%;transform:translateX(-100%);">상단 64,000원</span>
          </div>
        </div>
        <p class="doc__lead" style="margin-top:30px;">현재 조건은 시장 범위 <b>안</b>에 있으며 상단에 가깝습니다. <span class="verdict verdict--warn">판정 · 상단 주의</span></p>
        <p class="doc__p">전용 52㎡의 가상 상한은 월 3,328,000원입니다. 현재 유효임대료는 이보다 월 3,000원 낮습니다. 계산은 반올림 전에 수행했습니다.</p>
        <div class="doc__kv">
          <div><dt>적정 비율</dt><dd class="num">114.2%</dd><small>구간 중간값 56,000원 대비</small></div>
          <div><dt>신뢰도 C</dt><dd class="num">71</dd><small>발행 기준 60 이상 충족</small></div>
          <div><dt>비교 근거</dt><dd class="num">사례 9건</dd><small>+ 분기 벤치마크</small></div>
        </div>
        <p class="doc__note">구간은 같은 전용면적 기준의 가상 자료입니다. 9건은 실제 계약으로 확인한 사례 수가 아니며, 신뢰도 71은 예시 입력입니다.</p>
        ${pageFoot(2)}
      </article>

      <!-- 2면: 유효임대료 환산 -->
      <article class="doc reveal">
        <span class="doc__wm" aria-hidden="true">SAMPLE</span>
        <h3 class="doc__h">2 · 유효임대료 환산 — 명목을 실질로</h3>
        <p class="doc__p">월세에 보증금의 월 환산액을 더했습니다. 관리비는 별도 비용으로 구분했습니다.</p>
        <table class="doc__table">
          <thead><tr><th>항목</th><th>현재 조건</th><th>환산 반영</th></tr></thead>
          <tbody>
            <tr><td>명목 월 임대료</td><td class="num">3,200,000원</td><td rowspan="4" class="doc__table-note">보증금 환산 가산 +125,000원<br>렌트프리 차감 0원<br>관리비 포함 월 점유비 3,475,000원</td></tr>
            <tr><td>보증금</td><td class="num">50,000,000원</td></tr>
            <tr><td>렌트프리</td><td>없음</td></tr>
            <tr><td>관리비(별도)</td><td class="num">150,000원</td></tr>
          </tbody>
          <tfoot><tr><th>유효임대료(월)</th><th class="num">3,325,000원</th><th class="num">㎡당 63,942원</th></tr></tfoot>
        </table>
        <p class="doc__note">가상 전환율 연 3%를 적용했습니다. 5,000만 원 × 3% ÷ 12 = 125,000원입니다. 전용면적 기준 단가는 3,325,000원 ÷ 52㎡로 구합니다.</p>
        ${bars('24개월 합계 · 관리비 별도, 권리금 없음', [
          ['임대인 월세 수취액',76800000],
          ['유효임대료 환산 총액',79800000,true],
          ['임차인 총점유비',83400000]
        ])}
        <p class="doc__note">계약 전체 보증금 환산액은 300만 원입니다. 관리비 360만 원을 더하면 총점유비는 8,340만 원입니다. 보증금 원금은 반환을 전제로 비용에서 제외합니다.</p>
        ${pageFoot(3)}
      </article>

      <!-- 3면: 등가 조합 -->
      <article class="doc reveal">
        <span class="doc__wm" aria-hidden="true">SAMPLE</span>
        <h3 class="doc__h">3 · 등가 조합 — 같은 실질, 다른 구성</h3>
        <p class="doc__p">24개월 동안 월세 수취액을 총 320만 원 줄이는 세 가지 가상 조건입니다. 보증금과 관리비는 같고 지급 시점에 따른 차이는 제외했습니다.</p>
        <table class="doc__table">
          <thead><tr><th style="width:26%;">구성</th><th>조건</th><th style="width:30%;">이런 상대에게</th></tr></thead>
          <tbody>
            <tr><td><b>명목 유지안</b></td><td>보증금 5,000만 / 월 320만 + <b>렌트프리 1개월</b></td><td>장부상 명목가를 지켜야 하는 임대인</td></tr>
            <tr><td><b>명목 조정안</b></td><td>월 <b>3,066,667원</b> · 마지막 달 8원 감액 / 무상 없음</td><td>매월 지출을 고르게 나누려는 임차인</td></tr>
            <tr><td><b>일시 지원안</b></td><td>월 320만 원 유지 / 무상 없음 / <b>일시 지원 320만 원</b></td><td>초기 공사비 부담을 줄이려는 임차인</td></tr>
          </tbody>
        </table>
        <p class="doc__note">세 안 모두 월세에서 지원금을 뺀 24개월 순수취액은 73,600,000원입니다. 월평균 3,066,667원에 보증금 환산액을 더한 유효임대료는 약 3,191,667원입니다.</p>
        ${bars('무상 1개월 제안 · 시점별 월세 누적 수취액', [
          ['첫 12개월 · 11회 수취',35200000],
          ['전체 24개월 · 23회 수취',73600000,true],
          ['기존 조건 · 24회 수취',76800000]
        ])}
        <p class="doc__note">첫 달을 면제하는 가정입니다. 월세를 매달 낮추는 안보다 초기에 받는 금액이 적습니다. 무상 개시일과 관리비 납부 방식, 중도 해지 시 정산 기준을 사전에 조율하세요.</p>
        ${pageFoot(4)}
      </article>

      <!-- 4·5면: 시나리오 + 신뢰도와 한계 -->
      <article class="doc reveal">
        <span class="doc__wm" aria-hidden="true">SAMPLE</span>
        <h3 class="doc__h">4 · 세 가지 가격 시나리오</h3>
        <table class="doc__table">
          <thead><tr><th>시나리오</th><th>유효임대료(월)</th><th>기대되는 흐름</th></tr></thead>
          <tbody>
            <tr><td>안정 우선</td><td class="num">2,756,000원</td><td>㎡당 53,000원 · 문의 회복 여부를 확인합니다.</td></tr>
            <tr><td>기준</td><td class="num">2,912,000원</td><td>㎡당 56,000원 · 비교 구간의 중간값입니다.</td></tr>
            <tr><td>상단 시도</td><td class="num">3,328,000원</td><td>㎡당 64,000원 · 대기 수요와 공실 기간을 확인합니다.</td></tr>
          </tbody>
        </table>
        <h3 class="doc__h" style="margin-top:34px;">5 · 근거 · 신뢰도 · 한계</h3>
        <div class="spec-conf" style="margin-top:6px;"><span class="lbl">신뢰도 C</span><span class="spec-conf__track"><span style="width:71%"></span></span><b class="num">71</b><small>사례 9건 · 벤치마크 정합 양호</small></div>
        <ul class="doc__limits">
          <li>이 결과는 감정평가액이 아니며, 확정가·보증가로 쓸 수 없습니다.</li>
          <li>공실 상태를 반영한 권장가와 관리비 성격 판정은 Pro에서 제공됩니다.</li>
          <li>확인되지 않은 항목 — 관리비 포함 범위(자료 필요), 실측 면적(현장 확인 필요).</li>
        </ul>
        <div class="doc__next"><span class="lbl">다음 단계</span><p>이 문서는 가상 샘플입니다. 실제 협상을 준비할 때는 임대차계약서와 관리비 내역, 면적 산정 근거를 함께 확인하세요.</p></div>
        ${pageFoot(5)}
      </article>

      <div class="btn-row reveal" style="justify-content:center;margin-top:36px;">
        <a class="btn btn--primary btn--lg" href="/index/rent/">적정임대료 진단 시작하기</a>
        <a class="btn btn--ghost btn--lg" href="/samples/">샘플 안내로 돌아가기</a>
      </div>
    </div>
  </section>`;

  return {
    path: entry.path,
    title: entry.title, description: entry.desc, body,
    bodyClass: 'page-sample-doc',
  };
};
