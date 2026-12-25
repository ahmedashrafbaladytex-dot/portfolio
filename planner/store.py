"""قراءة وحفظ البيانات: Supabase لو متظبط، وإلا ملف محلي ببيانات تجريبية."""
import json
import os
import re
import secrets
import threading
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
KEYS = {"machines": "machine_id", "skus": "sku_code", "orders": "order_code"}
PAGE = 1000


class StoreError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def _text(v):
    if not isinstance(v, (str, int, float)) or isinstance(v, bool):
        raise ValueError
    return str(v).strip()[:500]


def _number(low, whole=False, strict=False, high=1_000_000):
    def check(v):
        if isinstance(v, bool):
            raise ValueError
        n = float(v)
        if not (low < n if strict else low <= n) or n > high or (whole and n != int(n)):
            raise ValueError
        return int(n) if n == int(n) else n
    return check


def _flag(v):
    if not isinstance(v, bool):
        raise ValueError
    return v


def _choice(*allowed):
    def check(v):
        if v not in allowed:
            raise ValueError
        return v
    return check


def _day(v):
    return date.fromisoformat(v).isoformat()


def _clock(v):
    if not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d(:\d\d)?", v):
        raise ValueError
    return v[:5]


def _pieces(v):
    """قطع الطقم المطرزة. قايمة فاضية = موديل من غير تطريز."""
    if not isinstance(v, list) or len(v) > 10:
        raise ValueError
    out = []
    for p in v:
        kind = _choice("motif", "band")(p["kind"])
        row = {"name": _text(p["name"]), "per_set": _number(1, whole=True, high=50)(p["per_set"]), "kind": kind}
        for f in ("piece_w_cm", "motif_w_cm", "motif_h_cm", "minutes", "stitches", "stitches_per_min"):
            row[f] = None if p.get(f) in (None, "") or (f == "motif_w_cm" and kind == "band") else positive(p[f])
        out.append(row)
    if not all(p["name"] for p in out) or len({p["name"] for p in out}) != len(out):
        raise ValueError
    return out


positive, count = _number(0, strict=True), _number(1, whole=True)
# العمود: (الاسم بالعربي، الفحص، القيمة الافتراضية). REQUIRED = لازم يتكتب.
REQUIRED = object()
COLUMNS = {
    "machines": {
        "machine_id": ("كود الماكينة", _text, REQUIRED), "heads": ("عدد الرؤوس", count, None),
        "head_spacing_cm": ("المسافة بين الرؤوس", positive, None), "max_width_cm": ("أقصى عرض", positive, None),
        "max_height_cm": ("أقصى ارتفاع", positive, None), "shift_start": ("بداية الوردية", _clock, "08:00"),
        "shift_minutes": ("دقايق الوردية", _number(1, whole=True, high=1440), None),
        "changeover_minutes": ("دقايق تغيير اللون", _number(0, whole=True), None),
        "stitches_per_min": ("سرعة الماكينة", positive, None),
        "loading_minutes": ("دقايق التحميل", _number(0), None),
        "active": ("شغالة", _flag, True), "is_sample": ("رقم تجريبي", _flag, False)},
    "skus": {
        "sku_code": ("كود الموديل", _text, REQUIRED), "brand": ("الماركة", _text, None), "category": ("القسم", _text, None),
        "contents": ("محتويات الطقم", _text, None), "color_code": ("ألوان الخيط", _text, None),
        "pieces": ("قطع التطريز (الاسم مايتكررش)", _pieces, None), "lace_sku": ("كود الدانتيل", _text, None),
        "box_size": ("مقاس العلبة", _text, None), "is_sample": ("رقم تجريبي", _flag, False)},
    "orders": {
        "order_code": ("كود الطلب", _text, None), "customer": ("العميل", _text, None),
        "sku_code": ("الموديل", _text, REQUIRED), "color_code": ("ألوان الخيط", _text, None),
        "quantity": ("عدد الأطقم", count, REQUIRED),
        "quantity_done": ("اللي خلص", _number(0, whole=True), 0), "due_date": ("ميعاد التسليم", _day, REQUIRED),
        "priority": ("الأولوية", _choice("normal", "urgent"), "normal"),
        "material_ready": ("الخامة جاهزة", _flag, False),
        "status": ("الحالة", _choice("open", "done", "cancelled"), "open"),
        "pinned_machine_id": ("ماكينة التثبيت", _text, None), "pinned_seq": ("ترتيب التثبيت", count, None),
        "notes": ("ملاحظات", _text, None), "is_sample": ("رقم تجريبي", _flag, False)},
}


def clean(table, row, partial=False):
    """يفحص البيانات الجاية من الصفحة ويرجع الأعمدة المعروفة بس."""
    if table not in COLUMNS or not isinstance(row, dict):
        raise StoreError("طلب غير صحيح")
    out = {}
    for name, (label, check, default) in COLUMNS[table].items():
        if name not in row and partial:
            continue
        v = row.get(name)
        if v is None or (isinstance(v, str) and not v.strip()):
            # الفاضي = NULL للأعمدة اللي تقبله، وإلا القيمة الافتراضية
            if default is REQUIRED:
                raise StoreError(f"{label}: لازم يتكتب")
            out[name] = default
            continue
        try:
            out[name] = check(v)
        except (ValueError, TypeError, OverflowError, KeyError):
            raise StoreError(f"{label}: قيمة غير صحيحة") from None
    if table == "orders" and not partial and not out["order_code"]:
        out["order_code"] = f"ORD-{date.today():%y%m%d}-{secrets.token_hex(3).upper()}"
    if partial:
        out.pop(KEYS[table], None)
        if not out:
            raise StoreError("مفيش تعديل")
    return out


