// EDARA | إدارة - SPA core: i18n, router, API, landing, auth
const state = { lang: localStorage.getItem('ab_lang') || 'ar', user: null, catalog: null, plans: [] };

const STR = {
  ar: {
    tagline: 'فكّر. خطّط. أدر. انطلق.',
    skip_link: 'تخطَّ إلى المحتوى', footer_tools: 'الأدوات المجانية', footer_services: 'الخدمات', footer_pricing: 'الأسعار', footer_account: 'الاشتراك', footer_privacy: 'الخصوصية', footer_terms: 'الشروط',
    login: 'تسجيل الدخول', register: 'إنشاء حساب', logout: 'خروج', dashboard: 'لوحة التحكم', tools: 'الأدوات', pricing: 'الباقات', support: 'الدعم', admin: 'الإدارة',
    hero_title_1: 'فكّر. خطّط.', hero_title_2: 'أدر.', hero_title_3: 'انطلق.',
    hero_sub: 'إدارة ذكية لمشروعك: خطة وهوية وتسويق وأدوات جاهزة للتنفيذ، بالعربية والإنجليزية.',
    cta_start: 'أنشئ مشروعك الآن', cta_plans: 'شوف الخطط',
    how_title: 'كيف يعمل', how1: 'اكتب فكرتك', how1d: 'جملة واحدة تكفي للبدء', how2: 'اختر الوضع أو الأداة', how2d: '11 وضع توليد و27 أداة متخصصة', how3: 'احصل على خطة جاهزة', how3d: 'نتائج منظمة قابلة للتعديل والحفظ',
    tools_title: 'أدوات الأعمال', modes_title: 'أوضاع التوليد', pricing_title: 'خطط الأسعار', faq_title: 'الأسئلة الشائعة',
    month: 'شهريًا', year: 'سنويًا', free: 'مجاني', choose: 'اختر الخطة', current_plan: 'خطتك الحالية', pending: 'قيد المراجعة',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', name: 'الاسم', have_account: 'عندك حساب؟', need_account: 'جديد هنا؟',
    welcome: 'أهلاً', new_business: 'مشروع جديد', my_projects: 'مشاريعي', credits: 'رصيد الذكاء', plan: 'الخطة', usage_today: 'استخدام اليوم',
    generate: 'ولّد', save: 'حفظ', saved: 'اتحفظ', engine_local: 'محرك محلي (وضع بدون مفتاح AI)', engine_ai: 'مدعوم بالذكاء الاصطناعي',
    upgrade_needed: 'وصلت لحد خطتك. رقّي للمتابعة.', login_first: 'سجّل دخولك الأول',
    faq: [
      ['هل النتائج مضمونة؟', 'لا. المنصة تنتج خططًا وأدوات استرشادية منظمة. القرار والتنفيذ عليك، ولا نعد بأرباح.'],
      ['هل أحتاج خبرة تقنية؟', 'لا. اكتب فكرتك بجملة والمنصة تبني الباقي.'],
      ['هل بياناتي خاصة؟', 'نعم. كل حساب معزول ولا يرى أحد مشاريعك غيرك.'],
      ['هل يعمل بالعربية؟', 'نعم، الواجهة عربية بالكامل (RTL) مع دعم الإنجليزية.'],
    ],
    disclaimer: 'النتائج المولدة استرشادية وليست نصيحة مالية أو ضمانًا للربح.',
    notifications: 'الإشعارات', tasks: 'المهام', kb: 'قاعدة المعرفة', my_tickets: 'تذاكري', new_ticket: 'تذكرة جديدة',
    settings: 'الإعدادات', users: 'المستخدمون', payments: 'المدفوعات', audit: 'سجل التدقيق', stats: 'إحصاءات', plans_admin: 'الخطط',
    approve: 'تأكيد الدفع', reject: 'رفض', refund: 'استرداد', reply: 'رد', close: 'إغلاق',
    edit: 'تعديل', edit_done: 'تم التعديل', copy: 'نسخ', copied: 'اتنسخ', download: 'تحميل', print_pdf: 'طباعة / PDF',
    crm: 'العملاء والمبيعات', stage_lead: 'مهتم', stage_contacted: 'تم التواصل', stage_negotiation: 'تفاوض', stage_customer: 'عميل', stage_lost: 'ضاع', pipeline: 'قيمة الصفقات المفتوحة', followups_due: 'متابعات مستحقة اليوم', add_contact: 'أضف عميلًا/مهتمًا', phone: 'الهاتف', value_est: 'قيمة متوقعة', source: 'المصدر', next_followup: 'المتابعة القادمة', no_contacts: 'لا جهات بعد — أضف أول عميل محتمل',
    finance: 'المالية', revenue: 'الإيرادات', expenses: 'المصاريف', net_profit: 'صافي الربح', add_entry: 'أضف قيدًا', kind: 'النوع', amount: 'المبلغ', category: 'البند', note: 'ملاحظة', date: 'التاريخ', monthly: 'آخر 6 شهور', no_entries: 'لا قيود بعد — أضف أول قيد من واقع عملك', break_even: 'نقطة التعادل الشهرية = المصاريف الشهرية ÷ هامش الربح لكل عملية',
    advisor: 'المستشار الذكي', advisor_sub: 'اسأل عن فكرتك أو مشروعك — الإجابات من الذكاء الاصطناعي الحقيقي وبتخص رصيدك', advisor_setup: 'المستشار غير مفعّل بعد: يحتاج مفتاح ذكاء اصطناعي (الإدارة ← الإعدادات ← ai_api_key). باقي الأدوات تعمل بالمحرك المحلي.', advisor_down: 'المستشار مشغول حاليًا (ضغط على مزوّد الذكاء). جرّب بعد قليل.', type_message: 'اكتب رسالتك…',
    add_task: 'أضف مهمة', due_date: 'تاريخ الاستحقاق', no_items: 'لا يوجد عناصر بعد', profile: 'الملف الشخصي', country: 'البلد', city: 'المدينة', currency: 'العملة', send: 'إرسال', open_thread: 'عرض المحادثة',
    documents: 'مركز المستندات', doc_sub: 'عروض عمل وعروض أسعار وعقود من بياناتك — تتولد، تتعدل، وتتطبع', new_document: 'مستند جديد', doc_kind: 'نوع المستند',
    kind_proposal: 'عرض عمل / مقترح', kind_quotation: 'عرض سعر', kind_contract: 'عقد خدمات',
    sender: 'اسمك / شركتك', client: 'اسم العميل', scope: 'نطاق العمل', need: 'احتياج العميل', timeline: 'المدة / خطة التنفيذ', cost: 'التكلفة', why: 'لماذا أنت (نقاط القوة)',
    items: 'البنود', items_hint: 'كل سطر: الوصف | الكمية | سعر الوحدة', validity: 'صلاحية العرض', payment_terms: 'شروط الدفع', duration: 'مدة العقد', ref: 'رقم مرجعي (اختياري)',
    no_documents: 'لا مستندات بعد — ولّد أول مستند', save_edits: 'حفظ التعديلات', open_doc: 'فتح', edit_source_hint: 'عدّل النص مباشرة ثم احفظ التعديلات', my_documents: 'مستنداتي',
    board: 'مجلس الإدارة الذكي', board_sub: 'أربعة أعضاء مجلس (CEO، CFO، CMO، COO) يحللون نشاطك بتسلسل منسّق ويصدرون قرارًا موحدًا — توصيات استشارية فقط، لا إجراءات تنفيذية', run_board: 'اجمع المجلس',
    business_name: 'نشاطك / فكرتك', stage: 'المرحلة الحالية', challenge: 'أكبر تحدٍ الآن', market: 'السوق', extra_notes: 'معلومات إضافية (أرقام، ميزانية…)',
    skills: 'اقتصاد المهارات', skills_sub: 'ملفات مهنية، فرص، ومطابقة حقيقية بين الاحتياج والمهارات', my_profile: 'ملفي المهني', role_type: 'النوع',
    role_entrepreneur: 'رائد أعمال', role_freelancer: 'فريلانسر', role_professional: 'محترف', role_investor: 'مستثمر', role_business_owner: 'صاحب عمل', role_team: 'فريق ستارتب',
    skills_label: 'مهاراتك (مفصولة بفواصل)', bio: 'نبذة', portfolio: 'رابط أعمالك', availability: 'الحالة', avail_available: 'متاح', avail_busy: 'مشغول', avail_not_available: 'غير متاح',
    directory: 'دليل المواهب', search_skills: 'ابحث بمهارة أو اسم…', opportunities: 'الفرص', post_opportunity: 'انشر فرصة', title_label: 'العنوان',
    opp_project: 'مشروع', opp_freelance: 'عمل حر', opp_cofounder: 'شريك مؤسس', opp_investment: 'استثمار', opp_hiring: 'توظيف', budget: 'الميزانية', skills_needed: 'المهارات المطلوبة',
    find_matches: 'المطابقات', match_score: 'التطابق', matched_skills: 'متطابقة', missing_skills: 'ناقصة', my_matches: 'فرص تناسب مهاراتي',
    no_profile_yet: 'أنشئ ملفك المهني من الأسفل لتحصل على مطابقات', reviews: 'التقييمات', add_review: 'أضف تقييمك', rating: 'التقييم (1-5)',
    community_reviews_note: 'تقييمات مجتمعية من مستخدمي المنصة — ليست توثيقًا لتعاملات مالية', close_opp: 'إغلاق الفرصة', reopen_opp: 'إعادة فتح',
    matching_method: 'مطابقة حتمية بحسب تقاطع المهارات — لا ادعاء AI', view_profile: 'عرض الملف', no_opps: 'لا فرص مفتوحة بعد — انشر أول فرصة', no_profiles: 'لا ملفات بعد — كن أول من ينشئ ملفه',
    workspaces: 'مساحات العمل', new_workspace: 'مساحة عمل جديدة', workspace_name: 'اسم المساحة', members: 'الأعضاء', add_member: 'أضف عضوًا',
    member_email: 'بريد العضو (مسجل بالمنصة)', role_owner: 'مالك', role_admin: 'مشرف', role_member: 'عضو', attach_project: 'أنقل مشروعًا للمساحة',
    workspace_projects: 'مشاريع المساحة', no_workspaces: 'لا مساحات عمل بعد — أنشئ أول مساحة', user_not_found: 'هذا البريد غير مسجل بالمنصة',
    email_off_note: 'إشعارات البريد الخارجي غير مفعّلة: تحتاج مفاتيح SMTP من لوحة الإدارة ← الإعدادات (smtp_host, smtp_port, smtp_user, smtp_from). إشعاراتك داخل المنصة تعمل الآن.',
  },
  en: {
    tagline: 'Think. Plan. Manage. Launch.',
    skip_link: 'Skip to content', footer_tools: 'Free tools', footer_services: 'Services', footer_pricing: 'Pricing', footer_account: 'Subscription', footer_privacy: 'Privacy', footer_terms: 'Terms',
    login: 'Log in', register: 'Sign up', logout: 'Log out', dashboard: 'Dashboard', tools: 'Tools', pricing: 'Pricing', support: 'Support', admin: 'Admin',
    hero_title_1: 'Think. Plan.', hero_title_2: 'Manage.', hero_title_3: 'Launch.',
    hero_sub: 'Smart management for your business: plan, brand, marketing and ready-to-use tools, in Arabic and English.',
    cta_start: 'Create your business', cta_plans: 'See plans',
    how_title: 'How it works', how1: 'Write your idea', how1d: 'One sentence is enough to start', how2: 'Pick a mode or tool', how2d: '11 generation modes and 27 specialized tools', how3: 'Get a ready plan', how3d: 'Structured results you can edit and save',
    tools_title: 'Business tools', modes_title: 'Generation modes', pricing_title: 'Pricing', faq_title: 'FAQ',
    month: '/month', year: '/year', free: 'Free', choose: 'Choose plan', current_plan: 'Current plan', pending: 'Under review',
    email: 'Email', password: 'Password', name: 'Name', have_account: 'Have an account?', need_account: 'New here?',
    welcome: 'Welcome', new_business: 'New business', my_projects: 'My projects', credits: 'AI credits', plan: 'Plan', usage_today: 'Today\'s usage',
    generate: 'Generate', save: 'Save', saved: 'Saved', engine_local: 'Local engine (no AI key configured)', engine_ai: 'Powered by AI',
    upgrade_needed: 'You hit your plan limit. Upgrade to continue.', login_first: 'Log in first',
    faq: [
      ['Are results guaranteed?', 'No. The platform produces structured guidance. Decisions and execution are yours; we never promise profit.'],
      ['Do I need technical skills?', 'No. Write your idea in one sentence and the platform builds the rest.'],
      ['Is my data private?', 'Yes. Every account is isolated; only you can see your projects.'],
      ['Does it work in Arabic?', 'Yes, a full RTL Arabic interface plus English.'],
    ],
    disclaimer: 'Generated results are guidance, not financial advice or a guarantee of profit.',
    notifications: 'Notifications', tasks: 'Tasks', kb: 'Knowledge base', my_tickets: 'My tickets', new_ticket: 'New ticket',
    settings: 'Settings', users: 'Users', payments: 'Payments', audit: 'Audit log', stats: 'Stats', plans_admin: 'Plans',
    approve: 'Approve payment', reject: 'Reject', refund: 'Refund', reply: 'Reply', close: 'Close',
    edit: 'Edit', edit_done: 'Done editing', copy: 'Copy', copied: 'Copied', download: 'Download', print_pdf: 'Print / PDF',
    crm: 'CRM & Sales', stage_lead: 'Lead', stage_contacted: 'Contacted', stage_negotiation: 'Negotiation', stage_customer: 'Customer', stage_lost: 'Lost', pipeline: 'Open pipeline value', followups_due: 'Follow-ups due today', add_contact: 'Add contact', phone: 'Phone', value_est: 'Estimated value', source: 'Source', next_followup: 'Next follow-up', no_contacts: 'No contacts yet - add your first lead',
    finance: 'Finance', revenue: 'Revenue', expenses: 'Expenses', net_profit: 'Net profit', add_entry: 'Add entry', kind: 'Type', amount: 'Amount', category: 'Category', note: 'Note', date: 'Date', monthly: 'Last 6 months', no_entries: 'No entries yet - add your first real one', break_even: 'Monthly break-even = monthly expenses ÷ profit margin per sale',
    advisor: 'AI Advisor', advisor_sub: 'Ask about your idea or business - answers come from real AI and use your credits', advisor_setup: 'The advisor is not configured yet: it needs an AI key (Admin - Settings - ai_api_key). All other tools work on the local engine.', advisor_down: 'The advisor is busy right now (provider demand). Try again shortly.', type_message: 'Type your message…',
    add_task: 'Add task', due_date: 'Due date', no_items: 'Nothing here yet', profile: 'Profile', country: 'Country', city: 'City', currency: 'Currency', send: 'Send', open_thread: 'Open conversation',
    documents: 'Document Center', doc_sub: 'Proposals, quotations and contracts built from your data - generate, edit and print', new_document: 'New document', doc_kind: 'Document type',
    kind_proposal: 'Business proposal', kind_quotation: 'Quotation', kind_contract: 'Service contract',
    sender: 'Your name / company', client: 'Client name', scope: 'Scope of work', need: 'Client need', timeline: 'Timeline / plan', cost: 'Cost', why: 'Why you (strengths)',
    items: 'Items', items_hint: 'Each line: description | qty | unit price', validity: 'Offer validity', payment_terms: 'Payment terms', duration: 'Contract duration', ref: 'Reference no. (optional)',
    no_documents: 'No documents yet - generate your first one', save_edits: 'Save edits', open_doc: 'Open', edit_source_hint: 'Edit the text directly, then save', my_documents: 'My documents',
    board: 'AI Board of Agents', board_sub: 'Four board members (CEO, CFO, CMO, COO) analyze your business in a coordinated sequence and issue a unified decision - advisory recommendations only, nothing is executed', run_board: 'Convene the board',
    business_name: 'Your business / idea', stage: 'Current stage', challenge: 'Biggest challenge now', market: 'Market', extra_notes: 'Extra info (figures, budget...)',
    skills: 'Skills Economy', skills_sub: 'Professional profiles, opportunities, and real matching between needs and skills', my_profile: 'My profile', role_type: 'Type',
    role_entrepreneur: 'Entrepreneur', role_freelancer: 'Freelancer', role_professional: 'Professional', role_investor: 'Investor', role_business_owner: 'Business owner', role_team: 'Startup team',
    skills_label: 'Your skills (comma separated)', bio: 'Bio', portfolio: 'Portfolio link', availability: 'Availability', avail_available: 'Available', avail_busy: 'Busy', avail_not_available: 'Not available',
    directory: 'Talent directory', search_skills: 'Search by skill or name...', opportunities: 'Opportunities', post_opportunity: 'Post an opportunity', title_label: 'Title',
    opp_project: 'Project', opp_freelance: 'Freelance', opp_cofounder: 'Co-founder', opp_investment: 'Investment', opp_hiring: 'Hiring', budget: 'Budget', skills_needed: 'Skills needed',
    find_matches: 'Matches', match_score: 'Match', matched_skills: 'Matched', missing_skills: 'Missing', my_matches: 'Opportunities fitting my skills',
    no_profile_yet: 'Create your profile below to get matches', reviews: 'Reviews', add_review: 'Add your review', rating: 'Rating (1-5)',
    community_reviews_note: 'Community reviews from platform users - not verified transactions', close_opp: 'Close', reopen_opp: 'Reopen',
    matching_method: 'Deterministic matching by skill overlap - no AI claims', view_profile: 'View profile', no_opps: 'No open opportunities yet - post the first one', no_profiles: 'No profiles yet - be the first',
    workspaces: 'Workspaces', new_workspace: 'New workspace', workspace_name: 'Workspace name', members: 'Members', add_member: 'Add member',
    member_email: 'Member email (registered)', role_owner: 'Owner', role_admin: 'Admin', role_member: 'Member', attach_project: 'Attach a project',
    workspace_projects: 'Workspace projects', no_workspaces: 'No workspaces yet - create the first one', user_not_found: 'This email is not registered',
    email_off_note: 'External email notifications are not configured: the admin sets SMTP keys in Admin - Settings (smtp_host, smtp_port, smtp_user, smtp_from). In-app notifications work now.',
  }
};
const t = (k) => (STR[state.lang] && STR[state.lang][k]) || k;

