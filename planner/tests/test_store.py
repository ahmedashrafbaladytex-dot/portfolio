import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlsplit
import pytest
from store import COLUMNS, LocalStore, Photos, StoreError, SupabaseStore, clean

ORDER = dict(sku_code="LAVA 904", quantity=5, due_date="2027-01-01")


def test_clean_fills_defaults_and_drops_unknown():
    row = clean("orders", {**ORDER, "hack": 1})
    assert row["status"] == "open" and row["material_ready"] is False and row["order_code"].startswith("ORD-")
    assert "hack" not in row and set(row) == set(COLUMNS["orders"])


@pytest.mark.parametrize("bad", [dict(quantity=0), dict(quantity=1.5), dict(quantity="nan"), dict(quantity=None),
                                 dict(due_date="01/02/2027"), dict(priority="x"), dict(material_ready="yes"),
                                 dict(quantity=[1]), dict(due_date=5)])
def test_clean_rejects(bad):
    with pytest.raises(StoreError):
        clean("orders", {**ORDER, **bad})


def test_partial_keeps_key_and_can_clear_values():
    assert clean("orders", dict(order_code="X", pinned_machine_id=""), True) == {"pinned_machine_id": None}
    assert clean("skus", dict(pieces=None), True) == {"pieces": None}


def test_local_store(tmp_path):
    s = LocalStore(tmp_path / "d.json")
    row = clean("orders", {**ORDER, "order_code": "N1"})
    s.insert("orders", row)
    with pytest.raises(StoreError) as e:
        s.insert("orders", {**row, "quantity": 99})
    assert e.value.status == 409
    s.update("orders", "N1", {"quantity": 7})
    assert [o["quantity"] for o in s.load()["orders"] if o["order_code"] == "N1"] == [7]
    s.update("orders", "N1", {"status": "done"})
    assert all(o["order_code"] != "N1" for o in s.load()["orders"])
    with pytest.raises(StoreError):
        s.insert("orders", clean("orders", {**ORDER, "sku_code": "NOPE"}))
    with pytest.raises(StoreError):
        s.update("orders", "missing", {"quantity": 1})


@pytest.fixture
def supabase():
    seen = []

    class H(BaseHTTPRequestHandler):
        def reply(self):
            q = parse_qs(urlsplit(self.path).query)
            n = int(self.headers.get("Content-Length") or 0)
            seen.append((self.command, self.path, dict(self.headers), json.loads(self.rfile.read(n)) if n else None))
            status, out = 200, []
            if self.command == "GET" and "/orders" in self.path:
                off = int(q["offset"][0])
                out = [{"order_code": str(i)} for i in range(off, min(off + int(q["limit"][0]), 2300))]
            if self.command == "POST":
                status, out = 409, {"code": "23505"}
            raw = json.dumps(out).encode()
            self.send_response(status)
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        do_GET = do_POST = do_PATCH = reply

        def log_message(self, *a): pass

    srv = HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_port}", seen
    srv.shutdown()


def test_supabase_store(supabase):
    url, seen = supabase
    s = SupabaseStore(url, "sb_secret_x")
    assert len(s.load()["orders"]) == 2300
    assert any("status=eq.open" in p for _, p, _, _ in seen)
    assert "Authorization" not in seen[0][2]
    with pytest.raises(StoreError) as e:
        s.insert("orders", {"order_code": "1"})
    assert e.value.status == 409
    with pytest.raises(StoreError) as e:
        s.update("orders", "a&b=c", {"quantity": 1})
    assert e.value.status == 404 and "order_code=eq.a%26b%3Dc" in seen[-1][1]
    SupabaseStore(url, "eyJ")._call("GET", "skus")
    assert seen[-1][2]["Authorization"] == "Bearer eyJ"


def test_supabase_unreachable():
    with pytest.raises(StoreError) as e:
        SupabaseStore("http://127.0.0.1:9", "k").load()
    assert e.value.status == 502


PIECE = dict(name="ملاية", per_set=1, kind="band", piece_w_cm=240, motif_w_cm=5, motif_h_cm=11, minutes="")


def test_pieces():
    row = clean("skus", dict(sku_code="X", pieces=[PIECE]))["pieces"][0]
    assert row["motif_w_cm"] is None and row["minutes"] is None and row["motif_h_cm"] == 11
    assert clean("skus", dict(sku_code="X", pieces=[]))["pieces"] == []
    assert clean("skus", dict(sku_code="X"))["pieces"] is None


@pytest.mark.parametrize("bad", ["x", [1], [{}], [{**PIECE, "kind": "z"}], [{**PIECE, "per_set": 0}], [PIECE, PIECE],
                                 [{**PIECE, "name": " "}], [{**PIECE, "minutes": -1}]])
def test_bad_pieces(bad):
    with pytest.raises(StoreError):
        clean("skus", dict(sku_code="X", pieces=bad))


def test_photos(tmp_path):
    ph = Photos(tmp_path / "a", tmp_path / "b")
    assert ph.versions() == {}
    code = "../../حرير 98/A"
    ph.save(code, b"\xff\xd8\xff1")
    assert ph.read(code) == b"\xff\xd8\xff1" and list(ph.versions()) == [code]
    assert [f.parent.name for f in tmp_path.rglob("*.jpg")] == ["a"]
    for args in ((code, b"<svg>"), ("", b"\xff\xd8\xff")):
        with pytest.raises(StoreError):
            ph.save(*args)
    with pytest.raises(StoreError):
        ph.read("nope")
