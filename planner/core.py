"""قواعد جدولة التطريز: حساب الوقت، الاستبعاد، والترتيب بـ CP-SAT."""
from datetime import date, datetime, timedelta
from math import ceil
import random
import re
import time

from ortools.sat.python import cp_model

MACHINE_NEEDS = ("heads", "head_spacing_cm", "max_width_cm", "max_height_cm", "shift_minutes", "changeover_minutes")
PIECE_NEEDS = {"piece_w_cm": "عرض القطعة", "motif_w_cm": "عرض الرسمة", "motif_h_cm": "ارتفاع الرسمة",
               "minutes": "دقايق التشغيلة"}
URGENT_WEIGHT = 10
MAX_PAIRS = 4000


def pieces_per_run(machine, piece):
    """كام قطعة بتطلع في التشغيلة الواحدة. صفر = القطعة ماتنفعش على الماكينة."""
    frame = machine["heads"] * machine["head_spacing_cm"]
    if piece["motif_h_cm"] > machine["max_height_cm"]:
        return 0
    if piece["kind"] == "band":  # شريط متصل بعرض القطعة: كل الرؤوس شغالة
        return int(frame // piece["piece_w_cm"])
    if piece["motif_w_cm"] > machine["max_width_cm"]:
        return 0
    # القطعة أو الرسمة الأعرض من المسافة بين الرؤوس بتوقف الرؤوس اللي جنبها
    stride = ceil(max(piece["motif_w_cm"], piece["piece_w_cm"]) / machine["head_spacing_cm"])
    return min(ceil(machine["heads"] / stride), max(1, int(frame // piece["piece_w_cm"])))


def run_minutes(machine, piece):
    """(دقايق التشغيلة، هل هي تقدير). المكتوب بالإيد الأول، وإلا من عدد الغرز وسرعة الماكينة."""
    if piece.get("minutes") is not None:
        return piece["minutes"], False
    speed = machine.get("stitches_per_min")
    if speed and piece.get("stitches_per_min"):  # غرزة عريضة بتبطّأ الماكينة، وعمرها ما بتسرّعها
        speed = min(speed, piece["stitches_per_min"])
    if piece.get("stitches") is None or not speed:
        return None, False
    # في الشريط المتصل كل راس بتطرز حتة بعرض المسافة بين الرؤوس
    share = min(1, machine["head_spacing_cm"] / piece["piece_w_cm"]) if piece["kind"] == "band" else 1
    return piece["stitches"] * share / speed, True


def threads(text):
    """ألوان الخيط بالترتيب. الأول هو اللي التصميم بيبدأ بيه."""
    return [t.strip().casefold() for t in re.split(r"[+،,/]", text or "") if t.strip()]


def needs_change(before, after):
    """الماكينة بتقف بس لو أول لون مش متركب. باقي الإبر بتتغير والماكينة شغالة."""
    return threads(after["color"])[0] not in threads(before["color"])


def _missing(sku):
    """اللي ناقص في بيانات تطريز الموديل، أو None لو كاملة."""
    if sku.get("pieces") is None:
        return "قطع التطريز لسه مش متسجلة للموديل"
    gaps = [f"{p['name']} ({'، '.join(gap)})" for p in sku["pieces"]
            if (gap := [ar for f, ar in PIECE_NEEDS.items()
                        if p.get(f) is None and not (f == "motif_w_cm" and p["kind"] == "band")
                        and not (f == "minutes" and p.get("stitches") is not None)])]
    return "ناقص في " + "، ".join(gaps) if gaps else None


class Calendar:
    """يحوّل دقايق الشغل المتصلة لتواريخ، مع تخطي أيام الإجازة."""

    def __init__(self, start, days_off):
        if len(days_off) >= 7:
            raise ValueError("لازم يكون فيه يوم شغل واحد على الأقل")
        self.off = days_off
        self.days = [self._next(start)]

    def _next(self, d):
        while d.weekday() in self.off:
            d += timedelta(days=1)
        return d

    def day(self, i):
        while len(self.days) <= i:
            self.days.append(self._next(self.days[-1] + timedelta(days=1)))
        return self.days[i]

    def workdays_until(self, due):
        """عدد أيام الشغل من بداية الخطة لحد ميعاد التسليم (شامل)."""
        span = (due - self.days[0]).days + 1
        if span <= 0:
            return 0
        weeks, rest = divmod(span, 7)
        extra = sum((self.days[0] + timedelta(days=i)).weekday() not in self.off for i in range(rest))
        return weeks * (7 - len(self.off)) + extra

    def clock(self, machine, minute, finishing):
        shift = machine["shift_minutes"]
        i, m = divmod(minute - 1, shift) if finishing else divmod(minute, shift)
        h, mm = map(int, (machine.get("shift_start") or "08:00").split(":")[:2])
        at = datetime.combine(self.day(i), datetime.min.time()) + timedelta(hours=h, minutes=mm + m + finishing)
        return at.isoformat(timespec="minutes")


def _screen(data, machines):
    """كل طقم بيتقسم لقطعه، وكل قطعة شغلانة. الطقم اللي قطعة منه ماتنفعش بيستبعد كله، ومعاه السبب."""
    skus = {s["sku_code"]: s for s in data["skus"]}
    jobs, excluded = [], []
    for o in sorted(data["orders"], key=lambda o: o["order_code"]):
        if o["status"] != "open":
            continue
        s = skus.get(o["sku_code"])
        color = o.get("color_code") or (s or {}).get("color_code")
        sets = o["quantity"] - (o.get("quantity_done") or 0)
        pin = o.get("pinned_machine_id")

        def drop(code, reason):
            excluded.append(dict(order_code=o["order_code"], customer=o.get("customer"), sku_code=o["sku_code"],
                                 due_date=o["due_date"], code=code, reason=reason))

        if not s:
            drop("sku_data", "كود الموديل مش متسجل")
        elif s.get("pieces") == []:
            drop("no_embroidery", "الموديل ده من غير تطريز، مش محتاج ماكينة")
        elif not o["material_ready"]:
            drop("material", "الخامة مش جاهزة")
        elif sets <= 0:
            drop("nothing_left", "الأطقم خلصت، اقفل الطلب")
        elif gap := _missing(s):
            drop("sku_data", gap)
        elif not threads(color):
            drop("color", "لون الطلب مش مكتوب")
        elif not machines:
            drop("no_machine", "مفيش ماكينة شغالة بياناتها كاملة")
        else:
            made = []
            for p in s["pieces"]:
                fit = [(m, n) for m in machines if (n := pieces_per_run(m, p))]
                minutes = {m["machine_id"]: t for m, _ in fit if (t := run_minutes(m, p))[0]}
                per_run = {m["machine_id"]: n for m, n in fit if m["machine_id"] in minutes}
                load = {m["machine_id"]: m.get("loading_minutes") or 0 for m, _ in fit}  # فك وتركيب مع كل تشغيلة
                if fit and not per_run:
                    drop("sku_data", f"وقت {p['name']} محتاج دقايق التشغيلة، أو سرعة الماكينة مع عدد الغرز")
                    break
                if not per_run:
                    drop("too_big", f"تطريز {p['name']} أكبر من كل الماكينات الشغالة")
                    break
                if pin and pin not in per_run:
                    drop("pin", f"متثبت على ماكينة {pin}، وهي مش متاحة أو ماتنفعش لتطريز {p['name']}")
                    break
                count, time = sets * p["per_set"], {}
                for k in [pin] if pin else per_run:
                    runs = ceil(count / per_run[k])
                    time[k] = (runs, max(1, ceil(runs * (minutes[k][0] + load[k]))))
                made.append(dict(o=o, s=s, piece=p, sets=sets, count=count, color=color, per_run=per_run, time=time,
                                 estimated=any(e for _, e in minutes.values()),
                                 due=date.fromisoformat(o["due_date"][:10]), urgent=o["priority"] == "urgent",
                                 front=o.get("pinned_seq") if pin else None))
            else:
                jobs += made
    return jobs, excluded


def _setup(machine, a, b):
    return machine["changeover_minutes"] if needs_change(a, b) else 0


def _times(machine, jobs, seq):
    out, t = {}, 0
    for n, j in enumerate(seq):
        t += _setup(machine, jobs[seq[n - 1]], jobs[j]) if n else 0
        out[j] = (t, t + jobs[j]["time"][machine["machine_id"]][1])
        t = out[j][1]
    return out


def _front(jobs, k):
    chosen = [j for j, x in enumerate(jobs) if x["front"] is not None and k in x["time"]]
    return sorted(chosen, key=lambda j: (jobs[j]["front"], jobs[j]["o"]["order_code"], j))


def _greedy(machines, jobs):
    """حل مبدئي صحيح دايماً: المثبت الأول، بعده العاجل، بعده الأقرب ميعاد."""
    seqs = {m["machine_id"]: _front(jobs, m["machine_id"]) for m in machines}
    placed = {j for s in seqs.values() for j in s}
    rest = sorted((j for j in range(len(jobs)) if j not in placed),
                  key=lambda j: (not jobs[j]["urgent"], jobs[j]["due"], jobs[j]["color"]))
    for j in rest:
        best = min((m for m in machines if m["machine_id"] in jobs[j]["time"]),
                   key=lambda m: _times(m, jobs, seqs[m["machine_id"]] + [j])[j][1])
        seqs[best["machine_id"]].append(j)
    return seqs


def _improve(machines, jobs, cal, seqs, seconds):
    """بحث محلي: ينقل طلب أو مجموعة متتالية لمكان أحسن. بيدي حل كويس بسرعة مهما كتر عدد الطلبات."""
    by_id = {m["machine_id"]: m for m in machines}
    day = max(m["shift_minutes"] for m in machines)
    due = {k: [cal.workdays_until(x["due"]) * m["shift_minutes"] for x in jobs] for k, m in by_id.items()}
    fixed = {k: len(_front(jobs, k)) for k in by_id}
    changed = [[needs_change(a, b) for b in jobs] for a in jobs]

    def cost(k, seq):
        t = tard = urgent = changes = total = 0
        prev = None
        for j in seq:
            x = jobs[j]
            if prev is not None and changed[prev][j]:
                t += by_id[k]["changeover_minutes"]
                changes += 1
            prev = j
            t += x["time"][k][1]
            over = t - due[k][j]
            if over > 0:
                tard += (day + over) * (URGENT_WEIGHT if x["urgent"] else 1)
            urgent += t * x["urgent"]
            total += t
        return tard, urgent, changes, total

    def descend(seqs, costs):
        better = True
        while better and time.monotonic() < stop:
            better = False
            for a in list(seqs):
                i = fixed[a]
                while i < len(seqs[a]):
                    if time.monotonic() >= stop:
                        return
                    best = None
                    for size in (1, 2, 3, 5, 8):
                        block = seqs[a][i:i + size]
                        if len(block) < size:
                            break
                        left = seqs[a][:i] + seqs[a][i + size:]
                        left_cost = cost(a, left)
                        for b in seqs:
                            if any(b not in jobs[j]["time"] for j in block):
                                continue
                            base = left if a == b else seqs[b]
                            old = costs[a] if a == b else tuple(map(sum, zip(costs[a], costs[b])))
                            for p in range(fixed[b], len(base) + 1):
                                seq = base[:p] + block + base[p:]
                                c = cost(b, seq)
                                new = c if a == b else tuple(map(sum, zip(left_cost, c)))
                                gain = tuple(x - y for x, y in zip(new, old))
                                if gain < (best[0] if best else (0, 0, 0, 0)):
                                    best = gain, b, seq, c, left, left_cost
                    if best:
                        _, b, seq, c, left, left_cost = best
                        seqs[a], costs[a] = left, left_cost
                        seqs[b], costs[b] = seq, c
                        better = True
                    else:
                        i += 1

    rng = random.Random(1)
    stop = time.monotonic() + seconds
    total = lambda costs: tuple(map(sum, zip(*costs.values())))
    seqs = dict(seqs)
    costs = {k: cost(k, q) for k, q in seqs.items()}
    descend(seqs, costs)
    best, stale = (total(costs), seqs), 0
    while time.monotonic() < stop and stale < 30:
        trial = {k: list(q) for k, q in best[1].items()}
        for _ in range(4):  # هزة عشوائية للخروج من الحلول المحلية
            movable = [(k, i) for k, q in trial.items() for i in range(fixed[k], len(q))]
            if not movable:
                return best[1]
            k, i = rng.choice(movable)
            j = trial[k].pop(i)
            to = rng.choice(sorted(jobs[j]["time"]))
            trial[to].insert(rng.randint(fixed[to], len(trial[to])), j)
        costs = {k: cost(k, q) for k, q in trial.items()}
        descend(trial, costs)
        stale += 1
        if total(costs) < best[0]:
            best, stale = (total(costs), trial), 0
    return best[1]


def _solve(machines, jobs, cal, time_limit):
    """بيرجع ترتيب كل ماكينة. الأهداف بالترتيب، وكل هدف بيتثبت قبل اللي بعده."""
    seqs = _greedy(machines, jobs)
    if not jobs:
        return seqs, True
    pairs = sum(sum(m["machine_id"] in x["time"] for x in jobs) ** 2 for m in machines)
    if pairs > MAX_PAIRS:  # أكبر من إن CP-SAT يلحق يحلها في الوقت ده، فالوقت كله للبحث المحلي
        return _improve(machines, jobs, cal, seqs, time_limit), False
    seqs = _improve(machines, jobs, cal, seqs, time_limit / 3)
    model = cp_model.CpModel()
    n = len(jobs)
    horizon = sum(max(t[1] for t in x["time"].values()) for x in jobs) + n * max(m["changeover_minutes"] for m in machines)
    end = [model.new_int_var(0, horizon, f"e{j}") for j in range(n)]
    late = [model.new_bool_var(f"l{j}") for j in range(n)]
    tard = [model.new_int_var(0, horizon, f"t{j}") for j in range(n)]
    on = [[] for _ in range(n)]
    changes, arcs_of, on_k, idle_k, due_k = [], {}, {}, {}, {}
    for m in machines:
        k = m["machine_id"]
        mine = [j for j in range(n) if k in jobs[j]["time"]]
        idle = idle_k[k] = model.new_bool_var(f"idle{k}")
        arcs, lit, spans = [(0, 0, idle)], {}, []
        for j in mine:
            dur = jobs[j]["time"][k][1]
            here = model.new_bool_var(f"on{k}_{j}")
            on[j].append(here)
            on_k[k, j] = here
            arcs.append((j + 1, j + 1, ~here))
            model.add_implication(here, ~idle)
            spans.append(model.new_optional_fixed_size_interval_var(end[j] - dur, dur, here, f"i{k}_{j}"))
            due = due_k[k, j] = cal.workdays_until(jobs[j]["due"]) * m["shift_minutes"]
            model.add(tard[j] >= end[j] - due).only_enforce_if(here)
            for i in [None] + [i for i in mine if i != j]:
                b = lit[i, j] = model.new_bool_var(f"a{k}_{i}_{j}")
                arcs.append((0 if i is None else i + 1, j + 1, b))
                gap = 0 if i is None else _setup(m, jobs[i], jobs[j])
                model.add(end[j] >= (0 if i is None else end[i]) + gap + dur).only_enforce_if(b)
                if i is not None and needs_change(jobs[i], jobs[j]):
                    changes.append(b)
            last = lit[j, None] = model.new_bool_var(f"z{k}_{j}")
            arcs.append((j + 1, 0, last))
        model.add_circuit(arcs)
        model.add_no_overlap(spans)
        front = _front(jobs, k)
        for a, b in zip([None] + front, front):
            model.add(lit[a, b] == 1)
        arcs_of[k] = lit
    for j in range(n):
        model.add_exactly_one(on[j])
        model.add(tard[j] == 0).only_enforce_if(~late[j])

    day = max(m["shift_minutes"] for m in machines)
    weight = [URGENT_WEIGHT if x["urgent"] else 1 for x in jobs]
    goals = [sum(w * (day * l + t) for w, l, t in zip(weight, late, tard)),
             sum(e for e, x in zip(end, jobs) if x["urgent"]), sum(changes), sum(end)]
    goals = [g for g in goals if not isinstance(g, int)]
    solver = cp_model.CpSolver()
    solver.parameters.random_seed = 1
    solver.parameters.num_workers = 8
    solver.parameters.max_time_in_seconds = time_limit * 2 / 3 / len(goals)

    proven = True
    for goal in goals:
        model.clear_hints()
        for m in machines:
            k = m["machine_id"]
            used = set(zip([None] + seqs[k], seqs[k] + [None])) if seqs[k] else set()
            for pair, b in arcs_of[k].items():
                model.add_hint(b, pair in used)
            model.add_hint(idle_k[k], not seqs[k])
            for (k2, j), here in on_k.items():
                if k2 == k:
                    model.add_hint(here, j in seqs[k])
            for j, (_, e) in _times(m, jobs, seqs[k]).items():
                over = max(0, e - due_k[k, j])
                model.add_hint(end[j], e)
                model.add_hint(tard[j], over)
                model.add_hint(late[j], over > 0)
        model.minimize(goal)
        status = solver.solve(model)
        proven &= status == cp_model.OPTIMAL
        if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            break  # الوقت خلص: نكمل بآخر ترتيب صحيح
        for k, lit in arcs_of.items():
            following = {i: j for (i, j), b in lit.items() if solver.boolean_value(b)}
            seq, j = [], following.get(None)
            while j is not None:
                seq.append(j)
                j = following[j]
            seqs[k] = seq
        model.add(goal <= round(solver.objective_value))
    return seqs, proven


def build_plan(data, start, days_off=frozenset({4}), time_limit=12.0):
    cal = Calendar(start, days_off)
    active = sorted((m for m in data["machines"] if m["active"]), key=lambda m: m["machine_id"])
    machines = [m for m in active if all(m.get(f) is not None for f in MACHINE_NEEDS)]
    jobs, excluded = _screen(data, machines)
    seqs, proven = _solve(machines, jobs, cal, time_limit)
    out, changeovers, risks = [], 0, {}
    for m in machines:
        k, rows, prev = m["machine_id"], [], None
        for j, (a, b) in _times(m, jobs, seqs[k]).items():
            x = jobs[j]
            o, color = x["o"], x["color"]
            change = prev is not None and needs_change(prev, x)
            prev = x
            finish = cal.clock(m, b, True)
            done_on = cal.day((b - 1) // m["shift_minutes"])  # وردية الليل تبع اليوم اللي بدأت فيه
            risk = "late" if done_on > x["due"] else "tight" if done_on == x["due"] else "ok"
            changeovers += change
            risks.setdefault(o["order_code"], set()).add(risk)
            rows.append(dict(order_code=o["order_code"], customer=o.get("customer"), sku_code=o["sku_code"],
                             piece=x["piece"]["name"], color_code=color, priority=o["priority"], due_date=o["due_date"],
                             sets=x["sets"], count=x["count"], per_run=x["per_run"][k], runs=x["time"][k][0],
                             minutes=b - a, estimated=x["estimated"], start_min=a, end_min=b, start=cal.clock(m, a, False), finish=finish,
                             color_change=change, risk=risk, pinned_machine_id=o.get("pinned_machine_id"),
                             pinned_seq=o.get("pinned_seq")))
        out.append(dict(machine_id=k, changeover_minutes=m["changeover_minutes"], jobs=rows))
    return dict(start_date=cal.day(0).isoformat(), machines=out, excluded=excluded, changeovers=changeovers,
                order_count=len(risks), late_count=sum("late" in r for r in risks.values()), proven=proven,
                incomplete_machines=[dict(machine_id=m["machine_id"]) for m in active if m not in machines],
                uses_sample=bool(jobs) and any(r.get("is_sample") for r in machines + [x["o"] for x in jobs] + [x["s"] for x in jobs]))
