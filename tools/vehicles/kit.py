"""Shared parts for building vehicles: rounded shapes, wheels, painted surfaces, thinning and packing. Used by build.py.

Space: x to the vehicle's left, y up, z forward, in metres, with the middle of the vehicle on the ground at 0, 0, 0.
"""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage
from scipy.spatial import cKDTree

SIZE, FINE = 1024, 2
# name: colour, share taken by the dye, roughness, metalness
SWATCH = {
    'paint': ((225, 225, 225), 1, 0.28, 0), 'black': ((24, 24, 25), 0, 0.55, 0), 'gloss': ((14, 14, 15), 0, 0.15, 0), 'grey': ((92, 94, 97), 0, 0.5, 0), 'chrome': ((205, 207, 210), 0, 0.12, 1), 'steel': ((140, 142, 145), 0, 0.38, 0.9),
    'seat': ((30, 29, 29), 0, 0.62, 0), 'rubber': ((27, 26, 26), 0, 0.9, 0), 'red': ((150, 16, 14), 0, 0.15, 0), 'amber': ((226, 120, 22), 0, 0.2, 0), 'lamp': ((228, 232, 236), 0, 0.08, 0.35), 'glass': ((20, 26, 28), 0, 0.05, 0),
    'green': ((22, 104, 58), 0, 0.4, 0), 'yellow': ((238, 176, 22), 0, 0.5, 0), 'under': ((16, 16, 17), 0, 0.95, 0), 'maroon': ((96, 34, 34), 0, 0.6, 0)}
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