class Photos:
    """صور الموديلات: JPEG لكل كود. صور المستخدم في data، والجاهزة مع المشروع في photos."""

    def __init__(self, folder=HERE / "data" / "photos", bundled=HERE / "photos"):
        self.folder, self.bundled = Path(folder), Path(bundled)

    @staticmethod
    def _name(code):
        return urllib.parse.quote(code, safe="") + ".jpg"

    def versions(self):
        return {urllib.parse.unquote(f.stem): int(f.stat().st_mtime)
                for d in (self.bundled, self.folder) if d.is_dir() for f in d.glob("*.jpg")}

    def read(self, code):
        for d in (self.folder, self.bundled):
            if (d / self._name(code)).is_file():
                return (d / self._name(code)).read_bytes()
        raise StoreError("مفيش صورة", 404)

    def save(self, code, raw):
        if not raw.startswith(b"\xff\xd8\xff"):
            raise StoreError("الصورة لازم تكون JPEG")
        if not code.strip() or len(self._name(code)) > 200:
            raise StoreError("كود الموديل غير صحيح")
        self.folder.mkdir(parents=True, exist_ok=True)
        tmp = self.folder / (self._name(code) + f".{secrets.token_hex(4)}.tmp")
        tmp.write_bytes(raw)
        tmp.replace(self.folder / self._name(code))


class LocalStore:
    mode = "sample"

    def __init__(self, path=HERE / "data" / "local-feiya.json"):
        self.path = Path(path)
        self.lock = threading.Lock()
        if not self.path.exists():
            data = json.loads((HERE / "sample.json").read_text("utf-8"))
            for o in data["orders"]:
                o["due_date"] = (date.today() + timedelta(days=o.pop("due_in_days"))).isoformat()
            self.path.parent.mkdir(parents=True, exist_ok=True)
            self._write(data)

    def _read(self):
        return json.loads(self.path.read_text("utf-8"))

    def _write(self, data):
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), "utf-8")
        tmp.replace(self.path)

    def load(self):
        with self.lock:
            data = self._read()
        data["orders"] = [o for o in data["orders"] if o["status"] == "open"]
        return data

    def _check_links(self, data, table, row):
        if table != "orders":
            return
        for field, target in (("sku_code", "skus"), ("pinned_machine_id", "machines")):
            if row.get(field) and row[field] not in {r[KEYS[target]] for r in data[target]}:
                raise StoreError("كود الموديل أو الماكينة مش متسجل")

    def insert(self, table, row):
        with self.lock:
            data, key = self._read(), KEYS[table]
            if any(r[key] == row[key] for r in data[table]):
                raise StoreError("الكود ده مستخدم قبل كده", 409)
            self._check_links(data, table, row)
            data[table].append(row)
            self._write(data)
        return row

    def update(self, table, key, changes):
        with self.lock:
            data = self._read()
            row = next((r for r in data[table] if r[KEYS[table]] == key), None)
            if row is None:
                raise StoreError("مش موجود", 404)
            self._check_links(data, table, changes)
            row.update(changes)
            self._write(data)
        return row


class SupabaseStore:
    mode = "supabase"

    def __init__(self, url, key):
        self.base, self.key = url.rstrip("/") + "/rest/v1/", key

    def _call(self, method, path, body=None):
        headers = {"apikey": self.key, "Content-Type": "application/json", "Prefer": "return=representation"}
        if not self.key.startswith("sb_"):  # المفاتيح القديمة (JWT) بتتبعت كمان في Authorization
            headers["Authorization"] = "Bearer " + self.key
        req = urllib.request.Request(self.base + path, method=method, headers=headers,
                                     data=None if body is None else json.dumps(body).encode())
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read() or b"[]")
        except urllib.error.HTTPError as e:
            try:
                code = json.loads(e.read()).get("code")
            except (ValueError, AttributeError):
                code = None
            known = {"23505": ("الكود ده مستخدم قبل كده", 409), "23503": ("كود الموديل أو الماكينة مش متسجل", 400),
                     "23514": ("قيمة غير مسموح بيها", 400)}
            raise StoreError(*known.get(code, (f"Supabase رفض الطلب ({e.code} {code or ''})", 502))) from None
        except (urllib.error.URLError, TimeoutError):
            raise StoreError("مش قادر أوصل لـ Supabase. راجع النت والعنوان.", 502) from None

    def _all(self, table, where=""):
        rows = []
        while True:
            page = self._call("GET", f"{table}?select=*{where}&order={KEYS[table]}&limit={PAGE}&offset={len(rows)}")
            rows += page
            if len(page) < PAGE:
                return rows

    def load(self):
        return {"machines": self._all("machines"), "skus": self._all("skus"),
                "orders": self._all("orders", "&status=eq.open")}

    def insert(self, table, row):
        return self._call("POST", table, row)[0]

    def update(self, table, key, changes):
        rows = self._call("PATCH", f"{table}?{KEYS[table]}=eq.{urllib.parse.quote(key, safe='')}", changes)
        if not rows:
            raise StoreError("مش موجود", 404)
        return rows[0]


def open_store():
    url, key = os.environ.get("SUPABASE_URL"), os.environ.get("SUPABASE_SERVICE_KEY")
    if bool(url) != bool(key):
        raise SystemExit("لازم SUPABASE_URL و SUPABASE_SERVICE_KEY مع بعض.")
    return SupabaseStore(url, key) if url else LocalStore()
