// سيرفر طبقة تحليل الذوق — Lina Home. بدون أي مكتبات خارجية (Node.js 22.13+).
'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb, cairoDay } = require('./db.js');
const { validateAttributes, priceBand } = require('./taxonomy.js');

const MAX_BODY = 16 * 1024;
const MAX_WEBHOOK_BODY = 1024 * 1024; // أوردرات Shopify الحقيقية ممكن تعدّي 16KB
const EVENT_TYPES = ['view', 'image_click', 'add_to_cart', 'search'];
const TRACK_JS = path.join(__dirname, 'public', 'track.js');
// الإيميلات وأي رقم طويل (6 أرقام أو أكتر، عربي أو فارسي أو إنجليزي، حتى لو بينهم مسافات أو . - / _ أو أقواس) بيتشالوا: غالبًا بيانات شخصية.
const redactQuery = q => q
  .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[إيميل]')
  .replace(/\(?[0-9٠-٩۰-۹](?:[\s\-./_()]*[0-9٠-٩۰-۹]){5,}\)?/g, '[رقم]');
const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

class HttpError extends Error { constructor(status, body) { super(String(status)); this.status = status; this.body = body; } }

function readBody(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0; let tooBig = false;
    req.on('data', c => { size += c.length; if (size > max) tooBig = true; else chunks.push(c); });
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

  function verifyShopify(raw, header) {
    if (!shopifySecret || typeof header !== 'string' || !header) return false;
    const expected = crypto.createHmac('sha256', shopifySecret).update(raw).digest();
    const given = Buffer.from(header, 'base64');
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
  }

  // بنحفظ أرقام الأوردر بس. اسم الزبونة وتليفونها وعنوانها مش بيتسجلوا أبدًا.
  function saveShopifyOrder(o) {
    const lines = o && Array.isArray(o.line_items) ? o.line_items : null;
    const created = o && new Date(o.created_at);
    if (!o || o.id == null || !lines || !lines.length || !created || isNaN(created)) throw new HttpError(400, { error: 'أوردر ناقص' });
    const shopifyId = String(o.id);
    const status = o.cancelled_at ? 'cancelled' : 'active';
    if (db.prepare('SELECT 1 FROM orders WHERE shopify_id = ?').get(shopifyId)) {
      // نفس الأوردر اتبعت تاني (إعادة إرسال، أو تحديث، أو إلغاء): بنحدّث الحالة بس
      if (status === 'cancelled') db.prepare("UPDATE orders SET status = 'cancelled' WHERE shopify_id = ?").run(shopifyId);
      return;
    }
    const gateways = Array.isArray(o.payment_gateway_names) ? o.payment_gateway_names.join(' ') : '';
    const payment = /cash|cod|الدفع عند الاستلام/i.test(gateways) ? 'cod' : 'online';
    let source = null;
    try { source = str(new URL(o.landing_site || '/', 'http://x').searchParams.get('utm_source'), 64); } catch {}
    db.exec('BEGIN');
    try {
      const { lastInsertRowid } = db.prepare('INSERT INTO orders (shopify_id, day, total, payment, source, status) VALUES (?, ?, ?, ?, ?, ?)')
        .run(shopifyId, cairoDay(created), Number(o.total_price) || 0, payment, source, status);
      const ins = db.prepare('INSERT INTO order_lines (order_id, product_code, qty, price) VALUES (?, ?, ?, ?)');
      for (const l of lines) ins.run(lastInsertRowid, String(l.sku || ''), Number(l.quantity) || 0, Number(l.price) || 0);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  const corsHeaders = req => {
    const o = req.headers.origin;
    return o && allowedOrigins.includes(o)
      ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
      : {};
  };

  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;

    if (p === '/health' && req.method === 'GET') return send(res, 200, { ok: true });

    if (p === '/track.js' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
      return res.end(fs.readFileSync(TRACK_JS));
    }

    if (p === '/api/events') {
      const cors = corsHeaders(req);
      if (req.method === 'OPTIONS') return send(res, 204, undefined, cors);
      if (req.method !== 'POST') throw new HttpError(405, { error: 'POST فقط' });
      if (allowedOrigins.length && !allowedOrigins.includes(req.headers.origin)) throw new HttpError(403, { error: 'مصدر غير مسموح' });
      const b = parseJson(await readBody(req)) || {};
      if (b.consent !== true) return send(res, 204, undefined, cors); // من غير موافقة: مفيش تسجيل
      if (!EVENT_TYPES.includes(b.type)) throw new HttpError(400, { error: 'type غير معروف' });
      if (typeof b.session_id !== 'string' || !b.session_id || b.session_id.length > 64) throw new HttpError(400, { error: 'session_id مطلوب (64 حرف بحد أقصى)' });
      const query = typeof b.query === 'string' ? str(redactQuery(b.query), 100) : null;
      if (b.type === 'search' && !query) throw new HttpError(400, { error: 'query مطلوب للبحث' });
      const now = new Date();
      db.prepare('INSERT INTO events (type, product_code, session_id, source, campaign, query, day, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(b.type, str(b.product_code, 64), b.session_id, str(b.source, 64), str(b.campaign, 100), query, cairoDay(now), now.toISOString());
      return send(res, 204, undefined, cors);
    }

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

    if (req.method === 'POST' && p === '/webhooks/shopify/orders') {
      const raw = await readBody(req, MAX_WEBHOOK_BODY);
      if (!verifyShopify(raw, req.headers['x-shopify-hmac-sha256'])) throw new HttpError(401, { error: 'توقيع غير صالح' });
      saveShopifyOrder(parseJson(raw));
      return send(res, 200, { ok: true });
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

module.exports = { createServer, redactQuery };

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
