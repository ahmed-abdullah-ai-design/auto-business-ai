/* EDARA Presentation Studio - native PPTX renderer.
   Consumes the primitive element list from studio-deck.js and writes real
   PowerPoint objects: text boxes, shapes, tables, native charts, pictures.
   Nothing is flattened to an image, so every text run stays editable. */
(function (root) {
  // PowerPoint must not rely on webfonts: map every face to an Office-safe one.
  function officeFace(font, bold, ar) {
    if (ar) return bold ? 'Tahoma' : 'Arial';
    const f = String(font || '');
    if (/Georgia/i.test(f)) return 'Georgia';
    if (/Arial/i.test(f)) return 'Arial';
    return bold ? 'Georgia' : 'Arial';
  }

  function buildPptx(pptx, deck, Deck) {
    const T = Deck.theme(deck);
    const built = Deck.buildDeck(deck);
    const hex = (c) => String(c || '000000').replace('#', '');
    const RGB = (c) => ({ color: hex(c) });

    built.forEach(function (s, i) {
      const slide = pptx.addSlide();
      slide.background = { color: hex(T.bg) };
      const src = deck.slides[i] || {};
      s.elements.forEach(function (e) {
        if (e.type === 'rect') {
          const opt = { x: e.x, y: e.y, w: e.w, h: e.h, fill: RGB(e.fill || T.bg) };
          if (e.line) { opt.line = { color: hex(e.line), width: e.lineWidth || 1 }; }
          if (e.radius) opt.rectRadius = e.radius;
          slide.addShape(pptx.ShapeType.rect, opt);
        } else if (e.type === 'text') {
          const opt = {
            x: e.x, y: e.y, w: e.w, h: e.h, fontSize: e.size, bold: !!e.bold,
            color: hex(e.color || T.fg), fontFace: officeFace(e.font, e.bold, Deck.isAr(deck, src)),
            align: e.align || 'right', valign: e.valign || 'top',
            margin: 0, lineSpacingMultiple: e.lineSpacing || 1.15, fit: e.fit || 'shrink',
            rtlMode: Deck.isAr(deck, src), lang: Deck.isAr(deck, src) ? 'ar-SA' : 'en-US',
            wrap: true,
          };
          slide.addText(String(e.text == null ? '' : e.text), opt);
        } else if (e.type === 'bullets') {
          const runs = (e.items || []).map(function (it, k) {
            return {
              text: (e.bullet || '\u2022') + '  ' + String(it),
              options: { breakLine: k < e.items.length - 1, paraSpaceAfter: e.gap || 10 },
            };
          });
          slide.addText(runs, {
            x: e.x, y: e.y, w: e.w, h: e.h, fontSize: e.size, color: hex(e.color || T.fg),
            fontFace: officeFace(e.font, e.bold, Deck.isAr(deck, src)), align: e.align || 'right', valign: e.valign || 'top',
            margin: 0, lineSpacingMultiple: e.lineSpacing || 1.25, fit: 'shrink',
            rtlMode: Deck.isAr(deck, src), lang: Deck.isAr(deck, src) ? 'ar-SA' : 'en-US', wrap: true,
          });
        } else if (e.type === 'table') {
          const head = (e.head || []).map(function (h) {
            return { text: String(h), options: { bold: true, color: hex(e.headColor || T.onAccent), fill: RGB(e.headFill || T.accent), align: e.align, fontFace: officeFace(e.font, false, e.rtl), fontSize: e.size, valign: 'middle' } };
          });
          const rows = (e.rows || []).map(function (r, ri) {
            return r.map(function (c) {
              return { text: String(c == null ? '' : c), options: { color: hex(e.color), fill: RGB(ri % 2 ? T.bg : T.panel), align: e.align, fontFace: officeFace(e.font, false, e.rtl), fontSize: e.size, valign: 'middle' } };
            });
          });
          slide.addTable([head].concat(rows), {
            x: e.x, y: e.y, w: e.w, h: e.h, border: { type: 'solid', color: hex(e.border || T.muted), pt: 0.75 },
            autoPage: false, rtlMode: !!e.rtl, margin: 0.06, rowH: Math.min(0.55, e.h / Math.max(rows.length + 1, 1)),
          });
        } else if (e.type === 'chart') {
          const typeMap = { bar: pptx.ChartType.bar, line: pptx.ChartType.line, pie: pptx.ChartType.pie, doughnut: pptx.ChartType.doughnut, area: pptx.ChartType.area };
          const kind = typeMap[e.kind] || pptx.ChartType.bar;
          const data = [{ name: e.title || deck.title || 'Series', labels: e.labels.map(String), values: e.values.map(Number) }];
          const opt = {
            x: e.x, y: e.y, w: e.w, h: e.h, chartColors: [hex(e.color), hex(e.color2)],
            showLegend: false, showTitle: !!e.title, title: e.title || '', titleColor: hex(e.textColor),
            titleFontFace: officeFace(e.font, false, e.rtl), titleFontSize: 14,
            catAxisLabelColor: hex(e.textColor), catAxisLabelFontFace: officeFace(e.font, false, e.rtl), catAxisLabelFontSize: 12,
            valAxisLabelColor: hex(e.textColor), valAxisLabelFontFace: officeFace(e.font, false, e.rtl), valAxisLabelFontSize: 11,
            valGridLine: { color: hex(e.gridColor), style: 'dash', size: 0.5 },
            dataLabelColor: hex(e.textColor), dataLabelFontFace: officeFace(e.font, false, e.rtl), dataLabelFontSize: 11, showValue: e.kind !== 'line',
            rtlMode: !!e.rtl,
          };
          if (e.kind === 'pie' || e.kind === 'doughnut') { opt.showPercent = true; opt.showValue = false; }
          slide.addChart(kind, data, opt);
        } else if (e.type === 'image' && e.src) {
          slide.addImage({ data: e.src, x: e.x, y: e.y, w: e.w, h: e.h, sizing: { type: 'cover', w: e.w, h: e.h } });
        }
      });
      if (src.notes) slide.addNotes(String(src.notes));
    });
    return pptx;
  }

  const API = { buildPptx: buildPptx };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.StudioPptx = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
