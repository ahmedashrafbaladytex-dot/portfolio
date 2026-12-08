// تحميل كتالوج البراند (brand/catalog.json) والتأكد إنه سليم قبل أي تصدير.
'use strict';
const fs = require('node:fs');
const { validateAttributes } = require('../taxonomy.js');

const FACTORY_NAME = /بلدي|balady/i;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// ماركات المصنع = أول كلمة في كل كود مصنع في الكتالوج (Modern, COT-LINE, Lava, Episson…) — ممنوع تظهر ككلمة مستقلة.
function factoryBrands(items) {
  const words = [...new Set(items.map(i => String(i && i.factory_code || '').trim().split(/\s+/)[0]).filter(w => w.length >= 3))];
  return words.map(w => new RegExp(`(^|[^A-Za-z0-9])${esc(w)}([^A-Za-z0-9]|$)`, 'i'));
}

function loadCatalog(file) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(items)) throw new Error('الكتالوج لازم يكون قائمة');
  const seen = new Set();
  const ready = [], missingPrice = [], awaitingReview = [];
  const brands = factoryBrands(items);
  for (const it of items) {
    const code = it && it.code;
    if (typeof code !== 'string' || !/^LH-\d{3}$/.test(code)) throw new Error(`كود غير صالح: ${code} (لازم LH- و 3 أرقام)`);
    if (seen.has(code)) throw new Error(`${code}: كود مكرر`);
    seen.add(code);
    if (!it.factory_code || !it.name) throw new Error(`${code}: ناقص factory_code أو name`);
    const v = validateAttributes(it.attrs);
    if (!v.ok) throw new Error(`${code}: ${v.errors.join(' | ')}`);
    for (const k of ['name', 'name_en', 'description']) {
      if (FACTORY_NAME.test(it[k] || '') || brands.some(re => re.test(it[k] || ''))) throw new Error(`${code}: اسم المصنع أو ماركة من ماركاته ظاهرة في ${k}`);
    }
    if (!(typeof it.price === 'number' && it.price > 0)) missingPrice.push(code);
    else if (it.review !== false) awaitingReview.push(code); // لازم إنسان يراجع المواصفات قدام الصور ويحط review: false
    else ready.push(it);
  }
  return { ready, missingPrice, awaitingReview };
}

module.exports = { loadCatalog };
