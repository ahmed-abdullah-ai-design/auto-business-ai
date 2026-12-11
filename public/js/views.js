// Views: dashboard, projects, support, admin + router bootstrap
async function pageDashboard() {
  const u = state.user;
  const [projects, usage, tasksRes, fin] = await Promise.all([
    api('/projects').catch(() => ({ projects: [] })),
    api('/auth/me').catch(() => u),
    api('/tasks').catch(() => ({ tasks: [] })),
    api('/finance').catch(() => ({ totals: { revenue: 0, expenses: 0, net: 0 } })),
  ]);
  const cur = u.currency || '';
  const ftl = fin.totals || { revenue: 0, expenses: 0, net: 0 };
  return `
  ${startHereHTML(false)}
  <div class="toolbar"><h2>${t('welcome')}, ${esc(u.name || u.email)} 👋</h2><span><a class="btn ghost" href="#/pricing" style="margin-inline-end:8px">💎 ${t('pricing')}</a><a class="btn" href="#/wizard">${t('new_business')}</a></span></div>
  <div class="grid cols3">
    <div class="card dash-stat"><div class="num">${esc(planLabel(u.plan.code))}</div><div class="muted">${t('plan')}</div></div>
    <div class="card dash-stat"><div class="num">${u.credits}</div><div class="muted">${t('credits')}</div></div>
    <div class="card dash-stat"><div class="num">${projects.projects.length}</div><div class="muted">${t('my_projects')}</div></div>
  </div>
  <h2 class="section-title"><a href="#/finance" style="color:inherit;text-decoration:none">${t('finance')} ←</a></h2>
  <div class="grid cols3">
    <div class="card dash-stat"><div class="num" style="color:var(--ok);font-size:1.1rem">${fmtMoney(ftl.revenue, cur)}</div><div class="muted">${t('revenue')}</div></div>
    <div class="card dash-stat"><div class="num" style="color:var(--bad);font-size:1.1rem">${fmtMoney(ftl.expenses, cur)}</div><div class="muted">${t('expenses')}</div></div>
    <div class="card dash-stat"><div class="num" style="font-size:1.1rem">${fmtMoney(ftl.net, cur)}</div><div class="muted">${t('net_profit')}</div></div>
  </div>
  <h2 class="section-title">${t('my_projects')}</h2>
  <div class="grid cols3">${projects.projects.slice(0, 6).map(p => `
    <div class="card"><h3>${esc(p.title)}</h3><p>${esc(p.idea).slice(0, 120)}</p>
    <div style="margin-top:8px"><span class="badge">${esc(statusLabel(p.status))}</span></div></div>`).join('') || `<div class="card"><p class="muted">—</p></div>`}</div>
  <h2 class="section-title">${t('tasks')}</h2>
  <div class="card">
    <form id="task-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
      <input name="title" required placeholder="${t('add_task')}" style="flex:1;min-width:180px">
      <input name="due_date" type="date" title="${t('due_date')}">
      <button class="btn sm" type="submit">${t('add_task')}</button>
    </form>
    ${(tasksRes.tasks || []).map(x => `<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">
      <input type="checkbox" ${x.done ? 'checked' : ''} onchange="toggleTask(${x.id}, this.checked)">
      <span style="${x.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(x.title)}</span>
      ${x.due_date ? `<span class="muted" style="font-size:.75rem;margin-inline-start:auto">${esc(x.due_date)}</span>` : ''}
    </div>`).join('') || `<p class="muted">${t('no_items')}</p>`}
  </div>`;
}
async function submitTask(ev) {
  ev.preventDefault(); const f = ev.target;
  await api('/tasks', { body: { title: f.title.value, due_date: f.due_date.value || null } }).catch(() => {});
  render(); return false;
}
async function toggleTask(id, done) { await api(`/tasks/${id}`, { method: 'PUT', body: { done: done ? 1 : 0 } }).catch(() => {}); }

async function pageNotifications() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api('/notifications').catch(() => ({ items: [] }));
  const { items } = data;
  setTimeout(async () => { await api('/notifications/read', { body: {} }).catch(() => {}); state.unread = 0; renderNav(); }, 400);
  return `<div class="toolbar"><h2>${t('notifications')}</h2></div>
  ${data.email_enabled === false ? `<div class="msg error" style="background:var(--card);border:1px solid var(--border);color:var(--muted)">${t('email_off_note')}</div>` : ''}
  <div class="card">${(items || []).map(n => `<div style="padding:8px 0;border-bottom:1px solid var(--border);${n.read ? '' : 'font-weight:700'}">
    <div>${esc(n.title)}</div>${n.body ? `<div class="muted" style="font-size:.85rem">${esc(n.body)}</div>` : ''}
    <div class="muted" style="font-size:.72rem">${esc(n.created_at)}</div></div>`).join('') || `<p class="muted">${t('no_items')}</p>`}</div>`;
}


async function pageCheckout(code) {
  if (!state.user) { location.hash = '#/login'; return ''; }
  const p = state.plans.find(x => x.code === code);
  if (!p || !p.price_monthly) return '<div class="card"><p>404</p></div>';
  const ins = await api('/billing/instructions').catch(() => ({ instructions: '', vodafone: '', instapay: '' }));
  window._payIns = ins;
  const en = state.lang === 'en';
  return `<div class="toolbar"><h2>${en ? 'Subscribe' : 'الاشتراك'}: ${esc(en ? p.name_en : p.name_ar)} - ${p.price_monthly} EGP${en ? '/month' : ' شهريًا'}</h2></div>
  <div class="card"><h3>${en ? 'Step 1: send the payment' : 'الخطوة 1: حوّل المبلغ'}</h3>
  <div style="margin:8px 0"><label style="display:block;margin:6px 0"><input type="radio" style="width:auto;display:inline-block;margin-inline-end:8px" name="pay-method" value="Vodafone Cash" checked onchange="showPayIns()"> Vodafone Cash</label>
  <label style="display:block;margin:6px 0"><input type="radio" style="width:auto;display:inline-block;margin-inline-end:8px" name="pay-method" value="InstaPay" onchange="showPayIns()"> InstaPay</label></div>
  <pre id="pay-ins" style="white-space:pre-wrap;font-family:inherit;margin:8px 0;padding:10px;border:1px solid var(--border);border-radius:10px">${esc((ins.instructions ? ins.instructions + '\n' : '') + ins.vodafone)}</pre>
  <h3 style="margin-top:14px">${en ? 'Step 2: tell us who paid' : 'الخطوة 2: اكتب اسمك أو رقم موبايلك'}</h3>
  <input id="pay-ref" placeholder="اسمك أو رقم موبايلك اللي حولت منه / Your name or the phone you paid from" maxlength="120" style="width:100%;margin:8px 0">
  <div class="muted" style="font-size:.85rem">${en ? 'Your plan is activated after the owner confirms the transfer.' : 'تفعل الخطة بعد تأكيد التحويل من صاحب الموقع.'}</div>
  <button class="btn" style="margin-top:12px" onclick="submitCheckout('${esc(p.code)}')">${en ? 'I have paid' : 'تم الدفع'}</button>
  <div id="pay-msg" class="msg error" style="display:none;margin-top:10px"></div></div>`;
}
function showPayIns() {
  const m = document.querySelector('input[name=pay-method]:checked').value, i = window._payIns || {};
  document.getElementById('pay-ins').textContent = (i.instructions ? i.instructions + '\n' : '') + (m === 'InstaPay' ? i.instapay : i.vodafone);
}
async function submitCheckout(code) {
  const method = (document.querySelector('input[name=pay-method]:checked') || {}).value || 'Vodafone Cash';
  const ref = (document.getElementById('pay-ref').value || '').trim();
  const msg = document.getElementById('pay-msg');
  if (ref.length < 3) { msg.style.display = 'block'; msg.textContent = state.lang === 'en' ? 'Please enter your name or the phone you paid from.' : 'اكتب اسمك أو رقم موبايلك اللي حولت منه.'; return; }
  try { await api('/billing/subscribe', { body: { plan_code: code, period: 'monthly', method: 'manual', reference: method + ' | ' + ref } }); location.hash = '#/payments'; }
  catch (e) { msg.style.display = 'block'; msg.textContent = (e.data && e.data.error) || e.message; }
}
async function pageMyPayments() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const { payments } = await api('/billing/payments').catch(() => ({ payments: [] }));
  const en = state.lang === 'en';
  const label = s => ({ pending: en ? '⏳ Waiting for confirmation' : '⏳ في انتظار التأكيد', paid: en ? '✅ Confirmed, plan active' : '✅ تم التأكيد والخطة مفعلة', failed: en ? '❌ Rejected' : '❌ مرفوض', refunded: en ? 'Refunded' : 'مسترد' }[s] || s);
  return `<div class="toolbar"><h2>${en ? 'My payments' : 'مدفوعاتي'}</h2><a class="btn sm" href="#/pricing">${t('pricing')}</a></div>
  <div class="card">${payments.map(p => `<div style="padding:10px 0;border-bottom:1px solid var(--border)">
    <div><b>${esc(en ? (p.plan_name_en || '') : (p.plan_name_ar || ''))}</b> - ${esc(p.amount)} ${esc(p.currency || 'EGP')}</div>
    <div>${label(p.status)}</div>
    <div class="muted" style="font-size:.8rem">${en ? 'Paid from' : 'حوّلت من'}: ${esc(p.reference || '-')} · ${esc(p.created_at)}</div></div>`).join('') || `<p class="muted">${en ? 'No payments yet.' : 'لا توجد مدفوعات.'}</p>`}</div>`;
}


