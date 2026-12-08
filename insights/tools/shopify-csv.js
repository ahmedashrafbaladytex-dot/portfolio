#!/usr/bin/env node
// بيطلّع ملف استيراد منتجات Shopify من كتالوج البراند — من غير كود المصنع.
//   node insights/tools/shopify-csv.js [brand/catalog.json] [shopify-products.csv]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { loadCatalog } = require('./catalog.js');
const { ATTRIBUTES } = require('../taxonomy.js');

const HEADERS = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags', 'Published', 'Variant SKU', 'Variant Price', 'Variant Inventory Policy', 'Status'];
const cell = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const html = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

function toShopifyCsv(items) {
  const rows = [HEADERS];
  for (const it of items) {
    rows.push([
      it.code.toLowerCase(), it.name, html(it.description), 'Lina Home', 'Home & Garden > Linens & Bedding',
      it.attrs.product_type, Object.keys(ATTRIBUTES).map(k => it.attrs[k]).join(', '), 'FALSE',
      it.code, it.price, 'deny', 'draft'
    ]);
  }
  return rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

module.exports = { toShopifyCsv };

if (require.main === module) {
  const root = path.join(__dirname, '..', '..');
  const src = process.argv[2] || path.join(root, 'brand', 'catalog.json');
  const out = process.argv[3] || path.join(root, 'brand', 'shopify-products.csv');
  try {
    const { ready, missingPrice, awaitingReview } = loadCatalog(src);
    fs.writeFileSync(out, toShopifyCsv(ready));
    console.log(`اتكتب ${ready.length} منتج في ${out}`);
    if (awaitingReview.length) console.log(`منتجات مستنية مراجعة المواصفات (review: false): ${awaitingReview.join(', ')}`);
    if (missingPrice.length) console.log(`منتجات من غير سعر (اتسابت): ${missingPrice.join(', ')}`);
  } catch (e) {
    console.error('خطأ في الكتالوج: ' + e.message);
    process.exit(1);
  }
}
