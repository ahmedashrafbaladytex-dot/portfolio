#!/usr/bin/env node
// تقرير الاتجاهات الأسبوعي:  node insights/report.js [--weeks 4] [--out reports/trends]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { openDb, cairoDay } = require('./db.js');
const { computeTrends, comboKey } = require('./trends.js');
const { renderReport } = require('./brief.js');
const { priceBand } = require('./taxonomy.js');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const weeks = Math.max(1, Number(arg('weeks', 4)) || 4);
const outDir = path.resolve(arg('out', path.join(__dirname, '..', 'reports', 'trends')));
const db = openDb(path.join(process.env.DATA_DIR || path.join(__dirname, 'data'), 'insights.db'));
const now = new Date();
const trends = computeTrends(db, { now, weeks });

// أكواد البراند الأكتر مبيعًا (وبعدين مشاهدة) جوه نفس التركيبة والفئة السعرية.
const { start, end } = trends.period;
const sales = Object.fromEntries(db.prepare(`SELECT l.product_code c, SUM(l.qty) n FROM order_lines l JOIN orders o ON o.id = l.order_id
  WHERE o.day BETWEEN ? AND ? AND o.status = 'active' GROUP BY l.product_code`).all(start, end).map(r => [r.c, r.n]));
const views = Object.fromEntries(db.prepare(`SELECT product_code c, COUNT(*) n FROM events WHERE type = 'view' AND day BETWEEN ? AND ? GROUP BY product_code`)
  .all(start, end).map(r => [r.c, r.n]));
const products = db.prepare('SELECT code, price, attrs FROM products').all().map(p => ({ ...p, attrs: JSON.parse(p.attrs) }));
const topCodes = (combo, band) => products
  .filter(p => comboKey(p.attrs) === combo && priceBand(p.price) === band && ((sales[p.code] || 0) > 0 || (views[p.code] || 0) > 0))
  .sort((a, b) => (sales[b.code] || 0) - (sales[a.code] || 0) || (views[b.code] || 0) - (views[a.code] || 0))
  .map(p => p.code);

fs.mkdirSync(outDir, { recursive: true });
const file = path.join(outDir, cairoDay(now) + '.md');
fs.writeFileSync(file, renderReport(trends, { now, weeks }, topCodes));
console.log(file);