async function pageTicket(id) {
  const data = await api(`/support/tickets/${id}/messages`);
  const tk = data.ticket;
  return `<div class="toolbar"><h2>${esc(tk.subject)}</h2><a class="btn ghost sm" href="#/support">←</a></div>
  <span class="badge">${esc(tk.status)}</span>
  <div class="card" style="margin-top:12px">${(data.messages || []).map(m => `
    <div style="padding:8px 0;border-bottom:1px solid var(--border)">
      <div class="muted" style="font-size:.75rem">${esc(m.sender_name || '')}${m.sender_role === 'admin' ? ' · ' + t('admin') : ''} · ${esc(m.created_at)}</div>
      <p style="margin:4px 0 0">${esc(m.body)}</p></div>`).join('') || `<p class="muted">—</p>`}</div>
  <form class="card" id="reply-form" data-ticket="${tk.id}"><label>${t('reply')}</label><textarea name="body" rows="3" required></textarea>
  <div id="reply-msg"></div><button class="btn" style="margin-top:12px" type="submit">${t('send')}</button></form>`;
}
async function submitReply(ev) {
  ev.preventDefault(); const f = ev.target;
  try { await api(`/support/tickets/${f.dataset.ticket}/messages`, { body: { body: f.body.value } }); render(); }
  catch (e) { document.getElementById('reply-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`; }
  return false;
}


function bubbleHTML(m) {
  const mine = m.role === 'user';
  return `<div style="display:flex;${mine ? 'justify-content:flex-start' : 'justify-content:flex-end'};margin:6px 0">
    <div class="card" style="max-width:85%;padding:10px 14px;margin:0;${mine ? 'border-color:var(--gold2)' : 'background:var(--panel2)'}">
      <p style="margin:0;white-space:pre-wrap">${esc(m.message)}</p>
      <div class="muted" style="font-size:.68rem;margin-top:4px">${mine ? '' : t('advisor') + ' · '}${esc((m.created_at || '').slice(0, 16))}</div>
    </div></div>`;
}
async function pageAdvisor() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api('/advisor/messages').catch(() => ({ items: [], ai: false }));
  const setup = data.ai === false ? `<div class="msg error">${t('advisor_setup')}</div>` : '';
  return `<div class="toolbar"><h2>${t('advisor')}</h2></div>
  <p class="muted">${t('advisor_sub')}</p>${setup}
  <div id="advisor-thread">${(data.items || []).map(bubbleHTML).join('') || `<p class="muted">${t('no_items')}</p>`}</div>
  <form class="card" id="advisor-form" style="display:flex;gap:8px;margin-top:12px">
    <textarea name="message" rows="2" required placeholder="${t('type_message')}" style="flex:1"></textarea>
    <button class="btn" type="submit">${t('send')}</button>
  </form>
  <div id="advisor-msg"></div>`;
}
async function submitAdvisor(ev) {
  ev.preventDefault(); const f = ev.target;
  const msg = f.message.value.trim(); if (!msg) return false;
  const thread = document.getElementById('advisor-thread'), out = document.getElementById('advisor-msg');
  const btn = f.querySelector('button'); btn.disabled = true; out.innerHTML = '';
  thread.insertAdjacentHTML('beforeend', bubbleHTML({ role: 'user', message: msg, created_at: new Date().toISOString() }));
  f.message.value = '';
  thread.scrollIntoView({ block: 'end' });
  try {
    const d = await api('/advisor/message', { body: { message: msg, lang: state.lang } });
    thread.insertAdjacentHTML('beforeend', bubbleHTML({ role: 'assistant', message: d.reply, created_at: new Date().toISOString() }));
    refreshMe();
  } catch (e) {
    const code = e.data && e.data.error;
    out.innerHTML = `<div class="msg error">${code === 'advisor_setup_required' ? t('advisor_setup') : code === 'no_credits' ? t('upgrade_needed') : code === 'advisor_unavailable' ? t('advisor_down') : esc(e.message)}</div>`;
  } finally { btn.disabled = false; }
  thread.scrollIntoView({ block: 'end' });
  return false;
}


function fmtMoney(n, cur) { return `${Number(n || 0).toLocaleString('en', { maximumFractionDigits: 2 })} ${cur || ''}`.trim(); }

const STAGES = ['lead', 'contacted', 'negotiation', 'customer', 'lost'];
async function pageCrm() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api('/crm').catch(() => ({ contacts: [], summary: { total: 0, by_stage: {}, pipeline_value: 0, followups_due: [] } }));
  const s = data.summary || {};
  const cur = state.user.currency || '';
  return `<div class="toolbar"><h2>${t('crm')}</h2></div>
  <div class="grid cols3">
    <div class="card dash-stat"><div class="num">${s.total || 0}</div><div class="muted">${t('crm')}</div></div>
    <div class="card dash-stat"><div class="num" style="font-size:1.1rem">${fmtMoney(s.pipeline_value, cur)}</div><div class="muted">${t('pipeline')}</div></div>
    <div class="card dash-stat"><div class="num">${(s.followups_due || []).length}</div><div class="muted">${t('followups_due')}</div></div>
  </div>
  ${(s.followups_due || []).length ? `<div class="msg error">${t('followups_due')}: ${s.followups_due.map(f => esc(f.name)).join('، ')}</div>` : ''}
  <h3 class="section-title">${t('add_contact')}</h3>
  <form class="card" id="crm-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
    <div><label>${t('name')} *</label><input name="name" required style="width:150px"></div>
    <div><label>${t('phone')}</label><input name="phone" style="width:120px"></div>
    <div><label>${t('email')}</label><input name="email" style="width:150px"></div>
    <div><label>${t('value_est')}</label><input name="value_est" type="number" min="0" step="0.01" style="width:110px"></div>
    <div><label>${t('source')}</label><input name="source" style="width:100px"></div>
    <div><label>${t('next_followup')}</label><input name="next_followup" type="date"></div>
    <button class="btn sm" type="submit">${t('add_contact')}</button>
  </form>
  <div id="crm-msg"></div>
  ${STAGES.map(st => `
    <h3 class="section-title">${t('stage_' + st)} <span class="badge">${(s.by_stage || {})[st] || 0}</span></h3>
    <div class="card">${(data.contacts || []).filter(c => c.stage === st).map(c => `
      <div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);flex-wrap:wrap">
        <strong>${esc(c.name)}</strong>
        ${c.phone ? `<span class="muted" style="font-size:.82rem">${esc(c.phone)}</span>` : ''}
        ${c.value_est ? `<span class="badge gold">${fmtMoney(c.value_est, cur)}</span>` : ''}
        ${c.next_followup ? `<span class="muted" style="font-size:.75rem">⏰ ${esc(c.next_followup)}</span>` : ''}
        <select onchange="moveCrmStage(${c.id}, this.value)" style="margin-inline-start:auto">${STAGES.map(x => `<option value="${x}" ${x === c.stage ? 'selected' : ''}>${t('stage_' + x)}</option>`).join('')}</select>
        <button class="btn bad sm" onclick="deleteCrm(${c.id})">✕</button>
      </div>`).join('') || `<p class="muted">${t('no_contacts')}</p>`}</div>`).join('')}`;
}
async function submitCrm(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/crm', { body: { name: f.name.value, phone: f.phone.value, email: f.email.value, value_est: f.value_est.value || 0, source: f.source.value, next_followup: f.next_followup.value || undefined } });
    render();
  } catch (e) { document.getElementById('crm-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`; }
  return false;
}
async function moveCrmStage(id, stage) { await api(`/crm/${id}`, { method: 'PUT', body: { stage } }).catch(() => {}); render(); }
async function deleteCrm(id) { await api(`/crm/${id}`, { method: 'DELETE' }).catch(() => {}); render(); }

async function pageFinance() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api('/finance').catch(() => ({ entries: [], totals: { revenue: 0, expenses: 0, net: 0 }, monthly: [] }));
  const cur = state.user.currency || '';
  const tl = data.totals || { revenue: 0, expenses: 0, net: 0 };
  return `<div class="toolbar"><h2>${t('finance')}</h2></div>
  <div class="grid cols3">
    <div class="card dash-stat"><div class="num" style="color:var(--ok)">${fmtMoney(tl.revenue, cur)}</div><div class="muted">${t('revenue')}</div></div>
    <div class="card dash-stat"><div class="num" style="color:var(--bad)">${fmtMoney(tl.expenses, cur)}</div><div class="muted">${t('expenses')}</div></div>
    <div class="card dash-stat"><div class="num">${fmtMoney(tl.net, cur)}</div><div class="muted">${t('net_profit')}</div></div>
  </div>
  <p class="muted" style="font-size:.8rem">${t('break_even')}</p>
  <h3 class="section-title">${t('add_entry')}</h3>
  <form class="card" id="finance-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
    <div><label>${t('kind')}</label><select name="kind"><option value="revenue">${t('revenue')}</option><option value="expense">${t('expenses')}</option></select></div>
    <div><label>${t('amount')}</label><input name="amount" type="number" min="0.01" step="0.01" required style="width:120px"></div>
    <div><label>${t('category')}</label><input name="category" style="width:140px"></div>
    <div><label>${t('date')}</label><input name="entry_date" type="date"></div>
    <div style="flex:1;min-width:160px"><label>${t('note')}</label><input name="note"></div>
    <button class="btn sm" type="submit">${t('add_entry')}</button>
  </form>
  <div id="finance-msg"></div>
  <h3 class="section-title">${t('monthly')}</h3>
  <div class="card">${data.monthly.length ? `<table class="data"><tr><th>${t('date')}</th><th>${t('revenue')}</th><th>${t('expenses')}</th><th>${t('net_profit')}</th></tr>${data.monthly.map(m => `<tr><td>${esc(m.month)}</td><td>${fmtMoney(m.revenue, cur)}</td><td>${fmtMoney(m.expenses, cur)}</td><td>${fmtMoney(m.revenue - m.expenses, cur)}</td></tr>`).join('')}</table>` : `<p class="muted">${t('no_entries')}</p>`}</div>
  <div class="card" style="margin-top:12px">${(data.entries || []).map(e => `
    <div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">
      <span class="badge ${e.kind === 'revenue' ? 'ok' : 'bad'}">${e.kind === 'revenue' ? t('revenue') : t('expenses')}</span>
      <strong>${fmtMoney(e.amount, cur)}</strong>
      <span>${esc(e.category)}</span>
      ${e.note ? `<span class="muted" style="font-size:.82rem">${esc(e.note)}</span>` : ''}
      <span class="muted" style="font-size:.75rem;margin-inline-start:auto">${esc(e.entry_date)}</span>
      <button class="btn bad sm" onclick="deleteFinance(${e.id})">✕</button>
    </div>`).join('') || `<p class="muted">${t('no_entries')}</p>`}</div>`;
}
async function submitFinance(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/finance', { body: { kind: f.kind.value, amount: Number(f.amount.value), category: f.category.value, note: f.note.value, entry_date: f.entry_date.value || undefined } });
    render();
  } catch (e) { document.getElementById('finance-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`; }
  return false;
}
async function deleteFinance(id) { await api(`/finance/${id}`, { method: 'DELETE' }).catch(() => {}); render(); }

// ---------- Skills economy (P8) ----------
const SKILL_ROLE_TYPES = ['entrepreneur', 'freelancer', 'professional', 'investor', 'business_owner', 'team'];
const OPP_KINDS = ['project', 'freelance', 'cofounder', 'investment', 'hiring'];
function roleBadge(r) { return `<span class="badge">${t('role_' + r)}</span>`; }
function stars(avg, n) { return n ? `<span class="badge gold">★ ${avg} (${n})</span>` : ''; }

async function pageSkills() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const [me, profiles, opps] = await Promise.all([
    api('/skills/profile/me').catch(() => ({ profile: null })),
    api('/skills/profiles').catch(() => ({ items: [] })),
    api('/skills/opportunities').catch(() => ({ items: [] })),
  ]);
  const p = me.profile;
  let matchesHtml = '';
  if (p) {
    const m = await api('/skills/profile/matches').catch(() => ({ matches: [] }));
    matchesHtml = `<h3 class="section-title">${t('my_matches')}</h3><div class="card">${(m.matches || []).map(x => `
      <div style="padding:6px 0;border-bottom:1px solid var(--border)">
        <strong>${esc(x.opportunity.title)}</strong> <span class="badge">${t('opp_' + x.opportunity.kind)}</span>
        <span class="badge gold">${t('match_score')} ${Math.round(x.score * 100)}%</span>
        <div class="muted" style="font-size:.8rem">${t('matched_skills')}: ${esc(x.matched.join('، '))} ${x.missing.length ? ' · ' + t('missing_skills') + ': ' + esc(x.missing.join('، ')) : ''}</div>
      </div>`).join('') || `<p class="muted">${t('no_items')}</p>`}</div>`;
  }
  return `<div class="toolbar"><h2>${t('skills')}</h2></div>
  <p class="muted">${t('skills_sub')}</p>
  <p class="muted" style="font-size:.78rem">${t('matching_method')}</p>
  ${matchesHtml}
  <h3 class="section-title">${t('opportunities')}</h3>
  <form class="card" id="opp-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
    <div><label>${t('title_label')} *</label><input name="title" required style="width:160px"></div>
    <div><label>${t('doc_kind')}</label><select name="kind">${OPP_KINDS.map(k => `<option value="${k}">${t('opp_' + k)}</option>`).join('')}</select></div>
    <div><label>${t('skills_needed')}</label><input name="skills_needed" style="width:160px"></div>
    <div><label>${t('budget')}</label><input name="budget_text" style="width:100px"></div>
    <div style="flex:1;min-width:180px"><label>${t('note')}</label><input name="description"></div>
    <button class="btn sm" type="submit">${t('post_opportunity')}</button>
  </form>
  <div id="opp-msg"></div>
  <div class="card" style="margin-top:10px">${(opps.items || []).map(o => `
    <div style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap">
      <span class="badge gold">${t('opp_' + o.kind)}</span>
      <strong>${esc(o.title)}</strong>
      <span class="muted" style="font-size:.82rem">${esc(o.skills_needed)}</span>
      ${o.budget_text ? `<span class="badge">${esc(o.budget_text)}</span>` : ''}
      <span class="muted" style="font-size:.75rem">${esc(o.owner_name)}</span>
      <button class="btn ghost sm" style="margin-inline-start:auto" onclick="showOppMatches(${o.id}, this)">${t('find_matches')}</button>
      ${o.user_id === state.user.id ? `<button class="btn ghost sm" onclick="closeOpp(${o.id})">${t('close_opp')}</button><button class="btn bad sm" onclick="deleteOpp(${o.id})">✕</button>` : ''}
    </div>
    <div class="opp-matches" id="opp-matches-${o.id}"></div>`).join('') || `<p class="muted">${t('no_opps')}</p>`}</div>
  <h3 class="section-title">${t('directory')}</h3>
  <div class="card"><input id="skills-search" placeholder="${t('search_skills')}" oninput="filterSkills(this.value)" style="width:100%;margin-bottom:10px">
  <div id="skills-list">${(profiles.items || []).map(profileRowHTML).join('') || `<p class="muted">${t('no_profiles')}</p>`}</div></div>
  <h3 class="section-title">${t('my_profile')}</h3>
  <form class="card" id="skills-form" style="max-width:none">
    <div class="grid cols2">
      <div><label>${t('role_type')}</label><select name="role_type">${SKILL_ROLE_TYPES.map(r => `<option value="${r}" ${p && p.role_type === r ? 'selected' : ''}>${t('role_' + r)}</option>`).join('')}</select></div>
      <div><label>${t('availability')}</label><select name="availability">${['available', 'busy', 'not_available'].map(a => `<option value="${a}" ${p && p.availability === a ? 'selected' : ''}>${t('avail_' + a)}</option>`).join('')}</select></div>
      <div><label>${t('title_label')}</label><input name="title" value="${esc(p ? p.title : '')}"></div>
      <div><label>${t('portfolio')}</label><input name="portfolio_url" dir="ltr" value="${esc(p ? p.portfolio_url : '')}"></div>
      <div style="grid-column:1/-1"><label>${t('skills_label')}</label><input name="skills" value="${esc(p ? p.skills : '')}"></div>
      <div style="grid-column:1/-1"><label>${t('bio')}</label><textarea name="bio" rows="3">${esc(p ? p.bio : '')}</textarea></div>
    </div>
    <div id="skills-msg" style="margin-top:8px"></div>
    <button class="btn" style="margin-top:12px" type="submit">${t('save')}</button>
  </form>`;
}
function profileRowHTML(r) {
  return `<div class="skill-row" style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap" data-search="${esc((r.name + ' ' + r.title + ' ' + r.skills).toLowerCase())}">
    <strong>${esc(r.name)}</strong>${roleBadge(r.role_type)}${stars(r.reviews.avg, r.reviews.n)}
    <span class="muted" style="font-size:.82rem">${esc(r.title)}</span>
    <span class="muted" style="font-size:.78rem">${esc(r.skills)}</span>
    <a class="btn ghost sm" style="margin-inline-start:auto" href="#/skilluser/${r.user_id}">${t('view_profile')}</a>
  </div>`;
}
function filterSkills(q) {
  q = q.toLowerCase().trim();
  document.querySelectorAll('.skill-row').forEach(el => { el.style.display = !q || el.dataset.search.includes(q) ? '' : 'none'; });
}
async function submitSkillsProfile(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/skills/profile', { method: 'PUT', body: { role_type: f.role_type.value, availability: f.availability.value, title: f.title.value, portfolio_url: f.portfolio_url.value, skills: f.skills.value, bio: f.bio.value } });
    document.getElementById('skills-msg').innerHTML = `<div class="msg ok">${t('saved')}</div>`;
    setTimeout(render, 800);
  } catch (e) { document.getElementById('skills-msg').innerHTML = `<div class="msg error">${esc(e.data && e.data.error || e.message)}</div>`; }
  return false;
}
async function submitOpp(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/skills/opportunities', { body: { title: f.title.value, kind: f.kind.value, skills_needed: f.skills_needed.value, budget_text: f.budget_text.value, description: f.description.value } });
    render();
  } catch (e) { document.getElementById('opp-msg').innerHTML = `<div class="msg error">${esc(e.data && e.data.error || e.message)}</div>`; }
  return false;
}
async function closeOpp(id) { await api(`/skills/opportunities/${id}`, { method: 'PUT', body: { status: 'closed' } }).catch(() => {}); render(); }
async function deleteOpp(id) { await api(`/skills/opportunities/${id}`, { method: 'DELETE' }).catch(() => {}); render(); }
async function showOppMatches(id, btn) {
  const box = document.getElementById('opp-matches-' + id);
  if (box.innerHTML) { box.innerHTML = ''; return; }
  btn.disabled = true;
  try {
    const m = await api(`/skills/opportunities/${id}/matches`);
    box.innerHTML = (m.matches || []).map(x => `
      <div style="display:flex;gap:8px;align-items:center;padding:5px 0 5px 20px;font-size:.85rem">
        <span class="badge gold">${Math.round(x.score * 100)}%</span>
        <a href="#/skilluser/${x.profile.user_id}" style="color:var(--gold)">${esc(x.profile.name)}</a>
        ${roleBadge(x.profile.role_type)}
        <span class="muted">${t('matched_skills')}: ${esc(x.matched.join('، ')) || '—'}</span>
      </div>`).join('') || `<p class="muted" style="padding-inline-start:20px;font-size:.85rem">${t('no_profiles')}</p>`;
  } finally { btn.disabled = false; }
}
async function pageSkillUser(id) {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api(`/skills/profiles/${id}`);
  const p = data.profile;
  return `<div class="toolbar"><h2>${esc(p.name)}</h2><a class="btn ghost sm" href="#/skills">←</a></div>
  <div class="card">
    ${roleBadge(p.role_type)} <span class="badge ${p.availability === 'available' ? 'ok' : ''}">${t('avail_' + p.availability)}</span>
    <h3 style="margin-top:8px">${esc(p.title)}</h3>
    <p>${esc(p.bio)}</p>
    <p class="muted" style="font-size:.85rem">${esc(p.skills)}</p>
    ${p.portfolio_url ? `<a href="${esc(p.portfolio_url)}" target="_blank" rel="noopener" style="color:var(--gold)">${t('portfolio')} ←</a>` : ''}
  </div>
  <h3 class="section-title">${t('reviews')}</h3>
  <p class="muted" style="font-size:.78rem">${t('community_reviews_note')}</p>
  <div class="card">${(data.reviews || []).map(r => `
    <div style="padding:8px 0;border-bottom:1px solid var(--border)">
      <span class="badge gold">★ ${r.rating}</span> <strong>${esc(r.reviewer_name)}</strong>
      <div class="muted" style="font-size:.85rem">${esc(r.body)}</div>
    </div>`).join('') || `<p class="muted">${t('no_items')}</p>`}</div>
  ${p.user_id !== state.user.id ? `<form class="card" id="review-form" data-profile="${p.user_id}" style="margin-top:12px">
    <h3>${t('add_review')}</h3>
    <label>${t('rating')}</label><input name="rating" type="number" min="1" max="5" required style="width:80px">
    <label>${t('note')}</label><textarea name="body" rows="2"></textarea>
    <div id="review-msg"></div>
    <button class="btn sm" style="margin-top:10px" type="submit">${t('add_review')}</button>
  </form>` : ''}`;
}
async function submitReview(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/skills/reviews', { body: { profile_user_id: Number(f.dataset.profile), rating: Number(f.rating.value), body: f.body.value } });
    render();
  } catch (e) { document.getElementById('review-msg').innerHTML = `<div class="msg error">${esc(e.data && e.data.error || e.message)}</div>`; }
  return false;
}

