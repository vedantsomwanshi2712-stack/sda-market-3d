"""Paints the leaf sheet every tree and plant shares: src/assets/props/leaves.webp (colour, cut-out) and leaves-nor.webp (relief).
Twigs are put together from photographed leaves (Poly Haven, CC0); long palm, banana and strap leaves are painted here.
Run: python3 tools/props/atlas.py   (needs numpy, scipy, pillow). Cell positions must match src/props/leaves.ts."""
import math, multiprocessing, os, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

OUT = os.path.join(os.path.dirname(__file__), '../../src/assets/props'); CACHE = '/tmp/sda-leaves'; N = 2048
os.makedirs(OUT, exist_ok=True); os.makedirs(CACHE, exist_ok=True)
rnd = np.random.default_rng(11)

def fetch(asset, name):
    path = f'{CACHE}/{name}.jpg'
    if not os.path.exists(path):
        url = f'https://dl.polyhaven.org/file/ph-assets/Models/jpg/2k/{asset}/{name}_2k.jpg'
        open(path, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch'})).read())
    return Image.open(path).convert('RGB')

def sprites(img, least, turn=None):
    """Cuts separate leaves out of a black background, each stood upright with its stalk at the bottom."""
    a = np.asarray(img).astype(np.int16); m = a.max(axis=2) > 34; m = ndimage.binary_opening(m, iterations=1); lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2)); out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        k = (lab[s] == i + 1) & m[s]
        if k.sum() < least: continue
        soft = ndimage.gaussian_filter(ndimage.binary_erosion(k, iterations=1).astype(np.float32), 0.8); rgb = a[s].astype(np.uint8)
        idx = ndimage.distance_transform_edt(~ndimage.binary_erosion(k, iterations=2), return_distances=False, return_indices=True); rgb = rgb[idx[0], idx[1]]
        out.append(Image.fromarray(np.dstack([rgb, (np.clip(soft * 1.3, 0, 1) * 255).astype(np.uint8)])))
    return out

class Card:
    def __init__(self, w, h):
        self.w, self.h = w, h; self.rgb = np.zeros((h, w, 3), np.float32); self.a = np.zeros((h, w), np.float32); self.n = np.zeros((h, w, 3), np.float32); self.n[..., 2] = 1
    def put(self, spr, x, y, ang, length, tint=(1, 1, 1), squeeze=1.0, tilt=(0, 0), shade=1.0, fold=0.45):
        """Lays a leaf whose stalk end sits at x, y and which points along `ang` (0 = right, 90 = up)."""
        sw, sh = spr.size; k = length / sh; w = max(3, int(sw * k * squeeze)); h = max(4, int(length)); s = spr.resize((w, h), Image.LANCZOS)
        u = (np.arange(w) + 0.5) / w * 2 - 1; nx = np.tile(np.sign(u) * fold * (0.35 + 0.65 * np.abs(u)), (h, 1)); ny = np.tile(((np.arange(h) + 0.5) / h - 0.5)[:, None] * -0.5, (1, w))
        pad = int(math.hypot(w, h)) + 4; base = Image.new('RGBA', (2 * pad, 2 * pad)); base.paste(s, (pad - w // 2, pad - h)); rot = ang - 90
        im = np.asarray(base.rotate(rot, Image.BICUBIC)).astype(np.float32)
        def field(f): b = Image.new('F', (2 * pad, 2 * pad)); b.paste(Image.fromarray(f.astype(np.float32)), (pad - w // 2, pad - h)); return np.asarray(b.rotate(rot, Image.BILINEAR))
        fx, fy = field(nx), field(ny); c, d = math.cos(math.radians(rot)), math.sin(math.radians(rot)); gx, gy = fx * c - fy * d + tilt[0], fx * d + fy * c + tilt[1]
        x0, y0 = int(x) - pad, int(y) - pad; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(self.w, x0 + 2 * pad), min(self.h, y0 + 2 * pad)
        if X1 <= X0 or Y1 <= Y0: return
        cut = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0)); to = (slice(Y0, Y1), slice(X0, X1)); al = im[cut][..., 3] / 255
        lit = np.clip(shade * (1 + 0.16 * gy[cut] - 0.10 * gx[cut]), 0.3, 1.5)[..., None]; col = im[cut][..., :3] * np.array(tint) * lit
        # A soft shadow on whatever lies underneath keeps the leaves apart.
        dark = ndimage.shift(ndimage.gaussian_filter(al, 3.2), (4, 2)); self.rgb[to] *= (1 - 0.38 * dark)[..., None]
        A = al[..., None]; self.rgb[to] = self.rgb[to] * (1 - A) + col * A; nn = np.dstack([gx[cut], gy[cut], np.ones_like(al)]); self.n[to] = self.n[to] * (1 - A) + nn * A; self.a[to] = np.maximum(self.a[to], al)
    def stick(self, pts, w0, w1, colour):
        k = 3; im = Image.new('L', (self.w * k, self.h * k)); dr = ImageDraw.Draw(im)
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 2); r = (w0 + (w1 - w0) * t) * k / 2; (ax, ay), (bx, by) = pts[i], pts[i + 1]; dr.line([ax * k, ay * k, bx * k, by * k], fill=255, width=max(1, int(r * 2))); dr.ellipse([bx * k - r, by * k - r, bx * k + r, by * k + r], fill=255)
        al = np.asarray(im.resize((self.w, self.h), Image.LANCZOS)).astype(np.float32) / 255; A = al[..., None]; self.rgb = self.rgb * (1 - A) + np.array(colour, np.float32) * A; self.a = np.maximum(self.a, al)
    def done(self):
        rgb = np.clip(self.rgb, 0, 255); solid = self.a > 0.5
        if solid.any(): i = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True); rgb = np.where(solid[..., None], rgb, rgb[i[0], i[1]]); n = np.where(solid[..., None], self.n, self.n[i[0], i[1]])
        else: n = self.n
        n = n / np.linalg.norm(n, axis=2, keepdims=True); return rgb.astype(np.uint8), (np.clip(self.a, 0, 1) * 255).astype(np.uint8), ((n * 0.5 + 0.5) * 255).astype(np.uint8)

