// قلب البوت: من رسائل الجروب ← بنود ← طلبيات، والأسئلة للمسؤول في الخاص
// مستقل عن واتساب نفسه عشان يتختبر: الإرسال بيتم عن طريق notify() والتسجيل عن طريق orders.createOrder()
import { parseMessages, ext, isUnit, unitOf, AR, num } from './parser.js';

const AD = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmtQty = q => (q == null ? '' : AD(+q));
let seq = 0;
const newId = () => 'WA-' + Date.now().toString(36).toUpperCase() + (++seq).toString(36).toUpperCase();

/** البند ناقصه إيه يمنع تسجيله؟ (الكود الناقص مش مانع لو فيه اسم صنف) */
export function itemProblems(it) {
  const p = [];
  if (!(it.qty > 0)) p.push('الكمية');
  if (!it.unit) p.push('الوحدة');
  if (!it.code && !it.name) p.push('الكود أو اسم الصنف');
  for (const f of it.flags || []) p.push(f);
  return p;
}
export const draftProblems = d => d.items.map((it, i) => ({ i, p: itemProblems(it) })).filter(x => x.p.length);

export class Pipeline {
  constructor({ store, orders, notify, cfg = {}, log = () => {} }) {
    this.store = store; this.d = store.data;
    this.orders = orders; this.notify = notify; this.log = log;
    this.cfg = { remindHours: 3, ctxHours: 12, ...cfg };
  }

  // ---------- من الجروب ----------
  /** msgs: رسائل نصية من مرسل واحد [{id, date, time, sender, text}] */
  async handleGroupText(msgs) {
    this.expireCtx();
    const { rows, noise } = parseMessages(msgs, { ctx: this.d.ctx, cat: this.d.cat });
    for (const n of noise) this.d.noise.push({ ...n, at: Date.now() });
    const res = await this.handleRows(rows, { source: 'text' });
    this.store.save();
    return res;
  }

  /** rows من المحلل أو من قراءة الصور */
  async handleRows(rows, { source = 'text' } = {}) {
    const out = { sent: [], pending: [], notices: [] };
    const change = rows.filter(r => r.kind === 'change');
    if (change.length) {
      const n = { at: Date.now(), sender: change[0].sender, customer: change[0].customer, text: [...new Set(change.map(r => r.src))].join('\n') };
      this.d.notices.push(n); out.notices.push(n);
      await this.say(`✋ رسالة تعديل/إلغاء من ${n.sender}${n.customer ? ' على طلبية ' + n.customer : ''}:\n${n.text}\n\nالبوت ما بيعدّلش طلبيات اتسجلت لوحده — عدّلها في نظام الطلبات.`);
    }
    const groups = new Map();
    for (const r of rows.filter(r => r.kind !== 'change')) {
      const k = [r.sender, r.customer, r.dest, r.kind].join('|');
      if (!groups.has(k)) groups.set(k, { id: newId(), source, sender: r.sender, date: r.date, customer: r.customer, dest: r.dest, kind: r.kind, items: [], msgIds: [], createdAt: Date.now() });
      const g = groups.get(k);
      g.items.push({ code: r.code, name: r.name, qty: r.qty, unit: r.unit, flags: [...(r.flags || [])], src: r.src });
      if (r.msgId && !g.msgIds.includes(r.msgId)) g.msgIds.push(r.msgId);
    }
    for (const d of groups.values()) {
      if (!d.customer || draftProblems(d).length) { await this.ask(d); out.pending.push(d); }
      else out.sent.push(await this.submit(d));
    }
    this.store.save();
    return out;
  }

  async submit(d) {
    try {
      const o = await this.orders.createOrder(d);
      const rec = { id: d.id, code: o.code, orderId: o.id, customer: d.customer, dest: d.dest, sender: d.sender, items: d.items.length, at: Date.now() };
      this.d.sent.push(rec);
      this.d.outbox = this.d.outbox.filter(x => x.id !== d.id);
      this.log(`اتسجلت ${o.code} — ${d.customer} (${d.items.length} بند)`);
      this.store.save();
      return rec;
    } catch (e) {
      this.log('فشل التسجيل في نظام الطلبات: ' + e.message);
      if (!this.d.outbox.some(x => x.id === d.id)) this.d.outbox.push({ ...d, error: e.message, tries: 0 });
      this.store.save();
      return { id: d.id, queued: true, error: e.message };
    }
  }

  async retryOutbox() {
    for (const d of [...this.d.outbox]) {
      d.tries = (d.tries || 0) + 1;
      const r = await this.submit(d);
      if (r.queued) {
        if (d.tries === 10) await this.say(`⚠️ نظام الطلبات مش بيرد بقاله فترة، وفيه ${AD(this.d.outbox.length)} طلبية مستنية تتسجل. آخر خطأ: ${r.error}`);
        break; // السيستم لسه واقع: نجرّب الباقي المرة الجاية
      }
    }
  }

