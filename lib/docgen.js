// P6: Document center - template engine for proposals, quotations, service contracts.
// Produces Markdown documents from the user's own inputs (no invented figures).
// Quotation totals are real arithmetic. Contracts carry a review disclaimer.
const L = (lang, ar, en) => lang === 'ar' ? ar : en;

function esc(s) { return String(s == null ? '' : s).trim(); }

function today() { return new Date().toISOString().slice(0, 10); }

function docTitle(kind, inp, lang) {
  const client = esc(inp.client) || L(lang, 'العميل', 'the client');
  if (kind === 'quotation') return L(lang, `عرض سعر - ${client}`, `Quotation - ${client}`);
  if (kind === 'contract') return L(lang, `عقد خدمات - ${client}`, `Service Contract - ${client}`);
  return L(lang, `عرض عمل / مقترح - ${client}`, `Business Proposal - ${client}`);
}

// items textarea lines: "description | qty | unit price"
function parseItems(raw) {
  return esc(raw).split(/\n+/).map(line => {
    const parts = line.split('|').map(p => p.trim());
    const desc = parts[0] || '';
    const qty = Number(parts[1]) || 1;
    const price = Number(parts[2]) || 0;
    return desc ? { desc, qty, price, total: qty * price } : null;
  }).filter(Boolean);
}

function money(n, cur) { return `${Number(n || 0).toLocaleString('en', { maximumFractionDigits: 2 })}${cur ? ' ' + cur : ''}`; }

