// Registry: 25 tools + 10 modes, with input field specs (drives the UI forms).
const t1 = require('./gen/tools1');
const t2 = require('./gen/tools2');
const modes = require('./gen/modes');
const ai = require('./ai');

const F = (key, ar, en, type = 'text', required = false) => ({ key, label_ar: ar, label_en: en, type, required });

const TOOLS = [
  { code: 'name-generator', fn: t1.nameGenerator, name_ar: 'مولّد أسماء الأعمال', name_en: 'Business Name Generator', inputs: [F('keywords','كلمات مفتاحية','Keywords','text',true), F('style','النمط (modern/classic/arabic)','Style (modern/classic/arabic)','select',false,)] },
  { code: 'brand-identity', fn: t1.brandIdentity, name_ar: 'مخطط الهوية التجارية', name_en: 'Brand Identity Planner', inputs: [F('product','المنتج/الخدمة','Product/Service'), F('audience','الجمهور','Audience'), F('value','القيمة الأساسية','Core value'), F('values','القيم (مفصولة بفواصل)','Values (comma separated)')] },
  { code: 'logo-concepts', fn: t1.logoConcepts, name_ar: 'مولّد أفكار الشعار', name_en: 'Logo Concept Generator', inputs: [F('name','اسم المشروع','Business name')] },
  { code: 'business-plan', fn: t1.businessPlan, name_ar: 'كاتب خطة الأعمال', name_en: 'Business Plan Writer', inputs: [F('idea','فكرة المشروع','Business idea','textarea',true), F('audience','الجمهور المستهدف','Target audience'), F('market','السوق','Market'), F('problem','المشكلة','Problem'), F('solution','الحل','Solution'), F('pricing','التسعير','Pricing')] },
  { code: 'market-research', fn: t1.marketResearch, name_ar: 'مساعد أبحاث السوق', name_en: 'Market Research Assistant', inputs: [F('industry','المجال','Industry','text',true), F('country','البلد','Country')] },
  { code: 'competitor-analyzer', fn: t1.competitorAnalyzer, name_ar: 'محلل المنافسين', name_en: 'Competitor Analyzer', inputs: [F('competitors','المنافسون (مفصولون بفواصل)','Competitors (comma separated)','textarea',true), F('advantage','ميزتك التنافسية','Your edge')] },
  { code: 'swot', fn: t1.swot, name_ar: 'محلل SWOT', name_en: 'SWOT Analyzer', inputs: [F('idea','المشروع','Business','text',true), F('strengths','نقاط القوة','Strengths'), F('weaknesses','نقاط الضعف','Weaknesses'), F('opportunities','الفرص','Opportunities'), F('threats','التهديدات','Threats')] },
  { code: 'budget-calculator', fn: t1.budgetCalculator, name_ar: 'حاسبة الميزانية', name_en: 'Budget Calculator', inputs: [F('total','إجمالي الميزانية','Total budget','number',true), F('items','البنود بالترتيب (مفصولة بفواصل)','Items in priority order (comma separated)','textarea'), F('currency','العملة','Currency')] },
  { code: 'profit-loss', fn: t1.profitLoss, name_ar: 'حاسبة الأرباح والخسائر', name_en: 'Profit & Loss Calculator', inputs: [F('revenue','الإيرادات','Revenue','number',true), F('cogs','تكلفة البضاعة/الخدمة','COGS','number'), F('opex','المصاريف التشغيلية','Operating expenses','number'), F('currency','العملة','Currency')] },
  { code: 'pricing-strategy', fn: t1.pricingStrategy, name_ar: 'مولّد استراتيجية التسعير', name_en: 'Pricing Strategy Generator', inputs: [F('cost','التكلفة','Cost','number'), F('product','المنتج','Product')] },
  { code: 'marketing-plan', fn: t1.marketingPlan, name_ar: 'مولّد خطة التسويق', name_en: 'Marketing Plan Generator', inputs: [F('audience','الجمهور','Audience','text',true), F('channel','القناة الرئيسية','Main channel')] },
  { code: 'ad-copy', fn: t1.adCopy, name_ar: 'كاتب الإعلانات', name_en: 'Advertisement Copywriter', inputs: [F('product','المنتج','Product','text',true), F('pain','المشكلة/الألم','Pain point'), F('benefit','الفائدة','Benefit'), F('proof','إثبات/نتيجة','Proof/result')] },
  { code: 'social-content', fn: t1.socialContent, name_ar: 'مولّد محتوى السوشيال', name_en: 'Social Media Content Generator', inputs: [F('topic','الموضوع/المجال','Topic/Field','text',true)] },
  { code: 'content-calendar', fn: t2.contentCalendar, name_ar: 'مولّد تقويم المحتوى', name_en: 'Content Calendar Generator', inputs: [F('topic','الموضوع','Topic','text',true)] },
  { code: 'product-description', fn: t2.productDescription, name_ar: 'مولّد وصف المنتجات', name_en: 'Product Description Generator', inputs: [F('product','المنتج','Product','text',true), F('benefit','الفائدة','Benefit'), F('pain','المشكلة','Pain'), F('features','المميزات','Features'), F('audience','الجمهور','Audience')] },
  { code: 'customer-persona', fn: t2.customerPersona, name_ar: 'مولّد شخصية العميل', name_en: 'Customer Persona Generator', inputs: [F('persona_name','اسم تمثيلي','Persona name'), F('age','العمر/الفئة','Age/segment'), F('location','الموقع','Location'), F('goal','الهدف','Goal'), F('pain','أكبر إحباط','Top frustration'), F('channels','أين يقضي وقته','Where they spend time')] },
  { code: 'sales-strategy', fn: t2.salesStrategy, name_ar: 'مولّد استراتيجية المبيعات', name_en: 'Sales Strategy Generator', inputs: [F('product','المنتج/الخدمة','Product/Service')] },
  { code: 'business-email', fn: t2.businessEmail, name_ar: 'كاتب بريد الأعمال', name_en: 'Business Email Writer', inputs: [F('recipient','المستلم','Recipient'), F('purpose','الغرض','Purpose','text',true), F('detail','تفاصيل إضافية','Extra detail'), F('ask','الطلب','The ask'), F('sender','اسمك','Your name')] },
  { code: 'website-content', fn: t2.websiteContent, name_ar: 'مولّد محتوى المواقع', name_en: 'Website Content Generator', inputs: [F('business','اسم المشروع','Business name','text',true), F('value','القيمة','Value'), F('audience','الجمهور','Audience')] },
  { code: 'business-proposal', fn: t2.businessProposal, name_ar: 'مولّد عروض الأعمال', name_en: 'Business Proposal Generator', inputs: [F('client','العميل','Client','text',true), F('need','الاحتياج','Need'), F('scope','نطاق العمل','Scope'), F('timeline','المدة','Timeline'), F('cost','التكلفة','Cost')] },
  { code: 'presentation', fn: t2.businessPresentation, name_ar: 'مولّد العروض التقديمية', name_en: 'Business Presentation Generator', inputs: [F('topic','الموضوع','Topic')] },
  { code: 'pitch-deck', fn: t2.pitchDeck, name_ar: 'مخطط Pitch Deck', name_en: 'Startup Pitch Deck Planner', inputs: [F('idea','فكرة الستارتب','Startup idea')] },
  { code: 'roadmap', fn: t2.roadmap, name_ar: 'مولّد خارطة الطريق', name_en: 'Project Roadmap Generator', inputs: [F('project','المشروع','Project')] },
  { code: 'risk-analyzer', fn: t2.riskAnalyzer, name_ar: 'محلل المخاطر', name_en: 'Business Risk Analyzer', inputs: [F('business','المشروع','Business')] },
  { code: 'growth-consultant', fn: t2.growthConsultant, name_ar: 'مستشار النمو', name_en: 'Business Growth Consultant', inputs: [F('stage','المرحلة','Stage'), F('blocker','العائق الأكبر','Biggest blocker')] },
];