// ---------- Multi-agent board (P7) ----------
async function pageBoard() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  return `<div class="toolbar"><h2>${t('board')}</h2></div>
  <p class="muted">${t('board_sub')}</p>
  <form class="card" id="board-form" style="max-width:none">
    <div class="grid cols2">
      <div style="grid-column:1/-1"><label>${t('business_name')} *</label><textarea name="business" rows="2" required></textarea></div>
      <div><label>${t('stage')}</label><input name="stage"></div>
      <div><label>${t('market')}</label><input name="market"></div>
      <div style="grid-column:1/-1"><label>${t('challenge')}</label><input name="challenge"></div>
      <div style="grid-column:1/-1"><label>${t('extra_notes')}</label><textarea name="notes" rows="2"></textarea></div>
    </div>
    <div id="board-msg" style="margin-top:10px"></div>
    <button class="btn" style="margin-top:12px" type="submit">${t('run_board')}</button>
  </form>
  <div id="board-result"></div>`;
}
async function submitBoard(ev) {
  ev.preventDefault(); const f = ev.target, msg = document.getElementById('board-msg'), out = document.getElementById('board-result');
  const input = {};
  ['business', 'stage', 'challenge', 'market', 'notes'].forEach(k => { if (f.elements[k].value.trim()) input[k] = f.elements[k].value.trim(); });
  msg.innerHTML = ''; out.innerHTML = ''; f.querySelector('button').disabled = true;
  try {
    const d = await api('/board/run', { body: { input, lang: state.lang } });
    state.lastResult = d.result;
    out.innerHTML = resultActionsHTML() + `<div class="result" id="result-box">${resultHTML(d.result)}</div>`;
    msg.innerHTML = `<div class="msg ok">${t('saved')} · ${t('credits')}: ${d.remaining_credits}</div>`;
    refreshMe();
  } catch (e) {
    const code = e.data && e.data.error;
    msg.innerHTML = `<div class="msg error">${code === 'limit_reached' || code === 'no_credits' ? t('upgrade_needed') : code === 'auth_required' ? t('login_first') : esc(code || e.message)}</div>`;
  } finally { f.querySelector('button').disabled = false; }
  return false;
}

