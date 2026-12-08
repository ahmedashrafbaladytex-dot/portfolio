# Insights Core (طبقة تحليل الذوق) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the brand's own analytics service: product catalog with design attributes, event tracking from the store, Shopify order ingest, trend computation per attribute and price band with confidence, and a weekly Arabic design-brief report.

**Architecture:** A standalone zero-dependency Node service in `insights/` (same pattern as `orders-system/`: `node:http`, `node:sqlite`, `node:test`). Pure modules (`taxonomy`, `trends`, `brief`) are separated from I/O (`db`, `server`, `report` CLI). Deployed later to Railway with a persistent volume; this plan ends with it running locally and tested.

**Tech Stack:** Node.js ≥ 22.13, `node:sqlite`, `node:test`, no npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-08-retail-brand-trends-design.md` (sections 3, 5, 6, 7 — trends agent, 11)

**This is plan 1 of several.** Later plans: (2) Shopify store setup + tracking install + Railway deploy, (3) agents & scheduled reports, (4) customer-service bot, (5) marketing/ops agents.

## Global Constraints

- Node.js `>=22.13`, zero npm dependencies (repo convention from `orders-system/`).
- **Deviation from spec, my call:** spec §4 says PostgreSQL; this plan uses `node:sqlite` on a Railway volume to match the repo's zero-dependency pattern. Swap is isolated to `insights/db.js` if volume grows.
- **Factory code (`factory_code`) must never appear in any public HTTP response or in any report.** (spec §3 ضعف 6, §6)
- **No personal data in events or reports:** events store only an anonymous `session_id`; orders store no name/phone/address. (spec §3 ضعف 9)
- Events are accepted only with `consent: true`; otherwise respond `204` and store nothing.
- Price bands exactly: `'<600'`, `'600-1000'`, `'1000-1500'`, `'>1500'` (EGP; lower bound inclusive, e.g. 600 → `'600-1000'`, 1000 → `'1000-1500'`, 1500 → `'>1500'`).
- Confidence: `high` if views ≥ 1000 **and** purchases ≥ 30; `medium` if views ≥ 300 **and** purchases ≥ 10; else `low`. Constants exported so they can be tuned (spec §13).
- Trends are computed **within each price band**, never across bands (spec §3 ضعف 5).
- Week boundaries use the `Africa/Cairo` calendar date.
- Report language: Arabic (Egyptian), Markdown.

## Review Focus

1. **Shopify retries the same webhook** → order stored once (idempotent on `shopify_id`). Test in Task 4.
2. **Event for a product code that isn't in the catalog** → stored, but ignored by trends, and counted in the report as "أكواد غير معروفة". Tests in Tasks 3 and 5.
3. **Previous period has zero views** (new product/attribute) → growth is `null`, shown as "جديد", never `Infinity`/`NaN`. Test in Task 5.
4. **Oversized or malformed POST body** (>16 KB, bad JSON) → `400`/`413`, server keeps running. Test in Task 3.
5. **A product saved with an attribute value outside the taxonomy** → rejected with `400` naming the field. Tests in Tasks 1 and 2.

---

### Task 1: Taxonomy (قاموس المواصفات)

**Files:**
- Create: `insights/package.json`, `insights/taxonomy.js`
- Test: `insights/test/taxonomy.test.js`

**Interfaces:**
- Produces:
  - `ATTRIBUTES: Record<string, { label: string, values: string[] }>` with keys exactly: `product_type, size, pattern_type, pattern_scale, main_color, color_tone, color_count, material, style`
  - `validateAttributes(attrs: object) -> { ok: boolean, errors: string[] }` — every key required, every value must be in its list; error strings name the key.
  - `priceBand(price: number) -> '<600'|'600-1000'|'1000-1500'|'>1500'`
  - `PRICE_BANDS: string[]` in that order.

Values (Arabic, from spec §6): product_type `['طقم سرير','كوفرتة','لحاف','فوط','أطقم أطفال','مفارش']`; size `['سنجل','دبل','كينج','أطفال']`; pattern_type `['ورد كبير','ورد صغير','هندسي','سادة','مقلم','كاروهات','كرتون','تجريدي','كلاسيك']`; pattern_scale `['كبيرة','متوسطة','صغيرة']`; main_color `['أبيض','بيج','رمادي','كحلي','أزرق','أخضر زيتي','أخضر','وردي','بنفسجي','أصفر','بني','أسود','أحمر']`; color_tone `['هادية','متوسطة','قوية']`; color_count `['لون واحد','لونين','متعدد']`; material `['قطن 100%','قطن مخلوط','ميكروفايبر','ساتان']`; style `['مودرن','كلاسيك','ريفي','أطفال','فندقي']`.

- [ ] **Step 1: Write failing tests** — `package.json` copies `orders-system/package.json` shape (`name: "insights"`, `engines.node >=22.13`, `scripts.test: "node --test test/*.test.js"`, `scripts.start: "node server.js"`).

```js
test('valid attributes pass', () => {
  assert.deepEqual(validateAttributes(SAMPLE), { ok: true, errors: [] });
});
test('unknown value and missing key are named', () => {
  const r = validateAttributes({ ...SAMPLE, pattern_type: 'نمر', style: undefined });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('pattern_type')));
  assert.ok(r.errors.some(e => e.includes('style')));
});
test('price bands', () => {
  assert.equal(priceBand(599), '<600');
  assert.equal(priceBand(600), '600-1000');
  assert.equal(priceBand(1000), '1000-1500');
  assert.equal(priceBand(1500), '>1500');
});
```
(`SAMPLE` = one valid value per key, e.g. `{product_type:'طقم سرير', size:'دبل', pattern_type:'ورد صغير', pattern_scale:'صغيرة', main_color:'بيج', color_tone:'هادية', color_count:'لونين', material:'قطن 100%', style:'مودرن'}` — export it from a `test/fixtures.js` for reuse in later tasks.)

- [ ] **Step 2:** `cd insights && npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement `insights/taxonomy.js` with the interfaces above.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(insights): attribute taxonomy and price bands`.

---

### Task 2: Database + product catalog API

**Files:**
- Create: `insights/db.js`, `insights/server.js`
- Test: `insights/test/products.test.js`

**Interfaces:**
- Consumes: `validateAttributes`, `priceBand` (Task 1).
- Produces:
  - `openDb(file: string) -> DatabaseSync` — creates tables if missing:
    - `products(code TEXT PK, factory_code TEXT NOT NULL, name TEXT NOT NULL, price REAL NOT NULL, attrs TEXT NOT NULL /*JSON*/, created_at TEXT)`
    - `events(id INTEGER PK, type TEXT NOT NULL, product_code TEXT, session_id TEXT NOT NULL, source TEXT, campaign TEXT, query TEXT, day TEXT NOT NULL /*YYYY-MM-DD Cairo*/, ts TEXT NOT NULL)`
    - `orders(id INTEGER PK, shopify_id TEXT UNIQUE NOT NULL, day TEXT NOT NULL, total REAL NOT NULL, payment TEXT NOT NULL /*'cod'|'online'*/, source TEXT)`
    - `order_lines(order_id INTEGER REFERENCES orders(id), product_code TEXT NOT NULL, qty INTEGER NOT NULL, price REAL NOT NULL)`
  - `cairoDay(date: Date) -> 'YYYY-MM-DD'` (exported from `db.js`, uses `Intl.DateTimeFormat('en-CA', {timeZone:'Africa/Cairo'})`).
  - `createServer({ db, adminToken: string, shopifySecret: string, allowedOrigins: string[] }) -> http.Server` (not listening; caller listens).
  - Routes in this task:
    - `POST /api/products` — header `Authorization: Bearer <adminToken>` else `401`; body `{code, factory_code, name, price, attrs}`; invalid attrs → `400 {errors}`; upsert; `201` with public product.
    - `GET /api/products/:code` — public product `{code, name, price, price_band, attrs}`; **no `factory_code`**; unknown → `404`.
  - Body reader shared by all routes: max 16 KB → `413`; bad JSON → `400`.
  - Entry point: when run directly, listen on `PORT` (default 3100) with `DATA_DIR` (default `insights/data`), `ADMIN_TOKEN`, `SHOPIFY_WEBHOOK_SECRET`, `ALLOWED_ORIGINS` (comma-separated) from env.

- [ ] **Step 1: Write failing tests** (server on port 0, temp `DATA_DIR`, same harness style as `orders-system/test/api.test.js`):

```js
test('admin creates product, public read hides factory code', async () => {
  assert.equal((await post('/api/products', P, null)).status, 401);
  assert.equal((await post('/api/products', P, TOKEN)).status, 201);
  const r = await get('/api/products/' + P.code);
  assert.equal(r.data.price_band, '600-1000');
  assert.equal('factory_code' in r.data, false);
  assert.ok(!JSON.stringify(r.data).includes(P.factory_code));
});
test('bad attrs rejected with field name', async () => {
  const r = await post('/api/products', { ...P, attrs: { ...SAMPLE, main_color: 'فوشيا نيون' } }, TOKEN);
  assert.equal(r.status, 400);
  assert.ok(r.data.errors.some(e => e.includes('main_color')));
});
test('oversized and malformed bodies', async () => {
  assert.equal((await rawPost('/api/products', 'x'.repeat(17000), TOKEN)).status, 413);
  assert.equal((await rawPost('/api/products', '{bad', TOKEN)).status, 400);
  assert.equal((await get('/api/products/nope')).status, 404);
});
```
(`P = {code:'BR-001', factory_code:'Modern 5079', name:'طقم ورد هادي', price:850, attrs:SAMPLE}`)

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `db.js` and `server.js` per interfaces.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(insights): db and product catalog api`.

