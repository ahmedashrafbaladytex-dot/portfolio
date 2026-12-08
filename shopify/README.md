# تجهيز متجر Lina Home على Shopify — خطوة بخطوة

## 1. الحساب والإعدادات الأساسية
1. افتح حساب على shopify.com باسم **Lina Home** وإيميل جديد خاص بالبراند (مش إيميل المصنع).
2. **Settings ← Store details:** اسم المتجر Lina Home، العملة **EGP**، المنطقة الزمنية **Cairo**.
3. **Settings ← Languages:** خلي العربي اللغة الأساسية (القالب لازم يدعم RTL — أنا مرشح قالب **Dawn** أو **Sense** المجانيين).
4. **Settings ← Policies:** انسخ النصوص من `brand/policies.md`.

## 2. الدفع
- **الدفع عند الاستلام:** Settings ← Payments ← Manual payment methods ← **Cash on Delivery (COD)**.
- **أونلاين:** من الـ App Store نزّل تطبيق **Paymob** واربطه بحساب التاجر بعد ما يتفعّل على السجل المنفصل. اتأكد إن الفيزا والمحافظ وفوري ظاهرين في صفحة الدفع.

## 3. المنتجات
1. اكتب الأسعار في `brand/catalog.json` (الخانة `price`)، وراجع المواصفات قدام الصور وغيّر `review` لـ `false`.
2. طلّع ملف الاستيراد: `node insights/tools/shopify-csv.js` ← هيطلع `brand/shopify-products.csv`.
3. Products ← **Import** ← ارفع الملف. المنتجات هتنزل **مسودة (draft)**؛ ضيف الصور ووافق عليها واحد واحد.
4. **مهم:** الـ SKU لكل منتج هو كود البراند (LH-…). ده اللي بيربط الأوردرات بالتحليل. متغيّروش.

## 4. كود التتبع وشريط الموافقة
1. Online Store ← Themes ← **Edit code** ← Snippets ← **Add a new snippet** باسم `lina-tracking`.
2. انسخ محتوى `shopify/snippets/lina-tracking.liquid` فيه، وغيّر `INSIGHTS_URL` لعنوان سيرفر التحليل.
3. في `layout/theme.liquid` قبل `</body>` اكتب: `{% render 'lina-tracking' %}`.
4. في سيرفر التحليل خلي `ALLOWED_ORIGINS` = عنوان المتجر (مثلًا `https://linahome.com,https://lina-home.myshopify.com`).

## 5. ربط الأوردرات بالتحليل (Webhooks)
Settings ← Notifications ← **Webhooks** ← Create webhook، 3 مرات بنفس العنوان:
| Event | URL | Format |
|---|---|---|
| Order creation | `https://<سيرفر التحليل>/webhooks/shopify/orders` | JSON |
| Order update | نفس العنوان | JSON |
| Order cancellation | نفس العنوان | JSON |

انسخ الـ **signing secret** اللي Shopify بيظهره تحت الجدول وحطه في `SHOPIFY_WEBHOOK_SECRET` على السيرفر.

## 6. فيسبوك وإنستجرام
- فعّل **Settings ← Customer privacy ← Cookie banner** في Shopify عشان بيكسل Meta يشتغل على حسب موافقة الزبونة (ده اللي مكتوب في سياسة الخصوصية).
- نزّل تطبيق **Facebook & Instagram** من Shopify واربطه بصفحات Lina Home: الكتالوج بيتزامن لوحده ويبقى فيه زرار شراء على البوستات.
- في كل لينك إعلان أو بايو استخدم `?utm_source=instagram&utm_campaign=<اسم الحملة>` (أو facebook) عشان التحليل يعرف الشريحة.
