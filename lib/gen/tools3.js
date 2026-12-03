// AI Business Tools 26+ (P6): Business Model Canvas
const L = (lang, ar, en) => lang === 'ar' ? ar : en;
const S = (heading, body) => ({ heading, ...body });

function businessModelCanvas(inp, lang) {
  const idea = inp.idea || L(lang, 'مشروعك', 'your business');
  const audience = inp.audience || L(lang, 'شرائح العملاء المستهدفة', 'your target segments');
  const market = inp.market || inp.country || L(lang, 'سوقك', 'your market');
  const pricing = inp.pricing || L(lang, 'تسعير يعكس القيمة المقدمة', 'value-based pricing');
  return {
    title: L(lang, `نموذج العمل التجاري: ${idea}`, `Business Model Canvas: ${idea}`),
    canvas: true,
    sections: [
      S(L(lang, '1) الشركاء الرئيسيون', '1) Key Partners'), { points: [
        L(lang, `مورّدو الخامات/الخدمات الأساسية لـ${idea}`, `Core suppliers/service providers for ${idea}`),
        L(lang, 'شركاء التوزيع أو المنصات التي تصل بك للعملاء', 'Distribution partners or platforms that reach customers'),
        L(lang, 'شراكات تخفف التكلفة أو تضيف مصداقية (دفع، شحن، تراخيص)', 'Partners that cut cost or add credibility (payments, shipping, licenses)'),
      ]}),
      S(L(lang, '2) الأنشطة الرئيسية', '2) Key Activities'), { points: [
        L(lang, 'إنتاج/تقديم الخدمة الأساسية بجودة ثابتة', 'Delivering the core product/service at consistent quality'),
        L(lang, 'التسويق واكتساب العملاء بشكل مستمر', 'Ongoing marketing and customer acquisition'),
        L(lang, 'خدمة العملاء والتحسين المستمر من ملاحظاتهم', 'Customer service and continuous improvement from feedback'),
      ]}),
      S(L(lang, '3) الموارد الرئيسية', '3) Key Resources'), { points: [
        L(lang, 'المهارات والخبرة (أنت أو فريقك)', 'Skills and expertise (you or your team)'),
        L(lang, 'الأدوات والأنظمة (موقع، حسابات، معدات)', 'Tools and systems (site, accounts, equipment)'),
        L(lang, 'رأس المال التشغيلي لأول 3-6 شهور', 'Operating capital for the first 3-6 months'),
      ]}),
      S(L(lang, '4) عرض القيمة', '4) Value Proposition'), { text:
        L(lang, `${idea} يحل مشكلة ${audience} في ${market} بطريقة أسرع/أرخص/أسهل من البدائل الحالية. صغها في جملة واحدة واختبرها مع 10 عملاء محتملين.`,
          `${idea} solves a problem for ${audience} in ${market} in a way that is faster/cheaper/simpler than current alternatives. Phrase it in one sentence and test it with 10 prospects.`)}),
      S(L(lang, '5) علاقات العملاء', '5) Customer Relationships'), { points: [
        L(lang, 'تواصل مباشر في البداية (رسائل/مكالمات) لبناء الثقة', 'Direct contact early on (messages/calls) to build trust'),
        L(lang, 'خدمة ما بعد البيع ومتابعة دورية', 'After-sales service and periodic follow-up'),
        L(lang, 'مجتمع أو قائمة بريدية للاحتفاظ بالعملاء', 'A community or mailing list for retention'),
      ]}),
      S(L(lang, '6) القنوات', '6) Channels'), { points: [
        L(lang, `القناة الأساسية التي يتواجد فيها ${audience}`, `The main channel where ${audience} spends time`),
        L(lang, 'قناة بيع مباشرة (واتساب/موقع/معرض) حسب السوق', 'A direct sales channel (WhatsApp/site/store) per the market'),
        L(lang, 'قناة إحالة: حوّل العملاء الراضين إلى مسوّقين', 'A referral channel: turn happy customers into promoters'),
      ]}),
      S(L(lang, '7) شرائح العملاء', '7) Customer Segments'), { points: [
        L(lang, `الشريحة الأساسية: ${audience}`, `Primary segment: ${audience}`),
        L(lang, 'شريحة ثانوية محتملة بعد إثبات الأولى', 'A secondary segment to test after the first is proven'),
        L(lang, 'من لا تخدمه في البداية (تركيز أفضل من التشتت)', 'Who you will NOT serve at first (focus beats sprawl)'),
      ]}),
      S(lang === 'ar' ? '8) هيكل التكاليف' : '8) Cost Structure', { points: [
        L(lang, 'تكاليف ثابتة: تراخيص، أدوات، اشتراكات، إيجار إن وجد', 'Fixed costs: licenses, tools, subscriptions, rent if any'),
        L(lang, 'تكاليف متغيرة: تكلفة كل عملية بيع/تسليم', 'Variable costs: cost per sale/delivery'),
        L(lang, 'تكلفة اكتساب العميل: راقبها من أول شهر', 'Customer acquisition cost: track it from month one'),
      ]}),
      S(L(lang, '9) مصادر الإيرادات', '9) Revenue Streams'), { points: [
        L(lang, `المصدر الأساسي: ${pricing}`, `Primary stream: ${pricing}`),
        L(lang, 'مصدر ثانٍ محتمل: باقات/اشتراك/خدمات إضافية', 'Possible second stream: packages/subscription/add-ons'),
        L(lang, 'قاعدة: لا تضف مصدرًا ثانيًا قبل أن يعمل الأول', 'Rule: do not add a second stream before the first works'),
      ]}),
    ],
  };
}

module.exports = { businessModelCanvas };
