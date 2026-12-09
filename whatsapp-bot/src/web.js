// صفحة الحالة: مسح QR أول مرة، ومتابعة اللي البوت بيعمله
import http from 'node:http';
import crypto from 'node:crypto';
import QRCode from 'qrcode';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = ms => (ms ? new Date(ms).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }) : '');
const CONN = { connecting: 'بيتوصل…', qr: 'مستني مسح QR', open: 'متوصل ✔', closed: 'الاتصال مقطوع — بيعيد المحاولة', loggedout: 'اتعمل خروج — امسح QR من جديد' };

export function startWeb({ port, password, state, pipeline, cfgErrors }) {
  const ok = req => {
    if (!password) return true;
    const h = req.headers.authorization || '';
    if (!h.startsWith('Basic ')) return false;
    const pass = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':').slice(1).join(':');
    const a = Buffer.from(pass), b = Buffer.from(password);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const server = http.createServer(async (req, res) => {
    if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
    if (!ok(req)) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Bot", charset="UTF-8"' }); return res.end('مطلوب كلمة المرور'); }
    const d = pipeline.d;
    const qr = state.qr ? await QRCode.toString(state.qr, { type: 'svg', margin: 1 }) : '';
    const list = (title, rows, empty) => `<section><h2>${title}</h2>${rows.length ? '<ul>' + rows.join('') + '</ul>' : `<p class="m">${empty}</p>`}</section>`;
    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>بوت طلبيات الواتساب</title>${state.conn !== 'open' ? '<meta http-equiv="refresh" content="5">' : '<meta http-equiv="refresh" content="60">'}
<style>body{margin:0;font:16px/1.6 system-ui,Tahoma,sans-serif;background:#fff;color:#14172b}header{background:#26307f;color:#fff;padding:20px 16px}h1{margin:0;font-size:26px}main{max-width:900px;margin:auto;padding:16px}section{border:1px solid #dde0ef;border-radius:10px;padding:12px 16px;margin-bottom:14px}h2{font-size:18px;margin:0 0 8px}ul{margin:0;padding-inline-start:18px}.m{color:#596080;margin:0}.qr{max-width:320px}.qr svg{width:100%;height:auto}.err{background:#fdece7;color:#c63a20;border-color:#f3c2b6}pre{white-space:pre-wrap;font-size:13px;margin:0;max-height:300px;overflow:auto}</style></head><body>
<header><h1>بوت طلبيات الواتساب</h1><div>${esc(CONN[state.conn] || state.conn)}${state.me ? ' — رقم البوت ' + esc(String(state.me).split(/[:@]/)[0]) : ''}</div></header><main>
${cfgErrors.length ? `<section class="err"><h2>إعدادات ناقصة</h2><ul>${cfgErrors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></section>` : ''}
${qr ? `<section><h2>امسح الكود ده من موبايل رقم البوت</h2><p class="m">واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز. الصفحة بتتحدّث لوحدها.</p><div class="qr">${qr}</div></section>` : ''}
<section><h2>الجروب</h2>${state.groupJid ? `<p>بتابع «${esc(state.groupSubject)}»</p>` : `<p class="m">لسه ما لقيتش الجروب. الجروبات اللي البوت فيها:</p><ul>${(state.groups || []).map(g => `<li>${esc(g.subject)}</li>`).join('') || '<li>ولا جروب — ضيف رقم البوت في جروب الطلبيات</li>'}</ul>`}</section>
${list('مستني ردك في الخاص', d.pending.map(p => `<li>${esc(p.customer || 'عميل مش معروف')} — من ${esc(p.sender)} — ${p.items.length} بند — ${when(p.askedAt)}</li>`), 'مفيش ✅')}
${d.outbox.length ? list('مستني نظام الطلبات يرجع', d.outbox.map(o => `<li>${esc(o.customer)} — ${esc(o.error)}</li>`), '') : ''}
${list('آخر الطلبيات اللي اتسجلت', d.sent.slice(-25).reverse().map(s => `<li>${esc(s.code)} — ${esc(s.customer)}${s.dest ? ' (' + esc(s.dest) + ')' : ''} — ${s.items} بند — ${when(s.at)}</li>`), 'لسه مفيش')}
${list('رسايل تعديل اتبعتت لك', d.notices.slice(-10).reverse().map(n => `<li>${esc(n.sender)}: ${esc(n.text)}</li>`), 'مفيش')}
${list('رسايل اتجاهلت (مش طلبيات)', d.noise.slice(-15).reverse().map(n => `<li>${esc(n.sender)}: ${esc(String(n.text).slice(0, 80))} <span class="m">(${esc(n.why)})</span></li>`), 'مفيش')}
<section><h2>السجل</h2><pre>${esc(state.log.slice(-60).reverse().join('\n'))}</pre></section>
</main></body></html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  });
  server.listen(port, '0.0.0.0');
  return server;
}
