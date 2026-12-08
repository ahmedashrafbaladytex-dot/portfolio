// سيرفر طبقة تحليل الذوق — Lina Home. بدون أي مكتبات خارجية (Node.js 22.13+).
'use strict';
const http = require('node:http');
const path = require('node:path');
const { openDb } = require('./db.js');
const { validateAttributes, priceBand } = require('./taxonomy.js');

const MAX_BODY = 16 * 1024;

class HttpError extends Error { constructor(status, body) { super(String(status)); this.status = status; this.body = body; } }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0; let tooBig = false;
    req.on('data', c => { size += c.length; if (size > MAX_BODY) tooBig = true; else chunks.push(c); });
    req.on('end', () => tooBig ? reject(new HttpError(413, { error: 'الطلب كبير جدًا' })) : resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function parseJson(buf) {
  try { return JSON.parse(buf.toString('utf8') || 'null'); } catch { throw new HttpError(400, { error: 'JSON غير صالح' }); }
}
function send(res, status, body, headers = {}) {
  if (body === undefined) { res.writeHead(status, headers); return res.end(); }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
}

// المنتج زي ما بيظهر للعامة: من غير كود المصنع أبدًا.
function publicProduct(row) {
  return { code: row.code, name: row.name, price: row.price, price_band: priceBand(row.price), attrs: JSON.parse(row.attrs) };
}

function createServer({ db, adminToken, shopifySecret, allowedOrigins = [] }) {
  const isAdmin = req => !!adminToken && req.headers.authorization === 'Bearer ' + adminToken;

  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;

    if (req.method === 'POST' && p === '/api/products') {
      if (!isAdmin(req)) throw new HttpError(401, { error: 'غير مصرح' });
      const b = parseJson(await readBody(req)) || {};
      const errors = [];
      if (typeof b.code !== 'string' || !b.code.trim()) errors.push('code: مطلوب');
      if (typeof b.factory_code !== 'string' || !b.factory_code.trim()) errors.push('factory_code: مطلوب');
      if (typeof b.name !== 'string' || !b.name.trim()) errors.push('name: مطلوب');
      if (typeof b.price !== 'number' || !(b.price > 0)) errors.push('price: لازم رقم أكبر من صفر');
      errors.push(...validateAttributes(b.attrs).errors);
      if (errors.length) throw new HttpError(400, { errors });
      db.prepare(`INSERT INTO products (code, factory_code, name, price, attrs) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET factory_code=excluded.factory_code, name=excluded.name, price=excluded.price, attrs=excluded.attrs`)
        .run(b.code.trim(), b.factory_code.trim(), b.name.trim(), b.price, JSON.stringify(b.attrs));
      return send(res, 201, publicProduct(db.prepare('SELECT * FROM products WHERE code = ?').get(b.code.trim())));
    }

    const m = p.match(/^\/api\/products\/([^/]+)$/);
    if (req.method === 'GET' && m) {
      const row = db.prepare('SELECT * FROM products WHERE code = ?').get(decodeURIComponent(m[1]));
      if (!row) throw new HttpError(404, { error: 'المنتج غير موجود' });
      return send(res, 200, publicProduct(row));
    }

    throw new HttpError(404, { error: 'غير موجود' });
  }

  return http.createServer((req, res) => {
    handle(req, res).catch(err => {
      if (err instanceof HttpError) return send(res, err.status, err.body);
      console.error(err);
      send(res, 500, { error: 'خطأ في السيرفر' });
    });
  });
}

module.exports = { createServer };

if (require.main === module) {
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
  const PORT = Number(process.env.PORT) || 3100;
  if (!process.env.ADMIN_TOKEN) console.warn('تحذير: ADMIN_TOKEN مش متحدد، إضافة المنتجات مقفولة.');
  const server = createServer({
    db: openDb(path.join(DATA_DIR, 'insights.db')),
    adminToken: process.env.ADMIN_TOKEN || '',
    shopifySecret: process.env.SHOPIFY_WEBHOOK_SECRET || '',
    allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  });
  server.listen(PORT, () => console.log(`Lina Home insights شغال على http://localhost:${PORT}`));
}
