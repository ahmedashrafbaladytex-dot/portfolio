'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../db.js');
const { computeTrends, comboKey, CONFIDENCE } = require('../trends.js');
const { NOW, A, B, CUR_DAY, OLD_DAY, seed, addEvents, addOrder } = require('./fixtures.js');

const freshDb = () => openDb(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'trends-')), 'x.db'));
const find = (t, value, attribute = 'pattern_type') => t.rows.find(r => r.attribute === attribute && r.value === value);

test('growth within price band, cart rate, purchases, nulls', () => {
  const db = freshDb();
  seed(db, { product: A, prevViews: 100, curViews: 150, curCarts: 15, curQty: 5 });
  seed(db, { product: B, prevViews: 0, curViews: 40 });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  const flower = find(t, 'ورد صغير');
  assert.equal(flower.priceBand, '600-1000');
  assert.equal(flower.viewGrowth, 0.5);
  assert.equal(flower.cartRate, 0.1);
  assert.equal(flower.cur.purchases, 5);
  assert.equal(flower.prev.views, 100);
  assert.equal(flower.confidence, 'low');
  const geo = find(t, 'هندسي');
  assert.equal(geo.viewGrowth, null);
  assert.equal(geo.priceBand, '1000-1500');
  assert.equal(t.rows.indexOf(flower) < t.rows.indexOf(geo), true, 'null growth sorted last');
  assert.equal(t.totals.views, 190);
  assert.equal(t.totals.orders, 1);
});

test('same attribute value in two bands stays separate', () => {
  const db = freshDb();
  seed(db, { product: A, curViews: 10 });
  seed(db, { product: { ...B, attrs: A.attrs }, curViews: 20 });
  const bands = computeTrends(db, { now: NOW, weeks: 4 }).rows.filter(r => r.attribute === 'pattern_type' && r.value === 'ورد صغير').map(r => r.priceBand).sort();
  assert.deepEqual(bands, ['1000-1500', '600-1000']);
});

test('confidence thresholds', () => {
  assert.deepEqual(CONFIDENCE, { high: { views: 1000, purchases: 30 }, medium: { views: 300, purchases: 10 } });
  let db = freshDb();
  seed(db, { product: A, curViews: 1000, curQty: 30 });
  assert.equal(find(computeTrends(db, { now: NOW, weeks: 4 }), 'ورد صغير').confidence, 'high');
  db = freshDb();
  seed(db, { product: A, curViews: 300, curQty: 10 });
  assert.equal(find(computeTrends(db, { now: NOW, weeks: 4 }), 'ورد صغير').confidence, 'medium');
  db = freshDb();
  seed(db, { product: A, curViews: 5000, curQty: 9 });
  assert.equal(find(computeTrends(db, { now: NOW, weeks: 4 }), 'ورد صغير').confidence, 'low');
});

test('combos use pattern • tone • color', () => {
  const db = freshDb();
  seed(db, { product: A, curViews: 10 });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  assert.equal(comboKey(A.attrs), 'ورد صغير • هادية • بيج');
  assert.equal(t.combos[0].attribute, 'combo');
  assert.equal(t.combos[0].value, 'ورد صغير • هادية • بيج');
});

test('unknown codes excluded but counted', () => {
  const db = freshDb();
  seed(db, { product: A, curViews: 3 });
  addEvents(db, { code: 'ZZ-999', type: 'view', day: CUR_DAY, n: 2 });
  addOrder(db, { code: 'ZZ-888', day: CUR_DAY, qty: 1 });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  assert.equal(t.unknownCodes, 2);
  assert.ok(!t.rows.some(r => JSON.stringify(r).includes('ZZ-')));
});

test('events outside both windows ignored; empty db works', () => {
  const db = freshDb();
  assert.deepEqual(computeTrends(db, { now: NOW, weeks: 4 }).rows, []);
  seed(db, { product: A });
  addEvents(db, { code: A.code, type: 'view', day: OLD_DAY, n: 50 });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  assert.equal(t.totals.views, 0);
  assert.deepEqual(t.rows, []);
});

test('pattern that dropped to zero views is reported as declining', () => {
  const db = freshDb();
  seed(db, { product: A, prevViews: 80, curViews: 0 });
  seed(db, { product: B, curViews: 5 });
  const r = find(computeTrends(db, { now: NOW, weeks: 4 }), 'ورد صغير');
  assert.ok(r, 'row exists');
  assert.equal(r.viewGrowth, -1);
});

test('a big real decline is not marked weak just because current volume fell', () => {
  const db = freshDb();
  seed(db, { product: A, prevViews: 2000, curViews: 900 });
  addOrder(db, { code: A.code, day: '2026-10-20', qty: 60 });
  addOrder(db, { code: A.code, day: CUR_DAY, qty: 25 });
  const r = find(computeTrends(db, { now: NOW, weeks: 4 }), 'ورد صغير');
  assert.equal(r.viewGrowth, -0.55);
  assert.equal(r.confidence, 'high');
});