class Paint:
    """The pictures wrapped round one vehicle: colour with a dye share, roughness, metal and relief, drawn in metres."""
    def __init__(self):
        n = SIZE * FINE
        self.colour, self.dye = np.full((n, n, 3), 24, 'float32'), np.zeros((n, n), 'float32')
        self.rough, self.metal, self.relief = np.full((n, n), 0.6, 'float32'), np.zeros((n, n), 'float32'), np.zeros((n, n), 'float32')
        self.views = {}
        k = 0
        for name, (c, d, r, m) in SWATCH.items():
            x, y = 800 + k % 8 * 28, 992 + k // 8 * 16
            s = np.s_[y * FINE:(y + 16) * FINE, x * FINE:(x + 28) * FINE]
            self.colour[s], self.dye[s], self.rough[s], self.metal[s] = c, d, r, m
            k += 1

    @staticmethod
    def swatch(name):
        k = list(SWATCH).index(name)
        return ((800 + k % 8 * 28 + 14) / SIZE, (992 + k // 8 * 16 + 8) / SIZE)

    def view(self, name, slot, lo, hi):
        """A flat view: metre range lo..hi (across, up) is spread over a slot (x, y, w, h) of the picture."""
        self.views[name] = (slot, np.array(lo, float), np.array(hi, float))

    def uv(self, name, p):
        (x, y, w, h), lo, hi = self.views[name]
        t = (np.asarray(p, float) - lo) / (hi - lo)
        return np.stack([(x + 2 + t[..., 0] * (w - 4)) / SIZE, (y + 2 + (1 - t[..., 1]) * (h - 4)) / SIZE], -1)

    def scale(self, name):
        (x, y, w, h), lo, hi = self.views[name]
        return (w - 4) / (hi[0] - lo[0]) * FINE

    def _apply(self, name, mask, colour=None, dye=None, rough=None, metal=None, relief=None, add=False):
        (x, y, w, h), _, _ = self.views[name]
        s = np.s_[y * FINE:(y + h) * FINE, x * FINE:(x + w) * FINE]
        m = mask
        if colour is not None and max(colour) < 46 and dye is not None:      # dark paint times any dye stays dark; without this, seams on dark cars get pale edges
            dye = 1
        if colour is not None:
            c = np.asarray(colour, 'float32')
            self.colour[s] += (c - self.colour[s]) * m[..., None]
        for v, a in ((dye, self.dye), (rough, self.rough), (metal, self.metal)):
            if v is not None:
                a[s] += (v - a[s]) * m
        if relief is not None:
            self.relief[s] += relief * m if add else (relief - self.relief[s]) * m

    def _mask(self, name, draw, blur=0):
        (x, y, w, h), _, _ = self.views[name]
        im = Image.new('L', (w * FINE, h * FINE))
        off = np.array([x, y]) * FINE
        to = lambda p: [tuple(q) for q in self.uv(name, np.atleast_2d(p)) * SIZE * FINE - off]
        draw(ImageDraw.Draw(im), to)
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur))
        return np.asarray(im, 'float32') / 255

    def fill(self, name, **k):
        (x, y, w, h), _, _ = self.views[name]
        self._apply(name, np.ones((h * FINE, w * FINE), 'float32'), **k)

    def poly(self, name, pts, blur=0.7, mirror=False, **k):
        for q in ([pts, [(-a, b) for a, b in pts]] if mirror else [pts]):
            self._apply(name, self._mask(name, lambda d, to: d.polygon(to(q), fill=255), blur), **k)

    def line(self, name, pts, width, blur=0.7, mirror=False, **k):
        w = max(1, int(round(width * self.scale(name))))
        for q in ([pts, [(-a, b) for a, b in pts]] if mirror else [pts]):
            self._apply(name, self._mask(name, lambda d, to: d.line(to(q), fill=255, width=w, joint='curve'), blur), **k)

    def oval(self, name, at, rx, ry=None, blur=0.7, mirror=False, **k):
        ry = ry or rx
        t = np.linspace(0, 2 * np.pi, 48)
        self.poly(name, list(zip(at[0] + rx * np.cos(t), at[1] + ry * np.sin(t))), blur, mirror, **k)

    def text(self, name, at, height, words, colour, wide=9.0):
        (x, y, w, h), _, _ = self.views[name]
        px = int(height * self.scale(name))
        f = ImageFont.truetype(FONT, max(px, 6))
        box = f.getbbox(words)
        im = Image.new('L', (box[2] + 4, box[3] + 4))
        ImageDraw.Draw(im).text((2, 2), words, font=f, fill=255)
        most = int(wide * self.scale(name))
        if im.width > most:      # number plates use a narrow letter
            im = im.resize((most, im.height), Image.LANCZOS)
        c = (self.uv(name, at) * SIZE - [x, y]) * FINE
        full = Image.new('L', (w * FINE, h * FINE))
        full.paste(im, (int(c[0] - im.width / 2), int(c[1] - im.height / 2)))
        self._apply(name, np.asarray(full, 'float32') / 255, colour=colour)

    def finish(self):
        """Two pictures: colour with dye share, and bumps with roughness and metal."""
        down = lambda a: a.reshape(SIZE, FINE, SIZE, FINE, -1).mean((1, 3))
        relief = ndimage.gaussian_filter(self.relief, 1.2)
        gy, gx = np.gradient(relief)
        k = 0.55       # relief is in millimetres; a pixel is about two
        n = np.stack([-gx * k, gy * k], -1)
        n = down(n)
        n /= np.maximum(1, np.linalg.norm(n, axis=-1, keepdims=True) / 0.9)
        a = np.concatenate([down(self.colour), down(self.dye) * 255], -1)
        b = np.concatenate([n * 127 + 128, down(self.rough) * 255, 255 - down(self.metal) * 255], -1)
        return Image.fromarray(np.clip(a, 0, 255).round().astype('uint8')), Image.fromarray(np.clip(b, 0, 255).round().astype('uint8'))


