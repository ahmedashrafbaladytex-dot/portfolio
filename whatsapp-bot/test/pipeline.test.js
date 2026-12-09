import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pipeline } from '../src/pipeline.js';
import { OrdersClient } from '../src/orders-client.js';
import { Store } from '../src/store.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3900 + Math.floor(Math.random() * 90);
let srv, dir;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ord-'));
  srv = spawn(process.execPath, [path.join(process.env.ORDERS_DIR || path.join(here, '../../orders-system'), 'server.js')], { env: { ...process.env, PORT: String(PORT), DATA_DIR: dir, APP_PASSWORD: 'sekret' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/meta`); return; } catch { await new Promise(r => setTimeout(r, 100)); } }
});
after(() => { srv?.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

function setup(opts = {}) {
  const said = [];
  let n = 0;
  const orders = opts.orders || new OrdersClient({ baseUrl: `http://127.0.0.1:${PORT}`, password: 'sekret', dueDays: 7 });
  const p = new Pipeline({ store: new Store(null), orders, notify: async t => { said.push(t); return { id: 'Q' + ++n }; } });
  return { p, said, orders };
}
const msg = (sender, text, id) => ({ id: id || Math.random().toString(36), sender, date: '9/12/2026', time: '10:00', text });

test('طلبية كاملة بتتسجل في نظام الطلبات من غير أي سؤال', async () => {
  const { p, said, orders } = setup();
  const r = await p.handleGroupText([msg('أبو كريم', 'طلبية الحاج محمود السيد - شحن طنطا'), msg('أبو كريم', '1205 1206\n١ ك فالصنف')]);
  assert.equal(r.sent.length, 1); assert.equal(said.length, 0);
  const o = await orders.req('GET', '/api/orders/' + r.sent[0].orderId);
  assert.equal(o.customer_name, 'الحاج محمود السيد');
  assert.equal(o.items.length, 2);
  assert.deepEqual(o.items.map(i => [i.product, i.quantity, i.unit]), [['1205', 1, 'كرتونة'], ['1206', 1, 'كرتونة']]);
  assert.match(o.notes, /الشحن: طنطا/);
  assert.equal(o.order_date, '2026-12-09'); assert.equal(o.due_date, '2026-12-16');
  if ('review_note' in o) assert.match(o.review_note, /عميل جديد اتضاف من الواتساب/); // نسخة Railway
});

test('نفس العميل ما بيتكررش ونفس المسودة ما بتتسجلش مرتين', async () => {
  const { p, orders } = setup();
  const r = await p.handleGroupText([msg('سامي', 'العميل: الحاج محمود السيد\nبرانس أطفال كود 740 ٢ دستة')]);
  const custs = await orders.req('GET', '/api/customers?search=' + encodeURIComponent('محمود'));
  assert.equal(custs.length, 1);
  const d = { ...p.d.sent.at(-1) };
  const again = await orders.createOrder({ id: r.sent[0].id, items: [] });
  assert.equal(again.id, d.orderId);
});

test('البند الناقص بيتسأل عليه في الخاص، والرد بيكمّله ويسجّله', async () => {
  const { p, said, orders } = setup();
  const r = await p.handleGroupText([msg('منى', 'العميل: معرض النور\nالشحن على الإسكندرية\nكود 330 ملاية سرير ٤ طقم\n1208 ٣\nفوطة حمام كود H123')]);
  assert.equal(r.sent.length, 0); assert.equal(r.pending.length, 1);
  assert.match(said[0], /١\) 1208.*ناقص: الوحدة/);
  assert.match(said[0], /٢\) H123 فوطة حمام — ناقص: الكمية، الوحدة/);
  await p.handleAdmin('١) كرتونة', 'Q1');
  assert.match(said.at(-1), /لسه ناقص/);
  assert.equal(p.d.pending.length, 1);
  await p.handleAdmin('٢) ٢ دستة', said.length === 2 ? 'Q2' : 'Q1');
  assert.match(said.at(-1), /✅ اتسجلت ORD-2026-\d{4} — معرض النور \(٣ بند\)/);
  assert.equal(p.d.pending.length, 0);
  const o = await orders.req('GET', '/api/orders/' + p.d.sent.at(-1).orderId);
  assert.deepEqual(o.items.map(i => [i.product, i.quantity, i.unit]), [['330 — ملاية سرير', 4, 'طقم'], ['1208', 3, 'كرتونة'], ['H123 — فوطة حمام', 2, 'دستة']]);
});

test('العميل الناقص بيتسأل عليه، و«ابعت» بتسجّل الكامل بس', async () => {
  const { p, said } = setup();
  await p.handleGroupText([msg('حد جديد', '1205 ٢ ك\n1211')]);
  assert.match(said[0], /العميل: — مش مكتوب —/);
  await p.handleAdmin('ابعت');
  assert.match(said.at(-1), /لازم اسم العميل/);
  await p.handleAdmin('العميل: مفروشات الأمل', 'Q1');
  await p.handleAdmin('ابعت');
  assert.match(said.at(-1), /✅ اتسجلت .* — مفروشات الأمل \(١ بند\)، واتشال ١ بند ناقص/);
});

test('«الغي» بتشيل الطلبية، ورسالة الإلغاء في الجروب بتتبعت تنبيه بس', async () => {
  const { p, said } = setup();
  await p.handleGroupText([msg('منى', 'العميل: س\nفوطة كود 9')]);
  await p.handleAdmin('الغي');
  assert.equal(p.d.pending.length, 0);
  const r = await p.handleGroupText([msg('منى', 'الغي كود 5079 من طلبية النور')]);
  assert.equal(r.notices.length, 1); assert.equal(r.pending.length, 0);
  assert.match(said.at(-1), /ما بيعدّلش طلبيات اتسجلت/);
});

test('لو نظام الطلبات واقع الطلبية بتستنى وتتبعت بعدين', async () => {
  let down = true;
  const real = new OrdersClient({ baseUrl: `http://127.0.0.1:${PORT}`, password: 'sekret' });
  const orders = { createOrder: d => (down ? Promise.reject(new Error('ECONNREFUSED')) : real.createOrder(d)) };
  const { p } = setup({ orders });
  const r = await p.handleGroupText([msg('أبو كريم', 'العميل: معرض الحرية\n520 ٢ ك')]);
  assert.equal(r.sent[0].queued, true); assert.equal(p.d.outbox.length, 1);
  down = false; await p.tick();
  assert.equal(p.d.outbox.length, 0); assert.match(p.d.sent.at(-1).code, /^ORD-/);
});

test('تذكير بعد مدة لو المسؤول ما ردش', async () => {
  const { p, said } = setup();
  await p.handleGroupText([msg('منى', 'العميل: س\n1208 ٣')]);
  await p.tick(Date.now() + 4 * 3600e3);
  assert.match(said.at(-1), /⏰ تذكير/);
  await p.tick(Date.now() + 8 * 3600e3);
  assert.equal(said.filter(s => s.includes('تذكير')).length, 1);
});
