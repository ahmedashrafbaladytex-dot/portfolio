'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { startServer, SECRET } = require('./helpers.js');

const ORDER = {
  id: 5501234567, created_at: '2026-12-07T23:30:00+00:00', total_price: '1700.00',
  payment_gateway_names: ['Cash on Delivery (COD)'],
  landing_site: '/products/lh-001?utm_source=instagram&utm_campaign=winter',
  customer: { first_name: 'منى', email: 'mona@example.com', phone: '+201001112233' },
  shipping_address: { address1: '12 شارع النصر', phone: '+201001112233' },
  billing_address: { address1: '12 شارع النصر' },
  line_items: [{ sku: 'LH-001', quantity: 1, price: '850.00' }, { sku: 'LH-007', quantity: 1, price: '850.00' }]
};
const sign = body => crypto.createHmac('sha256', SECRET).update(body, 'utf8').digest('base64');
let s;
const webhook = (raw, hmac) => s.req('/webhooks/shopify/orders', { method: 'POST', raw, headers: { 'X-Shopify-Hmac-Sha256': hmac } });
const count = t => s.db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
test.before(async () => { s = await startServer(); });
test.after(() => s.close());

test('signed order stored once, without personal data', async () => {
  const body = JSON.stringify(ORDER);
  assert.equal((await webhook(body, 'wrong')).status, 401);
  assert.equal((await webhook(body, '')).status, 401);
  assert.equal((await webhook(body, sign(body))).status, 200);
  assert.equal((await webhook(body, sign(body))).status, 200);
  assert.equal(count('orders'), 1);
  assert.equal(count('order_lines'), 2);
  const row = s.db.prepare('SELECT * FROM orders').get();
  assert.equal(row.shopify_id, '5501234567');
  assert.equal(row.payment, 'cod');
  assert.equal(row.source, 'instagram');
  assert.equal(row.total, 1700);
  assert.equal(row.day, '2026-12-08', 'Cairo day');
  const dump = JSON.stringify([s.db.prepare('SELECT * FROM orders').all(), s.db.prepare('SELECT * FROM order_lines').all()]);
  for (const pii of ['+201001112233', 'mona@example.com', 'منى', 'النصر']) assert.ok(!dump.includes(pii), pii);
});
test('online payment and missing utm', async () => {
  const body = JSON.stringify({ ...ORDER, id: 2, payment_gateway_names: ['Paymob'], landing_site: '/' });
  assert.equal((await webhook(body, sign(body))).status, 200);
  const row = s.db.prepare("SELECT * FROM orders WHERE shopify_id='2'").get();
  assert.equal(row.payment, 'online');
  assert.equal(row.source, null);
});
test('signed but malformed order rejected', async () => {
  const body = JSON.stringify({ id: 3 });
  assert.equal((await webhook(body, sign(body))).status, 400);
});

test('large realistic shopify payload (~100 KB) accepted', async () => {
  const big = { ...ORDER, id: 99, line_items: Array.from({ length: 40 }, (_, i) => ({ sku: 'LH-001', quantity: 1, price: '850.00', properties: [], tax_lines: [], price_set: { shop_money: { amount: '850.00', currency_code: 'EGP' } }, title: 'طقم ورد هادي '.repeat(80) + i })) };
  const body = JSON.stringify(big);
  assert.ok(Buffer.byteLength(body) > 50000);
  assert.equal((await webhook(body, sign(body))).status, 200);
});
