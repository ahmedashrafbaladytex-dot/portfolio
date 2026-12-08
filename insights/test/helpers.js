'use strict';
// يشغّل سيرفر اختبار على بورت عشوائي بقاعدة بيانات مؤقتة.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../db.js');
const { createServer } = require('../server.js');

const TOKEN = 'test-admin-token';
const SECRET = 'test-shopify-secret';
const ORIGIN = 'https://shop.example';

async function startServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'insights-test-'));
  const db = openDb(path.join(dir, 'insights.db'));
  const server = createServer({ db, adminToken: TOKEN, shopifySecret: SECRET, allowedOrigins: [ORIGIN] });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (p, { method = 'GET', body, raw, token, headers = {} } = {}) => {
    const h = { ...headers };
    if (token) h.Authorization = 'Bearer ' + token;
    if (body !== undefined || raw !== undefined) h['Content-Type'] = 'application/json';
    const r = await fetch(base + p, { method, headers: h, body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let data; try { data = JSON.parse(text); } catch { data = undefined; }
    return { status: r.status, data, text, headers: r.headers };
  };
  return { db, server, base, req, close: () => new Promise(r => server.close(r)) };
}

module.exports = { startServer, TOKEN, SECRET, ORIGIN };
