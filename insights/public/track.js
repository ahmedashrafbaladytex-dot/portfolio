// كود تتبع Lina Home — بيتحمّل من سنيبت Shopify (shopify/snippets/lina-tracking.liquid).
// بيسجل بس لو الزبونة وافقت على التتبع: localStorage.consent === 'yes'
// الاستخدام: linaTrack('view', { product_code: 'LH-101' })   •   linaTrack('search', { query: 'ورد بيج' })
(function () {
  'use strict';
  var script = document.currentScript;
  var endpoint = (script ? new URL(script.src).origin : '') + '/api/events';

  // لو التخزين مقفول (تصفح خفي مثلًا) الكود ميقعش: بس مش هيسجل حاجة.
  function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  function sessionId() {
    var id = get('lina_sid');
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      set('lina_sid', id);
    }
    return id;
  }

  // مصدر الزيارة الأولى (utm) بيتحفظ عشان نعرف الشريحة اللي جات منها.
  try {
    var params = new URLSearchParams(location.search);
    if (params.get('utm_source') && !get('lina_src')) {
      set('lina_src', params.get('utm_source'));
      set('lina_cmp', params.get('utm_campaign') || '');
    }
  } catch (e) {}

  function track(type, data) {
    if (get('consent') !== 'yes') return;
    var body = { consent: true, type: type, session_id: sessionId(), source: get('lina_src') || undefined, campaign: get('lina_cmp') || undefined };
    data = data || {};
    if (data.product_code) body.product_code = data.product_code;
    if (data.query) body.query = data.query;
    var payload = JSON.stringify(body); // نص عادي عشان ميحتاجش preflight
    try {
      if (navigator.sendBeacon) navigator.sendBeacon(endpoint, payload);
      else fetch(endpoint, { method: 'POST', body: payload, keepalive: true });
    } catch (e) {}
  }

  // نفّذ اللي اتسجل في الطابور قبل التحميل (linaTrack.q)، وبعد كده استبدل الطابور بالدالة الحقيقية.
  var queued = (window.linaTrack && window.linaTrack.q) || [];
  window.linaTrack = track;
  for (var i = 0; i < queued.length; i++) track.apply(null, queued[i]);
})();
