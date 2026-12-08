// قاعدة بيانات طبقة التحليل (SQLite المدمجة في Node.js 22.13+).
'use strict';
process.removeAllListeners('warning');
process.on('warning', w => { if (w.name !== 'ExperimentalWarning') console.warn(w); });
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS products (
  code TEXT PRIMARY KEY,
  factory_code TEXT NOT NULL,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  attrs TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  product_code TEXT,
  session_id TEXT NOT NULL,
  source TEXT,
  campaign TEXT,
  query TEXT,
  day TEXT NOT NULL,
  ts TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_day ON events(day, type);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shopify_id TEXT UNIQUE NOT NULL,
  day TEXT NOT NULL,
  total REAL NOT NULL,
  payment TEXT NOT NULL,
  source TEXT
);
CREATE TABLE IF NOT EXISTS order_lines (
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_code TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price REAL NOT NULL
);
`);
  const cols = db.prepare('PRAGMA table_info(orders)').all().map(c => c.name);
  if (!cols.includes('status')) db.exec("ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  return db;
}

const cairoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
function cairoDay(date) { return cairoFmt.format(date); }

module.exports = { openDb, cairoDay };
