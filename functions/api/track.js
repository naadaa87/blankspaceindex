/**
 * POST /api/track — 방문 계측과 퍼널 계측
 *
 * 두 가지를 받습니다.
 *  - 방문(pv)  : 어느 화면이 몇 번 열렸고, 몇 사람이 다녀갔고, 어디서 들어왔는지
 *  - 단계(그 밖) : 무료 진단 몇 문항에서 멈췄는지, 신청서를 열고 보냈는지
 *
 * 남기지 않는 것 — IP, 브라우저 문자열, 검색어, 주소의 물음표 뒤, 이름·연락처·주소·금액.
 * 유입은 도메인까지만 남깁니다. 방문 구분은 쿠키가 아니라 그 브라우저가 탭을 여는 동안만
 * 쓰는 임시 번호(sid)로 하며, 탭을 닫으면 사라집니다.
 */
import { noContent, hasDb, db, clip, kstDay, sameSite } from '../lib/server.js';

// 받을 이벤트만 받는다. 목록에 없는 이름은 버린다.
const ALLOWED = new Set([
  'check_start', 'check_step', 'check_done', 'check_save', 'check_lead', 'check_resume',
  'rent_calc', 'biz_gate_run',
  'std_start', 'std_step', 'std_pay_open', 'std_paid', 'std_result', 'std_issued', 'std_hold',
  'apply_open', 'apply_submit', 'apply_fail', 'quote_agree', 'docs_done', 'report_view',
  'onsite_apply', 'consult_apply', 'upgrade_pro', 'notify_signup',
  'trust_view', 'insight_view', 'faq_open', 'verify_lookup', 'status_lookup',
  'support_view', 'support_apply',
]);
const BOT = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pingdom|monitor|yeti\/|daumoa|facebookexternalhit|preview|python|curl|wget|okhttp|axios|java\//i;

/* 유입 도메인만 남긴다. 검색어가 붙은 주소는 도메인만 떼어 내므로 검색어가 저장되지 않는다. */
function refHost(raw, selfHost) {
  const v = String(raw || '').trim();
  if (!v) return null;
  let host;
  try { host = new URL(v).hostname.toLowerCase(); } catch { return null; }
  if (!host || host === selfHost) return null;
  return host.replace(/^www\./, '').slice(0, 60);
}

/* 주소에서 물음표 뒤를 떼고 길이를 자른다 */
function cleanPath(raw) {
  let v = clip(raw, 160);
  const q = v.indexOf('?');
  if (q >= 0) v = v.slice(0, q);
  const h = v.indexOf('#');
  if (h >= 0) v = v.slice(0, h);
  if (!v.startsWith('/')) return null;
  return v.slice(0, 120);
}

export async function onRequestPost({ request, env }) {
  try {
    if (!hasDb(env) || !sameSite(request)) return noContent();
    const ua = request.headers.get('User-Agent') || '';
    if (!ua || BOT.test(ua)) return noContent();
    const text = await request.text();
    if (!text || text.length > 1400) return noContent();
    let b;
    try { b = JSON.parse(text); } catch { return noContent(); }

    const name = clip(b && b.e, 40);
    const DB = await db(env);
    const now = Date.now();
    const day = kstDay(now);

    /* 방문 */
    if (name === 'pv') {
      const path = cleanPath(b.p);
      if (!path) return noContent();
      let selfHost = '';
      try { selfHost = new URL(request.url).hostname.toLowerCase().replace(/^www\./, ''); } catch (_) {}
      const hour = Number(new Date(now + 9 * 36e5).getUTCHours());
      // 화면 폭으로만 구분한다 — 브라우저 문자열은 저장하지 않는다
      const dev = b.w && Number(b.w) > 0 ? (Number(b.w) < 768 ? 'm' : Number(b.w) < 1100 ? 't' : 'd') : null;
      await DB.prepare(
        `INSERT INTO bsi_pv (ts, day, hour, sid, path, ref, dev, first) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`
      ).bind(now, day, hour, clip(b.s, 24) || null, path, refHost(b.r, selfHost), dev, b.f ? 1 : 0).run();

      // 지난 기록은 180일까지만 — 따로 돌리는 작업 없이 가끔 치운다
      if (Math.random() < 0.004) {
        const cut = kstDay(now - 180 * 864e5);
        await DB.prepare(`DELETE FROM bsi_pv WHERE day < ?1`).bind(cut).run();
        await DB.prepare(`DELETE FROM bsi_event WHERE day < ?1`).bind(cut).run();
      }
      return noContent();
    }

    /* 단계 */
    if (!ALLOWED.has(name)) return noContent();
    await DB.prepare(`INSERT INTO bsi_event (ts, day, sid, name, step, idx, path) VALUES (?1,?2,?3,?4,?5,?6,?7)`)
      .bind(now, day, clip(b.s, 24) || null, name, clip(b.n, 20) || null, clip(b.i, 20) || null, cleanPath(b.p))
      .run();
  } catch (e) { console.error('track', e); }
  return noContent();
}

export const onRequestGet = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
