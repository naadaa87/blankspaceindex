/**
 * GET /api/verify?no=... — 결과지 진위 확인
 *
 * 돌려주는 것은 "그 번호로 발행된 문서가 있는가"와 발행 시점·지수·단계까지입니다.
 * 내용·점수·주소·신청자는 돌려주지 않습니다. 번호를 아는 사람이 곧 열람 권한자는 아니기 때문입니다.
 */
import { json, fail, clip, hasDb, db } from '../lib/server.js';

const NO = /^BSI-[A-Z]{3,5}-\d{4}-\d{4}$/;

export async function onRequestGet({ request, env }) {
  const no = clip(new URL(request.url).searchParams.get('no'), 32).toUpperCase();
  if (!NO.test(no)) return fail('format', 422);
  if (!hasDb(env)) return fail('not_configured', 503);
  try {
    const DB = await db(env);
    const row = await DB.prepare(
      `SELECT no, issued_at, index_code, index_name, tier, engine, revoked, note FROM bsi_report WHERE no = ?1`
    ).bind(no).first();
    if (!row) return json({ ok: true, found: false });
    return json({
      ok: true, found: true,
      no: row.no,
      issued_at: String(row.issued_at).slice(0, 10),
      index_name: row.index_name,
      index_code: row.index_code,
      tier: row.tier,
      engine: row.engine,
      revoked: !!row.revoked,
      note: row.note || null,
    });
  } catch (e) {
    console.error('verify', e);
    return fail('server_error', 500);
  }
}

export const onRequestPost = () => fail('method_not_allowed', 405);
