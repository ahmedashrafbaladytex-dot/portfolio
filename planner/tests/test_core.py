from datetime import date
import random
import pytest
from core import build_plan, pieces_per_run

SUN = date(2026, 12, 27)
FRI = {4}


def machine(id="M1", **k):
    return dict(dict(machine_id=id, heads=6, head_spacing_cm=40, max_width_cm=100, max_height_cm=100,
                     shift_minutes=480, changeover_minutes=30, shift_start="08:00", active=True, is_sample=False), **k)


def piece(name="خدادية", **k):
    return dict(dict(name=name, per_set=1, kind="motif", piece_w_cm=10, motif_w_cm=40, motif_h_cm=20, minutes=10), **k)


def sku(code, color="CREAM", pieces=None, is_sample=False, **k):
    return dict(sku_code=code, brand="Lava", color_code=color, is_sample=is_sample, pieces=pieces or [piece(**k)])


def order(code, sku_code, qty=60, due="2026-12-31", **k):
    return dict(dict(order_code=code, customer="ع", sku_code=sku_code, quantity=qty, quantity_done=0, due_date=due,
                     priority="normal", material_ready=True, status="open", pinned_machine_id=None, pinned_seq=None,
                     is_sample=False), **k)


def plan(orders, skus=None, machines=None, start=SUN):
    return build_plan(dict(machines=machines or [machine()], skus=skus or [sku("A"), sku("B", "SAGE")], orders=orders),
                      start, FRI, 6)


def seq(p, i=0):
    return [j["order_code"] for j in p["machines"][i]["jobs"]]


def reasons(p):
    return {e["order_code"]: e["code"] for e in p["excluded"]}


@pytest.mark.parametrize("w,heads", [(10, 6), (40, 6), (41, 3), (80, 3), (81, 2), (100, 2)])
def test_heads_drop_with_motif_width(w, heads):
    assert pieces_per_run(machine(), piece(motif_w_cm=w)) == heads


def test_factory_machines():
    m40 = machine(heads=12, head_spacing_cm=40, max_width_cm=40, max_height_cm=75)
    m60 = machine(heads=12, head_spacing_cm=60, max_width_cm=120, max_height_cm=120)
    sheet = piece("ملاية", kind="band", piece_w_cm=240, motif_w_cm=None, motif_h_cm=11)
    cushion = piece(piece_w_cm=75, motif_w_cm=9, motif_h_cm=9)
    assert (pieces_per_run(m40, sheet), pieces_per_run(m60, sheet)) == (2, 3)
    assert (pieces_per_run(m40, cushion), pieces_per_run(m60, cushion)) == (6, 6)
    assert pieces_per_run(m40, piece(motif_w_cm=60)) == 0 and pieces_per_run(m60, piece(motif_w_cm=120)) == 6
    assert pieces_per_run(m40, piece(motif_h_cm=80)) == 0
    assert pieces_per_run(machine(), {**sheet, "piece_w_cm": 280}) == 0


def test_set_is_split_into_pieces():
    s = sku("A", pieces=[piece("ملاية", kind="band", piece_w_cm=240, motif_w_cm=None, minutes=30), piece(per_set=2)])
    p = plan([order("1", "A", qty=9, quantity_done=3)], [s])
    assert {j["piece"]: (j["sets"], j["count"], j["per_run"], j["runs"], j["minutes"]) for j in p["machines"][0]["jobs"]} == {
        "ملاية": (6, 6, 1, 6, 180), "خدادية": (6, 12, 6, 2, 20)}
    assert p["order_count"] == 1


def test_whole_set_excluded_when_one_piece_does_not_fit():
    p = plan([order("1", "A")], [sku("A", pieces=[piece(), piece("ملاية", motif_h_cm=200)])])
    assert reasons(p) == {"1": "too_big"} and seq(p) == []


