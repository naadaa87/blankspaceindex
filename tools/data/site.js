/**
 * 사이트 공통 데이터 — 내비게이션(제작지시서 5.2절), 고정 고지(부록 C),
 * 실적 표기 규정(4.2절)을 데이터로 고정한다.
 */

const SITE = {
  version: '1.1',
  supportAsOf: '2026-12',
  // IndexNow 열쇠 — 새 글·수정 사실을 빙·네이버 등에 즉시 알릴 때 쓴다.
  // 이 값이 /<키>.txt 로 그대로 응답돼야 제출이 인정되므로 바꾸지 않는다.
  indexNowKey: 'b32a0c713f8157cb11ebaa1f56c30a1a',
  name: 'BLANK SPACE INDEX',
  shortName: 'BSI',
  tagline: '공간의 가치를, 데이터로 진단합니다.',
  system: '공간·상업용 부동산 통합 평가 체계',
  by: '공백 · 주식회사 블랭크',
  origin: 'https://blankspaceindex.com',
  companySite: 'https://vacancy.co.kr',
  // 회사 공식 홈페이지와 패밀리 사이트 — 바닥글, 운영사 소개, llms.txt, 구조화 데이터가 함께 쓴다
  corpSite: 'https://blankgroup.kr',
  family: [
    ['블랭크 공식 홈페이지', 'https://blankgroup.kr/', '주식회사 블랭크 회사 소개와 포트폴리오'],
    ['공백', 'https://vacancy.co.kr/', '상가·건물 공실개발 솔루션'],
    ['블랭크 파트너스', 'https://blankpartners.kr/', '사업·운영 파트너 모집'],
    ['지유공간개발', 'https://guspace.kr/', '건물 시설관리(FM)·자산관리(PM)'],
    ['오르비스중개법인', 'https://orbis-estate.com/', '상업용 부동산 중개·상권분석'],
    ['최시준 대표', 'https://choisijun.com/', '대표 경력, 강의, 공간 포트폴리오'],
  ],
  email: 'spaceblank0100@gmail.com',
  tel: '010-2384-9580',
  /* 검색엔진 소유 확인 — 콘솔에서 받은 content 값만 넣으면 메타태그가 자동 삽입된다 */
  verify: {
    google: 'BFFRm8qTCkfFCzNMSsWlwtTSMtULh06Sn-CLL7LxYBg',   // Google Search Console (2026-11-26 등록)
    naver: '98376f5c072aafe12306b54cbf875e82be1f957a',    // 네이버 서치어드바이저 (2026-11-26 등록)
    bing: 'BB1935EA7E3DF89AE563A8741F8649C0',             // 빙 웹마스터 도구 (2026-12-20 등록)
  },
  biz: {
    company: '주식회사 블랭크',
    ceo: '최시준',
    /* 사업자등록번호·통신판매업 신고번호·주소는 값이 확정되는 대로 아래에 채운다.
       빈 문자열이면 푸터가 '표기 예정' 문구로 대체한다 (전자상거래법 표기 의무 대비). */
    regNo: '',
    mailOrderNo: '',
    address: '',
  },
  desc: '상가 공실의 원인 진단, 적정 임대료 산정, 업종 인허가 확인까지 — 10년간 340여 개 공간을 직접 운영하며 설계한 상업용 부동산 평가 체계. 모든 결과에 근거와 한계를 함께 적습니다.',
  shortDesc: '공간의 가치를, 데이터로 진단합니다',
};

/* GNB — 다섯 항목을 넘기지 않는다 (5.2절) */
const NAV = [
  {
    label: '지수 체계',
    href: '/about-index/',
    match: ['/about-index/', '/index/'],
    children: [
      { label: '', links: [{ label: '지수 체계 소개', href: '/about-index/' }] },
      {
        label: '지금 이용 가능',
        links: [
          { label: '공실 수익화 평가 진단', href: '/index/vacancy/' },
          { label: '└ 본 평가 (3·4단계)', href: '/index/smfi/' },
          { label: '└ 예비 진단 · 무료', href: '/index/smfi/check/' },
          { label: '적정임대료 진단', href: '/index/rent/' },
          { label: '└ 임대료 비교 · 무료', href: '/index/rent/check/' },
          { label: '업종 영업 허가신청 진단', href: '/index/business/' },
          { label: '└ 인허가 확인 · 무료', href: '/index/business/check/' },
        ],
      },
      {
        label: '준비 중',
        links: [
          { label: '현금흐름 진단', href: '/index/cashflow/', preparing: true },
          { label: '시설·설비 상태 점검', href: '/index/facility/', preparing: true },
          { label: '임차인 안정성 진단', href: '/index/tenant/', preparing: true },
          { label: '건물 가치 범위 분석', href: '/index/value/', preparing: true },
        ],
      },
    ],
  },
  {
    label: '상품·가격',
    href: '/products/',
    match: ['/products/', '/apply/', '/samples/'],
    children: [
      {
        label: '',
        links: [
          { label: '상품 안내와 가격', href: '/products/' },
          { label: '샘플 결과지', href: '/samples/' },
          { label: '현장 점검', href: '/products/onsite/' },
          { label: '종합 심층 진단', href: '/products/deep/' },
          { label: '신청하기', href: '/apply/' },
        ],
      },
    ],
  },
  {
    label: '신뢰와 검증',
    href: '/trust/',
    match: ['/trust/', '/company/', '/verify/'],
    children: [
      {
        label: '',
        links: [
          { label: '신뢰와 검증', href: '/trust/' },
          { label: '방법론', href: '/trust/methodology/' },
          { label: 'Model Card', href: '/trust/model-cards/' },
          { label: '검증 현황', href: '/trust/validation/' },
          { label: '거버넌스 · 이의와 정정', href: '/trust/governance/' },
          { label: '보정과 교정', href: '/trust/calibration/' },
          { label: '데이터와 출처', href: '/trust/data/' },
          { label: '개정 이력', href: '/trust/revisions/' },
          { label: '리포트 진위 확인', href: '/verify/' },
          { label: '진행 상태 조회', href: '/status/' },
          { label: '운영사·신뢰 구조', href: '/company/' },
        ],
      },
    ],
  },
  {
    label: '실적·자료',
    href: '/works/',
    match: ['/works/', '/insights/', '/faq/', '/glossary/', '/support/'],
    children: [
      {
        label: '',
        links: [
          { label: '실적·레퍼런스', href: '/works/' },
          { label: '자료실', href: '/insights/' },
          { label: '지원사업·지원금 안내', href: '/support/' },
          { label: '자주 묻는 질문', href: '/faq/' },
          { label: '용어집', href: '/glossary/' },
        ],
      },
    ],
  },
  {
    label: 'B2B·제휴',
    href: '/b2b/',
    match: ['/b2b/'],
    children: [
      {
        label: '',
        links: [
          { label: '프랜차이즈 출점 검토', href: '/b2b/#franchise' },
          { label: '중개·자산관리 제휴', href: '/b2b/#broker' },
          { label: '지자체·공공', href: '/b2b/#public' },
          { label: '제휴 문의', href: '/b2b/#inquiry' },
        ],
      },
    ],
  },
];

