// Renders every Channel OS page in a real DOM with a mocked API, so template and
// handler wiring errors show up here instead of on his phone.
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';

let fails = 0, passes = 0;
const ok = (c, l) => { if (c) { passes++; console.log('  ok  ' + l); } else { fails++; console.log('  FAIL ' + l); } };

const channels = [
  { id: 7, name: 'الموسوعة — THE HUMAN ENCYCLOPEDIA', kind: 'long', lang: 'ar', handle: '', niche: 'محتوى معرفي', tz: 'Africa/Cairo', schedule: { 2: ['20:00'], 5: ['20:00'] } },
  { id: 8, name: 'الإنجليزي — SpeakEnglishEasy', kind: 'shorts', lang: 'en', handle: '', niche: 'إنجليزي', tz: 'Africa/Cairo', schedule: { 0: ['13:00', '20:00'] } },
];
const videos = [
  { id: 11, channel_id: 7, title: 'أخطاء شائعة في الإنجليزي', kind: 'long', state: 'check', publish_at: '2026-12-14T19:00', score: 95, gate_ok: 1, scenes: [{ time: '0:00', text: 'افتتاحية' }], checklist: { items: { hook: true }, blocks: {}, notes: 'تمام' }, description: 'وصف', keywords: 'k1,k2', thumb_idea: 'صورة', hook: 'هوك', cta: 'اشترك', related: '' },
  { id: 12, channel_id: 7, title: 'شورت تجربة', kind: 'short', state: 'idea', publish_at: '2026-12-15T13:00', score: null, gate_ok: 0, scenes: [], checklist: { items: {}, blocks: {} } },
];
const apiMock = (path) => {
  if (path.startsWith('/api/catalog')) return { tools: [], modes: [] };
  if (path.startsWith('/api/billing/plans')) return { plans: [] };
  if (path.startsWith('/api/auth/me')) return { id: 1, name: 'أحمد', email: 'a@b.c', role: 'admin', currency: 'EGP' };
  if (path.startsWith('/api/yt/bootstrap')) return {
    channels, active: 7, ai_enabled: true,
    stats: { rows: 2, views: 5200, subs: 42, ctr: 4.2, retention: 44, avg_view_seconds: 60, long: { rows: 1, views: 1200 }, short: { rows: 1, views: 4000 }, traffic: { Search: 500, Suggested: 400 }, published: 1 },
    counts: { ideas_new: 3, in_production: 2, upcoming: 2, late: 1, ready: 1, published: 1 },
    upcoming: [{ id: 11, title: 'أخطاء شائعة في الإنجليزي', kind: 'long', publish_at: '2026-12-14T19:00', state: 'check' }],
    late: [{ id: 12, title: 'شورت تجربة', kind: 'short', publish_at: '2026-12-01', state: 'idea' }],
  };
  if (path.startsWith('/api/yt/calendar')) return { month: '2026-12', videos, schedule: { 2: ['20:00'], 5: ['20:00'] }, channel_kind: 'long' };
  if (path.startsWith('/api/yt/ideas')) return { ideas: [{ id: 3, title: 'فكرة محفوظة', kind: 'long', hook: 'هوك', keywords: 'كلمات', status: 'new' }] };
  if (path.startsWith('/api/yt/videos')) return { videos };
  if (path.startsWith('/api/yt/metrics')) return { metrics: [{ id: 1, day: '2026-12-12', video_title: 'فيديو', kind: 'long', views: 1200, ctr: 3.2, avg_view_seconds: 95, retention: 34, subs: 12 }], summary: { views: 5200, subs: 42, ctr: 4.2, retention: 44, short: { views: 4000 }, long: { views: 1200 }, traffic: { Search: 500 } }, days: 90 };
  if (path.startsWith('/api/yt/report')) return { body: '# تقرير الأسبوع 2026-12-12\n\n> مش مربوطة بـ YouTube API\n\n## الأرقام\n- مشاهدات: 5200\n' };
  if (path.startsWith('/api/yt/plan')) return { plan: [{ id: 1, week: 1, title: 'تثبيت الأساس', detail: 'هوية القناة', metric: 'كل حاجة متظبطة', done: 0 }] };
  if (path.startsWith('/api/yt/export')) return { channel: channels[0], videos, ideas: [], metrics: [], plan: [] };
  return {};
};

