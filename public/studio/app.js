/* EDARA Presentation Studio - editor, exports, AI wiring. */
(function () {
  const D = window.StudioDeck, P = window.StudioPptx;
  const PX = 96;
  const SW = D.W * PX, SH = D.H * PX;
  const KEY = 'edara_studio_deck_v1';
  const S = { deck: null, index: 0, scale: 1, dirty: 0 };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hx = (c) => '#' + String(c || '000000').replace('#', '');
  const slug = (s) => String(s || 'deck').trim().replace(/\s+/g, '-').replace(/[^\w\u0600-\u06FF-]+/g, '').slice(0, 60) || 'deck';

  function toast(msg, bad) {
    const t = $('toast'); t.textContent = msg; t.hidden = false; t.className = 'toast' + (bad ? ' bad' : '');
    clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, bad ? 6000 : 3200);
  }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S.deck)); } catch (e) {} }
  function restore() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d && d.slides && d.slides.length) return d; } } catch (e) {}
    return D.emptyDeck({ lang: 'ar', theme: 'navy-exec', title: 'عرض جديد' });
  }

  function elNode(e, slide, editable) {
    const n = document.createElement('div');
    n.className = 'el';
    n.style.left = (e.x * PX) + 'px'; n.style.top = (e.y * PX) + 'px';
    n.style.width = (e.w * PX) + 'px'; n.style.height = (e.h * PX) + 'px';
    if (e.type === 'rect') {
      n.style.background = hx(e.fill);
      if (e.line) { n.style.border = (e.lineWidth || 1) + 'px solid ' + hx(e.line); }
      if (e.radius) n.style.borderRadius = (e.radius * PX) + 'px';
      return n;
    }
    if (e.type === 'image' && e.src) {
      n.style.backgroundImage = 'url(' + e.src + ')';
      n.style.backgroundSize = 'cover'; n.style.backgroundPosition = 'center';
      return n;
    }
    if (e.type === 'table') {
      n.className += ' tbl';
      const head = (e.head || []).map(function (h) { return '<th style="background:' + hx(e.headFill) + ';color:' + hx(e.headColor) + ';font-size:' + (e.size * 1.15) + 'px">' + esc(h) + '</th>'; }).join('');
      const rows = (e.rows || []).map(function (r, ri) {
        return '<tr>' + r.map(function (c) {
          return '<td style="background:' + hx(ri % 2 ? D.theme(S.deck).bg : D.theme(S.deck).panel) + ';color:' + hx(e.color) + ';font-size:' + e.size + 'px">' + esc(c) + '</td>';
        }).join('') + '</tr>';
      }).join('');
      n.innerHTML = '<table dir="' + (e.rtl ? 'rtl' : 'ltr') + '"><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table>';
      return n;
    }
    if (e.type === 'chart') { n.innerHTML = chartSVG(e); return n; }
    if (e.type === 'bullets') {
      n.className += ' txt';
      n.style.fontFamily = e.font + ',Arial,sans-serif';
      n.style.color = hx(e.color);
      n.style.textAlign = e.align;
      const lines = (e.items || []).map(function (it) { return (e.bullet || '\u2022') + '  ' + it; }).join('\n');
      n.innerHTML = '<span style="display:block;width:100%;line-height:' + (e.lineSpacing || 1.25) + ';font-size:' + (e.size * 4 / 3) + 'px"></span>';
      const sp = n.firstChild; sp.textContent = lines;
      if (editable) makeEditable(n, e, true);
      fitText(n, sp);
      centerBox(n, sp, e);
      return n;
    }
    n.className += ' txt';
    n.style.fontFamily = e.font + ',Arial,sans-serif';
    n.style.fontSize = (e.size * 4 / 3) + 'px';
    n.style.lineHeight = e.lineSpacing || 1.15;
    n.style.color = hx(e.color);
    n.style.textAlign = e.align;
    n.style.fontWeight = e.bold ? '800' : '400';
    n.innerHTML = '<span style="display:block;width:100%"></span>';
    n.firstChild.textContent = e.text == null ? '' : e.text;
    if (editable && e.field) makeEditable(n, e, false);
    fitText(n, n.firstChild);
    centerBox(n, n.firstChild, e);
    return n;
  }

  function centerBox(box, span, e) {
    if (e.valign !== 'middle') return;
    const h = box.clientHeight - (parseFloat(box.style.paddingTop) || 0);
    const pad = Math.max(0, (h - span.offsetHeight) / 2);
    box.style.paddingTop = pad + 'px';
  }

  function fitText(box, span) {
    let size = parseFloat(span.style.fontSize || getComputedStyle(span).fontSize) || 16;
    const min = Math.max(9, size * 0.55);
    let guard = 0;
    while ((box.scrollHeight > box.clientHeight + 1 || span.scrollWidth > box.clientWidth + 2) && size > min && guard < 40) {
      size -= Math.max(0.5, size * 0.04); span.style.fontSize = size + 'px'; guard++;
    }
  }

  function chartSVG(e) {
    const w = e.w * PX, h = e.h * PX, pad = 34;
    const vals = (e.values || []).map(Number);
    const labels = e.labels || [];
    const max = Math.max.apply(null, vals.concat([1]));
    const fg = hx(e.textColor), c1 = hx(e.color), c2 = hx(e.color2), dir = e.rtl ? 'rtl' : 'ltr';
    let body = '';
    if (e.kind === 'pie' || e.kind === 'doughnut') {
      const cx = w / 2, cy = h / 2 + 6, r = Math.min(w, h) / 2 - 46, r2 = e.kind === 'doughnut' ? r * 0.55 : 0;
      const total = vals.reduce(function (a, b) { return a + b; }, 0) || 1;
      let ang = -Math.PI / 2;
      vals.forEach(function (v, i) {
        const a2 = ang + (v / total) * Math.PI * 2;
        const large = (a2 - ang) > Math.PI ? 1 : 0;
        const p = (rr, aa) => [cx + rr * Math.cos(aa), cy + rr * Math.sin(aa)];
        const s1 = p(r, ang), e1 = p(r, a2), s2 = p(r2, a2), e2 = p(r2, ang);
        body += '<path d="M' + s1[0] + ',' + s1[1] + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + e1[0] + ',' + e1[1] +
          (r2 ? ' L' + s2[0] + ',' + s2[1] + ' A' + r2 + ',' + r2 + ' 0 ' + large + ' 0 ' + e2[0] + ',' + e2[1] : ' L' + cx + ',' + cy) +
          ' Z" fill="' + (i % 2 ? c2 : c1) + '"/>';
        const mid = (ang + a2) / 2, lp = p((r + r2) / 2 || r * 0.7, mid);
        body += '<text x="' + lp[0] + '" y="' + lp[1] + '" fill="' + fg + '" font-size="13" text-anchor="middle">' + Math.round(v / total * 100) + '%</text>';
        ang = a2;
      });
    } else if (e.kind === 'line') {
      const n = vals.length || 1, step = (w - pad * 2) / Math.max(n - 1, 1);
      const pts = vals.map(function (v, i) { return [pad + i * step, h - pad - (v / max) * (h - pad * 2)]; });
      body += '<polyline fill="none" stroke="' + c1 + '" stroke-width="3" points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
      pts.forEach(function (p, i) {
        body += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="' + c2 + '"/>';
        body += '<text x="' + p[0] + '" y="' + (p[1] - 12) + '" fill="' + fg + '" font-size="12" text-anchor="middle">' + vals[i] + '</text>';
        body += '<text x="' + p[0] + '" y="' + (h - 10) + '" fill="' + fg + '" font-size="12" text-anchor="middle">' + esc(labels[i] || '') + '</text>';
      });
    } else {
      const n = vals.length || 1, bw = (w - pad * 2) / n, inner = bw * 0.55;
      vals.forEach(function (v, i) {
        const order = e.rtl ? n - 1 - i : i;
        const x = pad + order * bw + (bw - inner) / 2;
        const bh = (v / max) * (h - pad * 2 - 10);
        const y = h - pad - bh;
        body += '<rect x="' + x + '" y="' + y + '" width="' + inner + '" height="' + bh + '" fill="' + (i % 2 ? c2 : c1) + '" rx="3"/>';
        body += '<text x="' + (x + inner / 2) + '" y="' + (y - 8) + '" fill="' + fg + '" font-size="13" text-anchor="middle">' + v + '</text>';
        body += '<text x="' + (x + inner / 2) + '" y="' + (h - 10) + '" fill="' + fg + '" font-size="12" text-anchor="middle">' + esc(labels[i] || '') + '</text>';
      });
    }
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" dir="' + dir + '">' + body + '</svg>';
  }

  function slideNode(deck, slide, index, editable) {
    const built = D.buildSlide(deck, slide, index, deck.slides.length);
    const root = document.createElement('div');
    root.className = 'slide';
    root.dir = D.isAr(deck, slide) ? 'rtl' : 'ltr';
    built.elements.forEach(function (e) { root.appendChild(elNode(e, slide, editable)); });
    return root;
  }

  function setField(slide, e, value) {
    if (e.field === 'bullets') {
      const items = String(value).split('\n').map(function (l) { return l.replace(/^\s*[•\-\u2022]\s*/, '').trim(); }).filter(function (l) { return l.length; });
      slide.bullets = items;
    } else if (e.field === 'stats') {
      slide.stats = slide.stats || [];
      while (slide.stats.length <= e.statIndex) slide.stats.push({ value: '', label: '' });
      slide.stats[e.statIndex][e.part] = String(value).trim();
    } else {
      slide[e.field] = String(value);
    }
    save(); scheduleQA();
  }

  function makeEditable(box, e, multiline) {
    box.classList.add('edit');
    box.setAttribute('contenteditable', 'true');
    box.setAttribute('spellcheck', 'false');
    box.addEventListener('input', function () { setField(currentSlide(), e, box.innerText.replace(/\n+$/, '')); });
    box.addEventListener('blur', function () { renderCanvas(); });
    box.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') box.blur();
      if (!multiline && ev.key === 'Enter') { ev.preventDefault(); box.blur(); }
    });
  }

  function currentSlide() { return S.deck.slides[S.index]; }

  function renderRail() {
    const rail = $('rail');
    rail.innerHTML = '';
    S.deck.slides.forEach(function (s, i) {
      const b = document.createElement('div');
      b.className = 'thumb' + (i === S.index ? ' active' : '');
      const mini = document.createElement('div');
      mini.className = 'mini';
      const node = slideNode(S.deck, s, i, false);
      node.style.transform = 'scale(' + (176 / SW) + ')'; node.style.transformOrigin = 'top right';
      mini.appendChild(node);
      const num = document.createElement('span'); num.className = 'num'; num.textContent = i + 1;
      const ops = document.createElement('div'); ops.className = 'ops';
      ops.innerHTML = '<button type="button" data-op="up" title="أعلى">▲</button><button type="button" data-op="down" title="أسفل">▼</button><button type="button" data-op="dup" title="تكرار">⧉</button><button type="button" data-op="del" title="حذف">✕</button>';
      b.appendChild(mini); b.appendChild(num); b.appendChild(ops);
      b.addEventListener('click', function (ev) {
        const op = ev.target.getAttribute && ev.target.getAttribute('data-op');
        if (op) { ev.stopPropagation(); slideOp(op, i); return; }
        S.index = i; renderAll();
      });
      rail.appendChild(b);
    });
    const add = document.createElement('div');
    add.className = 'rail-add';
    add.innerHTML = '<select id="add-layout">' + D.LAYOUTS.map(function (l) { return '<option value="' + l + '">' + l + '</option>'; }).join('') + '</select><button type="button" class="btn sm" id="add-slide" style="background:#F5F6F9;color:#101828;border-color:#E3E6EC">إضافة شريحة</button>';
    rail.appendChild(add);
    add.querySelector('#add-slide').addEventListener('click', function () {
      const layout = add.querySelector('#add-layout').value;
      S.deck.slides.splice(S.index + 1, 0, D.newSlide(layout, S.deck.lang));
      S.index = Math.min(S.index + 1, S.deck.slides.length - 1);
      save(); renderAll();
    });
  }

  function slideOp(op, i) {
    if (op === 'del') {
      if (S.deck.slides.length === 1) { toast('العرض لازم يفضل فيه شريحة واحدة على الأقل.', true); return; }
      S.deck.slides.splice(i, 1); S.index = Math.max(0, Math.min(S.index, S.deck.slides.length - 1));
    } else if (op === 'up' && i > 0) { const t = S.deck.slides[i - 1]; S.deck.slides[i - 1] = S.deck.slides[i]; S.deck.slides[i] = t; S.index = i - 1; }
    else if (op === 'down' && i < S.deck.slides.length - 1) { const t = S.deck.slides[i + 1]; S.deck.slides[i + 1] = S.deck.slides[i]; S.deck.slides[i] = t; S.index = i + 1; }
    else if (op === 'dup') { const c = JSON.parse(JSON.stringify(S.deck.slides[i])); c.id = 's' + Math.random().toString(36).slice(2, 9); S.deck.slides.splice(i + 1, 0, c); S.index = i + 1; }
    save(); renderAll();
  }

  function renderCanvas() {
    const wrap = $('canvas'), s = currentSlide();
    wrap.innerHTML = '';
    wrap.appendChild(slideNode(S.deck, s, S.index, true));
    fitCanvas();
    const counter = $('slide-counter');
    counter.setAttribute('dir', 'ltr');
    counter.textContent = (S.index + 1) + ' / ' + S.deck.slides.length;
    scheduleQA();
  }

  function fitCanvas() {
    const box = $('canvas-wrap');
    const availW = box.clientWidth - 28, availH = Math.max(240, window.innerHeight - 260);
    const scale = Math.min(availW / SW, availH / SH, 1);
    S.scale = scale;
    const c = $('canvas');
    c.style.transform = 'translateX(-50%) scale(' + scale + ')';
    box.style.height = (SH * scale + 28) + 'px';
  }

  function runSpellCheck(btn) {
    const out = $('spell-out');
    if (!out || !window.StudioSpell) return;
    btn.disabled = true;
    btn.textContent = 'بيحمّل القائمة…';
    out.innerHTML = '<p class="hint">لحظة، بيقرأ قائمة الكلمات.</p>';
    window.StudioSpell.load().then(function () {
      const found = window.StudioSpell.scanDeck(S.deck);
      btn.textContent = 'إعادة الفحص';
      btn.disabled = false;
      if (!found.length) {
        out.innerHTML = '<div class="hint" style="color:#067647">مفيش كلمة خارج القائمة.</div>';
        return;
      }
      out.innerHTML = found.map(function (r) {
        return '<button type="button" class="hint qa-jump" data-slide="' + r.slide + '" style="color:#8A6D00;display:block;width:100%;text-align:right;background:none;border:0;padding:2px 0;cursor:pointer">• ' + esc(r.msg) + '</button>';
      }).join('') + '<p class="hint">الكلمات دي مش موجودة في القائمة، وممكن تكون أسماء أو مصطلحات أو تصريف مش في القائمة. راجعها بنفسك.</p>';
    }).catch(function (err) {
      btn.textContent = 'افحص الإملاء';
      btn.disabled = false;
      out.innerHTML = '<div class="hint" style="color:#B42318">تعذر تحميل قائمة الكلمات (' + esc(err && err.message ? err.message : 'خطأ') + ').</div>';
    });
  }

  function scheduleQA() {
    clearTimeout(S.dirty);
    S.dirty = setTimeout(function () {
      const issues = D.checkDeck(S.deck);
      const review = D.quickReview(S.deck);
      const errs = issues.filter(function (i) { return i.level === 'error'; });
      const st = $('qa-status');
      const total = issues.length + review.length;
      st.textContent = total
        ? (errs.length + ' خطأ، ' + (issues.length - errs.length) + ' تنبيه، ' + review.length + ' ملاحظة نصية')
        : 'فحص التركيب: سليم';
      st.style.color = errs.length ? '#B42318' : (total ? '#8A6D00' : '#067647');
      st.title = issues.map(function (i) { return i.msg; }).concat(review.map(function (r) { return r.msg; })).join('\n');
      const ins = $('inspector');
      const old = ins.querySelector('.qa-list'); if (old) old.remove();
      {
        const box = document.createElement('div');
        box.className = 'sec qa-list';
        let html = '';
        if (issues.length) {
          html += '<h3>فحص الجودة</h3>' + issues.map(function (i) {
            return '<div class="hint" style="color:' + (i.level === 'error' ? '#B42318' : '#8A6D00') + '">• ' + esc(i.msg) + '</div>';
          }).join('');
        }
        if (review.length) {
          html += '<h3>فحص سريع للنص</h3><p class="hint">فحص آلي لقواعد الشكل: مسافات، ترقيم، كلمات مكررة، خلط أرقام. مش تدقيق إملائي.</p>' +
            review.map(function (r) {
              return '<button type="button" class="hint qa-jump" data-slide="' + r.slide + '" style="color:#8A6D00;display:block;width:100%;text-align:right;background:none;border:0;padding:2px 0;cursor:pointer">• ' + esc(r.msg) + '</button>';
            }).join('');
        }
        html += '<h3>فحص إملائي</h3>' +
          '<p class="hint">يقارن الكلمات بقائمة من ٣٫٤ مليون كلمة عربية (قائمة كلمات، مش مدقق لغوي). أول مرة بيحمّل القائمة، حوالي ٣ ميجا.</p>' +
          '<button type="button" class="btn" id="btn-spell" style="margin:4px 0">افحص الإملاء</button>' +
          '<div id="spell-out"></div>';
        box.innerHTML = html;
        box.addEventListener('click', function (ev) {
          if (ev.target && ev.target.id === 'btn-spell') { runSpellCheck(ev.target); return; }
          const b = ev.target.closest ? ev.target.closest('.qa-jump') : null;
          if (!b) return;
          S.index = parseInt(b.getAttribute('data-slide'), 10) || 0;
          renderAll();
        });
        ins.appendChild(box);
      }
    }, 120);
  }

  function renderInspector() {
    const s = currentSlide(), ins = $('inspector');
    ins.innerHTML = '';
    const add = (html) => { const d = document.createElement('div'); d.className = 'sec'; d.innerHTML = html; ins.appendChild(d); return d; };

    add('<h3>الاسم على العرض</h3><p class="hint">بيظهر على الغلاف وفي أسفل كل شريحة.</p><label>المدرب / صاحب العرض<input type="text" id="i-author" value="' + esc(D.authorFor(S.deck, S.deck.slides[0])) + '"></label>');
    add('<h3>الشريحة ' + (S.index + 1) + '</h3>' +
      '<label>نوع التخطيط<select id="i-layout">' + D.LAYOUTS.map(function (l) { return '<option value="' + l + '"' + (s.layout === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label>' +
      '<label>العنوان<textarea id="i-title" rows="2">' + esc(s.title || '') + '</textarea></label>' +
      '<label>سطر توضيحي<input type="text" id="i-subtitle" value="' + esc(s.subtitle || '') + '"></label>' +
      '<label>سطر سفلي / تواصل<input type="text" id="i-meta" value="' + esc(s.meta || '') + '"></label>' +
      '<label>نص جانبي (two-col)<textarea id="i-callout" rows="2">' + esc(s.callout || '') + '</textarea></label>');

    add('<h3>النقاط</h3><p class="hint">كل سطر = نقطة. الحد الأقصى ٦ نقاط للشريحة.</p><label><textarea id="i-bullets" rows="6">' + esc((s.bullets || []).join('\n')) + '</textarea></label>');

    if (s.layout === 'stats') {
      const st = (s.stats || []).concat([{ value: '', label: '' }, { value: '', label: '' }, { value: '', label: '' }]).slice(0, 3);
      add('<h3>الأرقام</h3>' + st.map(function (x, i) {
        return '<div class="row"><label>رقم ' + (i + 1) + '<input type="text" id="i-stat-v' + i + '" value="' + esc(x.value || '') + '"></label><label>وصف<input type="text" id="i-stat-l' + i + '" value="' + esc(x.label || '') + '"></label></div>';
      }).join(''));
    }

    if (s.layout === 'table') {
      const t = s.table || { head: [], rows: [] };
      add('<h3>الجدول</h3><p class="hint">صف العنوان في أول سطر، والأعمدة مفصولة بـ |</p>' +
        '<label>العنوان (أعمدة بـ |)<input type="text" id="i-thead" value="' + esc((t.head || []).join(' | ')) + '"></label>' +
        '<label>الصفوف (سطر لكل صف)<textarea id="i-trows" rows="6">' + esc((t.rows || []).map(function (r) { return r.join(' | '); }).join('\n')) + '</textarea></label>');
    }

    if (s.layout === 'chart') {
      const c = s.chart || { kind: 'bar', labels: [], values: [] };
      add('<h3>الرسم البياني</h3>' +
        '<label>النوع<select id="i-ckind">' + ['bar', 'line', 'pie', 'doughnut'].map(function (k) { return '<option value="' + k + '"' + (c.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label>' +
        '<label>التسميات (بـ ,)<input type="text" id="i-clabels" value="' + esc((c.labels || []).join(', ')) + '"></label>' +
        '<label>القيم (بـ ,)<input type="text" id="i-cvalues" value="' + esc((c.values || []).join(', ')) + '"></label>' +
        '<p class="hint">استخدم أرقامك الحقيقية. لا تضع أرقامًا بلا مصدر.</p>');
    }

    add('<h3>صورة الشريحة</h3><input type="file" id="i-image" accept="image/*"><p class="hint">تُستخدم في تخطيط two-col أو image.</p>' +
      (s.image ? '<button class="btn sm" id="i-image-del" type="button" style="background:#F5F6F9;color:#101828;border-color:#E3E6EC">إزالة الصورة</button>' : ''));

    add('<h3>ملاحظات المتحدث</h3><label><textarea id="i-notes" rows="4">' + esc(s.notes || '') + '</textarea></label>');

    add('<h3>الذكاء الاصطناعي</h3><button class="btn sm" id="i-redesign" type="button" style="background:#F5F6F9;color:#101828;border-color:#E3E6EC">إعادة تصميم هذه الشريحة</button><p class="hint">يعيد كتابة محتوى الشريحة بالذكاء الاصطناعي مع الحفاظ على القالب.</p>');

    const on = (id, ev, fn) => { const n = $(id); if (n) n.addEventListener(ev, fn); };
    on('i-author', 'input', function (e) {
      const prev = D.authorFor(S.deck, S.deck.slides[0]);
      S.deck.author = e.target.value;
      // the cover credit follows the deck credit unless it was customised
      const cover = S.deck.slides[0];
      if (cover && (!cover.meta || cover.meta === prev)) cover.meta = e.target.value;
      save(); renderCanvas();
    });
    on('i-layout', 'change', function (e) { s.layout = e.target.value; save(); renderAll(); });
    on('i-title', 'input', function (e) { s.title = e.target.value; save(); renderCanvas(); });
    on('i-subtitle', 'input', function (e) { s.subtitle = e.target.value; save(); renderCanvas(); });
    on('i-meta', 'input', function (e) { s.meta = e.target.value; save(); renderCanvas(); });
    on('i-callout', 'input', function (e) { s.callout = e.target.value; save(); renderCanvas(); });
    on('i-bullets', 'input', function (e) {
      s.bullets = e.target.value.split('\n').map(function (l) { return l.replace(/^\s*[•\-\u2022]\s*/, '').trim(); }).filter(Boolean);
      save(); renderCanvas();
    });
    for (let i = 0; i < 3; i++) {
      on('i-stat-v' + i, 'input', function (e) { s.stats = s.stats || []; s.stats[i] = Object.assign({ value: '', label: '' }, s.stats[i] || {}, { value: e.target.value }); save(); renderCanvas(); });
      on('i-stat-l' + i, 'input', function (e) { s.stats = s.stats || []; s.stats[i] = Object.assign({ value: '', label: '' }, s.stats[i] || {}, { label: e.target.value }); save(); renderCanvas(); });
    }
    on('i-thead', 'input', function (e) { s.table = s.table || { head: [], rows: [] }; s.table.head = e.target.value.split('|').map(function (x) { return x.trim(); }).filter(Boolean); save(); renderCanvas(); });
    on('i-trows', 'input', function (e) { s.table = s.table || { head: [], rows: [] }; s.table.rows = e.target.value.split('\n').filter(Boolean).map(function (r) { return r.split('|').map(function (x) { return x.trim(); }); }); save(); renderCanvas(); });
    on('i-ckind', 'change', function (e) { s.chart = s.chart || {}; s.chart.kind = e.target.value; save(); renderCanvas(); });
    on('i-clabels', 'input', function (e) { s.chart = s.chart || {}; s.chart.labels = e.target.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); save(); renderCanvas(); });
    on('i-cvalues', 'input', function (e) { s.chart = s.chart || {}; s.chart.values = e.target.value.split(',').map(function (x) { return Number(x.trim()) || 0; }); save(); renderCanvas(); });
    on('i-notes', 'input', function (e) { s.notes = e.target.value; save(); });
    on('i-image', 'change', function (e) {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 4 * 1024 * 1024) { toast('الصورة أكبر من ٤ ميجا. اضغطها الأول.', true); return; }
      const fr = new FileReader();
      fr.onload = function () { s.image = String(fr.result); save(); renderAll(); };
      fr.readAsDataURL(f);
    });
    on('i-image-del', 'click', function () { delete s.image; save(); renderAll(); });
    on('i-redesign', 'click', function () { redesignSlide(); });
  }

  function renderAll() {
    renderRail(); renderCanvas(); renderInspector();
    $('theme-select').value = S.deck.theme;
    $('lang-select').value = S.deck.lang;
  }

  async function callAI(payload) {
    const res = await fetch('/api/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    let data = null;
    try { data = await res.json(); } catch (e) { data = { ok: false, error: 'bad_response' }; }
    if (!res.ok || !data || data.ok === false) throw new Error(String((data && (data.error || data.detail)) || ('http_' + res.status)));
    return data;
  }

  function normalizeDeck(d, lang) {
    const deck = { title: d.title || (lang === 'ar' ? 'عرض' : 'Deck'), lang: d.lang || lang, theme: d.theme || S.deck.theme, author: d.author || D.DEFAULT_AUTHOR, slides: [] };
    (d.slides || []).forEach(function (s, i) {
      if (!s || typeof s !== 'object') return;
      const layout = D.LAYOUTS.indexOf(s.layout) !== -1 ? s.layout : (i === 0 ? 'cover' : 'bullets');
      const slide = { id: 's' + Math.random().toString(36).slice(2, 9), layout: layout, notes: s.notes || '' };
      ['kicker', 'title', 'subtitle', 'meta', 'callout', 'image'].forEach(function (k) { if (s[k]) slide[k] = String(s[k]); });
      if (Array.isArray(s.bullets)) slide.bullets = s.bullets.map(String).slice(0, 6);
      if (Array.isArray(s.stats)) slide.stats = s.stats.slice(0, 3).map(function (x) { return { value: String((x && x.value) || ''), label: String((x && x.label) || '') }; });
      if (s.table && Array.isArray(s.table.head)) slide.table = { head: s.table.head.map(String), rows: (s.table.rows || []).slice(0, 8).map(function (r) { return r.map(String); }) };
      if (s.chart && Array.isArray(s.chart.values)) slide.chart = { kind: s.chart.kind || 'bar', labels: (s.chart.labels || []).map(String), values: s.chart.values.map(Number), title: s.chart.title || '' };
      deck.slides.push(slide);
    });
    if (!deck.slides.length) throw new Error('empty_deck');
    if (deck.slides[0].layout !== 'cover') deck.slides.unshift(Object.assign(D.newSlide('cover', lang), { title: deck.title }));
    return deck;
  }


  // ---- Word and Excel import (client-side, no server) ----
  // Both formats are a ZIP of XML. Read the central directory, inflate with the
  // browser's own DecompressionStream, then pull the text out with DOMParser.
  async function unzipEntries(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف مش ملف Office صالح');
    const count = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    const out = {};
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const csize = dv.getUint32(off + 20, true);
      const nameLen = dv.getUint16(off + 28, true);
      const extraLen = dv.getUint16(off + 30, true);
      const commentLen = dv.getUint16(off + 32, true);
      const lho = dv.getUint32(off + 42, true);
      const name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
      off += 46 + nameLen + extraLen + commentLen;
      const lnameLen = dv.getUint16(lho + 26, true);
      const lextraLen = dv.getUint16(lho + 28, true);
      const start = lho + 30 + lnameLen + lextraLen;
      out[name] = { method: method, data: u8.subarray(start, start + csize) };
    }
    return out;
  }

  async function entryText(entries, name) {
    const e = entries[name];
    if (!e) return '';
    if (e.method === 0) return new TextDecoder().decode(e.data);
    if (typeof DecompressionStream === 'undefined') throw new Error('المتصفح مش بيدعم فك الضغط');
    const stream = new Blob([e.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }

  function xmlDoc(xml) { return new DOMParser().parseFromString(xml, 'application/xml'); }

  async function docxText(buf) {
    const z = await unzipEntries(buf);
    const xml = await entryText(z, 'word/document.xml');
    if (!xml) throw new Error('مفيش نص جوه ملف Word');
    const doc = xmlDoc(xml);
    const paras = Array.prototype.slice.call(doc.getElementsByTagNameNS('*', 'p'));
    const lines = [];
    paras.forEach(function (p) {
      const parts = Array.prototype.slice.call(p.getElementsByTagNameNS('*', 't')).map(function (t) { return t.textContent; });
      const line = parts.join('').replace(/\s+/g, ' ').trim();
      if (line) lines.push(line);
    });
    return lines.join('\n');
  }

  async function xlsxText(buf) {
    const z = await unzipEntries(buf);
    const shared = [];
    const ssXml = await entryText(z, 'xl/sharedStrings.xml');
    if (ssXml) {
      Array.prototype.slice.call(xmlDoc(ssXml).getElementsByTagNameNS('*', 'si')).forEach(function (si) {
        shared.push(Array.prototype.slice.call(si.getElementsByTagNameNS('*', 't')).map(function (t) { return t.textContent; }).join(''));
      });
    }
    let sheetPath = 'xl/worksheets/sheet1.xml';
    const wbXml = await entryText(z, 'xl/workbook.xml');
    const relXml = await entryText(z, 'xl/_rels/workbook.xml.rels');
    if (wbXml && relXml) {
      const sheet = xmlDoc(wbXml).getElementsByTagNameNS('*', 'sheet')[0];
      const rid = sheet && (sheet.getAttribute('r:id') || sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      if (rid) {
        const rels = Array.prototype.slice.call(xmlDoc(relXml).getElementsByTagNameNS('*', 'Relationship'));
        const rel = rels.filter(function (r) { return r.getAttribute('Id') === rid; })[0];
        const target = rel && rel.getAttribute('Target');
        if (target) sheetPath = 'xl/' + String(target).replace(/^\/?xl\//, '').replace(/^\//, '');
      }
    }
    const sx = await entryText(z, sheetPath);
    if (!sx) throw new Error('مفيش بيانات جوه ملف Excel');
    const rows = Array.prototype.slice.call(xmlDoc(sx).getElementsByTagNameNS('*', 'row')).slice(0, 300);
    const lines = [];
    rows.forEach(function (row) {
      const cells = Array.prototype.slice.call(row.getElementsByTagNameNS('*', 'c')).map(function (c) {
        const type = c.getAttribute('t');
        if (type === 's') { const v = c.getElementsByTagNameNS('*', 'v')[0]; return shared[Number(v && v.textContent)] || ''; }
        if (type === 'inlineStr') return Array.prototype.slice.call(c.getElementsByTagNameNS('*', 't')).map(function (t) { return t.textContent; }).join('');
        const v = c.getElementsByTagNameNS('*', 'v')[0];
        return v ? v.textContent : '';
      }).map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); });
      const line = cells.join(' | ').replace(/(\s*\|\s*)+$/, '');
      if (line.replace(/[|\s]/g, '')) lines.push(line);
    });
    return lines.join('\n');
  }

  async function importFile(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const note = $('ai-file-note');
    note.hidden = false; note.textContent = 'جاري قراءة الملف…';
    try {
      let text = '';
      if (/\.(docx|docm)$/i.test(f.name)) {
        text = await docxText(await f.arrayBuffer());
        note.textContent = 'تمت قراءة ملف Word.';
      } else if (/\.(xlsx|xlsm)$/i.test(f.name)) {
        text = await xlsxText(await f.arrayBuffer());
        note.textContent = 'تمت قراءة ملف Excel (أول شيت).';
      } else if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
        if (!window.loadPdfJs) throw new Error('قارئ PDF لم يُحمَّل');
        const pdfjs = await window.loadPdfJs();
        const buf = await f.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        const pages = Math.min(doc.numPages, 40);
        const parts = [];
        for (let i = 1; i <= pages; i++) {
          const page = await doc.getPage(i);
          const content = await page.getTextContent();
          parts.push(content.items.map(function (it) { return it.str; }).join(' '));
        }
        text = parts.join('\n');
        note.textContent = 'تمت قراءة ' + pages + ' صفحة من ' + doc.numPages + '.';
      } else {
        text = await f.text();
        note.textContent = 'تمت قراءة الملف النصي.';
      }
      text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 6000);
      if (text.length < 20) { note.textContent = 'الملف مفيهوش نص كافي (ممكن يكون صورًا ممسوحة).'; return; }
      $('ai-topic').value = text;
      note.textContent += ' النص جاهز في الخانة فوق، عدّله لو محتاج ثم اضغط توليد.';
    } catch (err) {
      note.textContent = 'تعذر قراءة الملف: ' + String(err.message || err).slice(0, 120);
    }
  }

  async function generateDeck() {
    const topic = $('ai-topic').value.trim();
    if (!topic) return;
    const payload = { action: 'deck', topic: topic, audience: $('ai-audience').value.trim(), count: Number($('ai-count').value) || 8, lang: $('ai-lang').value, theme: $('ai-theme').value };
    const go = $('ai-go'); go.disabled = true; go.textContent = 'جاري التوليد…';
    $('ai-error').hidden = true;
    try {
      const data = await callAI(payload);
      const deck = normalizeDeck(data.deck || data, payload.lang);
      deck.theme = payload.theme;
      S.deck = deck; S.index = 0; save(); renderAll();
      $('ai-dialog').close();
      toast('تم توليد ' + deck.slides.length + ' شريحة. راجع المحتوى قبل التصدير.');
    } catch (e) {
      const msg = String(e.message || e);
      $('ai-error').hidden = false;
      $('ai-error').textContent = msg.indexOf('ai_not_configured') !== -1
        ? 'محرك الذكاء الاصطناعي غير متصل على السيرفر، فالتوليد مش هيشتغل. تقدر تبني العرض يدويًا من المحرر.'
        : 'تعذر التوليد: ' + msg;
    } finally { go.disabled = false; go.textContent = 'توليد'; }
  }

  async function redesignSlide() {
    const s = currentSlide();
    try {
      const data = await callAI({ action: 'slide', lang: S.deck.lang, slide: s, topic: S.deck.title });
      const deck = normalizeDeck({ title: S.deck.title, lang: S.deck.lang, slides: [Object.assign({ layout: s.layout }, data.slide || {})] }, S.deck.lang);
      const ns = deck.slides[0]; ns.id = s.id;
      S.deck.slides[S.index] = ns; save(); renderAll();
      toast('تم تحديث الشريحة. راجع الصياغة.');
    } catch (e) { toast('تعذر التحديث: ' + String(e.message || e), true); }
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  function exportPptx() {
    if (!window.PptxGenJS) { toast('مكتبة PowerPoint لم تُحمَّل.', true); return; }
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'EDARA16x9', width: D.W, height: D.H });
    pptx.layout = 'EDARA16x9';
    pptx.title = S.deck.title; pptx.author = S.deck.author || 'EDARA';
    window.StudioPptx.buildPptx(pptx, S.deck, D);
    pptx.writeFile({ fileName: slug(S.deck.title) + '.pptx' }).then(function () {
      toast('تم تصدير PowerPoint بنصوص قابلة للتعديل.');
    }).catch(function (e) { toast('فشل التصدير: ' + e.message, true); });
  }

  async function slideCanvas(i, scale) {
    const k = scale || 2;
    const cv = document.createElement('canvas');
    cv.width = Math.round(SW * k); cv.height = Math.round(SH * k);
    const ctx = cv.getContext('2d');
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
    await window.StudioCanvas.drawSlide(ctx, S.deck, S.deck.slides[i], i, S.deck.slides.length, k);
    return cv;
  }

  async function exportPdf() {
    if (!window.jspdf || !window.StudioCanvas) { toast('مكتبة PDF لم تُحمَّل.', true); return; }
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'in', format: [D.W, D.H], compress: true });
    for (let i = 0; i < S.deck.slides.length; i++) {
      const cv = await slideCanvas(i);
      if (i > 0) pdf.addPage([D.W, D.H], 'landscape');
      pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, D.W, D.H);
    }
    pdf.save(slug(S.deck.title) + '.pdf');
    toast('تم تصدير PDF (' + S.deck.slides.length + ' صفحة).');
  }

  async function exportPng() {
    if (!window.JSZip) { toast('مكتبة ZIP لم تُحمَّل.', true); return; }
    const zip = new JSZip();
    for (let i = 0; i < S.deck.slides.length; i++) {
      const cv = await slideCanvas(i);
      zip.file('slide-' + String(i + 1).padStart(2, '0') + '.png', cv.toDataURL('image/png').split(',')[1], { base64: true });
    }
    download(await zip.generateAsync({ type: 'blob' }), slug(S.deck.title) + '-slides.zip');
    toast('تم تصدير ' + S.deck.slides.length + ' صورة PNG.');
  }

  function exportJson() {
    download(new Blob([JSON.stringify(S.deck, null, 2)], { type: 'application/json' }), slug(S.deck.title) + '.json');
  }

  let pi = 0;
  function present(i) {
    pi = i || 0;
    const wrap = $('present-stage');
    const show = function () {
      wrap.innerHTML = '';
      const node = slideNode(S.deck, S.deck.slides[pi], pi, false);
      const sc = Math.min((window.innerWidth - 40) / SW, (window.innerHeight - 90) / SH);
      node.style.transform = 'scale(' + sc + ')'; node.style.transformOrigin = 'center';
      const box = document.createElement('div');
      box.style.width = (SW * sc) + 'px'; box.style.height = (SH * sc) + 'px';
      box.appendChild(node); wrap.appendChild(box);
      $('present-count').textContent = (pi + 1) + ' / ' + S.deck.slides.length;
    };
    $('present').hidden = false; show();
    $('present')._show = show;
  }

  function boot() {
    S.deck = restore();
    $('theme-select').innerHTML = Object.keys(D.THEMES).map(function (k) { return '<option value="' + k + '">' + D.THEMES[k].labelAr + '</option>'; }).join('');
    $('ai-theme').innerHTML = $('theme-select').innerHTML;
    $('theme-select').addEventListener('change', function (e) { S.deck.theme = e.target.value; save(); renderAll(); });
    $('lang-select').addEventListener('change', function (e) { S.deck.lang = e.target.value; save(); renderAll(); });
    $('btn-fit').addEventListener('click', fitCanvas);
    $('btn-new').addEventListener('click', function () {
      if (!confirm('ابدأ عرضًا جديدًا؟ العرض الحالي هيتلغي.')) return;
      S.deck = D.emptyDeck({ lang: S.deck.lang, theme: S.deck.theme }); S.index = 0; save(); renderAll();
    });
    $('btn-open').addEventListener('click', function () { $('file-open').click(); });
    $('file-open').addEventListener('change', function (e) {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = function () {
        try {
          const d = JSON.parse(String(fr.result));
          if (!d.slides || !d.slides.length) throw new Error('ملف غير صالح');
          S.deck = d; S.index = 0; save(); renderAll(); toast('تم فتح المشروع.');
        } catch (err) { toast('الملف مش مشروع عرض صالح: ' + err.message, true); }
      };
      fr.readAsText(f);
    });
    $('btn-ai').addEventListener('click', function () { $('ai-lang').value = S.deck.lang; $('ai-theme').value = S.deck.theme; $('ai-dialog').showModal(); });
    $('ai-cancel').addEventListener('click', function () { $('ai-dialog').close(); });
    $('ai-file').addEventListener('change', importFile);
    $('ai-form').addEventListener('submit', function (e) { e.preventDefault(); generateDeck(); });
    $('btn-export').addEventListener('click', function (e) { e.stopPropagation(); const m = $('export-menu'); m.hidden = !m.hidden; });
    document.addEventListener('click', function () { $('export-menu').hidden = true; });
    $('export-menu').addEventListener('click', function (e) {
      const k = e.target.getAttribute && e.target.getAttribute('data-export');
      if (!k) return;
      $('export-menu').hidden = true;
      if (k === 'pptx') exportPptx();
      if (k === 'pdf') exportPdf();
      if (k === 'png') exportPng();
      if (k === 'json') exportJson();
    });
    $('btn-present').addEventListener('click', function () { present(S.index); });
    $('present-exit').addEventListener('click', function () { $('present').hidden = true; });
    document.addEventListener('keydown', function (e) {
      if (!$('present').hidden) {
        if (e.key === 'Escape') $('present').hidden = true;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          pi = Math.max(0, Math.min(S.deck.slides.length - 1, pi + (e.key === 'ArrowRight' ? -1 : 1)));
          $('present')._show();
        }
        return;
      }
      if (document.activeElement && document.activeElement.isContentEditable) return;
      if (e.key === 'ArrowDown' && S.index < S.deck.slides.length - 1) { S.index++; renderAll(); }
      if (e.key === 'ArrowUp' && S.index > 0) { S.index--; renderAll(); }
    });
    window.addEventListener('resize', fitCanvas);
    renderAll();
    fetch('/api/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'health' }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const ok = d && d.ok && d.ai;
        $('ai-engine-note').textContent = ok
          ? 'المحرك متصل: ' + (d.model || 'AI') + '. التوليد حقيقي، وراجع النص قبل التصدير.'
          : 'المحرك غير متصل على السيرفر الآن: التوليد لن يعمل، لكن المحرر والتصدير يعملان بالكامل.';
      })
      .catch(function () { $('ai-engine-note').textContent = 'تعذر التحقق من محرك الذكاء الاصطناعي.'; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