def test_unknown_and_no_embroidery_are_different():
    skus = [{**sku("U"), "pieces": None}, {**sku("P"), "pieces": []}]
    p = plan([order("u", "U"), order("p", "P", material_ready=False)], skus)
    assert reasons(p) == {"u": "sku_data", "p": "no_embroidery"}


def test_order_colour_wins_and_is_required():
    p = plan([order("1", "A", color_code="NAVY"), order("2", "N")], [sku("A"), sku("N", None)])
    assert p["machines"][0]["jobs"][0]["color_code"] == "NAVY" and reasons(p) == {"2": "color"}


def test_late_set_counts_once():
    p = plan([order("1", "A", due="2026-12-01")], [sku("A", pieces=[piece(), piece("ملاية")])])
    assert p["late_count"] == 1 and len(seq(p)) == 2


def test_duration_uses_runs_and_remaining_quantity():
    p = plan([order("1", "A", qty=20, quantity_done=7)])  # 13 left / 6 heads = 3 runs
    j = p["machines"][0]["jobs"][0]
    assert (j["count"], j["runs"], j["minutes"]) == (13, 3, 30)
    assert j["start"] == "2026-12-27T08:00" and j["finish"] == "2026-12-27T08:30"


def test_groups_colours_when_nothing_is_late():
    p = plan([order("1", "A"), order("2", "B"), order("3", "A"), order("4", "B")])
    assert p["changeovers"] == 1 and p["late_count"] == 0


def test_due_date_beats_colour_grouping():
    # 480 min each job; only the due-date order keeps everything on time, at the cost of an extra change
    p = plan([order("1", "A", 240, "2026-12-27"), order("2", "B", 200, "2026-12-28"), order("3", "A", 200, "2026-12-29")])
    assert seq(p) == ["1", "2", "3"] and p["changeovers"] == 2 and p["late_count"] == 0


def test_urgent_before_normal():
    p = plan([order("1", "A"), order("2", "B", priority="urgent")])
    assert seq(p) == ["2", "1"]


def test_exclusion_reasons():
    skus = [sku("A"), sku("BIG", motif_w_cm=101), sku("TALL", motif_h_cm=120), sku("TBD", minutes=None)]
    p = plan([order("ok", "A"), order("mat", "A", material_ready=False), order("big", "BIG"), order("tall", "TALL"),
              order("tbd", "TBD"), order("done", "A", quantity_done=60), order("gone", "NOPE"),
              order("pin", "A", pinned_machine_id="M9")], skus)
    assert seq(p) == ["ok"]
    assert reasons(p) == dict(mat="material", big="too_big", tall="too_big", tbd="sku_data", done="nothing_left",
                              gone="sku_data", pin="pin")
    assert all(e["reason"] for e in p["excluded"])


def test_closed_orders_are_ignored():
    p = plan([order("1", "A", status="done"), order("2", "A", status="cancelled")])
    assert seq(p) == [] and p["excluded"] == []


def test_incomplete_or_inactive_machine_not_used():
    p = plan([order("1", "A")], machines=[machine("M1", shift_minutes=None), machine("M2", active=False)])
    assert reasons(p) == {"1": "no_machine"} and p["machines"] == []
    assert [m["machine_id"] for m in p["incomplete_machines"]] == ["M1"]


def test_pins_machine_and_front_order():
    ms = [machine("M1"), machine("M2")]
    p = plan([order("1", "A"), order("2", "B", pinned_machine_id="M2", pinned_seq=2),
              order("3", "A", pinned_machine_id="M2", pinned_seq=1), order("4", "A", priority="urgent", pinned_machine_id="M2")],
             machines=ms)
    assert seq(p, 1)[:3] == ["3", "2", "4"]


def test_pin_to_machine_too_small():
    p = plan([order("1", "A", pinned_machine_id="M2")], machines=[machine(), machine("M2", max_width_cm=30)])
    assert reasons(p) == {"1": "pin"}


