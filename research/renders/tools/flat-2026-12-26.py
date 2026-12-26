import math, random, os
OUT = os.path.dirname(os.path.abspath(__file__))
random.seed(3)

def svg(w, h, body, bg='#EDE8E0'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{body}</svg>'

def label(x, y, t, size=14, fill='#6b6259'):
    return f'<text direction="rtl" x="{x}" y="{y}" font-family="IBM Plex Sans Arabic, Noto Sans Arabic, sans-serif" font-size="{size}" fill="{fill}">{t}</text>'

# 1) Gadeela: 60x54 cm section (4 columns), 1.6 px/mm
def gadeela():
    s = 1.6; m = 50
    W, H = 600, 540
    ground, deep = '#A78C74', '#6B5646'
    b = [f'<rect x="{m}" y="{m}" width="{W*s}" height="{H*s}" fill="{ground}"/>']
    # granite speckle
    for _ in range(9000):
        x, y = random.uniform(0, W), random.uniform(0, H)
        c = random.choice(['#9C826B', '#B0957D', '#A18770'])
        b.append(f'<rect x="{m+x*s:.1f}" y="{m+y*s:.1f}" width="{s*0.8:.1f}" height="{s*0.8:.1f}" fill="{c}"/>')
    for ci in range(4):
        cx = 75 + ci*150
        for strand in (0, 1):
            pts = []
            for yy in range(0, H+1, 3):
                ph = (yy/90.0)*math.pi + strand*math.pi
                pts.append((cx + math.sin(ph)*12.5, yy))
            # draw strand as thick path 20mm
            d = 'M' + ' L'.join(f'{m+x*s:.1f},{m+y*s:.1f}' for x, y in pts)
            b.append(f'<path d="{d}" stroke="{deep}" stroke-width="{22*s}" fill="none" stroke-linecap="butt"/>')
            b.append(f'<path d="{d}" stroke="#B49A82" stroke-width="{19*s}" fill="none"/>')
            b.append(f'<path d="{d}" stroke="#BCA28A" stroke-width="{9*s}" fill="none" opacity="0.7"/>')
        # redraw over-crossing segments of strand 0 every other half period for twist effect
        for k in range(0, H//90 + 1):
            y0 = k*90
            seg = []
            for yy in range(y0-20, y0+21, 2):
                if 0 <= yy <= H:
                    ph = (yy/90.0)*math.pi + (k % 2)*math.pi
                    seg.append((cx + math.sin(ph)*12.5, yy))
            if len(seg) > 2:
                d = 'M' + ' L'.join(f'{m+x*s:.1f},{m+y*s:.1f}' for x, y in seg)
                b.append(f'<path d="{d}" stroke="{deep}" stroke-width="{22*s}" fill="none"/>')
                b.append(f'<path d="{d}" stroke="#B49A82" stroke-width="{19*s}" fill="none"/>')
                b.append(f'<path d="{d}" stroke="#BCA28A" stroke-width="{9*s}" fill="none" opacity="0.7"/>')
    RW = W*s
    b.append(label(m+RW, m-18, 'جَديلة — كوفرتة جاكار كافيه · أعمدة حبل شنيل 45 مم كل 15 سم على أرضية كريب (قطاع 60×54 سم، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, m+H*s+30, 'شريطين 20 مم بيتقاطعوا كل 90 مم · خط غاطس #6B5646 · أرضية Granité #A78C74 · لونين · تكرار 15×18 سم', 13))
    open(os.path.join(OUT, '2-gadeela.svg'), 'w').write(svg(W*s+2*m, H*s+2*m+20, ''.join(b)))

# 2) Zaghab: 60x72 cm (2x2 half-drop of 30x36), 1.3 px/mm
def zaghab():
    s = 1.3; m = 50
    TW, TH = 300, 360
    W, H = 600, 720
    ground, light = '#A2A3A0', '#EDECE8'
    b = [f'<rect x="{m}" y="{m}" width="{W*s}" height="{H*s}" fill="{ground}"/>', f'<clipPath id="c"><rect x="{m}" y="{m}" width="{W*s}" height="{H*s}"/></clipPath><g clip-path="url(#c)">']
    motif = [(90, 120, 62, 120, 1), (230, 300, 55, 95, -1)]
    seeds = [(180, 60), (40, 260), (260, 150)]
    def head(x, y, r, stem, side):
        g = []
        X = lambda v: m+v*s
        g.append(f'<path d="M{X(x)},{X(y)} Q{X(x+side*6)},{X(y+stem/2)} {X(x+side*3)},{X(y+stem)}" stroke="{light}" stroke-width="{1.5*s}" fill="none"/>')
        lx, ly = x+side*3, y+stem
        g.append(f'<path d="M{X(lx)},{X(ly)} q{side*8*s},{-6*s} {side*14*s},{-22*s} q{-side*2*s},{8*s} {-side*14*s},{22*s}Z" fill="{light}"/>')
        for k in range(24):
            a = 2*math.pi*k/24
            ex, ey = x+math.cos(a)*r/2, y+math.sin(a)*r/2
            g.append(f'<line x1="{X(x)}" y1="{X(y)}" x2="{X(ex):.1f}" y2="{X(ey):.1f}" stroke="{light}" stroke-width="{0.5*s}"/>')
            for t in range(5):
                aa = a + (t-2)*0.18
                g.append(f'<line x1="{X(ex):.1f}" y1="{X(ey):.1f}" x2="{X(ex+math.cos(aa)*3.5):.1f}" y2="{X(ey+math.sin(aa)*3.5):.1f}" stroke="{light}" stroke-width="{0.45*s}"/>')
        g.append(f'<circle cx="{X(x)}" cy="{X(y)}" r="{4*s}" fill="{light}"/>')
        return g
    def seed(x, y):
        X = lambda v: m+v*s
        g = [f'<line x1="{X(x)}" y1="{X(y)}" x2="{X(x+3)}" y2="{X(y+8)}" stroke="{light}" stroke-width="{0.5*s}"/>']
        for k in range(7):
            a = -math.pi/2 + (k-3)*0.28
            g.append(f'<line x1="{X(x)}" y1="{X(y)}" x2="{X(x+math.cos(a)*5):.1f}" y2="{X(y+math.sin(a)*5):.1f}" stroke="{light}" stroke-width="{0.45*s}"/>')
        return g
    for col in range(-1, 3):
        for row in range(-1, 3):
            ox, oy = col*TW, row*TH + (TH/2 if col % 2 else 0)
            for (x, y, r, st, sd) in motif:
                b += head(x+ox, y+oy, r, st, sd)
            for (x, y) in seeds:
                b += seed(x+ox, y+oy)
    b.append('</g>')
    b.append(f'<rect x="{m}" y="{m}" width="{TW*s}" height="{TH*s}" fill="none" stroke="#C9C9C5" stroke-dasharray="6 4"/>')
    RW = W*s
    b.append(label(m+RW, m-18, 'زَغَب — كوفرتة جاكار رمادي · راس هندباء 55–65 مم لحمة إضافية مقصوصة (المعروض 60×72 سم، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, m+H*s+30, '24 شعاع بشواشي 3–5 مم · ساق 1.5 مم وورقة واحدة · 2–3 بذور طايرة · نص نقلة 30×36 سم (المربع المتقطع) · #EDECE8 على #A2A3A0', 13))
    open(os.path.join(OUT, '3-zaghab.svg'), 'w').write(svg(W*s+2*m, H*s+2*m+20, ''.join(b)))

# 3) Habb el-Teen: 64x64 cm (2x2 half-drop 32x32), 1.5 px/mm
def habb():
    s = 1.5; m = 50
    T = 320; W = 640
    ground, line, fill = '#EFE7DC', '#6B5646', '#A78C74'
    random.seed(21)
    items = []
    tries = 0
    while len(items) < 11 and tries < 4000:
        tries += 1
        x, y = random.uniform(0, T), random.uniform(0, T)
        kind = 'half' if len(items) < 8 else 'whole'
        sz = random.uniform(28, 34) if kind == 'half' else 20
        if all(min(math.hypot(x-a-dx, y-c-dy) for dx in (-T, 0, T) for dy in (-T, 0, T)) > 60 for a, c, _, _, _ in items):
            items.append((x, y, sz, kind, random.uniform(-35, 35)))
    def fig(x, y, sz, kind, ang):
        g = [f'<g transform="translate({m+x*s:.1f},{m+y*s:.1f}) rotate({ang:.1f}) scale({s})">']
        w, h = sz*0.8, sz
        path = f'M0,{-h/2} C{w*0.25},{-h*0.35} {w*0.55},{-h*0.05} {w*0.5},{h*0.2} C{w*0.45},{h*0.45} {-w*0.45},{h*0.45} {-w*0.5},{h*0.2} C{-w*0.55},{-h*0.05} {-w*0.25},{-h*0.35} 0,{-h/2}Z'
        g.append(f'<path d="{path}" fill="none" stroke="{line}" stroke-width="0.8"/>')
        g.append(f'<line x1="0" y1="{-h/2}" x2="{2}" y2="{-h/2-4}" stroke="{line}" stroke-width="0.8"/>')
        if kind == 'half':
            g.append(f'<path d="M0,{-h*0.3} C{w*0.3},{-h*0.1} {w*0.3},{h*0.3} 0,{h*0.33} C{-w*0.3},{h*0.3} {-w*0.3},{-h*0.1} 0,{-h*0.3}Z" fill="none" stroke="{fill}" stroke-width="0.6"/>')
            rnd = random.Random(int(x*100))
            for _ in range(22):
                a = rnd.uniform(0, 2*math.pi); r = rnd.uniform(0, 0.8)
                g.append(f'<circle cx="{math.cos(a)*r*w*0.25:.1f}" cy="{h*0.05+math.sin(a)*r*h*0.25:.1f}" r="0.6" fill="{fill}"/>')
        g.append('</g>')
        return ''.join(g)
    b = [f'<rect x="{m}" y="{m}" width="{W*s}" height="{W*s}" fill="{ground}"/>', f'<clipPath id="c"><rect x="{m}" y="{m}" width="{W*s}" height="{W*s}"/></clipPath><g clip-path="url(#c)">']
    for col in range(-1, 3):
        for row in range(-1, 3):
            ox, oy = col*T, row*T + (T/2 if col % 2 else 0)
            for (x, y, sz, k, a) in items:
                b.append(fig(x+ox, y+oy, sz, k, a))
    b.append('</g>')
    b.append(f'<rect x="{m}" y="{m}" width="{T*s}" height="{T*s}" fill="none" stroke="#C9BBA9" stroke-dasharray="6 4"/>')
    RW = W*s
    b.append(label(m+RW, m-18, 'حبّ التين — طباعة روتاري سلندرين · تكرار 32×32 سم نص نقلة (المعروض 64×64 سم، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, m+W*s+30, 'تين مقطوع 28–34 مم بخط 0.8 مم #6B5646 وبذور #A78C74 · تينة كاملة 20 مم · تغطية حوالي 10% · أرضية #EFE7DC', 13))
    open(os.path.join(OUT, '4-habb-elteen.svg'), 'w').write(svg(W*s+2*m, W*s+2*m+20, ''.join(b)))

gadeela(); zaghab(); habb()
print('ok')
