"""The auto-rickshaw, scooter and motorbike. Seat, handle and foot positions match RIDES in tools/character/cast.py."""
import numpy as np

from kit import Body, Paint, box, cut, grid, loft, out, oval, smooth, spun, tube

BLACK = dict(colour=(22, 22, 23), dye=0, rough=0.55)
YELLOW_PLATE, WHITE_PLATE, INK = (236, 190, 40), (236, 236, 232), (18, 18, 20)


def sheet(P, t):
    """A thin panel: a grid of points (rows, columns, 3) and a copy `t` further along its inward side, closed round the edge."""
    P = np.asarray(P, float)
    m, n = P.shape[:2]
    a, b = np.gradient(P, axis=0), np.gradient(P, axis=1)
    N = np.cross(a, b)
    N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    pts = np.concatenate([P.reshape(-1, 3), (P + N * t).reshape(-1, 3)])
    k = m * n
    f = [[j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i] for j in range(m - 1) for i in range(n - 1)]
    f += [[k + q for q in g[::-1]] for g in f]
    edge = [i for i in range(n)] + [j * n + n - 1 for j in range(1, m)] + [(m - 1) * n + i for i in range(n - 2, -1, -1)] + [j * n for j in range(m - 2, 0, -1)]
    f += [[edge[i], k + edge[i], k + edge[(i + 1) % len(edge)], edge[(i + 1) % len(edge)]] for i in range(len(edge))]
    return pts, out(pts, f)


def slab(poly, x0, x1, axis=0):
    """A flat outline (z, y) given thickness across the vehicle."""
    n = len(poly)
    pts = [(x, y, z) for x in (x0, x1) for z, y in poly]
    f = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    return pts, out(pts, f)


def plate(P, view, words, ground):
    P.fill(view, colour=(20, 20, 20), dye=0, rough=0.5)
    (_, lo, hi) = P.views[view]
    w, h = hi[0] - 0.008, hi[1] - 0.008
    P.poly(view, [(-w, -h), (w, -h), (w, h), (-w, h)], colour=ground, rough=0.4)
    parts = words.split('|')
    for i, q in enumerate(parts):
        P.text(view, (0, h * (0.5 - i) if len(parts) > 1 else 0), h * (0.85 if len(parts) > 1 else 1.35), q, INK, w * 1.75)


def put_plate(B, view, at, face, tilt=0.0):
    """A number plate at `at`, facing forward (1) or back (-1)."""
    _, lo, hi = B.paint.views[view]
    w, h = hi
    c = np.array(at, float)
    up, ac, o = np.array([0, np.cos(tilt), -face * np.sin(tilt)]), np.array([face, 0, 0.0]), np.array([0, np.sin(tilt) * face * face, face * np.cos(tilt)])
    q = np.array([[-w, -h], [w, -h], [w, h], [-w, h]])
    p = np.array([c + ac * a + up * b for a, b in q])
    B.add(np.concatenate([p, p - o * 0.004]), [[0, 1, 2, 3], [7, 6, 5, 4]], uv=[B.paint.uv(view, q), np.tile(B.paint.swatch('black'), (4, 1))])


def badge(B, view, at, side):
    """Lettering on the left (1) or right (-1) flank, reading the right way round on both."""
    w, h = B.paint.views[view][2]
    q = np.array([[-w, -h], [w, -h], [w, h], [-w, h]])
    B.add([np.array(at) + [0, b, -a * side] for a, b in q], [[0, 1, 2, 3]], uv=[B.paint.uv(view, q)])