def test_overdue_order_is_scheduled_and_late():
    p = plan([order("1", "A", due="2026-12-20")])
    assert seq(p) == ["1"] and p["machines"][0]["jobs"][0]["risk"] == "late" and p["late_count"] == 1


def test_overnight_and_friday_off():
    # 600 minutes from Thursday 31 Dec: 480 that day, 120 on Saturday
    p = plan([order("1", "A", 360, "2026-12-31")], start=date(2026, 12, 31))
    j = p["machines"][0]["jobs"][0]
    assert j["finish"] == "2027-01-02T10:00" and j["risk"] == "late"
    assert plan([order("1", "A")], start=date(2027, 1, 1))["start_date"] == "2027-01-02"


def test_sample_flag():
    assert plan([order("1", "A")])["uses_sample"] is False
    assert plan([order("1", "A")], [sku("A", is_sample=True)])["uses_sample"] is True


def test_empty():
    p = plan([])
    assert p["machines"][0]["jobs"] == [] and p["late_count"] == 0


def test_large_random_plan_is_consistent():
    r = random.Random(1)
    colors = ["CREAM", "SAGE", "OFF_WHITE", "PINK"]
    skus = [sku(f"S{i}", colors[i % 4], motif_w_cm=r.choice([20, 60, 100])) for i in range(12)]
    orders = [order(f"O{i}", f"S{r.randrange(12)}", r.randint(20, 200), f"2027-01-{r.randint(2, 14):02}",
                    priority=r.choice(["normal"] * 4 + ["urgent"])) for i in range(60)]
    p = plan(orders, skus, [machine("M1"), machine("M2"), machine("M3", max_width_cm=60)])
    assert sorted(j["order_code"] for m in p["machines"] for j in m["jobs"]) == sorted(o["order_code"] for o in orders)
    for m in p["machines"]:
        for a, b in zip(m["jobs"], m["jobs"][1:]):
            assert b["start_min"] == a["end_min"] + (30 if a["color_code"] != b["color_code"] else 0)
    assert p["late_count"] == 0 and p["changeovers"] <= 30  # الترتيب المبدئي لوحده بيطلع 43 تغيير


@pytest.mark.parametrize("seed", range(6))
def test_matches_brute_force_on_small_plans(seed):
    from itertools import permutations
    r = random.Random(seed)
    skus = [sku("A"), sku("B", "SAGE"), sku("C", "PINK")]
    orders = [order(str(i), r.choice("ABC"), r.randint(60, 300), f"2026-12-{r.randint(27, 31)}",
                    priority=r.choice(["normal", "urgent"])) for i in range(6)]

    def score(ids):
        t = tard = urgent = changes = total = 0
        prev = None
        for i in ids:
            o = orders[i]
            changed = prev is not None and prev != o["sku_code"]
            changes += changed
            t += 30 * changed + -(-o["quantity"] // 6) * 10
            over = t - (int(o["due_date"][-2:]) - 26) * 480
            tard += (480 + over) * (10 if o["priority"] == "urgent" else 1) if over > 0 else 0
            urgent += t if o["priority"] == "urgent" else 0
            total, prev = total + t, o["sku_code"]
        return tard, urgent, changes, total

    p = plan(orders, skus)
    assert p["proven"]
    assert score([int(c) for c in seq(p)]) == min(map(score, permutations(range(6))))


def test_catalogue_sizes_on_feiya():
    import json, pathlib
    data = json.loads((pathlib.Path(__file__).parents[1] / "sample.json").read_text("utf-8"))
    m40, m60 = data["machines"]
    pillow = {s["sku_code"]: s["pieces"][0] for s in data["skus"] if s["pieces"]}
    # ملف مواصفات الكاروه: كيس المخدة على الفييا 60 بس، والزهر ينفع على الـ 40
    assert (pieces_per_run(m40, pillow["كاروه المحلة"]), pieces_per_run(m60, pillow["كاروه المحلة"])) == (0, 6)
    assert pieces_per_run(m40, pillow["زهر بري"]) == 6
