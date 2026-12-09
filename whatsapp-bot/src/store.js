// حفظ حالة البوت في ملف JSON واحد على الـ volume (بيتكتب بشكل آمن: ملف مؤقت ثم rename)
import fs from 'node:fs';
import path from 'node:path';

const EMPTY = () => ({ ctx: {}, cat: {}, pending: [], outbox: [], sent: [], notices: [], noise: [], seen: [], lastSummary: '' });

export class Store {
  constructor(file) {
    this.file = file;
    this.data = EMPTY();
    try {
      if (file && fs.existsSync(file)) this.data = { ...EMPTY(), ...JSON.parse(fs.readFileSync(file, 'utf8')) };
    } catch (e) {
      console.error('تعذّر قراءة ملف الحالة، هبدأ بحالة فاضية:', e.message);
      try { fs.copyFileSync(file, file + '.broken-' + Date.now()); } catch {}
    }
    this.timer = null;
  }
  save() {
    if (!this.file) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 300);
  }
  flush() {
    if (!this.file) return;
    clearTimeout(this.timer);
    const d = this.data;
    // نحافظ على حجم معقول
    d.seen = d.seen.slice(-5000); d.sent = d.sent.slice(-500); d.noise = d.noise.slice(-200); d.notices = d.notices.slice(-200);
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(d));
    fs.renameSync(tmp, this.file);
  }
}
