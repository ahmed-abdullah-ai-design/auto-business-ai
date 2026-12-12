// Real tests for the YouTube channel OS API, run against SQLite through a D1-shaped adapter.
import { DatabaseSync } from 'node:sqlite';
import { handleYt, GATES } from '../worker/yt.js';

const d1 = new DatabaseSync(':memory:');
d1.exec(`CREATE TABLE IF NOT EXISTS admin_settings (key TEXT PRIMARY KEY, value TEXT)`);
const db = {
  run: async (sql, ...a) => { const r = d1.prepare(sql).run(...a.map(x => x === undefined ? null : x)); return { changes: r.changes, lastInsertRowid: Number(r.lastInsertRowid) }; },
  get: async (sql, ...a) => d1.prepare(sql).get(...a.map(x => x === undefined ? null : x)) || null,
  all: async (sql, ...a) => d1.prepare(sql).all(...a.map(x => x === undefined ? null : x)),
  exec: async (sql) => d1.exec(sql),
};
const env = {};
const user = { id: 1, role: 'admin' };
let fails = 0, passes = 0;
function ok(cond, label) { if (cond) { passes++; console.log('  ok  ' + label); } else { fails++; console.log('  FAIL ' + label); } }

function ctx(path, method = 'GET', { body = {}, query = '' } = {}) {
  return { db, env, user, path, method, url: new URL('https://x/api' + path + query), readBody: async () => body, json: (d, s = 200) => ({ d, s }) };
}
const call = async (p, m, o) => { const r = await handleYt(ctx(p, m, o)); return r; };
const data = (r) => r.d;

console.log('\n== bootstrap seeds two channels with their live schedules');
let r = await call('/api/yt/bootstrap', 'GET');
let b = data(r);
ok(r.s === 200, 'bootstrap 200');
ok(b.channels.length === 2, 'two channels seeded: ' + b.channels.map(c => c.name).join(' | '));
const chLong = b.channels[0], chShort = b.channels[1];
ok(JSON.stringify(chLong.schedule) === '{"2":["20:00"],"5":["20:00"]}', 'long channel keeps Tue/Fri 20:00');
ok(Object.keys(chShort.schedule).length === 7, 'short channel keeps daily slots');
ok(b.ai_enabled === false, 'AI reported as not configured, not faked');

console.log('\n== schedule templates stay per channel and never silently overwrite');
r = await call('/api/yt/channel/template', 'POST', { body: { id: chLong.id, template: 'master' } });
ok(r.s === 200 && JSON.stringify(data(r).schedule) === '{"1":["19:00"],"4":["19:00"],"6":["19:00"]}', 'master template applied on demand only');
b = data(await call('/api/yt/bootstrap', 'GET', { query: '?channel=' + chShort.id }));
ok(Object.keys(b.channels[1].schedule).length === 7, 'the other channel schedule untouched');

console.log('\n== idea bank refuses duplicates');
await call('/api/yt/channel/template', 'POST', { body: { id: chLong.id, template: 'current' } });
r = await call('/api/yt/idea', 'POST', { body: { channel_id: chLong.id, title: 'أخطاء شائعة في الإنجليزي', kind: 'long' } });
ok(r.s === 200, 'idea created');
r = await call('/api/yt/idea', 'POST', { body: { channel_id: chLong.id, title: 'اخطاء شائعه فى الانجليزي' } });
ok(r.s === 409 && data(r).error === 'duplicate', 'same idea with different spelling rejected');
r = await call('/api/yt/ideas', 'GET', { query: '?channel=' + chLong.id });
ok(data(r).ideas.length === 1, 'bank still holds one idea');

console.log('\n== production gate blocks publishing');
r = await call('/api/yt/video', 'POST', { body: { channel_id: chLong.id, title: 'فيديو تجربة', kind: 'long', publish_at: '2026-12-14T19:00' } });
const vid = data(r).id;
ok(r.s === 200 && vid > 0, 'video created');
r = await call('/api/yt/video/state', 'POST', { body: { id: vid, state: 'published' } });
ok(r.s === 409 && data(r).error === 'gate_failed', 'publishing refused with no checklist');
const items = {}; for (const [k] of GATES.long.items) items[k] = true;
r = await call('/api/yt/video/check', 'POST', { body: { id: vid, items, blocks: {} } });
ok(data(r).score === 100 && data(r).gate_ok === 1, 'full checklist scores 100 and passes');
r = await call('/api/yt/video/state', 'POST', { body: { id: vid, state: 'published' } });
ok(r.s === 200, 'publishing allowed after the gate passes');
r = await call('/api/yt/video', 'POST', { body: { channel_id: chLong.id, title: 'فيديو تاني', kind: 'long' } });
const vid2 = data(r).id;
const some = {}; GATES.long.items.slice(0, 6).forEach(([k]) => some[k] = true);
r = await call('/api/yt/video/check', 'POST', { body: { id: vid2, items: some, blocks: {} } });
ok(data(r).gate_ok === 0, 'partial checklist scores ' + data(r).score + ' and fails the 90 gate');
r = await call('/api/yt/video/check', 'POST', { body: { id: vid2, items: some, blocks: { clickbait: true } } });
ok(data(r).gate_ok === 0 && data(r).blocked.length === 1, 'a block rule blocks even a high score');
r = await call('/api/yt/video/state', 'POST', { body: { id: vid2, state: 'published' } });
ok(r.s === 409, 'blocked video cannot be published');