def curve(x, y, ang, length, bend, n=14):
    pts = [(x, y)]
    for i in range(n): x += math.cos(math.radians(ang)) * length / n; y -= math.sin(math.radians(ang)) * length / n; ang += bend / n; pts.append((x, y))
    return pts, ang
def heading(p, i): (a, b), (c, d) = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; return math.degrees(math.atan2(b - d, c - a))
def tone(base, spread): v = 1 + rnd.normal(0, spread); w = rnd.normal(0, spread * 0.6); return (base[0] * v * (1 + w), base[1] * v, base[2] * v * (1 - w))

broad = sprites(fetch('island_tree_01', 'island_tree_01_leaves_diff'), 3000)
broad = [b for b in broad if b.size[1] > b.size[0]]
small = [s for s in sprites(fetch('periwinkle_plant', 'periwinkle_plant_diff'), 2500)]
def green(s): a = np.asarray(s); m = a[..., 3] > 128; r, g, b = a[..., :3][m].mean(axis=0); return g > r * 1.12 and g > b * 1.2 and a.shape[0] * a.shape[1] < 400 * 400
small = [s for s in small if green(s)]
def upright(s):
    a = np.asarray(s); ys, xs = np.nonzero(a[..., 3] > 128); c = np.cov(xs, ys); w, v = np.linalg.eigh(c); d = v[:, 1]; ang = math.degrees(math.atan2(d[1], d[0])); r = s.rotate(ang + 90, Image.BICUBIC, expand=True); return r.crop(r.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
small = [upright(s) for s in small]
fronds = [upright(s) for s in sprites(fetch('jacaranda_tree', 'jacaranda_tree_leaves_diff'), 20000)]
def stalk_down(s):
    # The stalk is the thin end.
    a = np.asarray(s)[..., 3] > 128; h = a.shape[0] // 8; return s if a[:h].sum() > a[-h:].sum() else s.rotate(180)
fronds = [stalk_down(s) for s in fronds]; print(len(broad), 'broad,', len(small), 'small,', len(fronds), 'fronds')

def broad_twig(tints, count, size, w=512, h=512, arms=3, squeeze=1.0, src=None):
    c = Card(w, h); src = src or broad; jobs = []
    main, _ = curve(w / 2, h - 2, 90 + rnd.uniform(-8, 8), h * 0.72, rnd.uniform(-25, 25)); sticks = [(main, 7, 3)]
    for i in range(arms * 2): k = 3 + i * 9 // (arms * 2); side = 1 if i % 2 else -1; p, _ = curve(*main[k], heading(main, k) + side * rnd.uniform(40, 62), h * rnd.uniform(0.24, 0.36), -side * rnd.uniform(10, 40)); sticks.append((p, 4, 2))
    for p, a, b in sticks: c.stick(p, a, b, (92, 78, 56))
    for si, (p, _, _) in enumerate(sticks):
        n = count if si else int(count * 1.4)
        for j in range(n):
            t = (j + rnd.uniform(0, 0.8)) / n; i = min(len(p) - 1, 2 + int(t * (len(p) - 2))) if si else min(len(p) - 1, 4 + int(t * (len(p) - 4))); jobs.append((rnd.random() + t * 0.6, p[i], heading(p, i) + (1 if j % 2 else -1) * rnd.uniform(25, 75) * (1.1 - 0.7 * t), size * rnd.uniform(0.72, 1.12) * (1 - 0.25 * t)))
    jobs.sort(key=lambda q: q[0])
    for z, (x, y), ang, L in jobs: base = tints[rnd.integers(len(tints))]; c.put(src[rnd.integers(len(src))], x, y, ang, L, tone(base, 0.09), squeeze * rnd.uniform(0.62, 1.05), (rnd.normal(0, 0.28), rnd.normal(0.1, 0.28)), 0.74 + 0.32 * min(1, z / 1.4))
    return c

def neem_leaf(c, x, y, ang, L, tint, shade):
    p, _ = curve(x, y, ang, L, rnd.uniform(-38, 38)); c.stick(p, 2.4, 1.2, (128, 136, 74)); n = 7
    for j in range(n):
        for side in (-1, 1):
            i = min(len(p) - 1, 3 + int(j * 11 / n)); c.put(broad[rnd.integers(len(broad))], *p[i], heading(p, i) + side * rnd.uniform(42, 62), L * 0.36 * (1 - 0.35 * abs(j / n - 0.4)), tone(tint, 0.06), 0.62, (side * 0.15 + rnd.normal(0, 0.15), rnd.normal(0, 0.15)), shade)
    c.put(broad[0], *p[-1], heading(p, len(p) - 1), L * 0.32, tint, 0.62, (0, 0), shade)
def neem_twig():
    c = Card(512, 512); main, _ = curve(256, 510, 90 + rnd.uniform(-10, 10), 250, rnd.uniform(-20, 20)); c.stick(main, 7, 4, (96, 84, 62)); n = 13
    for j in range(n):
        i = 2 + j * 12 // n; neem_leaf(c, *main[i], heading(main, i) + (1 if j % 2 else -1) * rnd.uniform(18, 84), rnd.uniform(190, 250), tone((0.80, 0.98, 0.62), 0.07), 0.72 + 0.32 * j / n)
    return c
def kikar_twig():
    c = Card(512, 512); main, _ = curve(256, 510, 90 + rnd.uniform(-10, 10), 330, rnd.uniform(-40, 40)); c.stick(main, 6, 2.5, (92, 78, 62)); n = 16
    for j in range(n):
        i = 1 + j * 13 // n; L = rnd.uniform(150, 215); c.put(fronds[rnd.integers(len(fronds))], *main[i], heading(main, i) + (1 if j % 2 else -1) * rnd.uniform(20, 80), L, tone((0.98, 1.10, 0.78), 0.07), rnd.uniform(0.5, 0.75), (rnd.normal(0, 0.25), rnd.normal(0, 0.25)), 0.74 + 0.32 * j / n, 0.1)
    return c

# ---------- painted leaves: (across -1..1, along 0..1) -> colour, cut-out, relief ----------
def grid(w, h): y, x = np.mgrid[0:h, 0:w].astype(np.float32); return x, y
def noise(w, h, sx, sy): return ndimage.gaussian_filter(rnd.normal(0, 1, (h, w)).astype(np.float32), (sy, sx)) * math.sqrt(4 * math.pi * sx * sy)
def painted(w, h, half, colour, relief):
    """A leaf lying along x with its stalk on the left."""
    x, y = grid(w, h); t = (x + 0.5) / w; hw = half(t) * h / 2; s = (y + 0.5 - h / 2) / np.maximum(hw, 0.5); c = Card(w, h); c.a = np.clip(hw - np.abs(y + 0.5 - h / 2) + 0.5, 0, 1); c.rgb = np.clip(colour(t, s), 0, 255).astype(np.float32); c.n = np.dstack([relief(t, s), -np.sign(s) * (0.25 + 0.2 * np.abs(s)), np.ones_like(t)]).astype(np.float32); return c
def mix(a, b, k): return np.array(a, np.float32) * (1 - k[..., None]) + np.array(b, np.float32) * k[..., None]
def strap(a, b, edge=None):
    g = noise(512, 128, 60, 1.2)
    def col(t, s):
        c = mix(a, b, np.clip(t * 0.7 + g * 0.18, 0, 1)); mid = np.exp(-(s / 0.07) ** 2); c = c * (1 - 0.0 * mid[..., None]) + np.array([38, 44, 18]) * mid[..., None]
        if edge is not None: c = c * (1 - np.clip((np.abs(s) - 0.72) / 0.12, 0, 1)[..., None]) + np.array(edge) * np.clip((np.abs(s) - 0.72) / 0.12, 0, 1)[..., None]
        return c * (1 + 0.05 * g[..., None])
    return painted(512, 128, lambda t: 0.97 * (0.3 + 0.7 * np.sin(np.clip(t * 1.25, 0, 1) * math.pi / 2)) * np.clip((1 - t) * 1.9, 0, 1) ** 0.75, col, lambda t, s: np.zeros_like(t))
def banana():
    w, h = 1024, 256; g = noise(w, h, 2.2, 40); big = noise(w, h, 60, 60); y, x = np.mgrid[0:h, 0:w]
    c = painted(w, h, lambda t: np.maximum(0.09 * (t < 0.2), 0.97 * np.sin(np.clip((t - 0.1) / 0.9, 0, 1) ** 0.85 * math.pi) ** 0.5), lambda t, s: (mix((62, 104, 34), (104, 150, 52), np.clip(0.45 + big * 0.18 + 0.15 * np.sin((x - np.abs(s) * 26) * 0.62), 0, 1)) * (1 + 0.05 * g[..., None])) * (1 - np.exp(-(s / 0.05) ** 2))[..., None] + np.array([176, 190, 104]) * np.exp(-(s / 0.05) ** 2)[..., None], lambda t, s: 0.16 * np.cos((x - np.abs(s) * 26) * 0.62))
    for _ in range(9):  # The wind tears a banana leaf along its ribs.
        x0 = rnd.uniform(200, 960); side = rnd.choice([-1, 1]); deep = rnd.uniform(0.25, 0.85); d = np.abs(y - h / 2) / (h / 2); c.a *= 1 - np.clip(1.4 + (d - (1 - deep)) * 9 - np.abs(x - x0 + d * 22), 0, 1) * (np.sign(y - h / 2) == side) * (d > 1 - deep)
    return c
def dieffen():
    w, h = 512, 256; g = noise(w, h, 5, 5); x, y = grid(w, h)
    def col(t, s): vein = 0.5 + 0.5 * np.sin((x - np.abs(s) * 60) * 0.21); k = np.clip((0.95 - np.abs(s) * 1.25) * 1.5 + g * 0.55 + vein * 0.5 - 0.72, 0, 1); return mix((44, 92, 38), (196, 210, 138), k)
    return painted(w, h, lambda t: np.maximum(0.05 * (t < 0.2), 0.96 * np.sin(np.clip((t - 0.06) / 0.94, 0, 1) ** 0.8 * math.pi) ** 0.75), col, lambda t, s: 0.2 * np.cos((x - np.abs(s) * 60) * 0.21))
def areca():
    """A whole palm frond lying along x: a stalk with long narrow leaflets on both sides."""
    c = Card(1024, 512); leaf = np.asarray(Image.new('RGB', (15, 256), (96, 142, 50))).astype(np.float32); v = np.linspace(-1, 1, 15); lum = 1 - 0.22 * np.abs(v) + 0.25 * np.exp(-(v / 0.12) ** 2); leaf = leaf * lum[None, :, None]; t = np.linspace(0, 1, 256)[::-1]; wide = np.clip(np.minimum((1 - t) * 0 + (t + 0.05) * 6, 1) * (1 - t) ** 0.55 * 1.5, 0, 1); al = (np.abs(v)[None, :] < wide[:, None]) * 255.0
    spr = Image.fromarray(np.dstack([np.clip(leaf, 0, 255), al]).astype(np.uint8)); jobs = []
    for i in range(66):
        q = i / 65; x = 210 + q * 770
        for side in (-1, 1): L = 238 * math.sin(math.pi * (0.16 + 0.80 * q)) ** 0.6; a = side * (66 - 44 * q ** 1.6) + rnd.normal(0, 3.5); jobs.append((x + rnd.uniform(-4, 4), 256, a, L * rnd.uniform(0.9, 1.05), side))
    order = rnd.permutation(len(jobs))
    for k in order: x, y, a, L, side = jobs[k]; c.put(spr, x, y, a, L, tone((1, 1, 1) if rnd.random() > 0.1 else (1.35, 1.16, 0.75), 0.09), 1.0, (rnd.normal(0, 0.2), side * 0.25 + rnd.normal(0, 0.2)), rnd.uniform(0.78, 1.08), 0.5)
    c.stick([(0, 256), (500, 256), (1000, 256)], 9, 3, (150, 158, 70)); return c
def tuft():
    c = Card(512, 256); s = np.zeros((200, 14, 4), np.uint8); s[..., :3] = (118, 140, 62); t = np.linspace(0, 1, 200); s[..., 3] = (np.abs(np.linspace(-1, 1, 14))[None] < np.sqrt(t)[:, None]) * 255; spr = Image.fromarray(s)
    for i in range(110): x = rnd.normal(256, 95); c.put(spr, x, 256, 90 - (x - 256) * 0.22 + rnd.normal(0, 13), rnd.uniform(70, 235) * math.exp(-((x - 256) / 260) ** 2), tone((1, 1, 1) if rnd.random() > 0.22 else (1.5, 1.2, 0.95), 0.12), 0.75, (rnd.normal(0, 0.3), 0), rnd.uniform(0.6, 1.1))
    return c

col = np.zeros((N, N, 3), np.uint8); alp = np.zeros((N, N), np.uint8); nor = np.zeros((N, N, 3), np.uint8); nor[:] = (128, 128, 255)
FIG = [(0.62, 0.84, 0.42), (0.55, 0.78, 0.40), (0.80, 1.02, 0.44)]
NEW = [(0.95, 1.12, 0.42), (0.80, 1.02, 0.42), (1.12, 1.12, 0.45)]
CELLS = [(broad_twig, (FIG, 7, 118), {}, i * 512, 0) for i in range(3)] + [(broad_twig, (NEW, 6, 112), {}, 1536, 0)] + [
    (neem_twig, (), {}, 0, 512), (neem_twig, (), {}, 512, 512), (kikar_twig, (), {}, 1024, 512), (kikar_twig, (), {}, 1536, 512)] + [
    (broad_twig, ([(0.62, 0.86, 0.55), (0.74, 0.98, 0.6), (0.86, 1.08, 0.62)], 9, 62), dict(arms=4, src=small), i * 512, 1024) for i in range(2)] + [
    (areca, (), {}, 1024, 1024), (banana, (), {}, 0, 1536), (strap, ((44, 78, 30), (84, 122, 48)), {}, 0, 1792), (strap, ((70, 40, 44), (110, 62, 58), (176, 70, 84)), {}, 512, 1792),
    (strap, ((86, 112, 44), (150, 160, 70)), {}, 0, 1920), (dieffen, (), {}, 1024, 1536), (tuft, (), {}, 1024, 1792), (broad_twig, ([(0.70, 0.95, 0.5), (1.25, 0.75, 0.42), (0.95, 1.05, 0.5)], 6, 130), {}, 1536, 1536)]
def one(i):
    global rnd
    rnd = np.random.default_rng(100 + i); f, a, k, x, y = CELLS[i]; return (*f(*a, **k).done(), x, y)
with multiprocessing.get_context('fork').Pool(4) as pool:
    for r, a, n, x, y in pool.imap(one, range(len(CELLS)), 1):
        h, w = a.shape; a[0] = a[-1] = 0; a[:, 0] = 0; a[:, -1] = 0; col[y:y + h, x:x + w] = r; alp[y:y + h, x:x + w] = a; nor[y:y + h, x:x + w] = n
col[1920:2048, 512:1024] = 255; alp[1920:2048, 512:1024] = 255  # plain, for stems and pots
Image.fromarray(np.dstack([col, alp])).save(f'{OUT}/leaves.webp', quality=84, method=6, exact=True)
Image.fromarray(nor).resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/leaves-nor.webp', quality=82, method=6)
print({f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in os.listdir(OUT)}, 'KB'); bg = Image.new('RGB', (N, N), (150, 170, 190)); bg.paste(Image.fromarray(col), mask=Image.fromarray(alp)); bg.save('/tmp/ref/atlas.jpg', quality=88)
