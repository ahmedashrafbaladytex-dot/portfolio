// كود تتبع Lina Home — يتحط في قالب المتجر:
//   <script src="https://<insights-server>/track.js" defer></script>
// بيسجل بس لو الزبونة وافقت على التتبع: localStorage.consent === 'yes'
// الاستخدام: linaTrack('view', { product_code: 'LH-001' })
//            linaTrack('search', { query: 'ورد بيج' })
(function () {
  'use strict';
  var script = document.currentScript;
  var endpoint = (script ? new URL(script.src).origin : '') + '/api/events';
  var store = window.localStorage;

  function sessionId() {
    var id = store.getItem('lina_sid');
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      store.setItem('lina_sid', id);
    }
    return id;
  }

  // مصدر الزيارة الأولى (utm) بيتحفظ عشان نعرف الشريحة اللي جات منها.
  var params = new URLSearchParams(location.search);
  if (params.get('utm_source') && !store.getItem('lina_src')) {
    store.setItem('lina_src', params.get('utm_source'));
    store.setItem('lina_cmp', params.get('utm_campaign') || '');
  }

  window.linaTrack = function (type, data) {
    if (store.getItem('consent') !== 'yes') return;
    var body = {
      consent: true,
      type: type,
      session_id: sessionId(),
      source: store.getItem('lina_src') || undefined,
      campaign: store.getItem('lina_cmp') || undefined
    };
    data = data || {};
    if (data.product_code) body.product_code = data.product_code;
    if (data.query) body.query = data.query;
    var payload = JSON.stringify(body); // نص عادي عشان ميحتاجش preflight
    if (navigator.sendBeacon) navigator.sendBeacon(endpoint, payload);
    else fetch(endpoint, { method: 'POST', body: payload, keepalive: true });
  };
})();
