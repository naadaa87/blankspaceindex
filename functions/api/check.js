/**
 * /api/check — 3분 무료 진단 결과 보관과 이어받기
 *
 * 무저장 원칙은 "서버에 두지 않는다"가 아니라 "동의 없이 두지 않는다"입니다.
 * 저장은 이용자가 결과 코드 발급이나 이메일 받기를 직접 눌렀을 때만 일어나고,
 * 보관 기간은 90일입니다. 공간 별칭이나 주소는 저장하지 않습니다.
 *
 *  POST /api/check            결과 저장 → 결과 코드 발급 (+ 요청 시 이메일 발송)
 *  GET  /api/check?code=...   결과 코드로 다시 열기
 */
import {
  json, fail, clip, esc, isEmail, nowIso, readBody, sameSite,
  hasDb, db, checkCode, mailConfigured, mailTo, sendMail, mailLayout, siteOrigin,
} from '../lib/server.js';

const KEEP_DAYS = 90;

/* 저장과 복원 양쪽에서 문항 코드만 통과시킨다. 구버전의 상세 주소, 별칭,
 * DOM, 자유 텍스트는 보관하거나 열람자에게 반환하지 않는다. */
const groups = {
  vacant: {period:'lt3 m3 m6 y1', inquiry:'none few some', visit:'none no_deal visited', cut:'no once multi'},
  leased: {renew:'in6 in12 later', feel:'low mid high', free:'no yes', issue:'no some often'},
  startup: {biz:'food retail service tbd', stage:'look target sign', history:'same diff new', permit:'done part no'},
  trade: {dir:'buy sell', stage:'look target nego', occupy:'vacant full', plan:'keep convert tbd'}
};
function cleanResult(raw) {
  let r = raw;
  if (typeof raw === 'string' && raw.length <= 8000) {
    try { r = JSON.parse(raw); } catch { return null; }
  }
  if (!r || typeof r.situation !== 'string' || !Object.hasOwn(groups, r.situation) || !r.answers) return null;
  const answers = {}, counts = {};
  const keys = {floor:'b 1 up whole', size:'s m l xl', ...groups[r.situation]};
  for (const [key, allowed] of Object.entries(keys)) {
    const v = r.answers[key];
    if (v !== 'unknown' && !allowed.split(' ').includes(v)) return null;
    answers[key] = v;
  }
  if (r.situation === 'vacant' && r.counts) {
    let limit = 9999999;
    for (const key of ['exposure','inquiry','visit','negotiation','contract']) {
      const n = r.counts[key];
      if (n == null) continue;
      if (!Number.isInteger(n) || n < 0 || n > limit) return null;
      counts[key] = n;
      limit = n;
    }
    const min = Math.max(answers.inquiry === 'some' ? 3 : answers.inquiry === 'few' ? 1 : 0,
      ['visited','no_deal'].includes(answers.visit) ? 1 : 0);
    const max = answers.inquiry === 'none' ? 0 : answers.inquiry === 'few' ? 2 : Infinity;
    if (min > max || counts.exposure < min || counts.inquiry < min || counts.inquiry > max ||
        (['visited','no_deal'].includes(answers.visit) && counts.visit === 0) ||
        (answers.visit === 'no_deal' && counts.contract > 0) ||
        ['visit','negotiation','contract'].some(key=>counts[key] > (answers.visit === 'none' ? 0 : max))) return null;
  }
  const asOf = typeof r.asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.asOf) ? r.asOf : '';
  return {situation:r.situation, answers, counts, asOf};
}
export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return fail('forbidden', 403);
  if (!hasDb(env)) return fail('not_configured', 503);

  let body;
  try { body = await readBody(request); } catch { return fail('bad_request', 400); }

  if (!body || body.agree !== 'yes') return fail('validation', 422, {fields:['agree']});
  const result = cleanResult(body.result);
  if (!result) return fail('validation', 422, {fields:['result']});
  const payload = JSON.stringify(result);
  const email = clip(body.email, 120);
  const wantsMail = !!email;
  if (wantsMail && !isEmail(email)) return fail('validation', 422, { fields: ['email'] });

  const code = checkCode();
  const now = nowIso();
  const expires = new Date(Date.now() + KEEP_DAYS * 864e5).toISOString();
  try {
    const DB = await db(env);
    await DB.prepare(`INSERT INTO bsi_check (code, created_at, payload, email, marketing, expires_at) VALUES (?1,?2,?3,?4,?5,?6)`)
      .bind(code, now, payload, wantsMail ? email : null, clip(body.marketing, 5) === 'yes' ? 1 : 0, expires).run();
    // 지난 기록 정리 — 따로 돌리는 작업 없이 저장할 때 조금씩 치운다
    await DB.prepare(`DELETE FROM bsi_check WHERE expires_at < ?1`).bind(now).run();
  } catch (e) {
    console.error('check save', e);
    return fail('save_failed', 500);
  }

  let mailed = false;
  if (wantsMail && mailConfigured(env)) {
    const origin = siteOrigin(env, request);
    const summary = clip(body.summary, 2000);
    mailed = await sendMail(env, {
      to: email, replyTo: mailTo(env),
      subject: '[BLANK SPACE INDEX] 3분 진단 결과를 보내드립니다',
      html: mailLayout('3분 진단 결과',
        `<p>방금 확인하신 결과를 코드와 함께 보내드립니다. 아래 주소에서 다시 열어 보실 수 있습니다.</p>
         <p style="background:#F7F8F6;padding:14px 16px;border-radius:8px;margin:18px 0">
           결과 코드 <b style="letter-spacing:.06em;font-size:16px">${esc(code)}</b><br>
           <a href="${origin}/check/?code=${encodeURIComponent(code)}" style="color:#0F6B63">${origin}/check/?code=${esc(code)}</a>
         </p>
         ${summary ? `<pre style="white-space:pre-wrap;font:inherit;background:#F7F8F6;padding:14px;border-radius:8px;margin:0">${esc(summary)}</pre>` : ''}
         <p style="margin-top:20px">이 결과는 입력하신 답변만으로 계산한 <b>방향 안내</b>입니다. 점수나 금액을 확정하지 않으며, 공부 서류와 현장 확인을 거쳐야 판정이 나옵니다.</p>
         <p><a href="${origin}/apply/#pro" style="display:inline-block;background:#0F6B63;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:600">전문가 진단으로 확인하기</a></p>
         <p style="color:#64707A;font-size:12.5px;margin-top:22px">결과는 90일 동안 보관한 뒤 지워집니다. 더 이상 받지 않으시려면 이 메일에 '수신 거부'라고 답장해 주세요.</p>`),
      text: `3분 진단 결과 코드: ${code}\n${origin}/check/?code=${code}\n\n${summary}`,
    });
  }
  return json({ ok: true, code, mailed });
}

export async function onRequestGet({ request, env }) {
  if (!hasDb(env)) return fail('not_configured', 503);
  const code = clip(new URL(request.url).searchParams.get('code'), 20);
  if (!/^BSI-[A-Z0-9]{6}$/.test(code)) return fail('validation', 422);
  try {
    const DB = await db(env);
    const row = await DB.prepare(`SELECT code, created_at, payload, expires_at FROM bsi_check WHERE code = ?1`).bind(code).first();
    if (!row) return fail('not_found', 404);
    if (row.expires_at && row.expires_at < nowIso()) return fail('expired', 410);
    const result = cleanResult(row.payload);
    if (!result) return fail('invalid_result', 422);
    await DB.prepare(`UPDATE bsi_check SET opens = opens + 1 WHERE code = ?1`).bind(code).run();
    return json({ ok: true, code: row.code, created_at: row.created_at, result });
  } catch (e) {
    console.error('check get', e);
    return fail('server_error', 500);
  }
}
