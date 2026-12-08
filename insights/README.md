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

## النشر على Railway
1. New Project ← Deploy from GitHub repo ← اختار الريبو، وفي **Settings ← Root Directory** اكتب `insights`.
   وفي **Settings ← Config-as-code** حط المسار `/insights/railway.json` (عشان فحص `/health` يشتغل).
2. ضيف **Volume** واربطه على المسار `/data` (هنا قاعدة البيانات، من غيره البيانات بتضيع مع كل نشر).
3. في **Variables** حط: `ADMIN_TOKEN` (كلمة سر طويلة عشوائية)، `SHOPIFY_WEBHOOK_SECRET`، `ALLOWED_ORIGINS` (عنوان المتجر).
4. Settings ← Networking ← **Generate Domain**. العنوان ده هو `INSIGHTS_URL` في سنيبت Shopify.
5. اتأكد إن `https://<العنوان>/health` بيرجع `{"ok":true}`.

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
