/* EDARA Presentation Studio - canvas renderer.
   Draws a slide from the same primitive element list the editor and the PPTX
   renderer use, so the PDF and the PNG exports match the editor exactly and
   Arabic text keeps its shaping (canvas uses the browser text engine). */
(function (root) {
  const PX = 96;
  const hx = (c) => '#' + String(c || '000000').replace('#', '');

  function fontStr(size, family, bold) { return (bold ? '800 ' : '400 ') + (size * 4 / 3) + 'px "' + family + '", Arial, sans-serif'; }

  function wrap(ctx, text, maxW) {
    const out = [];
    String(text == null ? '' : text).split('\n').forEach(function (para) {
      const words = para.split(/\s+/).filter(function (w) { return w.length; });
      if (!words.length) { out.push(''); return; }
      let line = '';
      words.forEach(function (w) {
        const t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width <= maxW || !line) line = t;
        else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }

  const NUMERIC = /^[\d\s\-\u2010\u2011\u2012\u2013\/.:%\u0660-\u0669]+$/;

  function drawCellText(ctx, text, anchorX, cy, e) {
    let t = String(text == null ? '' : text).replace(/[\u2010\u2011\u2012\u2013]/g, '-');
    const numeric = NUMERIC.test(t.trim());
    // bidi: isolate a numeric cell so '1-7' keeps its order inside an RTL table
    if (numeric) t = '\u200E' + t + '\u200E';
    ctx.fillText(t, anchorX, cy);
  }

  function drawTextBlock(ctx, e, isBullets) {
    const x = e.x * PX, y = e.y * PX, w = e.w * PX, h = e.h * PX;
    const px = e.size * 4 / 3;
    const lh = px * (e.lineSpacing || 1.15);
    ctx.save();
    ctx.font = fontStr(e.size, e.font, e.bold);
    ctx.fillStyle = hx(e.color);
    ctx.direction = e.rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'top';
    ctx.textAlign = e.align === 'center' ? 'center' : (e.align === 'left' ? 'left' : 'right');
    const anchorX = e.align === 'center' ? x + w / 2 : (e.align === 'left' ? x : x + w);
    let lines;
    if (isBullets) {
      lines = [];
      (e.items || []).forEach(function (it) {
        const pre = (e.bullet || '\u2022') + '  ';
        const first = ctx.measureText(pre).width;
        const wrapped = wrap(ctx, it, w - first - 2);
        wrapped.forEach(function (l, i) { lines.push(i === 0 ? pre + l : '    ' + l); });
        lines.push('\u0000'); // spacer between bullets
      });
      if (lines[lines.length - 1] === '\u0000') lines.pop();
    } else if (e.singleLine) {
      lines = [String(e.text == null ? '' : e.text).replace(/\n/g, ' ')];
    } else {
      lines = wrap(ctx, e.text, w);
    }
    const totalH = lines.length * lh;
    let ty = e.valign === 'middle' ? y + Math.max(0, (h - totalH) / 2) : y;
    lines.forEach(function (l) {
      if (l !== '\u0000') ctx.fillText(l, anchorX, ty);
      ty += lh;
    });
    ctx.restore();
  }

  function drawTable(ctx, e) {
    const x = e.x * PX, y = e.y * PX, w = e.w * PX, h = e.h * PX;
    const head = e.head || [], rows = (e.rows || []).slice(0, 8);
    const cols = Math.max(head.length, 1);
    const rowH = h / (rows.length + 1);
    const colW = w / cols;
    ctx.save();
    ctx.direction = e.rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'middle';
    ctx.textAlign = e.align === 'left' ? 'left' : 'right';
    const px = e.size * 4 / 3;
    // header
    ctx.fillStyle = hx(e.headFill);
    ctx.fillRect(x, y, w, rowH);
    ctx.font = fontStr(e.size * 1.1, e.font, true);
    ctx.fillStyle = hx(e.headColor);
    for (let c = 0; c < cols; c++) {
      const order = e.rtl ? cols - 1 - c : c;
      const cx = x + order * colW;
      drawCellText(ctx, head[c] || '', e.align === 'left' ? cx + 8 : cx + colW - 8, y + rowH / 2, e);
    }
    // rows
    rows.forEach(function (r, ri) {
      const ry = y + (ri + 1) * rowH;
      ctx.fillStyle = hx(ri % 2 ? e.bgAlt || e.bg : e.panel);
      ctx.fillRect(x, ry, w, rowH);
      ctx.font = fontStr(e.size, e.font, false);
      ctx.fillStyle = hx(e.color);
      for (let c = 0; c < cols; c++) {
        const order = e.rtl ? cols - 1 - c : c;
        const cx = x + order * colW;
        drawCellText(ctx, (r && r[c]) || '', e.align === 'left' ? cx + 8 : cx + colW - 8, ry + rowH / 2, e);
      }
    });
    // grid
    ctx.strokeStyle = hx(e.border);
    ctx.lineWidth = 1;
    for (let i = 0; i <= rows.length + 1; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * rowH); ctx.lineTo(x + w, y + i * rowH); ctx.stroke(); }
    for (let c = 0; c <= cols; c++) { ctx.beginPath(); ctx.moveTo(x + c * colW, y); ctx.lineTo(x + c * colW, y + (rows.length + 1) * rowH); ctx.stroke(); }
    ctx.restore();
  }

  function drawChart(ctx, e) {
    const x = e.x * PX, y = e.y * PX, w = e.w * PX, h = e.h * PX, pad = 40;
    const vals = (e.values || []).map(Number), labels = e.labels || [];
    const max = Math.max.apply(null, vals.concat([1]));
    const c1 = hx(e.color), c2 = hx(e.color2), fg = hx(e.textColor);
    ctx.save();
    ctx.direction = e.rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (e.kind === 'pie' || e.kind === 'doughnut') {
      const cx = x + w / 2, cy = y + h / 2 + 8, r = Math.min(w, h) / 2 - 50, r2 = e.kind === 'doughnut' ? r * 0.55 : 0;
      const total = vals.reduce(function (a, b) { return a + b; }, 0) || 1;
      let ang = -Math.PI / 2;
      vals.forEach(function (v, i) {
        const a2 = ang + (v / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, ang, a2);
        if (r2) ctx.arc(cx, cy, r2, a2, ang, true);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? c2 : c1; ctx.fill();
        const mid = (ang + a2) / 2;
        ctx.fillStyle = fg; ctx.font = '600 15px Cairo, Arial';
        ctx.fillText(Math.round(v / total * 100) + '%', cx + Math.cos(mid) * (r + r2) / 2, cy + Math.sin(mid) * (r + r2) / 2);
        ang = a2;
      });
    } else if (e.kind === 'line') {
      const n = vals.length || 1, step = (w - pad * 2) / Math.max(n - 1, 1);
      const pts = vals.map(function (v, i) { return [x + pad + i * step, y + h - pad - (v / max) * (h - pad * 2)]; });
      ctx.strokeStyle = c1; ctx.lineWidth = 4; ctx.beginPath();
      pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
      ctx.font = '600 14px Cairo, Arial';
      pts.forEach(function (p, i) {
        ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fillStyle = c2; ctx.fill();
        ctx.fillStyle = fg; ctx.fillText(String(vals[i]), p[0], p[1] - 16);
        ctx.fillText(String(labels[i] || ''), p[0], y + h - 14);
      });
    } else {
      const n = vals.length || 1, bw = (w - pad * 2) / n, inner = bw * 0.55;
      vals.forEach(function (v, i) {
        const order = e.rtl ? n - 1 - i : i;
        const bx = x + pad + order * bw + (bw - inner) / 2;
        const bh = (v / max) * (h - pad * 2 - 10);
        const by = y + h - pad - bh;
        ctx.fillStyle = i % 2 ? c2 : c1;
        ctx.fillRect(bx, by, inner, bh);
        ctx.fillStyle = fg; ctx.font = '600 15px Cairo, Arial';
        ctx.fillText(String(v), bx + inner / 2, by - 14);
        ctx.font = '400 14px Cairo, Arial';
        ctx.fillText(String(labels[i] || ''), bx + inner / 2, y + h - 14);
      });
    }
    ctx.restore();
  }

  function loadImage(src) {
    return new Promise(function (res) {
      const img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { res(null); };
      img.src = src;
    });
  }

  async function drawSlide(ctx, deck, slide, index, total, scale) {
    const D = root.StudioDeck;
    const built = D.buildSlide(deck, slide, index, total);
    const s = scale || 1;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, D.W * PX, D.H * PX);
    const imgs = {};
    for (const e of built.elements) {
      if (e.type === 'image' && e.src && !imgs[e.src]) imgs[e.src] = await loadImage(e.src);
    }
    built.elements.forEach(function (e) {
      if (e.type === 'rect') {
        ctx.fillStyle = hx(e.fill);
        ctx.fillRect(e.x * PX, e.y * PX, e.w * PX, e.h * PX);
        if (e.line) { ctx.strokeStyle = hx(e.line); ctx.lineWidth = e.lineWidth || 1; ctx.strokeRect(e.x * PX, e.y * PX, e.w * PX, e.h * PX); }
      } else if (e.type === 'image' && e.src) {
        const img = imgs[e.src];
        if (img) {
          const bx = e.x * PX, by = e.y * PX, bw = e.w * PX, bh = e.h * PX;
          const r = Math.max(bw / img.width, bh / img.height);
          const dw = img.width * r, dh = img.height * r;
          ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
          ctx.drawImage(img, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
          ctx.restore();
        }
      } else if (e.type === 'table') {
        drawTable(ctx, e);
      } else if (e.type === 'chart') {
        drawChart(ctx, e);
      } else if (e.type === 'bullets') {
        drawTextBlock(ctx, e, true);
      } else if (e.type === 'text') {
        drawTextBlock(ctx, e, false);
      }
    });
    ctx.restore();
  }

  root.StudioCanvas = { drawSlide: drawSlide, PX: PX };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.StudioCanvas;
})(typeof globalThis !== 'undefined' ? globalThis : this);
