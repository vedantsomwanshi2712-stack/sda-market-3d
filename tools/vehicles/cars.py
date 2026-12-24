"""Cars and the bus. Shapes follow common Delhi types at their real sizes; badges are left off and every number plate is invented."""
import numpy as np

from kit import Body, Paint, box, cut, grid, out, smooth, spun, tube

GLASS, DARK, LINE = (17, 21, 23), (17, 17, 18), (12, 12, 13)

CARS = {
    # A small sedan and hatchback, a tall old hatchback, a compact SUV and a family carrier: the usual mix outside the market.
    'sedan': dict(l=3.995, w=1.735, h=1.515, wheels=(1.24, -1.21), r=0.300, bottom=0.19, belt=((1.0, 0.93), (-1.2, 1.0)), pillars=(0.02, -0.80), glass_end=-1.16, plate='DL 0C AZ 0147', commercial=False, trim='strip',
                  top=[(2.0, 0.66), (1.93, 0.745), (1.55, 0.875), (0.99, 0.985), (0.28, 1.405), (-0.02, 1.49), (-0.45, 1.515), (-0.86, 1.455), (-1.42, 1.115), (-1.62, 1.075), (-1.94, 1.045), (-2.0, 0.92)], screen=(0.98, 0.20), rear=(-0.90, -1.40), tail='boot'),
    'hatch': dict(l=3.86, w=1.735, h=1.53, wheels=(1.225, -1.225), r=0.305, bottom=0.19, belt=((1.0, 0.95), (-1.4, 1.04)), pillars=(0.02, -0.82), glass_end=-1.30, plate='DL 0C BX 0382', commercial=False, trim='plain',
                  top=[(1.93, 0.66), (1.87, 0.76), (1.5, 0.90), (0.98, 1.0), (0.27, 1.42), (-0.03, 1.505), (-0.5, 1.53), (-1.15, 1.475), (-1.46, 1.40), (-1.78, 1.06), (-1.90, 0.94), (-1.93, 0.80)], screen=(0.97, 0.19), rear=(-1.45, -1.77), tail='hatch'),
    'tall': dict(l=3.565, w=1.525, h=1.59, wheels=(1.17, -1.21), r=0.272, bottom=0.18, belt=((0.9, 0.97), (-1.4, 1.0)), pillars=(-0.08, -0.86), glass_end=-1.42, plate='DL 0C KM 0916', commercial=False, trim='strip',
                 top=[(1.78, 0.68), (1.73, 0.79), (1.45, 0.90), (0.98, 0.99), (0.38, 1.44), (0.10, 1.55), (-0.45, 1.59), (-1.25, 1.55), (-1.52, 1.47), (-1.70, 1.04), (-1.76, 0.95), (-1.78, 0.80)], screen=(0.97, 0.30), rear=(-1.53, -1.70), tail='hatch'),
    'suv': dict(l=4.30, w=1.79, h=1.635, wheels=(1.33, -1.28), r=0.345, bottom=0.23, belt=((1.1, 1.05), (-1.5, 1.12)), pillars=(0.02, -0.88), glass_end=-1.62, plate='DL 0C TR 0651', commercial=False, trim='clad',
                top=[(2.15, 0.80), (2.10, 0.93), (1.75, 1.03), (1.05, 1.10), (0.36, 1.50), (0.05, 1.60), (-0.5, 1.635), (-1.45, 1.585), (-1.72, 1.52), (-2.0, 1.13), (-2.10, 1.02), (-2.15, 0.86)], screen=(1.04, 0.28), rear=(-1.73, -1.99), tail='hatch'),
    'carrier': dict(l=4.735, w=1.83, h=1.795, wheels=(1.44, -1.31), r=0.350, bottom=0.21, belt=((1.2, 1.05), (-1.9, 1.09)), pillars=(0.10, -0.86), glass_end=-1.98, plate='DL 0T CB 0274', commercial=True, trim='chrome',
                    top=[(2.36, 0.80), (2.31, 0.93), (1.98, 1.05), (1.33, 1.16), (0.55, 1.62), (0.22, 1.74), (-0.4, 1.795), (-1.7, 1.75), (-2.02, 1.67), (-2.24, 1.12), (-2.32, 1.02), (-2.36, 0.86)], screen=(1.32, 0.46), rear=(-2.03, -2.23), tail='hatch'),
}