---

### Task 3: Event ingest + tracking snippet

**Files:**
- Modify: `insights/server.js`
- Create: `insights/public/track.js`
- Test: `insights/test/events.test.js`

**Interfaces:**
- Consumes: `createServer`, `cairoDay` (Task 2).
- Produces:
  - `POST /api/events` — body `{consent, type, session_id, product_code?, source?, campaign?, query?}`.
    - `type ∈ ['view','image_click','add_to_cart','search']` else `400`.
    - `consent !== true` → `204`, nothing stored.
    - `session_id` required, ≤ 64 chars. `query` required for `search`, truncated to 100 chars.
    - Unknown `product_code` is **stored** (trends ignore it later).
    - Response `204`. CORS: `Access-Control-Allow-Origin` echoes the request `Origin` only if it is in `allowedOrigins`; `OPTIONS` preflight → `204`.
  - `GET /track.js` serves `public/track.js`. The snippet exposes `window.brandTrack(type, data)`, generates/keeps a random `session_id` in `localStorage`, reads `utm_source`/`utm_campaign` from the URL on first visit, and sends only when `localStorage.consent === 'yes'` via `navigator.sendBeacon` to `<script origin>/api/events`.

- [ ] **Step 1: Write failing tests:**

```js
test('consented events stored, unconsented dropped', async () => {
  assert.equal((await post('/api/events', { consent: true, type: 'view', session_id: 's1', product_code: 'BR-001', source: 'facebook' })).status, 204);
  assert.equal((await post('/api/events', { consent: false, type: 'view', session_id: 's2', product_code: 'BR-001' })).status, 204);
  assert.equal(countEvents(), 1);
});
test('invalid type and missing session rejected', async () => {
  assert.equal((await post('/api/events', { consent: true, type: 'hack', session_id: 's1' })).status, 400);
  assert.equal((await post('/api/events', { consent: true, type: 'view' })).status, 400);
});
test('unknown product code is kept', async () => {
  await post('/api/events', { consent: true, type: 'view', session_id: 's3', product_code: 'ZZ-999' });
  assert.equal(countEvents("product_code='ZZ-999'"), 1);
});
test('CORS only for allowed origin', async () => {
  const ok = await options('/api/events', 'https://shop.example');
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://shop.example');
  const bad = await options('/api/events', 'https://evil.example');
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});
test('track.js served', async () => {
  const r = await get('/track.js');
  assert.match(r.text, /brandTrack/);
});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement route + `public/track.js`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(insights): consent-gated event tracking`.

