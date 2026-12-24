"""Things people wear and carry that are made in code: glasses, helmets, backpacks, phones, scarves and long hems. Used by crowd.py."""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree

from rocket import BONES

SWATCHES = [(22, 22, 24), (60, 62, 66), (205, 205, 205), (120, 30, 28), (30, 44, 78), (70, 54, 40), (235, 235, 235), (150, 120, 60)]


class Part:
    """One piece: points, joint weights, texture coordinates, faces as (point, coordinate) pairs, picture and tint group."""
    def __init__(self, name, pts, w, uv, faces, image=None, tint=0):
        self.name, self.pts, self.w, self.uv, self.faces, self.image, self.tint = name, np.asarray(pts, float), np.asarray(w, float), np.asarray(uv, float), faces, image, tint


def print_on(im, kind, seed):
    """Block prints and weaves for kurtas and shirts, drawn in light and shade so any dye works."""
    r, n = np.random.default_rng(seed), im.width
    k = n / 1024
    mask = Image.new('L', (n, n), 0)
    d = ImageDraw.Draw(mask)
    if kind == 'buti':
        step = 46 * k
        for j in range(int(n / step) + 1):
            for i in range(int(n / step) + 1):
                x, y = (i + 0.5 * (j % 2)) * step, j * step
                for a in range(5):
                    dx, dy = np.cos(a * 1.257) * 8 * k, np.sin(a * 1.257) * 8 * k
                    d.ellipse((x + dx - 5 * k, y + dy - 5 * k, x + dx + 5 * k, y + dy + 5 * k), fill=255)
    elif kind == 'stripe':
        for x in np.arange(0, n, 22 * k):
            d.rectangle((x, 0, x + 5 * k, n), fill=255)
    elif kind == 'check':
        a = np.zeros((n, n))
        p = int(44 * k)
        a[:, np.arange(n) % p < p * 0.35] += 110
        a[np.arange(n) % p < p * 0.35] += 110
        mask = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    elif kind == 'leaf':
        for _ in range(420):
            x, y, t, s = r.random() * n, r.random() * n, r.random() * 6.28, (10 + r.random() * 16) * k
            c, q = np.cos(t), np.sin(t)
            d.polygon([(x + c * s, y + q * s), (x - q * s * 0.35, y + c * s * 0.35), (x - c * s, y - q * s), (x + q * s * 0.35, y - c * s * 0.35)], fill=255)
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.8)), float)[..., None] / 255
    a = np.asarray(im, float).copy()
    a[..., :3] = np.clip(a[..., :3] * (1 - m * 0.42), 0, 255)
    return Image.fromarray(a.astype('uint8'))