// Fill static markup that carries data-i18n (footer links, skip link) in the current language.
function applyStaticI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = t(el.dataset.i18n);
    if (v && v !== el.dataset.i18n) el.textContent = v;
  });
}

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json' },
    ...(opts.body ? { body: JSON.stringify(opts.body) } : {}),
    method: opts.method || (opts.body ? 'POST' : 'GET'),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'error'); e.data = data; e.status = res.status; throw e; }
  return data;
}

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function setLang(lang) {
  state.lang = lang; localStorage.setItem('ab_lang', lang);
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.getElementById('lang-toggle').textContent = lang === 'ar' ? 'EN' : 'ع';
  render();
}

// Keep the bar on one row: whatever does not fit at the current width moves into
// the existing "المزيد" dropdown instead of wrapping the header into a tall column.
function scheduleCollapse() {
  // Layout has to settle (topbar wrapping, fonts) before we know what fits.
  requestAnimationFrame(() => collapseNav(0));
}

function collapseNav(tryNo) {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const more = nav.querySelector('.nav-more');
  const btn = nav.querySelector('.more-btn');
  if (!more || !btn) return;
  if (window.innerWidth <= 760) { btn.style.display = ''; return; } // phone uses the menu button
  if (nav.clientWidth < 80) { // width not settled yet: try once more shortly
    if ((tryNo || 0) < 3) setTimeout(() => collapseNav((tryNo || 0) + 1), 120);
    return;
  }
  const primary = [...nav.children].filter((el) => el.tagName === 'A');
  for (const a of primary) more.appendChild(a);
  const pool = [...more.children];
  btn.style.display = '';
  nav.style.overflow = 'hidden';
  let shown = 0;
  for (const el of pool) {
    nav.insertBefore(el, btn);
    if (nav.scrollWidth > nav.clientWidth + 1) { more.appendChild(el); break; }
    shown++;
  }
  nav.style.overflow = '';
  if (!more.children.length) btn.style.display = 'none';
  if (!shown && pool.length) { // never leave the bar with nothing but the button
    const first = more.firstElementChild;
    if (first) { nav.insertBefore(first, btn); shown = 1; }
  }
  if (!window.__navResize) {
    window.__navResize = true;
    window.addEventListener('resize', () => { clearTimeout(window.__navT); window.__navT = setTimeout(() => collapseNav(0), 120); });
  }
}

