'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const SNIP = path.join(__dirname, '..', '..', 'shopify', 'snippets', 'lina-tracking.liquid');

test('snippet has consent bar, events, queue stub, no factory name', () => {
  const s = fs.readFileSync(SNIP, 'utf8');
  for (const t of ['نستخدم بيانات تصفح مجهولة لتحسين التصميمات', 'موافقة', 'لا شكرًا', "'view'", "'add_to_cart'", "'search'", 'linaTrack.q', 'INSIGHTS_URL', 'product.selected_or_first_available_variant.sku', 'search.terms', 'dir="rtl"'])
    assert.ok(s.includes(t), t);
  assert.ok(!/factory|بلدي|balady/i.test(s));
});
test('track.js drains the queue stub and survives blocked storage', () => {
  const t = fs.readFileSync(path.join(__dirname, '..', 'public', 'track.js'), 'utf8');
  assert.ok(t.includes('linaTrack.q'));
  assert.ok(/try\s*{/.test(t));
});
test('consent bar hides via style.display, not the hidden attribute', () => {
  const s = fs.readFileSync(SNIP, 'utf8');
  const div = s.match(/<div id="lina-consent"[^>]*>/)[0];
  assert.ok(!/\shidden[\s>]/.test(div), 'no hidden attribute fighting inline display');
  assert.match(div, /display:none/);
  assert.match(s, /bar\.style\.display = 'flex'/);
  assert.match(s, /bar\.style\.display = 'none'/);
});
