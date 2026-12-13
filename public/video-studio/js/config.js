// Static config: what the studio can produce, and the honest state of every engine.
export const CONTENT_TYPES = [
  { id: 'youtube-long', ar: 'فيديو يوتيوب طويل' },
  { id: 'shorts', ar: 'شورتس / ريلز' },
  { id: 'tiktok', ar: 'تيك توك' },
  { id: 'ad', ar: 'إعلان تجاري' },
  { id: 'educational', ar: 'فيديو تعليمي' },
  { id: 'documentary', ar: 'قصة وثائقية' },
  { id: 'science', ar: 'علوم وغموض' },
  { id: 'product', ar: 'تسويق منتج' },
  { id: 'promo', ar: 'فيديو سينمائي ترويجي' },
];

export const VOICES = {
  ar: [
    { id: 'ar-EG-ShakirNeural', label: 'شاكر — مصري (رجالي)', model: 'edge' },
    { id: 'ar-EG-SalmaNeural', label: 'سلمى — مصرية (نسائي)', model: 'edge' },
    { id: 'fahad', label: 'فهد — سعودي (رجالي، Groq)', model: 'canopylabs/orpheus-arabic-saudi' },
    { id: 'lulwa', label: 'لولوة — سعودية (نسائي، Groq)', model: 'canopylabs/orpheus-arabic-saudi' },
  ],
  en: [
    { id: 'en-US-GuyNeural', label: 'Guy — English (male)', model: 'edge' },
    { id: 'en-US-AriaNeural', label: 'Aria — English (female)', model: 'edge' },
    { id: 'en-GB-SoniaNeural', label: 'Sonia — English UK (female)', model: 'edge' },
    { id: 'troy', label: 'Troy — English (Groq)', model: 'canopylabs/orpheus-v1-english' },
  ],
};

// Prices read from each service's own pricing page on the date below.
export const PRICES_CHECKED = '11 ديسمبر 2026';

export const CAPS = [
  {
    ar: 'كتابة السيناريو وتقسيم المشاهد والستوري بورد',
    status: 'live', needsKey: true,
    detail: 'Groq · openai/gpt-oss-120b، رد منظّم على شكل JSON وبيتقرأ ويتعدل مشهد مشهد.',
  },
  {
    ar: 'التعليق الصوتي',
    status: 'off', needsKey: false,
    detail: 'متوقف مؤقتًا: المحرك اللي كان بيشغّله مش خدمة صوت مدعومة رسميًا، وحقوق استخدام ناتجه مش متأكدة. هيرجع لما نربط خدمة مدعومة بحقوق واضحة. باقي الاستوديو شغال من غيره.',
  },
  {
    ar: 'نسخة مدفوعة ثابتة من الصوت المصري',
    status: 'off', needsKey: false,
    price: 'Azure Speech: ‏$15 لكل مليون حرف، و0.5 مليون حرف neural مجانًا شهريًا',
    detail: 'مش متصل. التعليق الصوتي متوقف دلوقتي، ولما يرجع لازم يكون من خدمة مدعومة بحقوق واضحة. Azure Speech بيدي الأصوات المصرية (ar-EG-SalmaNeural و ar-EG-ShakirNeural) بشكل تعاقدي، وده الطريق الأنظف لو قررنا نفعّل الصوت المدفوع.',
  },
  {
    ar: 'الترجمة والملف النصي SRT',
    status: 'live', needsKey: false,
    detail: 'بتتولد من نفس نص التعليق، ومقسمة على مدة الصوت الحقيقي، وبتتحرق في الفيديو وبتنزل ملف SRT لوحده.',
  },
  {
    ar: 'الرندر والتصدير',
    status: 'live', needsKey: false,
    detail: 'في المتصفح نفسه: رسم إطار بإطار 30fps بجودة 1080p، ترميز WebCodecs إلى MP4 أو WebM، ومكس الصوت مع الفيديو.',
  },
  {
    ar: 'توليد مشاهد فيديو حقيقية (لقطات مصوّرة)',
    status: 'off', needsKey: false,
    price: 'Runway ‏$15/شهر · Kling ‏~$10/شهر سنوي · Luma ‏$30/شهر · Veo عبر Gemini API ‏~$0.10/ثانية 720p',
    detail: 'دي الخدمة اللي لسه مش متصلة. لما تتوصل، كل مشهد في الستوري بورد بيتحول للقطة فيديو مولّدة بدل المشهد المتحرك الحالي.',
  },
  {
    ar: 'توليد صور بالذكاء الاصطناعي',
    status: 'off', needsKey: false,
    price: 'Cloudflare Workers AI: ‏10,000 Neuron يوميًا مجانًا، بعدها $0.011 لكل 1000 Neuron',
    detail: 'مش متصلة. تفيد في خلفيات وصور ثابتة لكل مشهد قبل تحويلها لحركة كاميرا.',
  },
  {
    ar: 'موسيقى خلفية مرخّصة',
    status: 'off', needsKey: false,
    price: 'اشتراك شهري في خدمة موسيقى (Epidemic Sound / Artlist)',
    detail: 'مش متصلة، وعشان كده الفيديو بيطلع من غير موسيقى. مش بنحط موسيقى من غير ترخيص.',
  },
];