---

### Task 4: Shopify order webhook

**Files:**
- Modify: `insights/server.js`
- Test: `insights/test/orders.test.js`

**Interfaces:**
- Consumes: `createServer` (Task 2).
- Produces: `POST /webhooks/shopify/orders`
  - Verifies header `X-Shopify-Hmac-Sha256` = base64 HMAC-SHA256 of the **raw** body with `shopifySecret` (`crypto.timingSafeEqual`); mismatch → `401`.
  - Maps Shopify payload: `id → shopify_id`, `created_at → day` (Cairo), `total_price → total`, `payment_gateway_names` containing a name matching `/cash|cod|الدفع عند الاستلام/i` → `'cod'` else `'online'`, `landing_site` `utm_source` param → `source`, `line_items[].sku → product_code`, `.quantity`, `.price`.
  - **Never stores** `customer`, `email`, `phone`, `shipping_address`, `billing_address`.
  - Duplicate `shopify_id` → `200`, no new rows. New → `200`.

- [ ] **Step 1: Write failing tests:**

```js
test('signed order stored once, without personal data', async () => {
  const body = JSON.stringify(ORDER); // includes customer/phone/address fields
  assert.equal((await webhook(body, 'wrong')).status, 401);
  assert.equal((await webhook(body, sign(body))).status, 200);
  assert.equal((await webhook(body, sign(body))).status, 200);
  assert.equal(count('orders'), 1);
  assert.equal(count('order_lines'), 2);
  const row = db.prepare('SELECT * FROM orders').get();
  assert.equal(row.payment, 'cod');
  assert.equal(row.source, 'instagram');
  assert.ok(!JSON.stringify(dumpAll()).includes(ORDER.customer.phone));
});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement the route (read raw body before JSON parse).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(insights): idempotent signed shopify order ingest`.

