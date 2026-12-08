#!/usr/bin/env node
// بيرفع منتجات الكتالوج (اللي ليها سعر) لسيرفر التحليل بمواصفاتها.
//   INSIGHTS_URL=https://... ADMIN_TOKEN=... node insights/tools/sync-products.js [brand/catalog.json]
'use strict';
const path = require('node:path');
const { loadCatalog } = require('./catalog.js');

async function syncProducts(items, baseUrl, token) {
  const ok = [], failed = [];
  for (const it of items) {
    const r = await fetch(baseUrl.replace(/\/$/, '') + '/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ code: it.code, factory_code: it.factory_code, name: it.name, price: it.price, attrs: it.attrs })
    });
    (r.status === 201 ? ok : failed).push(r.status === 201 ? it.code : `${it.code} (${r.status})`);
  }
  return { ok, failed };
}

module.exports = { syncProducts };

if (require.main === module) {
  const { INSIGHTS_URL, ADMIN_TOKEN } = process.env;
  if (!INSIGHTS_URL || !ADMIN_TOKEN) { console.error('لازم INSIGHTS_URL و ADMIN_TOKEN'); process.exit(1); }
  const src = process.argv[2] || path.join(__dirname, '..', '..', 'brand', 'catalog.json');
  const { ready, missingPrice, awaitingReview } = loadCatalog(src);
  syncProducts(ready, INSIGHTS_URL, ADMIN_TOKEN).then(r => {
    console.log(`اترفع: ${r.ok.join(', ') || '—'}`);
    if (r.failed.length) console.log(`فشل: ${r.failed.join(', ')}`);
    if (awaitingReview.length) console.log(`مستني مراجعة: ${awaitingReview.join(', ')}`);
    if (missingPrice.length) console.log(`من غير سعر: ${missingPrice.join(', ')}`);
    process.exit(r.failed.length ? 1 : 0);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
