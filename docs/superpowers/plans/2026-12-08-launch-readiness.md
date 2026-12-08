# Lina Home Launch Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything that can be built before the owner opens the Shopify, Paymob and Meta accounts. Once those accounts exist, launch is just connecting them.

**Architecture:** Extends `insights/` (plan 1). Adds a brand catalog file plus tools that turn it into a Shopify import CSV and an insights sync. Adds a Shopify theme snippet (consent banner + tracking), deploy config, all agent instruction files, and the brand kit.

**Tech Stack:** Node.js ≥ 22.13, zero deps, `node:test`; Shopify Liquid for the theme snippet; Markdown for docs.

**Spec:** `docs/superpowers/specs/2026-12-08-retail-brand-trends-design.md`. Follow-ups come from plan 1's final-review rulings.

**Decision authority:** The owner said: «عايزك تاخد قرارت الإنشاء وعمل المشروع». Build decisions are mine and are recorded as rulings. The owner still decides anything that spends money or publishes (deploying to Railway, publishing posts).

## Global Constraints
- All plan 1 constraints hold, especially: no factory code in public output, no PII, events only with consent.
- Brand product codes are `LH-` + 3 digits.
- The brand catalog must never contain the factory's name (`بلدي تكس`, `Balady`) or the factory's Instagram handle.
- Products with no price are **not** exported or synced. The tool lists them instead.

## Review Focus
1. POST `/api/events` from an origin outside the allow-list, or with no Origin header, when an allow-list is set → rejected (`403`), nothing stored. (Task 1)
2. A search query containing a phone number → digits redacted before storage. (Task 1)
3. Shopify sends the same order again with `cancelled_at` set → the order is marked cancelled and its purchases leave the trends. (Task 1)
4. A catalog entry with a bad attribute or a duplicate code → the tool exits non-zero and names it, instead of producing a half-written CSV. (Task 2)
5. A CSV cell containing a comma, a quote or a newline (Arabic descriptions) → quoted correctly. (Task 2)

---

### Task 1: Hardening from plan 1 review
**Files:** Modify `insights/server.js`, `insights/db.js`, `insights/trends.js`, `insights/report.js`; Test `insights/test/hardening.test.js`
- When `allowedOrigins` is non-empty, POST `/api/events` requires an `Origin` in the list, otherwise `403`. An empty list means dev mode and accepts all.
- `redactQuery(q: string) -> string` (exported from server.js): every run of ≥ 6 digits (Arabic `٠-٩` or Latin, spaces/dashes allowed inside) becomes `[رقم]`.
- `orders.status TEXT NOT NULL DEFAULT 'active'` (migration: `ALTER TABLE` if the column is missing). A webhook whose `cancelled_at` is set → upsert status `'cancelled'`. Both the new order path and the duplicate path. Trends and topCodes count purchases only where `status = 'active'`. Route `POST /webhooks/shopify/orders` also serves `orders/updated` and `orders/cancelled`.
- `GET /health` → `200 {ok:true}`.
- Tests: origin 403 + nothing stored; redact `'ملاية 01001112233'` → `'ملاية [رقم]'` and `'٠١٠٠ ١١١ ٢٢٣٣'` → `'[رقم]'`; a cancelled resend flips status and removes purchases from `computeTrends`; health check.

### Task 2: Brand catalog + Shopify CSV + insights sync tools
**Files:** Create `brand/catalog.json`, `insights/tools/catalog.js`, `insights/tools/shopify-csv.js`, `insights/tools/sync-products.js`; Test `insights/test/tools.test.js`
- `brand/catalog.json`: `[{code, factory_code, name, name_en, description, price|null, attrs, review: true}]`. There are 6 entries, mapped from `products.js` with new brand names and no factory brand names. Attributes are my best reading of the existing descriptions. `review: true` means a person must check the attributes against the photos.
- `loadCatalog(file) -> {ready: Item[], missingPrice: string[]}`. It throws an `Error` naming the code on invalid attrs, a duplicate code, a code that doesn't match `/^LH-\d{3}$/`, or any text containing `بلدي|balady` (case-insensitive).
- `toShopifyCsv(items) -> string`. Shopify product CSV with headers `Handle,Title,Body (HTML),Vendor,Product Category,Type,Tags,Published,Variant SKU,Variant Price,Variant Inventory Policy,Status`. Values: Vendor `Lina Home`, SKU = brand code, Tags = attribute values joined `, `, Status `draft`. Cells are RFC 4180 quoted. **No factory code.**
- CLI `node insights/tools/shopify-csv.js [catalog] [out]` writes the CSV and prints any skipped codes. CLI `node insights/tools/sync-products.js` reads `INSIGHTS_URL` + `ADMIN_TOKEN` and POSTs each ready item to `/api/products`.
- Tests: a valid catalog loads, and the real `brand/catalog.json` loads; a bad attr, duplicate, bad code or factory name throws with the code named; missing price lands in `missingPrice`; the CSV quotes a comma, quote and newline; the CSV never contains a factory_code; sync against a test server creates the products.

