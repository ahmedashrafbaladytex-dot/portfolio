"""سيرفر مخطط التطريز: python server.py ثم افتح http://localhost:8000"""
import base64
import hmac
import json
import os
import socket
import sys
import threading
import traceback
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from core import build_plan
from store import COLUMNS, Photos, StoreError, clean, open_store

PAGE = Path(__file__).resolve().parent / "public" / "index.html"
WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def days_off(text):
    names = [d.strip().lower() for d in text.split(",") if d.strip()]
    if any(d not in WEEK for d in names) or len(set(names)) > 6:
        raise SystemExit("DAYS_OFF لازم تكون أيام بالإنجليزي، مثلاً: friday,saturday")
    return {WEEK.index(d) for d in names}


def make_handler(store, password="", off=frozenset({4}), time_limit=12.0, photos=None):
    photos = photos or Photos()
    solving = threading.Lock()  # خطة واحدة في المرة عشان الجهاز ما يتقلش

    class Handler(BaseHTTPRequestHandler):
        def _send(self, status, body, kind="application/json; charset=utf-8", **extra):
            raw = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
            self.send_response(status)
            extra = {k.replace("_", "-"): v for k, v in extra.items()}
            headers = {"Content-Type": kind, "Content-Length": str(len(raw)), "Cache-Control": "no-store",
                       "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", **extra}
            for k, v in headers.items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(raw)

        def _allowed(self):
            if not password:
                # من غير كلمة سر: الجهاز نفسه بس، وده كمان بيمنع حيل DNS rebinding
                return (self.headers.get("Host") or "").rsplit(":", 1)[0] in ("localhost", "127.0.0.1")
            kind, _, token = (self.headers.get("Authorization") or "").partition(" ")
            try:
                given = base64.b64decode(token).partition(b":")[2] if kind == "Basic" else b""
            except ValueError:
                given = b""
            return hmac.compare_digest(given, password.encode())

        def _handle(self, action):
            try:
                if not self._allowed():
                    extra = {"WWW_Authenticate": 'Basic realm="planner"'} if password else {}
                    return self._send(401 if password else 403, {"error": "غير مسموح"}, **extra)
                action()
            except StoreError as e:
                self._send(e.status, {"error": str(e)})
            except (BrokenPipeError, ConnectionResetError):
                pass
            except Exception:
                traceback.print_exc()
                self._send(500, {"error": "حصل خطأ في السيرفر. التفاصيل في شباك التشغيل."})

        def _raw(self, limit):
            try:
                size = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                size = 0
            if not 0 < size <= limit:
                self.close_connection = True
                raise StoreError("البيانات فاضية أو أكبر من المسموح", 413)
            return self.rfile.read(size)

        def _body(self):
            if not (self.headers.get("Content-Type") or "").startswith("application/json"):
                raise StoreError("لازم JSON", 415)
            try:
                return json.loads(self._raw(100_000))
            except ValueError:
                raise StoreError("بيانات غير صحيحة") from None

        def _parts(self):
            return [unquote(p) for p in urlsplit(self.path).path.split("/")[1:]]

        def _target(self, parts):
            path = self._parts()
            if len(path) != parts or path[0] != "api" or path[1] not in COLUMNS:
                raise StoreError("مش موجود", 404)
            return path[1:]

        def do_GET(self):
            self._handle(self._get)

        def do_POST(self):
            def create():
                table, = self._target(2)
                self._send(201, store.insert(table, clean(table, self._body())))
            self._handle(create)

        def do_PUT(self):
            def change():
                parts = self._parts()
                if len(parts) == 3 and parts[:2] == ["api", "photos"]:
                    photos.save(parts[2], self._raw(5_000_000))
                    return self._send(200, {"ok": True})
                table, key = self._target(3)
                self._send(200, store.update(table, key, clean(table, self._body(), partial=True)))
            self._handle(change)

        def _get(self):
            url = urlsplit(self.path)
            if url.path == "/":
                self._send(200, PAGE.read_bytes(), "text/html; charset=utf-8")
            elif len(parts := self._parts()) == 2 and parts[0] == "photos":
                self._send(200, photos.read(parts[1]), "image/jpeg", Cache_Control="private, max-age=604800")
            elif url.path == "/api/data":
                self._send(200, {**store.load(), "mode": store.mode, "photos": photos.versions()})
            elif url.path == "/api/plan":
                try:
                    start = date.fromisoformat(parse_qs(url.query).get("start", [date.today().isoformat()])[0])
                    if not 2020 <= start.year <= 2100:
                        raise ValueError
                except ValueError:
                    raise StoreError("تاريخ البداية غير صحيح") from None
                with solving:
                    self._send(200, build_plan(store.load(), start, off, time_limit))
            else:
                self._send(404, {"error": "مش موجود"})

        def log_message(self, *args):
            pass

    return Handler


def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    password, port = os.environ.get("APP_PASSWORD", ""), int(os.environ.get("PORT", 8000))
    store = open_store()
    handler = make_handler(store, password, days_off(os.environ.get("DAYS_OFF", "friday")),
                           float(os.environ.get("SOLVE_SECONDS", 12)))
    server = ThreadingHTTPServer(("0.0.0.0" if password else "127.0.0.1", port), handler)
    print(f"المخطط شغال: http://localhost:{port}")
    print("البيانات: " + ("Supabase" if store.mode == "supabase" else "تجريبية على الجهاز ده (data/local-feiya.json)"))
    if password:
        try:
            print(f"من أجهزة الشبكة: http://{socket.gethostbyname(socket.gethostname())}:{port}")
        except OSError:
            pass
    else:
        print("عشان تفتحه من الموبايل أو جهاز تاني، حدد APP_PASSWORD.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
