import base64
import json
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
import pytest
from server import make_handler
from store import LocalStore, Photos


def start(tmp_path, password=""):
    srv = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(LocalStore(tmp_path / "d.json"), password, time_limit=2,
                                                             photos=Photos(tmp_path / "photos")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    def call(path, method="GET", body=None, **headers):
        h = {"Content-Type": "application/json", **{k.replace("_", "-"): v for k, v in headers.items()}}
        req = urllib.request.Request(f"http://127.0.0.1:{srv.server_port}{path}", method=method, headers=h,
                                     data=None if body is None else json.dumps(body).encode())
        try:
            with urllib.request.urlopen(req) as r:
                raw, status = r.read(), r.status
        except urllib.error.HTTPError as e:
            raw, status = e.read(), e.code
        return status, raw if raw.startswith(b"<") else json.loads(raw)
    return srv, call


@pytest.fixture
def call(tmp_path):
    srv, c = start(tmp_path)
    yield c
    srv.shutdown()


def test_sample_plan_and_pin(call):
    assert call("/")[0] == 200
    assert call("/api/data")[1]["mode"] == "sample"
    status, p = call("/api/plan?start=2026-12-27")
    assert status == 200 and p["uses_sample"] and p["order_count"] >= 5
    assert {"material", "no_embroidery", "sku_data"} <= {e["code"] for e in p["excluded"]}
    job = next(j for m in p["machines"] for j in m["jobs"])
    assert call(f"/api/orders/{job['order_code']}", "PUT", {"pinned_machine_id": "FEIYA-60-2", "pinned_seq": 1})[0] == 200
    p = call("/api/plan?start=2026-12-27")[1]
    m60 = next(m for m in p["machines"] if m["machine_id"] == "FEIYA-60-2")
    assert m60["jobs"][0]["order_code"] == job["order_code"]


def test_create_and_errors(call):
    new = dict(order_code="طلب/1", sku_code="LAVA 904", quantity=6, due_date="2027-01-01")
    assert call("/api/orders", "POST", new)[0] == 201
    assert call("/api/orders", "POST", new)[0] == 409
    assert call("/api/orders/%D8%B7%D9%84%D8%A8%2F1", "PUT", {"material_ready": True})[0] == 200
    assert call("/api/orders", "POST", {**new, "quantity": -1})[0] == 400
    assert call("/api/orders", "POST", [])[0] == 400
    assert call("/api/users", "POST", {})[0] == 404
    assert call("/api/plan?start=x")[0] == 400
    assert call("/api/orders", "POST", new, Content_Type="text/plain")[0] == 415


def test_foreign_host_refused_without_password(call):
    assert call("/api/data", Host="evil.example")[0] == 403


def test_password(tmp_path):
    srv, call = start(tmp_path, "سر")
    token = lambda p: "Basic " + base64.b64encode(f"u:{p}".encode()).decode()
    assert call("/api/data")[0] == 401
    assert call("/api/data", Authorization=token("x"))[0] == 401
    assert call("/api/data", Authorization="Basic !")[0] == 401
    assert call("/api/data", Authorization=token("سر"))[0] == 200
    srv.shutdown()


def test_photo_upload(tmp_path):
    srv, call = start(tmp_path)
    url = f"http://127.0.0.1:{srv.server_port}"
    put = lambda raw: urllib.request.urlopen(urllib.request.Request(url + "/api/photos/LAVA%20904", method="PUT", data=raw))
    assert put(b"\xff\xd8\xffabc").status == 200
    with urllib.request.urlopen(url + "/photos/LAVA%20904") as r:
        assert r.read() == b"\xff\xd8\xffabc" and r.headers["Content-Type"] == "image/jpeg"
    assert "LAVA 904" in call("/api/data")[1]["photos"]
    with pytest.raises(urllib.error.HTTPError) as e:
        put(b"<svg/>")
    assert e.value.code == 400
    assert call("/photos/..%2f..%2fserver.py")[0] == 404
    srv.shutdown()