def car(c):
    P = Paint()
    L, W, half = c['l'], c['w'] / 2, c['l'] / 2
    P.view('side', (0, 0, 1024, 400), (-half - 0.02, 0.1), (half + 0.02, 0.1 + (L + 0.04) * 396 / 1020))
    P.view('top', (0, 400, 1024, 368), (-half - 0.02, -W - 0.03), (half + 0.02, W + 0.03))
    P.view('front', (0, 768, 400, 256), (-W - 0.02, 0.1), (W + 0.02, 0.1 + (2 * W + 0.04) * 252 / 396))
    P.view('back', (400, 768, 400, 256), (-W - 0.02, 0.1), (W + 0.02, c['h'] + 0.04))      # up to the roof, so the rear window fits; squeezed a little
    R = c['r']
    P.view('wheel', (800, 768, 224, 224), (-R, -R), (R, R))
    prof = smooth(sorted(c['top']), 2)
    top = lambda z: np.interp(z, prof[:, 0], prof[:, 1])
    (z1, b1), (z0, b0) = c['belt']
    belt = lambda z: np.interp(z, [z0, z1], [b0, b1])
    low = lambda z: c['bottom'] + 0.05 * np.clip((abs(z) - half + 0.7) / 0.7, 0, 1) ** 2
    plan = lambda z: 1 - 0.055 * np.clip((z - 1.0) / (half - 1.0), 0, 1) ** 2.2 - 0.06 * np.clip((-z - 1.1) / (half - 1.1), 0, 1) ** 2.2
    cabin = lambda y, w, b: w * 0.968 - np.clip(y - b, 0, None) * 0.27 - np.clip(y - b, 0, None) ** 2 * 0.16

    def nose(x, y, end):
        """How far the ends fall back from the longest point."""
        h = (np.abs(x) / W) ** 3.4 * (0.25 if end > 0 else 0.16)
        mid = 0.47
        return h + np.where(y > mid, (y - mid) ** 2 * (0.75 if end > 0 else 0.30), (mid - y) ** 2 * 1.1)

    M_side, M_glass = 8, 7

    def half_ring(z):
        w, yb, yt = W * plan(z), low(z), top(z)
        b = min(belt(z), yt - 0.055)
        out_ = [(0, yb), (w * 0.45, yb), (w * 0.86, yb), (w * 0.935, yb + 0.02), (w * 0.962, yb + 0.07)]
        for s in np.linspace(0, 1, M_side + 1)[1:]:
            y = yb + 0.07 + (b - yb - 0.07) * s
            out_.append((w * (1 - 0.034 * ((s - 0.52) / 0.52) ** 2), y))
        r = min(0.075, (yt - b) * 0.6)
        for s in np.linspace(0, 1, M_glass)[1:]:
            y = b + (yt - 0.03 - r - b) * s
            out_.append((cabin(y, w, b), y))
        x0, y0 = out_[-1]
        x2, y2 = cabin(yt, w, b) - 0.11, yt - 0.03
        cx, cy = x0 - 0.012, y2 - 0.004
        for s in (0.3, 0.55, 0.8, 1):
            out_.append(((1 - s) ** 2 * x0 + 2 * s * (1 - s) * cx + s * s * x2, (1 - s) ** 2 * y0 + 2 * s * (1 - s) * cy + s * s * y2))
        for s in np.linspace(1, 0, 6)[1:]:
            out_.append((x2 * s, yt - 0.03 * s * s))
        return np.array(out_)
    zs = np.unique(np.concatenate([np.linspace(-half, half, 45), np.linspace(-half, -half + 0.3, 6), np.linspace(half - 0.3, half, 6)]))
    rings = []

    def warp(x, y, z):
        f, b = np.clip((z - (half - 0.85)) / 0.85, 0, 1) ** 1.6, np.clip((-half + 0.7 - z) / 0.7, 0, 1) ** 1.6
        return z - nose(x, y, 1) * f + nose(x, y, -1) * b
    for z in zs:
        h = half_ring(z)
        x, y = np.concatenate([h[:, 0], -h[-2:0:-1, 0]]), np.concatenate([h[:, 1], h[-2:0:-1, 1]])
        rings.append(np.stack([x, y, warp(x, y, z)], 1))
    n = len(rings[0])
    pts, faces = list(np.concatenate(rings)), grid(n, len(rings), True)
    m = n // 2 + 1
    for end, ring in ((0, rings[0]), (len(rings) - 1, rings[-1])):
        rows, C = [], 9
        for i in range(m):
            x, y = ring[i][0], ring[i][1]
            row = []
            for k in range(C):
                if k == 0:
                    row.append(end * n + i)
                elif k == C - 1:
                    row.append(end * n + (n - i) % n)
                elif x < 1e-6:
                    row.append(end * n + i)
                else:
                    xx = x * (1 - 2 * k / (C - 1))
                    pts.append(np.array([xx, y, warp(xx, y, zs[end and -1])]))
                    row.append(len(pts) - 1)
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for k in range(C - 1):
                f = list(dict.fromkeys([a[k], a[k + 1], b[k + 1], b[k]]))
                if len(f) > 2:
                    faces.append(f if end == 0 else f[::-1])
    faces = out(pts, faces)
    wheels, RA = c['wheels'], R + 0.05
    tools = []
    for zw in wheels:
        for s in (1, -1):
            t = np.arange(36) / 36 * 2 * np.pi
            a = np.stack([np.full(36, s * (W - 0.27)), R + 0.012 + RA * np.sin(t), zw + RA * np.cos(t)], 1)
            b = a + [s * 0.6, 0, 0]
            f = [[i, (i + 1) % 36, 36 + (i + 1) % 36, 36 + i] for i in range(36)] + [list(range(36))[::-1], list(range(36, 72))]
            tools.append((np.concatenate([a, b]), f))
    pts, faces = cut(np.array(pts), faces, tools)

    def look(p, nrm):
        q = p.mean(0)
        for zw in wheels:
            if np.hypot(p[:, 2] - zw, p[:, 1] - R - 0.012).max() < RA + 0.002 and abs(q[0]) > W - 0.3:
                return 'under', None
        if nrm[1] < -0.7 or (q[1] < c['bottom'] + 0.03 and nrm[1] < 0):
            return 'under', None
        if nrm[2] > 0.62 and q[2] > half - 0.75:
            return 'front', np.stack([p[:, 0], p[:, 1]], 1)
        if nrm[2] < (-0.56 if c['tail'] == 'boot' else -0.24) and q[2] < -half + 0.75:
            return 'back', np.stack([-p[:, 0], p[:, 1]], 1)
        if abs(nrm[0]) > max(nrm[1], 0) * 1.0 and abs(nrm[0]) > 0.5:
            return 'side', np.stack([p[:, 2], p[:, 1]], 1)
        if nrm[1] > 0.3 or abs(nrm[0]) < 0.5:
            return 'top', np.stack([p[:, 2], p[:, 0]], 1)
        return 'side', np.stack([p[:, 2], p[:, 1]], 1)

    # ---------- paint ----------
    coat = dict(colour=(228, 228, 228), dye=1, rough=0.12, metal=0)
    for v in ('side', 'top', 'front', 'back'):
        P.fill(v, **coat)
    glass, black, gap = dict(colour=GLASS, dye=0, rough=0.04), dict(colour=DARK, dye=0, rough=0.5), dict(colour=LINE, dye=0.0, rough=0.7, relief=-3)
    chrome = dict(colour=(200, 202, 205), dye=0, rough=0.14, metal=1)
    zz = np.linspace(-half, half, 160)
    prof2 = np.stack([zz, top(zz)], 1)
    d = np.gradient(prof2, axis=0)
    nn = np.stack([d[:, 1], -d[:, 0]], 1) / np.linalg.norm(d, axis=1, keepdims=True)
    inner = lambda k: [tuple(q) for q in prof2 + nn * k if q[1] > belt(q[0]) + 0.012 and q[0] > c['glass_end'] + (0.115 - k)]

    def window(k):
        u = inner(k)
        a, b = u[0], u[-1]
        return [(max(a[0], c['glass_end'] + 0.115 - k) - 0.0, belt(a[0]) + 0.115 - k)] + u + [(b[0] + 0.02, belt(b[0]) + 0.115 - k)]
    P.poly('side', window(0.088), **{**black, 'relief': -2})
    P.poly('side', window(0.103), **glass)
    zb, zc = c['pillars']
    for q, r in ((0.16, 0.10), (-0.60, 0.10)):      # head rests behind the glass
        P.oval('side', (q - 0.05, belt(q) + 0.15), 0.07, 0.10, blur=5, colour=(38, 40, 42))
        P.poly('side', [(q - 0.18, belt(q)), (q - 0.13, belt(q) + 0.10), (q + 0.02, belt(q) + 0.10), (q + 0.06, belt(q))], blur=6, colour=(34, 36, 38))
    P.poly('side', [(zb - 0.045, belt(zb)), (zb - 0.03, top(zb)), (zb + 0.03, top(zb)), (zb + 0.045, belt(zb))], colour=(15, 15, 16), rough=0.3, relief=0)
    P.poly('side', [(zc - 0.02, belt(zc)), (zc - 0.10, top(zc)), (zc - 0.06, top(zc)), (zc + 0.02, belt(zc))], colour=(15, 15, 16), rough=0.35, relief=0)
    if c['trim'] == 'chrome':
        P.line('side', [(z, belt(z) + 0.008) for z in np.linspace(c['glass_end'] + 0.02, z1 - 0.12, 20)], 0.014, **chrome)
    zf, zr = wheels
    front_edge, sill = zf - RA - 0.10, c['bottom'] + 0.115
    P.line('side', [(zb, top(zb) - 0.08), (zb, 0.62), (zb - 0.015, sill)], 0.006, **gap)
    P.line('side', [(front_edge + 0.10, belt(front_edge) + 0.01), (front_edge + 0.02, 0.80), (front_edge, sill)], 0.006, **gap)
    P.line('side', [(zc - 0.03, belt(zc) + 0.02), (zr + RA + 0.02, 0.86), (zr + RA + 0.035, 0.66), (zr + RA + 0.10, 0.48), (zr + RA + 0.16, sill)], 0.006, **gap)
    P.line('side', [(front_edge, sill), (zr + RA + 0.16, sill)], 0.006, **gap)
    crease = [(half - 0.35, 0.80), (0.5, belt(0) - 0.13), (-half + 0.25, belt(-1.2) - 0.09)]
    P.line('side', smooth(crease, 3), 0.05, blur=7, relief=4.5, add=True)
    P.line('side', [(front_edge - 0.05, 0.42), (zr + RA + 0.18, 0.45)], 0.06, blur=10, relief=-2.6, add=True)
    for z in (zb + 0.13, zc + 0.10):
        P.oval('side', (z, belt(z) - 0.115), 0.072, 0.026, blur=2, colour=(120, 120, 120), relief=-5)
    if c['trim'] == 'strip':
        P.poly('side', [(front_edge - 0.03, 0.555), (zr + RA + 0.12, 0.575), (zr + RA + 0.12, 0.535), (front_edge - 0.03, 0.515)], relief=4, **black)
    if c['trim'] == 'clad':
        t = np.linspace(0.02, np.pi - 0.02, 24)
        for zw in wheels:
            P.poly('side', [(zw + (RA + 0.065) * np.cos(a), R + (RA + 0.065) * np.sin(a)) for a in t] + [(zw - RA - 0.065, 0.1), (zw + RA + 0.065, 0.1)], relief=3, **black)
        P.poly('side', [(half, 0.1), (half, 0.36), (zf, 0.34), (zr, 0.34), (-half, 0.40), (-half, 0.1)], relief=2, **black)
    else:
        P.poly('side', [(front_edge + 0.1, 0.1), (front_edge + 0.1, c['bottom'] + 0.045), (zr + RA, c['bottom'] + 0.045), (zr + RA, 0.1)], **black)
    P.line('side', [(zf + RA + 0.03, 0.60), (half - 0.10, 0.66)], 0.005, **gap)
    P.line('side', [(zr - RA - 0.03, 0.66), (-half + 0.03, 0.70)], 0.005, **gap)
    P.oval('side', (zr - 0.02, belt(zr) - 0.17), 0.075, 0.075, colour=(150, 150, 150), relief=-1.5)
    P.oval('side', (zr - 0.02, belt(zr) - 0.17), 0.069, 0.069, **coat, relief=0)
    hood = top(half - 0.35)
    lamp = [(half + 0.02, hood - 0.14), (half - 0.10, hood - 0.055), (half - 0.42, hood - 0.03), (half - 0.38, hood - 0.10), (half - 0.12, hood - 0.20), (half + 0.02, hood - 0.22)]
    P.poly('side', lamp, colour=(70, 74, 78), dye=0, rough=0.06, metal=0.2, relief=-2)
    P.oval('side', (half - 0.14, hood - 0.125), 0.05, 0.045, blur=2, colour=(215, 220, 225), metal=0.6)
    P.oval('side', (half - 0.32, hood - 0.075), 0.03, 0.02, blur=2, colour=(214, 128, 40), metal=0.2)
    rb = top(-half + 0.25) - 0.10 if c['tail'] == 'boot' else belt(-half) + 0.0
    P.poly('side', [(-half - 0.02, rb), (-half + 0.10, rb + 0.02), (-half + 0.30, rb - 0.03), (-half + 0.20, rb - 0.14), (-half - 0.02, rb - 0.20)], colour=(128, 12, 12), dye=0, rough=0.07, relief=-1)

    # From above: windscreen, roof, bonnet.
    s0, s1 = c['screen']
    half_at = lambda z: cabin(top(z), W * plan(z), min(belt(z), top(z) - 0.055))
    for k, look_ in ((0, {**black, 'relief': -2}), (0.035, glass)):
        P.poly('top', [(s0 - k * 0.6, half_at(s0) - 0.02 - k), (s1 + k * 0.6, half_at(s1) - 0.045 - k), (s1 + k * 0.6, -half_at(s1) + 0.045 + k), (s0 - k * 0.6, -half_at(s0) + 0.02 + k)], **look_)
    P.poly('top', [(s0 - 0.03, half_at(s0) - 0.1), (s0 - 0.13, half_at(s0) - 0.12), (s0 - 0.13, -half_at(s0) + 0.12), (s0 - 0.03, -half_at(s0) + 0.1)], blur=7, colour=(33, 34, 35))
    r0, r1 = c['rear']
    if c['tail'] == 'boot':
        for k, look_ in ((0, {**black, 'relief': -2}), (0.03, glass)):
            P.poly('top', [(r0 - k, half_at(r0) - 0.06 - k), (r1 + k, half_at(r1) - 0.05 - k), (r1 + k, -half_at(r1) + 0.05 + k), (r0 - k, -half_at(r0) + 0.06 + k)], **look_)
        P.line('top', [(r1 - 0.03, W * 0.80), (-half + 0.1, W * 0.78)], 0.006, **gap)
        P.line('top', [(r1 - 0.03, -W * 0.80), (-half + 0.1, -W * 0.78)], 0.006, **gap)
        P.line('top', [(r1 - 0.03, W * 0.80), (r1 - 0.03, -W * 0.80)], 0.006, **gap)
    for s in (1, -1):
        P.line('top', [(s0 + 0.02, s * W * 0.80), (half - 0.5, s * W * 0.77), (half - 0.12, s * W * 0.62)], 0.006, **gap)
        P.line('top', [(s0 + 0.05, s * W * 0.50), (half - 0.35, s * W * 0.36)], 0.05, blur=10, relief=2.6, add=True)
        P.line('top', [(s1 - 0.10, s * (half_at(-0.3) - 0.085)), (r0 + 0.12, s * (half_at(-0.8) - 0.085))], 0.018, colour=(40, 40, 41), dye=0, rough=0.5, relief=-3)
        P.poly('top', [(half + 0.02, s * W * 0.5), (half - 0.10, s * W * 0.62), (half - 0.42, s * W * 0.93), (half - 0.42, s * W * 1.1), (half + 0.02, s * W * 1.1)], colour=(70, 74, 78), dye=0, rough=0.06, metal=0.2)
        if c['tail'] != 'boot':
            P.poly('top', [(-half - 0.02, s * W * 0.75), (-half + 0.24, s * W * 0.86), (-half + 0.24, s * W * 1.1), (-half - 0.02, s * W * 1.1)], colour=(128, 12, 12), dye=0, rough=0.07)

    # Front.
    g = hood - 0.07
    P.poly('front', [(-0.42, g - 0.02), (0.42, g - 0.02), (0.36, g - 0.15), (-0.36, g - 0.15)], relief=-6, **{**black, 'rough': 0.35})
    for y in np.arange(g - 0.045, g - 0.14, -0.034):
        P.line('front', [(-0.40, y), (0.40, y)], 0.009, relief=2, **chrome) if c['trim'] in ('chrome', 'clad') else P.line('front', [(-0.38, y), (0.38, y)], 0.008, colour=(48, 49, 51), dye=0, rough=0.35, relief=0)
    P.line('front', [(-0.42, g - 0.02), (0.42, g - 0.02)], 0.012, **chrome)
    lampf = [(0.44, g - 0.05), (0.60, g + 0.02), (W + 0.02, g + 0.03), (W + 0.02, g - 0.13), (0.62, g - 0.155), (0.46, g - 0.12)]
    P.poly('front', lampf, mirror=True, colour=(66, 70, 74), dye=0, rough=0.05, metal=0.2, relief=-2)
    P.oval('front', (0.665, g - 0.063), 0.062, 0.055, blur=1.5, mirror=True, colour=(226, 230, 235), metal=0.7)
    P.oval('front', (0.665, g - 0.063), 0.03, 0.028, blur=1.5, mirror=True, colour=(120, 126, 132), metal=0.8)
    P.oval('front', (0.53, g - 0.08), 0.04, 0.035, blur=1.5, mirror=True, colour=(196, 200, 206), metal=0.7)
    P.line('front', [(-W, g - 0.175), (W, g - 0.175)], 0.006, **gap)
    P.poly('front', [(-0.56, 0.42), (0.56, 0.42), (0.48, 0.27), (-0.48, 0.27)], relief=-8, **black)
    for y in (0.385, 0.345, 0.305):
        P.line('front', [(-0.5, y), (0.5, y)], 0.008, colour=(44, 44, 46), dye=0, relief=0)
    P.poly('front', [(0.60, 0.43), (0.78, 0.45), (0.76, 0.31), (0.62, 0.30)], mirror=True, relief=-6, **black)
    P.oval('front', (0.69, 0.375), 0.042, mirror=True, colour=(205, 210, 214), dye=0, rough=0.08, metal=0.5, relief=0)
    if c['trim'] == 'clad':
        P.poly('front', [(-W, 0.1), (W, 0.1), (W, 0.29), (0.5, 0.25), (0.4, 0.22), (-0.4, 0.22), (-0.5, 0.25), (-W, 0.29)], **black)
        P.poly('front', [(-0.35, 0.25), (0.35, 0.25), (0.30, 0.19), (-0.30, 0.19)], colour=(150, 152, 155), dye=0, rough=0.35, metal=0.6)

    def plate(v, y):
        ground = (236, 190, 40) if c['commercial'] else (236, 236, 232)
        P.poly(v, [(-0.262, y - 0.06), (0.262, y - 0.06), (0.262, y + 0.06), (-0.262, y + 0.06)], colour=(20, 20, 20), dye=0, rough=0.5, relief=3)
        P.poly(v, [(-0.25, y - 0.052), (0.25, y - 0.052), (0.25, y + 0.052), (-0.25, y + 0.052)], colour=ground, dye=0, rough=0.4, relief=4)
        P.text(v, (0.0, y), 0.074 * (1 if v == 'front' else (2 * W + 0.04) * 252 / 396 / (c['h'] - 0.06)), c['plate'], (18, 18, 20), 0.45)
    plate('front', 0.475)

    # Back.
    if c['tail'] == 'boot':
        P.poly('back', [(W + 0.02, 1.0), (0.52, 0.98), (0.50, 0.84), (0.62, 0.78), (W + 0.02, 0.78)], mirror=True, colour=(132, 12, 12), dye=0, rough=0.07, relief=-1)
        P.poly('back', [(W + 0.02, 0.90), (0.60, 0.89), (0.60, 0.845), (W + 0.02, 0.845)], mirror=True, blur=2, colour=(214, 210, 205), dye=0, rough=0.07)
        P.line('back', [(-0.42, 0.86), (0.42, 0.86)], 0.022, **chrome)
        P.line('back', [(-W * 0.78, 0.64), (W * 0.78, 0.64)], 0.006, **gap)
        yp = 0.75
    else:
        w1, y1, y0 = 0.60, top(r0) - 0.02, belt(r1) + 0.06
        for k, look_ in ((0, {**black, 'relief': -2}), (0.03, glass)):
            P.poly('back', [(-w1 + 0.04 + k, y1), (w1 - 0.04 - k, y1), (w1 + 0.03 - k, y0 + k), (-w1 - 0.03 + k, y0 + k)], **look_)
        P.line('back', [(-0.30, y0 + 0.05), (0.18, y0 + 0.12)], 0.012, colour=(10, 10, 10))
        lb = belt(-half)
        P.poly('back', [(W + 0.02, lb + 0.04), (0.60, lb + 0.02), (0.54, lb - 0.12), (0.62, lb - 0.20), (W + 0.02, lb - 0.20)], mirror=True, colour=(132, 12, 12), dye=0, rough=0.07, relief=-1)
        P.poly('back', [(W + 0.02, lb - 0.07), (0.60, lb - 0.07), (0.60, lb - 0.12), (W + 0.02, lb - 0.12)], mirror=True, blur=2, colour=(216, 212, 206), dye=0)
        P.line('back', [(-W * 0.80, y0 - 0.03), (-W * 0.76, 0.62), (W * 0.76, 0.62), (W * 0.80, y0 - 0.03)], 0.006, **gap)
        yp = (lb - 0.13 + 0.62) / 2 + 0.03
    plate('back', yp)
    P.line('back', [(-W, 0.60), (W, 0.60)], 0.006, **gap)
    P.poly('back', [(-0.46, 0.33), (0.46, 0.33), (0.50, 0.1), (-0.50, 0.1)], relief=-3, **black)
    if c['trim'] == 'clad':
        P.poly('back', [(-W, 0.1), (W, 0.1), (W, 0.42), (-W, 0.42)], **black)
    P.poly('back', [(0.56, 0.40), (0.72, 0.41), (0.72, 0.37), (0.56, 0.37)], mirror=True, colour=(130, 14, 12), dye=0, rough=0.1)

    paint_wheel(P, R, c['trim'])
    B = Body(P)
    B.add(pts, faces, look, name='shell')
    for k, zw in enumerate(wheels):
        add_wheel(B, zw, R, W * (plan(zw)) - 0.115, 0.098)
    n0 = len(B.pieces)
    B.quiet = True
    zm = c['screen'][0] - 0.20
    ym = belt(zm) + 0.055
    B.add(*box([W + 0.085, ym + 0.03, zm - 0.02], [0.085, 0.062, 0.045], 0.032, 3), 'paint')
    B.add(*box([W + 0.088, ym + 0.03, zm - 0.066], [0.070, 0.048, 0.004], 0.0), 'chrome')
    B.add(*box([W - 0.005, ym - 0.02, zm], [0.05, 0.016, 0.028], 0.012), 'black')
    for z in (zb + 0.13, zc + 0.10):
        B.add(*box([W * plan(z) * 0.985 + 0.012, belt(z) - 0.105, z], [0.013, 0.012, 0.085], 0.010), 'paint')
    t = np.linspace(0, np.pi, 18)
    lip = 'black' if c['trim'] == 'clad' else 'paint'
    for zw in wheels:
        path = [[W * plan(zw) * 0.99 - 0.012, R + 0.012 + RA * np.sin(a), zw + RA * np.cos(a)] for a in t]
        B.add(*tube(path, 0.017, 6), lip)
    B.mirror(n0)
    # Wipers, aerial and roof rails.
    ys = lambda z: top(z) + 0.012
    for x0, x1 in ((0.10, 0.62), (-0.52, 0.02)):
        B.add(*tube([[x0, ys(s0 - 0.03) - 0.01, s0 - 0.01], [(x0 + x1) / 2, ys(s0 - 0.12), s0 - 0.12], [x1, ys(s0 - 0.10) - 0.012, s0 - 0.10]], 0.007, 5), 'black')
    if c['trim'] == 'clad':
        for s in (1, -1):
            zz = np.linspace(0.0, -1.35, 9)
            B.add(*tube([[s * (half_at(z) - 0.10), top(z) + (0.022 if 0 < i < 8 else -0.03), z] for i, z in enumerate(zz)], 0.013, 6), 'steel')
    else:
        B.add(*tube([[0, top(-1.0) - 0.01, r0 + 0.20], [0, top(r0) + 0.17, r0 - 0.02]], 0.004, 4), 'black')
    return B


