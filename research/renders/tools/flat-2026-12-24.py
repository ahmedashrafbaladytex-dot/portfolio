import math, random, os
OUT = '/tmp/claude-0/s/692673877142/scratchpad/render1224'
random.seed(7)

def svg(w, h, body, bg):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{body}</svg>'

def label(x, y, t, size=14, fill='#6b6259', anchor='start'):
    return f'<text direction="rtl" x="{x}" y="{y}" font-family="IBM Plex Sans Arabic, Noto Sans Arabic, sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{t}</text>'

# ---------- 1) Tamy: cushion 75x55 with 5cm flange + 32mm lace frame (1mm = 1.2px)
def tamy(fabric='#F5F0E6', lace='#E4DCCB', shadow='#D9CFBC', fname='1-tamy.svg', title='طَمي'):
    s = 1.2; m = 60
    W, H = 750*s, 550*s
    b = []
    b.append(f'<rect x="{m}" y="{m}" width="{W}" height="{H}" fill="{fabric}" stroke="{shadow}" stroke-width="1.5"/>')
    fl = 50*s
    b.append(f'<rect x="{m+fl}" y="{m+fl}" width="{W-2*fl}" height="{H-2*fl}" fill="none" stroke="{shadow}" stroke-width="1"/>')
    b.append(f'<rect x="{m+fl-3}" y="{m+fl-3}" width="{W-2*fl+6}" height="{H-2*fl+6}" fill="none" stroke="{shadow}" stroke-width="0.6" stroke-dasharray="3 2"/>')
    fw = 32*s
    x0, y0, x1, y1 = m+fl, m+fl, m+W-fl, m+H-fl
    # see-through: darker bedding behind
    b.append(f'<path d="M{x0},{y0}H{x1}V{y1}H{x0}Z M{x0+fw},{y0+fw}V{y1-fw}H{x1-fw}V{y0+fw}Z" fill="#CFC6B6" fill-rule="evenodd"/>')
    rail = 3*s; wall = 1.8*s
    inner = fw - 2*rail
    def strip(ax, ay, length, horiz):
        out = []
        pos = 0; ci = 0
        while pos < length:
            cw = random.uniform(5, 9)*s
            if pos + cw > length: cw = length - pos
            nrows = random.choice([2, 3, 3, 4])
            cuts = sorted(random.uniform(0.15, 0.85)*inner for _ in range(nrows-1))
            edges = [0] + cuts + [inner]
            for r in range(len(edges)-1):
                a0, a1 = edges[r], edges[r+1]
                jit = lambda: random.uniform(-0.9, 0.9)*s
                pts = [(pos+jit()+wall/2, a0+wall/2+jit()), (pos+cw-wall/2+jit(), a0+wall/2+jit()),
                       (pos+cw-wall/2+jit(), a1-wall/2+jit()), (pos+jit()+wall/2, a1-wall/2+jit())]
                if horiz:
                    P = [(ax+p, ay+rail+q) for p, q in pts]
                else:
                    P = [(ax+rail+q, ay+p) for p, q in pts]
                d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in P) + 'Z'
                out.append(f'<path d="{d}" fill="#CFC6B6" stroke="none"/>')
            ci += 1
            if ci % 16 == 0:
                cx = pos + cw/2; cy = inner/2
                X, Y = (ax+cx, ay+rail+cy) if horiz else (ax+rail+cy, ay+cx)
                out.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="{1.25*s:.1f}" fill="{lace}" stroke="{shadow}" stroke-width="0.4"/>')
            pos += cw
        return out
    # lace body: fill strip with lace colour then punch cells
    b.append(f'<path d="M{x0},{y0}H{x1}V{y1}H{x0}Z M{x0+fw},{y0+fw}V{y1-fw}H{x1-fw}V{y0+fw}Z" fill="{lace}" fill-rule="evenodd"/>')
    b += strip(x0, y0, x1-x0, True)
    b += strip(x0, y1-fw, x1-x0, True)
    b += strip(x0, y0+fw, (y1-y0)-2*fw, False)
    b += strip(x1-fw, y0+fw, (y1-y0)-2*fw, False)
    for (a, c) in [(0, rail), (fw-rail, fw)]:
        b.append(f'<path d="M{x0+a},{y0+a}H{x1-a}V{y1-a}H{x0+a}Z M{x0+c},{y0+c}V{y1-c}H{x1-c}V{y0+c}Z" fill="{lace}" stroke="{shadow}" stroke-width="0.5" fill-rule="evenodd"/>')
    tw = W + 2*m
    RW = W
    # macro inset
    b.append(label(m+RW, m-22, f'{title} — خدادية 75×55 سم · فلانش أكسفورد 5 سم · إطار دانتيل FSL 32 مم مقفول (رسم فني، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, m+H+30, 'خلايا «شقوق الطمي» 5–9 مم · حيطان ساتان 1.8 مم · قضيبين 3 مم · خلية 12 مم بنقطة كل 120 مم · لون في لون · صفر Fill', 13))
    open(os.path.join(OUT, fname), 'w').write(svg(tw, H+2*m+20, ''.join(b), '#EDE8E0'))

# ---------- 2) Nawwaret el-Otn: lace edge 70mm, 500mm section at 2px/mm + pillow strip
def nawwara():
    s = 2.2; m = 50
    pink, rose, mesh, edge = '#E6CFC9', '#C9A9A6', '#DCC2BB', '#D4B8B1'
    L = 500*s
    b = []
    sheetH = 90*s
    b.append(f'<rect x="{m}" y="{m}" width="{L}" height="{sheetH}" fill="{pink}"/>')
    py = m+sheetH
    b.append(f'<rect x="{m}" y="{py}" width="{L}" height="{6*s}" fill="{edge}" rx="{3*s}"/>')
    ly = py+6*s
    lh = 70*s
    # background (bed visible) + mesh
    b.append(f'<rect x="{m}" y="{ly}" width="{L}" height="{lh+6*s}" fill="#F3EEE9"/>')
    # scallop outline path
    sc = 50*s
    pts = [f'M{m},{ly}']
    x = m
    pts.append(f'L{m},{ly+lh-14*s}')
    while x < m+L-1:
        pts.append(f'Q{x+sc*0.25},{ly+lh-14*s} {x+sc/2},{ly+lh}')
        pts.append(f'Q{x+sc*0.75},{ly+lh-14*s} {x+sc},{ly+lh-14*s}')
        x += sc
    pts.append(f'L{m+L},{ly}Z')
    d = ' '.join(pts)
    b.append(f'<defs><pattern id="mesh" width="{4*s}" height="{4*s}" patternUnits="userSpaceOnUse"><path d="M0,0L{4*s},{4*s}M{4*s},0L0,{4*s}" stroke="{mesh}" stroke-width="0.9"/></pattern></defs>')
    b.append(f'<path d="{d}" fill="url(#mesh)" stroke="{edge}" stroke-width="{3*s}" stroke-linejoin="round"/>')
    def flower(cx, cy, r):
        g = []
        for layer, (rr, col, rot) in enumerate([(r, pink, 0), (r*0.68, '#EAD6D1', 36)]):
            for k in range(5):
                a = math.radians(rot + k*72 - 90)
                px, py2 = cx+math.cos(a)*rr*0.55, cy+math.sin(a)*rr*0.55
                g.append(f'<ellipse cx="{px:.1f}" cy="{py2:.1f}" rx="{rr*0.42:.1f}" ry="{rr*0.55:.1f}" transform="rotate({math.degrees(a)+90:.1f} {px:.1f} {py2:.1f})" fill="{col}" stroke="{edge}" stroke-width="0.8"/>')
                # satin direction lines
                for t in (-0.18, 0, 0.18):
                    g.append(f'<line x1="{cx+math.cos(a+t)*rr*0.2:.1f}" y1="{cy+math.sin(a+t)*rr*0.2:.1f}" x2="{cx+math.cos(a+t)*rr*0.92:.1f}" y2="{cy+math.sin(a+t)*rr*0.92:.1f}" stroke="{edge}" stroke-width="0.35" opacity="0.6"/>')
        g.append(f'<circle cx="{cx}" cy="{cy}" r="{4*s}" fill="{rose}"/>')
        for k in range(5):
            a = math.radians(k*72)
            g.append(f'<circle cx="{cx+math.cos(a)*2.2*s:.1f}" cy="{cy+math.sin(a)*2.2*s:.1f}" r="{0.6*s}" fill="{pink}"/>')
        return g
    def leaf(cx, cy, size, ang):
        g = [f'<g transform="translate({cx},{cy}) rotate({ang})">']
        for k, a in enumerate((-35, 0, 35)):
            g.append(f'<ellipse cx="0" cy="{-size*0.35}" rx="{size*0.18}" ry="{size*0.38}" transform="rotate({a})" fill="{pink}" stroke="{edge}" stroke-width="0.8"/>')
        g.append(f'<line x1="0" y1="0" x2="0" y2="{-size*0.7}" stroke="{edge}" stroke-width="0.7"/></g>')
        return g
    i = 0; x = m + 25*s
    while x < m+L:
        tall = (i % 2 == 0)
        stem = (52 if tall else 38)*s
        base = ly + lh - 18*s
        top = base - stem + 18*s
        b.append(f'<path d="M{x},{base} Q{x+3*s},{(base+top)/2} {x},{top}" stroke="{edge}" stroke-width="{1.4*s}" fill="none"/>')
        b += leaf(x+1*s, (base+top)/2+6*s, 16*s, 60 if tall else -60)
        b += flower(x, top, 18*s if tall else 14*s)
        b.append(f'<ellipse cx="{x+25*s}" cy="{base-6*s}" rx="{2.4*s}" ry="{3.5*s}" fill="{pink}" stroke="{edge}" stroke-width="0.8"/>')
        x += 50*s; i += 1
    tw = L+2*m
    RW = L
    b.append(label(m+RW, m-18, 'نوّارة القطن — حرف دانتيل FSL 70 مم ورا بايبينج 6 مم (قطاع 50 سم، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, ly+lh+40*s, 'عيدان منفصلة 52/38 مم كل 50 مم · وردة واحدة 36 مم بطبقتين ساتان · عين #C9A9A6 · ورقة 3 فصوص · سنون مدببة كل 50 مم · لونين · صفر Fill', 13))
    open(os.path.join(OUT, '2-nawwara.svg'), 'w').write(svg(tw, ly+lh+60*s, ''.join(b), '#EDE8E0'))

# ---------- 3) Mesht el-Nol: band, 300mm at 3px/mm
def mesht():
    s = 3.2; m = 50
    fab, lace, tuck = '#EFE7DC', '#A78C74', '#E2D7C8'
    L = 300*s
    b = []
    H = 110*s
    b.append(f'<rect x="{m}" y="{m}" width="{L}" height="{H}" fill="{fab}"/>')
    y = m + 12*s
    def tucks(y):
        g = []
        for k in range(3):
            yy = y + k*10*s
            g.append(f'<rect x="{m}" y="{yy}" width="{L}" height="{4*s}" fill="{tuck}"/>')
            g.append(f'<line x1="{m}" y1="{yy+4*s}" x2="{m+L}" y2="{yy+4*s}" stroke="#CDBFAE" stroke-width="1.6"/>')
            g.append(f'<line x1="{m}" y1="{yy+0.6*s}" x2="{m+L}" y2="{yy+0.6*s}" stroke="#F7F1E8" stroke-width="1"/>')
        return g
    b += tucks(y)
    iy = y + 34*s
    ih = 22*s
    b.append(f'<rect x="{m}" y="{iy}" width="{L}" height="{ih}" fill="#CBBDA9"/>')
    r = 2.5*s
    b.append(f'<rect x="{m}" y="{iy}" width="{L}" height="{r}" fill="{lace}"/>')
    b.append(f'<rect x="{m}" y="{iy+ih-r}" width="{L}" height="{r}" fill="{lace}"/>')
    x = m + 2*s; n = 0
    while x < m+L:
        b.append(f'<rect x="{x}" y="{iy+r}" width="{1.6*s}" height="{ih-2*r}" fill="{lace}"/>')
        x += 4*s; n += 1
    b.append(f'<line x1="{m}" y1="{iy+ih/2}" x2="{m+L}" y2="{iy+ih/2}" stroke="#8E745E" stroke-width="{0.5*s}"/>')
    x = m + 20*s
    while x < m+L:
        b.append(f'<rect x="{x-4*s}" y="{iy+ih/2-2*s}" width="{10*s}" height="{4*s}" rx="{1*s}" fill="{lace}" stroke="#8E745E" stroke-width="0.8"/>')
        x += 40*s
    b += tucks(iy + ih + 8*s)
    tw = L+2*m
    RW = L
    b.append(label(m+RW, m-18, 'مِشط النول — 3 كسرات 4 مم + شريط إنسرشن FSL 22 مم + 3 كسرات (قطاع 30 سم، مقياس حقيقي)', 16, '#4a443d'))
    b.append(label(m+RW, m+H+30, 'سنون ساتان 1.6 مم كل 4 مم · خط لحمة في النص · عقدة 4 مم تلم 3 سنون كل 40 مم · لون خيط واحد #A78C74 على #EFE7DC', 13))
    open(os.path.join(OUT, '3-mesht.svg'), 'w').write(svg(tw, H+2*m+20, ''.join(b), '#EDE8E0'))

# ---------- 4) Wara2 el-Gawafa: 36x36 half-drop tile shown 2x2 (720mm) at 1.2px/mm
def gawafa():
    s = 1.25; m = 50
    ground, cap, stone = '#F5F0E6', '#A78C74', '#A2A3A0'
    T = 360
    random.seed(11)
    # place leaves in one tile with min spacing 40mm between centres+size
    leaves = []
    tries = 0
    while len(leaves) < 14 and tries < 5000:
        tries += 1
        x, y = random.uniform(0, T), random.uniform(0, T)
        ln = random.uniform(30, 40)
        ok = True
        for (a, c, l2, _) in leaves:
            for dx in (-T, 0, T):
                for dy in (-T, 0, T):
                    if math.hypot(x-(a+dx), y-(c+dy)) < (ln+l2)/2 + 40:
                        ok = False
        if ok:
            leaves.append((x, y, ln, random.uniform(-30, 30) + random.choice([0, 180])))
    dots = [(random.uniform(0, T), random.uniform(0, T)) for _ in range(10)]
    def leafsvg(x, y, ln, ang):
        w = ln*0.42
        g = [f'<g transform="translate({x*s:.1f},{y*s:.1f}) rotate({ang:.1f}) scale({s})">']
        g.append(f'<path d="M0,{ln/2} C{w*0.9},{ln*0.25} {w*0.8},{-ln*0.3} 0,{-ln/2} C{-w*0.8},{-ln*0.3} {-w*0.9},{ln*0.25} 0,{ln/2}Z" fill="none" stroke="{cap}" stroke-width="0.8"/>')
        g.append(f'<line x1="0" y1="{ln/2+5}" x2="0" y2="{-ln/2+2}" stroke="{stone}" stroke-width="0.5"/>')
        for k in range(1, 7):
            yy = ln/2 - k*ln/7.5
            sp = w*0.75*math.sin(math.pi*k/7.5)
            g.append(f'<line x1="0" y1="{yy:.1f}" x2="{sp:.1f}" y2="{yy-ln*0.08:.1f}" stroke="{stone}" stroke-width="0.5"/>')
            g.append(f'<line x1="0" y1="{yy:.1f}" x2="{-sp:.1f}" y2="{yy-ln*0.08:.1f}" stroke="{stone}" stroke-width="0.5"/>')
        g.append('</g>')
        return ''.join(g)
    W = 2*T*s
    RW = W
    body = [f'<rect x="{m}" y="{m}" width="{W}" height="{W}" fill="{ground}"/>', f'<g transform="translate({m},{m})"><clipPath id="c"><rect width="{W}" height="{W}"/></clipPath><g clip-path="url(#c)">']
    for col in range(-1, 3):
        for row in range(-1, 3):
            ox = col*T; oy = row*T + (T/2 if col % 2 else 0)
            for (x, y, ln, ang) in leaves:
                body.append(leafsvg(x+ox, y+oy, ln, ang))
            for (x, y) in dots:
                body.append(f'<circle cx="{(x+ox)*s:.1f}" cy="{(y+oy)*s:.1f}" r="{1*s}" fill="{cap}"/>')
    body.append('</g></g>')
    # repeat guide
    body.append(f'<rect x="{m}" y="{m}" width="{T*s}" height="{T*s}" fill="none" stroke="#C9BBA9" stroke-dasharray="6 4"/>')
    body.append(label(m+RW, m-18, 'ورق الجوافة — طباعة روتاري سلندرين · تكرار 36×36 سم نص نقلة (المعروض 72×72 سم، مقياس حقيقي)', 16, '#4a443d'))
    body.append(label(m+RW, m+W+30, 'ورقة واحدة 30–40 مم · كونتور 0.8 مم #A78C74 · عروق 0.5 مم #A2A3A0 · مسافة 40 مم على الأقل · أرضية #F5F0E6 · المربع المتقطع = تكرار واحد', 13))
    open(os.path.join(OUT, '4-gawafa.svg'), 'w').write(svg(W+2*m, W+2*m+30, ''.join(body), '#EDE8E0'))

tamy(); nawwara(); mesht(); gawafa()
print('ok')
