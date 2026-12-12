/**
 * GET /api/status?no=접수번호&email=이메일 — 신청 진행 상태 조회
 *
 * 접수번호 하나만으로는 열람되지 않는다. 접수할 때 적은 이메일이 함께 맞아야 한다.
 * 번호를 주워 들고 남의 건을 들여다보는 일을 막기 위해서다.
 * 돌려주는 것은 단계와 접수일, 케이스번호까지다 — 주소·연락처·내용은 싣지 않는다.
 */
import { json, fail, clip, isEmail, hasDb, db, sameSite, KIND_LABEL, INDEX_LABEL, STAGE_LABEL } from '../lib/server.js';

/* 화면에 보여 줄 단계 설명 — 표준 프로세스의 말과 같게 둔다 */
const STAGE_NOTE = {
  new: '접수되었습니다. 담당자가 내용을 확인하고 있습니다.',
  contacted: '담당자가 회신드렸습니다. 메일함(스팸함 포함)과 연락처를 확인해 주세요.',
  quoted: '범위와 견적을 협의하는 단계입니다.',
  running: '진행 중입니다. 자료 제출이 늦어지는 기간은 납기에서 제외됩니다.',
  done: '완료되었습니다. 결과물은 회신드린 메일에 있습니다.',
  closed: '종료된 건입니다. 다시 진행하시려면 새로 신청해 주세요.',
};
const ORDER = ['new', 'contacted', 'quoted', 'running', 'done'];

export async function onRequestGet({ request, env }) {
  if (!sameSite(request)) return fail('forbidden', 403);

  const u = new URL(request.url);
  const no = clip(u.searchParams.get('no'), 24).toUpperCase().replace(/\s/g, '');
  const email = clip(u.searchParams.get('email'), 120).toLowerCase();

  if (!/^[A-Z]-\d{6}-[A-Z0-9]{4}$/.test(no) || !isEmail(email)) return fail('bad_request', 400);
  if (!hasDb(env)) return fail('not_configured', 503);

  let row = null;
  try {
    const DB = await db(env);
    row = await DB.prepare(
      `SELECT receipt, created_at, kind, index_slug, stage, case_no, email
         FROM bsi_apply WHERE receipt = ?1`
    ).bind(no).first();
  } catch {
    return fail('server_error', 500);
  }

  // 번호가 없을 때와 이메일이 다를 때의 응답을 같게 둔다 — 번호의 존재 여부가 새지 않도록
  if (!row || String(row.email || '').toLowerCase() !== email) return fail('not_found', 404);

  const stage = STAGE_LABEL[row.stage] ? row.stage : 'new';
  return json({
    ok: true,
    receipt: row.receipt,
    created_at: String(row.created_at || '').slice(0, 10),
    kind: KIND_LABEL[row.kind] || '신청',
    index: row.index_slug ? INDEX_LABEL[row.index_slug] || null : null,
    stage,
    stage_label: STAGE_LABEL[stage],
    stage_note: STAGE_NOTE[stage] || '',
    step: ORDER.indexOf(stage) + 1,       // 0 이면 종료된 건
    steps: ORDER.map((k) => ({ k, label: STAGE_LABEL[k] })),
    case_no: row.case_no || null,
  });
}