def paint_wheel(P, R, kind):
    """A rim seen flat: ten spokes, or a plain steel wheel cover with slots."""
    P.fill('wheel', colour=(26, 25, 25), dye=0, rough=0.9)
    rim = R * 0.665
    alloy = dict(colour=(172, 174, 178), dye=0, rough=0.3, metal=0.75)
    P.oval('wheel', (0, 0), rim, **alloy, relief=0)
    P.oval('wheel', (0, 0), rim * 0.93, colour=(20, 20, 21), dye=0, rough=0.7, metal=0, relief=-14)
    n = {'clad': 5, 'chrome': 5}.get(kind, 7)
    P.oval('wheel', (0, 0), rim * 0.62, blur=3, colour=(58, 56, 54), rough=0.5, metal=0.5)      # brake disc behind the spokes
    for k in range(n):
        a = k / n * 2 * np.pi + np.pi / 2
        u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
        w0, w1 = rim * (0.16 if n == 5 else 0.12), rim * (0.13 if n == 5 else 0.17)
        P.poly('wheel', [u * rim * 0.12 + v * w0, u * rim * 0.95 + v * w1, u * rim * 0.95 - v * w1, u * rim * 0.12 - v * w0], relief=2, **alloy)
        P.line('wheel', [u * rim * 0.28, u * rim * 0.90], rim * 0.05, blur=2, colour=(110, 112, 116), relief=-3)
    P.oval('wheel', (0, 0), rim * 0.26, relief=3, **alloy)
    for k in range(n):
        a = k / n * 2 * np.pi + np.pi / 2 + np.pi / n
        P.oval('wheel', (np.cos(a) * rim * 0.19, np.sin(a) * rim * 0.19), rim * 0.03, colour=(40, 40, 42), relief=-3)
    P.oval('wheel', (0, 0), rim * 0.11, colour=(60, 61, 64), relief=4)
    P.oval('wheel', (0, 0), R * 0.86, 0.0001, colour=(26, 25, 25))