  // ---------- الأسئلة في الخاص ----------
  question(d, { short = false } = {}) {
    const probs = draftProblems(d);
    let next = Math.max(0, ...d.items.map(it => it.qn || 0));
    for (const x of probs) if (!d.items[x.i].qn) d.items[x.i].qn = ++next; // رقم ثابت للبند طول عمر الطلبية
    const lines = [];
    lines.push(`❓ طلبية من ${d.sender || 'الجروب'}${d.source === 'image' ? ' (من صورة)' : ''}`);
    lines.push(`العميل: ${d.customer || '— مش مكتوب —'}${d.dest ? ' | الشحن: ' + d.dest : ''}`);
    probs.forEach(x => {
      const it = d.items[x.i];
      const what = [it.code, it.name].filter(Boolean).join(' ') || it.src;
      const has = it.qty > 0 ? ` (${fmtQty(it.qty)} ${it.unit || ''})`.replace(' )', ')') : '';
      lines.push(`${AD(it.qn)}) ${what}${has} — ناقص: ${x.p.join('، ')}`);
    });
    const ok = d.items.length - probs.length;
    if (ok > 0) lines.push(`(و${AD(ok)} بند تاني كامل)`);
    if (!short) {
      lines.push('');
      lines.push('اعمل «رد» على الرسالة دي واكتب الناقص، كل بند في سطر برقمه. مثال:');
      const ns = probs.map(x => d.items[x.i].qn);
      lines.push(probs.length > 1 ? `${AD(ns[0])}) ٣ ك\n${AD(ns[1])}) دستة` : '٣ كرتونة');
      if (!d.customer) lines.push('العميل: اسم العميل');
      lines.push('أو اكتب «ابعت» تتسجل البنود الكاملة بس، أو «الغي» عشان أشيل الطلبية.');
    }
    return lines.join('\n');
  }

  async ask(d) {
    const m = await this.say(this.question(d));
    d.qIds = [...(d.qIds || []), m?.id].filter(Boolean);
    d.askedAt = Date.now();
    if (!this.d.pending.some(x => x.id === d.id)) this.d.pending.push(d);
    this.store.save();
  }

  async say(text, opts) {
    try { return await this.notify(text, opts); } catch (e) { this.log('تعذّر إرسال رسالة للمسؤول: ' + e.message); return null; }
  }

  /** رد المسؤول في الخاص. quotedId = رقم الرسالة اللي عمل عليها «رد» لو فيه */
  async handleAdmin(text, quotedId) {
    const t = AR(text).trim();
    if (/^(حالة|الحالة|status)$/i.test(t)) return this.say(this.status());
    if (/^(المعلق|معلق|الناقص)$/.test(t)) {
      if (!this.d.pending.length) return this.say('مفيش طلبيات مستنية رد ✅');
      for (const d of this.d.pending) await this.ask(d);
      return null;
    }
    const d = (quotedId && this.d.pending.find(x => (x.qIds || []).includes(quotedId))) || (this.d.pending.length === 1 ? this.d.pending[0] : null) || (!quotedId && this.d.pending[this.d.pending.length - 1]);
    if (!d) return this.say(this.d.pending.length ? 'مش عارف ده رد على أنهي طلبية. اعمل «رد» على رسالة السؤال نفسها.' : 'مفيش طلبيات مستنية رد دلوقتي ✅');

    if (/^(الغي|الغاء|إلغاء|ألغي|كنسل|شيلها)$/.test(t)) {
      this.d.pending = this.d.pending.filter(x => x !== d); this.store.save();
      return this.say(`اتشالت طلبية ${d.customer || d.sender} ومش هتتسجل.`);
    }
    if (/^(ابعت|ابعتها|سجل|سجّل|سجلها)$/.test(t)) {
      if (!d.customer) return this.say('لازم اسم العميل الأول. اكتب: العميل: الاسم');
      const before = d.items.length;
      d.items = d.items.filter(it => !itemProblems(it).length);
      if (!d.items.length) return this.say('مفيش ولا بند كامل في الطلبية دي. كمّل الناقص أو اكتب «الغي».');
      return this.finish(d, before - d.items.length);
    }
    const unknown = this.applyAnswer(d, t);
    if (!d.items.length) {
      this.d.pending = this.d.pending.filter(x => x !== d); this.store.save();
      return this.say('اتشالت كل البنود، فالطلبية اتلغت.');
    }
    if (d.customer && !draftProblems(d).length) return this.finish(d, 0);
    this.store.save();
    const m = await this.say((unknown.length ? `ما فهمتش: ${unknown.join(' | ')}\n\n` : 'تمام، لسه ناقص:\n') + this.question(d, { short: true }));
    if (m?.id) d.qIds.push(m.id);
    this.store.save();
    return m;
  }

