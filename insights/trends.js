// محرك الاتجاهات: بيحسب أداء كل مواصفة (وكل تركيبة نقشة • درجة • لون) جوه كل فئة سعرية،
// ويقارن الفترة الحالية بالفترة اللي قبلها، ويحط درجة ثقة.
'use strict';
const { cairoDay } = require('./db.js');
const { ATTRIBUTES, priceBand } = require('./taxonomy.js');

// حدود الثقة — تتضبط على البيانات الحقيقية.
const CONFIDENCE = { high: { views: 1000, purchases: 30 }, medium: { views: 300, purchases: 10 } };

const comboKey = attrs => `${attrs.pattern_type} • ${attrs.color_tone} • ${attrs.main_color}`;

function shiftDay(day, delta) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function confidenceOf(cur) {
  for (const level of ['high', 'medium']) {
    const t = CONFIDENCE[level];
    if (cur.views >= t.views && cur.purchases >= t.purchases) return level;
  }
  return 'low';
}

// إحصائيات كل كود منتج في فترة: { code: { views, carts, purchases } }
function windowStats(db, from, to) {
  const stats = {};
  const get = code => (stats[code] ||= { views: 0, carts: 0, purchases: 0 });
  for (const r of db.prepare(`SELECT product_code code, type, COUNT(*) n FROM events
      WHERE day BETWEEN ? AND ? AND product_code IS NOT NULL AND type IN ('view','add_to_cart') GROUP BY product_code, type`).all(from, to)) {
    get(r.code)[r.type === 'view' ? 'views' : 'carts'] += r.n;
  }
  for (const r of db.prepare(`SELECT l.product_code code, SUM(l.qty) n FROM order_lines l JOIN orders o ON o.id = l.order_id
      WHERE o.day BETWEEN ? AND ? AND o.status = 'active' GROUP BY l.product_code`).all(from, to)) {
    get(r.code).purchases += r.n;
  }
  return stats;
}

function sortRows(rows) {
  return rows.sort((a, b) => {
    if (a.viewGrowth === null && b.viewGrowth !== null) return 1;
    if (b.viewGrowth === null && a.viewGrowth !== null) return -1;
    if (a.viewGrowth !== b.viewGrowth) return b.viewGrowth - a.viewGrowth;
    return b.cur.views - a.cur.views;
  });
}

function computeTrends(db, { now, weeks }) {
  const days = weeks * 7;
  const end = cairoDay(now);
  const start = shiftDay(end, -(days - 1));
  const prevEnd = shiftDay(start, -1);
  const prevStart = shiftDay(prevEnd, -(days - 1));

  const products = {};
  for (const p of db.prepare('SELECT code, price, attrs FROM products').all()) products[p.code] = { price: p.price, attrs: JSON.parse(p.attrs) };

  const cur = windowStats(db, start, end);
  const prev = windowStats(db, prevStart, prevEnd);

  const unknownCodes = Object.keys(cur).filter(c => !products[c]).length;
  const totals = { views: 0, carts: 0, purchases: 0, orders: db.prepare("SELECT COUNT(*) n FROM orders WHERE day BETWEEN ? AND ? AND status = 'active'").get(start, end).n };
  for (const s of Object.values(cur)) { totals.views += s.views; totals.carts += s.carts; totals.purchases += s.purchases; }

  const groups = new Map();
  const add = (attribute, value, band, c, p) => {
    const key = `${attribute}|${value}|${band}`;
    let g = groups.get(key);
    if (!g) groups.set(key, g = { attribute, value, priceBand: band, cur: { views: 0, carts: 0, purchases: 0 }, prev: { views: 0, carts: 0, purchases: 0 } });
    for (const k of ['views', 'carts', 'purchases']) { g.cur[k] += c[k]; g.prev[k] += p[k]; }
  };
  const zero = { views: 0, carts: 0, purchases: 0 };
  for (const [code, prod] of Object.entries(products)) {
    const c = cur[code] || zero, p = prev[code] || zero;
    if (c === zero && p === zero) continue;
    const band = priceBand(prod.price);
    for (const attr of Object.keys(ATTRIBUTES)) add(attr, prod.attrs[attr], band, c, p);
    add('combo', comboKey(prod.attrs), band, c, p);
  }

  const finish = g => ({
    ...g,
    viewGrowth: g.prev.views === 0 ? null : (g.cur.views - g.prev.views) / g.prev.views,
    cartRate: g.cur.views === 0 ? 0 : g.cur.carts / g.cur.views,
    // الثقة على حجم البيانات في الفترتين، عشان النزول الحقيقي ميتحسبش ضعيف لمجرد إن الأرقام قلت
    confidence: confidenceOf({ views: Math.max(g.cur.views, g.prev.views), purchases: Math.max(g.cur.purchases, g.prev.purchases) })
  });
  const all = [...groups.values()].filter(g => g.cur.views > 0 || g.prev.views > 0).map(finish);
  return {
    period: { start, end, prevStart, prevEnd },
    rows: sortRows(all.filter(r => r.attribute !== 'combo')),
    combos: sortRows(all.filter(r => r.attribute === 'combo')),
    unknownCodes,
    totals
  };
}

module.exports = { computeTrends, comboKey, CONFIDENCE, shiftDay };