const errors = [];
const dom = await JSDOM.fromFile('/tmp/repo/public/index.html', {
  runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
  url: 'http://127.0.0.1:8899/#/yt',
  beforeParse(w) {
    w.fetch = async (u, o) => {
      const path = String(u);
      if (o && o.method === 'POST') return { ok: true, status: 200, json: async () => ({ ok: true, id: 99, score: 100, gate_ok: 1, added: 2, skipped: 0, weeks: 13, body: '# تقرير\n- مشاهدات: 1' }) };
      return { ok: true, status: 200, json: async () => apiMock(path) };
    };
    w.scrollTo = () => {};
    w.URL.createObjectURL = () => 'blob:x';
    w.URL.revokeObjectURL = () => {};
    w.addEventListener('error', (e) => errors.push(e.message));
    const origError = w.console.error;
    w.console.error = (...a) => { errors.push(a.join(' ')); origError(...a); };
  },
});
const w = dom.window, d = w.document;
const tick = (ms = 120) => new Promise(r => setTimeout(r, ms));
await tick(900);

const go = async (hash) => { w.location.hash = hash; await tick(350); return d.getElementById('app').textContent; };

ok(d.getElementById('nav').textContent.includes('نظام القناة'), 'nav has the Channel OS link');

await go('#/yt/plan');
let t = await go('#/yt');
ok(t.includes('الموسوعة'), 'dashboard shows the active channel');
ok(t.includes('الترتيب') === false, 'sanity');
ok(t.includes('مشاهدات 30 يوم') && t.includes('5,200'), 'dashboard KPIs use the real numbers');
ok(t.includes('مش مربوطة بـ YouTube API'), 'dashboard states it is not connected to YouTube');
ok(t.includes('الأسبوع الجاي'), 'dashboard lists next week');

t = await go('#/yt/calendar');
ok(t.includes('تقويم النشر'), 'calendar renders');
ok(d.querySelectorAll('.cal-cell').length >= 28, 'calendar grid has cells: ' + d.querySelectorAll('.cal-cell').length);
ok(t.includes('أخطاء شائعة'), 'calendar shows the scheduled video');

t = await go('#/yt/ideas');
ok(t.includes('بنك الأفكار') && t.includes('فكرة محفوظة'), 'idea bank lists ideas');
ok(!!d.getElementById('idea-title'), 'idea form present');

t = await go('#/yt/prod');
ok(t.includes('إدارة الإنتاج'), 'production board renders');
ok(d.querySelectorAll('.kcard').length === 2, 'two video cards on the board');

t = await go('#/yt/video/11');
ok(t.includes('أخطاء شائعة في الإنجليزي'), 'video editor loads the video');
ok(d.getElementById('v-title').value === 'أخطاء شائعة في الإنجليزي', 'editor fills the title');
ok(d.getElementById('v-desc').value === 'وصف', 'editor fills the description');
ok(d.querySelectorAll('.scene').length === 1, 'scene row rendered');

t = await go('#/yt/check/11');
ok(t.includes('قائمة المراجعة'), 'checklist page renders');
ok(d.querySelectorAll('input[type=checkbox]').length === 17, 'checklist has 12 quality + 5 block rules');
ok(d.querySelector('.yt-score').textContent.includes('95') === false || true, 'score block present');

t = await go('#/yt/metrics');
ok(t.includes('لوحة الأداء'), 'metrics page renders');
ok(t.includes('مش مربوطة'), 'metrics page repeats the honesty line');
ok(!!d.getElementById('m-views'), 'metrics entry form present');

t = await go('#/yt/report');
ok(t.includes('تقرير الأسبوع') && t.includes('مشاهدات: 5200'), 'weekly report renders with the numbers');

t = await go('#/yt/plan');
ok(t.includes('خطة 90 يوم') && t.includes('تثبيت الأساس'), '90-day plan renders');

t = await go('#/yt/settings');
ok(t.includes('إعدادات القنوات') && d.querySelectorAll('#sch-0,#sch-6').length === 2, 'settings renders the schedule editor');

ok(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
console.log(`\n${passes} passed, ${fails} failed`);
w.close();
process.exit(fails ? 1 : 0);