---

### Task 5: Trend engine

**Files:**
- Create: `insights/trends.js`
- Test: `insights/test/trends.test.js`

**Interfaces:**
- Consumes: `openDb`, `cairoDay` (Task 2), `ATTRIBUTES`, `priceBand`, `PRICE_BANDS` (Task 1).
- Produces:
  - `CONFIDENCE = { high: { views: 1000, purchases: 30 }, medium: { views: 300, purchases: 10 } }`
  - `computeTrends(db, { now: Date, weeks: number }) -> { rows: TrendRow[], combos: TrendRow[], unknownCodes: number, totals: { views, carts, purchases, orders } }`
    - Current window = the `weeks*7` Cairo days ending on `cairoDay(now)`; previous window = the same length immediately before.
    - `TrendRow = { attribute: string, value: string, priceBand: string, cur: {views, carts, purchases}, prev: {views, carts, purchases}, viewGrowth: number|null, cartRate: number, confidence: 'high'|'medium'|'low' }`
    - `views` = `view` events, `carts` = `add_to_cart` events, `purchases` = sum of `order_lines.qty`, all joined to `products` (unknown codes excluded from rows, counted distinct in `unknownCodes`).
    - Price band comes from the product's current price.
    - `viewGrowth = (cur.views - prev.views) / prev.views`, `null` when `prev.views === 0`.
    - `cartRate = cur.carts / cur.views`, `0` when no views.
    - `rows`: one per (attribute, value, priceBand) with `cur.views > 0`, sorted by `viewGrowth` desc (nulls last), then `cur.views` desc.
    - `combos`: same metrics for the combination key `pattern_type + ' • ' + color_tone + ' • ' + main_color` (attribute `'combo'`), same sorting.

- [ ] **Step 1: Write failing tests** using a fixture seeder `seed(db, {product, day, views, carts, qty})` in `test/fixtures.js`:

```js
test('growth within price band, confidence and nulls', () => {
  seed(db, { product: A /*ورد صغير, 850*/, prevViews: 100, curViews: 150, curCarts: 15, curQty: 5 });
  seed(db, { product: B /*هندسي, 1200*/, prevViews: 0, curViews: 40 });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  const flower = t.rows.find(r => r.attribute === 'pattern_type' && r.value === 'ورد صغير');
  assert.equal(flower.priceBand, '600-1000');
  assert.equal(flower.viewGrowth, 0.5);
  assert.equal(flower.cartRate, 0.1);
  assert.equal(flower.cur.purchases, 5);
  assert.equal(flower.confidence, 'low');
  const geo = t.rows.find(r => r.value === 'هندسي');
  assert.equal(geo.viewGrowth, null);
  assert.equal(geo.priceBand, '1000-1500');
});
test('confidence thresholds', () => {
  seed(db, { product: A, curViews: 1000, curQty: 30 });
  assert.equal(computeTrends(db, { now: NOW, weeks: 4 }).rows.find(r => r.value === 'ورد صغير').confidence, 'high');
});
test('unknown codes excluded but counted', () => {
  seedRawEvent(db, { type: 'view', product_code: 'ZZ-999', day: inWindow });
  const t = computeTrends(db, { now: NOW, weeks: 4 });
  assert.equal(t.unknownCodes, 1);
  assert.ok(!t.rows.some(r => r.value === 'ZZ-999'));
});
test('events outside both windows ignored', () => { /* seed 9 weeks ago → totals.views === 0 */ });
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement with SQL aggregation per window, then compute in JS.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(insights): trend engine per attribute and price band`.

