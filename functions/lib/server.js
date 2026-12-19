/**
 * BLANK SPACE INDEX — 서버 공통 (Cloudflare Pages Functions)
 *
 * 설계 원칙 세 가지
 *  1) 저장이 먼저다. 저장에 성공해야 접수번호를 돌려주고, 메일이 실패해도 접수는 남는다.
 *  2) 설정이 없어도 화면이 깨지지 않는다. D1·메일이 없으면 503을 돌려주고 화면이 이메일 안내로 되돌아간다.
 *  3) 표의 이름은 bsi_ 로 시작한다. 공백 홈페이지(vacancy.co.kr)와 같은 D1 을 함께 써도 섞이지 않는다.
 *
 * 설정 (Cloudflare Pages → Settings)
 *  - D1 바인딩 DB            : 신청·진단 결과·계측 저장
 *  - RESEND_API_KEY          : 접수 알림과 접수 확인 메일
 *  - CONTACT_TO              : 담당자 수신 주소 (기본 spaceblank0100@gmail.com)
 *  - CONTACT_FROM            : 발신 표기 (기본 BLANK SPACE INDEX <noreply@blankspaceindex.com>)
 *  - ADMIN_KEY               : 관리자 화면 열쇠 (없으면 관리자 API 전체가 닫힌다)
 */

export const DEFAULTS = {
  to: 'spaceblank0100@gmail.com',
  from: 'BLANK SPACE INDEX <noreply@blankspaceindex.com>',
  origin: 'https://blankspaceindex.com',
};

/* ---------- 응답 ---------- */
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
export const fail = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);
export const noContent = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

/* ---------- 입력 정리 ---------- */
export const clip = (s, n = 300) => String(s ?? '').trim().slice(0, n);
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || ''));
export const digits = (s) => String(s || '').replace(/\D/g, '');
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nowIso = () => new Date().toISOString();
export const kstDay = (ms = Date.now()) => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);

export async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await request.json();
  const fd = await request.formData();
  return Object.fromEntries(fd.entries());
}

/* 같은 사이트에서 온 요청인지 — 외부 사이트가 폼을 대신 보내는 것을 막는다 */
export function sameSite(request) {
  const origin = request.headers.get('Origin');
  if (origin) {
    try { if (new URL(origin).host !== new URL(request.url).host) return false; } catch { return false; }
  }
  const site = request.headers.get('Sec-Fetch-Site');
  return !site || site === 'same-origin' || site === 'none';
}

/* ---------- D1 ---------- */
export const hasDb = (env) => !!(env && env.DB && typeof env.DB.prepare === 'function');

