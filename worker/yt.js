// EDARA — YouTube channel operating system (worker API).
// Honest by design: nothing here talks to YouTube. Numbers are entered by the owner
// from YouTube Studio; the API only stores, scores and reports on them.
import * as auth from './authw.js';
import * as aiw from './aiw.js';

// ---------- checklist definitions (his quality gates) ----------
export const GATES = {
  long: { pass: 90, items: [
    ['hook', 'مقدمة قوية من غير إطالة', 10, 'أول 15 ثانية بتدخل في الموضوع على طول'],
    ['len', 'المدة بين 5 و10 دقايق', 10, ''],
    ['true', 'المعلومة صحيحة ومصدرها معروف', 15, 'لو مفيش مصدر متحطش علامة'],
    ['story', 'السرد منظم وممتع', 10, ''],
    ['visual', 'الصور والمشاهد مطابقة للشرح', 10, ''],
    ['voice', 'تعليق صوتي طبيعي واحترافي', 10, ''],
    ['subs', 'ترجمة إنجليزية دقيقة', 5, 'لو الفيديو مش محتاجها سيبها فاضية'],
    ['end', 'الخاتمة بتوجه لفيديو تاني', 5, ''],
    ['title', 'العنوان مطابق للمحتوى ومش مضلل', 10, ''],
    ['thumb', 'الصورة المصغرة مطابقة للمحتوى', 5, ''],
    ['seo', 'وصف SEO + كلمات مفتاحية', 5, ''],
    ['cta', 'دعوة للاشتراك والتفاعل', 5, ''],
  ]},
  short: { pass: 80, items: [
    ['first2', 'جذب في أول ثانيتين', 20, ''],
    ['one', 'فكرة واحدة واضحة بس', 15, ''],
    ['len', 'مدة مناسبة للفكرة', 10, ''],
    ['edit', 'مونتاج سريع من غير تشويش', 10, ''],
    ['subs', 'ترجمة واضحة', 10, ''],
    ['end', 'نهاية بتشجع على المتابعة', 10, ''],
    ['link', 'مربوط بفيديو طويل', 10, ''],
    ['title', 'العنوان مطابق للمحتوى', 10, ''],
    ['dupe', 'مش مكرر من شورت قبله', 5, ''],
  ]},
};

// Rules that block publishing no matter what the score is.
export const BLOCKS = [
  ['unsure', 'فيها معلومة مش موثوقة أو مصدرها مجهول'],
  ['copied', 'محتوى منسوخ أو مكرر من حد تاني'],
  ['clickbait', 'عنوان مضلل مش بيوصف اللي في الفيديو'],
  ['thumbbait', 'صورة مصغرة مش مرتبطة بالمحتوى'],
  ['auto', 'فيديو آلي بلا قيمة تعليمية حقيقية'],
];

export const STATES = ['idea', 'script', 'voice', 'edit', 'thumb', 'check', 'scheduled', 'published'];
export const STATE_AR = { idea: 'فكرة', script: 'سيناريو', voice: 'صوت', edit: 'مونتاج', thumb: 'صورة مصغرة', check: 'مراجعة', scheduled: 'مجدول', published: 'منشور' };

export const TEMPLATES = {
  // what is actually running on his channels today
  current: {
    label: 'الجدول الشغال دلوقتي',
    long: { 2: ['20:00'], 5: ['20:00'] },
    short: { 0: ['13:00', '20:00'], 1: ['13:00', '20:00'], 2: ['13:00', '20:00'], 3: ['13:00', '20:00'], 4: ['13:00', '20:00'], 5: ['13:00', '20:00'], 6: ['13:00', '20:00'] },
  },
  // the schedule he sent in the master prompt on Dec 12
  master: {
    label: 'جدول البرومبت الجديد',
    long: { 6: ['19:00'], 1: ['19:00'], 4: ['19:00'] },
    short: { 0: ['19:00'], 2: ['19:00'], 3: ['13:00'], 5: ['19:00'] },
  },
};

