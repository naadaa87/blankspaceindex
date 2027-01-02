#!/usr/bin/env node
/**
 * BLANK SPACE INDEX — 정적 사이트 빌드
 * 사용:  node tools/build.js
 * 출력:  public/  (Cloudflare Pages 배포 디렉터리)
 *
 * 페이지 모듈(tools/pages/*.js)이 있으면 그 내용으로,
 * 없으면 사이트맵의 경로마다 "다음 단계에서 채워집니다" 스텁을 생성한다.
 * 스텁을 만드는 이유: 단계별 제작 중에도 링크가 404로 끊기지 않게 하기 위해서다.
 */
const fs = require('fs');
const path = require('path');
const { layout, esc } = require('./partials/layout');
const { SITE } = require('./data/site');
const { INDEXES } = require('./data/registry');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'public');
const PAGES_DIR = path.join(__dirname, 'pages');

/* 전체 사이트맵 — 제작지시서 부록 A의 공개 영역 총괄표 */
const SITEMAP = [
  { path: '/', title: '메인', desc: '공간·상업용 부동산 통합 평가 체계 BLANK SPACE INDEX. 공실 원인과 업종별 손익, 임대료와 영업 인허가를 확인하고 결과를 인쇄하세요.' },
  { path: '/about-index/', title: '지수 체계 소개', desc: '조회가 아니라 진단. 여덟 개의 지수와 Standard·Pro 이원 체계, 평가에서 실행까지 이어지는 구조를 소개합니다.' },
  { path: '/index/vacancy/', title: '공실 수익화 평가 진단', desc: '이 공간은 왜 비어 있고, 무엇부터 바꿔야 하는가. 여덟 갈래 원인 분해와 확인 순서를 제시하는 진단입니다.' },
  { path: '/index/rent/', title: '적정임대료 진단', desc: '지금 조건이 시장과 맞는가. 보증금·렌트프리까지 반영한 실질 조건을 시장 범위 위에서 확인합니다.' },
  { path: '/index/rent/check/', title: '유효임대료 환산 체험', desc: '보증금과 렌트프리, 관리비까지 넣으면 이 조건의 유효임대료가 나옵니다. 같은 금액을 내주는 세 가지 조합까지 브라우저 안에서 계산하는 무료 체험입니다.' },
  { path: '/index/business/', title: '업종 영업 허가신청 진단', desc: '이 공간에서 내가 하려는 영업이 합법적으로 가능한가. 여덟 관문을 차례로 확인합니다.' },
  { path: '/index/business/check/', title: '영업 허가 관문 간이 확인', desc: '용도·정화조·주차·소방·학교 주변 제한 — 계약 전에 걸리는 관문을 공부 기준으로 훑고, 관할에 그대로 물어볼 질문 문장까지 만들어 드리는 무료 체험입니다.' },
  { path: '/index/smfi/', title: '공간수익화 적합성 평가', desc: '이 공간으로 무엇을 해야 하는가. 결격 확인부터 수익 모델 적합도와 경제성 검증까지의 본 평가입니다.' },
  { path: '/index/smfi/check/', title: 'SMFI 예비 진단', desc: '14개 모델의 적용 조건을 확인하고 업종별 예비 적합도와 손익분기점을 비교합니다. 자료가 부족하면 판단을 보류합니다.' },
  { path: '/index/cashflow/', title: '현금흐름 진단 (준비 중)', desc: '이 자산의 순수익은 얼마이고 어디서 새는가. 출시를 준비하고 있는 진단입니다.' },
  { path: '/index/facility/', title: '시설·설비 상태 점검 (준비 중)', desc: '이 건물·호실을 쓰려면 앞으로 얼마가 더 드는가. 출시를 준비하고 있는 진단입니다.' },
  { path: '/index/tenant/', title: '임차인 안정성 진단 (준비 중)', desc: '이 임차인·업종과 끝까지 갈 수 있는가. 출시를 준비하고 있는 진단입니다.' },
  { path: '/index/value/', title: '건물 가치 범위 분석 (준비 중)', desc: '이 가격이 시장 범위 어디에 있는가. 매입 검토 리포트 안에서 제공될 분석입니다.' },
  { path: '/products/', title: '상품·가격', desc: '셀프 진단 5만원, 전문가 진단 30만원부터, 본 평가 120만원부터 — 무료 3분 진단부터 현장 점검까지 상품과 가격을 모두 공개합니다. 진단비는 프로젝트 계약 시 50% 공제됩니다.' },
  { path: '/products/onsite/', title: '현장 점검', desc: '원격이 확인하지 못하는 것을 가서 보고 재고 사진으로 남기는 확정 진단. 사전 신청을 받습니다.' },
  { path: '/products/deep/', title: '종합 심층 진단', desc: '전 지수와 시나리오, 실행 계획까지 담는 종합 심층 리포트를 상담으로 안내합니다.' },
  { path: '/check/', title: '3분 무료 진단', desc: '공간 조건과 최근 문의·방문 기록으로 다음 확인 사항을 찾습니다. 직접 보관을 선택한 경우에만 결과를 저장합니다.' },
  { path: '/apply/', title: '신청', desc: '전문가 진단, 본 평가, 현장 점검, 상담 신청을 한 곳에서 접수합니다.' },
  { path: '/trust/', title: '신뢰와 검증', desc: '방법론, Model Card, 검증 현황, 거버넌스 — 신뢰를 주장 대신 구조로 보여 드립니다.' },
  { path: '/trust/methodology/', title: '방법론', desc: '접근법의 뼈대는 공인 기준에서, 판단의 살은 실행 데이터로, 성적표는 통계 지표로.' },
  { path: '/trust/model-cards/', title: 'Model Card', desc: '지수별 Model Card — 목적, 적용 범위, 사용 데이터, 한계, 검증 상태, 버전 이력을 한 장 규격으로 공개합니다.' },
  { path: '/trust/validation/', title: '검증 현황', desc: '설계에서 파일럿, 보정, 실증까지 — 지수별 검증 단계를 그대로 보여 드립니다.' },
  { path: '/trust/governance/', title: '거버넌스', desc: '이중 확인, 이의제기와 정정, 표현 통제 — 판정을 지키는 장치들입니다.' },
  { path: '/works/', title: '실적·레퍼런스', desc: '2015년부터 340여 개 공간을 직접 기획·개발·운영해 온 실행의 기록입니다.' },
  { path: '/company/', title: '운영사·신뢰 구조', desc: '평가하는 회사가 실행도 한다는 구조를 먼저 공개하고, 그 이해상충을 다루는 장치를 설명합니다.' },
  { path: '/insights/broker-evidence/', title: "\"이 조건이면 나갑니다\"를 문서로 보여 줄 때", desc: "조건 조정을 설득할 때 중개사의 말은 아무리 정확해도 한 번 걸러집니다. 거래로 수익을 얻지 않는 쪽이 정해진 규격으로 적어 오면, 같은 내용이 요구가 아니라 확인 작업이 됩니다." },
  { path: '/insights/franchise-site-review/', title: "출점 검토의 마지막 구간을 표준화하는 법", desc: "상권 분석은 어느 회사가 해도 형식이 비슷해졌지만, 후보지 현장에서 무엇을 확인하고 오는지는 여전히 담당자 개인에게 달려 있습니다. 표준 양식은 사람을 대체하려는 것이 아니라, 검토 품질을 인력 수에서 떼어 내려는 장치입니다." },
  { path: '/insights/conflict-of-interest/', title: "평가하는 회사가 시공도 한다면 — 구조를 공개합니다", desc: "평가와 실행을 같은 회사가 하는 한 이해상충은 없앨 수 없습니다. 저희는 그 구조를 먼저 적고, 판정 불변과 산출·해석의 분리, 판정 분포 공시라는 세 장치로 통제합니다. 공정하다는 말 대신 어겼을 때 밖에서 보이는 장치를 둡니다." },
  { path: '/insights/appraisal-difference/', title: "감정평가와 진단, 언제 무엇이 필요한가", desc: "두 문서는 대체 관계가 아닙니다. 담보와 보상, 소송, 세무처럼 공적 효력이 필요한 자리에는 감정평가가, 이 공간으로 무엇을 할지 정해야 하는 자리에는 진단이 쓰입니다. 애초에 답하는 질문이 다릅니다." },
  { path: '/insights/what-we-dont-say/', title: "저희가 말하지 않기로 한 것들", desc: "쓸 수 없는 말을 먼저 정해 두어야 쓸 수 있는 말이 단단해집니다. 확정된 가격과 성과를 약속하는 어투를 결과지에서 뺀 것은 겸손이 아니라 평가 체계가 스스로에게 거는 조건입니다." },
  { path: '/insights/confidence-index/', title: "점수와 신뢰도를 따로 읽어야 하는 이유", desc: "점수는 이 공간의 조건이 어떤가에 답하고, 신뢰도는 그 판단이 어떤 자료 위에 서 있는가에 답합니다. 두 답을 한 칸에 합치면 조건이 나쁜 공간과 조건을 모르는 공간이 같은 자리에 모입니다." },
  { path: '/insights/capex-3years/', title: "3년 안에 들어갈 돈을 가격에 반영하는 방법", desc: "설비의 남은 수명은 감으로 말하는 항목이 아닙니다. 서류로 확정되는 것과 구간으로 잡아야 하는 것을 나누고 각각에 근거를 붙이면, 수선비는 협상 테이블에 올릴 수 있는 숫자가 됩니다." },
  { path: '/insights/vacant-asset-price/', title: "공실이 낀 건물, 가격에 반영해야 할 것과 아닌 것", desc: "공실은 비어 있는 면적만큼 깎는 항목이 아닙니다. 조건을 바꾸면 채워지는 공실과 상권과 구조가 바뀌어야 채워지는 공실은 가격에 남는 방식이 다릅니다. 원인을 모른 채 비율로 깎으면 할인이 과하거나 모자랍니다." },
  { path: '/insights/buy-checklist/', title: "매입 검토에서 임대료 가정이 가장 위험한 이유", desc: "매물 자료의 수익률은 계산 결과처럼 보이지만 분자인 임대료는 대부분 가정입니다. 분모는 협상으로 조정되고 분자는 시장이 정합니다. 가정이 시장과 어긋나면 그 위에 세운 상환 계획과 매각가가 함께 어긋납니다." },
  { path: '/insights/site-check-value/', title: "현장에 가야만 확정되는 항목은 무엇인가", desc: "원격 진단은 공적 장부와 신청자의 응답이 닿는 데까지 정확합니다. 그 너머에 있는 정면성, 설비 경로, 체감 동선은 가서 재야 확정됩니다. 확인 불가 항목이 확정으로 바뀌면 점수보다 신뢰도가 먼저 올라갑니다." },
  { path: '/insights/leak-history/', title: "누수 이력, 고쳤다는 말과 원인이 사라졌다는 말은 다릅니다", desc: "누수 이력을 물으면 방수 공사를 했다는 답이 돌아옵니다. 그런데 흔적이 지워진 것과 원인이 사라진 것은 다릅니다. 원인이 남아 있으면 같은 자리에서 반복되고, 그때 비용을 누가 내는지는 공사 기록과 계약서로 갈립니다." },
  { path: '/insights/exhaust-route/', title: "배기 경로가 없으면 음식업은 들어오지 않습니다", desc: "도면에 배수가 있다는 답을 듣고 음식업 입점을 검토하는 경우가 많습니다. 그런데 배기는 호실 안에서 끝나는 항목이 아닙니다. 옥상까지 올라가는 경로와 공용부분 동의, 토출구 위치가 함께 걸립니다." },
  { path: '/insights/electric-capacity/', title: "전기 용량이 업종을 먼저 제한합니다", desc: "창업 준비에서 전기 용량은 거의 마지막에 확인됩니다. 그런데 이 조건은 들어갈 수 있는 업종의 범위를 먼저 정합니다. 주방 설비와 냉난방은 피크 시간대에 겹치고, 증설 가능 여부와 비용은 계약 전에 확인할 수 있습니다." },
  { path: '/insights/interest-rate-rent/', title: "금리가 임대료 협상 테이블을 바꾸는 경로", desc: "기준금리는 올랐는데 상가 임대가격지수는 제자리입니다. 금리는 임대료 숫자를 통해 전달되지 않습니다. 보증금의 운용 가치와 임차인의 조달 비용, 두 경로를 지나 조건의 구조를 바꿉니다. 협상에서 실제로 움직이는 항목은 월세 한 줄이 아니라 보증금 비율과 렌트프리 기간입니다." },
  { path: '/insights/closure-data/', title: "주변 폐업 이력으로 읽을 수 있는 것과 없는 것", desc: "신생기업의 1년 생존율은 63.9%, 5년 생존율은 36.5%입니다. 이 분포에서 한 자리의 폐업 두세 건은 흔한 일이고, 기록에는 업종과 날짜만 남습니다. 폐업 이력에서 읽어야 할 것은 건수가 아니라 같은 업종이 반복해서 나갔는지입니다." },
  { path: '/insights/vacancy-stats-read/', title: "공실률 통계를 내 건물에 적용할 때 생기는 오류", desc: "전국 상가 공실률은 13.7%지만 같은 발표 안에서 중대형은 14.7%, 소규모는 8.7%입니다. 내 건물이 어느 칸에 들어가는지, 비어 있는 곳이 몇 층인지를 모르면 같은 숫자가 반대 결론을 만듭니다. 통계는 배경이지 판단이 아닙니다." },
  { path: '/insights/rooftop-use/', title: "루프탑, 계절 편차와 민원을 먼저 계산해야 합니다", desc: "옥상과 테라스는 성수기 매출이 크지만, 비수기와 소음 민원이 연간 평균을 깎습니다. 옥외 면적만 떼어 수익을 계산하면 거의 항상 실제보다 높게 나옵니다. 실내 면적과 묶어 연 단위로 봐야 성립 여부가 보입니다." },
  { path: '/insights/hybrid-space/', title: "한 업종으로 채우기 어려운 면적을 나누는 법", desc: "면적이 클수록 통째로 받아 줄 임차인이 줄어듭니다. 구역을 나누거나 시간을 나누면 내놓는 단위를 바꿀 수 있지만, 출입 동선과 설비가 받쳐 주지 않으면 나누기만 하고 어느 쪽도 임대되지 않는 상태가 됩니다." },
  { path: '/insights/unmanned-operation/', title: "무인 운영이 맞는 공간과 맞지 않는 공간", desc: "무인 운영은 인건비를 줄이는 대신 사람이 맡던 방범과 관리 동선, 민원 대응을 공간 조건에 떠넘깁니다. 줄어든 비용보다 늘어난 몫이 큰 자리가 있고, 그 판단은 업종이 아니라 공간에서 나옵니다." },
  { path: '/insights/breakeven-occupancy/', title: "손익분기 가동률 — 예약형 공간에서 가장 먼저 봐야 할 숫자", desc: "예약형 공간을 검토할 때 월 매출 전망부터 세우면 순서가 뒤집힙니다. 먼저 계산해야 할 숫자는 최소 얼마나 돌아가야 본전인가이고, 이 숫자가 상권의 현실적인 범위 안에 있는지로 모델의 성립 여부가 거의 정해집니다." },
  { path: '/insights/direct-operation/', title: "임대 대신 직접 운영, 넘어야 할 세 개의 관문", desc: "임대는 들어올 사람 한 명만 찾으면 성립하지만, 직접 운영은 법규와 물리적 조건과 경제성이 동시에 맞아야 성립합니다. 세 관문은 더해지지 않고 곱해지기 때문에, 하나가 비면 나머지가 아무리 좋아도 임대보다 불리해집니다." },
  { path: '/insights/fire-safety-multiuse/', title: "다중이용업소 소방 완비, 어디부터 해당되나", desc: "소방 완비증명이 필요한 자리인지는 업종 이름으로 정해지지 않습니다. 영업장 면적과 층, 주된 출입구의 구조가 조합으로 결정하고, 지하층은 기준선이 66제곱미터로 내려가 스무 평 남짓한 가게도 범위에 들어옵니다." },
  { path: '/insights/parking-count/', title: "업종을 바꾸면 주차 대수가 다시 계산됩니다", desc: "주차 대수는 면적이 아니라 면적을 용도별 분모로 나눈 값입니다. 위락시설은 100제곱미터당 1대, 근린생활시설은 200제곱미터당 1대여서, 면적이 한 평도 늘지 않아도 용도가 바뀌면 요구 대수가 달라집니다. 그 차이를 둘 자리가 없으면 용도변경 자체가 멈춥니다." },
  { path: '/insights/illegal-building/', title: "위반건축물 표기가 있는 건물, 영업은 되나요", desc: "건축물대장의 ‘위반건축물’ 표기는 시정명령이 있었다는 흔적이고, 영업 인허가를 막는 근거는 「건축법」 제79조 제2항의 이행 여부입니다. 이행강제금은 총 부과 횟수 상한이 2019년 개정으로 삭제되어 위반이 해소될 때까지 반복 부과됩니다." },
  { path: '/insights/school-zone/', title: "학교 앞 200m, 경계선 근처라면 감으로 넘기지 마세요", desc: "학교 앞 거리 제한에서 50미터는 학교출입문에서 재고, 200미터는 지적공부에 등록된 학교용지 경계에서 잽니다. 기준점이 둘이고 구역은 교육감이 고시하므로, 직접 재 본 숫자보다 고시된 도면이 먼저입니다." },
  { path: '/insights/use-change-basics/', title: "용도변경, 가능 여부보다 먼저 확인할 네 가지", desc: "용도변경에서 실제로 검토가 멈추는 곳은 용도지역이 아니라 주차 대수와 소방 기준입니다. 가능한지를 묻기 전에 무엇이 추가로 요구되는지를 먼저 물어보면, 비용이 드러나는 시점이 공사 직전에서 계약 전으로 옮겨집니다." },
  { path: '/insights/septic-capacity/', title: "음식점이 가장 자주 막히는 자리, 정화조 용량", desc: "음식점 계약이 정화조에서 막히는 것은 임대료처럼 협상해서 바꿀 수 있는 문제가 아닙니다. 건물의 오수 처리 용량은 이미 정해져 있고 입주한 호실들이 나눠 쓰고 있어서, 내 몫이 남아 있는지는 계약 전에 관할에 물어봐야 알 수 있습니다." },
  { path: '/insights/restoration-clause/', title: "원상복구 범위가 회수 기간을 바꾸는 이유", desc: "원상복구는 계약서 마지막에 한 줄로 지나가지만 임차인에게는 퇴거 시점에 실제로 나가는 비용입니다. 그 금액을 계약 기간으로 나누면 월 부담이 되고, 범위가 넓은 자리는 임대료를 내려도 임차인의 셈이 움직이지 않습니다." },
  { path: '/insights/good-landlord-credit/', title: "임대료를 깎아 주면 세금에서 얼마가 돌아오나", desc: "인하액의 70%를 소득세·법인세에서 공제합니다. 공제기간은 2028년 12월 31일까지입니다. 다만 과세연도가 끝나고 6개월이 되는 날까지 임대료나 보증금을 다시 올리면 공제가 배제됩니다. 깎는 결정보다 되돌리지 않을 수 있는지가 먼저입니다." },
  { path: '/insights/rent-free-trap/', title: "렌트프리 3개월이 실제로 깎는 금액", desc: "렌트프리는 명목 임대료를 지키는 장치지 공짜가 아닙니다. 면제한 달을 계약 기간으로 나누면 인하와 같은 숫자가 나오고, 그 숫자는 계약 기간이 몇 개월인지에 따라 두 배 이상 벌어집니다." },
  { path: '/insights/deposit-structure/', title: "보증금을 낮추고 월세를 올리는 게 유리한 경우", desc: "보증금과 월세의 조합을 바꾸는 일은 누가 유리한지를 가리는 문제가 아닙니다. 임대인이 받는 금액은 같게 두고 임차인의 사정에 맞는 구조를 고르는 일이고, 같은 금액이 되는 조합을 미리 여러 개 쥐고 있으면 협상의 성격 자체가 바뀝니다." },
  { path: '/insights/management-fee/', title: "관리비에 무엇이 들어 있는지가 임대료보다 중요할 때", desc: "임대료는 협상하지만 관리비는 대개 그냥 받아들입니다. 그런데 관리비에 무엇이 들어 있는지 모르면 이 자리가 실제로 얼마인지를 계산할 수 없고, 계산하지 못하면 다른 자리와의 비교도 협상도 감으로 하게 됩니다." },
  { path: '/insights/renewal-6months/', title: "재계약 6개월 전에 준비해야 할 근거 세 가지", desc: "재계약 협상은 마주 앉은 자리에서 갈리지 않습니다. 근거를 들고 온 쪽이 기준을 정하고, 시점이 가까울수록 준비할 여유는 사라집니다. 지금 계약의 유효임대료, 비교 가능한 조건의 시장 범위, 임차인이 나갔을 때의 값 — 반년 전에 만들어 두어야 하는 세 가지입니다." },
  { path: '/insights/vacancy-cost/', title: "공실 한 달의 진짜 비용 — 못 받은 임대료만이 아닙니다", desc: "공실 비용을 월 임대료 곱하기 개월로만 세면 가장 큰 항목 하나만 보게 됩니다. 그대로 나가는 고정비, 비어 있는 동안 깎이는 상태, 길어진 공실이 협상 자리에서 내주는 조건까지 합쳐야 공실 한 달의 값이 나옵니다." },
  { path: '/insights/rent-cut-order/', title: "임대료를 내리기로 했다면, 그다음 정해야 할 세 가지", desc: "인하가 맞는 결론일 때도 얼마나·어떤 구조로·언제까지인지를 정하지 않으면 손실만 확정됩니다. 비어 있는 비용에서 역산하고, 명목 인하와 렌트프리가 각각 남기는 흔적을 구분하는 순서." },
  { path: '/insights/basement-vacancy/', title: "지하와 상층부, 임대가 어려운 층의 쓸모를 찾는 순서", desc: "가시성이 낮은 층은 찾아오는 수요를 다루는 모델에서 길이 열립니다. 다만 환기·피난·층고가 모델을 먼저 제한하므로, 업종을 떠올리기 전에 확인해야 하는 순서가 있습니다." },
  { path: '/insights/inquiry-zero/', title: "문의가 아예 없는 공실과, 보러는 오는데 안 되는 공실", desc: "문의가 0인 공실과 방문은 있는 공실은 막힌 지점이 다릅니다. 두 유형을 가르는 질문 하나와, 각각에 필요한 확인 순서를 정리했습니다." },
  { path: '/insights/vacancy-6months/', title: "공실 6개월, 기다릴 때와 손봐야 할 때를 가르는 기준", desc: "시간이 해결해 주는 공실과 그렇지 않은 공실은 기간이 아니라 문의와 방문의 흐름에서 갈립니다. 기다림을 결정하는 것은 감이 아니라 기록입니다." },
  { path: '/insights/', title: '자료실', desc: '공실과 임대, 계약을 다루는 글과 반기 공실 리포트. 통계 인용에는 발표 기관과 기준시점을 붙이고, 글 중간에 광고를 끼우지 않습니다.' },
  { path: '/insights/average-illusion/', title: '평균 공실률의 착시', desc: '전국 상가 공실률 13.1%라는 숫자가 감추는 것 — 평균이 아니라 내 공간의 진단이 필요한 이유.' },
  { path: '/insights/eight-causes/', title: '임대료를 내리기 전에 확인할 여덟 가지', desc: '공실의 원인을 여덟 갈래로 가르는 법 — 가격 인하가 답이 아닌 경우에 대하여.' },
  { path: '/insights/effective-rent/', title: '보증금과 렌트프리까지 계산한 진짜 임대료', desc: '명목 임대료의 착시를 걷어 내는 유효임대료 기준.' },
  { path: '/insights/permit-gates/', title: '그 자리에 그 업종이 안 되는 이유', desc: '용도·정화조·주차·소방·학교 앞 제한 — 계약 전에 걸리는 관문들.' },
  { path: '/insights/why-we-disclose/', title: '우리가 판정 근거를 공개하기로 한 이유', desc: '배지, 공시, 이의 절차 — 평가와 실행을 함께 하는 회사의 신뢰 방식.' },
  { path: '/b2b/', title: 'B2B·제휴', desc: '프랜차이즈 출점 검토, 중개·자산관리 제휴, 지자체 상권 공실 진단 용역을 안내합니다.' },
  { path: '/samples/', title: '샘플 결과지', desc: '결과지의 공통 규격 여섯 요소와 지수별 샘플 — 사기 전에 받게 될 문서를 그대로 확인하세요.' },
  { path: '/samples/rent/', title: '샘플 — 적정임대료 진단 결과지', desc: '적정임대료 진단 Standard 결과지 5면 전체 샘플. 시장 밴드, 유효임대료 환산, 등가 조합, 시나리오, 신뢰도와 한계까지 실제 지면 그대로.' },
  { path: '/status/', title: '진행 상태 조회', desc: '접수번호와 접수 시 적으신 이메일로 내 신청이 지금 어느 단계인지 확인합니다. 계정을 만들지 않아도 되고, 번호 하나만으로는 열람되지 않습니다.' },
  { path: '/verify/', title: '리포트 진위 확인', desc: '발행 번호 규격과 진위 확인 절차 — 제3자에게 전달받은 결과지가 발행된 그대로인지 확인하는 자리입니다.' },
  { path: '/support/', title: '지원사업·지원금 안내', desc: '상가 공실과 창업·폐업에 쓸 수 있는 지원제도를 임대인·임차인·폐업 세 갈래로 정리했습니다. 임대료 인하 세액공제, 지자체 빈 점포 지원, 희망리턴패키지 점포 철거비 — 금액보다 요건에서 걸리는 지점과 확인 창구를 먼저 짚습니다.' },
  { path: '/search/', title: '사이트 검색', desc: '글·지수·용어·지원제도를 한 입력창에서 찾습니다. 렌트프리, 유효임대료, 정화조, 공실률, 원상복구 같은 말을 그대로 넣으면 됩니다. 검색어는 서버로 보내지 않습니다.' },
  { path: '/glossary/', title: '용어집', desc: '유효임대료, 신뢰도 C, 하드게이트, 캘리브레이션 배지 — 화면과 결과지 전체에서 같은 뜻으로 쓰이는 용어의 정의.' },
  { path: '/trust/calibration/', title: '보정과 교정', desc: '소급 채점과 예측-실적 대장, 연 1회 재검토 — 틀릴 수 있다는 전제로 운영하는 절차와 실패가 만든 지표들.' },
  { path: '/trust/data/', title: '데이터와 출처', desc: '여덟 개 공공 데이터의 역할과 사용하는 지수, 기준시점 병기·시차 고지·역할 한정의 취급 규칙을 밝힙니다.' },
  { path: '/trust/revisions/', title: '개정 이력', desc: '지수 버전의 총괄 기록 — 산식과 경계값의 조정을 근거와 함께 남기고, 발행된 결과에는 소급하지 않습니다.' },
  { path: '/faq/', title: '자주 묻는 질문', desc: '진단과 리포트, 결제와 환불, 전문가 진단과 현장 점검에 대한 질문과 답입니다.' },
  { path: '/contact/', title: '문의', desc: '진단 선택이 어렵거나 결과 해석이 궁금할 때, 제휴 논의가 필요할 때 — 용건별 창구로 보내 주시면 영업일 1일 안에 회신드립니다.' },
  { path: '/legal/terms/', title: '이용약관', desc: '이용약관 초안 — 서비스의 성격, 결제와 공제, 판정 불변과 유효기간, 책임의 한계를 정합니다.' },
  { path: '/legal/privacy/', title: '개인정보처리방침', desc: '개인정보처리방침 초안 — 무료 진단의 무저장 원칙, 유료 이용 시 수집 항목과 보유·파기 기준을 밝힙니다.' },
  { path: '/legal/refund/', title: '취소·환불 규정', desc: '취소·환불 규정 초안 — 셀프 진단과 케이스형 상품, 현장 점검의 취소·환불 기준을 안내합니다.' },
  { path: '/legal/notice/', title: '면책·용도 제한 고지', desc: '면책·용도 제한 고지 — 표준 면책, 감정평가와의 구분, 문서의 용도 제한, 현장 점검의 업무 범위 전문입니다.' },
];