def open_wheel(B, z, R, width, rim, spokes=6, x=0.0, drum=0.075, look='grey', n=30):
    """A narrow two-wheeler wheel you can see through."""
    c, hub, w = np.array([x, R, z]), (z, R), width / 2
    p, f = spun([(rim, w * 0.55), (rim + 0.012, w * 0.85), (R - 0.035, w), (R - 0.012, w * 0.82), (R, w * 0.35), (R, -w * 0.35), (R - 0.012, -w * 0.82), (R - 0.035, -w), (rim + 0.012, -w * 0.85), (rim, -w * 0.55), (rim, w * 0.55)], 1, n)
    B.add(p + c, f, 'rubber', hub=hub)
    p, f = spun([(rim + 0.006, w * 0.62), (rim - 0.004, w * 0.66), (rim - 0.026, w * 0.40), (rim - 0.026, -w * 0.40), (rim - 0.004, -w * 0.66), (rim + 0.006, -w * 0.62)], 1, n)
    B.add(p + c, f, look, hub=hub)
    p, f = spun([(0.006, w * 1.1), (drum * 0.5, w * 1.1), (drum, w * 0.75), (drum, -w * 0.75), (drum * 0.5, -w * 1.1), (0.006, -w * 1.1)], 1, 18)
    B.add(p + c, f, 'steel', hub=hub)
    for k in range(spokes):
        a = k / spokes * 2 * np.pi
        d, e = np.array([0, np.cos(a), np.sin(a)]), np.array([0, -np.sin(a), np.cos(a)])
        r0, r1 = drum * 0.8, rim - 0.02
        pts = [c + d * r + e * s * q + np.array([v * w * 0.32, 0, 0]) for r, q in ((r0, 0.016), (r1, 0.010)) for s, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        fs = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        B.add(pts, out(pts, fs + [[3, 2, 1, 0], [4, 5, 6, 7]]), look, hub=hub)


def lamp(B, c, r, depth, look='lamp', case='black', tilt=0.0, n=18, squash=1.0):
    """A round lamp facing forward."""
    p, f = spun([(0.004, depth * 0.62), (r * 0.6, depth * 0.55), (r * 0.94, depth * 0.35), (r * 0.94, 0.0)], 1, n)
    q, g = spun([(r * 0.94, depth * 0.36), (r, depth * 0.38), (r * 1.02, depth * 0.1), (r * 0.8, -depth * 0.5), (0.01, -depth * 0.8)], 1, n)
    turn = lambda a: np.stack([a[:, 2], a[:, 1] * squash * np.cos(tilt) + a[:, 0] * np.sin(tilt), a[:, 0] * np.cos(tilt) - a[:, 1] * squash * np.sin(tilt)], 1) + np.array(c)
    for a, b, l in ((p, f, look), (q, g, case)):
        a = turn(a)
        cen = a.mean(0)
        ok = sum(np.cross(a[h[1]] - a[h[0]], a[h[2]] - a[h[0]])[2] * (1 if l == look else 0) for h in b)
        if l != look:
            b = [h for h in b]
            ok = sum(np.cross(a[h[1]] - a[h[0]], a[h[2]] - a[h[0]]) @ (a[h].mean(0) - cen) for h in b)
        B.add(a, b if ok > 0 else [h[::-1] for h in b], l)


def mirrors(B, base, top, size=(0.062, 0.042), look='black'):
    n0 = len(B.pieces)
    B.add(*tube(smooth([base, [(base[0] + top[0]) / 2, base[1] + (top[1] - base[1]) * 0.7, (base[2] + top[2]) / 2], [top[0], top[1] - size[1] * 0.4, top[2] + 0.02]], 2), 0.0055, 6), 'black')
    B.add(*box(top, [size[0], size[1], 0.016], 0.015), look)
    B.add(*box([top[0], top[1], top[2] - 0.016], [size[0] * 0.88, size[1] * 0.84, 0.002]), 'chrome')
    B.mirror(n0)


# ---------- auto-rickshaw ----------
def auto():
    P = Paint()
    P.view('side', (0, 0, 640, 440), (-1.40, 0.25), (1.30, 0.25 + 2.70 * 436 / 636))
    P.view('front', (0, 440, 400, 400), (-0.68, 0.28), (0.68, 1.64))
    P.view('back', (400, 440, 400, 400), (-0.68, 0.28), (0.68, 1.64))
    P.view('roof', (640, 0, 384, 440), (-0.72, -1.36), (0.72, 0.29 + 0.0))
    P.view('plate', (800, 440, 200, 72), (-0.13, -0.045), (0.13, 0.045))
    green, yellow = dict(colour=(16, 98, 50), dye=0, rough=0.33), dict(colour=(236, 172, 20), dye=0, rough=0.62)
    seam = dict(colour=(8, 44, 24), rough=0.7, relief=-3)
    for v in ('side', 'front', 'back'):
        P.fill(v, **green)
    P.fill('roof', **yellow)
    for v in ('side', 'back'):       # canvas above, painted steel below
        lo = -1.4 if v == 'side' else -0.7
        P.poly(v, [(lo, 0.955), (1.3, 0.955), (1.3, 2.0), (lo, 2.0)], **yellow)
        P.line(v, [(lo, 0.955), (1.3, 0.955)], 0.02, colour=(150, 104, 10), relief=3)
    for z in (-0.95, -0.5, -0.05):
        P.line('roof', [(-0.72, z), (0.72, z)], 0.045, blur=5, relief=5)
        P.line('roof', [(-0.72, z), (0.72, z)], 0.006, colour=(176, 122, 14), relief=2)
    rng = np.random.default_rng(4)
    for v, n in (('roof', 40), ('side', 40), ('back', 26)):      # folds and road dust in the canvas
        _, lo, hi = P.views[v]
        for _ in range(n):
            a = rng.uniform(lo, hi)
            b = a + rng.normal(0, 0.16, 2)
            if v == 'roof' or min(a[1], b[1]) > 1.0:
                P.line(v, [a, b], 0.025, blur=8, relief=float(rng.uniform(-3, 3)), add=True)
    P.poly('back', [(-0.27, 1.16), (0.27, 1.16), (0.25, 1.40), (-0.25, 1.40)], colour=(24, 28, 30), rough=0.12, relief=-2)
    P.line('back', [(-0.27, 1.16), (0.27, 1.16), (0.25, 1.40), (-0.25, 1.40), (-0.27, 1.16)], 0.016, colour=(150, 104, 10), relief=3)
    P.poly('back', [(-0.40, 0.50), (0.40, 0.50), (0.40, 0.84), (-0.40, 0.84)], relief=-2)
    P.line('back', [(-0.40, 0.50), (0.40, 0.50), (0.40, 0.84), (-0.40, 0.84), (-0.40, 0.50)], 0.007, **seam)
    for y in np.arange(0.54, 0.66, 0.035):
        P.line('back', [(-0.33, y), (-0.08, y)], 0.014, colour=(8, 40, 22), relief=-4)
    P.text('back', (0.0, 0.79), 0.05, 'TSR   ON HIRE   CNG', (238, 226, 150))
    P.poly('back', [(0.47, 0.60), (0.58, 0.60), (0.58, 0.78), (0.47, 0.78)], mirror=True, colour=(150, 14, 12), rough=0.12, relief=2)
    P.poly('back', [(0.47, 0.60), (0.58, 0.60), (0.58, 0.65), (0.47, 0.65)], mirror=True, colour=(224, 116, 20), rough=0.12)
    P.view('badge', (800, 516, 200, 40), (-0.30, -0.055), (0.30, 0.055))
    P.fill('badge', colour=(236, 172, 20), dye=0, rough=0.4)
    P.text('badge', (0, 0), 0.062, 'DELHI   CNG', (16, 60, 34), 0.5)
    P.line('front', [(-0.7, 0.955), (0.7, 0.955)], 0.012, **seam)
    P.poly('front', [(-0.16, 0.60), (0.16, 0.60), (0.13, 0.80), (-0.13, 0.80)], **BLACK, relief=-4)
    for y in (0.63, 0.67, 0.71, 0.75):
        P.line('front', [(-0.12, y), (0.12, y)], 0.012, colour=(60, 62, 64), relief=2)
    P.line('front', [(-0.60, 0.86), (0.60, 0.86)], 0.04, colour=(236, 172, 20), rough=0.4)
    plate(P, 'plate', 'DL 1R X 0463', YELLOW_PLATE)
    B = Body(P)

    def look(p, n):
        if abs(n[0]) > 0.62:
            return 'side', np.stack([p[:, 2], p[:, 1]], 1)
        if n[2] > 0.3:
            return 'front', np.stack([p[:, 0], p[:, 1]], 1)
        if n[2] < -0.3:
            return 'back', np.stack([-p[:, 0], p[:, 1]], 1)
        return 'green', None
    inside = lambda c: lambda p, n: ('under', None) if np.dot(n, p.mean(0) - c) < 0 else look(p, n)

    # The nose, wrapped round the driver's legs.
    ys, ph = np.linspace(0, 1, 9), np.linspace(-np.pi / 2, np.pi / 2, 25)
    G = []
    for s in ys:
        row = []
        for a in ph:
            side = np.abs(np.sin(a)) ** 1.5
            y0 = 0.50 - 0.16 * side
            y = y0 + (0.99 - y0) * s
            w = np.interp(y, [0.33, 0.55, 0.8, 1.0], [0.53, 0.585, 0.61, 0.60])
            fz = np.interp(y, [0.33, 0.55, 0.75, 1.0], [1.12, 1.16, 1.13, 0.96])
            c = np.abs(np.cos(a)) ** (2 / 2.7)
            row.append([np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / 2.7) * w, y, 0.60 + (fz - 0.60) * c])
        G.append(row)
    p, f = sheet(np.array(G)[:, ::-1], 0.016)
    p = np.array(p)
    if p[len(p) // 2 + 12][2] > p[12][2]:
        p, f = sheet(np.array(G), 0.016)
    B.add(p, f, inside(np.array([0, 0.7, 0.62])), name='nose')
    # Dashboard, windscreen frame and top visor.
    B.add(*box([0, 0.965, 0.80], [0.53, 0.035, 0.13], 0.03), 'black')
    B.add(*box([0.0, 1.035, 0.80], [0.10, 0.045, 0.05], 0.02), 'grey')
    frame = [[-0.565, 0.99, 0.93], [-0.545, 1.54, 0.71], [0.545, 1.54, 0.71], [0.565, 0.99, 0.93]]
    f3 = []
    for a, b in zip(frame, frame[1:] + frame[:1]):
        f3 += [np.array(a) + (np.array(b) - a) * t for t in (0.05, 0.5, 0.95)]
    B.add(*tube(f3, 0.021, 8, True), 'black')
    B.add(*box([0, 1.53, 0.735], [0.52, 0.035, 0.012], 0.01), 'green')
    B.add(*tube([[0.05, 1.0, 0.955], [0.12, 1.16, 0.885], [0.18, 1.34, 0.81]], 0.006, 5), 'black')
    for s in (1, -1):
        c = [s * 0.36, 0.735, 1.075]
        lamp(B, c, 0.082, 0.085, tilt=0.05)
        B.add(*box([s * 0.50, 0.735, 0.985], [0.03, 0.04, 0.03], 0.018), 'amber')
    # Canvas roof running down the back.
    path = smooth([(0.80, 1.545), (0.66, 1.625), (0.1, 1.705), (-0.7, 1.705), (-1.10, 1.64), (-1.27, 1.42), (-1.31, 1.15), (-1.325, 0.95)], 2)
    d = np.gradient(path, axis=0)
    nrm = np.stack([d[:, 1], -d[:, 0]], 1) / np.linalg.norm(d, axis=1, keepdims=True)      # inwards
    G, U = [], []
    across = np.concatenate([[-1.0], np.linspace(-1, 1, 13), [1.0]])
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    for (z, y), m in zip(path, nrm):
        if y > 1.5:
            m = np.array([0, -1.0]) * (1 if (np.array([0, -1.0]) @ m) > 0 else 1)
        elif m[0] < 0:
            m = -m
        row = []
        for k, q in enumerate(across):
            drop = 0.05 * np.abs(q) ** 5 + (0.015 + 0.115 * np.clip((y - 1.50) / 0.10, 0, 1) if k in (0, len(across) - 1) else 0)
            row.append([q * 0.625, y + m[1] * drop, z + m[0] * drop])
        G.append(row)
    G = np.array(G)

    def canvas(p, n):
        c = p.mean(0)
        inner = n @ (c - np.array([0, 1.2, -0.3])) < -0.12
        if inner:
            return 'black', None
        if c[1] > 1.5 and abs(n[0]) < 0.8:
            return 'roof', np.stack([p[:, 0], np.clip(p[:, 2] - 0.55, -1.35, 0.28)], 1)
        if abs(n[0]) > 0.7:
            return 'side', np.stack([p[:, 2], np.clip(p[:, 1], 0.99, 1.9)], 1)
        return 'back', np.stack([-p[:, 0], np.clip(p[:, 1], 0.28, 1.64)], 1)
    a = sheet(G, 0.012)
    b = sheet(G[:, ::-1], 0.012)
    pick = a if a[0][len(a[0]) // 2 + 7][1] < a[0][7][1] else b
    B.add(*pick, canvas, name='roof')
    n0 = len(B.pieces)
    quarter = [(z, y - 0.045) if y > 1.62 else (z + 0.012, y - 0.02) for z, y in path if z < -0.62] + [(-0.86, 0.93), (-0.80, 1.15), (-0.70, 1.42)]
    B.add(*slab(quarter, 0.608, 0.623), lambda p, n: canvas(p, n) if n[0] > 0.5 else ('black', None))
    # Posts and the tub behind.
    B.add(*tube([[0.60, 0.90, -0.42], [0.605, 1.30, -0.44], [0.60, 1.62, -0.46]], 0.016, 7), 'black')
    B.add(*tube([[0.585, 0.98, 0.62], [0.59, 1.3, 0.62], [0.585, 1.60, 0.60]], 0.013, 7), 'black')
    B.mirror(n0)
    B.add(*tube([[-0.61, 0.98, -0.42], [-0.615, 0.98, 0.1], [-0.60, 0.98, 0.62]], 0.014, 7), 'steel')     # the bar across the road side
    B.add(*tube([[-0.61, 0.76, -0.42], [-0.615, 0.76, 0.1], [-0.60, 0.76, 0.62]], 0.014, 7), 'steel')
    hull = loft([oval([0, 0.655, z], w, h, 28, 7) for z, w, h in ((-1.325, 0.56, 0.24), (-1.31, 0.60, 0.275), (-1.24, 0.635, 0.30), (-0.8, 0.64, 0.305), (-0.42, 0.63, 0.30), (-0.38, 0.62, 0.29))])
    R = 0.205
    zr, zf = -0.88, 0.985
    t = np.arange(24) / 24 * 2 * np.pi
    tools = [box([0, 1.02, -0.62], [0.575, 0.36, 0.60])]
    for s in (1, -1):
        a = np.stack([np.full(24, s * 0.40), 0.215 + 0.265 * np.sin(t), zr + 0.265 * np.cos(t)], 1)
        f = [[i, (i + 1) % 24, 24 + (i + 1) % 24, 24 + i] for i in range(24)] + [list(range(24))[::-1], list(range(24, 48))]
        tools.append((np.concatenate([a, a + [s * 0.5, 0, 0]]), f))
    pts, faces = cut(*hull, tools)

    def tub(p, n):
        c = p.mean(0)
        if (abs(c[0]) < 0.578 and c[1] > 0.655 and c[2] > -1.225) or n[1] < -0.6 or (abs(c[0]) < 0.62 and np.hypot(p[:, 1] - 0.215, p[:, 2] - zr).max() < 0.27):
            return 'under', None
        return look(p, n)
    B.add(pts, faces, tub, name='tub')
    B.add(*box([0, 0.335, 0.20], [0.55, 0.022, 0.62], 0.01), 'black')
    B.add(*box([0, 0.31, -0.55], [0.16, 0.10, 0.62], 0.05), 'under')
    # Seats.
    B.add(*box([0, 0.665, -0.70], [0.55, 0.055, 0.27], 0.045, 3), 'maroon')
    B.add(*box([0, 0.965, -1.09], [0.55, 0.23, 0.055], 0.045, 3), 'maroon')
    B.add(*box([0, 0.50, 0.24], [0.27, 0.15, 0.17], 0.02), 'green')
    B.add(*box([0, 0.655, 0.24], [0.30, 0.05, 0.20], 0.04, 3), 'seat')
    B.add(*box([0, 0.90, -0.02], [0.27, 0.10, 0.03], 0.028, 3), 'seat')
    B.add(*tube(smooth([[-0.56, 0.62, -0.10], [-0.56, 0.98, -0.10], [0.56, 0.98, -0.10], [0.56, 0.62, -0.10]], 2), 0.015, 7), 'steel')
    # Handlebar, front fork and wheel.
    B.add(*tube(smooth([[-0.33, 1.02, 0.64], [-0.17, 1.03, 0.70], [0, 0.97, 0.76], [0.17, 1.03, 0.70], [0.33, 1.02, 0.64]], 2), 0.014, 8), 'steel')
    for s in (1, -1):
        B.add(*tube([[s * 0.22, 1.024, 0.676], [s * 0.335, 1.02, 0.638]], 0.019, 8), 'black')
        B.add(*tube([[s * 0.20, 1.03, 0.69], [s * 0.31, 1.00, 0.72]], 0.006, 5), 'steel')
    B.add(*tube([[0, 0.98, 0.76], [0, 0.55, 0.90], [0.075, 0.42, 0.95], [0.075, 0.205, 0.985]], 0.022, 8), 'black')
    a = np.linspace(0.45, 2.75, 13)
    G = [[[x, 0.205 + (0.245 + 0.012 * (1 - (x / 0.085) ** 2)) * np.sin(q), zf + (0.245 + 0.012 * (1 - (x / 0.085) ** 2)) * np.cos(q)] for x in np.linspace(-0.085, 0.085, 7)] for q in a]
    B.add(*sheet(np.array(G), 0.008), 'green')

    def small_wheel(x, z):
        for s in (1, -1):
            c = np.array([x, R, z])
            w = 0.052
            p, f = spun([(0.115, w * 0.7), (0.135, w * 0.95), (0.175, w), (0.197, w * 0.8), (R, w * 0.4), (R, 0)], s, 24)
            B.add(p + c, f, 'rubber', hub=(z, R))
            p, f = spun([(0.004, w * 0.95), (0.03, w * 0.95), (0.034, w * 0.45), (0.085, w * 0.35), (0.10, w * 0.75), (0.118, w * 0.8)], s, 20)
            B.add(p + c, f, 'grey', hub=(z, R))
            for k in range(4):
                q = k * np.pi / 2
                B.add(*box(c + [s * w * 0.5, 0.055 * np.cos(q), 0.055 * np.sin(q)], [0.006, 0.007, 0.007]), 'steel', hub=(z, R))
    small_wheel(0, zf)
    small_wheel(0.53, zr)
    small_wheel(-0.53, zr)
    B.add(*tube([[-0.5, 0.215, zr], [0.5, 0.215, zr]], 0.025, 8), 'under')
    B.add(*tube(smooth([[-0.60, 0.40, -1.36], [-0.3, 0.40, -1.37], [0.3, 0.40, -1.37], [0.60, 0.40, -1.36]], 1), 0.018, 8), 'black')
    B.add(*tube([[0.30, 0.32, -1.1], [0.30, 0.31, -1.36]], 0.02, 8), 'steel')
    for s in (1, -1):
        badge(B, 'badge', [s * 0.6425, 0.76, -0.86], s)
    put_plate(B, 'plate', [0, 0.455, -1.334], -1)
    put_plate(B, 'plate', [0, 0.545, 1.168], 1, -0.05)
    mirrors(B, [0.565, 1.02, 0.90], [0.70, 1.16, 0.88], (0.05, 0.075))
    B.add(*box([0.20, 1.08, 0.80], [0.07, 0.05, 0.045], 0.012), 'gloss')      # the meter
    return B


# ---------- scooter ----------
def scooter():
    P = Paint()
    P.view('side', (0, 0, 640, 420), (-1.0, 0.1), (0.8, 0.1 + 1.8 * 416 / 636))
    P.view('front', (0, 420, 380, 440), (-0.40, 0.15), (0.40, 0.15 + 0.8 * 436 / 376))
    P.view('back', (380, 420, 380, 440), (-0.40, 0.15), (0.40, 0.15 + 0.8 * 436 / 376))
    P.view('top', (640, 0, 300, 400), (-0.40, -1.0), (0.40, 0.08))
    P.view('plate', (800, 420, 180, 100), (-0.10, -0.055), (0.10, 0.055))
    coat = dict(colour=(226, 226, 226), dye=1, rough=0.24, metal=0)
    for v in ('side', 'front', 'back', 'top'):
        P.fill(v, **coat)
    gap = dict(colour=(14, 14, 14), dye=0, rough=0.7, relief=-3)
    P.line('side', smooth([(0.05, 0.60), (-0.35, 0.56), (-0.95, 0.66)], 3), 0.006, **gap)
    P.line('side', [(-0.42, 0.56), (-0.45, 0.30)], 0.006, **gap)
    P.line('side', smooth([(-0.05, 0.50), (-0.4, 0.45), (-0.9, 0.58)], 3), 0.05, blur=9, relief=3, add=True)
    P.poly('side', [(-0.62, 0.475), (-0.44, 0.465), (-0.45, 0.45), (-0.62, 0.46)], colour=(196, 198, 202), dye=0, metal=0.9, rough=0.2)
    P.poly('side', [(-1.0, 0.1), (0.2, 0.1), (0.2, 0.30), (-1.0, 0.33)], **BLACK)
    for y in (0.36, 0.40, 0.44):
        P.line('side', [(-0.30, y), (-0.12, y + 0.02)], 0.012, colour=(20, 20, 20), dye=0, relief=-4)
    P.poly('front', [(-0.045, 0.52), (0.045, 0.52), (0.06, 0.60), (-0.06, 0.60)], **BLACK, relief=-3)
    P.line('front', [(0.05, 0.86), (0.10, 0.62), (0.05, 0.42)], 0.02, blur=5, mirror=True, relief=5, add=True)
    P.line('front', [(-0.05, 0.78), (0.05, 0.78)], 0.012, colour=(196, 198, 202), dye=0, metal=0.9)
    plate(P, 'plate', 'DL 9S|QX 2716', WHITE_PLATE)
    B = Body(P)

    def look(p, n):
        if abs(n[0]) > 0.55:
            return 'side', np.stack([p[:, 2], p[:, 1]], 1)
        if n[1] < -0.6:
            return 'under', None
        if n[2] > 0.45:
            return 'front', np.stack([p[:, 0], p[:, 1]], 1)
        if n[2] < -0.45:
            return 'back', np.stack([-p[:, 0], p[:, 1]], 1)
        return 'top', np.stack([p[:, 0], np.clip(p[:, 2], -1, 0.08)], 1)
    R, zf, zr = 0.225, 0.625, -0.635
    for z, w in ((zf, 0.09), (zr, 0.095)):
        open_wheel(B, z, R, w, 0.145, 5, drum=0.07, look='steel')
    # Rear body: a rounded shell from the footboard to the tail lamp.
    S = [(0.03, 0.10, 0.40, 0.66), (0.0, 0.135, 0.33, 0.715), (-0.15, 0.155, 0.30, 0.735), (-0.35, 0.178, 0.33, 0.735), (-0.55, 0.185, 0.41, 0.745), (-0.72, 0.17, 0.49, 0.765), (-0.86, 0.13, 0.565, 0.775), (-0.95, 0.075, 0.625, 0.765), (-0.975, 0.03, 0.665, 0.745)]
    zs = np.linspace(S[0][0], S[-1][0], 19)
    arr = np.array(S)[::-1]
    fit = lambda k: np.interp(zs, arr[:, 0], arr[:, k])
    B.add(*loft([oval([0, (a + b) / 2, z], w, (b - a) / 2, 24, 3.0) for z, w, a, b in zip(zs, fit(1), fit(2), fit(3))]), look)
    # Seat.
    S = [(0.03, 0.06, 0.725, 0.765), (0.0, 0.10, 0.72, 0.785), (-0.12, 0.125, 0.72, 0.80), (-0.35, 0.15, 0.725, 0.805), (-0.50, 0.15, 0.735, 0.83), (-0.68, 0.135, 0.755, 0.84), (-0.77, 0.10, 0.765, 0.83), (-0.79, 0.05, 0.775, 0.815)]
    B.add(*loft([oval([0, (a + b) / 2, z], w, (b - a) / 2, 20, 2.8) for z, w, a, b in S]), 'seat')
    # Footboard and centre spine.
    B.add(*box([0, 0.235, 0.19], [0.165, 0.025, 0.20], 0.02), 'black')
    for x in np.linspace(-0.12, 0.12, 6):
        B.add(*box([x, 0.262, 0.19], [0.006, 0.004, 0.16]), 'grey')
    B.add(*box([0.17, 0.235, 0.18], [0.012, 0.035, 0.20], 0.011), 'paint')
    B.add(*box([-0.17, 0.235, 0.18], [0.012, 0.035, 0.20], 0.011), 'paint')
    B.add(*box([0, 0.19, -0.05], [0.10, 0.04, 0.38], 0.03), 'under')
    # Front apron, curved round the knees.
    G = []
    for s in np.linspace(0, 1, 11):
        y = 0.225 + s * 0.70
        w = np.interp(s, [0, 0.15, 0.5, 0.8, 1], [0.16, 0.185, 0.215, 0.195, 0.115])
        mid = np.interp(s, [0, 0.12, 0.35, 0.7, 1], [0.38, 0.45, 0.475, 0.435, 0.375])
        G.append([[x * w, y - 0.015 * abs(x) ** 3 * s, mid - 0.085 * abs(x) ** 2.4] for x in np.linspace(-1, 1, 13)])
    a = sheet(np.array(G), 0.03)
    if a[0][len(a[0]) // 2 + 70][2] > a[0][70][2]:
        a = sheet(np.array(G)[:, ::-1], 0.03)
    B.add(*a, lambda p, n: ('black', None) if n[2] < -0.2 else look(p, n))
    B.add(*box([0, 0.62, 0.375], [0.10, 0.14, 0.05], 0.04, 3), 'black')
    B.add(*box([0, 0.50, 0.40], [0.055, 0.26, 0.045], 0.04, 3), 'paint')
    lamp_y = 0.985
    B.add(*loft([oval([0, lamp_y + d, z], w, h, 18, 2.6) for z, w, h, d in ((0.455, 0.055, 0.045, -0.01), (0.445, 0.09, 0.065, -0.008), (0.40, 0.125, 0.075, 0), (0.33, 0.13, 0.065, 0.005), (0.27, 0.10, 0.045, 0.012), (0.25, 0.06, 0.03, 0.015))]), lambda p, n: ('lamp', None) if n[2] > 0.72 and p.mean(0)[2] > 0.43 else ('black', None) if p.mean(0)[2] < 0.30 and n[1] > -0.2 else look(p, n))
    lamp(B, [0, lamp_y - 0.008, 0.44], 0.062, 0.04, squash=0.8)
    for s in (1, -1):
        B.add(*box([s * 0.115, 0.80, 0.425], [0.032, 0.022, 0.02], 0.018), 'amber')
        B.add(*tube([[s * 0.09, 1.0, 0.30], [s * 0.20, 1.02, 0.285], [s * 0.36, 1.03, 0.265]], 0.0125, 8), 'black')
        B.add(*tube([[s * 0.255, 1.026, 0.275], [s * 0.365, 1.03, 0.264]], 0.018, 9), 'rubber')
        B.add(*tube([[s * 0.17, 1.02, 0.315], [s * 0.30, 1.015, 0.325], [s * 0.35, 1.01, 0.318]], 0.005, 5), 'steel')
        B.add(*tube([[s * 0.055, 0.225, zf], [s * 0.065, 0.36, 0.565], [s * 0.05, 0.50, 0.50]], 0.017, 7), 'grey')
    q = np.linspace(0.12, 2.7, 14)
    G = [[[x, R + (0.262 + 0.02 * (1 - (x / 0.075) ** 2)) * np.sin(k), zf + (0.262 + 0.02 * (1 - (x / 0.075) ** 2)) * np.cos(k)] for x in np.linspace(-0.075, 0.075, 7)] for k in q]
    B.add(*sheet(np.array(G), 0.008), lambda p, n: ('under', None) if n @ (p.mean(0) - [0, R, zf]) < 0 else ('paint', None))
    # Engine case, exhaust, stand, tail lamp, grab rail, plate.
    B.add(*box([0.105, 0.25, -0.47], [0.05, 0.075, 0.23], 0.045, 3), 'grey')
    B.add(*tube(smooth([[-0.09, 0.22, -0.15], [-0.125, 0.20, -0.30], [-0.13, 0.225, -0.45]], 2), 0.014, 7), 'steel')
    B.add(*tube([[-0.13, 0.225, -0.42], [-0.135, 0.24, -0.50], [-0.14, 0.27, -0.80], [-0.14, 0.275, -0.84]], [0.02, 0.045, 0.048, 0.03], 12), 'black')
    B.add(*box([-0.178, 0.262, -0.66], [0.006, 0.03, 0.11], 0.005), 'chrome')
    B.add(*tube([[0.10, 0.20, -0.18], [0.125, 0.16, -0.30], [0.13, 0.15, -0.42]], 0.010, 6), 'steel')
    B.add(*box([0, 0.70, -0.958], [0.075, 0.032, 0.024], 0.02, 3), 'red')
    for s in (1, -1):
        B.add(*box([s * 0.115, 0.695, -0.905], [0.036, 0.024, 0.026], 0.02), 'amber')
    B.add(*tube(smooth([[0.13, 0.79, -0.62], [0.13, 0.83, -0.80], [0.06, 0.84, -0.90], [-0.06, 0.84, -0.90], [-0.13, 0.83, -0.80], [-0.13, 0.79, -0.62]], 2), 0.012, 7), 'steel')
    B.add(*box([0, 0.55, -0.90], [0.085, 0.13, 0.012], 0.01), 'black')
    put_plate(B, 'plate', [0, 0.53, -0.916], -1, 0.0)
    mirrors(B, [0.17, 1.03, 0.29], [0.265, 1.155, 0.30])
    return B


# ---------- motorbike ----------
def motorbike():
    P = Paint()
    P.view('side', (0, 0, 640, 420), (-1.0, 0.1), (0.8, 0.1 + 1.8 * 416 / 636))
    P.view('front', (0, 420, 300, 300), (-0.3, 0.6), (0.3, 1.2))
    P.view('top', (640, 0, 300, 400), (-0.3, -0.4), (0.3, 0.42))
    P.view('plate', (800, 420, 180, 100), (-0.10, -0.055), (0.10, 0.055))
    coat = dict(colour=(226, 226, 226), dye=1, rough=0.2, metal=0)
    for v in ('side', 'front', 'top'):
        P.fill(v, **coat)
    stripe = dict(colour=(206, 208, 212), dye=0, rough=0.25, metal=0.6)
    P.poly('side', smooth([(0.40, 0.90), (0.20, 0.93), (-0.02, 0.86), (0.0, 0.835), (0.2, 0.895), (0.40, 0.875)], 2), **stripe)
    P.poly('side', [(0.36, 0.865), (0.20, 0.885), (0.04, 0.84), (0.06, 0.825), (0.2, 0.865), (0.36, 0.848)], colour=(170, 28, 24), dye=0)
    P.poly('side', smooth([(-0.08, 0.66), (-0.36, 0.70), (-0.75, 0.80), (-0.78, 0.78), (-0.36, 0.665), (-0.08, 0.635)], 2), **stripe)
    P.oval('top', (0, 0.19), 0.042, colour=(200, 202, 206), dye=0, rough=0.15, metal=1, relief=3)
    P.oval('top', (0, 0.19), 0.012, colour=(30, 30, 30), relief=-2)
    plate(P, 'plate', 'DL 7S|KB 5093', WHITE_PLATE)
    B = Body(P)

    def look(p, n):
        if abs(n[0]) > 0.5:
            return 'side', np.stack([p[:, 2], p[:, 1]], 1)
        if n[1] < -0.6:
            return 'under', None
        if n[1] > 0.4:
            return 'top', np.stack([p[:, 0], np.clip(p[:, 2], -0.4, 0.42)], 1)
        return 'paint', None
    R, zf, zr = 0.302, 0.665, -0.585
    open_wheel(B, zf, R, 0.078, 0.236, 6, look='steel', n=36)
    open_wheel(B, zr, R, 0.088, 0.232, 6, drum=0.085, look='steel', n=36)
    # Frame.
    for s in (1, -1):
        B.add(*tube([[s * 0.03, 0.86, 0.36], [s * 0.09, 0.62, 0.22], [s * 0.10, 0.36, 0.20], [s * 0.10, 0.30, -0.12]], 0.015, 7), 'black')
        B.add(*tube([[s * 0.04, 0.80, 0.30], [s * 0.10, 0.74, -0.10], [s * 0.115, 0.76, -0.55], [s * 0.10, 0.79, -0.72]], 0.014, 7), 'black')
        B.add(*tube([[s * 0.10, 0.36, -0.12], [s * 0.095, 0.31, -0.35], [s * 0.08, R, zr]], 0.018, 7), 'black')
        # Shock absorbers with springs.
        B.add(*tube([[s * 0.125, 0.72, -0.44], [s * 0.12, 0.33, -0.56]], 0.012, 7), 'chrome')
        a = np.linspace(0, 7 * 2 * np.pi, 57)
        top, bot = np.array([s * 0.125, 0.70, -0.445]), np.array([s * 0.121, 0.42, -0.532])
        B.add(*tube([top + (bot - top) * k / a[-1] + [0.021 * np.cos(k), 0, 0.021 * np.sin(k)] for k in a], 0.0045, 4), 'chrome')
        # Front fork.
        B.add(*tube([[s * 0.085, 0.96, 0.415], [s * 0.085, 0.60, 0.545]], 0.015, 9), 'chrome')
        B.add(*tube([[s * 0.085, 0.62, 0.538], [s * 0.085, R - 0.02, zf]], 0.022, 9), 'grey')
        B.add(*tube([[s * 0.10, 0.31, 0.03], [s * 0.255, 0.305, 0.03]], 0.014, 8), 'rubber')
        B.add(*tube([[s * 0.10, 0.37, -0.29], [s * 0.245, 0.375, -0.30]], 0.013, 8), 'rubber')
        B.add(*tube([[s * 0.03, 1.0, 0.40], [s * 0.15, 1.055, 0.36], [s * 0.36, 1.045, 0.275]], 0.011, 8), 'chrome')
        B.add(*tube([[s * 0.245, 1.05, 0.323], [s * 0.37, 1.045, 0.27]], 0.017, 9), 'rubber')
        B.add(*tube([[s * 0.17, 1.05, 0.37], [s * 0.30, 1.035, 0.375], [s * 0.36, 1.03, 0.35]], 0.005, 5), 'steel')
        lamp_at = [s * 0.165, 0.90, 0.43]
        B.add(*tube([[s * 0.06, 0.90, 0.43], [s * 0.14, 0.90, 0.43]], 0.007, 5), 'black')
        B.add(*box(lamp_at, [0.028, 0.026, 0.032], 0.022, 3), 'amber')
        B.add(*tube([[s * 0.05, 0.72, -0.80], [s * 0.12, 0.72, -0.80]], 0.007, 5), 'black')
        B.add(*box([s * 0.15, 0.72, -0.80], [0.028, 0.026, 0.032], 0.022, 3), 'amber')
        # Side panel.
        S = [(-0.02, 0.60, 0.735, 0.105), (-0.15, 0.555, 0.745, 0.128), (-0.30, 0.575, 0.755, 0.138), (-0.38, 0.63, 0.76, 0.135)]
        B.add(*loft([oval([s * (w - 0.012), (a + b) / 2, z], 0.018, (b - a) / 2, 12, 3) for z, a, b, w in S]), look)
        S = [(-0.38, 0.70, 0.785, 0.128), (-0.60, 0.73, 0.80, 0.125), (-0.76, 0.76, 0.82, 0.10), (-0.84, 0.785, 0.825, 0.05)]
        B.add(*loft([oval([s * (w - 0.02), (a + b) / 2, z], 0.024, (b - a) / 2, 12, 3) for z, a, b, w in S]), look)
    # Tank.
    S = [(0.40, 0.045, 0.84, 0.90), (0.385, 0.085, 0.80, 0.94), (0.33, 0.12, 0.765, 0.972), (0.22, 0.14, 0.75, 0.985), (0.10, 0.135, 0.75, 0.965), (0.0, 0.105, 0.755, 0.90), (-0.06, 0.07, 0.765, 0.845)]
    arr = np.array(S)[::-1]
    zs = np.linspace(0.40, -0.06, 15)
    fit = lambda k: np.interp(zs, arr[:, 0], arr[:, k])
    B.add(*loft([oval([0, (a + b) / 2, z], w, (b - a) / 2, 24, 2.5) for z, w, a, b in zip(zs, fit(1), fit(2), fit(3))]), look)
    # Seat.
    S = [(0.03, 0.06, 0.80, 0.835), (0.0, 0.085, 0.785, 0.845), (-0.15, 0.12, 0.765, 0.835), (-0.32, 0.135, 0.765, 0.84), (-0.42, 0.135, 0.77, 0.865), (-0.62, 0.125, 0.785, 0.88), (-0.72, 0.10, 0.80, 0.875), (-0.745, 0.05, 0.82, 0.86)]
    B.add(*loft([oval([0, (a + b) / 2, z], w, (b - a) / 2, 20, 3) for z, w, a, b in S]), 'seat')
    # Engine: crankcase, finned cylinder, covers.
    B.add(*box([0, 0.36, -0.02], [0.095, 0.085, 0.17], 0.05, 3), 'grey')
    for s in (1, -1):
        p, f = spun([(0.004, 0.022), (0.06, 0.02), (0.078, 0.006), (0.082, -0.02)], s, 20)
        B.add(p + np.array([s * 0.10, 0.36, 0.06 if s < 0 else -0.05]), f, 'steel')
    for k in range(7):
        y = 0.455 + k * 0.022
        B.add(*box([0, y, 0.075 + k * 0.006], [0.072 - 0.002 * k, 0.005, 0.075]), 'grey')
    B.add(*box([0, 0.53, 0.09], [0.05, 0.10, 0.055], 0.01), 'under')
    B.add(*box([0, 0.63, 0.10], [0.055, 0.025, 0.06], 0.018), 'steel')
    B.add(*box([0, 0.61, -0.02], [0.05, 0.05, 0.06], 0.02), 'black')
    # Exhaust on the right, chain cover and saree guard on the left.
    B.add(*tube(smooth([[-0.03, 0.55, 0.16], [-0.06, 0.48, 0.235], [-0.10, 0.30, 0.20], [-0.125, 0.255, 0.05], [-0.13, 0.26, -0.25]], 3), 0.017, 9), 'chrome')
    B.add(*tube([[-0.13, 0.26, -0.22], [-0.135, 0.27, -0.30], [-0.15, 0.335, -0.80], [-0.15, 0.34, -0.83]], [0.018, 0.036, 0.042, 0.022], 12), 'chrome')
    B.add(*box([0.085, 0.335, -0.34], [0.012, 0.045, 0.26], 0.012), 'black')
    for z in (-0.48, -0.56, -0.64, -0.72):
        B.add(*tube([[0.15, 0.70, z], [0.155, 0.42, z]], 0.005, 5), 'chrome')
    B.add(*tube([[0.15, 0.70, -0.44], [0.155, 0.42, -0.44], [0.155, 0.40, -0.60], [0.155, 0.42, -0.76], [0.15, 0.70, -0.76]], 0.007, 6), 'chrome')
    B.add(*tube(smooth([[-0.20, 0.42, 0.30], [-0.23, 0.60, 0.33], [-0.16, 0.72, 0.33], [0.16, 0.72, 0.33], [0.23, 0.60, 0.33], [0.20, 0.42, 0.30], [0.08, 0.36, 0.22]], 2), 0.011, 7), 'chrome')      # leg guard
    B.add(*tube([[0.10, 0.30, -0.08], [0.13, 0.22, -0.16], [0.135, 0.20, -0.30]], 0.009, 6), 'steel')
    # Mudguards.
    for zc, r, a0, a1, w, l in ((zf, 0.335, 0.35, 2.75, 0.055, 'paint'), (zr, 0.345, 0.62, 2.95, 0.068, 'black')):
        G = [[[x, R + (r + 0.016 * (1 - (x / w) ** 2)) * np.sin(k), zc + (r + 0.016 * (1 - (x / w) ** 2)) * (-np.cos(k) if zc < 0 else np.cos(k))] for x in np.linspace(-w, w, 7)] for k in np.linspace(a0, a1 if zc > 0 else 2.2, 15)]
        c = np.array([0, R, zc])
        B.add(*sheet(np.array(G), 0.006), lambda p, n, c=c, l=l: ('under', None) if n @ (p.mean(0) - c) < 0 else (l, None))
    # Headlamp cowl, clocks, tail lamp, rail, plate.
    B.add(*loft([oval([0, 0.915 + d, z], w, h, 20, 2.6) for z, w, h, d in ((0.575, 0.085, 0.075, 0), (0.565, 0.10, 0.092, 0), (0.50, 0.118, 0.115, 0.01), (0.43, 0.115, 0.115, 0.03), (0.38, 0.085, 0.08, 0.06))]), lambda p, n: ('front', np.stack([p[:, 0], p[:, 1]], 1)) if n[2] > 0.4 else ('paint', None))
    lamp(B, [0, 0.912, 0.562], 0.088, 0.05, squash=0.88)
    B.add(*box([0, 1.045, 0.415], [0.085, 0.022, 0.04], 0.018), 'black')
    B.add(*box([0, 0.795, -0.855], [0.055, 0.032, 0.022], 0.018, 3), 'red')
    B.add(*tube(smooth([[0.125, 0.83, -0.52], [0.13, 0.875, -0.76], [0.06, 0.885, -0.84], [-0.06, 0.885, -0.84], [-0.13, 0.875, -0.76], [-0.125, 0.83, -0.52]], 2), 0.011, 7), 'chrome')
    B.add(*box([0, 0.66, -0.862], [0.075, 0.10, 0.006], 0.005), 'black')
    put_plate(B, 'plate', [0, 0.65, -0.871], -1, 0.0)
    mirrors(B, [0.20, 1.06, 0.345], [0.295, 1.18, 0.36])
    return B
