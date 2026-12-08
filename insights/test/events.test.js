'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { startServer, ORIGIN } = require('./helpers.js');

let s;
const count = (where = '1=1') => s.db.prepare(`SELECT COUNT(*) n FROM events WHERE ${where}`).get().n;
const ev = body => s.req('/api/events', { method: 'POST', body, headers: { Origin: ORIGIN } });
test.before(async () => { s = await startServer(); });
test.after(() => s.close());

test('consented events stored, unconsented dropped', async () => {
  assert.equal((await ev({ consent: true, type: 'view', session_id: 's1', product_code: 'LH-001', source: 'facebook', campaign: 'winter' })).status, 204);
  assert.equal((await ev({ consent: false, type: 'view', session_id: 's2', product_code: 'LH-001' })).status, 204);
  assert.equal(count(), 1);
  const row = s.db.prepare('SELECT * FROM events').get();
  assert.equal(row.source, 'facebook');
  assert.match(row.day, /^\d{4}-\d{2}-\d{2}$/);
});
test('invalid type and missing session rejected', async () => {
  assert.equal((await ev({ consent: true, type: 'hack', session_id: 's1' })).status, 400);
  assert.equal((await ev({ consent: true, type: 'view' })).status, 400);
  assert.equal((await ev({ consent: true, type: 'view', session_id: 'x'.repeat(65) })).status, 400);
  assert.equal((await ev({ consent: true, type: 'search', session_id: 's1' })).status, 400, 'search needs query');
});
test('search query truncated to 100 chars', async () => {
  await ev({ consent: true, type: 'search', session_id: 's4', query: 'ورد'.repeat(60) });
  assert.equal(s.db.prepare("SELECT query FROM events WHERE type='search'").get().query.length, 100);
});
test('unknown product code is kept', async () => {
  await ev({ consent: true, type: 'view', session_id: 's3', product_code: 'ZZ-999' });
  assert.equal(count("product_code='ZZ-999'"), 1);
});
test('CORS only for allowed origin', async () => {
  const ok = await s.req('/api/events', { method: 'OPTIONS', headers: { Origin: ORIGIN } });
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  const bad = await s.req('/api/events', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  const post = await s.req('/api/events', { method: 'POST', body: { consent: true, type: 'view', session_id: 's5' }, headers: { Origin: ORIGIN } });
  assert.equal(post.headers.get('access-control-allow-origin'), ORIGIN);
});
test('track.js served', async () => {
  const r = await s.req('/track.js');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /javascript/);
  assert.match(r.text, /linaTrack/);
});
