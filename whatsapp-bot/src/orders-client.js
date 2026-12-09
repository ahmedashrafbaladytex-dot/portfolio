// عميل بسيط لـ API نظام الطلبات (orders-system)
// بيشتغل مع النسختين: القديمة (كلمة سر Basic) واللي على Railway (تسجيل دخول بكوكي)

// نفس طريقة مطابقة العملاء اللي في نظام الطلبات (intake.js) عشان ما يتكررش عميل
export function normalize(s) {
  return String(s || '').toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/^(شركه|شركة|مصنع|محلات|محل|معرض|مؤسسه|السيد|الاستاذ|ا\/|أ\/)\s*/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
export function matchCustomer(name, customers) {
  const n = normalize(name);
  if (!n) return null;
  return customers.find(c => normalize(c.name) === n)
    || (n.length >= 4 ? customers.find(c => { const m = normalize(c.name); return m.length >= 4 && (m.includes(n) || n.includes(m)); }) : null)
    || null;
}

export class OrdersClient {
  constructor({ baseUrl, password = '', dueDays = 7, fetchImpl = fetch }) {
    if (!baseUrl) throw new Error('ORDERS_URL مش متحدد');
    this.base = baseUrl.replace(/\/+$/, '');
    this.password = password;
    this.auth = password ? 'Basic ' + Buffer.from('bot:' + password).toString('base64') : '';
    this.cookie = '';
    this.dueDays = dueDays;
    this.fetch = fetchImpl;
  }

  async login() {
    const res = await this.fetch(this.base + '/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(this.auth ? { Authorization: this.auth } : {}) },
      body: JSON.stringify({ password: this.password }), signal: AbortSignal.timeout(20000),
    });
    const sid = (res.headers.get('set-cookie') || '').match(/sid=([^;]+)/);
    if (sid) this.cookie = 'sid=' + sid[1];
    else if (res.status !== 401) this.basicOnly = true; // نسخة قديمة من غير صفحة دخول
    else if (res.status === 401) throw new Error('كلمة سر نظام الطلبات (ORDERS_PASSWORD) غلط');
  }

  async req(method, p, body, retry = true) {
    if (this.password && !this.cookie && !this.basicOnly && retry) await this.login();
    const res = await this.fetch(this.base + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.auth ? { Authorization: this.auth } : {}), ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    if (res.status === 401 && this.password && !this.basicOnly && retry) { this.cookie = ''; await this.login(); return this.req(method, p, body, false); }
    const txt = await res.text();
    let data; try { data = JSON.parse(txt); } catch { data = txt; }
    if (!res.ok) throw new Error(`نظام الطلبات رد بـ ${res.status}: ${data?.error || txt}`.slice(0, 300));
    return data;
  }

  async ping() { return this.req('GET', '/api/meta'); }

  async findOrCreateCustomer(name, dest) {
    const hit = matchCustomer(name, await this.req('GET', '/api/customers'));
    if (hit) return { ...hit, isNew: false };
    const c = await this.req('POST', '/api/customers', { name, address: dest || '', notes: 'اتضاف تلقائي من بوت الواتساب' });
    return { ...c, isNew: true };
  }

  /** بيرجع الطلب الموجود لو نفس المسودة اتسجلت قبل كده (عن طريق الوسم في الملاحظات) */
  async findByTag(tag) {
    const list = await this.req('GET', '/api/orders?search=' + encodeURIComponent(tag));
    return list.find(o => String(o.notes || '').includes(tag)) || null;
  }

  async createOrder(draft) {
    const tag = `[${draft.id}]`;
    const existing = await this.findByTag(tag);
    if (existing) return existing;
    const cust = await this.findOrCreateCustomer(draft.customer, draft.dest);
    const orderDate = toISO(draft.date) || todayISO();
    const notes = [
      `من جروب الواتساب — ${draft.sender || 'غير معروف'} ${tag}`,
      draft.dest ? `الشحن: ${draft.dest}` : '',
      draft.kind === 'add' ? 'ده زيادة على طلبية سابقة — راجع الطلبية الأصلية' : '',
      draft.source === 'image' ? 'اتفرّغ من صورة ورقة طلبية' : '',
      ...(draft.notes || []),
    ].filter(Boolean).join('\n');
    const review = [
      draft.kind === 'add' ? 'زيادة على طلبية سابقة — راجع الطلبية الأصلية' : '',
      cust.isNew ? `عميل جديد اتضاف من الواتساب: ${draft.customer}` : '',
    ].filter(Boolean).join(' • ');
    return this.req('POST', '/api/orders', {
      review_note: review,
      customer_id: cust.id,
      order_date: orderDate,
      due_date: addDays(orderDate, this.dueDays),
      status: 'new',
      priority: 'normal',
      paid: 0,
      notes,
      items: draft.items.map(i => ({
        product: [i.code, i.name].filter(Boolean).join(' — ') || 'صنف بدون اسم',
        quantity: i.qty,
        unit: i.unit,
        price: 0,
      })),
    });
  }
}

export const todayISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function toISO(dmy) {
  const m = String(dmy || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return '';
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return todayISO(new Date(y, m - 1, d + Number(n || 0)));
}