function renderDocument(kind, inp, lang) {
  const L2 = (ar, en) => L(lang, ar, en);
  const date = today();
  const from = esc(inp.sender) || L2('اسمك / شركتك', 'Your name / company');
  const client = esc(inp.client) || L2('اسم العميل', 'Client name');
  const scope = esc(inp.scope) || L2('نطاق العمل المتفق عليه', 'The agreed scope of work');
  const cur = esc(inp.currency);

  if (kind === 'quotation') {
    const items = parseItems(inp.items);
    const grand = items.reduce((s, x) => s + x.total, 0);
    let md = `# ${L2('عرض سعر', 'Quotation')}\n\n`;
    md += `**${L2('التاريخ', 'Date')}:** ${date}\n\n`;
    md += `**${L2('من', 'From')}:** ${from}\n\n**${L2('إلى', 'To')}:** ${client}\n\n`;
    if (esc(inp.ref)) md += `**${L2('رقم المرجع', 'Reference')}:** ${esc(inp.ref)}\n\n`;
    md += `## ${L2('البنود', 'Items')}\n\n`;
    if (items.length) {
      md += `| ${L2('البند', 'Item')} | ${L2('الكمية', 'Qty')} | ${L2('سعر الوحدة', 'Unit price')} | ${L2('الإجمالي', 'Total')} |\n`;
      md += `| --- | --- | --- | --- |\n`;
      for (const x of items) md += `| ${x.desc} | ${x.qty} | ${money(x.price, cur)} | ${money(x.total, cur)} |\n`;
      md += `\n**${L2('الإجمالي الكلي', 'Grand total')}: ${money(grand, cur)}**\n\n`;
    } else {
      md += L2('- (أضف البنود: كل سطر = الوصف | الكمية | سعر الوحدة)\n\n', '- (Add items: each line = description | qty | unit price)\n\n');
    }
    if (esc(inp.notes)) md += `## ${L2('ملاحظات', 'Notes')}\n\n${esc(inp.notes)}\n\n`;
    md += `## ${L2('الشروط', 'Terms')}\n\n`;
    md += L2(`- صلاحية العرض: ${esc(inp.validity) || '30 يومًا من تاريخه'}\n`, `- Validity: ${esc(inp.validity) || '30 days from issue date'}\n`);
    md += L2(`- شروط الدفع: ${esc(inp.payment_terms) || 'حسب الاتفاق بين الطرفين'}\n`, `- Payment terms: ${esc(inp.payment_terms) || 'as agreed between both parties'}\n`);
    md += L2(`- الأسعار ${cur ? 'بالعملة: ' + cur : ''} ولا تشمل ما لم يُذكر صراحة في البنود.\n`, `- Prices ${cur ? 'in ' + cur : ''} and exclude anything not explicitly listed.\n`);
    return md;
  }

  if (kind === 'contract') {
    let md = `# ${L2('عقد تقديم خدمات', 'Service Agreement')}\n\n`;
    md += `**${L2('التاريخ', 'Date')}:** ${date}\n\n`;
    md += `**${L2('الطرف الأول (مقدم الخدمة)', 'First party (provider)')}:** ${from}\n\n`;
    md += `**${L2('الطرف الثاني (العميل)', 'Second party (client)')}:** ${client}\n\n`;
    md += `## ${L2('1) موضوع العقد', '1) Subject')}\n\n`;
    md += L2(`يلتزم الطرف الأول بتقديم الخدمات التالية للطرف الثاني:\n${scope}\n\n`, `The first party shall provide the second party with the following services:\n${scope}\n\n`);
    md += `## ${L2('2) المدة', '2) Duration')}\n\n`;
    md += `${esc(inp.duration) || L2('تحدد باتفاق الطرفين من تاريخ التوقيع.', 'As agreed by both parties from the signing date.')}\n\n`;
    md += `## ${L2('3) المقابل المالي وطريقة الدفع', '3) Fees & payment')}\n\n`;
    md += `${esc(inp.payment_terms) || L2('يحدد المقابل المالي وجدول الدفع بملحق يوقعه الطرفان.', 'Fees and payment schedule are set in an annex signed by both parties.')}${cur ? ` (${cur})` : ''}\n\n`;
    md += `## ${L2('4) التزامات الطرف الأول', '4) Provider obligations')}\n\n`;
    md += L2('- تنفيذ الخدمات بالجودة المتفق عليها وفي المواعيد المحددة.\n- إبلاغ العميل أولًا بأي معوقات تؤثر على التسليم.\n- الحفاظ على سرية معلومات العميل.\n\n',
      '- Deliver the services at the agreed quality and schedule.\n- Flag early anything that may affect delivery.\n- Keep client information confidential.\n\n');
    md += `## ${L2('5) التزامات الطرف الثاني', '5) Client obligations')}\n\n`;
    md += L2('- توفير المتطلبات والمعلومات اللازمة في وقت مناسب.\n- سداد الدفعات في مواعيدها المتفق عليها.\n- مراجعة التسليمات والرد خلال مدة معقولة.\n\n',
      '- Provide needed inputs and information in good time.\n- Pay the agreed installments on time.\n- Review deliverables and respond within a reasonable period.\n\n');
    md += `## ${L2('6) الملكية الفكرية والسرية', '6) IP & confidentiality')}\n\n`;
    md += L2('تنتقل حقوق العمل النهائي للعميل بعد سداد كامل المستحقات، ويلتزم الطرفان بالحفاظ على سرية المعلومات المتبادلة أثناء التنفيذ.\n\n',
      'Final work rights transfer to the client after full payment; both parties keep exchanged information confidential during execution.\n\n');
    md += `## ${L2('7) إنهاء العقد', '7) Termination')}\n\n`;
    md += L2('يجوز لأي طرف إنهاء العقد بإخطار كتابي مسبق، مع تسوية مستحقات الأعمال المنفذة حتى تاريخ الإنهاء.\n\n',
      'Either party may terminate with prior written notice, settling dues for work completed up to the termination date.\n\n');
    md += `## ${L2('8) التوقيعات', '8) Signatures')}\n\n`;
    md += `${L2('الطرف الأول', 'First party')}: ______________    ${L2('الطرف الثاني', 'Second party')}: ______________\n\n`;
    md += `> ${L2('نموذج استرشادي وليس استشارة قانونية؛ راجعه مع مختص قانوني في بلدك قبل التوقيع.', 'This is a template, not legal advice; have a qualified lawyer in your country review it before signing.')}\n`;
    return md;
  }

  // proposal (default)
  let md = `# ${L2('عرض عمل / مقترح تعاون', 'Business Proposal')}\n\n`;
  md += `**${L2('التاريخ', 'Date')}:** ${date}\n\n`;
  md += `**${L2('مقدم من', 'From')}:** ${from}\n\n**${L2('مقدم إلى', 'To')}:** ${client}\n\n`;
  md += `## ${L2('1) فهم احتياج العميل', '1) Understanding the need')}\n\n`;
  md += `${esc(inp.need) || L2('نفهم أنكم تبحثون عن حل عملي يحقق نتائج واضحة ضمن ميزانية ومدة محددة.', 'We understand you are looking for a practical solution with clear results within a set budget and timeline.')}\n\n`;
  md += `## ${L2('2) الحل المقترح ونطاق العمل', '2) Proposed solution & scope')}\n\n`;
  md += `${scope}\n\n`;
  md += `## ${L2('3) خطة التنفيذ والمدة', '3) Plan & timeline')}\n\n`;
  md += `${esc(inp.timeline) || L2('- بداية فورية بعد الاتفاق.\n- تسليم مرحلي للمراجعة.\n- تسليم نهائي مع دعم بعد التسليم.', '- Start immediately upon agreement.\n- Milestone deliveries for review.\n- Final delivery with post-delivery support.')}\n\n`;
  md += `## ${L2('4) الاستثمار', '4) Investment')}\n\n`;
  md += `${esc(inp.cost) ? esc(inp.cost) + (cur ? ' ' + cur : '') : L2('يحدد حسب النطاق النهائي المتفق عليه.', 'Set per the final agreed scope.')}\n\n`;
  md += `## ${L2('5) لماذا نحن', '5) Why us')}\n\n`;
  md += `${esc(inp.why) || L2('- خبرة عملية في تنفيذ مشاريع مشابهة.\n- تواصل واضح وتسليمات ملموسة في كل مرحلة.\n- التزام بالنتيجة لا بالساعات.', '- Hands-on experience with similar projects.\n- Clear communication and tangible deliverables at each stage.\n- Committed to outcomes, not hours.')}\n\n`;
  md += `## ${L2('6) الخطوة التالية', '6) Next step')}\n\n`;
  md += L2('يسعدنا مناقشة التفاصيل وتعديل العرض حسب احتياجكم. العرض صالح لمدة 30 يومًا من تاريخه.\n',
    'We would be glad to discuss details and adjust this proposal to your needs. Valid for 30 days from issue date.\n');
  return md;
}

module.exports = { renderDocument, docTitle, parseItems };
