// قراءة صور ورق الطلبيات المكتوبة بخط اليد عن طريق Claude
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { AR, unitOf, reasons } from './parser.js';

const Item = z.object({
  code: z.string().describe('كود الصنف كما هو مكتوب، أو فاضي'),
  name: z.string().describe('اسم أو وصف الصنف، أو فاضي'),
  unit: z.string().describe('كرتونة أو دستة أو قطعة أو طقم أو بالة أو كيلو أو لفة أو ثوب، أو فاضي'),
  qty: z.number().nullable().describe('الكمية كرقم، أو null لو مش مكتوبة'),
  unclear: z.boolean().describe('true لو البند مش مقروء أو مشكوك فيه'),
  note: z.string().describe('سبب الشك أو ملاحظة قصيرة، أو فاضي'),
});
const Sheet = z.object({
  is_order: z.boolean().describe('false لو الصورة مش ورقة طلبية'),
  customer: z.string(),
  destination: z.string(),
  date: z.string().describe('يوم/شهر/سنة لو مكتوب، أو فاضي'),
  items: z.array(Item),
});

const SYSTEM = `أنت بتفرّغ صور ورق طلبيات مكتوب بخط اليد لمصنع مفروشات (ملايات، فوط، برانس، أطقم، كوفرتات، بشاكير).
- كل سطر صنف = بند. لو فيه قائمة أكواد ومكتوب جنبها كمية واحدة لكل صنف (زي "١ ك في الصنف" أو "من كل صنف ٢ دستة")، افصل كل كود في بند لوحده بنفس الكمية والوحدة.
- "ك" معناها كرتونة. اكتب الأرقام بالإنجليزي.
- ما تخمّنش أبداً: أي حقل مش مكتوب سيبه فاضي (والكمية null)، وأي حاجة مش مقروءة كويس خلي unclear=true واكتب السبب في note.
- لو الصورة مش ورقة طلبية خالص، خلي is_order=false والبنود فاضية.`;

export class Vision {
  constructor({ apiKey, model = 'claude-opus-5-5' } = {}) {
    this.client = apiKey ? new Anthropic({ apiKey }) : null;
    this.model = model;
  }
  get enabled() { return !!this.client; }

  /** بيرجع rows بنفس شكل المحلل النصي، أو null لو الصورة مش طلبية */
  async readSheet({ buffer, mime = 'image/jpeg', caption = '', sender = '', date = '', ctx = {} }) {
    const hint = [
      caption ? `المكتوب مع الصورة: ${caption}` : '',
      ctx.cust ? `آخر عميل ذكره المرسل: ${ctx.cust}` : '',
      ctx.dest ? `آخر وجهة شحن ذكرها المرسل: ${ctx.dest}` : '',
    ].filter(Boolean).join('\n');
    const res = await this.client.beta.messages.parse({
      model: this.model,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(Sheet) },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mime, data: buffer.toString('base64') } },
          { type: 'text', text: 'فرّغ الطلبية اللي في الصورة.' + (hint ? '\n' + hint : '') },
        ],
      }],
    });
    if (res.stop_reason === 'refusal') throw new Error('Claude رفض يقرا الصورة');
    const s = res.parsed_output;
    if (!s) throw new Error('ما قدرتش أفهم رد Claude على الصورة');
    if (!s.is_order || !s.items.length) return null;
    return s.items.map(it => {
      const code = AR(it.code).trim().toUpperCase();
      const r = {
        date: AR(s.date).trim() || date, sender,
        customer: s.customer.trim() || ctx.cust || '', dest: s.destination.trim() || ctx.dest || '',
        code, name: it.name.trim(), unit: unitOf(AR(it.unit)), qty: it.qty, src: 'من صورة' + (it.note ? ': ' + it.note : ''),
        kind: 'order', flags: it.unclear ? ['غير واضح في الصورة' + (it.note ? ' (' + it.note + ')' : '')] : [],
      };
      r.why = reasons(r);
      return r;
    });
  }
}
