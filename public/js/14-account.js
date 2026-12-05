// EDARA Phase 4: account center (#/account) - subscription state, usage, referral, coming-soon plans.
(function () {
  const L = (ar, en) => (state.lang === 'en' ? en : ar);
  const money = (n, cur) => (typeof fmtMoney === 'function' ? fmtMoney(Number(n) || 0, cur || (state.user && state.user.currency) || 'EGP') : (Number(n) || 0) + ' ' + (cur || 'EGP'));
  let A = null;

  // capture ?ref=CODE from any entry page so a new signup can claim it after login
  try {
    const q = new URLSearchParams(location.search || '');
    const r = (q.get('ref') || '').trim().toUpperCase();
    if (r) localStorage.setItem('edara_ref', r.slice(0, 12));
  } catch (e) {}

  async function load() {
    A = await api('/account');
    return A;
  }

  function planCard(a) {
    const sub = a.subscription;
    const p = a.plan || {};
    if (!sub) {
      return `<div class="card"><h3>${esc(L('خطتك الحالية', 'Current plan'))}: ${esc(L(p.name_ar || 'مجاني', p.name_en || 'Free'))}</h3>
        <p class="muted">${esc(L('أنت على الباقة المجانية. الكريدت الشهري: ', 'You are on the free plan. Monthly credits: '))}${esc(String(p.credits_monthly == null ? '—' : p.credits_monthly))}</p>
        <a class="btn" href="#/pricing">${esc(L('ترقية الباقة', 'Upgrade'))}</a></div>`;
    }
    const dl = sub.days_left;
    const pctLeft = dl == null ? 0 : Math.max(0, Math.min(100, Math.round((dl / 30) * 100)));
    const canceled = sub.status === 'canceled';
    return `<div class="card">
      <div class="toolbar"><h3 style="margin:0">${esc(L(sub.name_ar || sub.plan_code, sub.name_en || sub.plan_code))}</h3>
        <span class="badge ${canceled ? '' : 'gold'}">${esc(canceled ? L('ملغي - بدون تجديد', 'Cancelled - no renewal') : L('نشط', 'Active'))}</span></div>
      <p class="muted">${esc(L('السعر الشهري', 'Monthly price'))}: ${esc(money(sub.price_monthly))}</p>
      <p>${esc(L('ينتهي في', 'Ends on'))}: <b>${esc(String(sub.ends_at || '—').slice(0, 10))}</b>${dl == null ? '' : ' · ' + esc(L('متبقي ', 'left: ')) + '<b>' + esc(String(dl)) + '</b> ' + esc(L('يوم', 'days'))}</p>
      <div style="height:8px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden"><div style="height:100%;width:${pctLeft}%;background:var(--gold,#c9a227)"></div></div>
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn" href="#/checkout/${esc(sub.plan_code || 'professional')}">${esc(L('تجديد / ترقية', 'Renew or upgrade'))}</a>
        ${canceled ? '' : `<button class="btn ghost" onclick="ACC.cancel()">${esc(L('إلغاء التجديد', 'Stop renewal'))}</button>`}
        <a class="btn ghost" href="#/payments">${esc(L('مدفوعاتي', 'My payments'))}</a>
      </div>
      <div id="acc-msg" style="margin-top:10px"></div>
      <p class="muted" style="font-size:.8rem;margin-top:10px">${esc(L('الدفع يدوي عبر فودافون كاش أو إنستا باي، وبيتفعل بعد مراجعة التحويل. إلغاء التجديد بيوقف التجديد فقط، والوصول بيفضل لحد نهاية الفترة المدفوعة.', 'Payment is manual via Vodafone Cash or InstaPay and activates after review. Stopping renewal only stops the next charge; access continues to the end of the paid period.'))}</p>
    </div>`;
  }

  function usageCard(a) {
    const u = a.usage_today || {};
    const lim = a.plan || {};
    const row = (label, used, limit) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)">
      <span>${esc(label)}</span><span class="muted">${esc(String(used))} / ${limit < 0 ? esc(L('غير محدود', 'unlimited')) : esc(String(limit))}</span></div>`;
    return `<div class="card"><h3>${esc(L('الاستهلاك', 'Usage'))}</h3>
      <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.08)">
        <span>${esc(L('رصيد الكريدت', 'Credit balance'))}</span><b>${esc(String(a.credits.balance))}</b></div>
      ${row(L('توليد خطط ومشاريع اليوم', 'Plan generations today'), u.mode || 0, lim.generations_limit == null ? -1 : lim.generations_limit)}
      ${row(L('أدوات اليوم', 'Tools today'), u.tool || 0, lim.tools_limit == null ? -1 : lim.tools_limit)}
      ${row(L('مستندات اليوم', 'Documents today'), u.doc || 0, lim.tools_limit == null ? -1 : lim.tools_limit)}
      ${row(L('مجلس الإدارة اليوم', 'Board runs today'), u.board || 0, lim.generations_limit == null ? -1 : lim.generations_limit)}
      ${row(L('محادثات المستشار اليوم', 'Advisor chats today'), u.advisor || 0, lim.generations_limit == null ? -1 : lim.generations_limit)}
      <p class="muted" style="font-size:.8rem;margin-top:10px">${esc(L('إجمالي ما استخدمته', 'Total used'))}: ${esc(String(a.credits.used))} · ${esc(L('إجمالي ما حصلت عليه', 'Total earned'))}: ${esc(String(a.credits.earned))}</p>
    </div>`;
  }

  function referralCard(a) {
    const r = a.referral || {};
    return `<div class="card"><h3>${esc(L('نظام الإحالة', 'Referral program'))}</h3>
      <p>${esc(L('كودك', 'Your code'))}: <b style="letter-spacing:1px">${esc(r.code || '—')}</b></p>
      <p class="muted" style="font-size:.85rem;word-break:break-all">${esc(r.link || '')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button class="btn ghost sm" onclick="ACC.copy('${esc(r.link || '')}')">${esc(L('انسخ الرابط', 'Copy link'))}</button>
        <a class="btn ghost sm" href="#/profile">${esc(L('بياناتي', 'My profile'))}</a>
      </div>
      <p style="margin-top:12px">${esc(L('دعوات مسجلة', 'Invites'))}: <b>${esc(String(r.invites || 0))}</b> · ${esc(L('مكافآت ممنوحة', 'Rewards granted'))}: <b>${esc(String(r.rewarded || 0))}</b></p>
      <p class="muted" style="font-size:.82rem">${esc(L('المكافأة: ', 'Reward: '))}${esc(String(r.reward_referrer || 0))} ${esc(L('كريدت لك بعد أول دفعة معتمدة لصديقك، و', ' credits for you after your friend\'s first approved payment, and '))}${esc(String(r.reward_referred || 0))} ${esc(L('كريدت له. مفيش مكافأة على مجرد التسجيل.', ' credits for them. No reward for a signup alone.'))}</p>
      ${r.referred_by ? `<p class="muted" style="font-size:.82rem">${esc(L('أنت مسجل بكود', 'You signed up with code'))}: <b>${esc(r.referred_by.code || '')}</b> (${esc(r.referred_by.status || '')})</p>` : ''}
      <div id="acc-ref-msg" style="margin-top:8px"></div>
    </div>`;
  }

  function comingSoonCard() {
    return `<div class="card"><h3>${esc(L('باقات الفرق والمؤسسات', 'Team and Enterprise'))}</h3>
      <p class="muted">${esc(L('Team و Enterprise قريبًا. مش متاحة للشراء دلوقتي، ومش هتظهر كباقة قابلة للاشتراك لحد ما تطلق فعليًا.', 'Team and Enterprise are coming soon. They are not purchasable now and will not appear as a buyable plan until they actually launch.'))}</p>
      <span class="badge">${esc(L('قريبًا', 'Coming soon'))}</span></div>`;
  }

  async function pageAccount() {
    if (!state.user) return `<div class="card"><p>${esc(L('سجل الدخول الأول.', 'Please sign in first.'))}</p></div>`;
    let a = A;
    if (!a) { try { a = await load(); } catch (e) { return `<div class="card"><p class="muted">${esc(L('تعذر تحميل بيانات الحساب.', 'Could not load account data.'))}</p></div>`; } }
    // claim a stored referral code once, if any
    let claimNote = '';
    try {
      const pending = localStorage.getItem('edara_ref');
      if (pending && !a.referral.referred_by) {
        try { await api('/account', { body: { action: 'claim_ref', code: pending } }); localStorage.removeItem('edara_ref'); claimNote = L('تم تسجيل كود الإحالة.', 'Referral code recorded.'); a = await load(); }
        catch (e) { if (e && (e.error === 'already_referred' || e.error === 'unknown_code')) localStorage.removeItem('edara_ref'); }
      }
    } catch (e) {}
    return `
    <div class="toolbar"><h2>${esc(L('الاشتراك والحساب', 'Subscription and account'))}</h2><a class="btn ghost sm" href="#/dash">${esc(L('لوحة التحكم', 'Dashboard'))}</a></div>
    ${claimNote ? `<p class="muted" style="color:var(--ok)">${esc(claimNote)}</p>` : ''}
    <div class="grid cols2">${planCard(a)}${usageCard(a)}</div>
    <div class="grid cols2" style="margin-top:16px">${referralCard(a)}${comingSoonCard()}</div>
    <p class="muted" style="font-size:.8rem;margin-top:14px">${esc(L('كل الأرقام دي من حسابك داخل إدارة. مفيش أي خصم أو مكافأة بتتحسب غير بعد تحقق فعلي.', 'These figures come from your own EDARA account. No discount or reward is counted without real verification.'))}</p>`;
  }

  window.ACC = {
    cancel: async () => {
      if (!window.confirm(L('متأكد إنك عايز توقف التجديد؟ الوصول هيفضل لحد نهاية الفترة المدفوعة.', 'Stop renewal? Access continues to the end of the paid period.'))) return;
      const msg = document.getElementById('acc-msg');
      try { const r = await api('/account', { body: { action: 'cancel_subscription' } }); if (r && r.ok) { A = null; render(); } else if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc((r && (r.error || r.detail)) || 'failed')}</p>`; }
      catch (e) { if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc((e && (e.error || e.detail)) || 'failed')}</p>`; }
    },
    copy: (link) => {
      try { navigator.clipboard.writeText(link); const m = document.getElementById('acc-ref-msg'); if (m) m.innerHTML = `<p class="muted" style="color:var(--ok)">${esc(L('تم النسخ.', 'Copied.'))}</p>`; } catch (e) {}
    },
  };

  if (typeof routes === 'object' && routes) {
    routes['account'] = () => pageAccount();
    const _ai = routes['ai'];
    if (typeof _ai === 'function') {
      routes['ai'] = async () => {
        const h = await _ai();
        return h + `<h2 class="section-title">${esc(L('اشتراكك وإحالاتك', 'Your subscription and referrals'))}</h2>
        <div class="grid cols3"><div class="card"><h3>💳 ${esc(L('الاشتراك والحساب', 'Subscription and account'))}</h3><p>${esc(L('الاستهلاك، الأيام المتبقية، الإلغاء، وكود الإحالة.', 'Usage, days left, cancellation and your referral code.'))}</p><a class="btn ghost sm" href="#/account">${esc(L('افتح', 'Open'))}</a></div></div>`;
      };
    }
  }
})();