let ready = false;
async function ensureTables(db) {
  if (ready) return;
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_channels (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, handle TEXT, kind TEXT DEFAULT 'mixed', lang TEXT DEFAULT 'ar', niche TEXT, schedule TEXT, tz TEXT DEFAULT 'Africa/Cairo', sort INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, channel_id INTEGER, title TEXT NOT NULL, kind TEXT DEFAULT 'long', hook TEXT, keywords TEXT, angle TEXT, why TEXT, status TEXT DEFAULT 'new', norm TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, used_at TEXT)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_videos (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, channel_id INTEGER, idea_id INTEGER, title TEXT, kind TEXT DEFAULT 'long', state TEXT DEFAULT 'idea', publish_at TEXT, description TEXT, keywords TEXT, thumb_idea TEXT, hook TEXT, scenes TEXT, cta TEXT, related TEXT, checklist TEXT, score INTEGER, gate_ok INTEGER, video_url TEXT, published_at TEXT, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_metrics (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, channel_id INTEGER, video_id INTEGER, day TEXT, views INTEGER DEFAULT 0, ctr REAL, avg_view_seconds REAL, retention REAL, subs INTEGER DEFAULT 0, likes INTEGER DEFAULT 0, comments INTEGER DEFAULT 0, traffic TEXT, kind TEXT DEFAULT 'long', note TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, channel_id INTEGER, week_start TEXT, body TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS yt_plan (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, channel_id INTEGER, week INTEGER, title TEXT, detail TEXT, metric TEXT, done INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  ready = true;
}

const J = (v, d) => { if (v == null || v === '') return d; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch (e) { return d; } };
const N = (v) => { const x = Number(String(v == null ? '' : v).replace(/[,\s٬]/g, '')); return Number.isFinite(x) ? x : 0; };
const norm = (s) => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function scoreOf(kind, checklist) {
  const gate = GATES[kind === 'short' ? 'short' : 'long'];
  const cl = checklist || {};
  const items = cl.items || {};
  const blocks = cl.blocks || {};
  let score = 0, total = 0;
  for (const [k, , w] of gate.items) { total += w; if (items[k]) score += w; }
  const blockedBy = BLOCKS.filter(([k]) => blocks[k]).map(([k, t]) => [k, t]);
  const pct = total ? Math.round((score / total) * 100) : 0;
  const ok = blockedBy.length === 0 && pct >= gate.pass;
  return { score: pct, gate_ok: ok ? 1 : 0, pass: gate.pass, blocked: blockedBy };
}

async function seedIfEmpty(db, userId) {
  const c = await db.get('SELECT COUNT(*) n FROM yt_channels WHERE user_id=?', userId);
  if (c && c.n) return;
  const a = await db.run('INSERT INTO yt_channels (user_id,name,handle,kind,lang,niche,schedule,sort) VALUES (?,?,?,?,?,?,?,?)',
    userId, 'الموسوعة — THE HUMAN ENCYCLOPEDIA', '', 'long', 'ar', 'محتوى معرفي طويل', JSON.stringify(TEMPLATES.current.long), 1);
  await db.run('INSERT INTO yt_channels (user_id,name,handle,kind,lang,niche,schedule,sort) VALUES (?,?,?,?,?,?,?,?)',
    userId, 'الإنجليزي — SpeakEnglishEasy', '', 'shorts', 'en', 'تعليم إنجليزي شورتس', JSON.stringify(TEMPLATES.current.short), 2);
  return a;
}

function weekStartOf(d) {
  const x = new Date(d + 'T00:00:00Z');
  const dow = x.getUTCDay(); // 0 Sun
  x.setUTCDate(x.getUTCDate() - ((dow + 1) % 7)); // week starts Saturday (Egypt)
  return x.toISOString().slice(0, 10);
}

function summarize(metrics, videos) {
  const sum = (k) => metrics.reduce((a, r) => a + N(r[k]), 0);
  const avg = (k) => { const rows = metrics.filter(r => r[k] != null && r[k] !== ''); return rows.length ? rows.reduce((a, r) => a + N(r[k]), 0) / rows.length : 0; };
  const byKind = (kind) => metrics.filter(r => (r.kind || 'long') === kind);
  const traffic = {};
  for (const r of metrics) { const t = J(r.traffic, {}); for (const k of Object.keys(t)) traffic[k] = (traffic[k] || 0) + N(t[k]); }
  const pub = videos.filter(v => v.state === 'published');
  return {
    rows: metrics.length,
    views: sum('views'), subs: sum('subs'), likes: sum('likes'), comments: sum('comments'),
    ctr: Math.round(avg('ctr') * 10) / 10,
    avg_view_seconds: Math.round(avg('avg_view_seconds')),
    retention: Math.round(avg('retention') * 10) / 10,
    long: { rows: byKind('long').length, views: byKind('long').reduce((a, r) => a + N(r.views), 0) },
    short: { rows: byKind('short').length, views: byKind('short').reduce((a, r) => a + N(r.views), 0) },
    traffic, published: pub.length,
  };
}

// ---------- request handler ----------
export async function handleYt(ctx) {
  const { db, env, user, path, method, url, readBody, json } = ctx;
  await ensureTables(db);
  if (!user) return json({ error: 'auth_required' }, 401);
  const uid = user.id;
  const body = method === 'POST' ? await readBody() : {};
  const q = (k, d) => (url.searchParams.get(k) || d || '');
  const mine = async (table, id) => (await db.get(`SELECT * FROM ${table} WHERE id=? AND user_id=?`, N(id), uid)) || null;

  const channels = async () => (await db.all('SELECT * FROM yt_channels WHERE user_id=? ORDER BY sort, id', uid));
  const chanId = async (v) => { const id = N(v); if (!id) return 0; const r = await db.get('SELECT id FROM yt_channels WHERE id=? AND user_id=?', id, uid); return r ? id : 0; };

  // ---------------- bootstrap ----------------
  if (path === '/api/yt/bootstrap' && method === 'GET') {
    await seedIfEmpty(db, uid);
    const chs = await channels();
    const active = await chanId(q('channel')) || (chs[0] && chs[0].id) || 0;
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const metrics = await db.all('SELECT * FROM yt_metrics WHERE user_id=? AND channel_id=? AND day>=? ORDER BY day DESC', uid, active, since);
    const videos = await db.all('SELECT * FROM yt_videos WHERE user_id=? AND channel_id=? ORDER BY COALESCE(publish_at, created_at) DESC LIMIT 300', uid, active);
    const ideas = await db.all(`SELECT COUNT(*) n FROM yt_ideas WHERE user_id=? AND channel_id=? AND status='new'`, uid, active);
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const upcoming = videos.filter(v => v.publish_at && v.publish_at.slice(0, 10) >= today && v.publish_at.slice(0, 10) <= soon && v.state !== 'published');
    const late = videos.filter(v => v.publish_at && v.publish_at.slice(0, 10) < today && v.state !== 'published');
    const ready = videos.filter(v => v.state === 'check' && v.gate_ok);
    let ai_enabled = false;
    try { ai_enabled = await aiw.aiEnabled(db, env); } catch (e) {}
    return json({
      channels: chs.map(c => ({ ...c, schedule: J(c.schedule, {}) })),
      active, ai_enabled,
      stats: summarize(metrics, videos),
      counts: {
        ideas_new: (ideas && ideas.n) || 0,
        in_production: videos.filter(v => v.state !== 'published').length,
        upcoming: upcoming.length,
        late: late.length,
        ready: ready.length,
        published: videos.filter(v => v.state === 'published').length,
      },
      upcoming: upcoming.slice(0, 8).map(v => ({ id: v.id, title: v.title, kind: v.kind, publish_at: v.publish_at, state: v.state })),
      late: late.slice(0, 8).map(v => ({ id: v.id, title: v.title, kind: v.kind, publish_at: v.publish_at, state: v.state })),
    });
  }

  // ---------------- channels ----------------
  if (path === '/api/yt/channel' && method === 'POST') {
    const name = String(body.name || '').trim().slice(0, 120);
    if (!name) return json({ error: 'name_required' }, 400);
    const sched = body.schedule && typeof body.schedule === 'object' ? JSON.stringify(body.schedule) : null;
    if (body.id) {
      const c = await mine('yt_channels', body.id);
      if (!c) return json({ error: 'not_found' }, 404);
      await db.run('UPDATE yt_channels SET name=?, handle=?, kind=?, lang=?, niche=?, tz=?, schedule=COALESCE(?,schedule) WHERE id=? AND user_id=?',
        name, String(body.handle || '').slice(0, 120), body.kind === 'shorts' ? 'shorts' : (body.kind === 'long' ? 'long' : 'mixed'),
        body.lang === 'en' ? 'en' : 'ar', String(body.niche || '').slice(0, 160), String(body.tz || 'Africa/Cairo'), sched, c.id, uid);
      return json({ ok: true, id: c.id });
    }
    const r = await db.run('INSERT INTO yt_channels (user_id,name,handle,kind,lang,niche,schedule,sort) VALUES (?,?,?,?,?,?,?,?)',
      uid, name, String(body.handle || ''), body.kind === 'shorts' ? 'shorts' : (body.kind === 'long' ? 'long' : 'mixed'),
      body.lang === 'en' ? 'en' : 'ar', String(body.niche || ''), sched || JSON.stringify({}), 9);
    return json({ ok: true, id: r.lastInsertRowid });
  }

  if (path === '/api/yt/channel/delete' && method === 'POST') {
    const c = await mine('yt_channels', body.id);
    if (!c) return json({ error: 'not_found' }, 404);
    const n = await db.get('SELECT COUNT(*) n FROM yt_videos WHERE channel_id=? AND user_id=?', c.id, uid);
    if (n && n.n > 0 && !body.confirm) return json({ error: 'has_videos', count: n.n }, 409);
    await db.run('DELETE FROM yt_channels WHERE id=? AND user_id=?', c.id, uid);
    return json({ ok: true });
  }

  if (path === '/api/yt/channel/template' && method === 'POST') {
    const c = await mine('yt_channels', body.id);
    if (!c) return json({ error: 'not_found' }, 404);
    const tpl = TEMPLATES[body.template] ? body.template : 'master';
    const useKind = body.useKind || (c.kind === 'shorts' ? 'short' : 'long');
    const map = TEMPLATES[tpl][useKind === 'short' ? 'short' : 'long'];
    await db.run('UPDATE yt_channels SET schedule=? WHERE id=? AND user_id=?', JSON.stringify(map), c.id, uid);
    return json({ ok: true, template: tpl, kind: useKind, schedule: map, label: TEMPLATES[tpl].label });
  }

  // ---------------- calendar ----------------
  if (path === '/api/yt/calendar' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const month = /^\d{4}-\d{2}$/.test(q('month')) ? q('month') : new Date().toISOString().slice(0, 7);
    const rows = await db.all(`SELECT id,title,kind,state,publish_at,score,gate_ok FROM yt_videos
      WHERE user_id=? AND channel_id=? AND publish_at IS NOT NULL AND substr(publish_at,1,7)=? ORDER BY publish_at`, uid, cid, month);
    const ch = await db.get('SELECT schedule,kind FROM yt_channels WHERE id=? AND user_id=?', cid, uid);
    return json({ month, videos: rows, schedule: J(ch && ch.schedule, {}), channel_kind: (ch && ch.kind) || 'mixed' });
  }

  // ---------------- videos ----------------
  if (path === '/api/yt/videos' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const rows = await db.all('SELECT * FROM yt_videos WHERE user_id=? AND channel_id=? ORDER BY updated_at DESC LIMIT 400', uid, cid);
    return json({ videos: rows.map(v => ({ ...v, scenes: J(v.scenes, []), checklist: J(v.checklist, { items: {}, blocks: {} }) })) });
  }

  if (path === '/api/yt/video' && method === 'POST') {
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const fields = {
      title: String(body.title || '').slice(0, 200),
      kind: body.kind === 'short' ? 'short' : 'long',
      publish_at: String(body.publish_at || '').slice(0, 19) || null,
      description: String(body.description || '').slice(0, 6000),
      keywords: String(body.keywords || '').slice(0, 600),
      thumb_idea: String(body.thumb_idea || '').slice(0, 1200),
      hook: String(body.hook || '').slice(0, 1500),
      cta: String(body.cta || '').slice(0, 800),
      related: String(body.related || '').slice(0, 800),
      notes: String(body.notes || '').slice(0, 2000),
    };
    const scenes = Array.isArray(body.scenes) ? JSON.stringify(body.scenes.slice(0, 30)) : null;
    if (body.id) {
      const v = await mine('yt_videos', body.id);
      if (!v) return json({ error: 'not_found' }, 404);
      await db.run(`UPDATE yt_videos SET title=?,kind=?,publish_at=?,description=?,keywords=?,thumb_idea=?,hook=?,cta=?,related=?,notes=?,scenes=COALESCE(?,scenes),updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?`,
        fields.title || v.title, fields.kind, fields.publish_at, fields.description, fields.keywords, fields.thumb_idea, fields.hook, fields.cta, fields.related, fields.notes, scenes, v.id, uid);
      if (body.state && STATES.includes(body.state)) await db.run('UPDATE yt_videos SET state=? WHERE id=? AND user_id=?', body.state, v.id, uid);
      return json({ ok: true, id: v.id });
    }
    if (!fields.title) return json({ error: 'title_required' }, 400);
    const r = await db.run(`INSERT INTO yt_videos (user_id,channel_id,idea_id,title,kind,state,publish_at,description,keywords,thumb_idea,hook,cta,related,notes,scenes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      uid, cid, N(body.idea_id) || null, fields.title, fields.kind, 'idea', fields.publish_at, fields.description, fields.keywords, fields.thumb_idea, fields.hook, fields.cta, fields.related, fields.notes, scenes || '[]');
    if (N(body.idea_id)) await db.run(`UPDATE yt_ideas SET status='planned' WHERE id=? AND user_id=?`, N(body.idea_id), uid);
    return json({ ok: true, id: r.lastInsertRowid });
  }

  if (path === '/api/yt/video/state' && method === 'POST') {
    const v = await mine('yt_videos', body.id);
    if (!v) return json({ error: 'not_found' }, 404);
    const st = String(body.state || '');
    if (!STATES.includes(st)) return json({ error: 'bad_state' }, 400);
    // The gate is enforced here, not only in the page: a video that fails the checklist
    // cannot be marked published, and nothing in this system can publish to YouTube anyway.
    if (st === 'published') {
      const g = scoreOf(v.kind, J(v.checklist, {}));
      if (!g.gate_ok) return json({ error: 'gate_failed', score: g.score, pass: g.pass, blocked: g.blocked }, 409);
    }
    await db.run(`UPDATE yt_videos SET state=?, updated_at=CURRENT_TIMESTAMP, published_at=CASE WHEN ?='published' THEN COALESCE(published_at, datetime('now')) ELSE published_at END, video_url=COALESCE(?,video_url) WHERE id=? AND user_id=?`,
      st, st, String(body.video_url || '') || null, v.id, uid);
    return json({ ok: true, state: st });
  }

  if (path === '/api/yt/video/delete' && method === 'POST') {
    const v = await mine('yt_videos', body.id);
    if (!v) return json({ error: 'not_found' }, 404);
    await db.run('DELETE FROM yt_videos WHERE id=? AND user_id=?', v.id, uid);
    await db.run('DELETE FROM yt_metrics WHERE video_id=? AND user_id=?', v.id, uid);
    return json({ ok: true });
  }

  if (path === '/api/yt/video/check' && method === 'POST') {
    const v = await mine('yt_videos', body.id);
    if (!v) return json({ error: 'not_found' }, 404);
    const cl = { items: {}, blocks: {}, notes: String(body.notes || '').slice(0, 2000), at: new Date().toISOString() };
    for (const [k] of GATES[v.kind === 'short' ? 'short' : 'long'].items) cl.items[k] = !!(body.items && body.items[k]);
    for (const [k] of BLOCKS) cl.blocks[k] = !!(body.blocks && body.blocks[k]);
    const g = scoreOf(v.kind, cl);
    await db.run('UPDATE yt_videos SET checklist=?, score=?, gate_ok=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?', JSON.stringify(cl), g.score, g.gate_ok, v.id, uid);
    return json({ ok: true, score: g.score, gate_ok: g.gate_ok, pass: g.pass, blocked: g.blocked });
  }

  // ---------------- idea bank ----------------
  if (path === '/api/yt/ideas' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const st = q('status');
    const rows = await db.all(`SELECT * FROM yt_ideas WHERE user_id=? AND channel_id=? ${st ? 'AND status=?' : ''} ORDER BY id DESC LIMIT 400`,
      ...(st ? [uid, cid, st] : [uid, cid]));
    return json({ ideas: rows });
  }

  if (path === '/api/yt/idea' && method === 'POST') {
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const title = String(body.title || '').trim().slice(0, 200);
    if (!title) return json({ error: 'title_required' }, 400);
    const nt = norm(title);
    const dup = await db.get('SELECT id,title FROM yt_ideas WHERE user_id=? AND channel_id=? AND norm=?', uid, cid, nt);
    if (dup) return json({ error: 'duplicate', id: dup.id, title: dup.title }, 409);
    const r = await db.run('INSERT INTO yt_ideas (user_id,channel_id,title,kind,hook,keywords,angle,why,norm) VALUES (?,?,?,?,?,?,?,?,?)',
      uid, cid, title, body.kind === 'short' ? 'short' : 'long', String(body.hook || '').slice(0, 800),
      String(body.keywords || '').slice(0, 300), String(body.angle || '').slice(0, 800), String(body.why || '').slice(0, 500), nt);
    return json({ ok: true, id: r.lastInsertRowid });
  }

  if (path === '/api/yt/idea/status' && method === 'POST') {
    const i = await mine('yt_ideas', body.id);
    if (!i) return json({ error: 'not_found' }, 404);
    const st = ['new', 'planned', 'used', 'dropped'].includes(body.status) ? body.status : 'new';
    await db.run(`UPDATE yt_ideas SET status=?, used_at=CASE WHEN ?='used' THEN datetime('now') ELSE used_at END WHERE id=? AND user_id=?`, st, st, i.id, uid);
    return json({ ok: true });
  }

  if (path === '/api/yt/idea/delete' && method === 'POST') {
    const i = await mine('yt_ideas', body.id);
    if (!i) return json({ error: 'not_found' }, 404);
    await db.run('DELETE FROM yt_ideas WHERE id=? AND user_id=?', i.id, uid);
    return json({ ok: true });
  }

  // AI suggestions, filtered against the bank so the same idea never comes twice.
  if (path === '/api/yt/ideas/ai' && method === 'POST') {
    if (auth.rateLimited(`ytai:${uid}`, 60000, 4)) return json({ error: 'rate_limited' }, 429);
    let enabled = false;
    try { enabled = await aiw.aiEnabled(db, env); } catch (e) {}
    if (!enabled) return json({ error: 'ai_disabled' }, 503);
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const ch = await db.get('SELECT * FROM yt_channels WHERE id=? AND user_id=?', cid, uid);
    const kind = body.kind === 'short' ? 'short' : (ch.kind === 'shorts' ? 'short' : 'long');
    const topic = String(body.topic || '').slice(0, 300);
    const want = Math.min(Math.max(N(body.count) || 6, 3), 10);
    const existing = await db.all('SELECT title FROM yt_ideas WHERE user_id=? AND channel_id=? ORDER BY id DESC LIMIT 300', uid, cid);
    const vids = await db.all('SELECT title FROM yt_videos WHERE user_id=? AND channel_id=? LIMIT 200', uid, cid);
    const have = existing.concat(vids).map(x => norm(x.title)).filter(Boolean);
    const cfg = await aiw.aiConfig(db, env);
    const sys = kind === 'short'
      ? 'أنت خبير YouTube Shorts تعليمي عربي. ترجع JSON فقط.'
      : 'أنت خبير محتوى تعليمي على YouTube بالعربي. ترجع JSON فقط.';
    const userMsg = `اقترح ${want} أفكار ${kind === 'short' ? 'شورتس (أقل من 60 ثانية)' : 'فيديوهات طويلة (5-10 دقائق)'} لقناة اسمها "${ch.name}" مجالها "${ch.niche || 'تعليمي'}"${topic ? ` وحول موضوع: ${topic}` : ''}.
قواعد: كل فكرة لها قيمة تعليمية حقيقية، مفيش تكرار، مفيش عناوين مضللة، ومفيش مواضيع فيها ادعاءات مش مثبتة.
ممنوع تقترح أي فكرة قريبة من دول: ${have.slice(0, 60).join(' | ') || 'لا شيء'}.
ارجع JSON بالشكل: {"ideas":[{"title":"...","hook":"أول ثانيتين/15 ثانية","angle":"الزاوية","keywords":"كلمات مفتاحية مفصولة بفاصلة"}]}`;
    let out;
    try { out = await aiw.chat(cfg, [{ role: 'system', content: sys }, { role: 'user', content: userMsg }], { maxTokens: 1400, plain: false }); }
    catch (e) { return json({ error: 'ai_error', detail: String(e.message || e).slice(0, 160) }, 502); }
    let list = [];
    try { const m = String(out || '').match(/\{[\s\S]*\}/); const p = JSON.parse(m ? m[0] : '{}'); list = Array.isArray(p.ideas) ? p.ideas : []; } catch (e) { list = []; }
    const kept = [];
    for (const it of list) {
      const title = String((it && it.title) || '').trim().slice(0, 200);
      if (!title) continue;
      const nt = norm(title);
      if (!nt) continue;
      if (have.some(h => h === nt || (h.length > 12 && nt.length > 12 && (h.includes(nt) || nt.includes(h))))) continue;
      have.push(nt);
      const r = await db.run('INSERT INTO yt_ideas (user_id,channel_id,title,kind,hook,keywords,angle,why,norm,status) VALUES (?,?,?,?,?,?,?,?,?,?)',
        uid, cid, title, kind, String(it.hook || '').slice(0, 800), String(it.keywords || '').slice(0, 300), String(it.angle || '').slice(0, 800), 'مقترح من الذكاء الاصطناعي — راجعه قبل الاستخدام', nt, 'new');
      kept.push({ id: r.lastInsertRowid, title, hook: it.hook || '', angle: it.angle || '', keywords: it.keywords || '' });
    }
    return json({ ok: true, added: kept.length, skipped: list.length - kept.length, ideas: kept });
  }

  if (path === '/api/yt/idea/to-video' && method === 'POST') {
    const i = await mine('yt_ideas', body.id);
    if (!i) return json({ error: 'not_found' }, 404);
    const r = await db.run('INSERT INTO yt_videos (user_id,channel_id,idea_id,title,kind,state,publish_at,hook,keywords,scenes) VALUES (?,?,?,?,?,?,?,?,?,?)',
      uid, i.channel_id, i.id, i.title, i.kind, 'idea', String(body.publish_at || '').slice(0, 19) || null, i.hook || '', i.keywords || '', '[]');
    await db.run(`UPDATE yt_ideas SET status='planned' WHERE id=? AND user_id=?`, i.id, uid);
    return json({ ok: true, id: r.lastInsertRowid });
  }

  // ---------------- metrics (typed in from YouTube Studio) ----------------
  if (path === '/api/yt/metrics' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const days = Math.min(Math.max(N(q('days')) || 90, 7), 400);
    const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const rows = await db.all(`SELECT m.*, v.title AS video_title FROM yt_metrics m LEFT JOIN yt_videos v ON v.id=m.video_id
      WHERE m.user_id=? AND m.channel_id=? AND m.day>=? ORDER BY m.day DESC, m.id DESC LIMIT 600`, uid, cid, since);
    return json({ metrics: rows.map(r => ({ ...r, traffic: J(r.traffic, {}) })), summary: summarize(rows, []), days });
  }

  if (path === '/api/yt/metrics' && method === 'POST') {
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const day = /^\d{4}-\d{2}-\d{2}$/.test(body.day || '') ? body.day : new Date().toISOString().slice(0, 10);
    const vals = [
      N(body.views), body.ctr === '' || body.ctr == null ? null : N(body.ctr),
      body.avg_view_seconds === '' || body.avg_view_seconds == null ? null : N(body.avg_view_seconds),
      body.retention === '' || body.retention == null ? null : N(body.retention),
      N(body.subs), N(body.likes), N(body.comments),
      JSON.stringify(body.traffic && typeof body.traffic === 'object' ? body.traffic : {}),
      body.kind === 'short' ? 'short' : 'long',
      String(body.note || '').slice(0, 500),
      N(body.video_id) || null,
    ];
    if (body.id) {
      const r0 = await mine('yt_metrics', body.id);
      if (!r0) return json({ error: 'not_found' }, 404);
      await db.run('UPDATE yt_metrics SET day=?,views=?,ctr=?,avg_view_seconds=?,retention=?,subs=?,likes=?,comments=?,traffic=?,kind=?,note=?,video_id=? WHERE id=? AND user_id=?',
        day, ...vals, r0.id, uid);
      return json({ ok: true, id: r0.id });
    }
    const r = await db.run('INSERT INTO yt_metrics (user_id,channel_id,day,views,ctr,avg_view_seconds,retention,subs,likes,comments,traffic,kind,note,video_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      uid, cid, day, ...vals);
    return json({ ok: true, id: r.lastInsertRowid });
  }

  if (path === '/api/yt/metrics/delete' && method === 'POST') {
    const r0 = await mine('yt_metrics', body.id);
    if (!r0) return json({ error: 'not_found' }, 404);
    await db.run('DELETE FROM yt_metrics WHERE id=? AND user_id=?', r0.id, uid);
    return json({ ok: true });
  }

  // ---------------- weekly report ----------------
  const buildReport = async (cid, weekStart) => {
    const ch = await db.get('SELECT * FROM yt_channels WHERE id=? AND user_id=?', cid, uid);
    const base = /^\d{4}-\d{2}-\d{2}$/.test(String(weekStart || '')) ? String(weekStart) : new Date().toISOString().slice(0, 10);
    const ws = weekStartOf(base);
    const we = new Date(new Date(ws + 'T00:00:00Z').getTime() + 6 * 86400000).toISOString().slice(0, 10);
    const rows = await db.all('SELECT * FROM yt_metrics WHERE user_id=? AND channel_id=? AND day>=? AND day<=? ORDER BY day', uid, cid, ws, we);
    const vids = await db.all('SELECT * FROM yt_videos WHERE user_id=? AND channel_id=? ORDER BY COALESCE(publish_at,created_at)', uid, cid);
    const publishedThisWeek = vids.filter(v => v.state === 'published' && v.published_at && v.published_at.slice(0, 10) >= ws && v.published_at.slice(0, 10) <= we);
    const nextWeek = vids.filter(v => v.state !== 'published' && v.publish_at && v.publish_at.slice(0, 10) > we && v.publish_at.slice(0, 10) <= new Date(new Date(we + 'T00:00:00Z').getTime() + 7 * 86400000).toISOString().slice(0, 10));
    const late = vids.filter(v => v.state !== 'published' && v.publish_at && v.publish_at.slice(0, 10) < new Date().toISOString().slice(0, 10));
    const s = summarize(rows, vids);
    const ideas = await db.get(`SELECT COUNT(*) n FROM yt_ideas WHERE user_id=? AND channel_id=? AND status='new'`, uid, cid);
    const L = [];
    L.push(`# تقرير الأسبوع ${ws} إلى ${we} — ${ch ? ch.name : ''}`);
    L.push('');
    L.push('> الأرقام دي من اللي انت كتبته بنفسك من YouTube Studio. المنظومة مش مربوطة بـ YouTube API، فالتقرير بيعكس اللي اتسجل بس.');
    L.push('');
    L.push('## الأرقام');
    L.push(`- مشاهدات: ${s.views}`);
    L.push(`- مشتركين جدد: ${s.subs}`);
    L.push(`- CTR (متوسط): ${rows.length ? s.ctr + '%' : 'مش مسجل'}`);
    L.push(`- متوسط مدة المشاهدة: ${rows.length ? s.avg_view_seconds + ' ثانية' : 'مش مسجل'}`);
    L.push(`- الاحتفاظ بالجمهور (متوسط): ${rows.length ? s.retention + '%' : 'مش مسجل'}`);
    L.push(`- شورتس: ${s.short.views} مشاهدة من ${s.short.rows} تسجيل · طويل: ${s.long.views} مشاهدة من ${s.long.rows} تسجيل`);
    const tr = Object.entries(s.traffic).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (tr.length) L.push(`- مصادر الزيارات: ${tr.map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    L.push('');
    L.push('## الإنتاج');
    L.push(`- اتنشر الأسبوع ده: ${publishedThisWeek.length}${publishedThisWeek.length ? ' — ' + publishedThisWeek.map(v => v.title).join(' / ') : ''}`);
    L.push(`- مجدول الأسبوع الجاي: ${nextWeek.length}`);
    L.push(`- متأخر عن موعده: ${late.length}${late.length ? ' — ' + late.slice(0, 5).map(v => v.title).join(' / ') : ''}`);
    L.push(`- أفكار جديدة في البنك: ${(ideas && ideas.n) || 0}`);
    L.push('');
    L.push('## التشخيص');
    const diag = [];
    if (!rows.length) diag.push('مفيش أرقام مسجلة الأسبوع ده، فمفيش تشخيص حقيقي. سجّل أرقام الأسبوع من YouTube Studio الأول.');
    if (rows.length) {
      if (s.ctr && s.ctr < 4) diag.push(`CTR ${s.ctr}% أقل من 4%: المشكلة في العنوان أو الصورة المصغرة، مش في المحتوى نفسه. جرّب صورة أوضح ووش أو رقم في العنوان.`);
      else if (s.ctr >= 6) diag.push(`CTR ${s.ctr}% رقم كويس: الصور والعناوين شغالة، ركّز على جودة أول 30 ثانية.`);
      if (s.retention && s.retention < 40) diag.push(`الاحتفاظ ${s.retention}% ضعيف: راجع أول 15 ثانية، والناس بتسيب عند أنهي دقيقة بالظبط.`);
      if (s.views > 0) { const per1k = (s.subs / s.views) * 1000; diag.push(`مشتركين لكل 1000 مشاهدة: ${per1k.toFixed(1)}. لو أقل من 5، ضيف دعوة اشتراك واضحة في الفيديو نفسه.`); }
      if (s.short.views && s.long.views && s.short.views > s.long.views * 5) diag.push('الشورتس بتجيب مشاهدات أكتر بكتير من الطويل. استخدمها كباب لدخول الناس للفيديوهات الطويلة بلينك واضح.');
    }
    if (late.length) diag.push(`عندك ${late.length} فيديو فات موعده ومش منشور. يا تتشال من التقويم يا تتحرك — التقويم اللي مش بيتنفذ بيبقى ديكور.`);
    if (!(ideas && ideas.n)) diag.push('بنك الأفكار فاضي: ولّد 6 أفكار الأسبوع ده عشان الإنتاج ميوقفش.');
    if (!diag.length) diag.push('مفيش مشكلة واضحة في الأرقام. كمّل بنفس الإيقاع وراقب الـ CTR.');
    for (const d of diag) L.push('- ' + d);
    L.push('');
    L.push('## خطة الأسبوع الجاي');
    const acts = [];
    if (nextWeek.length < 3) acts.push('اقفل تقويم الأسبوع الجاي: 3 فيديوهات على الأقل قبل يوم الاتنين.');
    if (s.ctr && s.ctr < 4) acts.push('اعمل صورتين مصغرتين لكل فيديو واختار الأوضح، مش الأزحم.');
    if (s.retention && s.retention < 40) acts.push('اقطع أول 5 ثواني من كل فيديو شغال — لو الفيديو بيبدأ كويس من غيرها تبقى دي المشكلة.');
    acts.push('سجّل أرقام الأسبوع يوم السبت الصبح قبل أي شغل، عشان التقرير يطلع حقيقي.');
    for (const a of acts) L.push('- ' + a);
    return { week_start: ws, week_end: we, body: L.join('\n') };
  };

  if (path === '/api/yt/report/generate' && method === 'POST') {
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const r = await buildReport(cid, String(body.week_start || '').slice(0, 10));
    await db.run('INSERT INTO yt_reports (user_id,channel_id,week_start,body) VALUES (?,?,?,?)', uid, cid, r.week_start, r.body);
    return json({ ok: true, ...r });
  }

  if (path === '/api/yt/report' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const ws = String(q('week_start', '')).slice(0, 10);
    if (ws) { const r = await buildReport(cid, ws); return json(r); }
    const rows = await db.all('SELECT id,week_start,body,created_at FROM yt_reports WHERE user_id=? AND channel_id=? ORDER BY id DESC LIMIT 20', uid, cid);
    return json({ reports: rows });
  }

  // ---------------- 90-day plan ----------------
  if (path === '/api/yt/plan' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const rows = await db.all('SELECT * FROM yt_plan WHERE user_id=? AND channel_id=? ORDER BY week, id', uid, cid);
    return json({ plan: rows });
  }

  if (path === '/api/yt/plan/seed' && method === 'POST') {
    const cid = await chanId(body.channel_id);
    if (!cid) return json({ error: 'channel_required' }, 400);
    const ch = await db.get('SELECT * FROM yt_channels WHERE id=? AND user_id=?', cid, uid);
    const short = ch && ch.kind === 'shorts';
    const W = short ? [
      [1, 'تثبيت الأساس', 'اكتب وصف القناة والبانر، وحدد شكل ثابت للشورت (مقاس، خط، ألوان).', '5 شورتس جاهزة'],
      [2, 'إيقاع ثابت', 'انشر 4 شورتس في مواعيد التقويم بالظبط، من غير ما تفوّت يوم.', '4 منشور'],
      [3, 'أول ثانيتين', 'جرّب 4 افتتاحيات مختلفة وسجّل أنهي واحدة الناس كملت بعدها.', 'CTR و احتفاظ مسجلين'],
      [4, 'الربط بالطويل', 'كل شورت يوجّه لفيديو طويل واحد، واللينك في أول تعليق.', '4 روابط'],
      [5, 'تحليل أول شهر', 'اقرا التقرير الأسبوعي واعرف أفضل موضوع اشتغل.', 'تقرير + قرار'],
      [6, 'السلسلة', 'اعمل سلسلة من 5 شورتس بنفس الثيمة بدل مواضيع متفرقة.', 'سلسلة كاملة'],
      [7, 'العنوان والغلاف', 'جرّب صيغة عنوان جديدة (سؤال / رقم / خطأ شائع) وقارن.', 'CTR أعلى من الشهر اللي فات'],
      [8, 'إعادة الاستخدام', 'حوّل أفضل شورت لفيديو طويل، وأفضل فيديو طويل لـ3 شورتس.', '3 شورتس جديدة'],
      [9, 'المجتمع', 'رد على كل تعليق أسبوع كامل، واسأل سؤال في نهاية كل شورت.', 'تعليقات مضاعفة'],
      [10, 'الترجمة', 'تأكد إن الترجمة الإنجليزية مظبوطة على كل شورت.', 'كل الشورتس مترجمة'],
      [11, 'شروط الشراكة', 'راجع أرقامك مقابل 1000 مشترك و10 مليون مشاهدة شورتس في 90 يوم.', 'لوحة أرقام محدثة'],
      [12, 'الدفعة الأخيرة', 'ضاعف اللي شغال، ووقّف اللي مش شغال. مفيش تجارب جديدة.', 'أفضل 5 شورتس'],
      [13, 'قرار الشهر الرابع', 'قيّم: نكمل بنفس الشكل، نغيّر الموضوع، ولا نزود قناة تانية؟', 'قرار مكتوب'],
    ] : [
      [1, 'تثبيت الأساس', 'هوية القناة: بانر، وصف، ولينك واحد واضح. وحدد 3 مواضيع أساسية.', 'كل حاجة متظبطة'],
      [2, 'إيقاع ثابت', '3 فيديوهات في مواعيد التقويم. الجودة أقل أهمية من إنك متفوّتش.', '3 منشور'],
      [3, 'أول 15 ثانية', 'أعد كتابة الافتتاحية لكل فيديو: مفيش مقدمات ولا ترحيب.', 'احتفاظ أعلى'],
      [4, 'الصورة المصغرة', 'اعمل صورتين لكل فيديو واختار الأوضح على الموبايل.', 'CTR مسجل'],
      [5, 'SEO', 'عنوان + وصف + كلمات مفتاحية لكل فيديو قبل النشر، مش بعده.', 'كل الفيديوهات مظبوطة'],
      [6, 'تحليل أول شهر', 'اقرا التقرير: أنهي موضوع جاب مشاهدات، وأنهي واحد مات.', 'قرار موضوعات'],
      [7, 'السلاسل', 'ابدأ سلسلة من 3 فيديوهات مترابطة بدل مواضيع متفرقة.', 'سلسلة كاملة'],
      [8, 'الفيديو الطويل', 'جرّب فيديو 10 دقايق لو الموضوع يستاهل، وقارن الاحتفاظ.', 'فيديو واحد طويل'],
      [9, 'الشورتس كباب', 'اعمل 3 شورتس من أقوى فيديو طويل، وكل واحد يوجّه له.', '3 شورتس'],
      [10, 'الاشتراك', 'دعوة اشتراك واضحة في مكانين: بدري وفي النهاية.', 'مشتركين/1000 مشاهدة'],
      [11, 'المجتمع', 'رد على كل تعليق، واعمل منشور مجتمع يسأل الناس عايزين إيه.', 'تفاعل أعلى'],
      [12, 'شروط الشراكة', 'راجع أرقامك مقابل 1000 مشترك و4000 ساعة مشاهدة.', 'لوحة أرقام محدثة'],
      [13, 'قرار الشهر الرابع', 'قيّم النتائج وحدد: نكمل، نغيّر الموضوع، ولا نفتح قناة تانية؟', 'قرار مكتوب'],
    ];
    await db.run('DELETE FROM yt_plan WHERE user_id=? AND channel_id=?', uid, cid);
    for (const [w, t, d, m] of W) await db.run('INSERT INTO yt_plan (user_id,channel_id,week,title,detail,metric) VALUES (?,?,?,?,?,?)', uid, cid, w, t, d, m);
    return json({ ok: true, weeks: W.length });
  }

  if (path === '/api/yt/plan/toggle' && method === 'POST') {
    const r0 = await db.get('SELECT * FROM yt_plan WHERE id=? AND user_id=?', N(body.id), uid);
    if (!r0) return json({ error: 'not_found' }, 404);
    await db.run('UPDATE yt_plan SET done=? WHERE id=? AND user_id=?', body.done ? 1 : 0, r0.id, uid);
    return json({ ok: true });
  }

  // ---------------- backup ----------------
  if (path === '/api/yt/export' && method === 'GET') {
    const cid = await chanId(q('channel'));
    const out = {
      exported_at: new Date().toISOString(),
      channel: await db.get('SELECT * FROM yt_channels WHERE id=? AND user_id=?', cid, uid),
      ideas: await db.all('SELECT * FROM yt_ideas WHERE user_id=? AND channel_id=?', uid, cid),
      videos: await db.all('SELECT * FROM yt_videos WHERE user_id=? AND channel_id=?', uid, cid),
      metrics: await db.all('SELECT * FROM yt_metrics WHERE user_id=? AND channel_id=?', uid, cid),
      plan: await db.all('SELECT * FROM yt_plan WHERE user_id=? AND channel_id=?', uid, cid),
    };
    return json(out);
  }

  return json({ error: 'not_found' }, 404);
}
