'use strict';
const SAMPLE = {
  product_type: 'طقم سرير', size: 'دبل', pattern_type: 'ورد صغير', pattern_scale: 'صغيرة',
  main_color: 'بيج', color_tone: 'هادية', color_count: 'لونين', material: 'قطن 100%', style: 'مودرن'
};
module.exports = { SAMPLE };

// بيانات تجريبية لمحرك الاتجاهات. النافذة الحالية (4 أسابيع حتى NOW): 2026-11-11 .. 2026-12-08
const NOW = new Date('2026-12-08T10:00:00Z');
const CUR_DAY = '2026-11-20';
const PREV_DAY = '2026-10-20';
const OLD_DAY = '2026-09-01';
const A = { code: 'LH-001', factory_code: 'Modern 5079', name: 'ورد هادي', price: 850, attrs: SAMPLE };
const B = { code: 'LH-002', factory_code: 'COT-LINE 7029', name: 'هندسي', price: 1200, attrs: { ...SAMPLE, pattern_type: 'هندسي', main_color: 'رمادي' } };

function addProduct(db, p) {
  db.prepare('INSERT OR REPLACE INTO products (code, factory_code, name, price, attrs) VALUES (?, ?, ?, ?, ?)')
    .run(p.code, p.factory_code, p.name, p.price, JSON.stringify(p.attrs));
}
function addEvents(db, { code, type, day, n }) {
  const ins = db.prepare("INSERT INTO events (type, product_code, session_id, day, ts) VALUES (?, ?, 's', ?, '')");
  for (let i = 0; i < n; i++) ins.run(type, code, day);
}
let orderSeq = 0;
function addOrder(db, { code, day, qty, price = 850 }) {
  const { lastInsertRowid } = db.prepare("INSERT INTO orders (shopify_id, day, total, payment) VALUES (?, ?, ?, 'cod')").run('o' + (++orderSeq), day, qty * price);
  db.prepare('INSERT INTO order_lines (order_id, product_code, qty, price) VALUES (?, ?, ?, ?)').run(lastInsertRowid, code, qty, price);
}
function seed(db, { product, prevViews = 0, curViews = 0, curCarts = 0, curQty = 0 }) {
  addProduct(db, product);
  addEvents(db, { code: product.code, type: 'view', day: PREV_DAY, n: prevViews });
  addEvents(db, { code: product.code, type: 'view', day: CUR_DAY, n: curViews });
  addEvents(db, { code: product.code, type: 'add_to_cart', day: CUR_DAY, n: curCarts });
  if (curQty) addOrder(db, { code: product.code, day: CUR_DAY, qty: curQty, price: product.price });
}

module.exports.NOW = NOW;
Object.assign(module.exports, { CUR_DAY, PREV_DAY, OLD_DAY, A, B, addProduct, addEvents, addOrder, seed });
