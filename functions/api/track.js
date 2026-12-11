/**
 * POST /api/track — 퍼널 계측 (제작지시서 18.3)
 *
 * 보내는 것은 이벤트 이름과 단계 번호, 지수 코드, 경로까지입니다.
 * 응답 내용·주소·금액·이름·연락처·IP는 어떤 이벤트에도 싣지 않습니다.
 * 방문 수와 체류 시간은 최시준 전체 KPI(k1.js)가 이미 모으고 있고,
 * 이 표는 그쪽이 알 수 없는 '진단 몇 단계에서 멈췄는가'만 따로 셉니다.
 */
import { noContent, hasDb, db, clip, kstDay, sameSite } from '../lib/server.js';

// 받을 이벤트만 받는다. 목록에 없는 이름은 버린다.
const ALLOWED = new Set([
  'check_start', 'check_step', 'check_done', 'check_save', 'check_lead', 'check_resume',
  'std_start', 'std_step', 'std_pay_open', 'std_paid', 'std_result', 'std_issued', 'std_hold',
  'apply_open', 'apply_submit', 'apply_fail', 'quote_agree', 'docs_done', 'report_view',
  'onsite_apply', 'consult_apply', 'upgrade_pro', 'notify_signup',
  'trust_view', 'insight_view', 'faq_open', 'verify_lookup',
]);
const BOT = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pingdom|monitor|yeti\/|daumoa|facebookexternalhit|python|curl|wget/i;

export async function onRequestPost({ request, env }) {
  try {
    if (!hasDb(env) || !sameSite(request)) return noContent();
    if (BOT.test(request.headers.get('User-Agent') || '')) return noContent();
    const text = await request.text();
    if (!text || text.length > 1200) return noContent();
    let b;
    try { b = JSON.parse(text); } catch { return noContent(); }
    const name = clip(b && b.e, 40);
    if (!ALLOWED.has(name)) return noContent();

    const DB = await db(env);
    await DB.prepare(`INSERT INTO bsi_event (ts, day, sid, name, step, idx, path) VALUES (?1,?2,?3,?4,?5,?6,?7)`)
      .bind(Date.now(), kstDay(), clip(b.s, 24) || null, name, clip(b.n, 20) || null, clip(b.i, 20) || null, clip(b.p, 120) || null)
      .run();
  } catch (e) { console.error('track', e); }
  return noContent();
}

export const onRequestGet = () => new Response(null, { status: 405, headers: { Allow: 'POST' } });
