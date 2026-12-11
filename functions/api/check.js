/**
 * /api/check — 3분 무료 진단 결과 보관과 이어받기
 *
 * 무저장 원칙은 "서버에 두지 않는다"가 아니라 "동의 없이 두지 않는다"입니다.
 * 저장은 이용자가 결과 코드 발급이나 이메일 받기를 직접 눌렀을 때만 일어나고,
 * 보관 기간은 90일입니다. 주소는 시·구 단위까지만 남기고 상세 주소는 저장하지 않습니다.
 *
 *  POST /api/check            결과 저장 → 결과 코드 발급 (+ 요청 시 이메일 발송)
 *  GET  /api/check?code=...   결과 코드로 다시 열기
 */
import {
  json, fail, clip, esc, isEmail, nowIso, readBody, sameSite,
  hasDb, db, checkCode, mailConfigured, mailTo, sendMail, mailLayout, siteOrigin,
} from '../lib/server.js';

const KEEP_DAYS = 90;

/* 저장 전에 상세 주소를 지운다 — 시·도 + 시·군·구 까지만 남긴다 */
function coarseAddress(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  const m = t.match(/^(\S*(?:특별시|광역시|특별자치시|특별자치도|도))?\s*(\S*(?:시|군|구))?/);
  const out = [m && m[1], m && m[2]].filter(Boolean).join(' ').trim();
  return (out || t.split(/\s+/).slice(0, 2).join(' ')).slice(0, 40);
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return fail('forbidden', 403);
  if (!hasDb(env)) return fail('not_configured', 503);

  let body;
  try { body = await readBody(request); } catch { return fail('bad_request', 400); }

  const raw = body.result;
  const result = typeof raw === 'string' ? raw : JSON.stringify(raw || {});
  if (!result || result.length > 8000) return fail('validation', 422, { fields: ['result'] });

  const email = clip(body.email, 120);
  const wantsMail = !!email;
  if (wantsMail && !isEmail(email)) return fail('validation', 422, { fields: ['email'] });
  if (wantsMail && clip(body.agree, 5) !== 'yes') return fail('validation', 422, { fields: ['agree'] });

  // 저장하는 몸통에서 상세 주소를 지운다
  let payload = result;
  try {
    const o = JSON.parse(result);
    if (o && typeof o === 'object') {
      if (o.address) o.address = coarseAddress(o.address);
      if (o.addr) o.addr = coarseAddress(o.addr);
      payload = JSON.stringify(o);
    }
  } catch (_) { /* 문자열 그대로 보관 */ }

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
    await DB.prepare(`UPDATE bsi_check SET opens = opens + 1 WHERE code = ?1`).bind(code).run();
    return json({ ok: true, code: row.code, created_at: row.created_at, result: JSON.parse(row.payload) });
  } catch (e) {
    console.error('check get', e);
    return fail('server_error', 500);
  }
}