console.log('\n== shorts use their own 80 gate');
r = await call('/api/yt/video', 'POST', { body: { channel_id: chShort.id, title: 'شورت تجربة', kind: 'short' } });
const sh = data(r).id;
const sitems = {}; GATES.short.items.forEach(([k], i) => { if (i < 8) sitems[k] = true; });
r = await call('/api/yt/video/check', 'POST', { body: { id: sh, items: sitems, blocks: {} } });
ok(data(r).score === 95 && data(r).gate_ok === 1, 'short at 95 passes the 80 gate');
const sitems2 = {}; GATES.short.items.forEach(([k], i) => { if (i < 5) sitems2[k] = true; });
r = await call('/api/yt/video/check', 'POST', { body: { id: sh, items: sitems2, blocks: {} } });
ok(data(r).gate_ok === 0, 'short below 80 fails (' + data(r).score + ')');

console.log('\n== metrics and weekly report');
r = await call('/api/yt/metrics', 'POST', { body: { channel_id: chLong.id, day: '2026-12-12', views: 1200, ctr: 3.2, avg_view_seconds: 95, retention: 34, subs: 12, kind: 'long', traffic: { Search: 500, Suggested: 400 } } });
ok(r.s === 200, 'metric saved');
r = await call('/api/yt/metrics', 'POST', { body: { channel_id: chLong.id, day: '2026-12-12', views: 4000, ctr: 5.1, avg_view_seconds: 40, retention: 55, subs: 30, kind: 'short' } });
r = await call('/api/yt/metrics', 'GET', { query: '?channel=' + chLong.id + '&days=90' });
const ms = data(r);
ok(ms.metrics.length === 2 && ms.summary.views === 5200, 'summary adds up: ' + ms.summary.views);
ok(ms.summary.short.views === 4000 && ms.summary.long.views === 1200, 'shorts vs long split correctly');
r = await call('/api/yt/report/generate', 'POST', { body: { channel_id: chLong.id, week_start: '2026-12-12' } });
const rep = data(r);
ok(r.s === 200 && rep.body.includes('5200'), 'report carries the real totals');
ok(rep.body.includes('CTR (متوسط): 4.2%'), 'report prints the averaged CTR across both rows');
ok(rep.body.includes('مش مربوطة'), 'report states plainly it is not connected to YouTube');
ok(rep.week_start === '2026-12-12', 'week start kept: ' + rep.week_start);
await call('/api/yt/metrics/delete', 'POST', { body: { id: (await call('/api/yt/metrics', 'GET', { query: '?channel=' + chLong.id + '&days=90' })).d.metrics.find(m => m.kind === 'short').id } });
r = await call('/api/yt/report/generate', 'POST', { body: { channel_id: chLong.id, week_start: '2026-12-12' } });
ok(data(r).body.includes('أقل من 4%'), 'a genuinely low CTR gets the diagnosis line');

console.log('\n== report with no week given (the UI sends none)');
r = await call('/api/yt/report/generate', 'POST', { body: { channel_id: chLong.id } });
ok(r.s === 200 && /^\d{4}-\d{2}-\d{2}$/.test(data(r).week_start), 'report defaults to the current week instead of crashing: ' + data(r).week_start);

console.log('\n== 90-day plan');
r = await call('/api/yt/plan/seed', 'POST', { body: { channel_id: chLong.id } });
ok(data(r).weeks === 13, '13 weeks seeded for a long-video channel');
r = await call('/api/yt/plan', 'GET', { query: '?channel=' + chLong.id });
const plan = data(r).plan;
ok(plan.length === 13, 'plan readable');
r = await call('/api/yt/plan/toggle', 'POST', { body: { id: plan[0].id, done: true } });
r = await call('/api/yt/plan', 'GET', { query: '?channel=' + chLong.id });
ok(data(r).plan[0].done === 1, 'week 1 ticks off');

console.log('\n== ownership is enforced');
const other = { id: 99, role: 'user' };
r = await handleYt({ db, env, user: other, path: '/api/yt/video/state', method: 'POST', url: new URL('https://x/api/yt/video/state'), readBody: async () => ({ id: vid, state: 'published' }), json: (d, s = 200) => ({ d, s }) });
ok(r.s === 404, 'another user cannot touch this video');
r = await handleYt({ db, env, user: null, path: '/api/yt/bootstrap', method: 'GET', url: new URL('https://x/api/yt/bootstrap'), readBody: async () => ({}), json: (d, s = 200) => ({ d, s }) });
ok(r.s === 401, 'logged out is refused');

console.log('\n== calendar + export');
r = await call('/api/yt/calendar', 'GET', { query: '?channel=' + chLong.id + '&month=2026-12' });
ok(data(r).videos.length >= 1 && data(r).schedule, 'calendar returns the month with its schedule');
r = await call('/api/yt/export', 'GET', { query: '?channel=' + chLong.id });
ok(data(r).videos && data(r).ideas && data(r).metrics, 'backup contains videos, ideas and metrics');

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
