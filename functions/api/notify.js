/**
 * POST /api/notify — 준비 중 지수의 출시 알림 신청
 * 받는 것은 이메일과 어느 지수인지 둘뿐입니다.
 */
import { json, fail, clip, isEmail, nowIso, readBody, sameSite, hasDb, db } from '../lib/server.js';

const SLUGS = ['cashflow', 'facility', 'tenant', 'value'];

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return fail('forbidden', 403);
  let body;
  try { body = await readBody(request); } catch { return fail('bad_request', 400); }
  if (body.website) return json({ ok: true });

  const email = clip(body.email, 120).toLowerCase();
  const slug = clip(body.index_slug, 20);
  if (!isEmail(email)) return fail('validation', 422, { fields: ['email'] });
  if (!SLUGS.includes(slug)) return fail('validation', 422, { fields: ['index_slug'] });
  if (clip(body.agree, 5) !== 'yes') return fail('validation', 422, { fields: ['agree'] });
  if (!hasDb(env)) return fail('not_configured', 503);

  try {
    const DB = await db(env);
    await DB.prepare(`INSERT OR IGNORE INTO bsi_notify (created_at, email, index_slug) VALUES (?1,?2,?3)`)
      .bind(nowIso(), email, slug).run();
  } catch (e) {
    console.error('notify', e);
    return fail('save_failed', 500);
  }
  return json({ ok: true });
}

export const onRequestGet = () => fail('method_not_allowed', 405);
