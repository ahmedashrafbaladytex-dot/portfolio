import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseText, parseMessages } from '../src/parser.js';

const SAMPLE = `[8/12/2026, 9:14 ص] أبو كريم - المبيعات: طلبية الحاج محمود السيد - شحن طنطا
1205 1206 1208 1211
١ ك فالصنف
[8/12/2026, 9:20 ص] أبو كريم - المبيعات: وكمان Lava 801 عدد ٣ دستة
[8/12/2026, 9:31 ص] حسام مخزن: تمام
[8/12/2026, 10:02 ص] منى - مكتب الإسكندرية: العميل: معرض النور للمفروشات
الشحن على الإسكندرية
كود Modern 5079 ٥ طقم
كود 330 ملاية سرير 180×200 قطن ٤ طقم
Episson S2065 طقم فوط ٢ دستة
فوطة حمام Episson H123
[8/12/2026, 11:40 ص] أبو كريم - المبيعات: معرض الحرية - المنصورة
من كل صنف ٢ ك
520، 521، 525
[8/12/2026, 1:15 م] منى - مكتب الإسكندرية: تعديل على طلبية النور: زود كود 330 ٢ طقم
[8/12/2026, 1:20 م] منى - مكتب الإسكندرية: الغي كود 5079 من طلبية النور
[8/12/2026, 3:30 م] سعيد الشحن: تم شحن طلبية طنطا مع عربية الصبح
[9/12/2026, 8:50 ص] أبو كريم - المبيعات: مفروشات الأمل - أسيوط
1205 ٢ ك
1208 ٣`;

const { rows, noise } = parseText(SAMPLE, { cat: { '1205': 'ملاية سادة - أبيض' } });
const find = (cust, code) => rows.find(r => r.customer === cust && r.code === code);

test('قائمة أكواد بكمية موحدة بتتفصل', () => {
  for (const c of ['1205', '1206', '1208', '1211']) {
    const r = find('الحاج محمود السيد', c);
    assert.ok(r, c); assert.equal(r.qty, 1); assert.equal(r.unit, 'كرتونة'); assert.equal(r.dest, 'طنطا');
  }
  for (const c of ['520', '521', '525']) assert.equal(find('معرض الحرية', c).qty, 2);
});

test('العميل والوجهة بيتورثوا لرسايل نفس المرسل', () => {
  const r = find('الحاج محمود السيد', 'LAVA 801');
  assert.equal(r.qty, 3); assert.equal(r.unit, 'دستة');
});

test('أكواد بحروف وأرقام ومقاسات', () => {
  assert.equal(find('معرض النور للمفروشات', 'MODERN 5079').qty, 5);
  const r = find('معرض النور للمفروشات', '330');
  assert.match(r.name, /180×200/); assert.equal(r.qty, 4);
  const s = find('معرض النور للمفروشات', 'EPISSON S2065');
  assert.equal(s.qty, 2); assert.equal(s.unit, 'دستة');
});

test('البنود الناقصة بتتعلّم', () => {
  assert.deepEqual(find('معرض النور للمفروشات', 'EPISSON H123').why, ['كمية ناقصة', 'وحدة ناقصة']);
  const r = find('مفروشات الأمل', '1208');
  assert.equal(r.qty, 3); assert.deepEqual(r.why, ['وحدة ناقصة']);
  assert.equal(find('مفروشات الأمل', '1205').name, 'ملاية سادة - أبيض');
});

test('الزيادة والإلغاء بيتميزوا', () => {
  assert.equal(rows.filter(r => r.code === '330' && r.kind === 'add').length, 1);
  assert.equal(rows.filter(r => r.kind === 'change').length, 1);
});

test('الرسايل غير الطلبية بتتجاهل', () => {
  assert.deepEqual(noise.map(n => n.why).sort(), ['رد قصير / تأكيد', 'شحن ومتابعة'].sort());
});

test('رسالة من غير هيدر واتساب', () => {
  const r = parseMessages([{ id: 'x', sender: 'أحمد', date: '9/12/2026', text: 'عميل: محلات السلام\nبرانس أطفال ٦ دستة' }]);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].customer, 'محلات السلام'); assert.equal(r.rows[0].msgId, 'x');
});
