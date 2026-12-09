// تفريغ رسائل الطلبيات العربية إلى بنود: نفس منطق «دفتر طلبيات الواتساب» (whatsapp-orders/index.html)
// أي تعديل في القواعد هنا يُفضَّل ينتقل للدفتر كمان.

export const AR = s => String(s ?? '')
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
  .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776)
  .replace(/[‎‏‪-‮⁦-⁩﻿]/g, '')
  .replace(/٫/g, '.').replace(/✖/g, '×');
export const nz = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export const UNITS = [
  ['كرتونة', 'كراتين|كرتونات|كرتونه|كرتونة|كرتون|ك'],
  ['دستة', 'دستات|دسته|دستة|دست'],
  ['قطعة', 'قطع|قطعه|قطعة|حتت|حته|حتة'],
  ['طقم', 'أطقم|اطقم|طقم'],
  ['بالة', 'بالات|باله|بالة'],
  ['كيلو', 'كيلو|كجم'],
  ['لفة', 'لفات|لفه|لفة'],
  ['ثوب', 'أثواب|اثواب|ثوب'],
];
const ALT = UNITS.map(u => u[1]).join('|');
const UNIT_RES = UNITS.map(([c, a]) => [c, new RegExp('^(?:' + a + ')$')]);
export const unitOf = w => { w = (w || '').trim(); for (const [c, re] of UNIT_RES) if (re.test(w)) return c; return w; };
export const isUnit = w => UNIT_RES.some(([, re]) => re.test((w || '').trim()));

