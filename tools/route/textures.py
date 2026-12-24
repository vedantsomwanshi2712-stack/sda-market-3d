"""Makes the ground and wall surfaces: free (CC0) Poly Haven photos re-toned for Delhi, plus tiles and stone slabs drawn from scratch.

  python3 tools/route/textures.py          everything
  python3 tools/route/textures.py paver    only those whose name matches

Needs: pip install pillow numpy opencv-python-headless. Downloads are kept in /tmp/sda-assets.
Each surface becomes three pictures in src/assets/tex: diff (colour), nor (relief) and arm (shade, roughness).
"""
import json, os, sys, urllib.request
import cv2
import numpy as np
from PIL import Image

CACHE, OUT = '/tmp/sda-assets', os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'assets', 'tex')
# name: (Poly Haven id, how much of the photo's own colour to keep, average brightness to aim for, or None to leave as shot)
PHOTOS = {
    'slab': ('concrete_floor_worn_02', 0.6, 0.34), 'paver': ('concrete_pavers', 0.25, 0.5), 'sett': ('cobblestone_pavement', 0.75, 0.34),
    'brickpave': ('concrete_pavers_02', 0.3, 0.5), 'rubble': ('rustic_stone_wall', 0.55, 0.17),
}

def get(url, path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch'})) as r, open(path, 'wb') as f: f.write(r.read())
    return path

def linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
def save(a, name, kind, q, size=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8'))
    if size: im = im.resize((size, size), Image.LANCZOS)
    im.save(f'{OUT}/{name}-{kind}.webp', quality=q, method=6)

def photo(name, asset, keep, level):
    f = json.load(open(get(f'https://api.polyhaven.com/files/{asset}', f'{CACHE}/{asset}/files.json')))
    pic = {k: Image.open(get(f[key]['1k']['jpg']['url'], f'{CACHE}/{asset}/{k}.jpg')).convert('RGB') for k, key in (('diff', 'Diffuse'), ('nor', 'nor_gl'), ('arm', 'arm'))}
    c = linear(np.asarray(pic['diff'], np.float32) / 255); grey = c.mean(2, keepdims=True); c = np.clip(grey + (c - grey) * keep, 0, None)
    if level: c *= level / c.mean()
    save(srgb(c), name, 'diff', 80); pic['nor'].save(f'{OUT}/{name}-nor.webp', quality=82, method=6)
    pic['arm'].resize((512, 512), Image.LANCZOS).save(f'{OUT}/{name}-arm.webp', quality=80, method=6)

# ---------- drawn surfaces ----------
N = 1024
rng = np.random.default_rng(4)
def noise(cells, seed):
    """Smooth random pattern that repeats at the edges, 0 to 1."""
    g = np.random.default_rng(seed).random((cells, cells)).astype(np.float32); g = np.pad(g, 3, mode='wrap')
    k = N // cells; big = cv2.resize(g, ((cells + 6) * k, (cells + 6) * k), interpolation=cv2.INTER_CUBIC); return big[3 * k:3 * k + N, 3 * k:3 * k + N]
def cloud(seed, first=4, octaves=6):
    a = sum(noise(first * 2 ** i, seed + i) * 0.55 ** i for i in range(octaves)); return (a - a.min()) / (a.max() - a.min())

def tiles(name, nx, ny, joint, colour, vary, seed, *, bond=False, rough=0.5, grain=0.05, blotch=0.12, joint_colour=(0.18, 0.165, 0.14), dip=1.0, relief=0.25, studs=0, arris=2.0):
    """A field of nx by ny tiles. `joint` is the gap in pixels, `studs` cuts each tile into small raised squares."""
    y, x = np.mgrid[0:N, 0:N].astype(np.float32); h, w = N / ny, N / nx; row = np.floor(y / h).astype(int); xs = (x + (w / 2 if bond else 0) * (row % 2)) % N; col = np.floor(xs / w).astype(int)
    dx, dy = np.minimum(xs % w, w - xs % w), np.minimum(y % h, h - y % h); edge = np.minimum(dx, dy) + (cloud(seed + 9, 32, 4) - 0.5) * joint * 0.7
    face = np.clip((edge - joint / 2) / arris, 0, 1); t = np.random.default_rng(seed).random((ny, nx, 4)).astype(np.float32)[row, col]
    up = face * dip
    if studs:
        sx, sy = (xs % w) / w * studs, (y % h) / h * studs; g = np.minimum(np.minimum(sx % 1, 1 - sx % 1) * w / studs, np.minimum(sy % 1, 1 - sy % 1) * h / studs); up = up * (0.45 + 0.55 * np.clip((g - 1.6) / 2.5, 0, 1))
    c0, c1, fine = cloud(seed + 1), cloud(seed + 20, 16, 5), rng.random((N, N)).astype(np.float32); fine = cv2.GaussianBlur(np.pad(fine, 4, mode='wrap'), (0, 0), 0.8)[4:-4, 4:-4]; fine = (fine - fine.mean()) / fine.std()
    tone = 1 + (t[..., 0] - 0.5) * 2 * vary + (c0 - 0.5) * 2 * blotch + (c1 - 0.5) * blotch + fine * grain
    c = np.array(colour, np.float32)[None, None] * tone[..., None]; c *= 1 + (t[..., 1:2] - 0.5) * vary * np.array([0.5, 0, -0.5], np.float32)
    dirt = np.clip(1 - (edge - joint / 2) / (joint * 2.2), 0, 1)[..., None] * 0.28; c *= 1 - dirt
    if studs: c *= (0.72 + 0.28 * np.clip(up / dip, 0, 1))[..., None]
    c = c * face[..., None] + np.array(joint_colour, np.float32)[None, None] * (0.7 + 0.6 * c1[..., None]) * (1 - face[..., None]); save(srgb(c), name, 'diff', 82)
    height = up * 2.2 + (c1 * 1.6 + c0 * 2 + fine * 0.10) * relief; tilt = (t[..., 2] - 0.5) * (dx / w) + (t[..., 3] - 0.5) * (dy / h); height = height + tilt * 1.6 * face * dip
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / 2; gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2; n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True); save(n * 0.5 + 0.5, name, 'nor', 86)
    r = rough + (c1 - 0.5) * 0.22 + (c0 - 0.5) * 0.12; r = r * face + 0.95 * (1 - face); save(np.dstack([0.55 + 0.45 * face, r, np.zeros_like(r)]), name, 'arm', 82, 512)

DRAWN = {
    # One picture covers 1.8 m: beige glazed tiles 0.45 by 0.3 m, as on the walls beside the steps.
    'glaze': lambda n: tiles(n, 4, 6, 4, (0.56, 0.43, 0.29), 0.05, 11, rough=0.34, grain=0.012, blotch=0.07, relief=0.06, joint_colour=(0.24, 0.19, 0.13)),
    # 2.4 m: grey-green Kota stone slabs 0.6 m square, worn matt.
    'kota': lambda n: tiles(n, 4, 4, 4, (0.36, 0.355, 0.325), 0.10, 31, rough=0.62, grain=0.03, blotch=0.22, relief=0.16, joint_colour=(0.16, 0.15, 0.13)),
    # 1.5 m: pale grey cement footpath tiles 0.3 m square, each cut into small squares.
    'chequer': lambda n: tiles(n, 5, 5, 4, (0.42, 0.43, 0.42), 0.10, 51, rough=0.9, grain=0.07, blotch=0.25, relief=0.3, studs=5, arris=2.5),
    # 2.4 m: speckled granite slabs 1.2 by 0.6 m, tinted per use.
    'granite': lambda n: tiles(n, 2, 4, 3, (0.62, 0.60, 0.58), 0.06, 71, rough=0.42, grain=0.17, blotch=0.08, relief=0.04, joint_colour=(0.25, 0.24, 0.22)),
    # 3 m: shop floors. Cream vitrified tiles 0.6 m square, polished, with hairline joints and faint clouding. Tinted per use.
    'marble': lambda n: tiles(n, 5, 5, 2.4, (0.64, 0.62, 0.58), 0.025, 91, rough=0.2, grain=0.012, blotch=0.07, relief=0.02, joint_colour=(0.3, 0.28, 0.25), arris=1.2),
}

want = sys.argv[1:]
for n, a in PHOTOS.items():
    if not want or any(w in n for w in want): photo(n, *a); print(n)
for n, f in DRAWN.items():
    if not want or any(w in n for w in want): f(n); print(n)