const SCHEMA = [
  // 신청 — 네 갈래(전문가 진단 · 본 평가 · 현장 점검 · 상담)를 한 표에 담는다
  `CREATE TABLE IF NOT EXISTS bsi_apply (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     receipt TEXT UNIQUE NOT NULL,
     kind TEXT NOT NULL,            -- pro | smfi | onsite | consult
     index_slug TEXT,               -- vacancy | rent | business (전문가 진단일 때)
     tier TEXT,                     -- standard | pro
     name TEXT NOT NULL,
     phone TEXT, email TEXT,
     reply_via TEXT,                -- email | phone
     role TEXT,                     -- owner | agent | tenant | other
     address TEXT,
     floor_area TEXT,
     vacancy_months TEXT,
     goal TEXT,
     urgency TEXT,
     message TEXT,
     score INTEGER, grade TEXT,     -- 접수 우선순위 (표준 프로세스 S0)
     stage TEXT DEFAULT 'new',      -- new | contacted | quoted | running | done | closed
     case_no TEXT,                  -- GB-연도-순번 (관리자가 케이스로 승격할 때)
     check_code TEXT,               -- 무료 진단 결과를 이어받았을 때
     marketing INTEGER DEFAULT 0,
     source TEXT, page TEXT, user_agent TEXT,
     client_key TEXT UNIQUE,
     admin_note TEXT,
     mailed INTEGER DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS idx_bsi_apply_stage ON bsi_apply (stage, created_at)`,

  // 무료 3분 진단 결과 — 동의한 경우에만 남는다. 결과 코드로 다시 열 수 있다.
  `CREATE TABLE IF NOT EXISTS bsi_check (
     code TEXT PRIMARY KEY,
     created_at TEXT NOT NULL,
     payload TEXT NOT NULL,
     email TEXT,
     marketing INTEGER DEFAULT 0,
     opens INTEGER DEFAULT 0,
     expires_at TEXT
   )`,

  // 계측 — 이름·연락처·주소·금액은 담지 않는다 (제작지시서 18.3)
  `CREATE TABLE IF NOT EXISTS bsi_event (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL,
     day TEXT NOT NULL,
     sid TEXT,
     name TEXT NOT NULL,
     step TEXT,
     idx TEXT,
     path TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_bsi_event_day ON bsi_event (day, name)`,

  // 방문 — 쿠키를 쓰지 않습니다. 방문 구분은 브라우저가 그때 만든 임시 번호(sid)로만 하고,
  // IP·브라우저 문자열·검색어·주소창 뒤의 물음표 뒤는 저장하지 않습니다.
  // 유입은 도메인까지만 남깁니다(naver.com · google.com 처럼).
  `CREATE TABLE IF NOT EXISTS bsi_pv (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL,
     day TEXT NOT NULL,
     hour INTEGER,
     sid TEXT,
     path TEXT NOT NULL,
     ref TEXT,
     dev TEXT,
     first INTEGER DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS idx_bsi_pv_day ON bsi_pv (day)`,
  `CREATE INDEX IF NOT EXISTS idx_bsi_pv_path ON bsi_pv (day, path)`,
  `CREATE INDEX IF NOT EXISTS idx_bsi_pv_sid ON bsi_pv (day, sid)`,

  // 발행한 결과지 — 진위 확인(/verify)이 조회하는 대장
  `CREATE TABLE IF NOT EXISTS bsi_report (
     no TEXT PRIMARY KEY,
     issued_at TEXT NOT NULL,
     index_code TEXT, index_name TEXT,
     tier TEXT, engine TEXT,
     apply_id INTEGER,
     revoked INTEGER DEFAULT 0,
     note TEXT
   )`,

  // 준비 중 지수 출시 알림
  `CREATE TABLE IF NOT EXISTS bsi_notify (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     email TEXT NOT NULL,
     index_slug TEXT NOT NULL,
     sent INTEGER DEFAULT 0,
     UNIQUE (email, index_slug)
   )`,
];

let schemaReady = false;
export async function db(env) {
  const DB = env.DB;
  if (!schemaReady) {
    await DB.batch(SCHEMA.map((s) => DB.prepare(s)));
    schemaReady = true;
  }
  return DB;
}

/* ---------- 접수번호 ---------- */
// 사람이 전화로 불러 줄 수 있도록 헷갈리는 글자(0 O 1 I 2 Z 5 S 8 B)를 뺀다
const CHARS = 'ACDEFGHJKLMNPQRTUVWXY3479';
export function receiptNo(prefix = 'A') {
  const d = kstDay().slice(2).replace(/-/g, '');
  const a = new Uint8Array(4);
  crypto.getRandomValues(a);
  return `${prefix}-${d}-${[...a].map((x) => CHARS[x % CHARS.length]).join('')}`;
}
export function checkCode() {
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return 'BSI-' + [...a].map((x) => CHARS[x % CHARS.length]).join('');
}

/* ---------- 접수 우선순위 (공실개발 표준 프로세스 S0) ----------
   공실 규모 · 긴급도 · 결정권 · 공백 적합도 · 지역을 각 1~3점.
   A(13~15) 48시간 내 회신 + 현장 일정 / B(9~12) 3영업일 / C(5~8) 자료 수령 후 또는 파트너 연결.
   자동 점수는 회신 순서를 잡기 위한 내부 참고값이며, 담당자가 바꿀 수 있다. */
export function priority(d) {
  const n = (v) => parseFloat(String(v || '').replace(/[^\d.]/g, '')) || 0;
  let size = 1;
  const area = n(d.floor_area);
  if (area >= 330) size = 3; else if (area >= 100) size = 2;
  if (/건물\s*전체|전\s*층|통건물/.test(d.floor_area || '')) size = 3;

  let urg = 1;
  const months = n(d.vacancy_months);
  if (d.urgency === 'now' || months >= 12) urg = 3;
  else if (d.urgency === 'soon' || months >= 6) urg = 2;

  const decide = d.role === 'owner' ? 3 : d.role === 'agent' ? 2 : 1;

  // 공백 적합도 — 공간을 바꿔서 푸는 의뢰일수록 높다
  let fit = 1;
  if (d.kind === 'smfi' || d.goal === 'convert' || d.goal === 'monetize') fit = 3;
  else if (d.kind === 'pro' || d.kind === 'onsite' || d.goal === 'lease') fit = 2;

  // 지역 — 현장 수행 권역이 열린 순서 (수도권부터)
  const a = d.address || '';
  const region = /서울|경기|인천/.test(a) ? 3 : /대전|대구|부산|광주|울산|세종|천안|청주/.test(a) ? 2 : 1;

  const score = size + urg + decide + fit + region;
  return { score, grade: score >= 13 ? 'A' : score >= 9 ? 'B' : 'C' };
}