const NB = '(?![\\u0620-\\u064A])';
const NUM = '(\\d+(?:[.,]\\d+)?)';
const QTY_RE = () => new RegExp('(?<![A-Za-z0-9\\-])' + NUM + '\\s*(' + ALT + ')' + NB, 'g');
const CNT_RE = () => /(?:عدد|العدد|كمية|الكمية)\s*[:：\-]?\s*(\d+(?:[.,]\d+)?)/g;
const SH1 = new RegExp(NUM + '\\s*(?:(' + ALT + ')' + NB + ')?\\s*(?:في|فى|ف|لكل|ل|من\\s*كل|كل)\\s*(?:ال)?(?:صنف|كود|موديل|واحد|لون|نوع)');
const SH2 = new RegExp('(?:من\\s*)?(?:كل|لكل)\\s*(?:ال)?(?:صنف|كود|موديل|واحد|لون|نوع)\\s*[:：\\-]?\\s*' + NUM + '\\s*(?:(' + ALT + ')' + NB + ')?');
const DIM_RE = /\d{2,3}\s*[×xX*]\s*\d{2,3}/g;
const KOD_RE = () => /(?:كود|الكود|موديل|الموديل)\s*[:：#\-]?\s*((?:[A-Za-z][A-Za-z\-]{0,11}\s?)?[A-Za-z]{0,2}\d{1,6}[A-Za-z]?(?:-\d{1,3})?)/g;
const CODE_TOK = /^(?:[A-Za-z]{1,4}-?)?\d{1,6}[A-Za-z]?(?:-\d{1,3})?$/;
export const PROD = /(ملاي|ملاء|فوط|برنس|برانس|طقم|مخد|خداد|كوفرت|لحاف|بطاني|مفرش|شرشف|غطا|بشكير|ستار|مرتب|بيكيه|دوفيه)/;
const STOP = new Set('و وكمان كمان كود الكود موديل عدد العدد من في فى على علي برضه برضو ايضا أيضا كل صنف الصنف ال لو سمحت يا ياريت المطلوب مطلوب محتاجين عايزين عاوزين نفس زود زوّد زيادة تعديل ضيف اضافة إضافة طلبية طلبيه اوردر أوردر كمية الكمية رقم'.split(' '));
export const ADD_RE = /(زود|زوّد|زيادة|ضيف|إضافة|اضافة|كمان على)/;
export const CHANGE_RE = /(إلغاء|الغاء|الغي|ألغي|شيل|نقّص|نقص|قلل|بدل|بدّل|عدّل|عدل\s|تعديل)/;
const SHORT_RE = /^(تمام|تم|ماشي|اوك|أوك|ok|okay|حاضر|شكرا|شكراً|متشكر|تسلم|الله يسلمك|👍|🙏|✅|👌|طيب|اه|أه|نعم|لا|خلاص)/i;
const SHIP_RE = /(اتشحن|تم الشحن|شحن|بوليص|عربي|السواق|هحمل|تحميل|حملت|وصل|وصلت|بكرة|بكره|النهارده)/;
const CITIES = 'القاهرة|الجيزة|الإسكندرية|طنطا|المحلة|المنصورة|الزقازيق|بنها|دمنهور|دمياط|بورسعيد|الإسماعيلية|السويس|الفيوم|المنيا|أسيوط|سوهاج|قنا|الأقصر|أسوان|الغردقة|العريش|السادات|ملوي|زفتى|شبين الكوم|كفر الشيخ|بني سويف|مرسى مطروح|ميت غمر|كفر الدوار|العاشر من رمضان|6 أكتوبر|أكتوبر'.split('|');
const CMAP = new Map(CITIES.map(c => [nz(c).replace(/^ال/, ''), c]));
const cityKey = w => {
  let k = nz(w).replace(/^ال/, ''); if (CMAP.has(k)) return CMAP.get(k);
  if (/^[لبو]/.test(w)) { k = nz(w.slice(1)).replace(/^ال/, ''); if (CMAP.has(k)) return CMAP.get(k); }
  return null;
};
export const num = s => +String(s).replace(',', '.');
const NOT_PLACE = new Set('طلبية طلبيه العربية عربية بكرة بكره النهارده مع اليوم الصبح البضاعة البضاعه الطلب'.split(' '));

export function findDest(l) {
  const m = l.match(/(?:وجهة\s*الشحن|جهة\s*الشحن|الشحن|شحن|يشحن|تشحن|يتشحن|توصيل|الوجهة)\s*(?:على|علي|الى|إلى|لـ)?\s*[:：\-]?\s*([ؠ-ي]+(?:\s+[ؠ-ي]+)?)/);
  if (m) {
    const ws = m[1].split(/\s+/);
    for (let i = 0; i < ws.length; i++) { const c = cityKey(ws.slice(i, i + 2).join(' ')) || cityKey(ws[i]); if (c) return { val: c, m: m[0] }; }
    if (!NOT_PLACE.has(ws[0]) && !/\d/.test(l)) return { val: ws[0], m: m[0] };
  }
  const ws = l.split(/[\s,،\-–:]+/);
  for (let i = 0; i < ws.length; i++) {
    const two = ws.slice(i, i + 2).join(' ');
    let c = cityKey(two); if (c) return { val: c, m: two };
    c = cityKey(ws[i]); if (c) return { val: c, m: ws[i] };
  }
  return null;
}

export function findCust(l) {
  const clean = s => s.replace(/^[\s:：\-–]+|[\s:：\-–.]+$/g, '').trim();
  const m = l.match(/^(?:اسم\s*)?(?:ال)?عميل\s*[:：\-]?\s*(.+)$/) || l.match(/^(?:طلبية|طلبيه|اوردر|أوردر|طلب)\s*(?:لـ|ل)?\s*[:：\-]?\s*(.+)$/);
  if (m && !/\d{3}/.test(m[1])) return clean(m[1]);
  if (/^(?:الحاج|الحاجه|الحاجة|الاستاذ|الأستاذ|أ\/|م\/|معرض|معارض|محل|محلات|مفروشات|شركة|شركه|مؤسسة|مكتب)\s/.test(l) && !/\d{3}/.test(l)) return clean(l);
  return null;
}

export function ext(l) {
  let s = ' ' + l + ' ';
  const dims = [], qtys = [], codes = [], small = [], rest = [];
  s = s.replace(DIM_RE, m => { dims.push(m.replace(/\s/g, '').replace(/[xX*]/, '×')); return ' '; });
  s = s.replace(/\b01\d{9}\b/g, ' ').replace(/\d{1,2}:\d{2}/g, ' ');
  s = s.replace(QTY_RE(), (m, n, u) => { qtys.push({ qty: num(n), unit: unitOf(u) }); return ' '; });
  if (!qtys.length) s = s.replace(CNT_RE(), (m, n) => { qtys.push({ qty: num(n), unit: '' }); return ' '; });
  s = s.replace(KOD_RE(), (m, c) => { codes.push(c.replace(/\s+/g, ' ').trim().toUpperCase()); return ' '; });
  const tk = s.split(/[\s,،+;|]+/).map(t => t.replace(/^[\-.:()#*\/]+|[\-.:()#*\/]+$/g, '')).filter(Boolean);
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i];
    if (/^\d$/.test(t)) { small.push(t); continue; }
    if (CODE_TOK.test(t)) { codes.push(t.toUpperCase()); continue; }
    if (/^[A-Za-z][A-Za-z\-]{1,12}$/.test(t) && tk[i + 1] && CODE_TOK.test(tk[i + 1]) && !/^\d$/.test(tk[i + 1])) { codes.push((t + ' ' + tk[i + 1]).toUpperCase()); i++; continue; }
    rest.push(t);
  }
  const name = [...rest.filter(w => !STOP.has(w) && !STOP.has(w.replace(/^و/, ''))), ...dims].join(' ').trim();
  return { codes, qtys, small, name, numericOnly: tk.length > 0 && tk.every(t => /^\d+$/.test(t)) };
}

export const normDate = s => { const p = s.split(/[\/.\-]/); let y = p[2]; if (y.length === 2) y = '20' + y; return `${+p[0]}/${+p[1]}/${y}`; };

const H1 = /^\s*\[(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:[AaPp]\.?[Mm]\.?|ص|م)?)\]\s*([^:]{1,40}?):\s?(.*)$/;
const H2 = /^\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:[AaPp]\.?[Mm]\.?|ص|م)?)\s*[-–]\s*([^:]{1,40}?):\s?(.*)$/;
export function splitChat(raw, defs = {}) {
  const msgs = []; let cur = null;
  for (const line of AR(raw).split(/\r?\n/)) {
    const m = line.match(H1) || line.match(H2);
    if (m) { cur = { date: normDate(m[1]), time: m[2].trim(), sender: m[3].trim(), body: [m[4]] }; msgs.push(cur); }
    else { if (!cur) { cur = { date: defs.date || '', time: '', sender: defs.sender || '', body: [] }; msgs.push(cur); } cur.body.push(line); }
  }
  return msgs.map(m => ({ ...m, text: m.body.join('\n') }));
}