def add_wheel(B, z, R, x, half_w, both=True):
    for s in ((1, -1) if both else (1,)):
        c = np.array([s * x, R, z])
        rim = R * 0.665
        p, f = spun([(rim * 1.0, half_w * 0.82), (R * 0.72, half_w * 0.98), (R * 0.90, half_w), (R * 0.965, half_w * 0.90), (R, half_w * 0.70), (R, -half_w * 0.70), (R * 0.965, -half_w * 0.90), (R * 0.70, -half_w), (R * 0.45, -half_w * 0.8)], s)
        B.add(p + c, f, 'rubber', hub=(z, R))
        p, f = spun([(0.004, half_w * 0.62), (rim * 0.28, half_w * 0.60), (rim * 0.86, half_w * 0.46), (rim * 0.95, half_w * 0.80), (rim * 1.01, half_w * 0.86)], s, 24)
        uv = [B.paint.uv('wheel', np.stack([p[q][:, 2] * s, p[q][:, 1]], 1)) for q in f]
        B.add(p + c, f[::1], uv=uv, hub=(z, R), look=None)
        # A dark back, so you can't see through.
        p, f = spun([(0.004, -half_w * 0.5), (rim * 0.9, -half_w * 0.5)], -s, 14)
        B.add(p + c, f, 'under', hub=(z, R))