### Task 3: Shopify theme snippet (consent + tracking)
**Files:** Create `shopify/snippets/lina-tracking.liquid`, `shopify/README.md`; Test `insights/test/snippet.test.js`
- An Arabic RTL consent bar (`نستخدم بيانات تصفح مجهولة لتحسين التصميمات. موافقة؟` + buttons `موافقة` / `لا شكرًا`). It sets `localStorage.consent` to `'yes'`/`'no'` and hides once chosen.
- Loads `{{ settings.lina_insights_url }}/track.js` (the URL is set once in the snippet as `INSIGHTS_URL`).
- Calls: `view` on product templates with `{{ product.selected_or_first_available_variant.sku }}`; `add_to_cart` on submit of `form[action*="/cart/add"]`; `search` on search templates with `{{ search.terms }}`.
- Defines a queue stub `window.linaTrack` before load so early calls are not lost (deferred minor from plan 1).
- Test: the file contains the consent text, both buttons, the three event types, the queue stub, and no `factory`/`بلدي`.
- `shopify/README.md`: step-by-step setup in Egyptian Arabic for Shopify (theme include, webhooks for orders/create, updated and cancelled, Paymob app, COD, import CSV).

### Task 4: Deploy config
**Files:** Create `insights/railway.json`, `insights/Dockerfile`; Modify `insights/README.md`
- Dockerfile: `node:22-alpine`, copy `insights/`, `ENV DATA_DIR=/data`, `CMD ["node","server.js"]`.
- railway.json: Dockerfile builder, healthcheck `/health`.
- README section «النشر على Railway»: the volume mounted at `/data`, and the env vars.
- Verification: `docker` may be unavailable, so verify by running `node server.js` with `PORT=3199 DATA_DIR=<tmp>` and `curl /health` → `{"ok":true}`.

### Task 5: Agents (all departments) + director
**Files:** Create `agents/README.md`, `agents/catalog.md`, `agents/data-sales.md`, `agents/marketing.md`, `agents/operations.md`, `agents/customer-service.md`, `agents/director.md`
- Each file has the same headings as `agents/trends.md`: responsibility, schedule, inputs, steps, outputs path `reports/<dept>/<date>.md`, rules, and **what needs human approval** (spec §7 table, verbatim columns).
- `director.md` reads the latest report of every department and writes `reports/director/<date>.md` with sections `## الصورة العامة`, `## الاتجاهات`, `## المبيعات والعمليات`, `## العملاء`, `## التسويق`, `## أهم 3 قرارات مطلوبة`.
- `agents/README.md`: an org chart, the schedule table (catalog on new products; data-sales and operations daily; trends, marketing and director weekly; director monthly full), and which ones are blocked until accounts exist.
- Verification: a test `insights/test/agents.test.js` asserts all 7 files exist, each has the `موافقة` section, and no file contains a factory name.

### Task 6: Brand kit + launch checklist
**Files:** Create `brand/brand-kit.md`, `brand/launch-checklist.md`, `brand/policies.md`
- brand-kit: name, story, tone, colors (hex), fonts (Google Fonts with Arabic support), logo direction, FB and IG bios, 12 launch posts (2 weeks) with captions, and the highlight structure.
- policies: Arabic privacy policy (mentions the anonymous device id, consent, Law 151/2020), shipping & returns, COD confirmation.
- launch-checklist: owner tasks vs Claude tasks, in order, with what unblocks what.
- Verification: the agents test also checks that `brand/` has no factory name.