function renderNav() {
  const u = state.user;
  const items = [];
  if (u) {
    items.push(`<a href="#/dash" data-r="dash"><i class="ni">🏠</i><span>${t('dashboard')}</span></a>`);
    items.push(`<a href="#/wizard" data-r="wizard"><i class="ni">➕</i><span>${state.lang === 'en' ? 'New project' : 'مشروع جديد'}</span></a>`);
    items.push(`<a href="#/tools" data-r="tools"><i class="ni">🛠️</i><span>${t('tools')}</span></a>`);
    items.push(`<a href="/video-studio/" data-r="video-studio"><i class="ni">🎬</i><span>${state.lang === 'en' ? 'Video studio' : 'استوديو الفيديو'}</span></a>`);
    items.push(`<a href="#/yt" data-r="yt"><i class="ni">📺</i><span>${state.lang === 'en' ? 'Channel OS' : 'نظام القناة'}</span></a>`);
    items.push(`<a href="#/advisor" data-r="advisor"><i class="ni">🧠</i><span>${t('advisor')}</span></a>`);
    items.push(`<a href="#/projects" data-r="projects"><i class="ni">📁</i><span>${t('my_projects')}</span></a>`);
    items.push(`<button type="button" class="more-btn" onclick="document.body.classList.toggle('more-open')">⋯ ${state.lang === 'en' ? 'More' : 'المزيد'}</button><div class="nav-more">`);
    items.push(`<a href="#/modes" data-r="modes"><i class="ni">🧩</i><span>${t('modes_title')}</span></a>`);
    items.push(`<a href="#/board" data-r="board"><i class="ni">👥</i><span>${t('board')}</span></a>`);
    items.push(`<a href="#/finance" data-r="finance"><i class="ni">💰</i><span>${t('finance')}</span></a>`);
    items.push(`<a href="#/crm" data-r="crm"><i class="ni">🤝</i><span>${t('crm')}</span></a>`);
    items.push(`<a href="#/documents" data-r="documents"><i class="ni">📄</i><span>${t('documents')}</span></a>`);
    items.push(`<a href="#/skills" data-r="skills"><i class="ni">🎓</i><span>${t('skills')}</span></a>`);
    items.push(`<a href="/studio/"><i class="ni">📊</i><span>${state.lang === 'en' ? 'Presentation Studio' : 'استوديو العروض'}</span></a>`);
    items.push(`<a href="#/workspaces" data-r="workspaces"><i class="ni">🏢</i><span>${t('workspaces')}</span></a>`);
    items.push(`<a href="#/pricing" data-r="pricing"><i class="ni">💎</i><span>${t('pricing')}</span></a>`);
    items.push(`<a href="#/payments" data-r="payments"><i class="ni">🧾</i><span>${state.lang === 'en' ? 'My payments' : 'مدفوعاتي'}</span></a>`);
    items.push(`<a href="#/support" data-r="support"><i class="ni">🛟</i><span>${t('support')}</span></a>`);
    items.push(`<a href="#/notifications" data-r="notifications">🔔${state.unread ? ` <span class="badge gold">${state.unread}</span>` : ''}</a>`);
    items.push(`<a href="#/profile" data-r="profile"><i class="ni">👤</i><span>${t('profile')}</span></a>`);
    if (u.role === 'admin') items.push(`<a href="#/admin" data-r="admin"><i class="ni">⚙️</i><span>${t('admin')}</span></a>`);
    items.push('</div>');
  } else {
    items.push(`<a href="#/pricing" data-r="pricing"><i class="ni">💎</i><span>${t('pricing')}</span></a>`);
    items.push(`<a href="/studio/"><i class="ni">📊</i><span>${state.lang === 'en' ? 'Presentation Studio' : 'استوديو العروض'}</span></a>`);
  }
  document.getElementById('nav').innerHTML = items.join('');
  scheduleCollapse();
  let mb = document.getElementById('menu-btn');
  if (!mb) { mb = document.createElement('button'); mb.id = 'menu-btn'; mb.type = 'button'; document.getElementById('nav').before(mb);
    mb.onclick = () => document.body.classList.toggle('menu-open');
    document.getElementById('nav').addEventListener('click', e => { if (e.target.closest('a')) { document.body.classList.remove('menu-open'); document.body.classList.remove('more-open'); } }); }
  mb.innerHTML = '☰ ' + (state.lang === 'ar' ? 'القائمة' : 'Menu');
  mb.style.display = u ? '' : 'none';
  document.body.classList.toggle('has-menu', !!u);
  document.getElementById('auth-area').innerHTML = u
    ? `<span class="badge gold">${esc(u.name || u.email)}</span> <button class="btn ghost sm" onclick="doLogout()">${t('logout')}</button>`
    : `<a class="btn ghost sm" href="#/login">${t('login')}</a> <a class="btn sm" href="#/register">${t('register')}</a>`;
  let bb = document.getElementById('bottom-bar');
  if (!bb) { bb = document.createElement('div'); bb.id = 'bottom-bar'; document.body.appendChild(bb); }
  bb.style.display = u ? '' : 'none';
  bb.innerHTML = [['#/dash', '🏠', state.lang === 'en' ? 'Home' : 'الرئيسية'], ['#/wizard', '➕', state.lang === 'en' ? 'New' : 'مشروع جديد'], ['#/tools', '🛠️', state.lang === 'en' ? 'Tools' : 'الأدوات'], ['#/advisor', '🧠', state.lang === 'en' ? 'Advisor' : 'المستشار']].map(x => `<a href="${x[0]}"><span>${x[1]}</span>${x[2]}</a>`).join('');
  const r = (location.hash.replace('#/', '').split('/')[0]) || 'home';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.r === r));
}