def bus():
    """A city low-floor bus, twelve metres long."""
    P = Paint()
    L, W, H, R = 12.0, 1.275, 3.05, 0.48
    half = L / 2
    P.view('side', (0, 0, 1024, 270), (-half, 0.2), (half, 0.2 + 12.0 * 266 / 1020))
    P.view('left', (0, 270, 1024, 270), (-half, 0.2), (half, 0.2 + 12.0 * 266 / 1020))
    P.view('front', (0, 540, 420, 484), (-W, 0.2), (W, 0.2 + 2 * W * 480 / 416))
    P.view('back', (420, 540, 380, 440), (-W, 0.2), (W, 0.2 + 2 * W * 436 / 376))
    P.view('wheel', (800, 768, 224, 224), (-R, -R), (R, R))
    P.view('top', (800, 540, 224, 228), (-half, -W), (half, W))
    coat, dark = dict(colour=(226, 226, 226), dye=1, rough=0.35, metal=0), dict(colour=(15, 18, 20), dye=0, rough=0.06)
    trim, gap = dict(colour=(24, 24, 25), dye=0, rough=0.5), dict(colour=(14, 14, 14), dye=0, rough=0.7, relief=-4)
    for v in ('side', 'left', 'front', 'back'):
        P.fill(v, **coat)
    P.fill('top', colour=(214, 214, 210), dye=0, rough=0.6)
    for v in ('side', 'left'):
        P.poly(v, [(-half + 0.15, 1.35), (half - 0.12, 1.35), (half - 0.12, 2.62), (-half + 0.15, 2.62)], relief=-3, **trim)
        for z in np.arange(-half + 0.25, half - 1.0, 1.36):
            P.poly(v, [(z, 1.42), (z + 1.28, 1.42), (z + 1.28, 2.55), (z, 2.55)], **dark)
            P.line(v, [(z, 2.18), (z + 1.28, 2.18)], 0.03, colour=(40, 41, 42), dye=0, rough=0.4)
            P.oval(v, (z + 0.35, 1.62), 0.13, 0.20, blur=5, colour=(44, 56, 74))
            P.oval(v, (z + 0.95, 1.62), 0.13, 0.20, blur=5, colour=(44, 56, 74))
        P.poly(v, [(-half, 0.95), (half, 0.95), (half, 0.83), (-half, 0.83)], colour=(238, 238, 234), dye=0)
        for z in np.arange(-half + 0.8, half, 1.7):
            P.line(v, [(z, 0.35), (z, 1.3)], 0.012, **gap)
        P.line(v, [(-half, 0.42), (half, 0.42)], 0.012, **gap)
    for a, b in ((4.35, 5.55), (-0.65, 0.65)):      # doors are on the left, the kerb side in India
        P.poly('left', [(a, 0.36), (b, 0.36), (b, 2.62), (a, 2.62)], relief=-6, **trim)
        m = (a + b) / 2
        for q, r in ((a + 0.05, m - 0.03), (m + 0.03, b - 0.05)):
            P.poly('left', [(q, 0.48), (r, 0.48), (r, 2.52), (q, 2.52)], **dark)
    P.poly('front', [(-W + 0.05, 1.18), (W - 0.05, 1.18), (W - 0.08, 2.62), (-W + 0.08, 2.62)], relief=-3, **trim)
    P.poly('front', [(-W + 0.10, 1.25), (W - 0.10, 1.25), (W - 0.12, 2.56), (-W + 0.12, 2.56)], **dark)
    P.poly('front', [(-0.92, 2.68), (0.92, 2.68), (0.92, 2.98), (-0.92, 2.98)], colour=(12, 12, 12), dye=0, rough=0.2)
    P.text('front', (0, 2.83), 0.19, 'OUTER RING ROAD', (255, 150, 30))
    P.oval('front', (0.92, 0.78), 0.14, 0.12, mirror=True, colour=(214, 219, 224), dye=0, rough=0.06, metal=0.6)
    P.oval('front', (0.62, 0.78), 0.10, 0.09, mirror=True, colour=(190, 196, 202), dye=0, rough=0.06, metal=0.6)
    P.poly('front', [(-W, 0.2), (W, 0.2), (W, 0.52), (-W, 0.52)], **trim)
    for v, y in (('front', 0.62), ('back', 0.75)):
        P.poly(v, [(-0.26, y - 0.055), (0.26, y - 0.055), (0.26, y + 0.055), (-0.26, y + 0.055)], colour=(236, 190, 40), dye=0, rough=0.4)
        P.text(v, (0, y), 0.08, 'DL 0P XB 0528', (18, 18, 20), 0.46)
    P.poly('back', [(-W + 0.2, 1.75), (W - 0.2, 1.75), (W - 0.2, 2.6), (-W + 0.2, 2.6)], relief=-3, **dark)
    P.poly('back', [(-0.9, 0.95), (0.9, 0.95), (0.9, 1.6), (-0.9, 1.6)], relief=-3, colour=(40, 41, 42), dye=0, rough=0.6)
    for y in np.arange(1.0, 1.58, 0.07):
        P.line('back', [(-0.86, y), (0.86, y)], 0.03, colour=(20, 20, 20), relief=-6)
    P.poly('back', [(W, 1.0), (W - 0.16, 1.0), (W - 0.16, 1.7), (W, 1.7)], mirror=True, colour=(140, 14, 12), dye=0, rough=0.1)
    paint_wheel(P, R, 'plain')
    wheels = (3.35, -2.65)
    rings = []
    for z, k in ((-half, 0.93), (-half + 0.03, 0.975), (-half + 0.12, 1), (-3, 1), (0, 1), (3, 1), (half - 0.25, 1), (half - 0.08, 0.98), (half - 0.02, 0.94), (half, 0.88)):
        t = []
        w, y0, y1, r = W * k, 0.30 + (1 - k), H - (1 - k) * 1.5, 0.16
        for cx, cy, a0 in ((w - 0.06, y0 + 0.06, -90), (w - r, y1 - r, 0), (-w + r, y1 - r, 90), (-w + 0.06, y0 + 0.06, 180)):
            rr = 0.06 if cy < 1 else r
            t += [(cx + rr * np.cos(np.radians(a0 + d)), cy + rr * np.sin(np.radians(a0 + d)), z) for d in (0, 22.5, 45, 67.5, 90)]
        rings.append(np.array(t))
    from kit import loft
    pts, faces = loft(rings)
    RA = R + 0.08
    tools = []
    for zw in wheels:
        for s in (1, -1):
            t = np.arange(32) / 32 * 2 * np.pi
            a = np.stack([np.full(32, s * (W - 0.4)), R + RA * np.sin(t), zw + RA * np.cos(t)], 1)
            f = [[i, (i + 1) % 32, 32 + (i + 1) % 32, 32 + i] for i in range(32)] + [list(range(32))[::-1], list(range(32, 64))]
            tools.append((np.concatenate([a, a + [s * 0.8, 0, 0]]), f))
    pts, faces = cut(pts, faces, tools)

    def look(p, n):
        q = p.mean(0)
        for zw in wheels:
            if np.hypot(p[:, 2] - zw, p[:, 1] - R).max() < RA + 0.003 and abs(q[0]) > W - 0.45:
                return 'under', None
        if n[1] < -0.6:
            return 'under', None
        if abs(n[2]) > 0.7:
            return ('front', np.stack([p[:, 0], p[:, 1]], 1)) if n[2] > 0 else ('back', np.stack([-p[:, 0], p[:, 1]], 1))
        if n[1] > 0.6:
            return 'top', np.stack([p[:, 2], p[:, 0]], 1)
        return 'left' if n[0] > 0 else 'side', np.stack([p[:, 2], p[:, 1]], 1)
    B = Body(P)
    B.add(pts, faces, look, name='shell')
    for zw in wheels:
        add_wheel(B, zw, R, W - 0.17, 0.14)
    B.add(*box([0, H + 0.10, -1.2], [0.8, 0.13, 1.3], 0.06), 'grey')
    B.add(*box([0, H + 0.10, 2.4], [0.7, 0.12, 0.9], 0.06), 'grey')
    n0 = len(B.pieces)
    B.add(*box([W + 0.14, 2.1, half + 0.10], [0.09, 0.19, 0.05], 0.04), 'black')
    B.add(*tube([[W - 0.1, 2.72, half - 0.05], [W + 0.10, 2.70, half + 0.10], [W + 0.14, 2.28, half + 0.12]], 0.016, 6), 'black')
    B.mirror(n0)
    return B