# ---------- shapes ----------
class Body:
    """Collects pieces: each has points, faces, a texture coordinate per corner, and the wheel it turns with."""
    def __init__(self, paint):
        self.paint, self.pieces, self.quiet = paint, [], False      # quiet pieces cast no soft shade on the rest

    def add(self, pts, faces, look='black', uv=None, hub=None, want=None, name='', keep=True, flat=False):
        """`look` is a swatch name, or a function giving (view, coordinates) for a face's points and normal."""
        pts = np.asarray(pts, float)
        faces = [list(f) for f in faces]
        if uv is None and callable(look):
            uv = []
            for f in faces:
                p = pts[f]
                n = np.cross(p[1] - p[0], p[2] - p[0])
                if len(f) > 3:
                    n = np.cross(p[2] - p[0], p[3] - p[1])
                view, q = look(p, n / (np.linalg.norm(n) + 1e-12))
                uv.append(np.tile(self.paint.swatch(view), (len(f), 1)) if q is None else self.paint.uv(view, q))
        elif uv is None:
            uv = [np.tile(self.paint.swatch(look), (len(f), 1)) for f in faces]
        self.pieces.append(dict(pts=pts, faces=faces, uv=uv, hub=hub, want=want, name=name, keep=keep, flat=flat, quiet=self.quiet))

    def mirror(self, start):
        """Copies every piece added since `start` to the other side."""
        for p in list(self.pieces[start:]):
            q = dict(p)
            q['pts'] = p['pts'] * [-1, 1, 1]
            q['faces'] = [f[::-1] for f in p['faces']]
            q['uv'] = [u[::-1] for u in p['uv']]
            self.pieces.append(q)


def grid(nu, nv, wrap=False):
    return [[j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i] for j in range(nv - 1) for i in range(nu if wrap else nu - 1)]


def out(pts, faces):
    """Turns a closed shape's faces to point outwards."""
    p = np.asarray(pts, float)
    c = p.mean(0)
    v = sum(np.dot(p[f[0]] - c, np.cross(p[f[k]] - c, p[f[k + 1]] - c)) for f in faces for k in range(1, len(f) - 1))
    return faces if v > 0 else [f[::-1] for f in faces]


def box(c, half, r=0.0, n=2):
    """A box with rounded edges of radius r."""
    c, half = np.array(c, float), np.array(half, float)
    if r <= 0:
        pts = [c + half * [x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        return pts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    r = min(r, half.min() * 0.999)
    nu, nv = 4 * (n + 1), 2 * (n + 1)
    pts = []
    for j in range(nv):
        v = -np.pi / 2 + (j % (n + 1)) / n * np.pi / 2 + (np.pi / 2 if j > n else 0)
        for i in range(nu):
            q = i // (n + 1)
            u = q * np.pi / 2 + (i % (n + 1)) / n * np.pi / 2
            d = np.array([np.cos(v) * np.cos(u), np.sin(v), np.cos(v) * np.sin(u)])
            s = np.array([1 if q in (0, 3) else -1, -1 if j <= n else 1, 1 if q in (0, 1) else -1])
            pts.append(c + s * (half - r) + d * r)
    f = grid(nu, nv, True) + [list(range(nu))[::-1], list(range(nu * (nv - 1), nu * nv))]
    return pts, out(pts, f)


def loft(sections, caps=True):
    """Skins a list of equal-length closed rings."""
    n = len(sections[0])
    pts = np.concatenate([np.asarray(s, float) for s in sections])
    f = grid(n, len(sections), True)
    if caps:
        f += [list(range(n))[::-1], list(range(n * (len(sections) - 1), n * len(sections)))]
    return pts, out(pts, f)


def oval(c, rx, ry, n=16, power=2.4, tilt=0.0):
    """An upright rounded ring across the vehicle at c, leaning by `tilt` about the x axis."""
    t = np.arange(n) / n * 2 * np.pi
    x, y = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / power) * rx, np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / power) * ry
    return np.stack([c[0] + x, c[1] + y * np.cos(tilt), c[2] + y * np.sin(tilt)], 1)