const CTA = { label: '3분 무료 진단', href: '/check/' };

/* 실적 표기 — 4.2절의 허용 표기만 사용. 각주 생략 금지 */
const TRACK = {
  years: { num: '10', unit: '년+', label: '직접 수행', sub: '2015년부터' },
  spaces: { num: '340', unit: '+', label: '직접 기획·개발·운영한 공간', sub: '전환 기획부터 운영까지' },
  branches: { num: '약 120', unit: '개', label: '쏘플파티룸 전국 지점', sub: '직접 만든 브랜드' },
  perf: { num: '3.4~5.8', unit: '배', label: '사례 성과 · 월평균 매출 기준', sub: '아래 각주 기준' },
  perfFootnote:
    '표기된 사례 성과는 공실 당시 기대 임대료 대비 개발 후 월평균 매출 기준입니다. 상세 산정 기간은 상담을 통해 안내해 드립니다.',
};

/* 고정 고지 문안 — 부록 C. 문구와 위치가 고정된 사이트의 상수 */
const NOTICES = {
  disclaimer:
    '본 결과는 사용자가 입력하거나 공개·제출된 자료를 기준으로 산출한 의사결정 참고용 분석입니다. 법적 효력이 있는 감정평가, 건축·소방·법률·세무·투자 자문을 대체하지 않으며, 실제 거래가격, 임대 성과, 인허가 결과 또는 투자수익을 보장하지 않습니다. 중요한 거래·개발·금융 의사결정 전에는 해당 자격을 가진 전문가의 별도 검토가 필요합니다.',
  appraisal:
    '본 서비스의 모든 진단·분석은 부동산의 경제적 가치를 가액으로 판정하는 감정평가가 아니며, 공간의 수익화·임대·계약 의사결정을 돕는 참고 분석입니다. 담보·소송·세무 등 공식 평가가 필요한 경우에는 감정평가법인 의뢰를 안내해 드립니다.',
  usage:
    '이 문서는 발행 대상 고객의 의사결정 참고용으로 발행되었습니다. 금융기관·법원·과세관청 제출 등 공식 목적으로 사용할 수 없으며, 제3자 제공·발췌 시에는 검증 상태 표시와 본 고지를 포함해야 합니다.',
  onsite:
    '현장 점검은 육안 관찰과 비파괴 측정의 범위에서 수행됩니다. 은폐부 확인, 구조 안전 진단, 정밀 안전점검은 별도의 전문 영역으로, 필요 시 해당 자격을 갖춘 기관의 검토를 안내해 드립니다.',
};

/* 시장 통계 — 출처·기준시점 병기 원칙 (4.2절 · 심층분석 1장) */
const MARKET = [
  {
    num: '13.7', unit: '%', label: '전국 일반상가 공실률',
    src: '한국부동산원 · 2026년 3분기 상업용부동산 임대동향조사', note: '2026년 10월 29일 공표 · 전분기 13.4%에서 0.3%p 상승',
    icon: 'store',
  },
  {
    num: '6.9', unit: '%', label: '일반상가 1층 공실률',
    src: '한국부동산원 · 2026년 3분기 상업용부동산 임대동향조사', note: '같은 건물에서도 층마다 다른 이유',
    icon: 'floor',
  },
  {
    num: '62.4', unit: '만 건', label: '2026년 상반기 자영업 폐업',
    src: '국세청 사업자 등록 현황 인용 보도 · 2026년 7월', note: '반기 기준 역대 최고',
    icon: 'close',
  },
];

/* 원격이 확인하지 못하는 것들 — 현장 점검 소개 (6.1절 9번 섹션) */
const ONSITE_ONLY = [
  '배기·급배수·전기 용량 같은 설비의 실제 상태',
  '건축물대장과 현장이 다른 부분 — 무단 증축·용도 불일치',
  '출입구와 피난 동선, 소방 완비의 실제 여건',
  '누수·결로·균열의 흔적과 마감의 상태',
  '실측 면적과 천장고, 기둥과 단차',
  '길에서 보이는 정도 — 가시성·정면성과 간판 여건',
  '주차의 실태와 차량 진출입 동선',
  '주변 블록의 실제 공실과 유동의 흐름',
];

module.exports = { SITE, NAV, CTA, TRACK, NOTICES, MARKET, ONSITE_ONLY };
