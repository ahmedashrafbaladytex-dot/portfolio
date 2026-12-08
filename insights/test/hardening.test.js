'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { startServer, SECRET, ORIGIN } = require('./helpers.js');
const { redactQuery } = require('../server.js');
const { computeTrends } = require('../trends.js');
const { addProduct, addEvents, A } = require('./fixtures.js');

let s;
test.before(async () => { s = await startServer(); });
test.after(() => s.close());
const sign = body => crypto.createHmac('sha256', SECRET).update(body, 'utf8').digest('base64');
const webhook = raw => s.req('/webhooks/shopify/orders', { method: 'POST', raw, headers: { 'X-Shopify-Hmac-Sha256': sign(raw) } });

test('events from foreign or missing origin rejected when allow-list set', async () => {
  const body = { consent: true, type: 'view', session_id: 'h1' };
  assert.equal((await s.req('/api/events', { method: 'POST', body, headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await s.req('/api/events', { method: 'POST', body })).status, 403);
  assert.equal(s.db.prepare("SELECT COUNT(*) n FROM events WHERE session_id='h1'").get().n, 0);
  assert.equal((await s.req('/api/events', { method: 'POST', body, headers: { Origin: ORIGIN } })).status, 204);
});

test('phone numbers redacted from search', async () => {
  assert.equal(redactQuery('ملاية 01001112233'), 'ملاية [رقم]');
  assert.equal(redactQuery('٠١٠٠ ١١١ ٢٢٣٣'), '[رقم]');
  assert.equal(redactQuery('مقاس 220 × 240'), 'مقاس 220 × 240');
  await s.req('/api/events', { method: 'POST', body: { consent: true, type: 'search', session_id: 'h2', query: 'عايزة ده 0100-111-2233' }, headers: { Origin: ORIGIN } });
  assert.equal(s.db.prepare("SELECT query FROM events WHERE session_id='h2'").get().query, 'عايزة ده [رقم]');
});

test('cancelled resend marks order cancelled and removes purchases from trends', async () => {
  addProduct(s.db, A);
  const now = new Date();
  addEvents(s.db, { code: A.code, type: 'view', day: require('../db.js').cairoDay(now), n: 3 });
  const order = { id: 777, created_at: now.toISOString(), total_price: '850', payment_gateway_names: ['Paymob'], line_items: [{ sku: A.code, quantity: 2, price: '850' }] };
  await webhook(JSON.stringify(order));
  const purchases = () => computeTrends(s.db, { now, weeks: 4 }).rows.find(r => r.attribute === 'pattern_type').cur.purchases;
  assert.equal(purchases(), 2);
  assert.equal((await webhook(JSON.stringify({ ...order, cancelled_at: now.toISOString() }))).status, 200);
  assert.equal(s.db.prepare("SELECT status FROM orders WHERE shopify_id='777'").get().status, 'cancelled');
  assert.equal(purchases(), 0);
  assert.equal(computeTrends(s.db, { now, weeks: 4 }).totals.orders, 0);
});

test('health', async () => {
  const r = await s.req('/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.data, { ok: true });
});
test('redaction covers dots, slashes, underscores, persian digits and emails', () => {
  for (const q of ['010.0111.2233', '010/0111/2233', '010_0111_2233', '(010) 0111 2233', '۰۱۰۰۱۱۱۲۲۳۳'])
    assert.equal(redactQuery('رقمي ' + q), 'رقمي [رقم]', q);
  assert.equal(redactQuery('mona.ali@gmail.com ملاية'), '[إيميل] ملاية');
  assert.equal(redactQuery('مقاس 220 × 240'), 'مقاس 220 × 240');
});
