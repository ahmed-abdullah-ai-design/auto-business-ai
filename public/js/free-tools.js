// Free public tools: client-side only, no account, no network calls.
(function () {
  const f = document.getElementById('ft-form');
  const out = document.getElementById('ft-out');
  if (!f || !out) return;
  const tool = f.getAttribute('data-tool');
  const n = (name) => {
    const el = f.querySelector('[name="' + name + '"]');
    const v = el ? Number(String(el.value).replace(/,/g, '')) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  const s = (name) => {
    const el = f.querySelector('[name="' + name + '"]');
    return el ? String(el.value || '').trim() : '';
  };
  const money = (x) => (Math.round(x * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const pct = (x) => (Math.round(x * 10) / 10).toLocaleString('en-US');
  const lines = (name) => s(name).split(/\n+/).map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  const row = (k, v) => '<div>' + k + ': <b>' + v + '</b></div>';

  const calc = {
    'profit-calculator': () => {
      const rev = n('revenue'), cogs = n('cogs'), opex = n('opex');
      const gross = rev - cogs, net = gross - opex, margin = rev > 0 ? (net / rev) * 100 : 0;
      return row('إجمالي الربح', money(gross)) + row('صافي الربح', money(net)) +
        row('هامش الربح الصافي', pct(margin) + '%') +
        row('الحكم', net >= 0 ? 'المشروع رابح في هذه الفترة' : 'المشروع خاسر في هذه الفترة');
    },
    'break-even-calculator': () => {
      const p = n('price'), v = n('vcost'), fx = n('fixed');
      const cm = p - v;
      if (cm <= 0) return '<div>هامش المساهمة <b>صفر أو أقل</b>، مفيش نقطة تعادل: كل وحدة بتخسر. راجع السعر أو التكلفة المتغيرة.</div>';
      const units = fx / cm;
      return row('هامش المساهمة للوحدة', money(cm)) + row('وحدات التعادل', pct(Math.ceil(units)) + ' وحدة') +
        row('قيمة التعادل', money(Math.ceil(units) * p)) + row('هامش المساهمة %', pct((cm / p) * 100) + '%');
    },
    'margin-calculator': () => {
      const p = n('price'), c = n('cost');
      if (p <= 0) return '<div>أدخل سعر بيع أكبر من صفر.</div>';
      const profit = p - c;
      return row('الربح للوحدة', money(profit)) + row('هامش الربح (من السعر)', pct((profit / p) * 100) + '%') +
        row('معدل الربح markup (من التكلفة)', c > 0 ? pct((profit / c) * 100) + '%' : '—');
    },
    'pricing-calculator': () => {
      const c = n('cost'), m = Math.min(95, Math.max(0, n('margin'))) / 100;
      const price = c / (1 - m);
      return row('السعر المقترح للوحدة', money(price)) + row('ربح الوحدة', money(price - c)) +
        row('الهامش المستهدف', pct(m * 100) + '%') +
        '<div style="font-size:.85rem;color:#9fb0cc;margin-top:8px">قارن السعر بالسوق وبالتكاليف المخفية قبل الاعتماد عليه.</div>';
    },
    'business-idea-generator': () => {
      const skills = s('skills') || 'مهاراتك', budget = n('budget'), market = s('market') || 'سوقك المحلي';
      const pool = [
        ['خدمة مهارية مباشرة', 'بِع ' + skills + ' كخدمة لعملاء ' + market + '. تحقق: اعرض الخدمة على 5 أشخاص واطلب دفعة صغيرة.', 0],
        ['منتج رقمي', 'حوّل خبرتك في ' + skills + ' لقوالب أو دليل مكتوب يتباع أونلاين.', 50],
        ['وساطة محلية', 'وصّل بائع ومشتري في ' + market + ' وخذ عمولة. تحقق: اتفق مع بائع واحد قبل التسويق.', 100],
        ['خدمة بالطلب', 'نفّذ ' + skills + ' بالطلب مع تسليم محدد زمنيًا. تحقق: أول 3 طلبات بسعر تجريبي.', 200],
        ['تدريب أو ورشة', 'ورشة صغيرة عن ' + skills + ' لجمهور ' + market + '. تحقق: املأ قائمة انتظار قبل الحجز.', 300],
      ].filter((x) => !budget || budget >= x[2]);
      if (!pool.length) return '<div>ميزانيتك أقل من بداية أي نموذج في المكتبة. ابدأ بخدمة مهارية بميزانية صفر.</div>';
      return pool.map((x) => '<div style="margin:8px 0"><b>' + x[0] + '</b> — ' + x[1] + '</div>').join('') +
        '<div style="font-size:.85rem;color:#9fb0cc;margin-top:8px">أفكار من قوالب محلية، مش ذكاء اصطناعي. اختبر قبل ما تصرف.</div>';
    },
    'company-name-generator': () => {
      const k = s('keywords').split(/[\s,،]+/).filter(Boolean);
      if (!k.length) return '<div>اكتب كلمة مفتاحية واحدة على الأقل.</div>';
      const st = s('style') || 'modern';
      const base = k.slice(0, 2).join(' ');
      const sets = {
        modern: [base + ' Lab', base + ' Studio', 'Nova ' + k[0], k[0] + 'ly', 'Zayn ' + k[0]],
        classic: [base + ' House', base + ' & Co', 'Dar ' + k[0], k[0] + ' Group', base + ' Trading'],
        arabic: ['دار ' + k[0], k[0] + ' العربية', 'بيت ' + k[0], k[0] + ' مصر', base + ' للخدمات'],
      };
      const names = sets[st] || sets.modern;
      return names.map((x) => '<div style="margin:6px 0">• <b>' + x + '</b></div>').join('') +
        '<div style="font-size:.85rem;color:#9fb0cc;margin-top:8px">اقتراحات فقط. افحص السجل التجاري والدومين والعلامات التجارية قبل الاعتماد.</div>';
    },
    'business-plan-generator': () => {
      const idea = s('idea') || 'فكرتك', aud = s('audience') || 'جمهورك';
      const secs = [
        ['الملخص', 'اكتب في 4 سطور: ' + idea + '، المشكلة، الحل، والطلب المتوقع.'],
        ['المشكلة والحل', 'إيه المشكلة اللي ' + aud + ' بيعاني منها؟ وإزاي ' + idea + ' بيحلها بشكل مختلف؟'],
        ['العميل المستهدف', 'حدد ' + aud + ' بالسن والمكان والاحتياج والقدرة على الدفع.'],
        ['السوق والمنافسون', 'اذكر 3 منافسين وأسعارهم ونقطة ضعفك مقابلهم.'],
        ['نموذج الإيراد', 'إزاي بتكسب: بيع مباشر، اشتراك، عمولة، أو خدمة؟ وكم متوسط الفاتورة؟'],
        ['خطة التشغيل', 'الخطوات اليومية، الأدوات، ومن ينفذ كل خطوة.'],
        ['الخطة التسويقية', 'قناة واحدة أساسية، رسالة واحدة، وميزانية محددة.'],
        ['التوقعات المالية', 'إيراد متوقع، تكلفة متغيرة، تكاليف ثابتة، ونقطة التعادل — بافتراضات مكتوبة.'],
        ['المخاطر', '3 مخاطر محتملة وخطة تقليل كل واحد.'],
        ['خطة التنفيذ', 'أول 30 يوم: ما الذي سيتحقق أسبوع بأسبوع.'],
      ];
      return secs.map((x, i) => '<div style="margin:8px 0"><b>' + (i + 1) + '. ' + x[0] + '</b><br>' + x[1] + '</div>').join('') +
        '<div style="font-size:.85rem;color:#9fb0cc;margin-top:8px">هيكل من قوالب محلية. الأرقام والافتراضات لازم تكون من بحثك.</div>';
    },
    'marketing-plan-generator': () => {
      const aud = s('audience') || 'جمهورك', ch = s('channel') || 'قناتك الرئيسية', b = n('budget');
      const msg = 'رسالة أساسية: ساعد ' + aud + ' على تحقيق نتيجة محددة بأقل مجهود.';
      return '<div style="margin:6px 0"><b>' + msg + '</b></div>' +
        '<div style="margin:6px 0">القناة الرئيسية: <b>' + ch + '</b> — ركّز عليها 4 أسابيع قبل التوسع.</div>' +
        '<div style="margin:6px 0">الميزانية الشهرية: <b>' + money(b) + '</b> — وزّعها 60% وصول، 30% محتوى، 10% تجارب.</div>' +
        '<div style="margin:6px 0">جدول أسبوعي: أسبوع 1 عرض القيمة، أسبوع 2 دليل/نتيجة، أسبوع 3 مقارنة، أسبوع 4 عرض محدود.</div>' +
        '<div style="margin:6px 0">مؤشرات: عدد الاستفسارات، تكلفة الاستفسار، نسبة التحويل.</div>' +
        '<div style="font-size:.85rem;color:#9fb0cc;margin-top:8px">هيكل من قوالب محلية، مش ذكاء اصطناعي.</div>';
    },
    'swot-analyzer': () => {
      const groups = [
        ['نقاط القوة', lines('strengths'), 'قوة + فرصة ← هجوم: استغلها بسرعة.'],
        ['نقاط الضعف', lines('weaknesses'), 'ضعف + فرصة ← تطوير: عالج الضعف عشان تلحق الفرصة.'],
        ['الفرص', lines('opportunities'), 'فرصة + قوة ← توسّع بخطوة صغيرة محسوبة.'],
        ['التهديدات', lines('threats'), 'تهديد + ضعف ← تجنّب: قلّل التعرض وراقب المؤشرات.'],
      ];
      let h = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">';
      groups.forEach((g) => {
        h += '<div style="background:rgba(255,255,255,.04);border-radius:10px;padding:10px"><b>' + g[0] + '</b><ul style="margin:8px 0 0;padding-inline-start:18px">' +
          (g[1].length ? g[1].map((x) => '<li>' + x.replace(/</g, '&lt;') + '</li>').join('') : '<li style="color:#9fb0cc">—</li>') + '</ul></div>';
      });
      h += '</div>';
      h += groups.map((g) => '<div style="margin:6px 0">' + g[2] + '</div>').join('');
      return h;
    },
    'operating-cost-calculator': () => {
      const items = ['rent', 'salaries', 'utilities', 'marketing', 'other'].map((k) => n(k));
      const total = items.reduce((a, b) => a + b, 0);
      const pctOf = (x) => (total > 0 ? ' (' + pct((x / total) * 100) + '%)' : '');
      return row('الإجمالي الشهري', money(total)) + row('الإجمالي السنوي', money(total * 12)) +
        row('التكلفة اليومية التقريبية', money(total / 30)) +
        row('الإيجار', money(items[0]) + pctOf(items[0])) + row('الرواتب', money(items[1]) + pctOf(items[1])) +
        row('المرافق', money(items[2]) + pctOf(items[2])) + row('التسويق', money(items[3]) + pctOf(items[3]));
    },
  };

  const fn = calc[tool];
  if (!fn) return;
  const run = (ev) => {
    if (ev) ev.preventDefault();
    try {
      out.hidden = false;
      out.innerHTML = fn();
    } catch (e) {
      out.hidden = false;
      out.innerHTML = '<div>تعذر الحساب. راجع الأرقام المدخلة.</div>';
    }
    return false;
  };
  f.addEventListener('submit', run);
  f.addEventListener('input', () => { if (!out.hidden) run(); });
})();
