/* EDARA report PDF builder, browser build.
   Generated from lib/pdfreport.js (the same layout the server build uses).
   Needs window.PDFLib, window.fontkit, window.ARABIC_SHAPER and window.AMIRI_B64. */
(function () {
'use strict';
// Server-side PDF for a Copilot report.
// Layout mirrors the report page: cover, executive summary, 12 sections with
// their tables and the two charts. Arabic is shaped with a reshaper because
// pdf-lib/fontkit reverse glyph order for RTL without applying joining forms.
const { PDFDocument, rgb } = window.PDFLib;
const fontkit = window.fontkit;
const shaper = window.ARABIC_SHAPER;
const AMIRI_B64 = window.AMIRI_B64;

const A4 = [595.28, 841.89];
const M = 44;
const W = A4[0];
const RIGHT = W - M;
const MAXW = W - 2 * M;

const NAVY = rgb(0.04, 0.12, 0.27);
const BODY = rgb(0.2, 0.26, 0.36);
const MUTED = rgb(0.42, 0.49, 0.6);
const GOLD = rgb(0.85, 0.67, 0.26);
const LINE = rgb(0.89, 0.91, 0.95);
const PANEL = rgb(0.96, 0.97, 0.99);
const RED = rgb(0.88, 0.36, 0.36);

const hasAr = (s) => /[\u0600-\u06FF]/.test(s);
// pdf-lib lays RTL text out in reverse order, so we shape the letters and
// pre-reverse latin/number runs to make them land the right way round.
function shape(t) {
  let s = String(t == null ? '' : t).replace(/\*\*/g, '');
  // keep "amount CUR" as one latin run so the reversal cannot swap the two
  s = s.replace(/(-?[0-9][0-9.,]*)\s+(EGP|USD|SAR|AED|KWD|QAR|EUR)/g, '$1\u00A0$2');
  // keep multi-word latin phrases (names, currency pairs) in one run so their word order survives
  s = s.replace(/([A-Za-z0-9])\s+(?=[A-Za-z0-9])/g, '$1\u00A0');
  if (!hasAr(s)) return s;
  // fontkit takes the paragraph direction from the first strong character; a line
  // that opens with latin (e.g. "Strengths: ...") would be laid out LTR and its
  // Arabic would come out unjoined-order. Force RTL with a right-to-left mark.
  if (/^[^A-Za-z\u0600-\u06FF]*[A-Za-z]/.test(s)) s = '\u200F' + s;
  const shaped = shaper.convertArabic(s);
  return shaped.replace(/[-+*\[]?[A-Za-z0-9][A-Za-z0-9.,:%\u00A0\/()\-*&'\u2019\[\]+]*/g, (m) => m.split('').reverse().join(''));
}

function money(v, cur) {
  const n = Number(v) || 0;
  return Math.round(n).toLocaleString('en').replace(/,/g, ',') + ' ' + (cur || 'EGP');
}

function decodeB64(b64) {
  if (typeof Buffer !== 'undefined' && Buffer.from) return new Uint8Array(Buffer.from(b64, 'base64'));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

window.EDARA_PDF = { buildReportPdf, decodeB64 };

async function buildReportPdf(study, opts) {
  opts = opts || {};
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(decodeB64(AMIRI_B64), { subset: false });
  doc.setTitle(study.title || 'EDARA report');
  doc.setProducer('EDARA');

  const model = study.model || {};
  const cur = study.currency || model.currency || 'EGP';
  const state = { page: doc.addPage(A4), y: A4[1] - M, first: true };

  function newPage() { state.page = doc.addPage(A4); state.y = A4[1] - M; state.first = false; }
  function need(h) { if (state.y - h < M) newPage(); }
  function tw(t, size) { return font.widthOfTextAtSize(shape(t), size); }

  function draw(text, o) {
    const size = o.size || 11;
    const lead = o.lead || size * 1.62;
    const align = o.align || 'right';
    const color = o.color || BODY;
    const maxw = o.maxw || MAXW;
    const rEdge = RIGHT - (o.indent || 0);
    const words = String(text).replace(/\*\*/g, '').split(/\s+/).filter(Boolean);
    const lines = [];
    let curLine = '';
    for (const w of words) {
      const cand = curLine ? curLine + ' ' + w : w;
      if (tw(cand, size) > maxw && curLine) { lines.push(curLine); curLine = w; }
      else curLine = cand;
    }
    if (curLine) lines.push(curLine);
    for (const line of lines) {
      need(lead);
      const y = state.y - size;
      // fontkit picks the layout direction from the first strong character. A line
      // that opens with a latin label ("Strengths: ...") would then be laid out LTR
      // and its Arabic would come out in the wrong order, so draw the latin label
      // and the Arabic remainder as two right-to-left pieces on the same baseline.
      const lead2 = line.match(/^([A-Za-z][A-Za-z0-9.,:%()&'\-\/ ]*\s)(?=[\u0600-\u06FF])/);
      if (lead2) {
        const label = lead2[1].replace(/\s+$/, '');
        const rest = line.slice(lead2[0].length);
        const lw = font.widthOfTextAtSize(label, size);
        const vRest = shape(rest);
        const rw = font.widthOfTextAtSize(vRest, size);
        const totalW = lw + 6 + rw;
        let right = align === 'center' ? (W + totalW) / 2 : rEdge;
        state.page.drawText(label, { x: right - lw, y, size, font, color });
        right -= lw + 6;
        state.page.drawText(vRest, { x: Math.max(M, right - rw), y, size, font, color });
      } else {
        const v = hasAr(line) ? shape(line) : line;
        const width = font.widthOfTextAtSize(v, size);
        const x = align === 'center' ? (W - width) / 2 : align === 'left' ? M : rEdge - width;
        state.page.drawText(v, { x, y, size, font, color });
      }
      state.y -= lead;
    }
  }

  function rule(color, gap) {
    need((gap || 10) + 2);
    state.page.drawLine({ start: { x: M, y: state.y - 4 }, end: { x: RIGHT, y: state.y - 4 }, thickness: 0.8, color: color || LINE });
    state.y -= (gap || 10) + 4;
  }

  function heading(text) {
    let size = 14.5;
    while (size > 10.5 && font.widthOfTextAtSize(shape(text), size) > MAXW) size -= 0.5;
    need(size * 2 + 34);
    state.y -= 12;
    const v = shape(text);
    const width = font.widthOfTextAtSize(v, size);
    state.page.drawText(v, { x: RIGHT - width, y: state.y - size, size, font, color: NAVY });
    state.y -= size + 8;
    state.page.drawLine({ start: { x: M, y: state.y }, end: { x: RIGHT, y: state.y }, thickness: 1.6, color: GOLD });
    state.y -= 12;
  }

  function bullets(text) {
    for (const raw of String(text).split(/\n+/)) {
      const line = raw.trim();
      if (!line) continue;
      const isBullet = /^[-*•]\s+/.test(line);
      const body = isBullet ? line.replace(/^[-*•]\s+/, '') : line;
      if (isBullet) {
        need(16);
        state.page.drawCircle({ x: RIGHT - 3.4, y: state.y - 6.4, size: 1.6, color: GOLD });
        draw(body, { maxw: MAXW - 14, lead: 11 * 1.62, indent: 12 });
      } else {
        draw(body, { lead: 11 * 1.62 });
      }
    }
  }

  function table(cols, rows, widths) {
    const rowH = 15;
    const totalW = MAXW;
    const ws = widths || cols.map(() => totalW / cols.length);
    const drawRow = (cells, head) => {
      need(rowH + 2);
      let x = RIGHT;
      if (head) state.page.drawRectangle({ x: M, y: state.y - rowH, width: totalW, height: rowH, color: NAVY });
      cells.forEach((cell, i) => {
        const cw = ws[i];
        const size = 8.6;
        const txt = String(cell == null ? '' : cell);
        const v = hasAr(txt) ? shape(txt) : txt;
        const wpx = font.widthOfTextAtSize(v, size);
        const xRight = x - 4;
        const xLeft = x - cw + 4;
        const isNum = /^[-+]?[0-9]/.test(txt);
        const px = isNum ? xLeft : xRight - wpx;
        state.page.drawText(v, { x: Math.max(xLeft, px), y: state.y - rowH + 4, size, font, color: head ? rgb(1, 1, 1) : (i === 0 ? NAVY : BODY) });
        x -= cw;
      });
      if (!head) state.page.drawLine({ start: { x: M, y: state.y - rowH }, end: { x: RIGHT, y: state.y - rowH }, thickness: 0.4, color: LINE });
      state.y -= rowH;
    };
    drawRow(cols, true);
    rows.forEach((r) => drawRow(r, false));
    state.y -= 6;
  }

  function bars(rows) {
    const h = 132, w = MAXW;
    need(h + 26);
    const base = state.y - h;
    const top = state.y - 6;
    const max = Math.max.apply(null, rows.map((r) => Math.max(r.revenue, r.variable + r.fixed, 1)));
    const padL = 16;
    const bw = (w - padL) / rows.length;
    state.page.drawRectangle({ x: M, y: base, width: w, height: h - 12, color: PANEL, borderColor: LINE, borderWidth: 0.5 });
    rows.forEach((r, i) => {
      const x = M + padL + i * bw + bw * 0.18;
      const barW = bw * 0.26;
      const hRev = ((r.revenue / max) * (h - 30));
      const hCost = (((r.variable + r.fixed) / max) * (h - 30));
      state.page.drawRectangle({ x, y: base + 4, width: barW, height: hRev, color: GOLD });
      state.page.drawRectangle({ x: x + barW + 1.5, y: base + 4, width: barW, height: hCost, color: rgb(0.3, 0.55, 0.91) });
      const lbl = String(r.m);
      state.page.drawText(lbl, { x: x + barW, y: base - 8, size: 6.5, font, color: MUTED });
    });
    const fmt = (v) => (Math.abs(v) >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)));
    [0, max / 2, max].forEach((t) => {
      const y = base + 4 + (t / max) * (h - 30);
      state.page.drawText(fmt(t), { x: M + 2, y: y - 3, size: 6.5, font, color: MUTED });
    });
    state.y = base - 22;
  }

  function lineChart(vals) {
    const h = 128, w = MAXW;
    need(h + 24);
    const base = state.y - h;
    const max = Math.max.apply(null, vals.concat([1]));
    const min = Math.min.apply(null, vals.concat([0]));
    const span = Math.max(1, max - min);
    const padL = 24;
    const px = (i) => M + padL + (i / (vals.length - 1)) * (w - padL - 6);
    const py = (v) => base + 8 + ((v - min) / span) * (h - 24);
    state.page.drawRectangle({ x: M, y: base, width: w, height: h, color: PANEL, borderColor: LINE, borderWidth: 0.5 });
    state.page.drawLine({ start: { x: M, y: py(0) }, end: { x: RIGHT, y: py(0) }, thickness: 0.8, color: RED, dashArray: [4, 4] });
    for (let i = 0; i < vals.length - 1; i++) {
      state.page.drawLine({ start: { x: px(i), y: py(vals[i]) }, end: { x: px(i + 1), y: py(vals[i + 1]) }, thickness: 1.6, color: rgb(0.25, 0.75, 0.5) });
    }
    vals.forEach((v, i) => state.page.drawCircle({ x: px(i), y: py(v), size: 1.6, color: rgb(0.25, 0.75, 0.5) }));
    const fmt = (v) => (Math.abs(v) >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)));
    [max, (max + min) / 2, min].forEach((t) => {
      state.page.drawText(fmt(t), { x: M + 3, y: py(t) - 3, size: 6.5, font, color: MUTED });
    });
    state.y = base - 20;
  }

  // ---------- cover ----------
  const title = study.title || 'دراسة مشروع';
  state.y = A4[1] - 210;
  const brand = 'EDARA  |  إدارة';
  state.page.drawText(brand, { x: (W - font.widthOfTextAtSize(brand, 13)) / 2, y: state.y, size: 13, font, color: GOLD });
  state.y -= 46;
  const tv = shape(title);
  const tsize = 24;
  const tlines = [];
  let tcur = '';
  for (const wd of title.split(/\s+/)) {
    const cand = tcur ? tcur + ' ' + wd : wd;
    if (font.widthOfTextAtSize(shape(cand), tsize) > MAXW - 40 && tcur) { tlines.push(tcur); tcur = wd; }
    else tcur = cand;
  }
  if (tcur) tlines.push(tcur);
  for (const l of tlines) {
    const v = shape(l);
    const width = font.widthOfTextAtSize(v, tsize);
    state.page.drawText(v, { x: (W - width) / 2, y: state.y - tsize, size: tsize, font, color: NAVY });
    state.y -= tsize * 1.5;
  }
  state.y -= 8;
  const tag = 'Think. Plan. Manage. Launch.';
  state.page.drawText(tag, { x: (W - font.widthOfTextAtSize(tag, 11)) / 2, y: state.y, size: 11, font, color: MUTED });
  state.y -= 54;
  const inp = study.inputs || {};
  const meta = [
    'صاحب المشروع: ' + (inp.owner || opts.ownerName || '—'),
    'السوق: ' + ([inp.city, inp.market].filter(Boolean).join(' / ') || '—'),
    'تاريخ التقرير: ' + new Date().toISOString().slice(0, 10),
  ];
  for (const mline of meta) {
    const v = shape(mline);
    const width = font.widthOfTextAtSize(v, 10);
    state.page.drawText(v, { x: (W - width) / 2, y: state.y, size: 10, font, color: BODY });
    state.y -= 18;
  }
  if (opts.framework) {
    state.y -= 20;
    const note = 'نسخة إطار عمل: التحليل الذكي غير مشمول — الأقسام المالية محسوبة بالكامل.';
    const v = shape(note);
    const width = font.widthOfTextAtSize(v, 9);
    state.page.drawText(v, { x: (W - width) / 2, y: state.y, size: 9, font, color: rgb(0.55, 0.42, 0.12) });
  }

  // ---------- executive summary ----------
  newPage();
  heading('الملخص التنفيذي');
  draw(title, { size: 10.5, color: MUTED });
  state.y -= 6;
  const y1 = model.year1 || {};
  const be = model.breakeven || {};
  const kpis = [
    ['إيراد السنة الأولى', money(y1.revenue, cur)],
    ['صافي ربح السنة الأولى', money(y1.net, cur)],
    ['نقطة التعادل شهريًا', (be.units == null ? '—' : Number(be.units).toLocaleString('en') + ' عملية')],
    ['الشهر اللي يوصل للتعادل', be.month ? 'الشهر ' + be.month : 'أكثر من سنة'],
    ['هامش الربح للوحدة', (Number(model.marginPct) || 0).toLocaleString('en', { maximumFractionDigits: 1 }) + '%'],
    ['أقل رصيد نقدي', money(model.lowestCash, cur)],
  ];
  const tileW = (MAXW - 12) / 2;
  const tileH = 46;
  for (let i = 0; i < kpis.length; i += 2) {
    need(tileH + 8);
    for (let j = 0; j < 2; j++) {
      const k = kpis[i + j];
      if (!k) continue;
      const x = RIGHT - tileW - j * (tileW + 12);
      state.page.drawRectangle({ x, y: state.y - tileH, width: tileW, height: tileH, color: PANEL, borderColor: LINE, borderWidth: 0.6 });
      const lv = shape(k[0]);
      state.page.drawText(lv, { x: x + tileW - 10 - font.widthOfTextAtSize(lv, 8.4), y: state.y - 15, size: 8.4, font, color: MUTED });
      const vv = hasAr(k[1]) ? shape(k[1]) : k[1];
      state.page.drawText(vv, { x: x + tileW - 10 - font.widthOfTextAtSize(vv, 12), y: state.y - 34, size: 12, font, color: NAVY });
    }
    state.y -= tileH + 8;
  }
  const warnings = model.warnings || [];
  if (warnings.length) {
    state.y -= 6;
    const boxTop = state.y;
    state.page.drawRectangle({ x: M, y: boxTop - 30 - warnings.length * 14, width: MAXW, height: 30 + warnings.length * 14, color: rgb(1, 0.98, 0.9), borderColor: rgb(0.91, 0.81, 0.54), borderWidth: 0.8 });
    state.y -= 16;
    const h = 'تحذيرات على أرقامك';
    const hv = shape(h);
    state.page.drawText(hv, { x: RIGHT - 10 - font.widthOfTextAtSize(hv, 9.5), y: state.y, size: 9.5, font, color: rgb(0.45, 0.34, 0.1) });
    state.y -= 16;
    for (const w of warnings) {
      const wtxt = (w && typeof w === 'object') ? (w.ar || w.en || w.text || w.msg || w.message || w.title || '') : String(w || '');
      if (!wtxt) continue;
      const v = shape('• ' + wtxt);
      state.page.drawText(v, { x: Math.max(M + 6, RIGHT - 12 - font.widthOfTextAtSize(v, 8.8)), y: state.y, size: 8.8, font, color: rgb(0.35, 0.3, 0.18) });
      state.y -= 14;
    }
    state.y -= 10;
  }

  // ---------- sections ----------
  const sections = study.sections || [];
  const monthly = model.monthly || [];
  const cash = model.cash || [];
  for (const sec of sections) {
    heading(sec.heading || '');
    bullets(sec.text || '');
    if (sec.key === 'revenue' && monthly.length) {
      state.y -= 4;
      table(['الشهر', 'الوحدات', 'الإيراد', 'التكلفة المتغيرة', 'التكاليف الثابتة', 'صافي الربح'],
        monthly.map((r) => [String(r.m), String(r.units), money(r.revenue, cur), money(r.variable, cur), money(r.fixed, cur), money(r.net, cur)]),
        [34, 46, 88, 100, 100, 92]);
      bars(monthly);
    }
    if (sec.key === 'cashflow' && cash.length) {
      state.y -= 4;
      table(['الشهر', 'داخل', 'خارج', 'الصافي', 'الرصيد الختامي'],
        cash.map((r) => [String(r.m), money(r.in, cur), money(r.out, cur), money(r.net, cur), money(r.closing, cur)]),
        [34, 105, 105, 105, 111]);
      lineChart([model.openingCash || 0].concat(cash.map((r) => r.closing)));
    }
  }

  // ---------- closing note ----------
  state.y -= 10;
  rule(LINE, 8);
  draw('أُنشئ هذا التقرير داخل منصة EDARA | إدارة. كل الأرقام المالية محسوبة من مدخلات صاحب المشروع وافتراضاته المعلنة، وليست وعدًا بأرباح أو نصيحة مالية. الأرقام السوقية يجب التحقق منها من مصدر مستقل.', { size: 8.4, color: MUTED, lead: 13 });

  return await doc.save();
}

})();
