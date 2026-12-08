// تحميل كتالوج البراند (brand/catalog.json) والتأكد إنه سليم قبل أي تصدير.
'use strict';
const fs = require('node:fs');
const { validateAttributes } = require('../taxonomy.js');

const FACTORY_NAME = /بلدي|balady/i;

function loadCatalog(file) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(items)) throw new Error('الكتالوج لازم يكون قائمة');
  const seen = new Set();
  const ready = [], missingPrice = [];
  for (const it of items) {
    const code = it && it.code;
    if (typeof code !== 'string' || !/^LH-\d{3}$/.test(code)) throw new Error(`كود غير صالح: ${code} (لازم LH- و 3 أرقام)`);
    if (seen.has(code)) throw new Error(`${code}: كود مكرر`);
    seen.add(code);
    if (!it.factory_code || !it.name) throw new Error(`${code}: ناقص factory_code أو name`);
    const v = validateAttributes(it.attrs);
    if (!v.ok) throw new Error(`${code}: ${v.errors.join(' | ')}`);
    for (const k of ['name', 'name_en', 'description']) {
      if (FACTORY_NAME.test(it[k] || '')) throw new Error(`${code}: اسم المصنع ظاهر في ${k}`);
    }
    if (typeof it.price === 'number' && it.price > 0) ready.push(it); else missingPrice.push(code);
  }
  return { ready, missingPrice };
}

module.exports = { loadCatalog };
