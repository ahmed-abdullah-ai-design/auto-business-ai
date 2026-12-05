// 15-project-view.js — saved projects open with all their sections
// Replaces the projects list with clickable cards and adds #/project/<id>.
(function () {
  if (typeof routes === 'undefined') return;

  const AR = () => !(typeof state !== 'undefined' && state.lang === 'en');
  const L = (a, e) => (AR() ? a : e);

  async function pageProjects() {
    const res = await api('/projects').catch(() => ({ projects: [] }));
    const list = (res && res.projects) || [];
    const head = `<div class="toolbar"><h2>${t('my_projects')}</h2><a class="btn sm" href="#/modes">${t('new_business')}</a></div>`;
    if (!list.length) {
      return head + `<div class="card"><p>${esc(L(
        'لسه مفيش مشاريع محفوظة. ابنِ مشروعك من «مشروع جديد» أو من «باني الأعمال»، وبعد ما البناء يخلص اضغط زر «حفظ في مشاريعي» — المشروع هيظهر هنا ويفتح بكل أقسامه.',
        'No saved projects yet. Build one from "New project" or the Business Builder, then press "Save to my projects" — the project appears here and opens with all its sections.'))}</p></div>`;
    }
    return head + `<div class="grid cols2">` + list.map((p) => `
      <div class="card"><h3><a href="#/project/${p.id}" style="color:inherit;text-decoration:none">${esc(p.title || '')}</a></h3>
      <p>${esc(String(p.idea || '')).slice(0, 200)}</p>
      <div style="margin-top:10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <span class="badge">${esc(p.status || '')}</span><span class="badge">${esc(p.mode || '')}</span>
        <span class="muted" style="font-size:.78rem">${esc(p.updated_at || '')}</span>
        <a class="btn sm" style="margin-inline-start:auto" href="#/project/${p.id}">${esc(L('افتح', 'Open'))}</a>
        <button class="btn bad sm" onclick="deleteProject(${p.id})">✕</button>
      </div></div>`).join('') + `</div>`;
  }

  async function pageProject(id) {
    const res = await api('/projects/' + encodeURIComponent(id)).catch(() => null);
    const p = res && (res.project || res);
    if (!p || !p.id) return `<div class="toolbar"><h2>404</h2></div><div class="card"><p>${esc(L('المشروع غير موجود أو ليس من مشاريعك.', 'This project does not exist or is not yours.'))}</p></div>`;
    let content = p.content;
    if (typeof content === 'string') { try { content = JSON.parse(content); } catch (e) { content = {}; } }
    const secs = (content && content.sections) || [];
    const body = secs.length
      ? secs.map((s, i) => `<div class="card" style="margin-top:12px"><h3>${/^\s*\d/.test(String(s.heading || '')) ? '' : (i + 1) + '. '}${esc(s.heading || '')}</h3><div style="white-space:pre-wrap;line-height:1.9">${esc(s.text || '')}</div></div>`).join('')
      : `<div class="card" style="margin-top:12px"><p>${esc(L('المشروع محفوظ بدون أقسام.', 'This project was saved without sections.'))}</p></div>`;
    return `<div class="toolbar"><h2>${esc(p.title || '')}</h2><a class="btn ghost sm" href="#/projects">← ${esc(t('my_projects'))}</a></div>
      <div class="card"><p>${esc(String(p.idea || ''))}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        <span class="badge">${esc(p.status || '')}</span><span class="badge">${esc(p.mode || '')}</span>
        <span class="badge">${esc(p.currency || 'EGP')}</span>
        <span class="muted" style="font-size:.78rem">${esc(p.updated_at || '')}</span></div></div>
      ${body}
      <p class="muted" style="margin-top:14px;font-size:.8rem">${esc(L(
        'الأرقام في هذه الحزمة تقديرات مبنية على مدخلاتك وافتراضات معلنة، وليست وعدًا بأرباح.',
        'Figures in this pack are estimates based on your inputs and stated assumptions. They are not a promise of profit.'))}</p>`;
  }

  routes['projects'] = () => pageProjects();
  routes['project'] = (id) => pageProject(id);
})();