const MODES = [
  { code: 'quick', fn: modes.quick, name_ar: 'مولّد سريع', name_en: 'Quick Business Generator', inputs: [F('idea','فكرتك بجملة قصيرة','Your idea in one sentence','textarea',true), F('audience','الجمهور','Audience'), F('channel','القناة','Channel')] },
  { code: 'professional', fn: modes.professional, name_ar: 'خطة عمل احترافية', name_en: 'Professional Business Plan', inputs: [F('idea','فكرة المشروع','Business idea','textarea',true), F('audience','الجمهور','Audience'), F('market','السوق','Market'), F('problem','المشكلة','Problem'), F('solution','الحل','Solution'), F('pricing','التسعير','Pricing')] },
  { code: 'low-budget', fn: modes.lowBudget, name_ar: 'أفكار بميزانية محدودة', name_en: 'Low-Budget Business Ideas', inputs: [F('budget','ميزانيتك','Your budget','number',true), F('currency','العملة','Currency')] },
  { code: 'online', fn: modes.online, name_ar: 'مولّد الأعمال أونلاين', name_en: 'Online Business Generator', inputs: [F('interest','اهتمامك/مهارتك','Your interest/skill')] },
  { code: 'local', fn: modes.local, name_ar: 'مولّد الأعمال المحلية', name_en: 'Local Business Generator', inputs: [F('country','البلد','Country','text',true), F('city','المدينة','City')] },
  { code: 'startup', fn: modes.startup, name_ar: 'مولّد الستارتب', name_en: 'Startup Generator', inputs: [F('idea','فكرة الستارتب','Startup idea','textarea',true)] },
  { code: 'freelancer', fn: modes.freelancer, name_ar: 'مولّد عمل الفريلانسر', name_en: 'Freelancer Business Generator', inputs: [F('skill','مهارتك','Your skill','text',true), F('niche','التخصص','Niche')] },
  { code: 'passive-income', fn: modes.passiveIncome, name_ar: 'محلل الدخل شبه السلبي', name_en: 'Passive Income Analyzer', inputs: [F('interest','مجال اهتمامك','Area of interest')] },
  { code: 'discovery', fn: modes.opportunityDiscovery, name_ar: 'مستكشف الفرص', name_en: 'AI Opportunity Discovery', inputs: [F('industry','المجال','Industry')] },
  { code: 'improvement', fn: modes.improvement, name_ar: 'محرك تطوير الأعمال', name_en: 'Business Improvement Engine', inputs: [F('business','نشاطك الحالي','Your current business','text',true), F('challenge','أكبر تحدٍ','Biggest challenge')] },
];