/* ---------- 메일 ---------- */
export const mailConfigured = (env) => !!env.RESEND_API_KEY;
export const mailTo = (env) => env.CONTACT_TO || DEFAULTS.to;
export const mailFrom = (env) => env.CONTACT_FROM || DEFAULTS.from;
export const siteOrigin = (env, request) => {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/$/, '');
  try { return new URL(request.url).origin; } catch { return DEFAULTS.origin; }
};

export async function sendMail(env, { to, subject, html, text, replyTo }) {
  if (!mailConfigured(env)) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: mailFrom(env),
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text: text || undefined,
        reply_to: replyTo || undefined,
      }),
    });
    if (!r.ok) { console.error('resend', r.status, await r.text().catch(() => '')); return false; }
    return true;
  } catch (e) { console.error('sendMail', e); return false; }
}

export function mailLayout(title, bodyHtml) {
  return `<!doctype html><html lang="ko"><body style="margin:0;background:#F7F8F6;padding:28px 16px">
<div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E4E8EA;border-radius:12px;overflow:hidden">
  <div style="padding:20px 26px;border-bottom:1px solid #EDF0F1">
    <span style="font:600 13px/1.4 -apple-system,'Segoe UI',sans-serif;letter-spacing:.14em;color:#0F6B63">BLANK SPACE INDEX</span>
  </div>
  <div style="padding:26px;font:400 15px/1.75 -apple-system,'Apple SD Gothic Neo','Segoe UI',sans-serif;color:#1D2327">
    <h1 style="margin:0 0 16px;font-size:20px;line-height:1.4">${esc(title)}</h1>
    ${bodyHtml}
  </div>
  <div style="padding:16px 26px;background:#F7F8F6;border-top:1px solid #EDF0F1;font:400 12px/1.7 -apple-system,sans-serif;color:#64707A">
    주식회사 블랭크 · 대표 최시준 · ${esc(DEFAULTS.to)}<br>
    이 진단·분석은 감정평가가 아니며, 참고 자료로 제공됩니다.
  </div>
</div></body></html>`;
}

/* ---------- 관리자 ---------- */
export const ADMIN_COOKIE = 'bsi_admin';
export function getCookie(request, name) {
  const c = request.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}
/* 길이와 무관하게 같은 시간이 걸리도록 비교한다 */
export async function sameSecret(a, b) {
  if (!a || !b) return false;
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
export async function requireAdmin(env, request) {
  if (!env.ADMIN_KEY) return false;
  const given = getCookie(request, ADMIN_COOKIE) || (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  return await sameSecret(given, env.ADMIN_KEY);
}

export const KIND_LABEL = { pro: '전문가 진단', smfi: 'SMFI 본 평가', onsite: '현장 점검', consult: '상담', b2b: 'B2B·제휴' };
export const INDEX_LABEL = { vacancy: '공실 수익화 평가 진단', rent: '적정임대료 진단', business: '업종 영업 허가신청 진단' };
export const ROLE_LABEL = { owner: '임대인·소유자', agent: '중개·관리', tenant: '임차인·창업 준비', other: '그 밖' };
export const GOAL_LABEL = { lease: '임차인을 빨리 들이고 싶다', convert: '용도·업종을 바꿔 보고 싶다', monetize: '직접 운영해 수익을 내고 싶다', sell: '매각을 준비한다', check: '지금 조건이 맞는지 확인하고 싶다' };
export const URGENCY_LABEL = { now: '지금 당장', soon: '한두 달 안', later: '검토 단계' };
export const STAGE_LABEL = { new: '접수', contacted: '회신함', quoted: '견적·협의', running: '진행 중', done: '완료', closed: '종료' };