function resultHTML(r) {
  let h = `<h3>${esc(r.title)}</h3><div class="muted" style="font-size:.78rem;margin-bottom:8px">${r.engine === 'ai' ? t('engine_ai') : t('engine_local')} · ${esc((r.generated_at || '').slice(0, 19).replace('T', ' '))}</div>`;
  for (const s of (r.sections || [])) {
    h += `<h4>${esc(s.heading)}</h4>`;
    if (s.text) h += `<p>${esc(s.text).replace(/\n/g, '<br>')}</p>`;
    if (s.points) h += `<ul>${s.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
    if (s.table) h += `<table><thead><tr>${s.table.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  h += `<p class="muted" style="margin-top:14px;font-size:.8rem">${t('disclaimer')}</p>`;
  return h;
}

function inputField(f) {
  const label = state.lang === 'ar' ? f.label_ar : f.label_en;
  const req = f.required ? 'required' : '';
  if (f.type === 'textarea') return `<label>${esc(label)}${f.required ? ' *' : ''}</label><textarea name="${f.key}" rows="3" ${req}></textarea>`;
  if (f.type === 'select') return `<label>${esc(label)}</label><select name="${f.key}"><option value="modern">modern</option><option value="classic">classic</option><option value="arabic">arabic</option></select>`;
  const type = f.type === 'number' ? 'number' : 'text';
  return `<label>${esc(label)}${f.required ? ' *' : ''}</label><input type="${type}" name="${f.key}" ${req}>`;
}

function genForm(entry, kind) {
  const name = state.lang === 'ar' ? entry.name_ar : entry.name_en;
  return `<div class="toolbar"><h2>${esc(name)}</h2><a class="btn ghost sm" href="#/${kind === 'mode' ? 'modes' : 'tools'}">←</a></div>
  <form class="card" id="gen-form">${entry.inputs.map(inputField).join('')}
    <div id="gen-msg"></div>
    <button class="btn" style="margin-top:16px" type="submit">${t('generate')}</button>
  </form>
  <div id="gen-result"></div>`;
}


function resultToMarkdown(r) {
  let md = `# ${r.title}\n\n_${r.engine === 'ai' ? t('engine_ai') : t('engine_local')} - ${(r.generated_at || '').slice(0, 19).replace('T', ' ')}_\n\n`;
  for (const s of (r.sections || [])) {
    md += `## ${s.heading}\n\n`;
    if (s.text) md += s.text + '\n\n';
    if (s.points) md += s.points.map(p => `- ${p}`).join('\n') + '\n\n';
    if (s.table) {
      md += '| ' + s.table.headers.join(' | ') + ' |\n';
      md += '| ' + s.table.headers.map(() => '---').join(' | ') + ' |\n';
      for (const row of s.table.rows) md += '| ' + row.join(' | ') + ' |\n';
      md += '\n';
    }
  }
  md += `\n> ${t('disclaimer')}\n`;
  return md;
}
function toggleEditResult(btn) {
  const box = document.getElementById('result-box');
  if (!box) return;
  const on = box.getAttribute('contenteditable') === 'true';
  box.setAttribute('contenteditable', on ? 'false' : 'true');
  box.style.outline = on ? 'none' : '1px dashed var(--gold, #d4af37)';
  btn.textContent = on ? t('edit') : t('edit_done');
}
function copyResult(btn) {
  if (!state.lastResult) return;
  navigator.clipboard.writeText(resultToMarkdown(state.lastResult)).then(() => { btn.textContent = t('copied'); setTimeout(() => btn.textContent = t('copy'), 1500); });
}
function downloadResult() {
  if (!state.lastResult) return;
  const blob = new Blob([resultToMarkdown(state.lastResult)], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (state.lastResult.title || 'result').replace(/[^\w\u0600-\u06FF]+/g, '-').slice(0, 60) + '.md';
  a.click();
  URL.revokeObjectURL(a.href);
}
// Minimal Markdown renderer for documents (headings, bold, bullets, tables, quotes)
function mdToHTML(md) {
  const lines = String(md || '').split('\n');
  let h = '', inList = false, inTable = false;
  const inline = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const closeBlocks = () => { if (inList) { h += '</ul>'; inList = false; } if (inTable) { h += '</tbody></table>'; inTable = false; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { closeBlocks(); continue; }
    if (/^\|(.+)\|$/.test(line)) {
      const cells = line.slice(1, -1).split('|').map(c => c.trim());
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
      if (!inTable) { closeBlocks(); h += '<table class="data"><tbody>'; inTable = true; }
      h += '<tr>' + cells.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      continue;
    }
    if (line.startsWith('### ')) { closeBlocks(); h += `<h4>${inline(line.slice(4))}</h4>`; continue; }
    if (line.startsWith('## ')) { closeBlocks(); h += `<h3>${inline(line.slice(3))}</h3>`; continue; }
    if (line.startsWith('# ')) { closeBlocks(); h += `<h2>${inline(line.slice(2))}</h2>`; continue; }
    if (line.startsWith('> ')) { closeBlocks(); h += `<p class="muted" style="font-size:.82rem;border-inline-start:3px solid var(--gold);padding-inline-start:10px">${inline(line.slice(2))}</p>`; continue; }
    if (line.startsWith('- ')) { if (inTable) { h += '</tbody></table>'; inTable = false; } if (!inList) { h += '<ul>'; inList = true; } h += `<li>${inline(line.slice(2))}</li>`; continue; }
    closeBlocks(); h += `<p>${inline(line)}</p>`;
  }
  closeBlocks();
  return h;
}

// Business Model Canvas: render the 9 sections as a visual grid
function bmcHTML(r) {
  let h = `<h3>${esc(r.title)}</h3><div class="muted" style="font-size:.78rem;margin-bottom:8px">${r.engine === 'ai' ? t('engine_ai') : t('engine_local')} · ${esc((r.generated_at || '').slice(0, 19).replace('T', ' '))}</div>`;
  h += '<div class="bmc-grid">';
  for (const s of (r.sections || [])) {
    h += `<div class="bmc-cell"><h4>${esc(s.heading)}</h4>`;
    if (s.text) h += `<p>${esc(s.text)}</p>`;
    if (s.points) h += `<ul>${s.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
    h += '</div>';
  }
  h += `</div><p class="muted" style="margin-top:14px;font-size:.8rem">${t('disclaimer')}</p>`;
  return h;
}

function resultActionsHTML() {
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 6px">
    <button class="btn ghost sm" onclick="toggleEditResult(this)">${t('edit')}</button>
    <button class="btn ghost sm" onclick="copyResult(this)">${t('copy')}</button>
    <button class="btn ghost sm" onclick="downloadResult()">${t('download')}</button>
    <button class="btn ghost sm" onclick="window.print()">${t('print_pdf')}</button>
  </div>`;
}

async function submitGen(entry, kind, ev) {
  ev.preventDefault();
  const form = ev.target, msg = document.getElementById('gen-msg'), out = document.getElementById('gen-result');
  const input = {};
  entry.inputs.forEach(f => { const el = form.elements[f.key]; if (el && el.value !== '') input[f.key] = el.value; });
  msg.innerHTML = ''; out.innerHTML = '';
  form.querySelector('button').disabled = true;
  try {
    const data = await api(`/generate/${kind}/${entry.code}`, { body: { input, lang: state.lang } });
    state.lastResult = data.result;
    const rendered = entry.code === 'business-model-canvas' ? bmcHTML(data.result) : resultHTML(data.result);
    out.innerHTML = resultActionsHTML() + `<div class="result" id="result-box">${rendered}</div>`;
    msg.innerHTML = `<div class="msg ok">${t('saved')} · ${t('credits')}: ${data.remaining_credits}</div>`;
    refreshMe();
  } catch (e) {
    msg.innerHTML = `<div class="msg error">${e.data && e.data.error === 'limit_reached' ? t('upgrade_needed') : (e.data && e.data.error === 'auth_required' ? t('login_first') : esc(e.data && e.data.error || e.message))}</div>`;
  } finally { form.querySelector('button').disabled = false; }
}

// ---------- Pages ----------
function pageLanding() {
  const s = STR[state.lang];
  return `
  <section class="hero">
    <h1>${s.hero_title_1} <span class="gold">${s.hero_title_2}</span> ${s.hero_title_3}</h1>
    <p>${s.hero_sub}</p>
    <a class="btn" href="#/register">${t('cta_start')}</a>
    <a class="btn ghost" href="#/pricing" style="margin-inline-start:10px">${t('cta_plans')}</a>
    ${startHereHTML(true)}
  </section>
  <h2 class="section-title">${t('how_title')}</h2>
  <div class="grid cols3">
    <div class="card"><span class="step-num">1</span><h3>${s.how1}</h3><p>${s.how1d}</p></div>
    <div class="card"><span class="step-num">2</span><h3>${s.how2}</h3><p>${s.how2d}</p></div>
    <div class="card"><span class="step-num">3</span><h3>${s.how3}</h3><p>${s.how3d}</p></div>
  </div>
  <h2 class="section-title">${t('modes_title')}</h2>
  <div class="grid cols3">${(state.catalog ? state.catalog.modes : []).map(m => `<div class="card"><h3>${esc(state.lang === 'ar' ? m.name_ar : m.name_en)}</h3><a class="btn ghost sm" href="#/mode/${m.code}">${t('generate')}</a></div>`).join('')}</div>
  <h2 class="section-title">${t('tools_title')}</h2>
  <div class="grid cols4">${(state.catalog ? state.catalog.tools : []).map(x => `<div class="card"><h3>${esc(state.lang === 'ar' ? x.name_ar : x.name_en)}</h3><a class="btn ghost sm" href="#/tool/${x.code}">${t('generate')}</a></div>`).join('')}</div>
  <h2 class="section-title">${t('pricing_title')}</h2>
  <div class="grid cols3">${plansHTML()}</div>
  <h2 class="section-title">${t('faq_title')}</h2>
  <div class="card">${s.faq.map(([q, a]) => `<details class="faq-item"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
}

const FEAT_AR = { basic_reports: 'تقارير بسيطة', pro_plans: 'خطط احترافية', export: 'تحميل وطباعة', advanced_analysis: 'تحليل متقدم', marketing_plans: 'خطط تسويق', advanced_reports: 'تقارير متقدمة' };
const FEAT_EN = { basic_reports: 'Basic reports', pro_plans: 'Pro plans', export: 'Download and print', advanced_analysis: 'Advanced analysis', marketing_plans: 'Marketing plans', advanced_reports: 'Advanced reports' };
const featLabel = (f) => ((state.lang === 'ar' ? FEAT_AR : FEAT_EN)[f]) || String(f).replace(/_/g, ' ');
const planLabel = (code) => ({ free: state.lang === 'ar' ? 'مجانية' : 'Free', starter: state.lang === 'ar' ? 'أساسية' : 'Basic', professional: state.lang === 'ar' ? 'بلس' : 'Plus' }[code] || code);
const statusLabel = (s) => ({ draft: state.lang === 'ar' ? 'مسودة' : 'Draft', active: state.lang === 'ar' ? 'شغال' : 'Active', archived: state.lang === 'ar' ? 'مؤرشف' : 'Archived' }[s] || s);
function startHereHTML(guest) {
  const ar = state.lang === 'ar', first = !localStorage.getItem('ab_tour_done');
  const L = (a) => guest ? '#/register' : a;
  const steps = [
    ['✍️', ar ? '١. اكتب فكرتك' : '1. Write your idea', ar ? 'اكتب فكرة مشروعك في سطرين، وخد خطة كاملة جاهزة.' : 'Write your idea in two lines and get a full plan.', L('#/wizard'), ar ? 'ابدأ الآن' : 'Start now'],
    ['🛠️', ar ? '٢. جرّب أداة جاهزة' : '2. Try a ready tool', ar ? 'اختار اسم لمشروعك، أو اكتب خطة، أو احسب ميزانيتك.' : 'Pick a business name, write a plan, or budget.', L('#/tool/name-generator'), ar ? 'اختار اسم لمشروعك' : 'Name my business'],
    ['💬', ar ? '٣. اسأل المستشار' : '3. Ask the advisor', ar ? 'اسأل أي سؤال عن مشروعك بالعربي وهيرد عليك.' : 'Ask any question about your business.', L('#/advisor'), ar ? 'اسأل الآن' : 'Ask now'],
  ];
  const resume = (!guest && typeof wizInProgress === 'function' && wizInProgress()) ? `<a class="resume-card" href="#/wizard">📝 ${ar ? 'عندك مشروع لسه ما خلصتوش، كمّل من حيث وقفت ←' : 'You have an unfinished project. Continue where you stopped →'}</a>` : '';
  return `${resume}<section class="start-here"><h2>🚀 ${ar ? 'ابدأ من هنا' : 'Start here'} <small>${ar ? '(٣ خطوات بسيطة)' : '(3 simple steps)'}</small></h2>
  <div class="grid cols3">${steps.map((s, i) => `<div class="card start-card"><div class="start-ico">${s[0]}</div><h3>${s[1]}</h3><p>${s[2]}</p>
    <div class="start-btn-wrap">${i === 0 && first ? `<div class="tour-bubble">${ar ? 'اضغط هنا وابدأ ⬇️' : 'Tap here to begin ⬇️'}</div>` : ''}
    <a class="btn start-big ${i === 0 ? 'pulse' : ''}" href="${s[3]}" onclick="localStorage.setItem('ab_tour_done','1')">${s[4]}</a></div></div>`).join('')}</div></section>`;
}

function plansHTML() {
  return state.plans.map(p => {
    const name = state.lang === 'ar' ? p.name_ar : p.name_en;
    const feats = (() => { try { return JSON.parse(p.features); } catch { return []; } })();
    const isCurrent = state.user && state.user.plan && state.user.plan.code === p.code;
    return `<div class="card plan-card ${p.code === 'professional' ? 'featured' : ''}">
      ${p.code === 'professional' ? `<span class="plan-tag">${state.lang === 'en' ? 'Recommended' : 'الأنسب للنمو'}</span>` : ''}
      <h3>${esc(name)}</h3>
      <div class="price">${p.price_monthly === 0 ? t('free') : p.price_monthly + ' EGP'}${p.price_monthly === 0 ? '' : `<span style="font-size:.8rem;color:var(--muted)"> ${t('month')}</span>`}</div>
      ${p.price_annual ? `<div class="muted" style="font-size:.85rem">${p.price_annual} EGP ${t('year')}</div>` : ''}
      <ul>
        <li>${p.generations_limit < 0 ? '∞' : p.generations_limit} ${t('modes_title')}</li>
        <li>${p.tools_limit < 0 ? '∞' : p.tools_limit} ${t('tools')}</li>
        <li>${p.projects_limit < 0 ? '∞' : p.projects_limit} ${t('my_projects')}</li>
        <li>${p.credits_monthly < 0 ? '∞' : p.credits_monthly} ${t('credits')}</li>
        ${feats.map(f => `<li>${esc(featLabel(f))}</li>`).join('')}
      </ul>
      ${isCurrent ? `<span class="badge gold">${t('current_plan')}</span>` : (p.price_monthly > 0 ? `<button class="btn sm" onclick="subscribe('${p.code}')">${t('choose')}</button>` : '')}
    </div>`;
  }).join('');
}

function subscribe(code) {
  if (!state.user) { location.hash = '#/login'; return; }
  location.hash = '#/checkout/' + code;
}

function pageAuth(mode) {
  return `<form class="card" id="auth-form" style="margin-top:40px">
    <h2>${t(mode)}</h2>
    ${mode === 'register' ? `<label>${t('name')}</label><input name="name" required>` : ''}
    <label>${t('email')}</label><input name="email" type="email" required>
    <label>${t('password')}</label><input name="password" type="password" minlength="8" required>
    <div id="auth-msg"></div>
    <button class="btn" style="margin-top:16px" type="submit">${t(mode)}</button>
    <p class="muted" style="margin-top:12px;font-size:.85rem"><a href="#/${mode === 'login' ? 'register' : 'login'}" style="color:var(--gold)">${mode === 'login' ? t('need_account') : t('have_account')}</a></p>
  </form>`;
}

async function submitAuth(mode, ev) {
  ev.preventDefault();
  const f = ev.target, msg = document.getElementById('auth-msg');
  const body = { email: f.email.value.trim(), password: f.password.value, lang: state.lang };
  if (mode === 'register') body.name = f.name.value.trim();
  try {
    await api(`/auth/${mode}`, { body });
    await refreshMe();
    location.hash = '#/dash';
  } catch (e) {
    const map = { invalid_credentials: state.lang === 'ar' ? 'بيانات دخول غير صحيحة' : 'Invalid credentials', email_taken: state.lang === 'ar' ? 'البريد مستخدم بالفعل' : 'Email already registered', password_too_short: state.lang === 'ar' ? 'كلمة المرور 8 أحرف على الأقل' : 'Password must be 8+ characters', invalid_email: state.lang === 'ar' ? 'بريد غير صالح' : 'Invalid email' };
    msg.innerHTML = `<div class="msg error">${map[e.data && e.data.error] || esc(e.data && e.data.error || e.message)}</div>`;
  }
}

async function doLogout() { await api('/auth/logout', { body: {} }); state.user = null; location.hash = '#/'; render(); }

async function refreshMe() {
  try { state.user = await api('/auth/me'); } catch { state.user = null; }
  if (state.user) {
    const n = await api('/notifications').catch(() => ({ items: [] }));
    state.unread = (n.items || []).filter(i => !i.read).length;
  } else state.unread = 0;
}
