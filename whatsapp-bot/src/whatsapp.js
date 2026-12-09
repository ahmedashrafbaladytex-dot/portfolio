// الاتصال بواتساب (Baileys) — بيقرا رسايل الجروب ويبعت/يستقبل رسايل المسؤول في الخاص
import fs from 'node:fs';
import path from 'node:path';
import pino from 'pino';
import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, Browsers, downloadMediaMessage,
  normalizeMessageContent, isJidGroup,
} from 'baileys';
import { nz } from './parser.js';

const digits = s => String(s || '').split('@')[0].split(':')[0].replace(/\D/g, '');

export function createWhatsApp({ dataDir, cfg, pipeline, vision, state, log }) {
  const authDir = path.join(dataDir, 'auth');
  const logger = pino({ level: 'warn' });
  const adminDigits = digits(cfg.adminPhone);
  const adminJid = adminDigits ? adminDigits + '@s.whatsapp.net' : '';
  const d = pipeline.d;
  let sock = null, stopping = false;

  // كل التعديلات على الحالة بتمشي في طابور واحد عشان ما يحصلش تداخل
  let chain = Promise.resolve();
  const run = (label, fn) => (chain = chain.then(fn).catch(e => log(`خطأ في ${label}: ${e.stack || e.message}`)));

  // تجميع رسايل نفس المرسل اللي بتيجي ورا بعض (الطلبية غالباً بتتبعت على كذا رسالة)
  const buffers = new Map();
  const flush = key => {
    const b = buffers.get(key); if (!b) return Promise.resolve();
    buffers.delete(key); clearTimeout(b.timer);
    return run('تفريغ رسايل ' + key, () => pipeline.handleGroupText(b.msgs));
  };
  const queueText = (key, m) => {
    const b = buffers.get(key) || { msgs: [] };
    b.msgs.push(m); clearTimeout(b.timer);
    b.timer = setTimeout(() => flush(key), cfg.batchSeconds * 1000);
    buffers.set(key, b);
  };

  const notify = async (text) => {
    if (!sock || state.conn !== 'open') throw new Error('واتساب مش متوصل');
    if (!adminJid) throw new Error('ADMIN_PHONE مش متحدد');
    const sent = await sock.sendMessage(adminJid, { text });
    return { id: sent?.key?.id };
  };

  const stamp = m => {
    const t = new Date(Number(m.messageTimestamp || 0) * 1000 || Date.now());
    return { ms: t.getTime(), date: `${t.getDate()}/${t.getMonth() + 1}/${t.getFullYear()}`, time: `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` };
  };

  async function resolveGroup() {
    const all = await sock.groupFetchAllParticipating();
    state.groups = Object.values(all).map(g => ({ id: g.id, subject: g.subject || '' }));
    let g = cfg.groupJid ? state.groups.find(x => x.id === cfg.groupJid) : null;
    if (!g && cfg.groupName) g = state.groups.find(x => nz(x.subject).includes(nz(cfg.groupName)));
    state.groupJid = g?.id || ''; state.groupSubject = g?.subject || '';
    log(g ? `بتابع جروب «${g.subject}»` : `ما لقيتش الجروب «${cfg.groupName || cfg.groupJid}» — ضيف رقم البوت فيه أو صحّح GROUP_NAME`);
  }

  async function onGroupMessage(m, content) {
    const who = m.pushName || digits(m.key.participantAlt || m.key.participant) || 'غير معروف';
    const key = m.key.participant || who;
    const t = stamp(m);
    const img = content.imageMessage || (content.documentMessage?.mimetype?.startsWith('image/') ? content.documentMessage : null);
    if (img) {
      await flush(key); // عشان أي عميل/وجهة اتكتبوا قبل الصورة يتحسبوا
      if (!vision.enabled) {
        return run('صورة', () => pipeline.say(`📷 جات صورة في الجروب من ${who}، والبوت مش متظبط يقرا الصور (ANTHROPIC_API_KEY ناقص). شوفها وسجّلها يدوي.`));
      }
      return run('قراءة صورة', async () => {
        const buffer = await downloadMediaMessage(m, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
        let rows;
        try {
          rows = await vision.readSheet({ buffer, mime: img.mimetype || 'image/jpeg', caption: img.caption || '', sender: who, date: t.date, ctx: d.ctx[who] || {} });
        } catch (e) {
          log('فشل قراءة صورة: ' + e.message);
          return pipeline.say(`📷 ما قدرتش أقرا صورة الطلبية اللي بعتها ${who} (${e.message}). سجّلها يدوي أو ابعتهالي هنا تاني.`);
        }
        if (!rows) { d.noise.push({ at: Date.now(), sender: who, date: t.date, time: t.time, text: '(صورة مش طلبية)', why: 'صورة غير طلبية' }); pipeline.store.save(); return; }
        rows.forEach(r => { r.msgId = m.key.id; });
        await pipeline.handleRows(rows, { source: 'image' });
      });
    }
    const text = content.conversation || content.extendedTextMessage?.text || '';
    if (text.trim()) queueText(key, { id: m.key.id, sender: who, date: t.date, time: t.time, text });
  }

  async function onAdminMessage(m, content) {
    const text = content.conversation || content.extendedTextMessage?.text || content.imageMessage?.caption || '';
    const quoted = content.extendedTextMessage?.contextInfo?.stanzaId || '';
    if (content.imageMessage && vision.enabled) {
      // المسؤول ممكن يبعت صورة طلبية في الخاص علطول
      return run('صورة من المسؤول', async () => {
        const buffer = await downloadMediaMessage(m, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
        const rows = await vision.readSheet({ buffer, mime: content.imageMessage.mimetype || 'image/jpeg', caption: text, sender: 'المسؤول', date: stamp(m).date });
        if (!rows) return pipeline.say('الصورة دي مش باينة إنها ورقة طلبية.');
        await pipeline.handleRows(rows, { source: 'image' });
      });
    }
    if (text.trim()) return run('رد المسؤول', () => pipeline.handleAdmin(text, quoted));
  }

  async function start() {
    fs.mkdirSync(authDir, { recursive: true });
    const { state: auth, saveCreds } = await useMultiFileAuthState(authDir);
    state.conn = 'connecting';
    sock = makeWASocket({ auth, logger, browser: Browsers.ubuntu('Orders Bot'), markOnlineOnConnect: false, syncFullHistory: false });
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async u => {
      if (u.qr) { state.qr = u.qr; state.conn = 'qr'; }
      if (u.connection === 'open') {
        state.conn = 'open'; state.qr = null; state.me = sock.user?.id || '';
        if (!d.since) { d.since = Date.now(); pipeline.store.save(); }
        log('واتساب اتوصل ✔ ' + digits(state.me));
        try { await resolveGroup(); } catch (e) { log('تعذّر جلب الجروبات: ' + e.message); }
      }
      if (u.connection === 'close') {
        const code = u.lastDisconnect?.error?.output?.statusCode;
        state.conn = 'closed'; state.lastError = u.lastDisconnect?.error?.message || '';
        if (stopping) return;
        if (code === DisconnectReason.loggedOut) {
          log('اتعمل خروج للبوت من الموبايل — لازم مسح QR من جديد');
          fs.rmSync(authDir, { recursive: true, force: true });
          state.conn = 'loggedout';
        } else log(`الاتصال اتقطع (${code || state.lastError}) — بعيد المحاولة`);
        setTimeout(() => start().catch(e => log('فشل إعادة الاتصال: ' + e.message)), code === DisconnectReason.loggedOut ? 1000 : 5000);
      }
    });

    sock.ev.on('groups.upsert', () => resolveGroup().catch(() => {}));
    sock.ev.on('groups.update', () => resolveGroup().catch(() => {}));

    sock.ev.on('messages.upsert', async ({ messages }) => {
      for (const m of messages) {
        try {
          if (!m.message || m.key.fromMe) continue;
          const id = m.key.id;
          if (d.seen.includes(id)) continue;
          if (d.since && Number(m.messageTimestamp || 0) * 1000 < d.since - 60e3) continue; // رسايل قبل تشغيل البوت أول مرة
          const content = normalizeMessageContent(m.message);
          if (!content) continue;
          const jid = m.key.remoteJid;
          if (isJidGroup(jid)) {
            if (jid !== state.groupJid) continue;
            d.seen.push(id); pipeline.store.save();
            await onGroupMessage(m, content);
          } else if (adminDigits && [jid, m.key.remoteJidAlt, m.key.senderPn].some(j => digits(j) === adminDigits)) {
            d.seen.push(id); pipeline.store.save();
            await onAdminMessage(m, content);
          }
        } catch (e) { log('خطأ في رسالة: ' + (e.stack || e.message)); }
      }
    });
  }

  return {
    start, notify,
    async stop() { stopping = true; for (const k of [...buffers.keys()]) await flush(k); await chain; sock?.end?.(undefined); },
  };
}
