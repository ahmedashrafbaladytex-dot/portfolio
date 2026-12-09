// بوت طلبيات الواتساب: بيقرا جروب الطلبيات ويسجّلها في نظام الطلبات لوحده
import path from 'node:path';
import { Store } from './store.js';
import { OrdersClient, todayISO } from './orders-client.js';
import { Pipeline } from './pipeline.js';
import { Vision } from './vision.js';
import { createWhatsApp } from './whatsapp.js';
import { startWeb } from './web.js';

const env = process.env;
const cfg = {
  dataDir: env.DATA_DIR || path.resolve('data'),
  port: Number(env.PORT) || 3100,
  password: env.BOT_PASSWORD || '',
  groupName: env.GROUP_NAME || '',
  groupJid: env.GROUP_JID || '',
  adminPhone: env.ADMIN_PHONE || '',
  ordersUrl: env.ORDERS_URL || '',
  ordersPassword: env.ORDERS_PASSWORD || '',
  batchSeconds: Number(env.BATCH_SECONDS) || 90,
  dueDays: Number(env.DUE_DAYS) || 7,
  remindHours: Number(env.REMIND_HOURS) || 3,
  summaryHour: env.DAILY_SUMMARY_HOUR === '' ? null : Number(env.DAILY_SUMMARY_HOUR ?? 20),
};

const cfgErrors = [];
if (!cfg.groupName && !cfg.groupJid) cfgErrors.push('GROUP_NAME: اسم جروب الطلبيات (أو جزء منه)');
if (!cfg.adminPhone) cfgErrors.push('ADMIN_PHONE: رقم اللي البوت يسأله في الخاص، بالصيغة الدولية مثلاً 201001234567');
if (!cfg.ordersUrl) cfgErrors.push('ORDERS_URL: عنوان نظام الطلبات');
if (!env.ANTHROPIC_API_KEY) cfgErrors.push('ANTHROPIC_API_KEY: من غيره البوت مش هيقرا صور الورق (النصوص شغالة عادي)');
if (!cfg.password) cfgErrors.push('BOT_PASSWORD: كلمة سر لصفحة البوت (مهمة لأن الصفحة فيها كود ربط واتساب)');

const state = { conn: 'connecting', qr: null, me: '', groups: [], groupJid: '', groupSubject: '', log: [] };
const log = msg => {
  const line = `${new Date().toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'medium' })}  ${msg}`;
  console.log(line); state.log.push(line); if (state.log.length > 300) state.log.splice(0, 100);
};

const store = new Store(path.join(cfg.dataDir, 'state.json'));
const orders = cfg.ordersUrl ? new OrdersClient({ baseUrl: cfg.ordersUrl, password: cfg.ordersPassword, dueDays: cfg.dueDays }) : { createOrder: () => Promise.reject(new Error('ORDERS_URL مش متحدد')) };
const vision = new Vision({ apiKey: env.ANTHROPIC_API_KEY });
let wa;
const pipeline = new Pipeline({ store, orders, notify: (t, o) => wa.notify(t, o), cfg: { remindHours: cfg.remindHours }, log });
wa = createWhatsApp({ dataDir: cfg.dataDir, cfg, pipeline, vision, state, log });

startWeb({ port: cfg.port, password: cfg.password, state, pipeline, cfgErrors });
log(`صفحة البوت شغالة على البورت ${cfg.port}`);
for (const e of cfgErrors) log('⚠️ ' + e);
if (cfg.ordersUrl) orders.ping().then(() => log('نظام الطلبات بيرد ✔'), e => log('⚠️ نظام الطلبات مش بيرد: ' + e.message));

wa.start().catch(e => log('فشل تشغيل واتساب: ' + (e.stack || e.message)));

setInterval(async () => {
  try {
    if (state.conn !== 'open') return;
    await pipeline.tick();
    const now = new Date();
    if (cfg.summaryHour != null && now.getHours() === cfg.summaryHour && store.data.lastSummary !== todayISO(now)) {
      store.data.lastSummary = todayISO(now); store.save();
      await pipeline.say('🌙 ملخص اليوم\n' + pipeline.status());
    }
  } catch (e) { log('خطأ في المتابعة الدورية: ' + e.message); }
}, 60e3);

for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, async () => {
    log('بيقفل… بيحفظ الرسايل اللي في الانتظار');
    await wa.stop().catch(() => {});
    store.flush();
    process.exit(0);
  });
}
