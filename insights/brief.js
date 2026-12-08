// بيحوّل نتيجة محرك الاتجاهات لتقرير عربي فيه بريف تصميم جاهز لفريق التطوير.
// ممنوع يظهر فيه كود المصنع: بنستخدم أكواد البراند (LH-) بس.
'use strict';
const { ATTRIBUTES, PRICE_BANDS } = require('./taxonomy.js');
const { cairoDay } = require('./db.js');

const CONF_AR = { high: 'عالية', medium: 'متوسطة', low: 'ضعيفة' };
const CONF_RANK = { high: 2, medium: 1, low: 0 };
const BAND_AR = { '<600': 'أقل من 600 ج', '600-1000': '600–1000 ج', '1000-1500': '1000–1500 ج', '>1500': 'أكتر من 1500 ج' };
const pct = x => `${Math.round(x * 100)}%`;
const growth = g => (g === null ? 'جديد' : `${g > 0 ? '+' : ''}${Math.round(g * 100)}%`);
const label = attr => (ATTRIBUTES[attr] ? ATTRIBUTES[attr].label : attr);

function renderReport(trends, { now, weeks }, topCodes = () => []) {
  const out = [];
  out.push(`# تقرير الاتجاهات — ${cairoDay(now)}`);
  const p = trends.period;
  out.push(p ? `الفترة: آخر ${weeks} أسابيع (${p.start} → ${p.end}) مقارنة بـ (${p.prevStart} → ${p.prevEnd})` : `الفترة: آخر ${weeks} أسابيع مقارنة بالـ ${weeks} أسابيع اللي قبلها`);
  out.push('');

  const t = trends.totals;
  out.push('## ملخص');
  out.push(`- المشاهدات: ${t.views} • الإضافة للسلة: ${t.carts} • القطع المباعة: ${t.purchases} • الأوردرات: ${t.orders}`);
  if (trends.unknownCodes > 0) out.push(`- أكواد غير معروفة: ${trends.unknownCodes} (منتجات في المتجر من غير مواصفات — لازم تتسجل)`);
  const empty = t.views === 0 && !trends.rows.length;
  if (empty) out.push('- لا توجد بيانات كافية في الفترة دي لاستخراج اتجاهات.');
  out.push('');

  out.push('## الأنماط الصاعدة');
  let anyRising = false;
  for (const band of PRICE_BANDS) {
    const rising = trends.combos.filter(r => r.priceBand === band && (r.viewGrowth === null || r.viewGrowth > 0)).slice(0, 5);
    if (!rising.length) continue;
    anyRising = true;
    out.push(`### الفئة السعرية: ${BAND_AR[band]}`);
    for (const r of rising) {
      const codes = topCodes(r.value, band).slice(0, 2);
      out.push('```');
      out.push(`النمط: ${r.value}`);
      out.push(`الفئة السعرية: ${BAND_AR[band]}`);
      out.push(`الدليل: المشاهدات ${growth(r.viewGrowth)} (${r.cur.views} مشاهدة) • الإضافة للسلة ${pct(r.cartRate)} • ${r.cur.purchases} قطعة مباعة`);
      out.push(`الثقة: ${CONF_AR[r.confidence]}`);
      if (codes.length) out.push(`أقرب موديلات ناجحة: ${codes.map(c => `[${c}]`).join(' ')}`);
      out.push('```');
    }
  }
  if (!anyRising) out.push('مفيش أنماط صاعدة في الفترة دي.');
  out.push('');

  out.push('## الأنماط النازلة');
  const falling = trends.rows.filter(r => r.viewGrowth !== null && r.viewGrowth < 0).sort((a, b) => CONF_RANK[b.confidence] - CONF_RANK[a.confidence] || a.viewGrowth - b.viewGrowth).slice(0, 5);
  if (falling.length) {
    out.push('| المواصفة | القيمة | الفئة السعرية | التغير في المشاهدات | الثقة |');
    out.push('|---|---|---|---|---|');
    for (const r of falling) out.push(`| ${label(r.attribute)} | ${r.value} | ${BAND_AR[r.priceBand]} | ${growth(r.viewGrowth)} | ${CONF_AR[r.confidence]} |`);
  } else out.push('مفيش أنماط نازلة في الفترة دي.');
  out.push('');

  out.push('## ملاحظة الثقة');
  out.push('الاتجاهات اللي ثقتها **ضعيفة** إشارة تستاهل اختبار مفهوم (موك أب على السوشيال) قبل أي قرار إنتاج، مش قرار إنتاج لوحدها.');
  out.push('الأرقام محسوبة جوه كل فئة سعرية لوحدها، عشان السعر ميلخبطش قراءة الذوق.');
  return out.join('\n') + '\n';
}

module.exports = { renderReport };
