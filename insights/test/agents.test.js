'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const AGENTS = ['catalog', 'data-sales', 'trends', 'marketing', 'operations', 'customer-service', 'director'];

test('every department agent exists with approval section and output path', () => {
  for (const a of AGENTS) {
    const f = path.join(ROOT, 'agents', a + '.md');
    assert.ok(fs.existsSync(f), f);
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(s.includes('موافقة'), a + ': approval section');
    assert.ok(s.includes('reports/'), a + ': output path');
  }
  const d = fs.readFileSync(path.join(ROOT, 'agents', 'director.md'), 'utf8');
  for (const h of ['## الصورة العامة', '## الاتجاهات', '## المبيعات والعمليات', '## العملاء', '## التسويق', '## أهم 3 قرارات مطلوبة']) assert.ok(d.includes(h), h);
  assert.ok(fs.existsSync(path.join(ROOT, 'agents', 'README.md')));
});
test('no factory name in agents or brand docs', () => {
  for (const dir of ['agents', 'brand', 'shopify']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) {
      const p = path.join(ROOT, dir, f);
      if (!fs.statSync(p).isFile() || !/\.(md|json|liquid)$/.test(p)) continue;
      const s = fs.readFileSync(p, 'utf8');
      const hit = s.match(/بلدي|balady/i);
      // الاستثناء الوحيد: القاعدة اللي بتمنع ذكر الاسم
      assert.ok(!hit || /ممنوع[^\n]*(بلدي|balady)/i.test(s.slice(Math.max(0, hit.index - 200), hit.index + 20)), p);
    }
  }
});
test('privacy policy names Shopify and Meta and says phone numbers', () => {
  const p = fs.readFileSync(path.join(ROOT, 'brand', 'policies.md'), 'utf8');
  assert.ok(p.includes('Shopify'));
  assert.ok(p.includes('Meta'));
  assert.ok(!p.includes('أي أرقام بتتكتب'));
});
