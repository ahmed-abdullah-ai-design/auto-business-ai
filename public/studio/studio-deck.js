/* EDARA Presentation Studio - deck model + layout engine.
   One layout engine produces primitive elements (inches) consumed by:
   - the HTML renderer (editor, PDF, PNG)
   - the native PPTX renderer (editable text/shapes/charts/tables)
   No DOM dependency, so the same code runs in the browser and in Node tests. */
(function (root) {
  const W = 13.333, H = 7.5;           // 16:9 inches
  const M = 0.9;                        // side margin
  // His standing attribution, in his own word order: trainer first, then the name.
  const DEFAULT_AUTHOR_AR = '\u0627\u0644\u0645\u062f\u0631\u0628 \u0623\u062d\u0645\u062f \u0645\u062d\u0645\u062f \u0639\u0628\u062f\u0627\u0644\u0644\u0647';
  const DEFAULT_AUTHOR_EN = 'Trainer Ahmed Mohamed Abdallah';
  const LEGACY_AUTHOR = '\u0623\u062d\u0645\u062f \u0645\u062d\u0645\u062f \u0639\u0628\u062f\u0627\u0644\u0644\u0647 \u2014 \u0645\u062f\u0631\u0628';
  const DEFAULT_AUTHOR = DEFAULT_AUTHOR_AR;

  // A deck-level credit the user typed wins; the built-in credit follows the deck language.
  function authorFor(deck, slide) {
    const a = String(deck.author || '').trim();
    if (!a || a === DEFAULT_AUTHOR_AR || a === DEFAULT_AUTHOR_EN || a === LEGACY_AUTHOR) {
      return isAr(deck, slide) ? DEFAULT_AUTHOR_AR : DEFAULT_AUTHOR_EN;
    }
    return a;
  }

  const THEMES = {
    'navy-exec': {
      id: 'navy-exec', labelAr: 'كحلي تنفيذي', labelEn: 'Navy Executive',
      bg: '0A1F44', panel: '122B57', fg: 'FFFFFF', muted: 'B9C6DE',
      accent: 'C9A227', accent2: '4C7BD9', onAccent: '0A1F44',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    'light-editorial': {
      id: 'light-editorial', labelAr: 'فاتح تحريري', labelEn: 'Light Editorial',
      bg: 'F7F5F0', panel: 'FFFFFF', fg: '101828', muted: '5A6478',
      accent: '0A1F44', accent2: 'C9A227', onAccent: 'FFFFFF',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    academic: {
      id: 'academic', labelAr: 'أكاديمي', labelEn: 'Academic',
      bg: 'FFFFFF', panel: 'F2F4F7', fg: '14213D', muted: '5B6472',
      accent: '7A1F2B', accent2: 'C9A227', onAccent: 'FFFFFF',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    pitch: {
      id: 'pitch', labelAr: 'عرض استثماري', labelEn: 'Startup Pitch',
      bg: '07132B', panel: '10224A', fg: 'FFFFFF', muted: 'A9B7D0',
      accent: 'E8C25A', accent2: '2EC4B6', onAccent: '07132B',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    marketing: {
      id: 'marketing', labelAr: 'تسويق ومبيعات', labelEn: 'Marketing & Sales',
      bg: 'FFF8F2', panel: 'FFFFFF', fg: '1F1A17', muted: '6B6259',
      accent: 'B3402A', accent2: 'C9A227', onAccent: 'FFFFFF',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    tech: {
      id: 'tech', labelAr: 'تقنية وذكاء اصطناعي', labelEn: 'Technology & AI',
      bg: '0B1220', panel: '141E33', fg: 'F2F6FF', muted: '9AA9C6',
      accent: '3ED0C4', accent2: '6C8CFF', onAccent: '08101C',
      fontAr: 'Cairo', fontEn: 'Arial', bodyAr: 'Cairo', bodyEn: 'Arial',
    },
    luxury: {
      id: 'luxury', labelAr: 'فاخر', labelEn: 'Luxury & Premium',
      bg: '111111', panel: '1C1B18', fg: 'F5EFE3', muted: 'B7AC98',
      accent: 'C8A96B', accent2: '8C7A57', onAccent: '111111',
      fontAr: 'Cairo', fontEn: 'Georgia', bodyAr: 'Cairo', bodyEn: 'Georgia',
    },
  };

  const T = (deck) => THEMES[deck.theme] || THEMES['navy-exec'];

  function isAr(deck, slide) {
    const lang = (slide && slide.lang) || deck.lang || 'ar';
    return lang === 'ar';
  }
  function headingFont(deck, slide) { const t = T(deck); return isAr(deck, slide) ? t.fontAr : t.fontEn; }
  function bodyFont(deck, slide) { const t = T(deck); return isAr(deck, slide) ? t.bodyAr : t.bodyEn; }

  /* ---------- helpers ---------- */
  function textEl(o) { return Object.assign({ type: 'text', align: 'right', valign: 'top', bold: false, size: 18, lineSpacing: 1.15 }, o); }
  function bulletsEl(o) { return Object.assign({ type: 'bullets', align: 'right', valign: 'top', size: 18, lineSpacing: 1.25, bullet: '\u2022', field: 'bullets' }, o); }
  function rectEl(o) { return Object.assign({ type: 'rect', line: null, radius: 0.04 }, o); }

  function footer(deck, slide, idx, total) {
    const t = T(deck);
    const ar = isAr(deck, slide);
    const out = [];
    out.push(textEl({
      x: M, y: H - 0.62, w: 6.2, h: 0.3, text: authorFor(deck, slide), size: 10.5, color: t.muted, singleLine: true,
      font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
    }));
    out.push(textEl({
      x: W - M - 1.2, y: H - 0.62, w: 1.2, h: 0.32, text: String(idx + 1) + ' / ' + String(total),
      size: 10.5, color: t.muted, font: bodyFont(deck, slide), align: ar ? 'left' : 'right',
    }));
    return out;
  }

  function slideTitle(deck, slide) {
    const t = T(deck);
    const ar = isAr(deck, slide);
    return [
      textEl({
        x: M, y: 0.62, w: W - 2 * M, h: 1.05, text: slide.title || '', field: 'title', size: slide.titleSize || 34,
        bold: true, color: t.fg, font: headingFont(deck, slide), align: ar ? 'right' : 'left',
        valign: 'middle', fit: 'shrink',
      }),
      rectEl({ x: ar ? W - M - 1.5 : M, y: 1.78, w: 1.5, h: 0.055, fill: t.accent }),
    ];
  }

  /* ---------- layouts ---------- */
  const LAYOUTS = {
    cover(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [];
      els.push(rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg }));
      els.push(rectEl({ x: ar ? W - 0.28 : 0, y: 0, w: 0.28, h: H, fill: t.accent }));
      els.push(rectEl({ x: ar ? W - 0.28 : 0, y: H - 2.1, w: 0.28, h: 2.1, fill: t.accent2 }));
      if (slide.kicker) els.push(textEl({
        x: M, y: 1.5, w: W - 2 * M, h: 0.5, text: slide.kicker, field: 'kicker', size: 15, bold: true,
        color: t.accent, font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      els.push(textEl({
        x: M, y: 2.05, w: W - 2 * M, h: 2.1, text: slide.title || '', field: 'title', size: slide.titleSize || 52, bold: true,
        color: t.fg, font: headingFont(deck, slide), align: ar ? 'right' : 'left', valign: 'middle', fit: 'shrink', lineSpacing: 1.05,
      }));
      if (slide.subtitle) els.push(textEl({
        x: M, y: 4.25, w: W - 2 * M - 1.0, h: 1.2, text: slide.subtitle, field: 'subtitle', size: 20,
        color: t.muted, font: bodyFont(deck, slide), align: ar ? 'right' : 'left', lineSpacing: 1.3, fit: 'shrink',
      }));
      els.push(textEl({
        x: M, y: H - 1.35, w: W - 2 * M, h: 0.5, text: slide.meta || authorFor(deck, slide), field: 'meta', size: 13,
        color: t.muted, font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      return els;
    },

    section(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.panel })];
      els.push(textEl({
        x: M, y: 2.35, w: 3.0, h: 1.6, text: String(slide.number || ctx.index + 1).padStart(2, '0'),
        size: 86, bold: true, color: t.accent, font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      els.push(rectEl({ x: ar ? W - M - 1.2 : M, y: 4.0, w: 1.2, h: 0.06, fill: t.accent }));
      els.push(textEl({
        x: M, y: 4.25, w: W - 2 * M, h: 1.3, text: slide.title || '', field: 'title', size: slide.titleSize || 40, bold: true,
        color: t.fg, font: headingFont(deck, slide), align: ar ? 'right' : 'left', fit: 'shrink',
      }));
      if (slide.subtitle) els.push(textEl({
        x: M, y: 5.55, w: W - 2 * M, h: 0.7, text: slide.subtitle, field: 'subtitle', size: 17, color: t.muted,
        font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      return els;
    },

    bullets(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push.apply(els, slideTitle(deck, slide));
      const items = (slide.bullets || []).slice(0, 6);
      const n = items.length || 1;
      const size = n <= 3 ? 22 : n === 4 ? 20 : 18;
      els.push(bulletsEl({
        x: M, y: 2.15, w: W - 2 * M, h: 4.35, items: items, size: size, color: t.fg,
        font: bodyFont(deck, slide), align: ar ? 'right' : 'left', accent: t.accent, gap: 14,
      }));
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    'two-col'(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push.apply(els, slideTitle(deck, slide));
      const colW = (W - 2 * M - 0.55) / 2;
      const firstX = ar ? M + colW + 0.55 : M;
      const secondX = ar ? M : M + colW + 0.55;
      els.push(bulletsEl({
        x: firstX, y: 2.2, w: colW, h: 4.3, items: (slide.bullets || []).slice(0, 6), size: 18,
        color: t.fg, font: bodyFont(deck, slide), align: ar ? 'right' : 'left', accent: t.accent, gap: 12,
      }));
      if (slide.image) {
        els.push({ type: 'image', x: secondX, y: 2.2, w: colW, h: 3.2, src: slide.image, fit: 'cover' });
      } else {
        els.push(rectEl({ x: secondX, y: 2.2, w: colW, h: 3.2, fill: t.panel, line: t.accent, lineWidth: 1 }));
        els.push(textEl({
          x: secondX + 0.3, y: 2.55, w: colW - 0.6, h: 2.5, text: slide.callout || '', field: 'callout', size: 19,
          color: t.fg, font: bodyFont(deck, slide), align: ar ? 'right' : 'left', valign: 'middle', lineSpacing: 1.3, fit: 'shrink',
        }));
      }
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    stats(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push.apply(els, slideTitle(deck, slide));
      const stats = (slide.stats || []).slice(0, 3);
      const gap = 0.4, n = Math.max(stats.length, 1);
      const cw = (W - 2 * M - gap * (n - 1)) / n;
      stats.forEach(function (s, i) {
        const order = ar ? n - 1 - i : i;
        const x = M + order * (cw + gap);
        els.push(rectEl({ x: x, y: 2.3, w: cw, h: 3.3, fill: t.panel, line: t.accent, lineWidth: 1.2 }));
        els.push(textEl({
          x: x + 0.2, y: 2.65, w: cw - 0.4, h: 1.3, text: String(s.value || ''), field: 'stats', statIndex: i, part: 'value', size: 46, bold: true,
          color: t.accent, font: bodyFont(deck, slide), align: 'center', valign: 'middle', fit: 'shrink',
        }));
        els.push(textEl({
          x: x + 0.2, y: 4.0, w: cw - 0.4, h: 1.3, text: String(s.label || ''), field: 'stats', statIndex: i, part: 'label', size: 17, color: t.fg,
          font: bodyFont(deck, slide), align: 'center', valign: 'top', fit: 'shrink', lineSpacing: 1.25,
        }));
      });
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    quote(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.panel })];
      els.push(textEl({
        x: M + 0.4, y: 1.35, w: 1.2, h: 1.2, text: '\u201D', size: 96, bold: true, color: t.accent,
        font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      els.push(textEl({
        x: M + 1.2, y: 2.1, w: W - 2 * M - 1.2, h: 2.7, text: slide.title || slide.quote || '', field: 'title',
        size: slide.titleSize || 30, color: t.fg, font: headingFont(deck, slide),
        align: ar ? 'right' : 'left', valign: 'middle', lineSpacing: 1.35, fit: 'shrink',
      }));
      if (slide.subtitle) els.push(textEl({
        x: M + 1.2, y: 5.0, w: W - 2 * M - 1.2, h: 0.6, text: slide.subtitle, field: 'subtitle', size: 15, bold: true,
        color: t.accent, font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    table(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push.apply(els, slideTitle(deck, slide));
      const tb = slide.table || { head: [], rows: [] };
      els.push({
        type: 'table', x: M, y: 2.2, w: W - 2 * M, h: 4.2, head: tb.head || [], rows: (tb.rows || []).slice(0, 8),
        font: bodyFont(deck, slide), size: (tb.rows || []).length > 5 ? 12.5 : 14.5, color: t.fg, headColor: t.onAccent,
        headFill: t.accent, border: t.muted, align: ar ? 'right' : 'left', rtl: ar, bg: t.bg, panel: t.panel,
      });
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    chart(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push.apply(els, slideTitle(deck, slide));
      const ch = slide.chart || { kind: 'bar', labels: [], values: [] };
      els.push({
        type: 'chart', x: M, y: 2.15, w: W - 2 * M, h: 4.35, kind: ch.kind || 'bar',
        labels: ch.labels || [], values: ch.values || [], title: ch.title || '',
        color: t.accent, color2: t.accent2, font: bodyFont(deck, slide), textColor: t.fg, gridColor: t.muted,
        rtl: ar,
      });
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    image(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      if (slide.image) els.push({ type: 'image', x: 0, y: 0, w: W, h: H, src: slide.image, fit: 'cover' });
      els.push(rectEl({ x: 0, y: H - 2.3, w: W, h: 2.3, fill: t.bg }));
      els.push(textEl({
        x: M, y: H - 2.05, w: W - 2 * M, h: 0.95, text: slide.title || '', field: 'title', size: 30, bold: true,
        color: t.fg, font: headingFont(deck, slide), align: ar ? 'right' : 'left', fit: 'shrink',
      }));
      if (slide.subtitle) els.push(textEl({
        x: M, y: H - 1.1, w: W - 2 * M, h: 0.6, text: slide.subtitle, field: 'subtitle', size: 15, color: t.muted,
        font: bodyFont(deck, slide), align: ar ? 'right' : 'left',
      }));
      els.push.apply(els, footer(deck, slide, ctx.index, ctx.total));
      return els;
    },

    closing(deck, slide, ctx) {
      const t = T(deck), ar = isAr(deck, slide);
      const els = [rectEl({ x: 0, y: 0, w: W, h: H, fill: t.bg })];
      els.push(rectEl({ x: 0, y: H / 2 - 0.9, w: W, h: 1.8, fill: t.panel }));
      els.push(textEl({
        x: M, y: H / 2 - 0.75, w: W - 2 * M, h: 1.1, text: slide.title || (ar ? 'شكرًا' : 'Thank you'), field: 'title',
        size: slide.titleSize || 46, bold: true, color: t.accent, font: headingFont(deck, slide),
        align: 'center', valign: 'middle',
      }));
      if (slide.subtitle) els.push(textEl({
        x: M, y: H / 2 + 0.35, w: W - 2 * M, h: 0.5, text: slide.subtitle, field: 'subtitle', size: 15, color: t.fg,
        font: bodyFont(deck, slide), align: 'center',
      }));
      if (slide.meta) els.push(textEl({
        x: M, y: H - 1.4, w: W - 2 * M, h: 0.5, text: slide.meta, field: 'meta', size: 13, color: t.muted,
        font: bodyFont(deck, slide), align: 'center',
      }));
      return els;
    },
  };

  const LAYOUT_IDS = Object.keys(LAYOUTS);

  function buildSlide(deck, slide, index, total) {
    const fn = LAYOUTS[slide.layout] || LAYOUTS.bullets;
    return { index: index, layout: slide.layout || 'bullets', elements: fn(deck, slide, { index: index, total: total }) };
  }

  function buildDeck(deck) {
    const total = deck.slides.length;
    return deck.slides.map(function (s, i) { return buildSlide(deck, s, i, total); });
  }

  function newSlide(layout, lang) {
    const ar = (lang || 'ar') === 'ar';
    const base = { id: 's' + Math.random().toString(36).slice(2, 9), layout: layout || 'bullets', notes: '' };
    if (layout === 'cover') return Object.assign(base, { kicker: ar ? 'عرض تقديمي' : 'PRESENTATION', title: ar ? 'عنوان العرض' : 'Deck title', subtitle: ar ? 'سطر توضيحي قصير' : 'A short supporting line', meta: '' });
    if (layout === 'section') return Object.assign(base, { title: ar ? 'عنوان القسم' : 'Section title', subtitle: '' });
    if (layout === 'stats') return Object.assign(base, { title: ar ? 'أرقام أساسية' : 'Key numbers', stats: [{ value: '—', label: ar ? 'الوصف' : 'Label' }] });
    if (layout === 'quote') return Object.assign(base, { title: ar ? 'اقتباس' : 'Quote', subtitle: '' });
    if (layout === 'table') return Object.assign(base, { title: ar ? 'جدول' : 'Table', table: { head: ar ? ['البند', 'القيمة'] : ['Item', 'Value'], rows: [['—', '—']] } });
    if (layout === 'chart') return Object.assign(base, { title: ar ? 'رسم بياني' : 'Chart', chart: { kind: 'bar', labels: ar ? ['أ', 'ب', 'ج'] : ['A', 'B', 'C'], values: [3, 5, 4] } });
    if (layout === 'two-col') return Object.assign(base, { title: ar ? 'عنوان الشريحة' : 'Slide title', bullets: [ar ? 'نقطة أولى' : 'First point'], callout: ar ? 'ملاحظة جانبية' : 'Side note' });
    if (layout === 'closing') return Object.assign(base, { title: ar ? 'شكرًا' : 'Thank you', subtitle: '', meta: '' });
    return Object.assign(base, { title: ar ? 'عنوان الشريحة' : 'Slide title', bullets: [ar ? 'نقطة أولى' : 'First point', ar ? 'نقطة ثانية' : 'Second point'] });
  }

  function emptyDeck(opts) {
    opts = opts || {};
    const lang = opts.lang || 'ar';
    return {
      title: opts.title || (lang === 'ar' ? 'عرض جديد' : 'New deck'),
      lang: lang, theme: opts.theme || 'navy-exec', size: '16:9', author: opts.author || DEFAULT_AUTHOR,
      slides: [newSlide('cover', lang), newSlide('bullets', lang), newSlide('closing', lang)],
    };
  }

  // Rule-based text review. Every rule is mechanical and explainable, so the
  // label stays honest: this is a quick check, not a spell checker.
  const REVIEW_RULES = [
    { id: 'dbl-space', level: 'warn', test: function (t) { return /[ \t]{2,}/.test(t); }, msg: 'مسافة مكررة' },
    { id: 'space-before-punct', level: 'warn', test: function (t) { return /[ \t]+[،؛؟!:.]/.test(t); }, msg: 'مسافة قبل علامة ترقيم' },
    { id: 'no-space-after-punct', level: 'warn', test: function (t) { return /[،؛؟!:.][^\s\d\u0660-\u0669)%\]»"',.]/.test(t); }, msg: 'علامة ترقيم بدون مسافة بعدها' },
    { id: 'doubled-punct', level: 'warn', test: function (t) { return /[!؟]{2,}/.test(t) || /(^|[^.\d])\.\.(?!\.)/.test(t); }, msg: 'علامة ترقيم مكررة' },
    { id: 'mixed-digits', level: 'warn', test: function (t) { return /[0-9]/.test(t) && /[\u0660-\u0669]/.test(t); }, msg: 'أرقام عربية وإنجليزية في نفس النص' },
    { id: 'edge-space', level: 'warn', test: function (t) { return /^[ \t]|[ \t]$/.test(t); }, msg: 'مسافة زايدة في بداية النص أو نهايته' }
  ];

  function repeatedWord(t) {
    const words = t.split(/\s+/).filter(Boolean);
    for (let i = 1; i < words.length; i++) {
      const a = words[i - 1].replace(/[^\p{L}\p{N}]/gu, '');
      const b = words[i].replace(/[^\p{L}\p{N}]/gu, '');
      if (a.length > 1 && a.toLowerCase() === b.toLowerCase()) return words[i];
    }
    return '';
  }

  function quickReview(deck) {
    const out = [];
    const seen = {};
    const FIELDS = { title: 'العنوان', subtitle: 'السطر التوضيحي', bullets: 'نقطة', table: 'الجدول', notes: 'ملاحظات الشريحة', callout: 'النص الجانبي', stats: 'الأرقام' };
    function scan(i, field, raw) {
      const t = String(raw == null ? '' : raw);
      if (!t.trim()) return;
      const hits = [];
      REVIEW_RULES.forEach(function (r) { if (r.test(t)) hits.push(r.msg); });
      const rep = repeatedWord(t);
      if (rep) hits.push('كلمة مكررة: «' + rep + '»');
      hits.forEach(function (msg) {
        const key = i + '|' + field + '|' + msg;
        if (seen[key]) return;
        seen[key] = 1;
        out.push({ slide: i, field: field, level: 'warn', msg: 'شريحة ' + (i + 1) + ' (' + (FIELDS[field] || field) + '): ' + msg });
      });
    }
    (deck.slides || []).forEach(function (s, i) {
      scan(i, 'title', s.title);
      scan(i, 'subtitle', s.subtitle);
      scan(i, 'callout', s.callout);
      scan(i, 'notes', s.notes);
      (s.bullets || []).forEach(function (b) { scan(i, 'bullets', b); });
      if (s.table) {
        (s.table.head || []).forEach(function (h) { scan(i, 'table', h); });
        (s.table.rows || []).forEach(function (r) { (r || []).forEach(function (c) { scan(i, 'table', c); }); });
      }
      (s.stats || []).forEach(function (x) { if (x) { scan(i, 'stats', x.label); scan(i, 'stats', x.value); } });
    });
    return out;
  }

  function checkDeck(deck) {
    const issues = [];
    const total = deck.slides.length;
    if (!total) issues.push({ level: 'error', msg: 'العرض مفيش فيه شرائح.' });
    deck.slides.forEach(function (s, i) {
      const label = 'شريحة ' + (i + 1) + ':';
      const words = [].concat(s.bullets || [], [s.title || ''], [s.subtitle || ''], [s.callout || ''])
        .join(' ').trim().split(/\s+/).filter(Boolean).length;
      if (s.layout === 'bullets' && (s.bullets || []).length > 6) issues.push({ level: 'error', msg: label + ' أكثر من ٦ نقاط.' });
      if (s.layout === 'bullets' && (s.bullets || []).some(function (b) { return String(b).length > 150; })) issues.push({ level: 'warn', msg: label + ' نقطة طويلة جدًا (أكثر من ١٥٠ حرف).' });
      if (words > 90 && ['bullets', 'two-col'].indexOf(s.layout) !== -1) issues.push({ level: 'warn', msg: label + ' الشريحة مزحومة (' + words + ' كلمة).' });
      if (!String(s.title || '').trim() && s.layout !== 'image') issues.push({ level: 'error', msg: label + ' العنوان ناقص.' });
      if (s.layout === 'table' && (!s.table || !s.table.head || !s.table.head.length)) issues.push({ level: 'error', msg: label + ' الجدول بدون رؤوس أعمدة.' });
      if (s.layout === 'chart' && (!s.chart || !s.chart.values || !s.chart.values.length)) issues.push({ level: 'error', msg: label + ' الرسم البياني بدون بيانات.' });
      const els = buildSlide(deck, s, i, total).elements;
      els.forEach(function (e) {
        if (e.x < -0.001 || e.y < -0.001 || e.x + e.w > W + 0.001 || e.y + e.h > H + 0.001) {
          issues.push({ level: 'error', msg: label + ' عنصر خارج حدود الشريحة (' + e.type + ').' });
        }
      });
    });
    return issues;
  }

  const API = { W: W, H: H, M: M, DEFAULT_AUTHOR: DEFAULT_AUTHOR, DEFAULT_AUTHOR_AR: DEFAULT_AUTHOR_AR, DEFAULT_AUTHOR_EN: DEFAULT_AUTHOR_EN, authorFor: authorFor, THEMES: THEMES, LAYOUTS: LAYOUT_IDS, buildDeck: buildDeck, buildSlide: buildSlide, newSlide: newSlide, emptyDeck: emptyDeck, checkDeck: checkDeck, quickReview: quickReview, theme: T, isAr: isAr, headingFont: headingFont, bodyFont: bodyFont };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.StudioDeck = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
