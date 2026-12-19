/**
 * /api/admin/* — 관리자 API
 *
 *   POST /api/admin/login     { key }                     열쇠 확인 → 쿠키
 *   POST /api/admin/logout
 *   GET  /api/admin/data      ?stage=&grade=&q=           신청 목록 + 요약 + 계측
 *   POST /api/admin/apply     { id, stage?, note?, case_no?, grade? }
 *   POST /api/admin/report    { no, index_code, index_name, tier, engine, apply_id?, revoked? }
 *   GET  /api/admin/export                                신청 전체 CSV
 *
 * 열쇠(ADMIN_KEY)가 설정돼 있지 않으면 모든 경로가 닫힙니다.
 */
import {
  json, fail, clip, nowIso, kstDay, readBody, sameSite, hasDb, db,
  ADMIN_COOKIE, sameSecret, requireAdmin, STAGE_LABEL,
} from '../../lib/server.js';

const STAGES = Object.keys(STAGE_LABEL);

export async function onRequest(context) {
  const { request, env, params } = context;
  const route = (Array.isArray(params.route) ? params.route.join('/') : params.route || '').replace(/^\/+|\/+$/g, '');
  const method = request.method.toUpperCase();

  if (!env.ADMIN_KEY) return fail('not_configured', 503);

  /* 로그인 — 열쇠를 받아 쿠키로 바꾼다 */
  if (route === 'login' && method === 'POST') {
    if (!sameSite(request)) return fail('forbidden', 403);
    let body;
    try { body = await readBody(request); } catch { return fail('bad_request', 400); }
    const ok = await sameSecret(clip(body.key, 200), env.ADMIN_KEY);
    // 열쇠를 자동으로 돌려 맞추는 시도를 늦춘다
    if (!ok) { await new Promise((r) => setTimeout(r, 700)); return fail('unauthorized', 401); }
    return json({ ok: true }, 200, {
      'Set-Cookie': `${ADMIN_COOKIE}=${encodeURIComponent(env.ADMIN_KEY)}; Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict`,
    });
  }
  if (route === 'logout') {
    return json({ ok: true }, 200, { 'Set-Cookie': `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  }

  if (!(await requireAdmin(env, request))) return fail('unauthorized', 401);
  if (!hasDb(env)) return fail('not_configured', 503);
  const DB = await db(env);

  /* 목록 + 요약 */
  if (route === 'data' && method === 'GET') {
    const u = new URL(request.url);
    const stage = clip(u.searchParams.get('stage'), 20);
    const grade = clip(u.searchParams.get('grade'), 2);
    const q = clip(u.searchParams.get('q'), 60);
    const where = [], bind = [];
    if (STAGES.includes(stage)) { bind.push(stage); where.push(`stage = ?${bind.length}`); }
    if (['A', 'B', 'C'].includes(grade)) { bind.push(grade); where.push(`grade = ?${bind.length}`); }
    if (q) { bind.push(`%${q}%`); where.push(`(name LIKE ?${bind.length} OR address LIKE ?${bind.length} OR receipt LIKE ?${bind.length} OR phone LIKE ?${bind.length} OR email LIKE ?${bind.length} OR case_no LIKE ?${bind.length})`); }
    const sql = `SELECT * FROM bsi_apply ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                 ORDER BY CASE grade WHEN 'A' THEN 0 WHEN 'B' THEN 1 ELSE 2 END, created_at DESC LIMIT 300`;
    const list = await DB.prepare(sql).bind(...bind).all();

    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [byStage, byGrade, events, checks, recent] = await Promise.all([
      DB.prepare(`SELECT stage, COUNT(*) n FROM bsi_apply GROUP BY stage`).all(),
      DB.prepare(`SELECT grade, COUNT(*) n FROM bsi_apply WHERE created_at >= ?1 GROUP BY grade`).bind(since).all(),
      DB.prepare(`SELECT name, COUNT(*) n FROM bsi_event WHERE day >= ?1 GROUP BY name ORDER BY n DESC`).bind(kstDay(Date.now() - 30 * 864e5)).all(),
      DB.prepare(`SELECT COUNT(*) n, SUM(CASE WHEN email IS NOT NULL THEN 1 ELSE 0 END) leads FROM bsi_check WHERE created_at >= ?1`).bind(since).first(),
      DB.prepare(`SELECT day, COUNT(*) n FROM bsi_event WHERE day >= ?1 AND name = 'apply_submit' GROUP BY day ORDER BY day`).bind(kstDay(Date.now() - 30 * 864e5)).all(),
    ]);

    return json({
      ok: true,
      list: list.results || [],
      summary: {
        byStage: byStage.results || [],
        byGrade: byGrade.results || [],
        events: events.results || [],
        checks: checks || { n: 0, leads: 0 },
        submits: recent.results || [],
      },
    });
  }

  /* KPI — 방문·조회·전환을 한 화면에 모은다 */
  if (route === 'kpi' && method === 'GET') {
    const u = new URL(request.url);
    let days = parseInt(u.searchParams.get('days'), 10);
    if (![1, 7, 30, 90].includes(days)) days = 30;
    const from = kstDay(Date.now() - (days - 1) * 864e5);
    const prevFrom = kstDay(Date.now() - (days * 2 - 1) * 864e5);
    const prevTo = kstDay(Date.now() - days * 864e5);

    const [tot, prev, daily, pages, refs, devs, hours, steps, applies, byKind, byGrade, byStage, checks] = await Promise.all([
      // 기간 합계 — 방문(서로 다른 sid), 페이지뷰, 첫 방문
      DB.prepare(`SELECT COUNT(*) pv, COUNT(DISTINCT sid) visits, SUM(first) firsts FROM bsi_pv WHERE day >= ?1`).bind(from).first(),
      // 직전 같은 길이의 기간 — 늘었는지 줄었는지 보기 위해
      DB.prepare(`SELECT COUNT(*) pv, COUNT(DISTINCT sid) visits FROM bsi_pv WHERE day >= ?1 AND day <= ?2`).bind(prevFrom, prevTo).first(),
      DB.prepare(`SELECT day, COUNT(*) pv, COUNT(DISTINCT sid) visits FROM bsi_pv WHERE day >= ?1 GROUP BY day ORDER BY day`).bind(from).all(),
      DB.prepare(`SELECT path, COUNT(*) pv, COUNT(DISTINCT sid) visits FROM bsi_pv WHERE day >= ?1 GROUP BY path ORDER BY pv DESC LIMIT 25`).bind(from).all(),
      DB.prepare(`SELECT COALESCE(ref, '(직접)') src, COUNT(*) pv, COUNT(DISTINCT sid) visits FROM bsi_pv WHERE day >= ?1 GROUP BY src ORDER BY visits DESC LIMIT 20`).bind(from).all(),
      DB.prepare(`SELECT COALESCE(dev, '?') dev, COUNT(DISTINCT sid) visits FROM bsi_pv WHERE day >= ?1 GROUP BY dev`).bind(from).all(),
      DB.prepare(`SELECT hour, COUNT(*) pv FROM bsi_pv WHERE day >= ?1 GROUP BY hour ORDER BY hour`).bind(from).all(),
      // 단계는 사람 수로 센다 — 같은 사람이 여러 번 눌러도 한 번
      DB.prepare(`SELECT name, COUNT(DISTINCT sid) n, COUNT(*) raw FROM bsi_event WHERE day >= ?1 GROUP BY name`).bind(from).all(),
      DB.prepare(`SELECT COUNT(*) n FROM bsi_apply WHERE substr(created_at, 1, 10) >= ?1`).bind(from).first(),
      DB.prepare(`SELECT kind, COUNT(*) n FROM bsi_apply WHERE substr(created_at, 1, 10) >= ?1 GROUP BY kind`).bind(from).all(),
      DB.prepare(`SELECT grade, COUNT(*) n FROM bsi_apply WHERE substr(created_at, 1, 10) >= ?1 GROUP BY grade`).bind(from).all(),
      DB.prepare(`SELECT stage, COUNT(*) n FROM bsi_apply GROUP BY stage`).all(),
      DB.prepare(`SELECT COUNT(*) n, SUM(CASE WHEN email IS NOT NULL THEN 1 ELSE 0 END) leads FROM bsi_check WHERE substr(created_at, 1, 10) >= ?1`).bind(from).first(),
    ]);

    const ev = {};
    (steps.results || []).forEach((r) => { ev[r.name] = r.n; });

    return json({
      ok: true,
      days,
      from,
      total: {
        pv: (tot && tot.pv) || 0,
        visits: (tot && tot.visits) || 0,
        firsts: (tot && tot.firsts) || 0,
        prevPv: (prev && prev.pv) || 0,
        prevVisits: (prev && prev.visits) || 0,
        applies: (applies && applies.n) || 0,
        checks: (checks && checks.n) || 0,
        leads: (checks && checks.leads) || 0,
      },
      daily: daily.results || [],
      pages: pages.results || [],
      refs: refs.results || [],
      devs: devs.results || [],
      hours: hours.results || [],
      events: ev,
      byKind: byKind.results || [],
      byGrade: byGrade.results || [],
      byStage: byStage.results || [],
    });
  }

  /* 신청 수정 — 단계·메모·케이스번호·우선순위 */
  if (route === 'apply' && method === 'POST') {
    if (!sameSite(request)) return fail('forbidden', 403);
    let body;
    try { body = await readBody(request); } catch { return fail('bad_request', 400); }
    const id = parseInt(body.id, 10);
    if (!id) return fail('validation', 422, { fields: ['id'] });

    const sets = [], bind = [];
    if (body.stage !== undefined) {
      const st = clip(body.stage, 20);
      if (!STAGES.includes(st)) return fail('validation', 422, { fields: ['stage'] });
      bind.push(st); sets.push(`stage = ?${bind.length}`);
    }
    if (body.note !== undefined) { bind.push(clip(body.note, 4000)); sets.push(`admin_note = ?${bind.length}`); }
    if (body.grade !== undefined) {
      const g = clip(body.grade, 2).toUpperCase();
      if (!['A', 'B', 'C'].includes(g)) return fail('validation', 422, { fields: ['grade'] });
      bind.push(g); sets.push(`grade = ?${bind.length}`);
    }
    if (body.case_no !== undefined) {
      const c = clip(body.case_no, 20).toUpperCase();
      // 공실개발 표준 프로세스의 케이스번호 — GB-연도-순번
      if (c && !/^GB-\d{4}-\d{3,4}$/.test(c)) return fail('validation', 422, { fields: ['case_no'] });
      bind.push(c || null); sets.push(`case_no = ?${bind.length}`);
    }
    if (!sets.length) return fail('validation', 422);
    bind.push(id);
    await DB.prepare(`UPDATE bsi_apply SET ${sets.join(', ')} WHERE id = ?${bind.length}`).bind(...bind).run();
    const row = await DB.prepare(`SELECT * FROM bsi_apply WHERE id = ?1`).bind(id).first();
    return json({ ok: true, row });
  }

  /* 결과지 발행 대장 — /verify 가 조회하는 표 */
  if (route === 'report' && method === 'POST') {
    if (!sameSite(request)) return fail('forbidden', 403);
    let body;
    try { body = await readBody(request); } catch { return fail('bad_request', 400); }
    const no = clip(body.no, 32).toUpperCase();
    if (!/^BSI-[A-Z]{3,5}-\d{4}-\d{4}$/.test(no)) return fail('validation', 422, { fields: ['no'] });
    await DB.prepare(
      `INSERT INTO bsi_report (no, issued_at, index_code, index_name, tier, engine, apply_id, revoked, note)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)
       ON CONFLICT(no) DO UPDATE SET revoked = excluded.revoked, note = excluded.note`
    ).bind(no, clip(body.issued_at, 30) || nowIso(), clip(body.index_code, 20), clip(body.index_name, 60),
      clip(body.tier, 20), clip(body.engine, 30), parseInt(body.apply_id, 10) || null,
      body.revoked ? 1 : 0, clip(body.note, 300) || null).run();
    return json({ ok: true, no });
  }

  /* CSV 내려받기 */
  if (route === 'export' && method === 'GET') {
    const r = await DB.prepare(`SELECT created_at, receipt, kind, index_slug, tier, grade, score, stage, case_no,
      name, role, phone, email, address, floor_area, vacancy_months, goal, urgency, message FROM bsi_apply ORDER BY created_at DESC`).all();
    const cols = ['접수일시', '접수번호', '유형', '지수', '단계', '우선순위', '점수', '진행', '케이스번호',
      '이름', '구분', '연락처', '이메일', '대상 공간', '층·면적', '공실 기간', '목표', '시급함', '남긴 내용'];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...(r.results || []).map((x) => Object.values(x).map(cell).join(','))].join('\n');
    return new Response('﻿' + csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="bsi-apply-${kstDay()}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  /* IndexNow — 새 글·수정 사실을 검색엔진에 바로 알린다.
     빙·네이버·얀덱스 등이 공유하는 창구로, 한 번 보내면 참여 엔진에 함께 전달된다.
     보내는 것은 공개 주소 목록뿐이다. 사람이 관리자 화면에서 눌러야 실행된다. */
  if (route === 'indexnow' && method === 'POST') {
    if (!sameSite(request)) return fail('forbidden', 403);
    if (!(await requireAdmin(env, request))) return fail('unauthorized', 401);
    let body;
    try { body = await readBody(request); } catch { return fail('bad_request', 400); }
    const host = new URL(request.url).host;
    const origin = `https://${host}`;
    let urls = [];
    try {
      const sm = await fetch(`${origin}/sitemap.xml`, { cf: { cacheTtl: 0 } });
      const xml = await sm.text();
      urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    } catch (_) { return fail('sitemap_unreachable', 502); }
    if (!urls.length) return fail('sitemap_empty', 502);
    const key = (body && clip(body.key, 64)) || '';
    if (!/^[a-f0-9]{8,128}$/i.test(key)) return fail('bad_key', 400);
    // 열쇠 파일이 실제로 응답되는지 먼저 확인한다. 아니면 제출이 거절된다.
    try {
      const kf = await fetch(`${origin}/${key}.txt`);
      if (!kf.ok || (await kf.text()).trim() !== key) return fail('key_file_missing', 400);
    } catch (_) { return fail('key_file_missing', 400); }
    let status = 0, text = '';
    try {
      const r = await fetch('https://api.indexnow.org/IndexNow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host, key, keyLocation: `${origin}/${key}.txt`, urlList: urls.slice(0, 10000) }),
      });
      status = r.status;
      text = (await r.text()).slice(0, 300);
    } catch (_) { return fail('indexnow_unreachable', 502); }
    return json({ ok: status >= 200 && status < 300, status, count: urls.length, text });
  }

  return fail('not_found', 404);
}