const toolByCode = Object.fromEntries(TOOLS.map(t => [t.code, t]));
const modeByCode = Object.fromEntries(MODES.map(m => [m.code, m]));

// Run a generator; if an AI key exists, enrich the local result with an AI-written section.
async function runGenerator(entry, input, lang) {
  const result = entry.fn(input || {}, lang);
  result.engine = 'local';
  if (ai.aiEnabled()) {
    try {
      const sys = lang === 'ar' ? 'أنت مستشار أعمال محترف. أجب بالعربية بشكل عملي ومختصر.' : 'You are a professional business consultant. Answer in English, practical and concise.';
      const userMsg = `${entry.name_en}\nInputs: ${JSON.stringify(input || {})}\nLocal structured result: ${JSON.stringify(result.sections.map(s => s.heading))}`;
      const content = await ai.chat([{ role: 'system', content: sys }, { role: 'user', content: userMsg }], { maxTokens: 1500 });
      if (content) {
        result.sections.push({ heading: lang === 'ar' ? 'تحليل إضافي بالذكاء الاصطناعي' : 'AI deep-dive', text: content });
        result.engine = 'ai';
      }
    } catch (e) {
      result.ai_error = String(e.message || e).slice(0, 200);
    }
  }
  result.generated_at = new Date().toISOString();
  return result;
}

module.exports = { TOOLS, MODES, toolByCode, modeByCode, runGenerator };
