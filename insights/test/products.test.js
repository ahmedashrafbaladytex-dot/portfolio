'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { startServer, TOKEN } = require('./helpers.js');
const { SAMPLE } = require('./fixtures.js');
const { cairoDay } = require('../db.js');

const P = { code: 'LH-001', factory_code: 'Modern 5079', name: 'طقم ورد هادي', price: 850, attrs: SAMPLE };
let s;
test.before(async () => { s = await startServer(); });
test.after(() => s.close());

test('admin creates product, public read hides factory code', async () => {
  assert.equal((await s.req('/api/products', { method: 'POST', body: P })).status, 401);
  assert.equal((await s.req('/api/products', { method: 'POST', body: P, token: 'wrong' })).status, 401);
  const c = await s.req('/api/products', { method: 'POST', body: P, token: TOKEN });
  assert.equal(c.status, 201);
  assert.equal('factory_code' in c.data, false);
  const r = await s.req('/api/products/' + P.code);
  assert.equal(r.status, 200);
  assert.equal(r.data.price_band, '600-1000');
  assert.deepEqual(r.data.attrs, SAMPLE);
  assert.equal('factory_code' in r.data, false);
  assert.ok(!r.text.includes(P.factory_code));
});
test('upsert updates price', async () => {
  await s.req('/api/products', { method: 'POST', body: { ...P, price: 1200 }, token: TOKEN });
  assert.equal((await s.req('/api/products/' + P.code)).data.price_band, '1000-1500');
});
test('bad attrs rejected with field name', async () => {
  const r = await s.req('/api/products', { method: 'POST', body: { ...P, attrs: { ...SAMPLE, main_color: 'فوشيا نيون' } }, token: TOKEN });
  assert.equal(r.status, 400);
  assert.ok(r.data.errors.some(e => e.includes('main_color')));
});
test('missing fields rejected', async () => {
  const r = await s.req('/api/products', { method: 'POST', body: { code: 'LH-002', attrs: SAMPLE }, token: TOKEN });
  assert.equal(r.status, 400);
});
test('oversized and malformed bodies', async () => {
  assert.equal((await s.req('/api/products', { method: 'POST', raw: 'x'.repeat(17000), token: TOKEN })).status, 413);
  assert.equal((await s.req('/api/products', { method: 'POST', raw: '{bad', token: TOKEN })).status, 400);
  assert.equal((await s.req('/api/products/nope')).status, 404);
  assert.equal((await s.req('/api/products/' + P.code)).status, 200, 'server still alive');
});
test('cairoDay uses Cairo calendar', () => {
  assert.equal(cairoDay(new Date('2026-12-07T23:30:00Z')), '2026-12-08');
});
test('inherited object keys like constructor are rejected (no factory code leak)', async () => {
  const r = await s.req('/api/products', { method: 'POST', body: { ...P, code: 'LH-009', attrs: { ...SAMPLE, constructor: 'F-1' } }, token: TOKEN });
  assert.equal(r.status, 400);
  assert.ok(r.data.errors.some(e => e.includes('constructor')));
});
