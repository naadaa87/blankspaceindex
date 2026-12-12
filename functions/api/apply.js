/**
 * POST /api/apply — 신청 접수 (전문가 진단 · 본 평가 · 현장 점검 · 상담)
 *
 * 순서: 저장 → 접수번호 발급 → 담당자 알림 → 접수 확인 메일.
 * 저장이 되면 메일이 실패해도 접수는 유지하고, 관리자 화면에 '메일 실패'로 남긴다.
 * client_key 가 같으면 같은 접수로 본다 (응답이 끊겨 다시 보내도 한 건).
 */
import {
  json, fail, clip, esc, isEmail, digits, nowIso, readBody, sameSite,
  hasDb, db, receiptNo, priority, mailConfigured, mailTo, sendMail, mailLayout, siteOrigin,
  KIND_LABEL, INDEX_LABEL, ROLE_LABEL, GOAL_LABEL, URGENCY_LABEL,
} from '../lib/server.js';

const KINDS = ['pro', 'smfi', 'onsite', 'consult', 'b2b'];
// 상담과 B2B 는 특정 호실이 아니라 상황을 먼저 듣는 자리라 주소를 요구하지 않는다
const NO_ADDRESS = ['consult', 'b2b'];

function shape(body) {
  const g = (k, n = 300) => clip(body[k], n);
  const fields = [];
  const kind = KINDS.includes(body.kind) ? body.kind : null;
  if (!kind) fields.push('kind');

  const reply_via = g('reply_via', 10) === 'phone' ? 'phone' : 'email';
  const d = {
    kind,
    index_slug: INDEX_LABEL[g('index_slug', 20)] ? g('index_slug', 20) : null,
    tier: ['standard', 'pro'].includes(g('tier', 10)) ? g('tier', 10) : null,
    name: g('name', 60),
    phone: g('phone', 40),
    email: g('email', 120),
    reply_via,
    role: ROLE_LABEL[g('role', 20)] ? g('role', 20) : null,
    address: g('address', 200),
    floor_area: g('floor_area', 80),
    vacancy_months: g('vacancy_months', 40),
    goal: GOAL_LABEL[g('goal', 20)] ? g('goal', 20) : null,
    urgency: URGENCY_LABEL[g('urgency', 20)] ? g('urgency', 20) : null,
    message: g('message', 3000),
    check_code: /^BSI-[A-Z0-9]{6}$/.test(g('check_code', 20)) ? g('check_code', 20) : null,
    marketing: g('marketing', 5) === 'yes' ? 1 : 0,
    source: g('source', 200),
    page: g('page', 300),
  };

  if (!d.name) fields.push('name');
  if (reply_via === 'email' ? !isEmail(d.email) : digits(d.phone).length < 9) fields.push(reply_via);
  if (d.email && !isEmail(d.email)) fields.push('email');
  if (d.phone && digits(d.phone).length < 9) fields.push('phone');
  if (g('agree', 5) !== 'yes') fields.push('agree');
  // 상담·B2B 를 뺀 갈래는 대상 공간이 있어야 검토가 시작된다
  if (kind && !NO_ADDRESS.includes(kind) && !d.address) fields.push('address');
  if (kind === 'pro' && !d.index_slug) fields.push('index_slug');
  if (!d.role) fields.push('role');

  return { d, fields: [...new Set(fields)] };
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return fail('forbidden', 403);
  let body;
  try { body = await readBody(request); } catch { return fail('bad_request', 400); }
  if (body.website) return json({ ok: true }); // 허니팟 — 자동 프로그램은 여기서 걸린다

  const { d, fields } = shape(body);
  if (fields.length) return fail('validation', 422, { fields });

  const ckey = /^[A-Za-z0-9_-]{12,64}$/.test(String(body.client_key || '')) ? String(body.client_key) : null;
  const { score, grade } = priority(d);
  const now = nowIso();
  const ua = clip(request.headers.get('User-Agent'), 200);

  if (!hasDb(env)) return fail('not_configured', 503);

  let id = null, receipt = null;
  try {
    const DB = await db(env);
    if (ckey) {
      const ex = await DB.prepare(`SELECT id, receipt FROM bsi_apply WHERE client_key = ?1`).bind(ckey).first();
      if (ex) return json({ ok: true, id: ex.id, receipt: ex.receipt, duplicate: true });
    }
    receipt = receiptNo(d.kind === 'b2b' ? 'P' : d.kind === 'consult' ? 'C' : 'A');
    const r = await DB.prepare(
      `INSERT INTO bsi_apply (created_at, receipt, kind, index_slug, tier, name, phone, email, reply_via, role, address,
        floor_area, vacancy_months, goal, urgency, message, score, grade, check_code, marketing, source, page, user_agent, client_key)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24)`
    ).bind(now, receipt, d.kind, d.index_slug, d.tier, d.name, d.phone, d.email, d.reply_via, d.role, d.address,
      d.floor_area, d.vacancy_months, d.goal, d.urgency, d.message, score, grade, d.check_code, d.marketing,
      d.source, d.page, ua, ckey).run();
    id = r.meta.last_row_id;
  } catch (e) {
    if (ckey && /UNIQUE/i.test(String(e && e.message))) {
      try {
        const ex = await (await db(env)).prepare(`SELECT id, receipt FROM bsi_apply WHERE client_key = ?1`).bind(ckey).first();
        if (ex) return json({ ok: true, id: ex.id, receipt: ex.receipt, duplicate: true });
      } catch (_) {}
    }
    console.error('apply save', e);
    return fail('save_failed', 500);
  }

  // 알림과 접수 확인
  let mailed = false, confirmed = false;
  if (mailConfigured(env)) {
    const to = mailTo(env);
    const rows = [
      ['신청 유형', KIND_LABEL[d.kind]],
      ['지수', d.index_slug ? INDEX_LABEL[d.index_slug] + (d.tier ? ` · ${d.tier === 'pro' ? 'Pro' : 'Standard'}` : '') : ''],
      ['우선순위', `${grade} (${score}/15)`],
      ['신청자', d.name + (d.role ? ` · ${ROLE_LABEL[d.role]}` : '')],
      ['대상 공간', d.address],
      ['층·면적', d.floor_area],
      ['공실 기간', d.vacancy_months],
      ['목표', GOAL_LABEL[d.goal] || ''],
      ['시급함', URGENCY_LABEL[d.urgency] || ''],
      ['회신 수단', d.reply_via === 'phone' ? '전화' : '이메일'],
      ['연락처', d.phone],
      ['이메일', d.email],
      ['무료 진단 결과', d.check_code || ''],
      ['유입', d.source],
      ['접수번호', receipt],
    ].filter((r) => r[1]);
    const table = `<table style="border-collapse:collapse">${rows.map(([k, v]) =>
      `<tr><td style="padding:6px 14px 6px 0;color:#64707A;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('')}</table>`;
    mailed = await sendMail(env, {
      to, replyTo: d.email || undefined,
      subject: `[BSI ${grade}] ${KINDS.includes(d.kind) ? KIND_LABEL[d.kind] : '신청'} · ${d.name} · ${d.address || '공간 미기재'}`,
      html: mailLayout(`새 신청 — ${KIND_LABEL[d.kind]}`,
        `${table}${d.message ? `<h2 style="margin:20px 0 6px;font-size:15px">남긴 내용</h2><pre style="white-space:pre-wrap;font:inherit;background:#F7F8F6;padding:12px;border-radius:8px;margin:0">${esc(d.message)}</pre>` : ''}
         <p style="margin-top:20px"><a href="${siteOrigin(env, request)}/admin/#/apply/${id}" style="display:inline-block;background:#0F6B63;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">관리자 화면에서 처리하기</a></p>`),
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n') + (d.message ? '\n\n남긴 내용:\n' + d.message : ''),
    });

    if (d.email) {
      // 표준 프로세스 S0 — 접수 확인은 즉시, 담당자 회신은 영업일 1일, 3영업일 안에 사전검토
      confirmed = await sendMail(env, {
        to: d.email, replyTo: to,
        subject: `[BLANK SPACE INDEX] ${KIND_LABEL[d.kind]} 신청을 접수했습니다`,
        html: mailLayout('신청을 접수했습니다',
          `<p>${esc(d.name)}님, BLANK SPACE INDEX입니다.</p>
           <p>${esc(KIND_LABEL[d.kind])} 신청을 접수했습니다. 담당자 회신은 <b>영업일 1일 안에</b> 드리고, 자료가 갖춰지면 <b>영업일 3일 안에</b> 1차 검토 방향을 회신드립니다. 추가로 필요한 자료가 있으면 그때 함께 안내드립니다.</p>
           <p style="background:#F7F8F6;padding:14px 16px;border-radius:8px;font-size:14px;margin:18px 0">
             접수번호 <b style="letter-spacing:.04em">${esc(receipt)}</b><br>
             ${d.address ? `대상 공간 ${esc(d.address)}` : ''}
           </p>
           <p style="color:#64707A;font-size:13px">접수번호만으로는 진행 내용을 열람할 수 없습니다. 문의하실 때 알려 주시면 빠르게 찾을 수 있습니다.</p>
           <p style="color:#64707A;font-size:13px">저희 진단은 공부(公簿)와 현장 확인을 근거로 한 참고 분석이며, 감정평가가 아닙니다. 확인하지 못한 항목은 결과지에 확인하지 못했다고 적습니다.</p>`),
        text: `${d.name}님, BLANK SPACE INDEX입니다.\n${KIND_LABEL[d.kind]} 신청을 접수했습니다.\n접수번호: ${receipt}`,
      });
    }
    if (mailed) { try { await (await db(env)).prepare(`UPDATE bsi_apply SET mailed = 1 WHERE id = ?1`).bind(id).run(); } catch (_) {} }
  }

  return json({ ok: true, id, receipt, grade, mailed, confirmed });
}

export const onRequestGet = () => fail('method_not_allowed', 405);
