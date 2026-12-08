'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderReport } = require('../brief.js');
const { computeTrends } = require('../trends.js');
const { openDb } = require('../db.js');
const { NOW, A, B, seed } = require('./fixtures.js');

function fixtureTrends() {
  const db = openDb(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'brief-')), 'x.db'));
  seed(db, { product: A, prevViews: 100, curViews: 150, curCarts: 15, curQty: 5 });
  seed(db, { product: B, prevViews: 0, curViews: 40 });
  seed(db, { product: { ...B, code: 'LH-003', factory_code: 'Lava 24', price: 500, attrs: { ...A.attrs, pattern_type: 'مقلم' } }, prevViews: 90, curViews: 30 });
  return computeTrends(db, { now: NOW, weeks: 4 });
}

test('report sections, new marker, no factory code', () => {
  const md = renderReport(fixtureTrends(), { now: NOW, weeks: 4 }, () => ['LH-001', 'LH-007']);
  assert.ok(md.startsWith('# تقرير الاتجاهات — 2026-12-08'));
  const heads = ['## ملخص', '## الأنماط الصاعدة', '## الأنماط النازلة', '## ملاحظة الثقة'];
  heads.forEach(h => assert.ok(md.includes(h), h));
  heads.reduce((prev, h) => { assert.ok(md.indexOf(h) > prev, h + ' order'); return md.indexOf(h); }, -1);
  assert.ok(md.includes('جديد'));
  assert.ok(md.includes('+50%'));
  assert.ok(md.includes('LH-001'));
  assert.ok(md.includes('ضعيفة'));
  const falling = md.slice(md.indexOf('## الأنماط النازلة'));
  assert.ok(falling.includes('مقلم'));
  assert.ok(!/Modern 5079|COT-LINE|Lava 24/.test(md));
  assert.ok(!/NaN|Infinity|undefined|null/.test(md));
});
test('unknown codes line shown only when present', () => {
  const t = fixtureTrends();
  assert.ok(!renderReport(t, { now: NOW, weeks: 4 }, () => []).includes('أكواد غير معروفة'));
  assert.ok(renderReport({ ...t, unknownCodes: 3 }, { now: NOW, weeks: 4 }, () => []).includes('أكواد غير معروفة: 3'));
});
test('empty data still renders', () => {
  const md = renderReport({ rows: [], combos: [], unknownCodes: 0, totals: { views: 0, carts: 0, purchases: 0, orders: 0 } }, { now: NOW, weeks: 4 }, () => []);
  assert.ok(md.includes('لا توجد بيانات كافية'));
  assert.ok(!/NaN|undefined/.test(md));
});
test('cli writes dated file', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-data-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-out-'));
  seed(openDb(path.join(dataDir, 'insights.db')), { product: A, curViews: 10 });
  const printed = execFileSync(process.execPath, [path.join(__dirname, '..', 'report.js'), '--weeks', '4', '--out', out], { env: { ...process.env, DATA_DIR: dataDir } }).toString().trim();
  assert.ok(fs.existsSync(printed), printed);
  assert.match(path.basename(printed), /^\d{4}-\d{2}-\d{2}\.md$/);
  assert.ok(fs.readFileSync(printed, 'utf8').startsWith('# تقرير الاتجاهات'));
});
test('falling list puts confident declines before tiny-sample ones', () => {
  const rows = [
    { attribute: 'style', value: 'ريفي', priceBand: '<600', cur: { views: 0, carts: 0, purchases: 0 }, prev: { views: 1, carts: 0, purchases: 0 }, viewGrowth: -1, cartRate: 0, confidence: 'low' },
    { attribute: 'style', value: 'فندقي', priceBand: '<600', cur: { views: 900, carts: 0, purchases: 25 }, prev: { views: 2000, carts: 0, purchases: 60 }, viewGrowth: -0.55, cartRate: 0, confidence: 'high' }
  ];
  const md = renderReport({ rows, combos: [], unknownCodes: 0, totals: { views: 900, carts: 0, purchases: 25, orders: 1 } }, { now: NOW, weeks: 4 }, () => []);
  assert.ok(md.indexOf('فندقي') < md.indexOf('ريفي'));
});
test('cli lists only models with sales or views as successful', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-data-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-out-'));
  const db = openDb(path.join(dataDir, 'insights.db'));
  seed(db, { product: A, curViews: 10 });
  seed(db, { product: { ...A, code: 'LH-050', factory_code: 'X' } });
  const now = new Date();
  // أحداث بتاريخ النهارده عشان الـ CLI بيستخدم الوقت الحقيقي
  const { cairoDay } = require('../db.js');
  db.prepare("UPDATE events SET day = ?").run(cairoDay(now));
  const file = execFileSync(process.execPath, [path.join(__dirname, '..', 'report.js'), '--out', out], { env: { ...process.env, DATA_DIR: dataDir } }).toString().trim();
  const md = fs.readFileSync(file, 'utf8');
  assert.ok(md.includes('[LH-001]'));
  assert.ok(!md.includes('LH-050'));
});
