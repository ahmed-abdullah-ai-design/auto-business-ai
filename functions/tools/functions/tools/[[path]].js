// Cloudflare Pages Function: public free SEO tools, server-rendered HTML at /tools/<slug>
const SITE = 'https://edara-ai.pages.dev';

const TOOLS = {
  'profit-calculator': {
    name: 'حاسبة الأرباح',
    nameEn: 'Profit Calculator',
    desc: 'احسب إجمالي الربح وصافي الربح وهامش الربح من الإيرادات وتكلفة البضاعة والمصاريف التشغيلية، مجانًا وبدون تسجيل.',
    h1: 'حاسبة الأرباح: احسب صافي ربحك وهامشك في دقيقة',
    intro: 'أدخل إيراداتك وتكلفة البضاعة أو الخدمة والمصاريف التشغيلية، وستحصل على إجمالي الربح وصافي الربح وهامش الربح. الأرقام تُحسب في متصفحك ولا تُرسل إلى أي مكان.',
    form: `<label>الإيرادات (جنيه)</label><input type="number" name="revenue" min="0" step="any" value="0">
      <label>تكلفة البضاعة أو الخدمة (جنيه)</label><input type="number" name="cogs" min="0" step="any" value="0">
      <label>المصاريف التشغيلية (جنيه)</label><input type="number" name="opex" min="0" step="any" value="0">`,
    body: [
      ['إزاي الحساب بيتم', 'إجمالي الربح = الإيرادات − تكلفة البضاعة. صافي الربح = إجمالي الربح − المصاريف التشغيلية. هامش الربح الصافي = صافي الربح ÷ الإيرادات × 100. لو صافي الربح بالسالب فالمشروع بيخسر في الفترة دي.'],
      ['مثال', 'إيرادات 50,000، تكلفة بضاعة 20,000، مصاريف تشغيلية 18,000 ← إجمالي الربح 30,000، صافي الربح 12,000، الهامش 24%.'],
      ['إمتى تستخدمها', 'كل شهر، وبنفس طريقة تقسيم التكاليف، عشان تقارن الشهور ببعضها بدل ما تشوف رقم واحد معزول.'],
    ],
    faq: [
      ['هل الحاسبة مجانية؟', 'أيوه، مجانية بالكامل وبدون تسجيل، وكل الحسابات بتتم في متصفحك.'],
      ['الفرق بين إجمالي الربح وصافي الربح إيه؟', 'إجمالي الربح بيخصم تكلفة البضاعة بس، وصافي الربح بيخصم بعدها المصاريف التشغيلية زي الإيجار والرواتب والتسويق.'],
      ['العملة إيه؟', 'الحاسبة بتشتغل بأي عملة، المهم تستخدم نفس العملة في كل الخانات.'],
    ],
  },
  'break-even-calculator': {
    name: 'حاسبة نقطة التعادل',
    nameEn: 'Break-even Calculator',
    desc: 'اعرف كام وحدة لازم تبيعها عشان تغطي تكاليفك الثابتة، مع قيمة التعادل وهامش المساهمة، مجانًا وبدون تسجيل.',
    h1: 'حاسبة نقطة التعادل: كام وحدة تغطي تكاليفك',
    intro: 'نقطة التعادل هي عدد الوحدات اللي لازم تبيعها عشان إيراداتك تساوي تكاليفك، أي من غير ربح ولا خسارة. الحاسبة دي بتطلعلك عدد الوحدات وقيمة المبيعات عند التعادل.',
    form: `<label>سعر بيع الوحدة (جنيه)</label><input type="number" name="price" min="0" step="any" value="0">
      <label>التكلفة المتغيرة للوحدة (جنيه)</label><input type="number" name="vcost" min="0" step="any" value="0">
      <label>التكاليف الثابتة الشهرية (جنيه)</label><input type="number" name="fixed" min="0" step="any" value="0">`,
    body: [
      ['إزاي الحساب بيتم', 'هامش المساهمة = سعر البيع − التكلفة المتغيرة. عدد وحدات التعادل = التكاليف الثابتة ÷ هامش المساهمة. قيمة التعادل = عدد الوحدات × سعر البيع. لو هامش المساهمة صفر أو أقل، مفيش نقطة تعادل لأن كل وحدة بتخسر.'],
      ['مثال', 'سعر 100، تكلفة متغيرة 40، تكاليف ثابتة 1,200 ← هامش المساهمة 60، التعادل 20 وحدة، وقيمته 2,000 جنيه.'],
      ['ليه مهمة', 'بتقولك أصغر حجم بيع لازم توصله قبل ما تبدأ تفكر في الربح، وبتساعدك تحدد السعر أو تقلل التكاليف الثابتة.'],
    ],
    faq: [
      ['هل النتيجة تقدير؟', 'الحساب رياضي دقيق على الأرقام اللي بتدخلها، لكنه بيعتمد على إن أسعارك وتكاليفك ثابتة، وده افتراض لازم تراجعه.'],
      ['التكاليف الثابتة تشمل إيه؟', 'كل اللي بتدفعه سواء بعت أو ما بعتش: إيجار، رواتب ثابتة، اشتراكات، تراخيص.'],
      ['لو عندي أكتر من منتج؟', 'احسب لكل منتج لوحده، أو استخدم متوسط هامش المساهمة المرجح لو المنتجات متشابهة.'],
    ],
  },
  'margin-calculator': {
    name: 'حاسبة هامش الربح',
    nameEn: 'Profit Margin Calculator',
    desc: 'حوّل السعر والتكلفة إلى هامش ربح ومعدل ربح (markup) في ثانية، بأي عملة وبدون تسجيل.',
    h1: 'حاسبة هامش الربح: من السعر والتكلفة للهامش',
    intro: 'الهامش بيقولك نسبة الربح من سعر البيع، ومعدل الربح (markup) بيقولك نسبة الربح من التكلفة. الاتنين بيتحسبوا من نفس الرقمين لكن النسبة مختلفة، وخلطهم بيلخبط كتير من أصحاب المشاريع.',
    form: `<label>سعر البيع (جنيه)</label><input type="number" name="price" min="0" step="any" value="0">
      <label>التكلفة (جنيه)</label><input type="number" name="cost" min="0" step="any" value="0">`,
    body: [
      ['إزاي الحساب بيتم', 'الربح = السعر − التكلفة. الهامش = الربح ÷ السعر × 100. معدل الربح (markup) = الربح ÷ التكلفة × 100.'],
      ['مثال', 'سعر 150 وتكلفة 100 ← ربح 50، الهامش 33.3%، ومعدل الربح 50%. نفس الربح بنسبتين مختلفتين.'],
      ['إزاي تستخدمها', 'لو بتحدد سعر من التكلفة، استخدم markup. لو بتقارن ربحيتك بمشاريع تانية، استخدم الهامش لأنه بيقيس على سعر البيع.'],
    ],
    faq: [
      ['الفرق بين الهامش وmarkup إيه؟', 'الهامش نسبة من سعر البيع، وmarkup نسبة من التكلفة. الهامش دايمًا أقل من markup لنفس الرقم.'],
      ['هامش كام يعتبر كويس؟', 'بيختلف حسب المجال، بس الأهم إنك تعرف هامشك وتقارنه بنفسك في الشهور اللي فاتت مش برقم عام.'],
      ['بتشمل الضريبة؟', 'لا، استخدم الأرقام قبل الضريبة عشان تقيس ربحية التشغيل.'],
    ],
  },
  'pricing-calculator': {
    name: 'حاسبة تسعير المنتجات',
    nameEn: 'Product Pricing Calculator',
    desc: 'حدد سعر بيعك من التكلفة وهامش الربح المستهدف، وشوف ربح الوحدة، مجانًا وبدون تسجيل.',
    h1: 'حاسبة تسعير المنتجات: سعر من التكلفة والهامش',
    intro: 'بدل ما تخمّن السعر، احسبه من تكلفتك والهامش اللي محتاجه. الحاسبة بتطلعلك السعر المقترح وربح الوحدة، وسيبها مرجع ليك مع سعر السوق والمنافسين.',
    form: `<label>التكلفة المباشرة للوحدة (جنيه)</label><input type="number" name="cost" min="0" step="any" value="0">
      <label>هامش الربح المستهدف (%)</label><input type="number" name="margin" min="0" max="95" step="any" value="30">`,
    body: [
      ['إزاي الحساب بيتم', 'السعر = التكلفة ÷ (1 − الهامش المستهدف). ربح الوحدة = السعر − التكلفة.'],
      ['مثال', 'تكلفة 100 وهامش مستهدف 30% ← السعر 142.86 جنيه وربح الوحدة 42.86.'],
      ['قبل ما تعتمد السعر', 'قارنه بسعر السوق، وبشوفة العميل للقيمة، وبالتكاليف المخفية زي الشحن والتغليف والمرتجعات.'],
    ],
    faq: [
      ['ليه بنقسم على (1 − الهامش)؟', 'لأن الهامش نسبة من سعر البيع نفسه، مش من التكلفة، فلو ضربت التكلفة في 1.3 هتطلع نسبة أقل من المطلوب.'],
      ['أنسب هامش كام؟', 'مفيش رقم واحد. ابدأ من هامش يغطي تكاليفك الثابتة ويسمح بخصم معقول، وعدّله بأرقامك الفعلية.'],
      ['تشمل تكاليف ثابتة؟', 'الحاسبة دي للتكلفة المباشرة. التكاليف الثابتة غطّيها في حجم مبيعاتك أو ضيفها لتكلفة الوحدة لو حابب.'],
    ],
  },
  'business-idea-generator': {
    name: 'مولد أفكار المشاريع',
    nameEn: 'Business Idea Generator',
    desc: 'اقتراحات أفكار مشاريع حسب مهاراتك وميزانيتك وسوقك، بقوالب عملية وخطوات تحقق — مجانًا وبدون تسجيل.',
    h1: 'مولد أفكار المشاريع: من مهارتك لفكرة قابلة للاختبار',
    intro: 'اكتب مهاراتك وميزانيتك والجمهور اللي تعرفه، والأداة تقترحلك أفكار مبنية على قوالب معروفة، مع أول خطوة اختبار لكل فكرة. الأفكار مولّدة من قوالب محلية، مش ذكاء اصطناعي، ومحتاجة تحقق مع عملاء حقيقيين.',
    form: `<label>مهاراتك أو خبرتك</label><input type="text" name="skills" placeholder="مثال: تصميم، تسويق، طبخ">
      <label>ميزانيتك (جنيه)</label><input type="number" name="budget" min="0" step="any" value="0">
      <label>الجمهور أو المنطقة</label><input type="text" name="market" placeholder="مثال: الزقازيق، موظفين">`,
    body: [
      ['إزاي الأداة بتشتغل', 'بتختار من مكتبة نماذج أعمال معروفة (خدمات مهارية، منتجات رقمية، وساطة محلية، محتوى، إعادة بيع) اللي يناسب ميزانيتك ومهاراتك، وبتضيف خطوة تحقق واحدة لكل فكرة.'],
      ['قاعدة مهمة', 'الفكرة مش مشروع. المشروع بيبدأ لما تلاقي حد بيدفع. اختبر بأصغر خطوة ممكنة قبل ما تصرف.'],
      ['إزاي تختار', 'اختار الفكرة اللي تقدر تجيب أول عميل فيها خلال أسبوع، مش اللي شكلها أحلى.'],
    ],
    faq: [
      ['الأفكار دي بالذكاء الاصطناعي؟', 'لا، دي قوالب محلية مكتوبة مسبقًا وبتتظبط على مدخلاتك. عشان كده مفيش أي وعود أرباح فيها.'],
      ['هل مضمونة؟', 'لا، أي فكرة محتاجة تحقق من السوق. الأداة بتوفرلك نقطة بداية وخطوة اختبار.'],
      ['محتاج حساب؟', 'لا، الأداة مجانية بدون تسجيل. لو حبيت تحفظ النتائج وتستخدم مساعد الذكاء الاصطناعي، تقدر تعمل حساب.'],
    ],
  },
  'company-name-generator': {
    name: 'مولد أسماء الشركات',
    nameEn: 'Company Name Generator',
    desc: 'اقتراحات أسماء لمشروعك بالعربي والإنجليزي حسب كلماتك المفتاحية، مع خطوات فحص الاسم قبل التسجيل.',
    h1: 'مولد أسماء الشركات: اقتراحات وفحص قبل التسجيل',
    intro: 'اكتب كلمة أو كلمتين عن نشاطك، واختار النمط، والأداة تقترحلك أسماء. الأسماء من قوالب محلية، وقبل ما تعتمد أي اسم لازم تفحصه قانونيًا وفي المتاجر الرقمية.',
    form: `<label>كلمات مفتاحية</label><input type="text" name="keywords" placeholder="مثال: إدارة، قهوة، تعليم">
      <label>النمط</label><select name="style"><option value="modern">عصري</option><option value="classic">كلاسيكي</option><option value="arabic">عربي</option></select>`,
    body: [
      ['إزاي الأداة بتشتغل', 'بتمزج كلماتك مع بادئات ولاحقات شائعة (مثل «ستوديو»، «هاوس»، «لاب»، «+») حسب النمط اللي تختاره، وبتعرض مجموعة قابلة للفحص.'],
      ['خطوات الفحص', 'افحص توفر الاسم في السجل التجاري، وتوفر الدومين، وتوفر الحساب على المنصات الاجتماعية، وإن الاسم مش مسجل علامة تجارية في مجالك.'],
      ['نصيحة', 'اختار اسم سهل النطق والكتابة، وقابل يتمدد لو المشروع كبر، ومش محصور في منتج واحد.'],
    ],
    faq: [
      ['الأسماء دي متاحة للتسجيل؟', 'لا. الأداة بتقترح بس، والتوفر بيتفحص في السجل التجاري والدومين والمنصات.'],
      ['هل بتسجل الاسم؟', 'لا، إحنا مش بنسجل أسماء ولا بنحجز دومينات.'],
      ['عايز أسماء أكتر؟', 'جرّب كلمات مفتاحية مختلفة أو نمط تاني، وشوف الاقتراحات الجديدة.'],
    ],
  },
  'business-plan-generator': {
    name: 'مولد خطة العمل',
    nameEn: 'Business Plan Generator',
    desc: 'هيكل خطة عمل جاهز لأفكارك: الأقسام والأسئلة اللي لازم تجاوبها، مع نموذج مبدئي تقدر تعتمد عليه.',
    h1: 'مولد خطة العمل: هيكل كامل من فكرتك',
    intro: 'اكتب فكرتك وجمهورك، والأداة تبني هيكل خطة عمل بالترتيب المعتاد مع أسئلة توجيهية في كل قسم. الهيكل من قوالب محلية وليس ذكاءً اصطناعيًا، والخطة النهائية لازم تعكس أرقامك الحقيقية.',
    form: `<label>فكرة المشروع</label><input type="text" name="idea" placeholder="مثال: مطبخ منزلي وجبات صحية">
      <label>الجمهور المستهدف</label><input type="text" name="audience" placeholder="مثال: موظفين في الزقازيق">`,
    body: [
      ['الأقسام اللي بتطلع', 'الملخص، المشكلة والحل، العميل المستهدف، السوق والمنافسون، نموذج الإيراد، خطة التشغيل، الخطة التسويقية، التوقعات المالية بافتراضاتها، المخاطر، خطة التنفيذ.'],
      ['إزاي تكتبها صح', 'جاوب على أسئلة كل قسم بأرقام من بحثك، واكتب الافتراضات صريحة، ومتكتبش وعود أرباح.'],
      ['إمتى تحتاج خطة كاملة؟', 'لما تقدم لمستثمر أو قرض أو شريك، أو لما تحتاج تراجع قرار كبير. للتشغيل اليومي، خطة صفحة واحدة بتكفي.'],
    ],
    faq: [
      ['الخطة دي جاهزة للتقديم؟', 'الهيكل جاهز، لكن المحتوى لازم تكتبه بأرقامك وافتراضاتك. أي خطة بلا أرقام حقيقية مش مفيدة.'],
      ['هل بتضمن نجاح المشروع؟', 'لا، الخطة أداة تفكير وترتيب، مش ضمان.'],
      ['هل بتصدّر PDF؟', 'الأداة بتعرض الهيكل هنا. لو عايز تحفظ وتعدّل وتصدّر، تقدر تعمل حساب مجاني وتستخدم باني الأعمال في إدارة.'],
    ],
  },
  'marketing-plan-generator': {
    name: 'مولد خطة التسويق',
    nameEn: 'Marketing Plan Generator',
    desc: 'خطة تسويق مبدئية حسب جمهورك وقناتك وميزانيتك: قنوات، رسائل، جدول أسبوعي، ومؤشرات قياس.',
    h1: 'مولد خطة التسويق: قنوات ورسائل وجدول',
    intro: 'حدد جمهورك وقناتك الرئيسية وميزانيتك، والأداة تبني هيكل خطة تسويق شهرية: الرسالة، القنوات، تقويم أسبوعي، ومؤشرات تقيس بيها. القوالب محلية وليست ذكاءً اصطناعيًا.',
    form: `<label>الجمهور المستهدف</label><input type="text" name="audience" placeholder="مثال: أمهات في الزقازيق">
      <label>القناة الرئيسية</label><input type="text" name="channel" placeholder="مثال: فيسبوك، واتساب">
      <label>الميزانية الشهرية (جنيه)</label><input type="number" name="budget" min="0" step="any" value="0">`,
    body: [
      ['اللي بتطلع بيه', 'رسالة أساسية، 3 رسائل فرعية، قنوات مرتبة حسب الأولوية، جدول محتوى 4 أسابيع، مؤشرات قياس، وخطوات تحسين شهرية.'],
      ['قاعدة القناة الواحدة', 'ابدأ بقناة واحدة تركّز عليها لحد ما تعرف تكلفة العميل فيها، بعدها وسّع. التشتيت بيضيع الميزانية.'],
      ['إزاي تقيس', 'حدد مؤشر واحد أساسي (مثل عدد الاستفسارات أو الطلبات) ومؤشر مساعد (تكلفة الاستفسار)، وراجعه أسبوعيًا.'],
    ],
    faq: [
      ['محتاج ميزانية كبيرة؟', 'لا، الخطة بتشتغل بميزانية صفر لو الأساس محتوى ومتابعة مباشرة، والميزانية بتزود سرعة الوصول.'],
      ['الخطة دي بالذكاء الاصطناعي؟', 'لا، قوالب محلية. الإثراء بالذكاء الاصطناعي متاح داخل المنصة بحساب مجاني.'],
      ['بتشتغل لأي مجال؟', 'الهيكل عام، وبتحدد تفاصيله من جمهورك وقناتك.'],
    ],
  },
  'swot-analyzer': {
    name: 'محلل SWOT',
    nameEn: 'SWOT Analyzer',
    desc: 'رتّب نقاط القوة والضعف والفرص والتهديدات في مصفوفة واضحة، مع أسئلة تساعدك تطلع استراتيجية.',
    h1: 'محلل SWOT: مصفوفة جاهزة واستراتيجية',
    intro: 'اكتب النقاط اللي تعرفها، والأداة ترتبها في مصفوفة SWOT وتربط كل ربع باستراتيجية مقابلة. التحليل تنظيمي ومحلي، والقيمة الحقيقية في النقاط اللي بتكتبها.',
    form: `<label>نقاط القوة (كل نقطة في سطر)</label><textarea name="strengths" rows="3"></textarea>
      <label>نقاط الضعف</label><textarea name="weaknesses" rows="3"></textarea>
      <label>الفرص</label><textarea name="opportunities" rows="3"></textarea>
      <label>التهديدات</label><textarea name="threats" rows="3"></textarea>`,
    body: [
      ['إزاي بتتحول لاستراتيجية', 'قوة + فرصة = هجوم (استغلها). ضعف + فرصة = تطوير (عالج الضعف عشان تلحق الفرصة). قوة + تهديد = دفاع (استخدم قوتك ضد التهديد). ضعف + تهديد = انسحاب أو تجنب (قلل التعرض).'],
      ['نصيحة', 'اكتب نقاط محددة وقابلة للقياس. «خدمة أسرع» مفيدة أكتر من «جودة عالية».'],
      ['إمتى تعيده', 'كل 3 شهور أو لما يتغير السوق أو المنافس الرئيسي.'],
    ],
    faq: [
      ['SWOT كفاية؟', 'لأ، هو تنظيم أفكار. القرار محتاج أرقام مبيعات وتكاليف وتحقق من العميل.'],
      ['هل بيعمل تحليل بالذكاء الاصطناعي؟', 'لا، بيرتب نقاطك ويعرض الاستراتيجيات المقابلة. التحليل الذكي متاح داخل المنصة بحساب مجاني.'],
      ['محتاج حساب؟', 'لا، الأداة مجانية بدون تسجيل.'],
    ],
  },
  'operating-cost-calculator': {
    name: 'حاسبة التكاليف التشغيلية',
    nameEn: 'Operating Cost Calculator',
    desc: 'اجمع تكاليفك الشهرية (إيجار، رواتب، مرافق، تسويق، أخرى) واعرف الإجمالي والسنوي والتكلفة اليومية.',
    h1: 'حاسبة التكاليف التشغيلية الشهرية',
    intro: 'التكاليف التشغيلية هي اللي بتدفعها كل شهر لتشغيل المشروع. اجمعها هنا واعرف إجمالي الشهر والسنة والتكلفة اليومية، وده أساس حساب نقطة التعادل.',
    form: `<label>الإيجار</label><input type="number" name="rent" min="0" step="any" value="0">
      <label>الرواتب</label><input type="number" name="salaries" min="0" step="any" value="0">
      <label>المرافق والإنترنت</label><input type="number" name="utilities" min="0" step="any" value="0">
      <label>التسويق</label><input type="number" name="marketing" min="0" step="any" value="0">
      <label>مصاريف أخرى</label><input type="number" name="other" min="0" step="any" value="0">`,
    body: [
      ['إزاي الحساب بيتم', 'الإجمالي الشهري = مجموع البنود. السنوي = الشهري × 12. اليومي = الشهري ÷ 30 تقريبًا.'],
      ['ليه مهم', 'كل جنيه تكاليف ثابتة بيحتاج إيراد يغطيه. لو عرفت الإجمالي، تقدر تحسب نقطة التعادل وحد أدنى للمبيعات.'],
      ['نصيحة', 'راجع البنود كل شهر، وحدد بند واحد تقدر تقلله 10% من غير ما يأثر على العميل.'],
    ],
    faq: [
      ['تشمل تكلفة البضاعة؟', 'لا، دي تكاليف تشغيل ثابتة. تكلفة البضاعة بتتحسب في حاسبة الأرباح.'],
      ['أحسبها قبل الضريبة؟', 'أيوه، استخدم الأرقام قبل الضريبة عشان تقيس التشغيل.'],
      ['محتاج حساب؟', 'لا، الحاسبة مجانية بدون تسجيل.'],
    ],
  },
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function page(slug, t) {
  const url = SITE + '/tools/' + slug;
  const faqLd = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const appLd = {
    '@context': 'https://schema.org', '@type': 'WebApplication',
    name: t.name + ' | EDARA', url, applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web', inLanguage: 'ar', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EGP' },
    provider: { '@type': 'Organization', name: 'EDARA | إدارة', url: SITE },
  };
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(t.name)} | ${esc(t.nameEn)} — EDARA | إدارة</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.name)} — EDARA | إدارة">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/brand/6-og.png">
<meta property="og:site_name" content="EDARA | إدارة">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(t.name)} — EDARA | إدارة">
<meta name="twitter:description" content="${esc(t.desc)}">
<meta name="twitter:image" content="${SITE}/brand/6-og.png">
<link rel="icon" href="/brand/2-favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">${JSON.stringify(appLd)}</script>
<script type="application/ld+json">${JSON.stringify(faqLd)}</script>
<style>
.ft-wrap{max-width:860px;margin:0 auto;padding:28px 18px 60px}
.ft-wrap h1{font-size:1.6rem;line-height:1.5;margin:10px 0 14px}
.ft-wrap h2{font-size:1.15rem;margin:26px 0 10px}
.ft-wrap p{line-height:1.9}
.ft-card{background:#0d2547;border:1px solid rgba(201,162,39,.35);border-radius:16px;padding:20px;margin:18px 0}
.ft-card label{display:block;margin:12px 0 6px;font-size:.92rem;color:#c9d3e6}
.ft-card input,.ft-card textarea,.ft-card select{width:100%;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#0a1f44;color:#fff;font-family:inherit;font-size:1rem}
.ft-out{margin-top:16px;padding:14px;border-radius:12px;background:rgba(201,162,39,.1);border:1px solid rgba(201,162,39,.35);line-height:2}
.ft-out b{color:#e5c65c}
.ft-btn{margin-top:16px;background:#c9a227;color:#0a1f44;border:0;border-radius:10px;padding:12px 22px;font-weight:700;font-size:1rem;cursor:pointer;font-family:inherit}
.ft-nav{display:flex;gap:14px;flex-wrap:wrap;font-size:.9rem;margin-top:26px;padding-top:16px;border-top:1px solid rgba(255,255,255,.12)}
.ft-nav a{color:#e5c65c;text-decoration:none}
details{background:rgba(255,255,255,.04);border-radius:10px;padding:12px 14px;margin:8px 0}
summary{cursor:pointer;font-weight:600}
.ft-note{font-size:.82rem;color:#9fb0cc;margin-top:10px}
</style>
</head>
<body>
<header id="topbar">
  <a class="brand" href="/" aria-label="EDARA | إدارة"><img src="/brand/1-icon.svg" alt="" width="34" height="34"><span class="bn"><b>EDARA</b><i></i><b class="bar">إدارة</b></span></a>
  <div class="top-actions"><a class="btn ghost sm" href="/#/login">دخول</a> <a class="btn sm" href="/#/register">حساب مجاني</a></div>
</header>
<main class="ft-wrap">
  <nav style="font-size:.85rem;color:#9fb0cc"><a href="/" style="color:#e5c65c;text-decoration:none">الرئيسية</a> ← أدوات مجانية ← ${esc(t.name)}</nav>
  <h1>${esc(t.h1)}</h1>
  <p>${esc(t.intro)}</p>
  <div class="ft-card">
    <form id="ft-form" data-tool="${slug}">
      ${t.form}
      <button class="ft-btn" type="submit">احسب الآن</button>
    </form>
    <div class="ft-out" id="ft-out" hidden></div>
    <p class="ft-note">الحساب بيتم في متصفحك بالكامل. مفيش بيانات بتتبعت لأي مكان، ومفيش تسجيل مطلوب.</p>
  </div>
  ${t.body.map(([h, p]) => `<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join('')}
  <h2>أسئلة شائعة</h2>
  ${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  <h2>عايز أكتر من حاسبة؟</h2>
  <p>منصة <b>EDARA | إدارة</b> فيها مساعد ذكاء اصطناعي، باني أعمال، إدارة مالية، ومولّد مستندات. تقدر تبدأ بحساب مجاني وتجرب بنفسك.</p>
  <p><a class="btn" href="/#/register">ابدأ حساب مجاني</a> <a class="btn ghost" href="/#/pricing">الأسعار</a></p>
  <div class="ft-nav">
    <a href="/tools/profit-calculator">حاسبة الأرباح</a>
    <a href="/tools/break-even-calculator">نقطة التعادل</a>
    <a href="/tools/margin-calculator">هامش الربح</a>
    <a href="/tools/pricing-calculator">تسعير المنتجات</a>
    <a href="/tools/business-idea-generator">أفكار المشاريع</a>
    <a href="/tools/company-name-generator">أسماء الشركات</a>
    <a href="/tools/business-plan-generator">خطة العمل</a>
    <a href="/tools/marketing-plan-generator">خطة التسويق</a>
    <a href="/tools/swot-analyzer">تحليل SWOT</a>
    <a href="/tools/operating-cost-calculator">التكاليف التشغيلية</a>
    <a href="/privacy.html">الخصوصية</a>
    <a href="/terms.html">الشروط</a>
  </div>
  <p class="ft-note">الأدوات والتوقعات الحسابية استرشادية وليست نصيحة مالية أو ضمانًا للربح. © EDARA | إدارة</p>
</main>
<script src="/js/free-tools.js"></script>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const p = context.params.path;
  const slug = Array.isArray(p) ? p[0] : p;
  const t = TOOLS[slug];
  if (!t) {
    const list = Object.keys(TOOLS).map((k) => `<li><a href="/tools/${k}" style="color:#e5c65c">${esc(TOOLS[k].name)}</a> — ${esc(TOOLS[k].desc)}</li>`).join('');
    return new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>الأدوات المجانية | EDARA | إدارة</title><meta name="description" content="عشرة أدوات مجانية لحساب أرباحك وتكاليفك وخططك، بدون تسجيل."><link rel="canonical" href="${SITE}/tools"><link rel="stylesheet" href="/css/style.css"></head><body><main class="ft-wrap"><h1>الأدوات المجانية في إدارة</h1><ul>${list}</ul><p><a class="btn" href="/">الرئيسية</a></p></main></body></html>`, {
      status: slug ? 404 : 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
    });
  }
  return new Response(page(slug, t), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

export async function onRequest(context) {
  if (context.request.method === 'GET' || context.request.method === 'HEAD') return onRequestGet(context);
  return new Response('Method Not Allowed', { status: 405 });
}