def tube(path, r, n=8, closed=False):
    path = np.array(path, float)
    m, rings, last = len(path), [], None
    r = np.broadcast_to(r, m)
    for i, p in enumerate(path):
        t = path[(i + 1) % m] - path[i - 1] if closed or 0 < i < m - 1 else path[min(i + 1, m - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        a = np.cross(t, [0, 1, 0.05] if last is None else np.cross(last, t))
        a /= np.linalg.norm(a)
        if last is not None and a @ last < 0:
            a = -a
        last = a
        b = np.cross(t, a)
        k = np.arange(n) / n * 2 * np.pi
        rings.append(p + r[i] * (np.cos(k)[:, None] * a + np.sin(k)[:, None] * b))
    pts = np.concatenate(rings)
    f = grid(n, m, True)
    if closed:
        f += [[(m - 1) * n + i, (m - 1) * n + (i + 1) % n, (i + 1) % n, i] for i in range(n)]
        mid = path.mean(0)
        return pts, f if sum(np.cross(pts[q[1]] - pts[q[0]], pts[q[2]] - pts[q[0]]) @ (pts[q].mean(0) - path[q[0] // n]) for q in f[:n * 4]) > 0 else [q[::-1] for q in f]
    f += [list(range(n))[::-1], list(range(n * (m - 1), n * m))]
    ok = sum(np.cross(pts[q[1]] - pts[q[0]], pts[q[2]] - pts[q[0]]) @ (pts[q].mean(0) - (path[q[0] // n] + path[min(q[0] // n + 1, m - 1)]) / 2) for q in f[:n * (m - 1)])
    return pts, f if ok > 0 else [q[::-1] for q in f]


def smooth(pts, n=3):
    """Rounds the corners of an open line, keeping its ends."""
    p = np.array(pts, float)
    for _ in range(n):
        q = np.empty((2 * len(p) - 2, p.shape[1]))
        q[0::2], q[1::2] = p[:-1] * 0.75 + p[1:] * 0.25, p[:-1] * 0.25 + p[1:] * 0.75
        p = np.concatenate([p[:1], q, p[-1:]])
    return p


def spun(profile, x, n=28):
    """Turns (radius, across) points round the x axis; `x` is the side the profile faces."""
    t = np.arange(n) / n * 2 * np.pi
    pts = np.array([[x * a, r * np.cos(k), r * np.sin(k)] for r, a in profile for k in t])
    f = grid(n, len(profile), True)
    return pts, f if x < 0 else [q[::-1] for q in f]


def cut(pts, faces, tools):
    """Carves closed shapes out of a closed body with Blender. Returns points and faces."""
    def obj(p, f):
        me = bpy.data.meshes.new('b')
        me.from_pydata([tuple(map(float, v)) for v in p], [], [list(map(int, q)) for q in f])
        o = bpy.data.objects.new('b', me)
        bpy.context.scene.collection.objects.link(o)
        return o
    a = obj(pts, faces)
    ts = []
    for p, f in tools:
        t = obj(p, out(p, f))
        m = a.modifiers.new('c', 'BOOLEAN')
        m.operation, m.solver, m.object = 'DIFFERENCE', 'EXACT', t
        ts.append(t)
    ev = a.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    P = np.array([v.co[:] for v in me.vertices])
    F = [list(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    for o in [a] + ts:
        bpy.data.objects.remove(o)
    return P, F


# ---------- packing ----------
def normals(pts, faces):
    n = np.zeros_like(pts)
    for f in faces:
        for k in range(1, len(f) - 1):
            c = np.cross(pts[f[k]] - pts[f[0]], pts[f[k + 1]] - pts[f[0]])
            n[[f[0], f[k], f[k + 1]]] += c
    return n


def corner_normals(pts, faces, angle=38):
    """A direction for every corner: smooth across gentle bends, sharp at real edges."""
    pts = np.asarray(pts, float)
    fn = []
    for f in faces:
        v = sum((np.cross(pts[f[k]] - pts[f[0]], pts[f[k + 1]] - pts[f[0]]) for k in range(1, len(f) - 1)), np.zeros(3))
        fn.append(v)
    fn = np.array(fn)
    unit = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    keys = [tuple(k) for k in np.round(pts, 5)]
    round_v = {}
    for i, f in enumerate(faces):
        for v in f:
            round_v.setdefault(keys[v], []).append(i)
    limit = np.cos(np.radians(angle))
    res = []
    for i, f in enumerate(faces):
        for v in f:
            ids = round_v[keys[v]]
            ok = [j for j in ids if unit[j] @ unit[i] > limit]
            s = fn[ok].sum(0) if ok else fn[i]
            l = np.linalg.norm(s)
            res.append(s / l if l > 1e-12 else unit[i])
    return np.array(res)


def thin(piece, want):
    pts, faces, uv = piece['pts'], piece['faces'], piece['uv']
    tris = sum(len(f) - 2 for f in faces)
    me = bpy.data.meshes.new('m')
    me.from_pydata([tuple(p) for p in pts], [], faces)
    u = me.uv_layers.new(name='uv')
    u.data.foreach_set('uv', np.concatenate(uv).astype('f').ravel())
    o = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(o)
    if want < tris:
        w = o.modifiers.new('w', 'WELD')
        w.merge_threshold = 0.0004
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio, d.use_collapse_triangulate = want / tris, True
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    P = np.array([v.co[:] for v in m.vertices]).reshape(-1, 3)
    m.calc_loop_triangles()
    F = [list(t.vertices) for t in m.loop_triangles]
    L = np.array([t.loops[:] for t in m.loop_triangles]).reshape(-1)
    U = np.empty(len(m.loops) * 2, 'f')
    m.uv_layers[0].data.foreach_get('uv', U)
    ev.to_mesh_clear()
    bpy.data.objects.remove(o)
    return P, F, U.reshape(-1, 2)[L]


def assemble(body, budgets):
    """Every level of detail as flat arrays: position, normal, texture coordinate, wheel hub, shade and index."""
    allp, allf = [], []
    for p in body.pieces:
        if p['quiet']:
            continue
        n = len(allp)
        allp += [Vector(q) for q in p['pts']]
        allf += [[i + n for i in f] for f in p['faces']]
    tree = BVHTree.FromPolygons(allp, allf)
    k = np.arange(20) + 0.5
    phi, el = k * 2.39996, np.arccos(1 - k / 20)
    dome = np.stack([np.cos(phi) * np.sin(el), np.sin(phi) * np.sin(el), np.cos(el)], 1)
    cache = {}

    def shade(q, n):
        key = tuple(np.round(q, 2)) + tuple(np.round(n, 1))
        if key in cache:
            return cache[key]
        t = np.cross(n, [0.3, 1, 0.2])
        t /= np.linalg.norm(t) + 1e-9
        b, o, hits = np.cross(n, t), Vector(q + n * 0.006), 0
        for d in dome:
            v = d[0] * t + d[1] * b + d[2] * n
            r = tree.ray_cast(o, Vector(v), 0.9)
            if r[0] is not None:
                hits += 1 - r[3] / 0.9 * 0.7
            elif v[1] < -0.05 and q[1] < 0.9:      # the road under it is dark
                hits += 0.55 * np.exp(-max(q[1], 0) * 2.2)
        cache[key] = float(np.clip(1 - hits / 20, 0.03, 1))
        return cache[key]
    total = sum(sum(len(f) - 2 for f in p['faces']) for p in body.pieces if p['keep'] or True)
    levels = []
    for li, budget in enumerate(budgets):
        V, index, base = {k: [] for k in ('pos', 'normal', 'uv', 'hub', 'kind')}, [], 0
        ratio = min(1, budget / total)
        for p in body.pieces:
            tris = sum(len(f) - 2 for f in p['faces'])
            size = np.linalg.norm(np.ptp(p['pts'], axis=0))
            if li == 2 and size < 0.25 or li == 1 and size < 0.07:
                continue
            r = ratio if li else 1 if ratio >= 1 else ratio
            want = max(tris * r, 12 if li else 24)
            P, F, U = thin(p, want)
            if not F:
                continue
            N = corner_normals(P, F, 38 if li == 0 else 50)
            idx = np.array(F).reshape(-1)
            key = np.concatenate([idx[:, None], np.round(U * SIZE * 8).astype(int), np.round(N * 40).astype(int)], 1)
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            v = idx[first]
            V['pos'].append(P[v])
            V['normal'].append(N[first])
            V['uv'].append(U[first])
            V['hub'].append(np.tile(p['hub'] if p['hub'] else (0, 0), (len(v), 1)))
            ao = np.array([shade(a, b) for a, b in zip(P[v], N[first])])
            V['kind'].append(np.stack([np.full(len(v), 1 if p['hub'] else 0), np.round(ao * 255), np.zeros(len(v)), np.zeros(len(v))], 1))
            index.append(inv.reshape(-1) + base)
            base += len(v)
        levels.append(({k: np.concatenate(v) for k, v in V.items()}, np.concatenate(index)))
    return levels