/** سبب المراجعة لكل بند */
export function reasons(r) {
  const a = [];
  if (!r.code) a.push('كود ناقص');
  if (!(r.qty > 0)) a.push('كمية ناقصة');
  if (!r.unit) a.push('وحدة ناقصة');
  if (!r.customer) a.push('العميل غير محدد');
  return a.concat(r.flags || []);
}

/**
 * msgs: [{date, time, sender, text, id?}]
 * ctx: سياق كل مرسل (العميل والوجهة الأخيرين) — بيتعدّل في مكانه
 * cat: كتالوج الأكواد {CODE: name} — بيتعلّم أسماء جديدة
 */
export function parseMessages(msgs, { defs = {}, ctx = {}, cat = {} } = {}) {
  const catName = c => (c ? cat[c] || '' : '');
  const learn = (c, n) => { if (c && n && PROD.test(n) && !cat[c]) cat[c] = n; };
  const rows = [], noise = [];
  for (const msg of msgs) {
    const text = AR(msg.text).replace(/<[^>]*(?:omitted|استبعاد|محذوف|حذف)[^>]*>/gi, '').trim();
    if (!text) continue;
    const items = [], loc = {}; let shared = null;
    for (let l of text.split('\n')) {
      l = l.trim(); if (!l) continue;
      for (const re of [SH1, SH2]) { const m = l.match(re); if (m) { shared = { qty: num(m[1]), unit: m[2] ? unitOf(m[2]) : '' }; l = l.replace(m[0], ' ').trim(); } }
      const d = findDest(l); if (d) { loc.dest = d.val; l = l.replace(d.m, ' ').replace(/\s+/g, ' ').trim(); }
      if (!l) continue;
      const e = ext(l);
      if (e.codes.length && !e.qtys.length && e.small.length === 1 && !shared) e.qtys.push({ qty: +e.small[0], unit: '' });
      else if (e.small.length && e.numericOnly && (shared || e.codes.length)) e.small.forEach(c => e.codes.push(c));
      const hasProd = PROD.test(e.name);
      if (e.codes.length) {
        e.codes.forEach((c, i) => {
          const q = e.qtys.length === e.codes.length ? e.qtys[i] : e.qtys[0] || null;
          const nm = (e.codes.length === 1 && hasProd) ? e.name : (catName(c) || (hasProd ? e.name : ''));
          items.push({ code: c, name: nm, qty: q ? q.qty : null, unit: q ? q.unit : '', src: l });
        });
      } else if (e.qtys.length && !hasProd && items.length && items[items.length - 1].qty == null) {
        const it = items[items.length - 1]; it.qty = e.qtys[0].qty; it.unit = e.qtys[0].unit; it.src += ' / ' + l;
      } else if (hasProd && (e.qtys.length || items.length || shared)) {
        items.push({ code: '', name: e.name, qty: e.qtys[0]?.qty ?? null, unit: e.qtys[0]?.unit || '', src: l });
      } else { const c = findCust(l); if (c) loc.cust = c; }
    }
    if (shared) items.forEach(it => { if (it.qty == null) { it.qty = shared.qty; it.unit = shared.unit; } });
    const key = msg.sender || '';
    const sc = ctx[key] || (ctx[key] = {});
    if (loc.cust) { sc.cust = loc.cust; if (!loc.dest) sc.dest = ''; }
    if (loc.dest) sc.dest = loc.dest;
    if (loc.cust || loc.dest) sc.at = Date.now();
    if (!items.length) {
      const one = text.replace(/\s+/g, ' ');
      const why = SHIP_RE.test(one) ? 'شحن ومتابعة' : SHORT_RE.test(one) && one.length < 40 ? 'رد قصير / تأكيد' : loc.cust ? 'بيانات عميل بدون بنود' : 'بدون بنود واضحة';
      noise.push({ msgId: msg.id, date: msg.date, time: msg.time, sender: msg.sender, text, why });
      continue;
    }
    const kind = CHANGE_RE.test(text) && !ADD_RE.test(text) ? 'change' : ADD_RE.test(text) ? 'add' : 'order';
    for (const it of items) {
      learn(it.code, it.name);
      const r = {
        msgId: msg.id, date: msg.date || defs.date || '', sender: msg.sender || defs.sender || '',
        customer: sc.cust || defs.customer || '', dest: sc.dest || defs.dest || '',
        code: it.code, name: it.name || catName(it.code), unit: it.unit, qty: it.qty, src: it.src, kind, flags: [],
      };
      r.why = reasons(r);
      rows.push(r);
    }
  }
  return { rows, noise };
}

export const parseText = (raw, opts = {}) => parseMessages(splitChat(raw, opts.defs), opts);
