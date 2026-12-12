// EDARA — YouTube channel operating system (client).
// Everything here stores what the owner types in. Nothing claims a YouTube connection:
// the dashboard says plainly that the numbers come from YouTube Studio by hand.
(function () {
  const L = (ar, en) => (state.lang === 'en' ? en : ar);
  const S = { ch: 0, channels: [], boot: null, cal: null, ideas: [], videos: [], metrics: null, report: null, plan: [], busy: false, month: '', msg: '', err: '' };
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const AR_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  const STATES = [['idea', 'فكرة'], ['script', 'سيناريو'], ['voice', 'صوت'], ['edit', 'مونتاج'], ['thumb', 'صورة مصغرة'], ['check', 'مراجعة'], ['scheduled', 'مجدول'], ['published', 'منشور']];
  const ST_AR = Object.fromEntries(STATES);
  const KIND = { long: 'فيديو طويل', short: 'شورت' };

  function need() {
    if (!state.user) return `<div class="card"><h2>${L('سجّل دخولك الأول', 'Please log in first')}</h2><p class="muted">${L('نظام القناة خاص بحسابك.', 'The channel system lives in your account.')}</p><p style="margin-top:12px"><a class="btn" href="#/login">${L('تسجيل الدخول', 'Log in')}</a></p></div>`;
    return null;
  }
  function flash() {
    let h = '';
    if (S.err) h += `<div class="msg error">${esc(S.err)}</div>`;
    if (S.msg) h += `<div class="msg ok">${esc(S.msg)}</div>`;
    S.err = ''; S.msg = '';
    return h;
  }
  const fail = (e) => {
    const d = (e && (e.data && (e.data.error || e.data.detail))) || (e && e.message) || 'error';
    const map = {
      auth_required: L('سجّل دخولك الأول.', 'Log in first.'),
      gate_failed: L('مش هينفع يتحول لـ"منشور": قائمة المراجعة مش مكتملة. افتح صفحة المراجعة.', 'Cannot mark it published: the checklist gate is not passed.'),
      duplicate: L('الفكرة دي موجودة في البنك بالفعل.', 'That idea is already in the bank.'),
      ai_disabled: L('محرك الذكاء الاصطناعي مش متاح دلوقتي. تقدر تضيف أفكارك بنفسك.', 'The AI engine is not available right now. You can add your own ideas.'),
      ai_error: L('محرك الذكاء الاصطناعي رجّع خطأ. جرّب تاني.', 'The AI engine returned an error. Try again.'),
      rate_limited: L('محاولات كتير في وقت قصير. استنى دقيقة.', 'Too many requests. Wait a minute.'),
      channel_required: L('اختار قناة الأول.', 'Pick a channel first.'),
      has_videos: L('القناة فيها فيديوهات. امسحها الأول أو أكد الحذف.', 'This channel has videos.'),
    };
    return map[d] || (L('حصل خطأ: ', 'Error: ') + String(d).slice(0, 160));
  };

  async function boot(force) {
    if (S.boot && !force) return S.boot;
    const saved = Number(localStorage.getItem('yt_ch') || 0);
    const b = await api('/yt/bootstrap' + (saved ? `?channel=${saved}` : ''));
    S.boot = b; S.channels = b.channels || []; S.ch = b.active || (S.channels[0] && S.channels[0].id) || 0;
    if (S.ch) localStorage.setItem('yt_ch', String(S.ch));
    return b;
  }
  const chName = () => (S.channels.find(c => c.id === S.ch) || {}).name || '';
  const q = () => `?channel=${S.ch}`;

  function chanTabs() {
    if (!S.channels.length) return '';
    return `<div class="yt-chans">${S.channels.map(c => `<button type="button" class="yt-chan ${c.id === S.ch ? 'on' : ''}" onclick="ytPick(${c.id})">
      <span class="yt-chan-n">${esc(c.name)}</span><span class="yt-chan-k">${c.kind === 'shorts' ? L('شورتس', 'Shorts') : (c.kind === 'long' ? L('فيديوهات طويلة', 'Long videos') : L('مختلط', 'Mixed'))}</span></button>`).join('')}
      <a class="yt-chan add" href="#/yt/settings">⚙ ${L('إعدادات القنوات', 'Channel settings')}</a></div>`;
  }
  function subnav(active) {
    const tabs = [['', L('اللوحة', 'Dashboard')], ['calendar', L('التقويم', 'Calendar')], ['ideas', L('بنك الأفكار', 'Idea bank')], ['prod', L('الإنتاج', 'Production')], ['metrics', L('الأداء', 'Performance')], ['report', L('التقرير الأسبوعي', 'Weekly report')], ['plan', L('خطة 90 يوم', '90-day plan')]];
    return `<div class="yt-tabs">${tabs.map(([h, t]) => `<a href="#/yt${h ? '/' + h : ''}" class="${active === (h || 'dash') ? 'active' : ''}">${t}</a>`).join('')}</div>`;
  }
  const honesty = () => `<div class="yt-honest">🔌 ${L('المنظومة دي مش مربوطة بـ YouTube API ومش بتنشر حاجة تلقائيًا. كل رقم فيها انت اللي بتكتبه من YouTube Studio، وكل نشر انت اللي بتعمله بنفسك.', 'This system is not connected to the YouTube API and never publishes anything by itself. Every number here is typed in by you from YouTube Studio, and you publish yourself.')}</div>`;
  const num = (v) => (v == null || v === '' ? '—' : Number(v).toLocaleString('en'));

  // ================= dashboard =================
  async function pageDash() {
    const n0 = need(); if (n0) return n0;
    const b = await boot(true);
    const st = b.stats || {}, c = b.counts || {};
    const t = S.channels.find(x => x.id === S.ch) || {};
    const sched = t.schedule || {};
    const slotList = Object.keys(sched).sort().map(d => `${AR_DAYS[Number(d)]} ${sched[d].join(' / ')}`).join(' · ') || L('مفيش مواعيد محددة', 'No schedule set');
    const kpi = (label, val, sub, cls) => `<div class="yt-kpi ${cls || ''}"><span>${label}</span><b>${val}</b><i>${sub || ''}</i></div>`;
    const up = (b.upcoming || []).map(v => `<li><a href="#/yt/video/${v.id}">${esc(v.title || L('بدون عنوان', 'Untitled'))}</a><span class="muted">${esc((v.publish_at || '').replace('T', ' ').slice(0, 16))} · ${ST_AR[v.state] || v.state}</span></li>`).join('') || `<li class="muted">${L('مفيش حاجة مجدولة الأسبوع الجاي.', 'Nothing scheduled for next week.')}</li>`;
    const late = (b.late || []).map(v => `<li><a href="#/yt/video/${v.id}">${esc(v.title || L('بدون عنوان', 'Untitled'))}</a><span class="muted">${esc((v.publish_at || '').slice(0, 10))}</span></li>`).join('');
    return `${chanTabs()}${subnav('dash')}${honesty()}${flash()}
    <div class="yt-head"><div><h1>${esc(chName() || L('نظام القناة', 'Channel OS'))}</h1><p class="muted">${esc(slotList)}</p></div>
      <div class="yt-head-act"><a class="btn" href="#/yt/prod">+ ${L('فيديو جديد', 'New video')}</a><a class="btn ghost" href="#/yt/ideas">${L('بنك الأفكار', 'Ideas')}</a></div></div>
    <div class="yt-kpis">
      ${kpi(L('منشور (إجمالي)', 'Published'), num(c.published), L('على القناة', 'on this channel'))}
      ${kpi(L('مشاهدات 30 يوم', 'Views 30d'), num(st.views), L('من الأرقام اللي سجلتها', 'from your entries'))}
      ${kpi(L('CTR', 'CTR'), st.rows ? st.ctr + '%' : '—', L('متوسط', 'average'))}
      ${kpi(L('احتفاظ', 'Retention'), st.rows ? st.retention + '%' : '—', L('متوسط', 'average'))}
      ${kpi(L('مشتركين جدد', 'New subs'), num(st.subs), L('30 يوم', '30 days'))}
      ${kpi(L('قبل النشر', 'In production'), num(c.in_production), `${num(c.ready)} ${L('جاهز للنشر', 'ready')}`, c.ready ? 'gold' : '')}
    </div>
    <div class="yt-cols">
      <div class="card"><h3>${L('الأسبوع الجاي', 'Next 7 days')}</h3><ul class="yt-list">${up}</ul></div>
      <div class="card"><h3>${L('محتاج انتباهك', 'Needs attention')}</h3>
        <ul class="yt-list">
          ${late ? late : `<li class="muted">${L('مفيش حاجة فاتت موعدها.', 'Nothing overdue.')}</li>`}
          ${(c.ideas_new || 0) < 4 ? `<li>${L('بنك الأفكار فيه', 'Idea bank has')} ${num(c.ideas_new)} ${L('أفكار بس. أقل من 4 يعني الإنتاج هيقف قريب.', 'ideas. Under 4 means production stalls soon.')}</li>` : ''}
          ${st.rows ? '' : `<li>${L('مسجلش أرقام الشهر ده، فاللوحة فاضية. سجّلها من صفحة الأداء.', 'No numbers logged this month, so the dashboard is empty. Add them on the Performance page.')}</li>`}
        </ul></div>
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('ابدأ من هنا', 'Start here')}</h3>
      <div class="yt-qa">
        <a href="#/yt/ideas">💡 ${L('بنك الأفكار', 'Idea bank')}<small>${L('أفكار متجددة من غير تكرار', 'Growing, non-repeating')}</small></a>
        <a href="#/yt/calendar">🗓 ${L('تقويم النشر', 'Calendar')}<small>${L('المواعيد والفيديوهات', 'Slots and videos')}</small></a>
        <a href="#/yt/prod">🎬 ${L('الإنتاج', 'Production')}<small>${L('من فكرة لمنشور', 'Idea to published')}</small></a>
        <a href="#/yt/metrics">📊 ${L('الأداء', 'Performance')}<small>${L('أرقام YouTube Studio', 'YouTube Studio numbers')}</small></a>
      </div></div>`;
  }

  // ================= calendar =================
  async function pageCalendar() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const month = S.month || new Date().toISOString().slice(0, 7);
    const cal = await api(`/yt/calendar${q()}&month=${month}`);
    S.cal = cal;
    const [y, m] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const startDow = first.getUTCDay();
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const byDay = {};
    for (const v of cal.videos) { const d = v.publish_at.slice(0, 10); (byDay[d] = byDay[d] || []).push(v); }
    const slots = cal.schedule || {};
    // Header cells and day cells live in ONE grid, so the dates can never drift
    // out of line with the weekday names above them.
    const cells = AR_DAYS.map(d => `<div class="cal-h">${d}</div>`);
    for (let i = 0; i < startDow; i++) cells.push('<div class="cal-cell empty"></div>');
    for (let d = 1; d <= daysIn; d++) {
      const iso = `${month}-${String(d).padStart(2, '0')}`;
      const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      const daySlots = slots[dow] || [];
      const items = byDay[iso] || [];
      const isToday = iso === new Date().toISOString().slice(0, 10);
      cells.push(`<div class="cal-cell ${isToday ? 'today' : ''}">
        <div class="cal-d"><b>${d}</b></div>
        ${daySlots.map(s => `<span class="cal-slot">${s}</span>`).join('')}
        ${items.map(v => `<a class="cal-item ${v.state === 'published' ? 'pub' : (v.kind === 'short' ? 'sh' : 'lg')}" href="#/yt/video/${v.id}" title="${esc(v.title || '')}">${esc((v.title || L('بدون عنوان', 'Untitled')).slice(0, 28))}</a>`).join('')}
        <button type="button" class="cal-add" onclick="ytAddOn('${iso}')">+</button>
      </div>`);
    }
    const prevM = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
    const nextM = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
    const t = S.channels.find(x => x.id === S.ch) || {};
    return `${chanTabs()}${subnav('calendar')}${flash()}
    <div class="yt-head"><div><h1>${L('تقويم النشر', 'Publishing calendar')}</h1><p class="muted">${L('المواعيد دي جاية من جدول القناة. دوس + في أي يوم تضيف فيديو.', 'Slots come from the channel schedule. Press + on any day to add a video.')}</p></div></div>
    <div class="yt-calbar">
      <button class="btn ghost sm" onclick="ytMonth('${prevM}')">‹</button>
      <b>${AR_MONTHS[m - 1]} ${y}</b>
      <button class="btn ghost sm" onclick="ytMonth('${nextM}')">›</button>
      <span class="muted">${L('الجدول الحالي:', 'Current schedule:')} ${Object.keys(t.schedule || {}).length ? Object.keys(t.schedule).sort().map(d => AR_DAYS[Number(d)]).join(' · ') : L('مفيش', 'none')}</span>
      <span class="sp"></span>
      <button class="btn ghost sm" onclick="ytTpl('master')">${L('طبّق جدول البرومبت الجديد', 'Apply the new prompt schedule')}</button>
      <button class="btn ghost sm" onclick="ytTpl('current')">${L('رجّع الجدول الشغال', 'Restore current schedule')}</button>
    </div>
    <div class="cal-grid">${cells.join('')}</div>
    <div class="yt-legend"><span class="lg"></span> ${L('فيديو طويل', 'Long')} <span class="sh"></span> ${L('شورت', 'Short')} <span class="pub"></span> ${L('منشور', 'Published')}</div>`;
  }

  // ================= idea bank =================
  async function pageIdeas() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const st = S.ideaFilter || 'new';
    const res = await api(`/yt/ideas${q()}${st === 'all' ? '' : '&status=' + st}`);
    S.ideas = res.ideas || [];
    const rows = S.ideas.map(i => `<div class="idea">
      <div class="idea-main"><b>${esc(i.title)}</b>
        <span class="badge ${i.kind === 'short' ? 'gold' : ''}">${KIND[i.kind] || i.kind}</span>
        ${i.status !== 'new' ? `<span class="badge">${i.status === 'planned' ? L('مجدولة', 'planned') : i.status === 'used' ? L('اتعملت', 'used') : L('مرفوضة', 'dropped')}</span>` : ''}
        ${i.hook ? `<p class="muted">${esc(i.hook)}</p>` : ''}
        ${i.keywords ? `<p class="muted small">🔑 ${esc(i.keywords)}</p>` : ''}
      </div>
      <div class="idea-act">
        <button class="btn sm" onclick="ytIdeaToVideo(${i.id})">${L('ابدأ فيديو', 'Start video')}</button>
        ${i.status !== 'used' ? `<button class="btn ghost sm" onclick="ytIdeaStatus(${i.id},'used')">${L('اتعملت', 'Used')}</button>` : ''}
        ${i.status !== 'dropped' ? `<button class="btn ghost sm" onclick="ytIdeaStatus(${i.id},'dropped')">${L('ارفض', 'Drop')}</button>` : ''}
        <button class="btn ghost sm" onclick="ytIdeaDel(${i.id})">🗑</button>
      </div></div>`).join('') || `<p class="muted">${L('مفيش أفكار في القسم ده.', 'No ideas in this filter.')}</p>`;
    return `${chanTabs()}${subnav('ideas')}${flash()}
    <div class="yt-head"><div><h1>${L('بنك الأفكار', 'Idea bank')}</h1><p class="muted">${L('بيتغذى وينمو، وبيرفض يكرر فكرة موجودة بالفعل.', 'It grows, and refuses to store an idea it already has.')}</p></div></div>
    <div class="yt-cols">
      <div class="card"><h3>${L('فكرة جديدة', 'New idea')}</h3>
        <label>${L('عنوان الفيديو', 'Title')}</label><input id="idea-title" placeholder="${L('مثال: أخطاء بتقع فيها وأنت بتتعلم إنجليزي', 'Example: mistakes you make learning English')}">
        <label>${L('النوع', 'Kind')}</label><select id="idea-kind"><option value="long">${L('فيديو طويل', 'Long')}</option><option value="short">${L('شورت', 'Short')}</option></select>
        <label>${L('الافتتاحية (أول 15 ثانية)', 'Hook')}</label><textarea id="idea-hook" rows="2"></textarea>
        <label>${L('كلمات مفتاحية', 'Keywords')}</label><input id="idea-kw">
        <button class="btn" style="margin-top:12px" onclick="ytIdeaAdd()">${L('ضيف للبنك', 'Add to bank')}</button>
      </div>
      <div class="card"><h3>${L('اقتراحات الذكاء الاصطناعي', 'AI suggestions')}</h3>
        <p class="muted small">${L('بتتفلتر على الأفكار الموجودة والفيديوهات اللي عملتها، فمش هتجيلك نفس الفكرة تاني.', 'Filtered against your bank and your videos, so the same idea does not come back.')}</p>
        <label>${L('موضوع (اختياري)', 'Topic (optional)')}</label><input id="idea-topic">
        <label>${L('عدد الأفكار', 'How many')}</label><select id="idea-count"><option>4</option><option selected>6</option><option>8</option></select>
        <button class="btn blue" style="margin-top:12px" onclick="ytIdeaAI()">✨ ${L('ولّد أفكار', 'Generate')}</button>
        <div id="idea-ai-msg"></div>
      </div>
    </div>
    <div class="yt-filter">${[['new', L('جديدة', 'New')], ['planned', L('مجدولة', 'Planned')], ['used', L('اتعملت', 'Used')], ['dropped', L('مرفوضة', 'Dropped')], ['all', L('الكل', 'All')]].map(([k, t]) => `<button class="btn ${st === k ? '' : 'ghost'} sm" onclick="ytIdeaFilter('${k}')">${t}</button>`).join('')}</div>
    <div class="card"><h3>${L('البنك', 'Bank')} (${S.ideas.length})</h3>${rows}</div>`;
  }

  // ================= production board =================
  async function pageProd() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const res = await api(`/yt/videos${q()}`);
    S.videos = res.videos || [];
    const cols = STATES.map(([k, t]) => {
      const items = S.videos.filter(v => v.state === k);
      return `<div class="kcol"><h4>${t} <span class="muted">${items.length}</span></h4>
        ${items.map(v => `<a class="kcard" href="#/yt/video/${v.id}">
          <b>${esc((v.title || L('بدون عنوان', 'Untitled')).slice(0, 46))}</b>
          <span class="muted small">${KIND[v.kind] || ''} ${v.publish_at ? '· ' + v.publish_at.slice(0, 10) : ''}</span>
          ${v.score != null ? `<span class="badge ${v.gate_ok ? 'ok' : 'bad'}">${v.score}/100</span>` : ''}
        </a>`).join('') || `<span class="muted small">—</span>`}</div>`;
    }).join('');
    return `${chanTabs()}${subnav('prod')}${flash()}
    <div class="yt-head"><div><h1>${L('إدارة الإنتاج', 'Production')}</h1><p class="muted">${L('كل فيديو بيمشي في مسار: فكرة ← سيناريو ← صوت ← مونتاج ← صورة ← مراجعة ← جدولة ← نشر.', 'Each video moves idea → script → voice → edit → thumb → check → scheduled → published.')}</p></div>
      <div class="yt-head-act"><button class="btn" onclick="ytNewVideo()">+ ${L('فيديو جديد', 'New video')}</button></div></div>
    <div id="newvid">${S.newDate ? newVideoForm(S.newDate) : ''}</div>
    <div class="kboard">${cols}</div>`;
  }

  // ================= video editor =================
  async function pageVideo(id) {
    const n0 = need(); if (n0) return n0;
    await boot();
    const res = await api(`/yt/videos${q()}`);
    S.videos = res.videos || [];
    const v = S.videos.find(x => String(x.id) === String(id));
    if (!v) return `${chanTabs()}${subnav('prod')}<div class="card"><h2>404</h2><a class="btn" href="#/yt/prod">${L('رجوع', 'Back')}</a></div>`;
    const sc = Array.isArray(v.scenes) ? v.scenes : [];
    S.scenes = sc.map(x => ({ time: x.time || '', text: x.text || '' }));
    const scenes = sc.map((s, i) => `<div class="scene"><div class="scene-n">${i + 1}</div>
      <input class="sc-time" value="${esc(s.time || '')}" placeholder="0:00-0:15" oninput="ytScene(${i},'time',this.value)">
      <textarea rows="2" placeholder="${L('اللي بيظهر أو بيتقال', 'What is shown or said')}" oninput="ytScene(${i},'text',this.value)">${esc(s.text || '')}</textarea>
      <button class="btn ghost sm" onclick="ytSceneDel(${i})">🗑</button></div>`).join('');
    const stateBtns = STATES.map(([k, t]) => `<button class="btn ${v.state === k ? '' : 'ghost'} sm" onclick="ytSetState(${v.id},'${k}')">${t}</button>`).join('');
    const gate = v.score == null ? `<span class="badge">${L('لسه متراجعش', 'not checked')}</span>` : `<span class="badge ${v.gate_ok ? 'ok' : 'bad'}">${v.score}/100 ${v.gate_ok ? L('— يسمح بالنشر', '— publishing allowed') : L('— مش مسموح بالنشر', '— publishing blocked')}</span>`;
    return `${chanTabs()}${subnav('prod')}${flash()}
    <div class="yt-head"><div><h1>${esc(v.title || L('فيديو جديد', 'New video'))}</h1><p class="muted">${KIND[v.kind]} ${v.publish_at ? '· ' + v.publish_at.replace('T', ' ') : ''} ${gate}</p></div>
      <div class="yt-head-act"><a class="btn" href="#/yt/check/${v.id}">✅ ${L('قائمة المراجعة', 'Checklist')}</a><button class="btn ghost" onclick="ytDelVideo(${v.id})">🗑 ${L('امسح', 'Delete')}</button></div></div>
    <div class="card">
      <label>${L('العنوان', 'Title')}</label><input id="v-title" value="${esc(v.title || '')}">
      <div class="yt-row2">
        <div><label>${L('النوع', 'Kind')}</label><select id="v-kind"><option value="long" ${v.kind === 'long' ? 'selected' : ''}>${L('فيديو طويل', 'Long')}</option><option value="short" ${v.kind === 'short' ? 'selected' : ''}>${L('شورت', 'Short')}</option></select></div>
        <div><label>${L('موعد النشر', 'Publish at')}</label><input id="v-pub" type="datetime-local" value="${esc((v.publish_at || '').slice(0, 16))}"></div>
      </div>
      <label>${L('الوصف (SEO)', 'Description (SEO)')}</label><textarea id="v-desc" rows="4">${esc(v.description || '')}</textarea>
      <label>${L('الكلمات المفتاحية', 'Keywords')}</label><input id="v-kw" value="${esc(v.keywords || '')}">
      <label>${L('فكرة الصورة المصغرة', 'Thumbnail idea')}</label><textarea id="v-thumb" rows="2">${esc(v.thumb_idea || '')}</textarea>
      <label>${L('أول 15 ثانية', 'First 15 seconds')}</label><textarea id="v-hook" rows="3">${esc(v.hook || '')}</textarea>
      <label>${L('دعوة الاشتراك والتفاعل', 'Subscribe CTA')}</label><textarea id="v-cta" rows="2">${esc(v.cta || '')}</textarea>
      <label>${L('فيديوهات مرتبطة', 'Related videos')}</label><input id="v-rel" value="${esc(v.related || '')}">
      <button class="btn" style="margin-top:14px" onclick="ytSaveVideo(${v.id})">${L('حفظ', 'Save')}</button>
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('المشاهد', 'Scenes')}</h3>
      <div id="scenes">${scenes || `<p class="muted">${L('مفيش مشاهد بعد.', 'No scenes yet.')}</p>`}</div>
      <button class="btn ghost sm" style="margin-top:10px" onclick="ytSceneAdd()">+ ${L('مشهد', 'Scene')}</button>
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('المرحلة', 'Stage')}</h3><div class="yt-states">${stateBtns}</div>
      ${v.video_url ? `<p class="muted small" style="margin-top:10px">${L('لينك الفيديو:', 'Video link:')} <a href="${esc(v.video_url)}" target="_blank" rel="noopener">${esc(v.video_url)}</a></p>` : `<p class="muted small" style="margin-top:10px">${L('لما تنشره بنفسك على YouTube، الزق اللينك هنا عشان يفضل مربوط بالفيديو وأرقامه.', 'When you publish on YouTube yourself, paste the link here so it stays tied to this video and its numbers.')}</p><input id="v-url" placeholder="https://youtu.be/..."><button class="btn ghost sm" style="margin-top:8px" onclick="ytSetUrl(${v.id})">${L('حفظ اللينك', 'Save link')}</button>`}
    </div>`;
  }

  // ================= checklist =================
  async function pageCheck(id) {
    const n0 = need(); if (n0) return n0;
    await boot();
    const res = await api(`/yt/videos${q()}`);
    S.videos = res.videos || [];
    const v = S.videos.find(x => String(x.id) === String(id));
    if (!v) return `<div class="card"><h2>404</h2></div>`;
    const cl = v.checklist || { items: {}, blocks: {} };
    if (S.chkFor !== v.id) { S.chkFor = v.id; S.chkItems = Object.assign({}, cl.items || {}); S.chkBlocks = Object.assign({}, cl.blocks || {}); }
    const items = S.chkItems || {};
    const blocks = S.chkBlocks || {};
    const GATE = v.kind === 'short' ? SHORT_ITEMS : LONG_ITEMS;
    const BL = [['unsure', L('فيها معلومة مش موثوقة أو مصدرها مجهول', 'Unverified information')], ['copied', L('محتوى منسوخ أو مكرر', 'Copied or duplicated content')], ['clickbait', L('عنوان مضلل', 'Misleading title')], ['thumbbait', L('صورة مصغرة مش مرتبطة بالمحتوى', 'Thumbnail unrelated to content')], ['auto', L('فيديو آلي بلا قيمة', 'Automated video with no value')]];
    const pass = v.kind === 'short' ? 80 : 90;
    S.chkGate = { items: GATE, pass };
    const liveScore = Math.round(GATE.reduce((a, it) => a + (items[it[0]] ? it[2] : 0), 0));
    const blocked = BL.filter(b => blocks[b[0]]);
    const ok = !blocked.length && liveScore >= pass;
    return `${chanTabs()}${subnav('prod')}${flash()}
    <div class="yt-head"><div><h1>${L('قائمة المراجعة', 'Pre-publish checklist')}</h1><p class="muted">${esc(v.title || '')} · ${L('الحد المطلوب', 'Required')}: ${pass}/100</p></div>
      <div class="yt-head-act"><a class="btn ghost" href="#/yt/video/${v.id}">← ${L('رجوع للفيديو', 'Back to video')}</a></div></div>
    <div class="yt-score ${ok ? 'ok' : 'bad'}"><b>${liveScore}</b><span>/100</span><i>${ok ? L('يسمح بالنشر', 'Publishing allowed') : L('مش مسموح بالنشر', 'Publishing blocked')}</i></div>
    <div class="card"><h3>${L('بنود الجودة', 'Quality items')}</h3>
      ${GATE.map(it => `<label class="chk"><input type="checkbox" ${items[it[0]] ? 'checked' : ''} onchange="ytChk('${it[0]}',this.checked)"><span>${it[1]} <i class="muted">${it[2]}</i></span></label>`).join('')}
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('قواعد الحجب', 'Block rules')}</h3>
      <p class="muted small">${L('أي بند هنا متعلم يمنع النشر مهما كان مجموع النقاط.', 'Any item ticked here blocks publishing whatever the score is.')}</p>
      ${BL.map(b => `<label class="chk bad"><input type="checkbox" ${blocks[b[0]] ? 'checked' : ''} onchange="ytBlk('${b[0]}',this.checked)"><span>${b[1]}</span></label>`).join('')}
    </div>
    <div class="card" style="margin-top:14px"><label>${L('ملاحظات المراجعة', 'Review notes')}</label><textarea id="chk-notes" rows="3">${esc(cl.notes || '')}</textarea>
      <button class="btn" style="margin-top:12px" onclick="ytSaveChk(${v.id})">${L('احفظ التقييم', 'Save score')}</button>
      <button class="btn ghost" style="margin-top:12px" onclick="ytSetState(${v.id},'scheduled')">${L('خلصت المراجعة → جدوله', 'Checked → schedule it')}</button>
    </div>`;
  }

  // ================= performance =================
  function bar(label, val, max, suffix) {
    const w = max ? Math.max(2, Math.round((val / max) * 100)) : 2;
    return `<div class="bar"><span>${esc(label)}</span><div class="bar-t"><i style="width:${w}%"></i></div><b>${num(val)}${suffix || ''}</b></div>`;
  }
  async function pageMetrics() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const res = await api(`/yt/metrics${q()}&days=90`);
    S.metrics = res;
    const rows = res.metrics || [], s = res.summary || {};
    const maxV = Math.max(1, ...rows.map(r => Number(r.views) || 0));
    const traffic = Object.entries(s.traffic || {}).sort((a, b) => b[1] - a[1]);
    const maxT = Math.max(1, ...traffic.map(t => t[1]));
    const vids = (S.videos.length ? S.videos : (await api(`/yt/videos${q()}`)).videos || []);
    S.videos = vids;
    const vopts = `<option value="">${L('بدون ربط بفيديو', 'Not tied to a video')}</option>` + vids.slice(0, 60).map(v => `<option value="${v.id}">${esc((v.title || '').slice(0, 50))}</option>`).join('');
    const table = rows.map(r => `<tr>
      <td>${esc(r.day)}</td>
      <td>${esc(r.video_title || '—')}</td>
      <td>${r.kind === 'short' ? L('شورت', 'Short') : L('طويل', 'Long')}</td>
      <td>${num(r.views)}</td><td>${r.ctr == null ? '—' : r.ctr + '%'}</td>
      <td>${r.avg_view_seconds == null ? '—' : Math.round(r.avg_view_seconds) + 's'}</td>
      <td>${r.retention == null ? '—' : r.retention + '%'}</td>
      <td>${num(r.subs)}</td>
      <td><button class="btn ghost sm" onclick="ytMetricDel(${r.id})">🗑</button></td></tr>`).join('');
    return `${chanTabs()}${subnav('metrics')}${honesty()}${flash()}
    <div class="yt-head"><div><h1>${L('لوحة الأداء', 'Performance')}</h1><p class="muted">${L('بتكتب الأرقام من YouTube Studio، والمنظومة بتحسب وتقارن.', 'You type the numbers from YouTube Studio; the system computes and compares.')}</p></div></div>
    <div class="yt-kpis">
      <div class="yt-kpi"><span>${L('مشاهدات', 'Views')}</span><b>${num(s.views)}</b><i>${L('آخر 90 يوم', 'last 90 days')}</i></div>
      <div class="yt-kpi"><span>CTR</span><b>${rows.length ? s.ctr + '%' : '—'}</b><i>${L('متوسط', 'average')}</i></div>
      <div class="yt-kpi"><span>${L('احتفاظ', 'Retention')}</span><b>${rows.length ? s.retention + '%' : '—'}</b><i>${L('متوسط', 'average')}</i></div>
      <div class="yt-kpi"><span>${L('مشتركين', 'Subs')}</span><b>${num(s.subs)}</b><i>${L('جدد', 'new')}</i></div>
    </div>
    <div class="yt-cols">
      <div class="card"><h3>${L('تسجيل أرقام', 'Log numbers')}</h3>
        <label>${L('اليوم', 'Day')}</label><input id="m-day" type="date" value="${new Date().toISOString().slice(0, 10)}">
        <label>${L('الفيديو (اختياري)', 'Video (optional)')}</label><select id="m-video">${vopts}</select>
        <label>${L('النوع', 'Kind')}</label><select id="m-kind"><option value="long">${L('طويل', 'Long')}</option><option value="short">${L('شورت', 'Short')}</option></select>
        <div class="yt-row2">
          <div><label>${L('مشاهدات', 'Views')}</label><input id="m-views" type="number" min="0"></div>
          <div><label>CTR %</label><input id="m-ctr" type="number" step="0.1" min="0"></div>
        </div>
        <div class="yt-row2">
          <div><label>${L('متوسط المشاهدة (ثانية)', 'Avg view (sec)')}</label><input id="m-avg" type="number" step="1" min="0"></div>
          <div><label>${L('احتفاظ %', 'Retention %')}</label><input id="m-ret" type="number" step="0.1" min="0"></div>
        </div>
        <div class="yt-row2">
          <div><label>${L('مشتركين جدد', 'New subs')}</label><input id="m-subs" type="number" min="0"></div>
          <div><label>${L('تعليقات', 'Comments')}</label><input id="m-com" type="number" min="0"></div>
        </div>
        <label>${L('مصادر الزيارات (تقديري)', 'Traffic sources (approx)')}</label>
        <div class="yt-row2">
          <div><input id="m-t1" placeholder="Search"><input id="m-t2" placeholder="Suggested" style="margin-top:6px"></div>
          <div><input id="m-t3" placeholder="Browse"><input id="m-t4" placeholder="Shorts feed" style="margin-top:6px"></div>
        </div>
        <label>${L('ملاحظة', 'Note')}</label><input id="m-note">
        <button class="btn" style="margin-top:12px" onclick="ytMetricAdd()">${L('احفظ الرقم', 'Save')}</button>
      </div>
      <div class="card"><h3>${L('مقارنة', 'Comparison')}</h3>
        ${bar(L('شورتس', 'Shorts'), s.short ? s.short.views : 0, Math.max(1, s.short ? s.short.views : 0, s.long ? s.long.views : 0))}
        ${bar(L('فيديوهات طويلة', 'Long'), s.long ? s.long.views : 0, Math.max(1, s.short ? s.short.views : 0, s.long ? s.long.views : 0))}
        <h3 style="margin-top:16px">${L('مصادر الزيارات', 'Traffic sources')}</h3>
        ${traffic.length ? traffic.slice(0, 6).map(([k, v]) => bar(k, v, maxT)).join('') : `<p class="muted">${L('مسجلتش مصادر زيارات بعد.', 'No traffic sources logged yet.')}</p>`}
      </div>
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('آخر الأرقام', 'Recent entries')}</h3>
      ${rows.length ? `<div class="tbl-wrap"><table class="data"><thead><tr><th>${L('اليوم', 'Day')}</th><th>${L('الفيديو', 'Video')}</th><th>${L('النوع', 'Kind')}</th><th>${L('مشاهدات', 'Views')}</th><th>CTR</th><th>${L('مشاهدة', 'Avg')}</th><th>${L('احتفاظ', 'Ret.')}</th><th>${L('مشتركين', 'Subs')}</th><th></th></tr></thead><tbody>${table}</tbody></table></div>` : `<p class="muted">${L('مفيش أرقام لسه. أول رقم بتسجله بيبدأ يبني اللوحة والتقرير.', 'No numbers yet. The first entry starts building the dashboard and the report.')}</p>`}
    </div>`;
  }

  // ================= weekly report =================
  async function pageReport() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const r = S.report || (await api(`/yt/report${q()}`));
    const body = r.body || '';
    return `${chanTabs()}${subnav('report')}${flash()}
    <div class="yt-head"><div><h1>${L('التقرير الأسبوعي', 'Weekly report')}</h1><p class="muted">${L('بيتحسب من الأرقام اللي انت مسجلها ومن حالة الإنتاج. مفيش أرقام مخترعة.', 'Computed from the numbers you logged and the production state. Nothing invented.')}</p></div>
      <div class="yt-head-act"><button class="btn" onclick="ytGenReport()">${L('ولّد تقرير الأسبوع', 'Generate this week')}</button></div></div>
    ${body ? `<div class="card yt-report">${mdToHtml(body)}</div>` : `<div class="card"><p class="muted">${L('لسه مفيش تقرير. دوس "ولّد تقرير الأسبوع".', 'No report yet. Press generate.')}</p></div>`}`;
  }

  function mdToHtml(md) {
    return String(md || '').split('\n').map(line => {
      const t = line.trim();
      if (!t) return '';
      if (t.startsWith('# ')) return `<h2>${esc(t.slice(2))}</h2>`;
      if (t.startsWith('## ')) return `<h3>${esc(t.slice(3))}</h3>`;
      if (t.startsWith('> ')) return `<blockquote>${esc(t.slice(2))}</blockquote>`;
      if (t.startsWith('- ')) return `<li>${esc(t.slice(2))}</li>`;
      return `<p>${esc(t)}</p>`;
    }).join('').replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, (m) => `<ul>${m}</ul>`);
  }

  // ================= 90-day plan =================
  async function pagePlan() {
    const n0 = need(); if (n0) return n0;
    await boot();
    const res = await api(`/yt/plan${q()}`);
    S.plan = res.plan || [];
    const done = S.plan.filter(p => p.done).length;
    return `${chanTabs()}${subnav('plan')}${flash()}
    <div class="yt-head"><div><h1>${L('خطة 90 يوم', '90-day plan')}</h1><p class="muted">${L('13 أسبوع، أسبوع لكل خطوة. علّم على اللي خلص.', '13 weeks, one step each. Tick what is done.')}</p></div>
      <div class="yt-head-act"><button class="btn" onclick="ytSeedPlan()">${S.plan.length ? L('أعد بناء الخطة', 'Rebuild plan') : L('ابنِ الخطة', 'Build the plan')}</button></div></div>
    ${S.plan.length ? `<div class="yt-prog"><div style="width:${Math.round((done / S.plan.length) * 100)}%"></div></div><p class="muted small">${done}/${S.plan.length} ${L('خلصوا', 'done')}</p>` : ''}
    ${S.plan.map(p => `<div class="planrow ${p.done ? 'done' : ''}">
      <label class="chk"><input type="checkbox" ${p.done ? 'checked' : ''} onchange="ytPlanToggle(${p.id},this.checked)">
      <span><b>${L('أسبوع', 'Week')} ${p.week} — ${esc(p.title)}</b><br><span class="muted">${esc(p.detail || '')}</span>${p.metric ? `<br><span class="badge gold">${esc(p.metric)}</span>` : ''}</span></label></div>`).join('') || `<div class="card"><p class="muted">${L('مفيش خطة بعد. دوس "ابنِ الخطة".', 'No plan yet.')}</p></div>`}`;
  }

  // ================= settings =================
  async function pageSettings() {
    const n0 = need(); if (n0) return n0;
    await boot(true);
    const rows = S.channels.map(c => {
      const sched = c.schedule || {};
      const sd = Object.keys(sched).sort().map(d => `${AR_DAYS[Number(d)]}: ${sched[d].join(', ')}`).join(' | ') || L('مفيش مواعيد', 'none');
      return `<div class="chrow"><div><b>${esc(c.name)}</b><br><span class="muted small">${c.kind === 'shorts' ? L('شورتس', 'Shorts') : c.kind === 'long' ? L('طويل', 'Long') : L('مختلط', 'Mixed')} · ${c.lang} · ${sd}</span></div>
        <div class="yt-head-act"><button class="btn ghost sm" onclick="ytEditChan(${c.id})">${L('تعديل', 'Edit')}</button><button class="btn ghost sm" onclick="ytDelChan(${c.id})">🗑</button></div></div>`;
    }).join('');
    return `${chanTabs()}${subnav('settings')}${flash()}
    <div class="yt-head"><div><h1>${L('إعدادات القنوات', 'Channel settings')}</h1><p class="muted">${L('كل قناة ليها جدولها وأفكارها وأرقامها، منفصلة عن التانية.', 'Each channel has its own schedule, ideas and numbers.')}</p></div></div>
    <div class="card"><h3>${L('القنوات', 'Channels')}</h3>${rows || `<p class="muted">${L('مفيش قنوات.', 'No channels.')}</p>`}</div>
    <div class="card" style="margin-top:14px"><h3 id="ch-form-title">${L('ضيف قناة', 'Add channel')}</h3>
      <input type="hidden" id="ch-id">
      <label>${L('الاسم', 'Name')}</label><input id="ch-name">
      <label>${L('اللينك أو الهاندل', 'Link or handle')}</label><input id="ch-handle" placeholder="@channel أو youtube.com/@...">
      <div class="yt-row2">
        <div><label>${L('نوع المحتوى', 'Content kind')}</label><select id="ch-kind"><option value="long">${L('فيديوهات طويلة', 'Long')}</option><option value="shorts">${L('شورتس', 'Shorts')}</option><option value="mixed">${L('مختلط', 'Mixed')}</option></select></div>
        <div><label>${L('اللغة', 'Language')}</label><select id="ch-lang"><option value="ar">عربي</option><option value="en">English</option></select></div>
      </div>
      <label>${L('المجال', 'Niche')}</label><input id="ch-niche" placeholder="${L('مثال: تعليم إنجليزي للمصريين', 'e.g. English for Egyptians')}">
      <label>${L('جدول النشر', 'Schedule')}</label>
      <p class="muted small">${L('اكتب المواعيد لكل يوم بالشكل ده: 0=الأحد ... 6=السبت. مثال: 6:19:00', 'Per weekday: 0=Sunday ... 6=Saturday. Example: 6:19:00')}</p>
      <div class="yt-sched">${AR_DAYS.map((d, i) => `<div><span>${d}</span><input id="sch-${i}" placeholder="19:00, 13:00"></div>`).join('')}</div>
      <button class="btn" style="margin-top:14px" onclick="ytSaveChan()">${L('احفظ القناة', 'Save channel')}</button>
    </div>
    <div class="card" style="margin-top:14px"><h3>${L('نسخة احتياطية', 'Backup')}</h3>
      <p class="muted small">${L('نزّل كل بيانات القناة (أفكار، فيديوهات، أرقام، خطة) في ملف JSON.', 'Download all channel data as JSON.')}</p>
      <button class="btn ghost sm" onclick="ytExport()">${L('نزّل نسخة', 'Download backup')}</button></div>`;
  }

  // ---------------- constants mirrored from the server ----------------
  const LONG_ITEMS = [
    ['hook', 'مقدمة قوية من غير إطالة', 10], ['len', 'المدة بين 5 و10 دقايق', 10], ['true', 'المعلومة صحيحة ومصدرها معروف', 15],
    ['story', 'السرد منظم وممتع', 10], ['visual', 'الصور والمشاهد مطابقة للشرح', 10], ['voice', 'تعليق صوتي طبيعي واحترافي', 10],
    ['subs', 'ترجمة إنجليزية دقيقة', 5], ['end', 'الخاتمة بتوجه لفيديو تاني', 5], ['title', 'العنوان مطابق ومش مضلل', 10],
    ['thumb', 'الصورة المصغرة مطابقة للمحتوى', 5], ['seo', 'وصف SEO + كلمات مفتاحية', 5], ['cta', 'دعوة للاشتراك والتفاعل', 5],
  ];
  const SHORT_ITEMS = [
    ['first2', 'جذب في أول ثانيتين', 20], ['one', 'فكرة واحدة واضحة بس', 15], ['len', 'مدة مناسبة للفكرة', 10],
    ['edit', 'مونتاج سريع من غير تشويش', 10], ['subs', 'ترجمة واضحة', 10], ['end', 'نهاية بتشجع على المتابعة', 10],
    ['link', 'مربوط بفيديو طويل', 10], ['title', 'العنوان مطابق للمحتوى', 10], ['dupe', 'مش مكرر من شورت قبله', 5],
  ];

  // ---------------- handlers ----------------
  window.ytPick = (id) => { S.ch = id; localStorage.setItem('yt_ch', String(id)); S.boot = null; S.report = null; S.month = ''; render(); };
  window.ytMonth = (m) => { S.month = m; render(); };
  window.ytIdeaFilter = (k) => { S.ideaFilter = k; render(); };

  window.ytTpl = async (tpl) => {
    try { const r = await api('/yt/channel/template', { body: { id: S.ch, template: tpl } }); S.msg = L('اتطبق جدول: ', 'Applied: ') + r.label; S.boot = null; }
    catch (e) { S.err = fail(e); }
    render();
  };

  window.ytAddOn = (date) => { S.newDate = date; location.hash = '#/yt/prod'; if (location.hash === '#/yt/prod') render(); };
  function newVideoForm(d) {
    return `<div class="card"><h3>${L('فيديو جديد', 'New video')}</h3>
      <label>${L('العنوان', 'Title')}</label><input id="nv-title">
      <div class="yt-row2"><div><label>${L('النوع', 'Kind')}</label><select id="nv-kind"><option value="long">${L('طويل', 'Long')}</option><option value="short">${L('شورت', 'Short')}</option></select></div>
      <div><label>${L('موعد النشر', 'Publish at')}</label><input id="nv-pub" type="datetime-local" value="${esc(d ? d + 'T19:00' : '')}"></div></div>
      <button class="btn" style="margin-top:12px" onclick="ytCreateVideo()">${L('أنشئ وابدأ', 'Create')}</button>
      <button class="btn ghost" style="margin-top:12px" onclick="document.getElementById('newvid').innerHTML=''">${L('إلغاء', 'Cancel')}</button></div>`;
  }
  window.ytNewVideo = () => {
    const el = document.getElementById('newvid');
    if (el) el.innerHTML = newVideoForm(S.newDate || '');
    S.newDate = '';
  };
  window.ytCreateVideo = async () => {
    const title = (document.getElementById('nv-title') || {}).value || '';
    const kind = (document.getElementById('nv-kind') || {}).value || 'long';
    const pub = (document.getElementById('nv-pub') || {}).value || '';
    try {
      const r = await api('/yt/video', { body: { channel_id: S.ch, title, kind, publish_at: pub } });
      location.hash = '#/yt/video/' + r.id;
    } catch (e) { S.err = fail(e); render(); }
  };

  window.ytSaveVideo = async (id) => {
    const g = (k) => { const el = document.getElementById(k); return el ? el.value : ''; };
    try {
      await api('/yt/video', { body: {
        id, channel_id: S.ch, title: g('v-title'), kind: g('v-kind'), publish_at: g('v-pub'),
        description: g('v-desc'), keywords: g('v-kw'), thumb_idea: g('v-thumb'), hook: g('v-hook'),
        cta: g('v-cta'), related: g('v-rel'), scenes: S.scenes || [],
      } });
      S.msg = L('اتحفظ.', 'Saved.'); render();
    } catch (e) { S.err = fail(e); render(); }
  };
  window.ytDelVideo = async (id) => {
    if (!confirm(L('متأكد تمسح الفيديو ده؟', 'Delete this video?'))) return;
    try { await api('/yt/video/delete', { body: { id } }); location.hash = '#/yt/prod'; } catch (e) { S.err = fail(e); render(); }
  };
  window.ytSetState = async (id, st) => {
    try { await api('/yt/video/state', { body: { id, state: st } }); S.msg = L('المرحلة اتغيرت لـ', 'Stage set to ') + (ST_AR[st] || st); }
    catch (e) { S.err = fail(e); }
    render();
  };
  window.ytSetUrl = async (id) => {
    const u = (document.getElementById('v-url') || {}).value || '';
    if (!/^https?:\/\//.test(u)) { S.err = L('اللينك لازم يبدأ بـ https://', 'The link must start with https://'); render(); return; }
    try { await api('/yt/video/state', { body: { id, state: 'published', video_url: u } }); S.msg = L('اللينك اتحفظ والفيديو بقى منشور.', 'Link saved, video marked published.'); }
    catch (e) { S.err = fail(e); }
    render();
  };
  window.ytScene = (i, f, v) => { if (S.scenes && S.scenes[i]) S.scenes[i][f] = v; };
  window.ytSceneAdd = () => { S.scenes = (S.scenes || []).concat([{ time: '', text: '' }]); render(); };
  window.ytSceneDel = (i) => { S.scenes = (S.scenes || []).filter((_, j) => j !== i); render(); };
  function paintScore() {
    const el = document.querySelector('.yt-score');
    if (!el || !S.chkGate) return;
    const items = S.chkItems || {}, blocks = S.chkBlocks || {};
    const score = S.chkGate.items.reduce((a, it) => a + (items[it[0]] ? it[2] : 0), 0);
    const blocked = BLOCK_KEYS.filter(k => blocks[k]).length;
    const ok = !blocked && score >= S.chkGate.pass;
    el.className = 'yt-score ' + (ok ? 'ok' : 'bad');
    el.querySelector('b').textContent = score;
    el.querySelector('i').textContent = ok ? L('يسمح بالنشر', 'Publishing allowed') : L('منع النشر', 'Publishing blocked');
  }
  const BLOCK_KEYS = ['unsure', 'copied', 'clickbait', 'thumbbait', 'auto'];
  window.ytChk = (k, v) => { S.chkItems = S.chkItems || {}; S.chkItems[k] = v; paintScore(); };
  window.ytBlk = (k, v) => { S.chkBlocks = S.chkBlocks || {}; S.chkBlocks[k] = v; paintScore(); };
  window.ytSaveChk = async (id) => {
    const notes = (document.getElementById('chk-notes') || {}).value || '';
    try {
      const r = await api('/yt/video/check', { body: { id, items: S.chkItems || {}, blocks: S.chkBlocks || {}, notes } });
      S.msg = L('النتيجة: ', 'Score: ') + r.score + '/100 — ' + (r.gate_ok ? L('يسمح بالنشر', 'publishing allowed') : L('مش مسموح بالنشر', 'blocked'));
    } catch (e) { S.err = fail(e); }
    render();
  };

  window.ytIdeaAdd = async () => {
    const g = (k) => { const el = document.getElementById(k); return el ? el.value : ''; };
    try {
      await api('/yt/idea', { body: { channel_id: S.ch, title: g('idea-title'), kind: g('idea-kind'), hook: g('idea-hook'), keywords: g('idea-kw') } });
      S.msg = L('الفكرة اتضافت للبنك.', 'Idea added.');
    } catch (e) { S.err = fail(e); }
    render();
  };
  window.ytIdeaAI = async () => {
    const btn = document.getElementById('idea-ai-msg');
    if (btn) btn.innerHTML = `<p class="muted">${L('بيولّد...', 'Generating...')}</p>`;
    const g = (k) => { const el = document.getElementById(k); return el ? el.value : ''; };
    try {
      const r = await api('/yt/ideas/ai', { body: { channel_id: S.ch, topic: g('idea-topic'), count: g('idea-count'), kind: (S.channels.find(c => c.id === S.ch) || {}).kind === 'shorts' ? 'short' : 'long' } });
      S.msg = L(`اتضافت ${r.added} فكرة جديدة`, `${r.added} new ideas added`) + (r.skipped ? L(` — و${r.skipped} اتشالت لأنها مكررة`, `, ${r.skipped} dropped as duplicates`) : '');
    } catch (e) { S.err = fail(e); }
    render();
  };
  window.ytIdeaStatus = async (id, st) => { try { await api('/yt/idea/status', { body: { id, status: st } }); } catch (e) { S.err = fail(e); } render(); };
  window.ytIdeaDel = async (id) => { try { await api('/yt/idea/delete', { body: { id } }); } catch (e) { S.err = fail(e); } render(); };
  window.ytIdeaToVideo = async (id) => {
    try { const r = await api('/yt/idea/to-video', { body: { id } }); location.hash = '#/yt/video/' + r.id; }
    catch (e) { S.err = fail(e); render(); }
  };

  window.ytMetricAdd = async () => {
    const g = (k) => { const el = document.getElementById(k); return el ? el.value : ''; };
    const traffic = {};
    const pairs = [['m-t1', 'Search'], ['m-t2', 'Suggested'], ['m-t3', 'Browse'], ['m-t4', 'Shorts feed']];
    for (const [k, label] of pairs) { const v = Number(g(k)); if (v) traffic[label] = v; }
    try {
      await api('/yt/metrics', { body: {
        channel_id: S.ch, day: g('m-day'), video_id: g('m-video') || null, kind: g('m-kind'),
        views: g('m-views'), ctr: g('m-ctr'), avg_view_seconds: g('m-avg'), retention: g('m-ret'),
        subs: g('m-subs'), comments: g('m-com'), traffic, note: g('m-note'),
      } });
      S.msg = L('الرقم اتسجل.', 'Entry saved.');
    } catch (e) { S.err = fail(e); }
    render();
  };
  window.ytMetricDel = async (id) => { try { await api('/yt/metrics/delete', { body: { id } }); } catch (e) { S.err = fail(e); } render(); };

  window.ytGenReport = async () => {
    try { const r = await api('/yt/report/generate', { body: { channel_id: S.ch } }); S.report = r; }
    catch (e) { S.err = fail(e); }
    render();
  };
  window.ytSeedPlan = async () => { try { await api('/yt/plan/seed', { body: { channel_id: S.ch } }); } catch (e) { S.err = fail(e); } render(); };
  window.ytPlanToggle = async (id, done) => { try { await api('/yt/plan/toggle', { body: { id, done } }); } catch (e) { S.err = fail(e); } render(); };

  window.ytEditChan = (id) => {
    const c = S.channels.find(x => x.id === id); if (!c) return;
    const set = (k, v) => { const el = document.getElementById(k); if (el) el.value = v; };
    set('ch-id', c.id); set('ch-name', c.name || ''); set('ch-handle', c.handle || ''); set('ch-kind', c.kind || 'long');
    set('ch-lang', c.lang || 'ar'); set('ch-niche', c.niche || '');
    for (let i = 0; i < 7; i++) set('sch-' + i, ((c.schedule || {})[i] || []).join(', '));
    const t = document.getElementById('ch-form-title'); if (t) t.textContent = L('تعديل القناة', 'Edit channel');
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };
  window.ytSaveChan = async () => {
    const g = (k) => { const el = document.getElementById(k); return el ? el.value : ''; };
    const schedule = {};
    for (let i = 0; i < 7; i++) {
      const v = String(g('sch-' + i) || '').split(',').map(s => s.trim()).filter(s => /^\d{1,2}:\d{2}$/.test(s)).map(s => s.padStart(5, '0'));
      if (v.length) schedule[i] = v;
    }
    try {
      const r = await api('/yt/channel', { body: { id: g('ch-id') || null, name: g('ch-name'), handle: g('ch-handle'), kind: g('ch-kind'), lang: g('ch-lang'), niche: g('ch-niche'), schedule } });
      S.msg = L('القناة اتحفظت.', 'Channel saved.'); S.boot = null;
      if (!g('ch-id') && r.id) { S.ch = r.id; localStorage.setItem('yt_ch', String(r.id)); }
    } catch (e) { S.err = fail(e); }
    render();
  };
  window.ytDelChan = async (id) => {
    if (!confirm(L('متأكد تمسح القناة؟', 'Delete this channel?'))) return;
    try { await api('/yt/channel/delete', { body: { id } }); S.boot = null; }
    catch (e) { S.err = fail(e); }
    render();
  };
  window.ytExport = async () => {
    try {
      const data = await api(`/yt/export${q()}`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `yt-channel-${S.ch}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { S.err = fail(e); render(); }
  };

  // ---------------- routes ----------------
  function route(sub) {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const seg = parts.slice(1);
    switch (sub) {
      case undefined:
      case '':
      case 'dash': return pageDash();
      case 'calendar': return pageCalendar();
      case 'ideas': return pageIdeas();
      case 'prod': return pageProd();
      case 'video': return pageVideo(seg[1]);
      case 'check': return pageCheck(seg[1]);
      case 'metrics': return pageMetrics();
      case 'report': return pageReport();
      case 'plan': return pagePlan();
      case 'settings': return pageSettings();
      default: return pageDash();
    }
  }
  try { routes['yt'] = (arg) => route(arg); } catch (e) {}
  // If this file lands after the first render (slow network on a phone), draw the page now
  // instead of leaving the 404 the router produced before the route existed.
  try { if (String(location.hash || '').indexOf('#/yt') === 0) render(); } catch (e) {}
})();