function pathToFile(p) {
  if (p === '/') return path.join(OUT, 'index.html');
  return path.join(OUT, p.replace(/^\//, ''), 'index.html');
}

function pageModuleFor(p) {
  // '/' -> home.js, '/index/vacancy/' -> index-vacancy.js, '/trust/model-cards/' -> trust-model-cards.js
  const name = p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  const file = path.join(PAGES_DIR, `${name}.js`);
  return fs.existsSync(file) ? file : null;
}

function stubBody(entry) {
  return `<section class="section">
    <div class="container container--narrow">
      <p class="eyebrow">준비 중인 페이지</p>
      <h1 class="h1">${entry.title.replace(/ \(준비 중\)/, '')}</h1>
      <p class="lead">이 페이지는 단계별 제작 계획에 따라 곧 채워집니다. 지금은 자리만 마련해 두었고, 내용이 준비되는 대로 이 주소 그대로 열립니다.</p>
      <div class="notice">
        <p>빈 껍데기 페이지를 먼저 만들지 않는다는 원칙에 따라, 검증되지 않은 내용은 싣지 않습니다. 그때까지는 메인의 소개와 3분 무료 진단을 이용해 주세요.</p>
      </div>
      <p class="btn-row"><a class="btn btn--primary" href="/check/">3분 무료 진단 시작하기</a><a class="btn btn--ghost" href="/">메인으로 돌아가기</a></p>
    </div>
  </section>`;
}

/* ---------- 모바일 표 카드화 — 각 td 에 열 이름(data-th)을 심는다 ----------
   CSS(36절)가 640px 이하에서 thead 를 숨기고 data-th 를 각 칸의 머리글로 세운다.
   가로 스크롤 대신 카드로 쌓이므로 작은 화면에서 가격표를 옆으로 밀 필요가 없다. */
const stripTags = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

function cardifyTables(html) {
  return html.replace(/<table class="(table sp-table|doc__table)"[^>]*>([\s\S]*?)<\/table>/g, (whole, cls, inner) => {
    const headMatch = inner.match(/<thead>([\s\S]*?)<\/thead>/);
    if (!headMatch) return whole;
    const heads = [...headMatch[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => stripTags(m[1]));
    if (heads.length < 2) return whole;
    const rest = inner.slice(headMatch.index + headMatch[0].length);
    const labeled = rest.replace(/<tr>([\s\S]*?)<\/tr>/g, (rowAll, row) => {
      // 행 머리글(th scope=row)이 있으면 첫 열을 차지하므로 td 는 두 번째 열부터 시작한다
      let col = /<th[^>]*scope="row"/.test(row) ? 1 : 0;
      const out = row.replace(/<td(\s[^>]*)?>/g, (tdAll, attrs) => {
        if (/data-th=/.test(tdAll)) { col++; return tdAll; }
        const label = heads[col] || '';
        col++;
        return `<td data-th="${label.replace(/"/g, '&quot;')}"${attrs || ''}>`;
      });
      return `<tr>${out}</tr>`;
    });
    return whole.replace(inner, headMatch[0] + labeled);
  });
}

/* ---------- 실제 수정일 ----------
   sitemap 의 lastmod 를 빌드 날짜로 쓰면 바뀌지 않은 페이지까지 매일 '오늘 수정됨'으로 나가
   검색엔진이 그 값을 무시한다. 페이지 내용의 해시를 저장해 두고, 내용이 바뀐 날만 날짜를 올린다. */
const LASTMOD_FILE = path.join(__dirname, 'data', 'lastmod.json');
function loadLastmod() {
  try { return JSON.parse(fs.readFileSync(LASTMOD_FILE, 'utf8')); } catch (_) { return {}; }
}
function pageDigest(html) {
  // 쪽마다 들어가는 빌드 산출물(사이트 버전 표기 등)은 제외하고 본문만 비교한다
  let body = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0];
  // '함께 읽을 글'은 새 글이 올라올 때마다 바뀐다. 그 변경으로 기존 글의 수정일이 움직이면
  // sitemap 의 lastmod 가 다시 무의미해지므로 비교에서 뺀다.
  body = body.replace(/<div class="next-cards"[\s\S]*?<\/div>\s*<\/div>/g, '');
  return require('crypto').createHash('sha1').update(body).digest('hex').slice(0, 16);
}

function build() {
  let built = 0, stubbed = 0;
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); // Korean publication date
  const lastmod = loadLastmod();
  for (const entry of SITEMAP) {
    const mod = pageModuleFor(entry.path);
    let page;
    if (mod) {
      delete require.cache[require.resolve(mod)];
      page = require(mod)(entry);
      built++;
    } else {
      page = { path: entry.path, title: entry.title, description: entry.desc, body: stubBody(entry), bodyClass: 'page-stub' };
      stubbed++;
    }
    // 브레드크럼 — 사이트맵에 존재하는 상위 경로만 수집 (홈 → … → 현재)
    // 단, 페이지 모듈이 자체 BreadcrumbList를 이미 넣었다면 중복 주입하지 않는다
    if (entry.path !== '/' && !String(page.extraHead || '').includes('BreadcrumbList')) {
      const titleOf = Object.fromEntries(SITEMAP.map((e) => [e.path, e.title]));
      const segs = entry.path.split('/').filter(Boolean);
      const crumbs = [{ path: '/', title: '홈' }];
      let acc = '';
      for (let i = 0; i < segs.length; i++) {
        acc += '/' + segs[i];
        const pth = acc + '/';
        if (pth === entry.path) crumbs.push({ path: pth, title: page.title || entry.title });
        else if (titleOf[pth]) crumbs.push({ path: pth, title: titleOf[pth] });
      }
      if (crumbs.length > 1) page.crumbs = crumbs;
    }
    const file = pathToFile(entry.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const html = cardifyTables(layout(page));
    fs.writeFileSync(file, html);
    const digest = pageDigest(html);
    const prev = lastmod[entry.path];
    // 글은 다른 글이 새로 올라올 때마다 '함께 읽을 글'이 바뀌어 파일이 다시 쓰인다.
    // 그 변경으로 수정일을 올리면 글 20편의 날짜가 매일 같이 움직이므로, 글은 자기 발행일을 쓴다.
    lastmod[entry.path] = (prev && prev.h === digest) ? prev : { h: digest, d: today };
  }

  // 404
  const notFound = layout({
    path: '/404.html', title: '페이지를 찾을 수 없습니다',
    description: '요청하신 페이지를 찾을 수 없습니다. 주소를 확인하시거나, 메인에서 다시 시작해 주세요.',
    body: `<section class="section"><div class="container container--narrow">
      <p class="eyebrow">404</p>
      <h1 class="h1">페이지를 찾지 못했습니다</h1>
      <p class="lead">주소가 바뀌었거나 잘못 입력되었을 수 있습니다. 아래에서 가려던 곳을 다시 찾아보세요.</p>
      <p class="btn-row"><a class="btn btn--primary" href="/">메인으로</a><a class="btn btn--ghost" href="/check/">3분 무료 진단</a></p>
    </div></section>`,
  });
  fs.writeFileSync(path.join(OUT, '404.html'), notFound);

  // sitemap.xml — 색인 정책: 진단 진행 화면(/check 내부 단계)은 단일 URL이므로 그대로 두고, 스텁 포함 공개 페이지를 나열
  fs.writeFileSync(LASTMOD_FILE, JSON.stringify(lastmod, null, 1) + '\n');
  // 관리자 KPI 가 경로 대신 화면 이름을 보여 줄 수 있도록 대조표를 내보낸다.
  // 글이 늘어도 따로 손댈 것이 없다. 검색엔진에는 /admin 과 함께 빠진다.
  fs.mkdirSync(path.join(OUT, 'admin'), { recursive: true });
  fs.writeFileSync(
    path.join(OUT, 'admin', 'pages.json'),
    JSON.stringify(Object.fromEntries(SITEMAP.map((e) => [e.path, String(e.title).replace(/\s*[|·—-]\s*BLANK SPACE INDEX.*$/, '').trim()])))
  );

  // 사이트맵 — 화면에 실린 사진도 함께 알린다(이미지 검색 노출).
  const { PHOTOS } = require('./data/photos');
  const photoOf = (html) => {
    const found = new Set();
    for (const m of String(html).matchAll(/\/assets\/img\/photo\/([a-z0-9-]+)-\d+\.webp/g)) found.add(m[1]);
    return [...found].filter((s) => PHOTOS[s]);
  };
  const imgTags = (p0) => {
    const f = path.join(OUT, p0.replace(/^\//, ''), 'index.html');
    if (!fs.existsSync(f)) return '';
    return photoOf(fs.readFileSync(f, 'utf-8')).map((s) => {
      const big = PHOTOS[s].sizes[PHOTOS[s].sizes.length - 1];
      return `\n    <image:image><image:loc>${SITE.origin}/assets/img/photo/${s}-${big}.webp</image:loc><image:title>${esc(PHOTOS[s].alt)}</image:title></image:image>`;
    }).join('');
  };
  const urls = SITEMAP.map((e) => `  <url><loc>${SITE.origin}${e.path}</loc><lastmod>${(lastmod[e.path] || {}).d || today}</lastmod>${imgTags(e.path)}</url>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`);
  
  // rss.xml — 자료실 피드
  const { ARTICLES } = require('./data/articles');
  const rssItems = ARTICLES.map((a) => `  <item>
    <title>${a.title}</title>
    <link>${SITE.origin}/insights/${a.slug}/</link>
    <guid isPermaLink="true">${SITE.origin}/insights/${a.slug}/</guid>
    <pubDate>${new Date('2026-08-01').toUTCString()}</pubDate>
    <description><![CDATA[${a.summary}]]></description>
  </item>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n  <title>BLANK SPACE INDEX 자료실</title>\n  <link>${SITE.origin}/insights/</link>\n  <description>공실과 임대, 계약을 다루는 글</description>\n  <language>ko</language>\n${rssItems}\n</channel></rss>\n`);
  // robots.txt — 일반 크롤러와 AI 크롤러를 함께 명시한다.
  // 생성형 검색(AI 개요·챗봇)에 인용되려면 해당 크롤러의 수집을 막지 않아야 한다.
  const AI_BOTS = [
    'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',        // OpenAI
    'ClaudeBot', 'Claude-User', 'Claude-SearchBot',   // Anthropic
    'PerplexityBot', 'Perplexity-User',               // Perplexity
    'Google-Extended',                                 // Google Gemini·AI 개요
    'Applebot-Extended',                               // Apple Intelligence
    'CCBot',                                           // Common Crawl
    'Bingbot', 'Yeti',                                 // Bing · 네이버
  ];
  const robots = [
    'User-agent: *', 'Allow: /', 'Disallow: /cdn-cgi/', 'Disallow: /admin/', 'Disallow: /api/', '',
    '# 생성형 검색·답변 엔진의 수집을 허용합니다.',
    '# 근거와 한계를 함께 적은 문서가 그대로 인용되는 편이 낫다고 판단했습니다.',
    ...AI_BOTS.flatMap((b) => [`User-agent: ${b}`, 'Allow: /', '']),
    `Sitemap: ${SITE.origin}/sitemap.xml`,
    '',
    '# 생성형 검색을 위한 요약·전문 파일',
    `# ${SITE.origin}/llms.txt`,
    `# ${SITE.origin}/llms-full.txt`,
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), robots + '\n');

  // llms.txt — AI 크롤러가 사이트의 구조와 핵심 사실을 한 번에 파악하도록 돕는 요약 파일.
  // 생성형 검색에서 잘못 인용되는 것을 막는 가장 실질적인 장치다.
  const openIdx = INDEXES.filter((i) => i.status === 'available' && i.listed !== false);
  const llms = `# BLANK SPACE INDEX

> 상업용 부동산의 공실·임대·수익화 의사결정을 돕는 평가 체계입니다. 주식회사 블랭크(브랜드명 '공백')가 2015년부터 340여 개 공간을 직접 기획·시공·운영하며 쌓은 판단 기준을 지수로 정리했습니다. 모든 결과에 근거와 한계, 확인하지 못한 항목을 함께 적습니다.

## 운영 회사와 패밀리 사이트

- 운영: 주식회사 블랭크 (대표 최시준)
${SITE.family.map(([n, u, d]) => `- [${n}](${u}) — ${d}`).join('\n')}

## 이 사이트를 인용할 때 알아야 할 것

- 저희 진단은 **감정평가가 아닙니다.** 감정평가는 자격을 가진 감정평가사가 가액을 판정하는 법정 제도이고, 저희는 임대·수익화 의사결정을 돕는 참고 분석입니다. 담보·소송·세무 목적에는 감정평가법인 의뢰를 안내합니다.
- 지수의 검증 단계를 숨기지 않습니다. 현재 공개 지수는 모두 **전문가 설계(Expert-designed)** 단계이며, 실측 보정과 홀드아웃 검증은 진행 중입니다. 판정 경계값은 아직 실측 보정 전입니다.
- 수치는 확정형이 아니라 **범위와 판정**으로 제시합니다. 수익이나 인허가를 보장하지 않습니다.
- 무료 진단의 응답은 서버에 저장되지 않고 브라우저 안에서만 계산됩니다.

## 핵심 개념

- **유효임대료(ENR)** — 보증금의 운용 가치, 렌트프리, 관리비 성격까지 반영해 환산한 실질 임대 조건. 명목 임대료 대신 이 기준으로 사례를 비교합니다.
- **신뢰도 지수 C** — 결과가 얼마나 단단한 근거 위에 있는지를 나타내는 별도 지표. 판정 점수와 섞지 않고 따로 표기합니다.
- **하드게이트** — 점수와 무관하게 통과 여부만 따지는 결격 선별 관문 12개. 하나라도 걸리면 다음 단계로 가지 않습니다.
- **증거등급 A~D** — 자료의 출처에 따른 등급. 점수를 깎는 대신 신뢰도 지수에 반영합니다.
- **위음성 0 원칙** — 안 되는 것을 된다고 말하지 않습니다. 판정선 근처의 애매한 값은 통과가 아니라 '확인 필요'로 남깁니다.

## 지수
${openIdx.map((i) => `- [${i.name}](${SITE.origin}/index/${i.slug}/) (${i.code} ${i.version || ''}) — ${i.oneLiner}`).join('\n')}
- [본 평가 · 공간수익화 적합성 평가](${SITE.origin}/index/smfi/) (SMFI 2.1) — 공실 수익화 평가 진단의 3·4단계. 하드게이트 12 전수, 10영역 57지표, 14개 수익모델 순위와 경제성 검증.
- [무료 예비 진단](${SITE.origin}/index/smfi/check/) — 본 평가와 같은 산식을 브라우저에서 실행하는 자가진단.
- [유효임대료 환산 체험](${SITE.origin}/index/rent/check/) — 보증금·렌트프리·관리비를 반영한 유효임대료와 등가 조합을 브라우저에서 계산하는 무료 체험.
- [영업 허가 관문 간이 확인](${SITE.origin}/index/business/check/) — 용도·정화조·주차·소방·학교 주변 제한을 공부 기준으로 훑고 관할 질문 문장까지 만드는 무료 체험.

## 방법론과 검증
- [방법론 전문](${SITE.origin}/trust/methodology/) — 산식, 하드게이트 12, 57지표 가중치, 판정 밴드, 증거등급, 한계
- [보정과 교정](${SITE.origin}/trust/calibration/) — 소급 채점, 예측-실적 대장, 실패가 만든 지표들
- [검증 현황](${SITE.origin}/trust/validation/) — 지수별 단계와 공시 예정 항목
- [Model Card](${SITE.origin}/trust/model-cards/) — 지수별 목적·범위·데이터·한계·버전
- [데이터와 출처](${SITE.origin}/trust/data/) — 사용하는 공공 데이터 8종과 취급 규칙
- [용어집](${SITE.origin}/glossary/) — 이 체계가 쓰는 용어의 정의
- [지원사업·지원금 안내](${SITE.origin}/support/) — 상가 공실과 창업·폐업에 쓸 수 있는 제도를 임대인·임차인·폐업 세 갈래로 정리. 금액보다 요건에서 걸리는 지점과 확인 창구 중심. 기준시점 ${SITE.supportAsOf}
- [사이트 검색](${SITE.origin}/search/) — 글·지수·용어·지원제도를 한 입력창에서 찾는 화면
- [전문(全文) 파일](${SITE.origin}/llms-full.txt) — 이 사이트 공개 페이지의 본문을 한곳에 모은 파일
- [진행 상태 조회](${SITE.origin}/status/) — 접수번호와 접수 시 이메일로 신청이 어느 단계인지 확인

## 자료실
${ARTICLES.map((a) => `- [${a.title}](${SITE.origin}/insights/${a.slug}/) — ${a.summary}`).join('\n')}

## 운영 주체
주식회사 블랭크 · 대표 최시준 · ${SITE.email} · ${SITE.tel}
평가와 실행(시공·운영)을 같은 회사가 수행합니다. 이해상충을 숨기지 않고 [통제 장치](${SITE.origin}/company/)를 공개합니다 — 판정 불변, 산출과 해석의 분리, 판정 분포 공시, 근거 열람권.
`;
  fs.writeFileSync(path.join(OUT, 'llms.txt'), llms);

  // llms-full.txt — 사이트 전문(全文)을 한 파일에 담는다.
  // llms.txt 가 목차라면 이쪽은 본문이다. 생성형 검색이 요약 대신 원문을 인용하게 하려는 목적이다.
  const stripTags = (html) =>
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '')
      .replace(/<\/(p|li|h1|h2|h3|h4|tr|section|div|dd|dt|blockquote)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n').map((l) => l.trim()).join('\n')
      .trim();

  const fullParts = [
    `# BLANK SPACE INDEX — 전문`,
    ``,
    `> 이 파일은 ${SITE.origin} 의 공개 페이지 본문을 한곳에 모은 것입니다. 기준일 ${today}. 목차와 인용 주의사항은 ${SITE.origin}/llms.txt 를 보십시오.`,
    `> 인용할 때: 저희 진단은 감정평가가 아니며, 공개 지수는 모두 전문가 설계 단계입니다. 수치는 범위와 판정으로 제시되며 수익·인허가를 보장하지 않습니다.`,
    ``,
  ];
  for (const e of SITEMAP) {
    const file = path.join(OUT, e.path.replace(/^\//, ''), 'index.html');
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf-8');
    const main = (raw.match(/<main id="main">([\s\S]*?)<\/main>/) || [])[1];
    if (!main) continue;
    const text = stripTags(main);
    if (text.length < 120) continue;
    fullParts.push(`\n---\n\n## ${e.title}`, `URL: ${SITE.origin}${e.path}`, e.desc ? `요약: ${e.desc}` : '', '', text);
  }
  fs.writeFileSync(path.join(OUT, 'llms-full.txt'), fullParts.join('\n') + '\n');

  // search-index.json — 사이트 검색이 쓰는 색인. 가중치(w)로 중요한 화면을 위로 올린다.
  const WEIGHT = (p0) =>
    p0 === '/' ? 40 :
    p0.startsWith('/index/') ? 30 :
    p0 === '/products/' || p0 === '/apply/' || p0 === '/check/' ? 28 :
    p0 === '/support/' || p0 === '/glossary/' || p0 === '/faq/' ? 22 :
    p0.startsWith('/insights/') ? 18 :
    p0.startsWith('/trust/') ? 14 : 8;
  const SECTION = (p0) =>
    p0 === '/' ? '홈' :
    p0.startsWith('/insights/') && p0 !== '/insights/' ? '자료실' :
    p0.startsWith('/index/') ? '지수' :
    p0.startsWith('/trust/') ? '신뢰와 검증' :
    p0.startsWith('/products/') ? '상품·가격' :
    p0 === '/support/' ? '지원제도' :
    p0.startsWith('/legal/') ? '약관·정책' : '안내';
  const byArticle = Object.fromEntries(ARTICLES.map((a) => ['/insights/' + a.slug + '/', a]));
  const searchIndex = SITEMAP
    .filter((e) => e.path !== '/search/' && !e.path.startsWith('/legal/'))
    .map((e) => {
      const a = byArticle[e.path];
      const item = { u: e.path, t: String(e.title).replace(/\s*[|·—-]\s*BLANK SPACE INDEX.*$/, '').trim(), s: (a ? a.summary : e.desc) || '', sec: a ? a.section : SECTION(e.path), w: WEIGHT(e.path) };
      const kw = a ? a.keywords : null;
      if (kw && kw.length) item.k = kw;
      return item;
    });
  // 용어집의 낱말도 검색에 걸리게 한다 — 용어 하나하나가 긴꼬리 검색어다.
  try {
    const gl = fs.readFileSync(path.join(OUT, 'glossary', 'index.html'), 'utf-8');
    const terms = [...gl.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>/g)].map((m) => stripTags(m[1])).filter(Boolean);
    const gi = searchIndex.find((x) => x.u === '/glossary/');
    if (gi && terms.length) gi.k = terms;
  } catch (_) { /* 용어집 구조가 바뀌면 조용히 건너뛴다 */ }
  fs.writeFileSync(path.join(OUT, 'search-index.json'), JSON.stringify(searchIndex));

  // IndexNow — 새 글·수정 사실을 빙·네이버 등에 바로 알리는 열쇠 파일.
  // 키는 저장소에 고정해 둔다(이 파일이 그대로 응답돼야 제출이 인정된다).
  fs.writeFileSync(path.join(OUT, SITE.indexNowKey + '.txt'), SITE.indexNowKey + '\n');

  console.log(`빌드 완료 — 페이지 ${built}면 생성, 스텁 ${stubbed}면, 404·sitemap·robots 포함`);
}

build();
