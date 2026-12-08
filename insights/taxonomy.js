// قاموس مواصفات منتجات Lina Home — أساس تحليل الذوق والاتجاهات.
// لإضافة قيمة جديدة: زودها في القائمة المناسبة. متغيرش القيم القديمة عشان التحليل التاريخي.
'use strict';

const ATTRIBUTES = {
  product_type: { label: 'نوع المنتج', values: ['طقم سرير', 'كوفرتة', 'لحاف', 'فوط', 'أطقم أطفال', 'مفارش'] },
  size: { label: 'المقاس', values: ['سنجل', 'دبل', 'كينج', 'أطفال'] },
  pattern_type: { label: 'نوع النقشة', values: ['ورد كبير', 'ورد صغير', 'هندسي', 'سادة', 'مقلم', 'كاروهات', 'كرتون', 'تجريدي', 'كلاسيك'] },
  pattern_scale: { label: 'حجم النقشة', values: ['كبيرة', 'متوسطة', 'صغيرة'] },
  main_color: { label: 'اللون الأساسي', values: ['أبيض', 'بيج', 'رمادي', 'كحلي', 'أزرق', 'أخضر زيتي', 'أخضر', 'وردي', 'بنفسجي', 'أصفر', 'بني', 'أسود', 'أحمر'] },
  color_tone: { label: 'درجة الألوان', values: ['هادية', 'متوسطة', 'قوية'] },
  color_count: { label: 'عدد الألوان', values: ['لون واحد', 'لونين', 'متعدد'] },
  material: { label: 'الخامة', values: ['قطن 100%', 'قطن مخلوط', 'ميكروفايبر', 'ساتان'] },
  style: { label: 'الستايل', values: ['مودرن', 'كلاسيك', 'ريفي', 'أطفال', 'فندقي'] }
};

const PRICE_BANDS = ['<600', '600-1000', '1000-1500', '>1500'];

function validateAttributes(attrs) {
  if (!attrs || typeof attrs !== 'object' || Array.isArray(attrs)) return { ok: false, errors: ['attrs: لازم تكون object'] };
  const errors = [];
  for (const [key, def] of Object.entries(ATTRIBUTES)) {
    const v = attrs[key];
    if (v === undefined || v === null || v === '') errors.push(`${key}: مطلوب (${def.label})`);
    else if (!def.values.includes(v)) errors.push(`${key}: قيمة غير معروفة "${v}"`);
  }
  for (const key of Object.keys(attrs)) if (!Object.hasOwn(ATTRIBUTES, key)) errors.push(`${key}: مواصفة غير معروفة`);
  return { ok: errors.length === 0, errors };
}

function priceBand(price) {
  if (price < 600) return '<600';
  if (price < 1000) return '600-1000';
  if (price < 1500) return '1000-1500';
  return '>1500';
}

module.exports = { ATTRIBUTES, PRICE_BANDS, validateAttributes, priceBand };