---

### Task 6: Design brief report + CLI + trends agent instructions

**Files:**
- Create: `insights/brief.js`, `insights/report.js`, `agents/trends.md`
- Modify: `insights/.gitignore` (ignore `data/`), root `README.md` (one section linking `insights/`)
- Test: `insights/test/brief.test.js`

**Interfaces:**
- Consumes: `computeTrends` result shape (Task 5).
- Produces:
  - `renderReport(trends, { now: Date, weeks: number }) -> string` (Markdown, Arabic). Sections in this order:
    1. `# تقرير الاتجاهات — <YYYY-MM-DD>` + period line.
    2. `## ملخص` — totals; if `unknownCodes > 0` a line `أكواد غير معروفة: N`.
    3. `## الأنماط الصاعدة` — top 5 `combos` with `viewGrowth > 0` or `null`, per price band, each in the brief block format from spec §7: `النمط`, `الفئة السعرية`, `الدليل` (views growth %, cart rate %, purchases), `الثقة` (`عالية`/`متوسطة`/`ضعيفة`), `أقرب موديلات ناجحة` (top 2 brand codes by purchases in that combo — **brand codes only**). `viewGrowth === null` renders as `جديد`.
    4. `## الأنماط النازلة` — bottom 5 `rows` with `viewGrowth < 0`.
    5. `## ملاحظة الثقة` — fixed text: low-confidence trends are signals for concept testing, not production decisions.
  - For (3) `brief.js` needs product codes per combo: `renderReport` takes an optional third arg `topCodes(comboKey, priceBand) -> string[]`; `report.js` supplies it from the DB.
  - CLI: `node insights/report.js [--weeks 4] [--out reports/trends]` → writes `<out>/<YYYY-MM-DD>.md`, prints the path. Uses `DATA_DIR`.
  - `agents/trends.md`: instructions for the weekly trends agent (spec §7 row 3): run the CLI, read the report, add a short Arabic interpretation on top, never act on `ضعيفة` alone, never include factory codes, commit to `reports/trends/`.

- [ ] **Step 1: Write failing tests:**

```js
test('report sections, new marker, no factory code', () => {
  const md = renderReport(FIXTURE_TRENDS, { now: NOW, weeks: 4 }, () => ['BR-001', 'BR-007']);
  for (const h of ['## ملخص', '## الأنماط الصاعدة', '## الأنماط النازلة', '## ملاحظة الثقة']) assert.ok(md.includes(h));
  assert.ok(md.indexOf('## الأنماط الصاعدة') < md.indexOf('## الأنماط النازلة'));
  assert.ok(md.includes('جديد'));
  assert.ok(md.includes('BR-001'));
  assert.ok(!md.includes('Modern 5079'));
  assert.ok(!/NaN|Infinity|undefined/.test(md));
});
test('empty data still renders', () => {
  const md = renderReport({ rows: [], combos: [], unknownCodes: 0, totals: { views: 0, carts: 0, purchases: 0, orders: 0 } }, { now: NOW, weeks: 4 }, () => []);
  assert.ok(md.includes('لا توجد بيانات كافية'));
});
test('cli writes dated file', () => { /* spawn node report.js with temp DATA_DIR and --out tmp; assert file exists and starts with '# تقرير الاتجاهات' */ });
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `brief.js`, `report.js`, write `agents/trends.md`, `.gitignore`, README section (how to run `npm start`, env vars table like `orders-system/README.md`, how to run the report).
- [ ] **Step 4:** `npm test` → all PASS; `cd .. && node insights/report.js --out /tmp/x` prints a path.
- [ ] **Step 5:** Commit `feat(insights): weekly arabic design-brief report and trends agent`.
