'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { validateAttributes, priceBand, ATTRIBUTES, PRICE_BANDS } = require('../taxonomy.js');
const { SAMPLE } = require('./fixtures.js');

test('valid attributes pass', () => {
  assert.deepEqual(validateAttributes(SAMPLE), { ok: true, errors: [] });
});
test('unknown value and missing key are named', () => {
  const r = validateAttributes({ ...SAMPLE, pattern_type: 'نمر', style: undefined });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('pattern_type')));
  assert.ok(r.errors.some(e => e.includes('style')));
});
test('non-object attrs rejected', () => {
  assert.equal(validateAttributes(null).ok, false);
});
test('price bands', () => {
  assert.equal(priceBand(599), '<600');
  assert.equal(priceBand(600), '600-1000');
  assert.equal(priceBand(1000), '1000-1500');
  assert.equal(priceBand(1500), '>1500');
  assert.deepEqual(PRICE_BANDS, ['<600', '600-1000', '1000-1500', '>1500']);
});
test('attribute keys', () => {
  assert.deepEqual(Object.keys(ATTRIBUTES), ['product_type', 'size', 'pattern_type', 'pattern_scale', 'main_color', 'color_tone', 'color_count', 'material', 'style']);
});