// ---------- Document center (P6) ----------
const DOC_FIELDS = {
  proposal: ['sender', 'client', 'need', 'scope', 'timeline', 'cost', 'currency', 'why'],
  quotation: ['sender', 'client', 'ref', 'items', 'currency', 'validity', 'payment_terms', 'note'],
  contract: ['sender', 'client', 'scope', 'duration', 'payment_terms', 'currency'],
};
const DOC_TEXTAREA = ['need', 'scope', 'timeline', 'why', 'items', 'note'];
function docFormFields(kind) {
  return DOC_FIELDS[kind].map(k => {
    const hint = k === 'items' ? ` placeholder="${t('items_hint')}"` : '';
    const lbl = `<label>${t(k === 'note' ? 'note' : k)}</label>`;
    return DOC_TEXTAREA.includes(k)
      ? `<div style="grid-column:1/-1">${lbl}<textarea name="${k}" rows="${k === 'items' ? 4 : 3}"${hint}></textarea></div>`
      : `<div>${lbl}<input name="${k}"></div>`;
  }).join('');
}
async function pageDocuments() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const { items } = await api('/documents').catch(() => ({ items: [] }));
  const kindLabels = { proposal: t('kind_proposal'), quotation: t('kind_quotation'), contract: t('kind_contract') };
  return `<div class="toolbar"><h2>${t('documents')}</h2></div>
  <p class="muted">${t('doc_sub')}</p>
  <h3 class="section-title">${t('new_document')}</h3>
  <form class="card" id="doc-form" style="max-width:none">
    <label>${t('doc_kind')}</label>
    <select name="kind" id="doc-kind" onchange="renderDocFields(this.value)">
      <option value="proposal">${kindLabels.proposal}</option>
      <option value="quotation">${kindLabels.quotation}</option>
      <option value="contract">${kindLabels.contract}</option>
    </select>
    <div class="grid cols2" id="doc-fields" style="margin-top:12px">${docFormFields('proposal')}</div>
    <div id="doc-msg" style="margin-top:10px"></div>
    <button class="btn" style="margin-top:12px" type="submit">${t('generate')}</button>
  </form>
  <div id="doc-result"></div>
  <h3 class="section-title">${t('my_documents')}</h3>
  <div class="card">${(items || []).map(d => `
    <div style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap">
      <span class="badge gold">${kindLabels[d.kind] || esc(d.kind)}</span>
      <strong>${esc(d.title)}</strong>
      ${d.engine === 'ai' ? `<span class="badge ok">${t('engine_ai')}</span>` : ''}
      <span class="muted" style="font-size:.75rem;margin-inline-start:auto">${esc(d.updated_at)}</span>
      <button class="btn ghost sm" onclick="openDocument(${d.id})">${t('open_doc')}</button>
      <button class="btn bad sm" onclick="deleteDocument(${d.id})">✕</button>
    </div>`).join('') || `<p class="muted">${t('no_documents')}</p>`}</div>`;
}
function renderDocFields(kind) { document.getElementById('doc-fields').innerHTML = docFormFields(kind); }
function docActionsHTML(id) {
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 6px">
    <button class="btn ghost sm" onclick="toggleEditDocument(${id}, this)">${t('edit')}</button>
    <button class="btn ghost sm" onclick="copyDocument(this)">${t('copy')}</button>
    <button class="btn ghost sm" onclick="downloadDocument()">${t('download')}</button>
    <button class="btn ghost sm" onclick="window.print()">${t('print_pdf')}</button>
  </div>`;
}
function showDocument(id, title, md, engine) {
  state.lastDoc = { id, title, md };
  document.getElementById('doc-result').innerHTML = `<h3 class="section-title">${esc(title)}</h3>
    <div class="muted" style="font-size:.78rem">${engine === 'ai' ? t('engine_ai') : t('engine_local')}</div>
    ${docActionsHTML(id)}
    <div id="doc-edit-area"></div>
    <div class="result" id="doc-view">${mdToHTML(md)}</div>`;
  document.getElementById('doc-result').scrollIntoView({ block: 'start' });
}
async function submitDoc(ev) {
  ev.preventDefault(); const f = ev.target, msg = document.getElementById('doc-msg');
  const input = {};
  (DOC_FIELDS[f.kind.value] || []).forEach(k => { const el = f.elements[k]; if (el && el.value !== '') input[k] = el.value; });
  msg.innerHTML = ''; f.querySelector('button').disabled = true;
  try {
    const d = await api('/documents/generate', { body: { kind: f.kind.value, input, lang: state.lang } });
    showDocument(d.id, d.title, d.content_md, d.engine);
    msg.innerHTML = `<div class="msg ok">${t('saved')} · ${t('credits')}: ${d.remaining_credits}</div>`;
    refreshMe();
  } catch (e) {
    const code = e.data && e.data.error;
    msg.innerHTML = `<div class="msg error">${code === 'limit_reached' || code === 'no_credits' ? t('upgrade_needed') : code === 'auth_required' ? t('login_first') : esc(code || e.message)}</div>`;
  } finally { f.querySelector('button').disabled = false; }
  return false;
}
async function openDocument(id) {
  try {
    const { document: d } = await api(`/documents/${id}`);
    showDocument(d.id, d.title, d.content_md, d.engine);
  } catch (e) { alert(esc(e.message)); }
}
function toggleEditDocument(id, btn) {
  const area = document.getElementById('doc-edit-area'), view = document.getElementById('doc-view');
  if (!area || !state.lastDoc) return;
  if (area.innerHTML) { // cancel edit view
    area.innerHTML = ''; view.style.display = ''; btn.textContent = t('edit');
    return;
  }
  view.style.display = 'none';
  area.innerHTML = `<p class="muted" style="font-size:.8rem">${t('edit_source_hint')}</p>
    <textarea id="doc-editor" rows="18" style="width:100%;direction:${state.lang === 'ar' ? 'rtl' : 'ltr'}">${esc(state.lastDoc.md)}</textarea>
    <button class="btn sm" style="margin-top:8px" onclick="saveDocument(${id}, this)">${t('save_edits')}</button>
    <div id="doc-save-msg"></div>`;
  btn.textContent = t('edit_done');
}
async function saveDocument(id, btn) {
  const md = document.getElementById('doc-editor').value;
  btn.disabled = true;
  try {
    await api(`/documents/${id}`, { method: 'PUT', body: { content_md: md } });
    state.lastDoc.md = md;
    render();
    setTimeout(() => openDocument(id), 50);
  } catch (e) {
    document.getElementById('doc-save-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`;
  } finally { btn.disabled = false; }
}
async function deleteDocument(id) { await api(`/documents/${id}`, { method: 'DELETE' }).catch(() => {}); render(); }
function copyDocument(btn) {
  if (!state.lastDoc) return;
  navigator.clipboard.writeText(state.lastDoc.md).then(() => { btn.textContent = t('copied'); setTimeout(() => btn.textContent = t('copy'), 1500); });
}
function downloadDocument() {
  if (!state.lastDoc) return;
  const blob = new Blob([state.lastDoc.md], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (state.lastDoc.title || 'document').replace(/[^\w\u0600-\u06FF]+/g, '-').slice(0, 60) + '.md';
  a.click();
  URL.revokeObjectURL(a.href);
}

async function pageProfile() {
  const u = state.user;
  if (!u) return `<div class="card"><p>${t('login_first')}</p></div>`;
  return `<div class="toolbar"><h2>${t('profile')}</h2></div>
  <form class="card" id="profile-form">
    <label>${t('name')}</label><input name="name" value="${esc(u.name || '')}">
    <label>${t('country')}</label><input name="country" value="${esc(u.country || '')}">
    <label>${t('city')}</label><input name="city" value="${esc(u.city || '')}">
    <label>${t('currency')}</label><input name="currency" value="${esc(u.currency || '')}">
    <div id="profile-msg"></div>
    <button class="btn" style="margin-top:14px" type="submit">${t('save')}</button></form>`;
}
async function saveProfile(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    await api('/auth/me', { method: 'PUT', body: { name: f.name.value, country: f.country.value, city: f.city.value, currency: f.currency.value } });
    await refreshMe(); renderNav();
    document.getElementById('profile-msg').innerHTML = `<div class="msg ok">${t('saved')}</div>`;
  } catch (e) { document.getElementById('profile-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`; }
  return false;
}

async function pageProjects() {
  const { projects } = await api('/projects');
  return `<div class="toolbar"><h2>${t('my_projects')}</h2><a class="btn sm" href="#/modes">${t('new_business')}</a></div>
  <div class="grid cols2">${projects.map(p => `
    <div class="card"><h3>${esc(p.title)}</h3><p>${esc(p.idea).slice(0, 200)}</p>
    <div style="margin-top:10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
      <span class="badge">${esc(p.status)}</span><span class="badge">${esc(p.mode)}</span>
      <span class="muted" style="font-size:.78rem">${esc(p.updated_at)}</span>
      <button class="btn bad sm" style="margin-inline-start:auto" onclick="deleteProject(${p.id})">✕</button>
    </div></div>`).join('') || `<div class="card"><p class="muted">—</p></div>`}</div>`;
}
async function deleteProject(id) { await api(`/projects/${id}`, { method: 'DELETE' }); render(); }

async function pageSupport() {
  const [kb, tickets] = await Promise.all([
    api('/kb').catch(() => ({ articles: [] })),
    state.user ? api('/support/tickets').catch(() => ({ tickets: [] })) : { tickets: [] },
  ]);
  return `
  <h2>${t('support')}</h2>
  <h3 class="section-title">${t('kb')}</h3>
  <div class="card">${kb.articles.length ? kb.articles.map(a => `<details class="faq-item"><summary>${esc(state.lang === 'ar' ? a.title_ar : a.title_en)}</summary><p>${esc(state.lang === 'ar' ? a.body_ar : a.body_en)}</p></details>`).join('') : `<p class="muted">—</p>`}</div>
  ${state.user ? `
  <h3 class="section-title">${t('my_tickets')}</h3>
  <div class="grid cols2">${tickets.tickets.map(x => `<a class="card" href="#/ticket/${x.id}" style="text-decoration:none;color:inherit"><h3>${esc(x.subject)}</h3><span class="badge">${esc(x.status)}</span> <span class="muted" style="font-size:.78rem">${t('open_thread')} ←</span></a>`).join('') || `<div class="card"><p class="muted">—</p></div>`}</div>
  <h3 class="section-title">${t('new_ticket')}</h3>
  <form class="card" id="ticket-form"><label>${state.lang === 'ar' ? 'الموضوع' : 'Subject'}</label><input name="subject" required>
  <label>${state.lang === 'ar' ? 'الرسالة' : 'Message'}</label><textarea name="body" rows="4" required></textarea>
  <div id="ticket-msg"></div><button class="btn" style="margin-top:14px" type="submit">${t('new_ticket')}</button></form>` : ''}`;
}

async function submitTicket(ev) {
  ev.preventDefault();
  const f = ev.target;
  try { await api('/support/tickets', { body: { subject: f.subject.value, body: f.body.value } }); render(); } catch (e) { document.getElementById('ticket-msg').innerHTML = `<div class="msg error">${esc(e.message)}</div>`; }
}

async function pageAdmin(tab) {
  tab = tab || 'stats';
  const tabs = ['stats', 'users', 'payments', 'plans_admin', 'tickets', 'settings', 'audit'];
  let body = '';
  if (tab === 'stats') {
    const s = await api('/admin/stats');
    body = `<div class="grid cols4">${Object.entries(s).map(([k, v]) => `<div class="card dash-stat"><div class="num">${v}</div><div class="muted">${esc(k)}</div></div>`).join('')}</div>`;
  } else if (tab === 'users') {
    const { users } = await api('/admin/users');
    body = `<table class="data"><tr><th>ID</th><th>Email</th><th>Name</th><th>Role</th><th>Status</th><th></th></tr>${users.map(u => `
      <tr><td>${u.id}</td><td>${esc(u.email)}</td><td>${esc(u.name)}</td><td>${esc(u.role)}</td><td>${esc(u.status)}</td>
      <td><button class="btn ghost sm" onclick="toggleUser(${u.id},'${u.status}')">${u.status === 'active' ? '⛔' : '✅'}</button>
      <button class="btn ghost sm" onclick="toggleRole(${u.id},'${u.role}')">⇄</button>
      <select id="ap-${u.id}" style="width:auto;display:inline-block"><option value="starter">Basic</option><option value="professional">Plus</option></select>
      <button class="btn sm" data-email="${esc(u.email)}" onclick="adminActivateUser(${u.id}, this.dataset.email)">تفعيل باقة / Activate plan</button></td></tr>`).join('')}</table>`;
  } else if (tab === 'payments') {
    const { payments } = await api('/admin/payments');
    const pend = payments.filter(p => p.status === 'pending');
    window._pend = pend;
    const pendHTML = pend.length ? pend.map(p => `<div class="card" style="margin-bottom:14px;border:2px solid var(--gold)">
      <div style="font-size:1.1rem"><b>${esc(p.user_name || '')}</b> · ${esc(p.email)}</div>
      <div style="font-size:1.4rem;margin:8px 0;color:var(--gold)"><b>${p.kind === 'report' ? 'تقرير Copilot واحد / One Copilot report' : esc(p.plan_name_ar || p.plan_code || '') + ' / ' + esc(p.plan_name_en || '')}</b> - ${esc(p.amount)} ${esc(p.currency || 'EGP')}</div>
      <div>${esc(p.reference || '-')}</div>
      <div class="muted" style="font-size:.8rem">#${p.id} · ${esc(p.created_at)}</div>
      <button class="btn" style="width:100%;font-size:1.2rem;padding:16px;margin-top:12px" onclick="confirmActivate(${p.id})">${p.kind === 'report' ? 'تأكيد الدفع وفتح التقرير / Confirm and unlock' : 'تفعيل الباقة / Activate plan'}</button>
      <button class="btn bad" style="width:100%;margin-top:10px;padding:12px" onclick="confirmReject(${p.id})">رفض / Reject</button></div>`).join('') : `<p class="muted">لا توجد طلبات دفع معلقة / No pending payments.</p>`;
    body = `<h3 style="margin-bottom:10px">طلبات الدفع المعلقة / Pending payments (${pend.length})</h3>${pendHTML}<h3 style="margin:18px 0 10px">السجل / History</h3><div style="overflow-x:auto"><table class="data"><tr><th>ID</th><th>User</th><th>Plan</th><th>Amount</th><th>Method</th><th>Status</th><th></th></tr>${payments.filter(p => p.status !== 'pending').map(p => `
      <tr><td>${p.id}</td><td>${esc(p.email)}</td><td>${esc(p.plan_code || '')}</td><td>${p.amount} ${esc(p.currency)}</td><td>${esc(p.method)}</td>
      <td><span class="badge ${p.status === 'paid' ? 'ok' : p.status === 'pending' ? 'gold' : 'bad'}">${esc(p.status)}</span></td>
      <td></td></tr>`).join('')}</table></div>`;
  } else if (tab === 'plans_admin') {
    const { plans } = await api('/billing/plans');
    body = plans.map(p => `<form class="card" onsubmit="return savePlan(event,'${p.code}')" style="max-width:none;margin-bottom:12px">
      <h3>${esc(p.code)}</h3><div class="grid cols3">
      <div><label>name_ar</label><input name="name_ar" value="${esc(p.name_ar)}"></div>
      <div><label>name_en</label><input name="name_en" value="${esc(p.name_en)}"></div>
      <div><label>price_monthly</label><input name="price_monthly" type="number" step="0.01" value="${p.price_monthly}"></div>
      <div><label>price_annual</label><input name="price_annual" type="number" step="0.01" value="${p.price_annual}"></div>
      <div><label>generations_limit</label><input name="generations_limit" type="number" value="${p.generations_limit}"></div>
      <div><label>credits_monthly</label><input name="credits_monthly" type="number" value="${p.credits_monthly}"></div>
      </div><button class="btn sm" style="margin-top:10px" type="submit">${t('save')}</button></form>`).join('');
  } else if (tab === 'tickets') {
    const { tickets } = await api('/admin/tickets');
    body = `<table class="data"><tr><th>ID</th><th>User</th><th>Subject</th><th>Status</th></tr>${tickets.map(x => `<tr><td>${x.id}</td><td>${esc(x.email)}</td><td>${esc(x.subject)}</td><td>${esc(x.status)}</td></tr>`).join('')}</table>`;
  } else if (tab === 'settings') {
    const { settings } = await api('/admin/settings');
    const setKeys = ['groq_api_key', 'openrouter_api_key', 'ai_api_key', 'ai_base_url', 'ai_model'];
    const isSet = (k) => { const row = settings.find((x) => x.key === k); return row && row.value ? '•••set•••' : ''; };
    body = `<div class="card" style="max-width:none;margin-bottom:14px">
      <h3>AI providers</h3>
      <p class="muted" style="font-size:.84rem">Groq is tried first (gpt-oss-120b, then gpt-oss-20b), then OpenRouter, then the legacy provider. Paste a key and save; the value is stored server-side and never shown again.</p>
      <div class="grid cols2">
        ${setKeys.map((k) => `<div><label>${esc(k)}</label>
          <input name="${k}" id="set-${k}" type="password" autocomplete="off" spellcheck="false" placeholder="${esc(isSet(k) || 'not set')}">
          <button class="btn sm" style="margin-top:6px" type="button" onclick="saveSettingKey('${k}','set-${k}')">${t('save')}</button></div>`).join('')}
      </div>
      <div id="ai-status" class="muted" style="font-size:.82rem;margin-top:8px"></div>
      <button class="btn ghost sm" style="margin-top:8px" type="button" onclick="checkAiStatus()">Test the AI provider</button>
    </div>
    <form class="card" onsubmit="return saveSetting(event)" style="max-width:none">
      <label>key</label><input name="key" required pattern="[a-zA-Z0-9_]{2,60}">
      <label>value</label><input name="value">
      <button class="btn sm" style="margin-top:10px" type="submit">${t('save')}</button></form>
      <table class="data" style="margin-top:14px">${settings.map(s => `<tr><td>${esc(s.key)}</td><td>${esc(s.value)}</td></tr>`).join('')}</table>
      <p class="muted" style="margin-top:8px;font-size:.82rem">AI integration: set ai_api_key / ai_base_url / ai_model, or use env vars AI_API_KEY, AI_BASE_URL, AI_MODEL.<br>Email notifications: set smtp_host, smtp_port, smtp_user, smtp_from to enable external email sending; in-app notifications work without them.</p>`;
  } else if (tab === 'audit') {
    const { logs } = await api('/admin/audit');
    body = `<table class="data"><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr>${logs.map(l => `<tr><td>${esc(l.created_at)}</td><td>${esc(l.email || l.actor_id || '')}</td><td>${esc(l.action)}</td><td>${esc(l.entity || '')} ${esc(l.entity_id || '')}</td><td>${esc(l.detail)}</td></tr>`).join('')}</table>`;
  }
  return `<div class="tabs">${tabs.map(x => `<a href="#/admin/${x}" class="${x === tab ? 'active' : ''}">${t(x) === x ? x : t(x)}</a>`).join('')}</div>${body}`;
}
async function toggleUser(id, status) { await api(`/admin/users/${id}`, { method: 'PUT', body: { status: status === 'active' ? 'suspended' : 'active' } }); render(); }
async function toggleRole(id, role) { await api(`/admin/users/${id}`, { method: 'PUT', body: { role: role === 'admin' ? 'user' : 'admin' } }); render(); }
async function confirmActivate(id) {
  const p = (window._pend || []).find(x => x.id === id) || {};
  const label = (p.user_name || p.email || '') + ' - ' + (p.plan_name_en || p.plan_code || '') + ' - ' + p.amount + ' ' + (p.currency || 'EGP');
  if (!confirm('تأكيد تفعيل الباقة؟ / Activate this plan?\n' + label)) return;
  try { await reviewPayment(id, 'paid'); } catch (e) { alert((e.data && e.data.error) || e.message); }
}
async function confirmReject(id) {
  if (!confirm('رفض طلب الدفع؟ / Reject this payment?')) return;
  try { await reviewPayment(id, 'failed'); } catch (e) { alert((e.data && e.data.error) || e.message); }
}
async function adminActivateUser(uid, email) {
  const sel = document.getElementById('ap-' + uid), code = sel.value;
  if (!confirm('تفعيل ' + sel.options[sel.selectedIndex].text + ' للمستخدم؟ / Activate for ' + email + '?')) return;
  try { await api('/admin/users/' + uid + '/activate', { body: { plan_code: code } }); alert('تم / Done'); render(); } catch (e) { alert((e.data && e.data.error) || e.message); }
}
async function reviewPayment(id, status) { await api(`/admin/payments/${id}/review`, { body: { status } }); render(); }
async function savePlan(ev, code) {
  ev.preventDefault();
  const f = ev.target, body = {};
  ['name_ar','name_en'].forEach(k => body[k] = f[k].value);
  ['price_monthly','price_annual','generations_limit','credits_monthly'].forEach(k => body[k] = Number(f[k].value));
  await api(`/admin/plans/${code}`, { method: 'PUT', body }); render(); return false;
}
async function saveSetting(ev) {
  ev.preventDefault();
  await api('/admin/settings', { method: 'PUT', body: { key: ev.target.key.value, value: ev.target.value.value } }); render(); return false;
}
async function saveSettingKey(key, inputId) {
  const el = document.getElementById(inputId);
  const v = (el && el.value || '').trim();
  if (!v) { alert('Paste the key first.'); return; }
  try {
    await api('/admin/settings', { method: 'PUT', body: { key, value: v } });
    el.value = '';
    const st = document.getElementById('ai-status');
    if (st) st.textContent = key + ' saved. Testing the provider...';
    await checkAiStatus(true);
  } catch (e) { alert((e.data && e.data.error) || e.message || 'failed'); }
}
async function checkAiStatus(force) {
  const st = document.getElementById('ai-status');
  if (st) st.textContent = 'Testing...';
  try {
    const h = await api('/copilot/health' + (force ? '?force=1' : ''));
    if (st) st.textContent = h.ok ? 'Provider OK: ' + (h.model || 'ready') : 'Provider failing: ' + (h.error || 'unknown');
  } catch (e) {
    if (st) st.textContent = 'Provider failing: ' + ((e.data && e.data.error) || e.message || 'unknown');
  }
}

async function pageWorkspaces() {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api('/workspaces').catch(() => ({ items: [] }));
  return `<div class="toolbar"><h2>${t('workspaces')}</h2></div>
  <form class="card" id="ws-create" style="max-width:none"><label>${t('workspace_name')}</label><input name="name" required>
    <div id="ws-msg" style="margin-top:8px"></div>
    <button class="btn" style="margin-top:10px" type="submit">${t('new_workspace')}</button></form>
  <div class="card">${(data.items || []).map(w => `<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
    <a href="#/workspace/${w.id}" style="color:var(--gold);font-weight:700">${esc(w.name)}</a>
    <span class="muted" style="font-size:.8rem">${t('members')}: ${w.member_count} · ${t('workspace_projects')}: ${w.project_count}</span></div>`).join('') || `<p class="muted">${t('no_workspaces')}</p>`}</div>`;
}
async function submitWsCreate(ev) {
  ev.preventDefault(); const f = ev.target;
  try {
    const r = await api('/workspaces', { body: { name: f.name.value } });
    location.hash = '#/workspace/' + r.id;
  } catch (e) { document.getElementById('ws-msg').innerHTML = `<div class="msg error">${esc(e.data && e.data.error || e.message)}</div>`; }
  return false;
}
async function pageWorkspaceDetail(id) {
  if (!state.user) return `<div class="card"><p>${t('login_first')}</p></div>`;
  const data = await api(`/workspaces/${id}`);
  const w = data.org;
  const myRole = data.role;
  const canManage = myRole === 'owner' || myRole === 'admin';
  const roleLabel = (r) => t('role_' + r);
  const attachable = data.my_projects || [];
  return `<div class="toolbar"><h2>${esc(w.name)}</h2><a class="btn ghost sm" href="#/workspaces">←</a></div>
  <h3 class="section-title">${t('members')}</h3>
  <div class="card">${(data.members || []).map(m => `<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
    <strong>${esc(m.name || '')}</strong><span class="muted" style="font-size:.82rem">${esc(m.email)}</span><span class="badge">${roleLabel(m.role)}</span>
    ${canManage && m.role !== 'owner' && m.user_id !== state.user.id ? `<button class="btn bad sm" style="margin-inline-start:auto" onclick="wsRemoveMember(${w.id}, ${m.user_id})">✕</button>` : ''}</div>`).join('')}
    ${canManage ? `<form id="ws-add" onsubmit="return wsAddMember(event, ${w.id})" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
      <input name="email" placeholder="${t('member_email')}" required style="flex:2;min-width:180px" dir="ltr">
      <select name="role"><option value="member">${t('role_member')}</option><option value="admin">${t('role_admin')}</option></select>
      <button class="btn sm" type="submit">${t('add_member')}</button></form><div id="ws-add-msg" style="margin-top:6px"></div>` : ''}</div>
  <h3 class="section-title">${t('workspace_projects')}</h3>
  <div class="card">${(data.projects || []).map(p => `<div style="padding:8px 0;border-bottom:1px solid var(--border)">
    <strong>${esc(p.title || '')}</strong> <span class="badge">${esc(p.status || '')}</span>
    <span class="muted" style="font-size:.8rem">${esc((p.idea || '').slice(0, 120))}</span></div>`).join('') || `<p class="muted">${t('no_items')}</p>`}
    ${myRole && attachable.length ? `<form onsubmit="return wsAttach(event, ${w.id})" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
      <select name="project_id">${attachable.map(p => `<option value="${p.id}">${esc(p.title || '')}</option>`).join('')}</select>
      <button class="btn sm" type="submit">${t('attach_project')}</button></form>` : ''}</div>`;
}
async function wsAddMember(ev, wsId) {
  ev.preventDefault(); const f = ev.target;
  try { await api(`/workspaces/${wsId}/members`, { body: { email: f.email.value, role: f.role.value } }); render(); }
  catch (e) {
    const msg = (e.data && e.data.error === 'user_not_found') ? t('user_not_found') : (e.data && e.data.error || e.message);
    document.getElementById('ws-add-msg').innerHTML = `<div class="msg error">${esc(msg)}</div>`;
  }
  return false;
}
async function wsRemoveMember(wsId, userId) { await api(`/workspaces/${wsId}/members/${userId}`, { method: 'DELETE' }).catch(() => {}); render(); }
async function wsAttach(ev, wsId) {
  ev.preventDefault();
  try { await api(`/workspaces/${wsId}/attach`, { body: { project_id: Number(ev.target.project_id.value) } }); render(); } catch (e) {}
  return false;
}

// ---------- Router ----------
const routes = {
  '': () => pageLanding(),
  'login': () => pageAuth('login'),
  'register': () => pageAuth('register'),
  'dash': () => pageDashboard(),
  'modes': () => `<div class="toolbar"><h2>${t('modes_title')}</h2></div><div class="grid cols3">${state.catalog.modes.map(m => `<div class="card"><h3>${esc(state.lang === 'ar' ? m.name_ar : m.name_en)}</h3><a class="btn sm" href="#/mode/${m.code}">${t('generate')}</a></div>`).join('')}</div>`,
  'tools': () => `<div class="toolbar"><h2>${t('tools_title')}</h2></div><div class="grid cols3">${state.catalog.tools.map(x => `<div class="card"><h3>${esc(state.lang === 'ar' ? x.name_ar : x.name_en)}</h3><a class="btn sm" href="#/tool/${x.code}">${t('generate')}</a></div>`).join('')}</div>`,
  'mode': (code) => { const m = state.catalog.modes.find(x => x.code === code); return m ? genForm(m, 'mode') : '404'; },
  'tool': (code) => { const x = state.catalog.tools.find(x => x.code === code); return x ? genForm(x, 'tool') : '404'; },
  'projects': () => pageProjects(),
  'pricing': () => `<h2>${t('pricing_title')}</h2><p class="muted" style="margin-top:6px">${state.lang === 'en' ? 'Pay by Vodafone Cash or InstaPay. Your plan is activated after the transfer is confirmed.' : 'الدفع عبر فودافون كاش أو إنستا باي. تفعل الخطة بعد تأكيد التحويل.'}</p><div class="grid cols3" style="margin-top:18px">${plansHTML()}</div>`,
  'support': () => pageSupport(),
  'ticket': (id) => pageTicket(id),
  'notifications': () => pageNotifications(),
  'checkout': (code) => pageCheckout(code),
  'payments': () => pageMyPayments(),
  'profile': () => pageProfile(),
  'advisor': () => pageAdvisor(),
  'finance': () => pageFinance(),
  'crm': () => pageCrm(),
  'documents': () => pageDocuments(),
  'board': () => pageBoard(),
  'skills': () => pageSkills(),
  'skilluser': (id) => pageSkillUser(id),
  'workspaces': () => pageWorkspaces(),
  'workspace': (id) => pageWorkspaceDetail(id),
  'admin': (tab) => pageAdmin(tab),
};

async function render() {
  renderNav();
  applyStaticI18n();
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const route = parts[0] || '';
  const arg = parts[1];
  const app = document.getElementById('app');
  const fn = routes[route];
  let html;
  try { html = fn ? await fn(arg) : '<div class="card"><h2>404</h2></div>'; }
  catch (e) { html = `<div class="msg error">${esc(e.message)}</div>`; }
  app.innerHTML = html;
  // wire forms
  const af = document.getElementById('auth-form');
  if (af) af.addEventListener('submit', (ev) => submitAuth(route, ev));
  const gf = document.getElementById('gen-form');
  if (gf) {
    const kind = route === 'mode' ? 'mode' : 'tool';
    const entry = (kind === 'mode' ? state.catalog.modes : state.catalog.tools).find(x => x.code === arg);
    gf.addEventListener('submit', (ev) => submitGen(entry, kind, ev));
  }
  const tf = document.getElementById('ticket-form');
  if (tf) tf.addEventListener('submit', submitTicket);
  const kf = document.getElementById('task-form');
  if (kf) kf.addEventListener('submit', submitTask);
  const rf = document.getElementById('reply-form');
  if (rf) rf.addEventListener('submit', submitReply);
  const pf = document.getElementById('profile-form');
  if (pf) pf.addEventListener('submit', saveProfile);
  const vf = document.getElementById('advisor-form');
  if (vf) vf.addEventListener('submit', submitAdvisor);
  const ff = document.getElementById('finance-form');
  if (ff) ff.addEventListener('submit', submitFinance);
  const cf = document.getElementById('crm-form');
  if (cf) cf.addEventListener('submit', submitCrm);
  const df = document.getElementById('doc-form');
  if (df) df.addEventListener('submit', submitDoc);
  const bf = document.getElementById('board-form');
  if (bf) bf.addEventListener('submit', submitBoard);
  const sf = document.getElementById('skills-form');
  if (sf) sf.addEventListener('submit', submitSkillsProfile);
  const of = document.getElementById('opp-form');
  if (of) of.addEventListener('submit', submitOpp);
  const rvf = document.getElementById('review-form');
  if (rvf) rvf.addEventListener('submit', submitReview);
  const wcf = document.getElementById('ws-create');
  if (wcf) wcf.addEventListener('submit', submitWsCreate);
  document.getElementById('engine-note').textContent = t('disclaimer');
}

// ---------- Phase 1: guided new-project wizard + autosave ----------
const WIZ_Q = [
  { k: 'idea', type: 'textarea', req: 1, ar: 'إيه فكرة مشروعك؟', en: 'What is your business idea?', har: 'اكتبها في سطر أو اتنين. مفيش إجابة غلط.', hen: 'One or two lines is enough. There is no wrong answer.' },
  { k: 'market', type: 'text', ar: 'هتشتغل في أنهي بلد أو مدينة؟', en: 'Which country or city will you work in?', har: 'مثال: الزقازيق، مصر', hen: 'Example: Zagazig, Egypt' },
  { k: 'budget', type: 'number', ar: 'كام رأس المال اللي معاك؟', en: 'How much starting capital do you have?', har: 'اكتب رقم بس. لو معاكش حاجة اكتب 0.', hen: 'Numbers only. Write 0 if you have none.' },
  { k: 'currency', type: 'choice', opts: ['EGP', 'SAR', 'AED', 'USD'], ar: 'بأنهي عملة؟', en: 'In which currency?' },
  { k: 'skills', type: 'text', ar: 'إيه خبرتك أو مهاراتك؟', en: 'What are your skills or experience?', har: 'مثال: تصميم، بيع، طبخ، برمجة. ولو مفيش اكتب مبتدئ.', hen: 'Example: design, sales, cooking. Write "beginner" if none.' },
  { k: 'time', type: 'choice', opts: ['1-2', '3-5', '6+'], ar: 'كام ساعة في اليوم تقدر تشتغل؟', en: 'How many hours a day can you work?' },
  { k: 'team', type: 'choice', opts: ['لوحدي', 'مع فريق'], optsen: ['Alone', 'With a team'], ar: 'هتشتغل لوحدك ولا مع فريق؟', en: 'Alone or with a team?' },
  { k: 'goal', type: 'choice', opts: ['دخل إضافي', 'شغل بدوام كامل', 'مشروع كبير يكبر'], optsen: ['Extra income', 'Full-time work', 'A big growing business'], ar: 'إيه هدفك من المشروع؟', en: 'What is your goal?' },
  { k: 'audience', type: 'text', ar: 'مين هو عميلك؟', en: 'Who is your customer?', har: 'مثال: طلاب، ستات، أصحاب محلات.', hen: 'Example: students, women, shop owners.' },
];
function wizGet() { try { return JSON.parse(localStorage.getItem('ab_wiz')) || { step: 0, a: {} }; } catch (e) { return { step: 0, a: {} }; } }
function wizSave(w) { localStorage.setItem('ab_wiz', JSON.stringify(w)); }
function wizInProgress() { const w = wizGet(); return !w.done && (w.step > 0 || (w.a && w.a.idea)); }
function pageWizard() {
  const ar = state.lang === 'ar', w = wizGet();
  if (w.done) { w.step = 0; w.done = false; w.a = {}; wizSave(w); }
  const i = Math.min(w.step || 0, WIZ_Q.length - 1), q = WIZ_Q[i], val = (w.a && w.a[q.k]) || '';
  const pct = Math.round((i / WIZ_Q.length) * 100);
  let field;
  if (q.type === 'choice') field = `<div class="wiz-choices">${q.opts.map((o, j) => `<button type="button" class="btn ${o === val ? '' : 'ghost'} wiz-opt" data-v="${esc(o)}" onclick="wizPick(this)">${esc(ar ? o : ((q.optsen || q.opts)[j]))}</button>`).join('')}</div>`;
  else if (q.type === 'textarea') field = `<textarea id="wiz-in" rows="4" class="wiz-in" oninput="wizType(this.value)">${esc(val)}</textarea>`;
  else field = `<input id="wiz-in" class="wiz-in" type="${q.type === 'number' ? 'number' : 'text'}" value="${esc(val)}" oninput="wizType(this.value)" onkeydown="if(event.key==='Enter'){wizNext()}">`;
  return `<div class="wiz"><div class="wiz-top"><span>${ar ? 'السؤال' : 'Question'} ${i + 1} ${ar ? 'من' : 'of'} ${WIZ_Q.length}</span><span class="muted">${ar ? 'بيتحفظ تلقائيًا ✓' : 'Saved automatically ✓'}</span></div>
  <div class="wiz-bar"><div style="width:${pct}%"></div></div>
  <div class="card wiz-card"><h2>${esc(ar ? q.ar : q.en)}</h2><p class="muted">${esc(ar ? (q.har || '') : (q.hen || ''))}</p>${field}
  <div id="wiz-msg" class="msg error" style="display:none;margin-top:10px"></div>
  <div class="wiz-nav">${i > 0 ? `<button class="btn ghost" type="button" onclick="wizBack()">${ar ? 'رجوع' : 'Back'}</button>` : '<span></span>'}
  <button class="btn wiz-next" type="button" onclick="wizNext()">${i === WIZ_Q.length - 1 ? (ar ? 'تمام، جهّز الخطة ✓' : 'Done, prepare my plan ✓') : (ar ? 'التالي' : 'Next')}</button></div></div></div>`;
}
function wizType(v) { const w = wizGet(); w.a = w.a || {}; w.a[WIZ_Q[Math.min(w.step || 0, WIZ_Q.length - 1)].k] = v; wizSave(w); }
function wizPick(btn) { wizType(btn.dataset.v); wizNext(); }
function wizBack() { const w = wizGet(); w.step = Math.max(0, (w.step || 0) - 1); wizSave(w); render(); }
function wizNext() {
  const w = wizGet(), i = Math.min(w.step || 0, WIZ_Q.length - 1), q = WIZ_Q[i];
  const v = ((w.a || {})[q.k] || '').toString().trim();
  if (q.req && !v) { const m = document.getElementById('wiz-msg'); m.style.display = 'block'; m.textContent = state.lang === 'ar' ? 'اكتب إجابتك الأول.' : 'Please write your answer first.'; return; }
  if (i < WIZ_Q.length - 1) { w.step = i + 1; wizSave(w); render(); return; }
  const a = w.a || {};
  const extra = [a.skills && ('مهاراتي: ' + a.skills), a.time && ('وقتي: ' + a.time + ' ساعة يوميًا'), a.team && ('الشغل: ' + a.team), a.goal && ('هدفي: ' + a.goal)].filter(Boolean).join(' | ');
  const draft = { idea: (a.idea || '') + (extra ? '\n\n' + extra : ''), audience: a.audience || '', market: a.market || '', budget: a.budget || '', currency: a.currency || '', channel: '' };
  localStorage.setItem('ab_draft_#/mode/launch', JSON.stringify(draft));
  w.done = true; wizSave(w);
  location.hash = '#/mode/launch';
}
document.addEventListener('input', (e) => {
  const f = e.target && e.target.form;
  if (!f || f.id !== 'gen-form' || !e.target.name) return;
  const k = 'ab_draft_' + location.hash.split('?')[0]; let d = {};
  try { d = JSON.parse(localStorage.getItem(k)) || {}; } catch (er) {}
  d[e.target.name] = e.target.value; localStorage.setItem(k, JSON.stringify(d));
});
function restoreDraft() {
  const f = document.getElementById('gen-form');
  if (!f || f.dataset.restored) return;
  f.dataset.restored = '1';
  let d = null; try { d = JSON.parse(localStorage.getItem('ab_draft_' + location.hash.split('?')[0])); } catch (e) {}
  if (!d) return;
  let n = 0;
  for (const [k, v] of Object.entries(d)) { const el = f.elements[k]; if (el && v && !el.value) { el.value = v; n++; } }
  if (n) f.insertAdjacentHTML('afterbegin', `<div class="msg ok" style="margin-bottom:10px">${state.lang === 'ar' ? 'رجّعنا لك اللي كتبته قبل كده ✓ (بيتحفظ تلقائيًا)' : 'We restored what you wrote earlier ✓ (autosaved)'}</div>`);
}
new MutationObserver(restoreDraft).observe(document.getElementById('app'), { childList: true });
routes['wizard'] = () => pageWizard();

window.addEventListener('hashchange', render);
document.getElementById('lang-toggle').addEventListener('click', () => setLang(state.lang === 'ar' ? 'en' : 'ar'));

(async function boot() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.getElementById('lang-toggle').textContent = state.lang === 'ar' ? 'EN' : 'ع';
  const [catalog, plans] = await Promise.all([api('/catalog'), api('/billing/plans')]);
  state.catalog = catalog; state.plans = plans.plans;
  await refreshMe();
  render();
})();