def swatch_uv(i):
    return [(i % 4 + 0.5) / 4, 1 - (i // 4 + 0.5) / 2]


def swatch_image():
    im = Image.new('RGBA', (128, 64))
    d = ImageDraw.Draw(im)
    for i, c in enumerate(SWATCHES):
        d.rectangle((i % 4 * 32, i // 4 * 32, i % 4 * 32 + 31, i // 4 * 32 + 31), fill=c + (255,))
    return im


class Gear:
    """Rigid or draped extras: plain points and faces with a swatch colour, a roughness and a tint group each."""
    def __init__(self):
        self.pts, self.faces, self.colour, self.rough, self.tint, self.w = [], [], [], [], [], []
        self.shy = set()       # faces shown only with a phone in hand

    def add(self, pts, faces, w, colour=0, rough=0.5, tint=0, about=None):
        n = len(self.pts)
        q = np.array(pts)
        if about is not None:      # turn every face away from the nearest of these points
            about = np.atleast_2d(about)
            out = []
            for f in faces:
                m = q[f].mean(0)
                c = about[np.argmin(((about - m) ** 2).sum(1))]
                out.append(f if np.cross(q[f[1]] - q[f[0]], q[f[2]] - q[f[0]]) @ (m - c) > 0 else f[::-1])
            faces = out
        self.pts += [list(p) for p in pts]
        self.w += [list(x) for x in np.broadcast_to(w, (len(pts), len(BONES)))]
        for f in faces:
            self.faces.append([i + n for i in f])
            self.colour.append(colour)
            self.rough.append(rough)
            self.tint.append(tint)


def grid(nu, nv, wrap=False):
    out = []
    for j in range(nv - 1):
        for i in range(nu if wrap else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            out.append([a, b, b + nu, a + nu])
    return out


def rod(gear, path, r, n, w, colour, rough, closed=False):
    path = np.array(path, float)
    gear.add(*tube(path, r, n, closed), w, colour, rough, about=np.concatenate([path + (np.roll(path, -1, 0) - path) * t for t in (0, 0.25, 0.5, 0.75)]) if closed else np.concatenate([path[:-1] + (path[1:] - path[:-1]) * t for t in np.linspace(0, 1, 9)]))


def tube(path, r, n=8, closed=False):
    path = np.array(path, float)
    m, pts = len(path), []
    for i, p in enumerate(path):
        t = path[(i + 1) % m] - path[i - 1] if closed or 0 < i < m - 1 else path[min(i + 1, m - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        a = np.cross(t, [0, 1, 0.1])
        a /= np.linalg.norm(a)
        b = np.cross(t, a)
        pts += [p + r * (np.cos(k / n * 2 * np.pi) * a + np.sin(k / n * 2 * np.pi) * b) for k in range(n)]
    f = grid(n, m, True)
    if closed:
        f += [[(m - 1) * n + i, (m - 1) * n + (i + 1) % n, (i + 1) % n, i] for i in range(n)]
    return pts, f


def lump(centre, half, power=3.0, nu=18, nv=11):
    """A rounded box."""
    pts = []
    for j in range(nv):
        v = (j / (nv - 1) - 0.5) * np.pi
        for i in range(nu):
            u = i / nu * 2 * np.pi
            d = np.array([np.cos(v) * np.cos(u), np.sin(v), np.cos(v) * np.sin(u)])
            d /= (np.abs(d) ** power).sum() ** (1 / power)
            pts.append(np.array(centre) + d * half)
    return pts, grid(nu, nv, True)


def glasses(h, gear, colour):
    head = h.only('head', 1)[0]
    ey, front = h.eyes, max(e[2] for e in h.eyes) + 0.021
    for e in ey:
        c = np.array([e[0], e[1] - 0.003, front])
        ring = [c + [0.0225 * np.cos(t) * (1 + 0.12 * abs(np.cos(t))), 0.0165 * np.sin(t), -0.003 * np.cos(t) * np.sign(e[0])] for t in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
        rod(gear, ring, 0.0018, 5, head, colour, 0.25, True)
        s = np.sign(e[0])
        rod(gear, [c + [s * 0.025, 0.004, -0.003], c + [s * 0.034, 0.005, -0.03], c + [s * 0.036, 0.003, -0.1]], 0.0015, 5, head, colour, 0.25)
    rod(gear, [[0.012, ey[0][1] + 0.003, front + 0.002], [0, ey[0][1] + 0.006, front + 0.004], [-0.012, ey[0][1] + 0.003, front + 0.002]], 0.0014, 5, head, colour, 0.25)


def helmet(h, gear, full):
    """An open or full-face helmet: shell, rim, visor."""
    w = h.only('head', 1)[0]
    face = np.array(h.groups['body'])
    top = h.base[face][:, 1].max()
    skull = h.base[face][h.base[face][:, 1] > top - 0.13]
    c = np.array([0, top - (0.128 if full else 0.112), (skull[:, 2].min() + skull[:, 2].max()) / 2 - 0.004])
    r = np.array([0.112, 0.130, 0.138])
    nu, nv, pts, keep = 40, 26, [], []
    for j in range(nv):
        v = np.pi / 2 - j / (nv - 1) * np.pi * (0.84 if full else 0.71)
        for i in range(nu):
            u = i / nu * 2 * np.pi
            d = np.array([np.cos(v) * np.sin(u), np.sin(v), np.cos(v) * np.cos(u)])
            p = c + d * r * [1 - 0.16 * max(0, -d[1]), 1, 1 - 0.10 * max(0, -d[1])]
            if full and d[2] > 0.2 and d[1] < -0.25:
                p[2] += 0.022
            pts.append(p)
    ang = lambda i: abs((i / nu * 360 + 180) % 360 - 180)
    for f in grid(nu, nv, True):
        i, j = f[0] % nu + 0.5, f[0] // nu + 0.5
        lat = 90 - j / (nv - 1) * 180 * (0.84 if full else 0.71)
        window = ang(i) < 66 and lat < 20 and (lat > -31 if full else True)
        if not window:
            keep.append(f)
    keep = [f if np.cross(pts[f[1]] - pts[f[0]], pts[f[2]] - pts[f[0]]) @ (pts[f[0]] - c) > 0 else f[::-1] for f in keep]
    gear.add(pts, keep, w, 6, 0.18, 3)
    gear.add([c + (np.array(p) - c) * 0.93 for p in pts], [f[::-1] for f in keep], w, 0, 0.9)
    count = {}
    for f in keep:
        for a, b in zip(f, f[1:] + f[:1]):
            count[min(a, b), max(a, b)] = count.get((min(a, b), max(a, b)), 0) + 1
    rim = [k for k, n in count.items() if n == 1 and k[0] // nu > 0]
    for a, b in rim:
        o = [pts[a], pts[b], c + (np.array(pts[b]) - c) * 0.93, c + (np.array(pts[a]) - c) * 0.93]
        gear.add(o, [[0, 1, 2, 3]], w, 0, 0.6)
    if full:
        vis = []
        for v in np.radians(np.linspace(23, -35, 8)):
            for u in np.radians(np.linspace(-72, 72, 20)):
                d = np.array([np.cos(v) * np.sin(u), np.sin(v), np.cos(v) * np.cos(u)])
                vis.append(c + d * r * 1.05 + [0, 0, 0.018 * np.cos(u)])
        gear.add(vis, grid(20, 8), w, 0, 0.05, about=c)


def backpack(h, gear, parts):
    w = h.only('spine_03', 1)[0] * 0.7 + h.only('spine_02', 1)[0] * 0.3
    body = h.base[np.array(h.groups['body'])]
    y = (h.head['neck_01'][1] + h.head['spine_01'][1]) / 2
    band = body[(abs(body[:, 1] - y) < 0.12) & (abs(body[:, 0]) < 0.12)]
    back = band[:, 2].min() - 0.015
    c = np.array([0, y - 0.01, back - 0.075])
    gear.add(*lump(c, [0.15, 0.225, 0.085], 4), w, 6, 0.8, 3, about=c)
    gear.add(*lump(c + [0, -0.07, -0.075], [0.115, 0.11, 0.035], 4, 14, 7), w, 6, 0.8, 3, about=c + [0, -0.07, -0.075])
    rod(gear, [c + [-0.03, 0.215, 0.03], c + [-0.025, 0.25, 0.03], c + [0.025, 0.25, 0.03], c + [0.03, 0.215, 0.03]], 0.008, 6, w, 0, 0.8)
    tree, neck, hip = surface(h, ['body', 'head'], parts), h.head['neck_01'], h.head['spine_02'][1]
    chest = body[(abs(body[:, 1] - y) < 0.1) & (abs(body[:, 0]) < 0.12)][:, 2].max()
    for s in (1, -1):
        guide = [(0.095, neck[1] - 0.10, back - 0.02), (0.10, neck[1] - 0.02, back + 0.05), (0.105, neck[1] + 0.03, neck[2]), (0.11, neck[1] - 0.02, neck[2] + 0.08),
                 (0.115, neck[1] - 0.10, chest), (0.125, y, chest), (0.145, y - 0.09, chest - 0.03), (0.17, y - 0.14, (chest + back) / 2 + 0.02), (0.15, y - 0.17, back + 0.03)]
        guide = np.array(guide) * [s, 1, 1]
        t = np.linspace(0, len(guide) - 1, 26)
        path = np.stack([np.interp(t, np.arange(len(guide)), guide[:, k]) for k in range(3)], 1)
        for _ in range(2):
            path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
        hits = [tree.find_nearest(Vector(p)) for p in path]
        path, face = np.array([np.array(k[0]) + np.array(k[1]) * 0.012 for k in hits]), np.array([np.array(k[1]) for k in hits])
        for _ in range(3):
            path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
            face[1:-1] = (face[:-2] + 2 * face[1:-1] + face[2:]) / 4
        strip = []
        for i, p in enumerate(path):
            t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
            side = np.cross(t, face[i])
            side /= np.linalg.norm(side)
            n = face[i] / np.linalg.norm(face[i])
            strip += [p - side * 0.024 - n * 0.006, p - side * 0.022 + n * 0.004, p + side * 0.022 + n * 0.004, p + side * 0.024 - n * 0.006]
        gear.add(strip, [[j * 4 + i, j * 4 + i + 1, j * 4 + 5 + i, j * 4 + 4 + i] for j in range(len(path) - 1) for i in range(3)], near_weights(h, strip), 0, 0.85, about=np.mean(np.array(strip), 0) * 0 + [0, y, neck[2]])


def mobile(h, gear):
    """A phone in the right palm. The app only shows it while someone is looking at it."""
    a, b, t = h.head['hand_r'], h.head['middle_01_r'], h.head['thumb_02_r']
    along = (b - a) / np.linalg.norm(b - a)
    across = t - a - along * ((t - a) @ along)
    across /= np.linalg.norm(across)
    palm = np.cross(along, across)
    palm *= -np.sign(palm @ (np.array([0, 0, 0]) - [1, 0, 0]))      # the right palm faces the body
    c = a + along * 0.085 + palm * 0.034
    n = len(gear.faces)
    pts = [c + along * x * 0.074 + across * y * 0.036 + palm * z * 0.004 for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    gear.add(pts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], h.only('hand_r', 1)[0], 0, 0.12, 0, about=c)
    return range(n, len(gear.faces))


def surface(h, groups, parts=()):
    pts = [Vector(p) for p in h.base]
    faces = [[i for i, _ in f] for g, f in h.faces if g in groups]
    for p in parts:
        n = len(pts)
        pts += [Vector(x) for x in p.pts]
        faces += [[i + n for i, _ in f] for f in p.faces]
    return BVHTree.FromPolygons(pts, faces)


def near_weights(h, pts):
    ids = np.array(h.groups['body'])
    kd = KDTree(len(ids))
    for i in ids:
        kd.insert(Vector(h.base[i]), int(i))
    kd.balance()
    return np.array([np.mean([h.weights[k] / max(h.weights[k].sum(), 1e-6) for _, k, _ in kd.find_n(Vector(p), 6)], 0) for p in pts])


def dupatta(h, parts):
    """A long scarf: across the chest, over both shoulders, falling down the back."""
    tree = surface(h, ['body', 'head'], parts)
    neck, waist = h.head['neck_01'], h.head['spine_01'][1]
    pts, uv, across = [], [], 11
    path = []
    sh = abs(h.head['upperarm_l'][0]) * 0.72
    for s in np.linspace(0, 1, 12):       # up the back on the left
        path.append((sh, waist - 0.16 + s * (neck[1] - 0.05 - waist + 0.16), -1))
    for a in np.linspace(0, np.pi, 24)[1:-1]:
        path.append((np.cos(a) * sh, neck[1] - 0.02 - np.sin(a) * 0.17, 1))
    for s in np.linspace(1, 0, 12):
        path.append((-sh, waist - 0.16 + s * (neck[1] - 0.05 - waist + 0.16), -1))
    spine = []
    for x, y, side in path:
        hit = tree.ray_cast(Vector((x, y, side * 0.6)), Vector((0, 0, -side)))
        z = hit[0][2] if hit[0] is not None else neck[2] + side * 0.05
        spine.append(np.array([x, y, z + side * 0.014]))
    # Bridge over the shoulders.
    out = []
    for i, p in enumerate(spine):
        out.append(p)
        if i in (11, 33):
            q = spine[i + 1]
            for t in (0.25, 0.5, 0.75):
                m = p * (1 - t) + q * t
                hit = tree.ray_cast(Vector((m[0], neck[1] + 0.3, m[2])), Vector((0, -1, 0)))
                out.append(np.array([m[0], (hit[0][1] if hit[0] is not None else neck[1]) + 0.013, m[2]]))
    spine = np.array(out)
    for _ in range(5):
        spine[1:-1] = (spine[:-2] + 2 * spine[1:-1] + spine[2:]) / 4
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(spine, axis=0), axis=1))])
    centre = np.array([0, 0, neck[2]])
    for i, p in enumerate(spine):
        t = spine[min(i + 1, len(spine) - 1)] - spine[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        n = np.array([p[0] * 0.35, 0.45 if abs(p[2] - neck[2]) < 0.05 else 0.0, p[2] - centre[2]])
        n -= t * (n @ t)
        n /= np.linalg.norm(n)
        side = np.cross(t, n)
        end = min(run[i], run[-1] - run[i])
        wide = 0.055 + 0.05 * np.clip((0.45 - end) / 0.45, 0, 1)
        for k in range(across):
            a = k / (across - 1) * 2 - 1
            pleat = 0.007 * np.cos(a * 7.5 + np.sin(i * 0.16) * 0.8)
            pts.append(p + side * a * wide + n * (0.008 + pleat))
            uv.append([k / (across - 1), run[i] / run[-1]])
    # Even the cloth out along its length, then lift it clear of the body again.
    g = np.array(pts).reshape(len(spine), across, 3)
    for turn in range(14):
        g[1:-1] = (g[:-2] + 2 * g[1:-1] + g[2:]) / 4
        if turn % 3 == 1:
            for q in g.reshape(-1, 3):
                at, normal, _, _ = tree.find_nearest(Vector(q))
                deep = 0.017 - (Vector(q) - at).dot(normal)
                if deep > 0:
                    q += np.array(normal) * deep
    pts = list(g.reshape(-1, 3))
    f = grid(across, len(spine))
    faces = [[(i, i) for i in q] for q in f]
    pic = Image.new('RGBA', (512, 512), (205, 205, 205, 255))
    d = ImageDraw.Draw(pic)
    for x in (0, 492):
        d.rectangle((x, 0, x + 20, 512), fill=(150, 128, 84, 255))
    for y in (0, 484):
        d.rectangle((0, y, 512, y + 28), fill=(140, 120, 80, 255))
    return Part('cloth', pts, near_weights(h, pts), uv, outward(pts, faces, neck[2]), pic, 3)


def lengthen(h, part, to, flare, image):
    """Carries a shirt's hem down to height `to`, which turns it into a kurta."""
    count = {}
    for f in part.faces:
        ids = [i for i, _ in f]
        for a, b in zip(ids, ids[1:] + ids[:1]):
            count[min(a, b), max(a, b)] = count.get((min(a, b), max(a, b)), 0) + 1
    arm = [i for i, b in enumerate(h.bones) if b.startswith(('upperarm', 'lowerarm', 'hand', 'clavicle'))]
    edge = {i for k, n in count.items() if n == 1 for i in k}
    hem = [i for i in edge if part.w[i][arm].sum() < 0.05 and part.pts[i][1] < h.head['spine_01'][1]]
    ring = part.pts[hem]
    mid = ring.mean(0)
    n, m, bones = 64, 9, h.bones
    ang = np.arctan2(ring[:, 0] - mid[0], ring[:, 2] - mid[2])
    order = np.argsort(ang)
    ang, ring, wr = ang[order], ring[order], part.w[hem][order]
    want = np.linspace(-np.pi, np.pi, n, endpoint=False)
    pick = lambda v: np.stack([np.interp(want, ang, v[:, k], period=2 * np.pi) for k in range(v.shape[1])], 1)
    top, wt = pick(ring), pick(wr)
    wt /= wt.sum(1, keepdims=True)
    out = np.stack([np.sin(want), np.zeros(n), np.cos(want)], 1)
    pts, w, uv = [], [], []
    for j in range(m):
        t = j / (m - 1)
        s = np.clip(top[:, 0] / 0.16 + 0.5, 0, 1)
        s = s * s * (3 - 2 * s)
        legs = np.zeros((n, len(bones)))
        legs[:, bones.index('thigh_l')] = 0.8 * s
        legs[:, bones.index('thigh_r')] = 0.8 * (1 - s)
        legs[:, bones.index('pelvis')] = 0.2
        k = min(1, t * 1.6)
        p = top + out * (flare * t + 0.004 + 0.010 * t * np.sin(want * 9 + 0.6)[:, None] + 0.006 * t * np.sin(want * 5)[:, None])
        p[:, 1] = top[:, 1] * (1 - t) + to * t + (0.02 * (1 - t) if j == 0 else 0)
        pts += list(p)
        w += list(wt * (1 - k) + legs * k)
        uv += [[i / n, 1 - t] for i in range(n)]
    f = grid(n, m, True)
    faces = [[(i, i) for i in q] for q in f]
    # The seam needs its own texture column.
    pts, w = np.array(pts), np.array(w)
    seam = {j * n: len(pts) + j for j in range(m)}
    pts, w = np.concatenate([pts, pts[list(seam)]]), np.concatenate([w, w[list(seam)]])
    uv += [[1, 1 - j / (m - 1)] for j in range(m)]
    faces = [[(seam[i], seam[i]) if i in seam and any(k % n == n - 1 for k, _ in q) else (i, i) for i, _ in q] for q in faces]
    return Part('cloth', pts, w, uv, outward(pts, faces, mid[2]), image, part.tint)


def outward(pts, faces, axis_z):
    """Turns a wrap-around sheet the right way out."""
    n = normals_of(np.array(pts), faces)
    d = np.array(pts) - [0, 0, axis_z]
    return faces if (n[:, 0] * d[:, 0] + n[:, 2] * d[:, 2]).sum() > 0 else [f[::-1] for f in faces]


def normals_of(pts, faces):
    n = np.zeros_like(pts)
    for f in faces:
        i = [k for k, _ in f]
        for k in range(1, len(i) - 1):
            c = np.cross(pts[i[k]] - pts[i[0]], pts[i[k + 1]] - pts[i[0]])
            n[[i[0], i[k], i[k + 1]]] += c
    # Points doubled along a texture seam share one direction.
    key = {}
    for i, p in enumerate(np.round(pts, 5)):
        key.setdefault(tuple(p), []).append(i)
    for ids in key.values():
        if len(ids) > 1:
            s = n[ids].sum(0)
            if np.linalg.norm(s) > 1e-9:
                n[ids] = s
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def thin(pts, w, uv, faces, extra, want):
    """Blender's edge-collapse thinning. Keeps texture coordinates; joint weights and shading come from the nearest original points."""
    mesh = bpy.data.meshes.new('m')
    mesh.from_pydata([tuple(p) for p in pts], [], [[i for i, _ in f] for f in faces])
    layer = mesh.uv_layers.new(name='uv')
    flat = np.array([uv[t] for f in faces for _, t in f], 'f')
    if len(layer.data) != len(flat):
        raise ValueError('faces were dropped')
    layer.data.foreach_set('uv', flat.ravel())
    mesh.attributes.new('extra', 'INT', 'FACE').data.foreach_set('value', extra)
    o = bpy.data.objects.new('m', mesh)
    bpy.context.scene.collection.objects.link(o)
    tris = sum(len(f) - 2 for f in faces)
    if want < tris:
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio = want / tris
        d.use_collapse_triangulate = True
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    m.calc_loop_triangles()
    v = np.empty(len(m.vertices) * 3, 'f')
    m.vertices.foreach_get('co', v)
    n = len(m.loop_triangles)
    corners, loops, polys = np.empty(n * 3, 'i'), np.empty(n * 3, 'i'), np.empty(n, 'i')
    m.loop_triangles.foreach_get('vertices', corners)
    m.loop_triangles.foreach_get('loops', loops)
    m.loop_triangles.foreach_get('polygon_index', polys)
    u = np.empty(len(m.loops) * 2, 'f')
    m.uv_layers[0].data.foreach_get('uv', u)
    e = np.empty(len(m.polygons), 'i')
    m.attributes['extra'].data.foreach_get('value', e)
    ev.to_mesh_clear()
    bpy.data.objects.remove(o)
    return v.reshape(-1, 3).astype(float), corners, u.reshape(-1, 2)[loops], np.repeat(e[polys], 3)


def nearest(src, dst):
    d, i = cKDTree(src).query(dst, k=min(3, len(src)))
    k = 1 / np.maximum(d, 1e-5)
    return i, k / k.sum(1, keepdims=True)


def mute(colour):
    """Real cloth is duller than a colour picker."""
    v = np.array([int((colour if len(colour) == 7 else '#' + ''.join(x * 2 for x in colour[1:]))[i:i + 2], 16) for i in (1, 3, 5)], float)
    v = v * 0.84 + v.mean() * 0.16
    return '#' + ''.join(f'{int(round(x)):02x}' for x in v)
