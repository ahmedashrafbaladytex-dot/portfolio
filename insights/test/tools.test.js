'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadCatalog } = require('../tools/catalog.js');
const { toShopifyCsv } = require('../tools/shopify-csv.js');
const { startServer, TOKEN } = require('./helpers.js');
const { SAMPLE } = require('./fixtures.js');

const REAL = path.join(__dirname, '..', '..', 'brand', 'catalog.json');
const item = (o = {}) => ({ code: 'LH-001', factory_code: 'Modern 5079', name: 'طقم', name_en: 'Set', description: 'وصف', price: 900, attrs: SAMPLE, review: false, ...o });
const write = items => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cat-')), 'c.json'); fs.writeFileSync(f, JSON.stringify(items)); return f; };

test('real brand catalog loads', () => {
  const c = loadCatalog(REAL);
  assert.equal(c.ready.length + c.missingPrice.length, 6);
});
test('missing price goes to missingPrice', () => {
  const c = loadCatalog(write([item(), item({ code: 'LH-002', price: null })]));
  assert.deepEqual(c.ready.map(i => i.code), ['LH-001']);
  assert.deepEqual(c.missingPrice, ['LH-002']);
});
test('invalid entries throw naming the code', () => {
  assert.throws(() => loadCatalog(write([item({ attrs: { ...SAMPLE, main_color: 'x' } })])), /LH-001/);
  assert.throws(() => loadCatalog(write([item(), item()])), /LH-001.*مكرر|مكرر.*LH-001/);
  assert.throws(() => loadCatalog(write([item({ code: 'BR-1' })])), /BR-1/);
  assert.throws(() => loadCatalog(write([item({ description: 'من مصنع بلدي تكس' })])), /LH-001/);
  assert.throws(() => loadCatalog(write([item({ name_en: 'by BALADY' })])), /LH-001/);
});
test('csv quoting and no factory code', () => {
  const csv = toShopifyCsv([item({ name: 'طقم "فاخر", كبير', description: 'سطر 1\nسطر 2' })]);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], 'Handle,Title,Body (HTML),Vendor,Product Category,Type,Tags,Published,Variant SKU,Variant Price,Variant Inventory Policy,Status');
  assert.ok(csv.includes('"طقم ""فاخر"", كبير"'));
  assert.ok(csv.includes('Lina Home'));
  assert.ok(csv.includes(',LH-001,900,'));
  assert.ok(csv.includes(',draft'));
  assert.ok(csv.includes('<br>'), 'newline in description becomes <br>');
  assert.ok(!csv.includes('Modern 5079'));
});
test('csv cli skips unpriced and reports them', () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'csv-')), 'p.csv');
  const msg = execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'shopify-csv.js'), REAL, out]).toString();
  assert.ok(fs.existsSync(out));
  assert.match(msg, /LH-101/);
  assert.ok(!fs.readFileSync(out, 'utf8').includes('Episson'));
});
test('sync posts ready products', async () => {
  const s = await startServer();
  try {
    const { syncProducts } = require('../tools/sync-products.js');
    const r = await syncProducts([item(), item({ code: 'LH-002' })], s.base, TOKEN);
    assert.deepEqual(r, { ok: ['LH-001', 'LH-002'], failed: [] });
    assert.equal((await s.req('/api/products/LH-002')).status, 200);
  } finally { await s.close(); }
});
test('factory brand names from any factory code are rejected as whole words', () => {
  const cat = [item(), item({ code: 'LH-002', factory_code: 'Lava 24' })];
  assert.throws(() => loadCatalog(write([cat[0], { ...cat[1], description: 'قطن Lava الأصلي' }])), /LH-002/);
  assert.throws(() => loadCatalog(write([{ ...cat[0], name_en: 'Episson-like' }, { ...cat[1], factory_code: 'Episson H123' }])), /LH-001/);
  assert.throws(() => loadCatalog(write([{ ...cat[0], description: 'تابعونا @baladytextile' }])), /LH-001/);
  assert.doesNotThrow(() => loadCatalog(write([{ ...cat[0], description: 'ستايل مودرن هادي' }])));
});
test('items not reviewed are held back even with a price', () => {
  const c = loadCatalog(write([item({ review: false }), item({ code: 'LH-002', review: true }), item({ code: 'LH-003' , review: undefined })]));
  assert.deepEqual(c.ready.map(i => i.code), ['LH-001']);
  assert.deepEqual(c.awaitingReview, ['LH-002', 'LH-003']);
});
