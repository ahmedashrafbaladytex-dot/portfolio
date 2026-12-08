# طبقة تحليل الذوق — Lina Home

سيرفر صغير بيجمع مشاهدات المتجر وأوردرات Shopify، ويحسب الأنماط الصاعدة والنازلة (نقشة • درجة • لون) جوه كل فئة سعرية، ويطلّع تقرير أسبوعي فيه بريف تصميم لفريق التطوير.

## التشغيل
المطلوب **Node.js 22.13 أو أحدث**، ومفيش مكتبات تانية.
```bash
cd insights
ADMIN_TOKEN=كلمة-سر-طويلة SHOPIFY_WEBHOOK_SECRET=... ALLOWED_ORIGINS=https://linahome.example node server.js
```

| المتغير | الوظيفة | الافتراضي |
|---|---|---|
| `PORT` | رقم البورت | `3100` |
| `DATA_DIR` | مكان قاعدة البيانات | `insights/data` |
| `ADMIN_TOKEN` | كلمة سر إضافة/تعديل المنتجات | (من غيرها الإضافة مقفولة) |
| `SHOPIFY_WEBHOOK_SECRET` | سر توقيع webhook الأوردرات من Shopify | (من غيره الأوردرات بتترفض) |
| `ALLOWED_ORIGINS` | دومين المتجر المسموح له يبعت مشاهدات (مفصولة بفاصلة) | فاضي |

## النشر على Railway (شغال)
- **المشروع:** `lina-home` على Railway (منفصل تمامًا عن مشروع المصنع) • **الخدمة:** `insights`.
- **العنوان:** https://insights-production-bb063d6a.up.railway.app — ده `INSIGHTS_URL` في سنيبت Shopify.
- **المصدر:** الريبو ده، **Root Directory** = `insights`، والبناء من `Dockerfile`.
- **قاعدة البيانات:** Volume متركب على `/data`.
- **الإعدادات على الخدمة نفسها** (Railway وقّف دعم railway.json): فحص الصحة `/health`، وإعادة التشغيل لو وقع.
- **المتغيرات:**
  - `ADMIN_TOKEN`: كلمة سر عشوائية اتعملت وقت النشر. تلاقيها في Railway ← insights ← Variables.
  - `ALLOWED_ORIGINS`: مؤقتًا عنوان وهمي، فالمشاهدات مقفولة لحد ما المتجر يتفتح. **غيّره** لعنوان المتجر.
  - `SHOPIFY_WEBHOOK_SECRET`: **فاضي**، فالأوردرات بتترفض لحد ما تحطه من Shopify.
- بعد ما الفرع يتدمج في `main`، غيّر الفرع اللي الخدمة بتنشر منه لـ `main`.

## الواجهات
- `POST /api/products` (بـ `Authorization: Bearer <ADMIN_TOKEN>`): إضافة/تعديل منتج بكود البراند وكود المصنع والمواصفات (القاموس في `taxonomy.js`).
- `GET /api/products/:code`: بيانات المنتج للعامة — **من غير كود المصنع**.
- `POST /api/events`: تسجيل مشاهدة/ضغطة صورة/إضافة للسلة/بحث. بيتسجل بس لو `consent: true`.
- `POST /webhooks/shopify/orders`: أوردرات Shopify (بيتحقق من التوقيع، ومش بيحفظ أي بيانات شخصية، والأوردر المكرر بيتسجل مرة واحدة).
- `GET /health`: فحص إن السيرفر شغال.
- `GET /track.js`: كود التتبع اللي بيتحط في قالب المتجر — `linaTrack('view', { product_code: 'LH-001' })`.

## التقرير الأسبوعي
```bash
node insights/report.js --weeks 4 --out reports/trends
```
تعليمات الوكيل اللي بيشغله ويكتب القراءة: [`agents/trends.md`](../agents/trends.md).

## الاختبارات
```bash
cd insights && npm test
```