  async finish(d, dropped) {
    this.d.pending = this.d.pending.filter(x => x !== d);
    const r = await this.submit(d);
    return this.say(r.queued
      ? `اتسجلت عندي وهتتبعت لنظام الطلبات أول ما يرجع (${r.error}).`
      : `✅ اتسجلت ${r.code} — ${d.customer} (${AD(d.items.length)} بند)${dropped ? `، واتشال ${AD(dropped)} بند ناقص` : ''}.`);
  }

  /** بيطبّق سطور الرد على البنود الناقصة. بيرجع السطور اللي ما اتفهمتش */
  applyAnswer(d, text) {
    const probs = draftProblems(d).map(x => d.items[x.i]);
    const unknown = [], drop = new Set();
    for (const raw of text.split('\n')) {
      const line = raw.trim(); if (!line) continue;
      let m;
      if ((m = line.match(/^(?:اسم\s*)?(?:ال)?عميل\s*[:：\-]?\s*(.+)$/))) { d.customer = m[1].trim(); continue; }
      if ((m = line.match(/^(?:الشحن|شحن|الوجهة)\s*[:：\-]?\s*(.+)$/))) { d.dest = m[1].trim(); continue; }
      let it = null, rest = line;
      if ((m = line.match(/^(\d{1,2})\s*[)\-.:]\s*(.+)$/)) || (probs.length > 1 && (m = line.match(/^(\d{1,2})\s+(.+)$/)))) {
        it = probs.find(x => x.qn === +m[1]) || null; rest = m[2].trim();
      } else if (probs.length === 1) it = probs[0];
      if (!it) { unknown.push(line); continue; }
      if (/^(الغي|الغيه|شيل|شيله|احذف|احذفه|مش مطلوب)$/.test(rest)) { drop.add(it); continue; }
      if (!this.fillItem(it, rest)) unknown.push(line);
    }
    if (drop.size) d.items = d.items.filter(it => !drop.has(it));
    return unknown;
  }

  fillItem(it, rest) {
    let ok = false;
    if (/^\d+(?:[.,]\d+)?$/.test(rest)) { it.qty = num(rest); ok = true; }
    else if (isUnit(rest)) { it.unit = unitOf(rest); ok = true; }
    else {
      const e = ext(rest);
      if (e.qtys.length) { it.qty = e.qtys[0].qty; if (e.qtys[0].unit) it.unit = e.qtys[0].unit; ok = true; }
      else if (e.small.length === 1) { it.qty = +e.small[0]; ok = true; }
      const words = e.name.split(/\s+/).filter(Boolean);
      for (const w of words) if (isUnit(w)) { it.unit = unitOf(w); ok = true; }
      if (e.codes.length && !it.code) { it.code = e.codes[0]; ok = true; if (!it.name && this.d.cat[it.code]) it.name = this.d.cat[it.code]; }
      const nameWords = words.filter(w => !isUnit(w));
      if (!it.name && nameWords.length) { it.name = nameWords.join(' '); ok = true; }
    }
    if (ok) it.flags = []; // المسؤول راجع البند، فشارة «غير واضح» تتشال
    return ok;
  }

  // ---------- الصيانة الدورية ----------
  expireCtx() {
    const lim = Date.now() - this.cfg.ctxHours * 3600e3;
    for (const [k, v] of Object.entries(this.d.ctx)) if (!v.at || v.at < lim) delete this.d.ctx[k];
  }

  async tick(now = Date.now()) {
    await this.retryOutbox();
    for (const d of this.d.pending) {
      if (!d.reminded && now - d.askedAt > this.cfg.remindHours * 3600e3) {
        d.reminded = true;
        const m = await this.say('⏰ تذكير — الطلبية دي لسه مستنية ردك:\n' + this.question(d));
        if (m?.id) d.qIds.push(m.id);
      }
    }
    this.store.save();
  }

  status() {
    const day = new Date(); day.setHours(0, 0, 0, 0);
    const today = this.d.sent.filter(s => s.at >= day.getTime());
    return [
      `📋 النهارده اتسجل ${AD(today.length)} طلبية (${AD(today.reduce((a, s) => a + s.items, 0))} بند).`,
      ...today.slice(-15).map(s => `• ${s.code} — ${s.customer}${s.dest ? ' (' + s.dest + ')' : ''}`),
      `مستني ردك: ${AD(this.d.pending.length)} طلبية.`,
      this.d.outbox.length ? `⚠️ مستني نظام الطلبات يرجع: ${AD(this.d.outbox.length)} طلبية.` : '',
    ].filter(Boolean).join('\n');
  }
}
