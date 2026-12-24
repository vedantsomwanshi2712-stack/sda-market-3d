"""Builds the crowd from Microsoft Rocketbox people (MIT) and their recorded movements.

  python3 tools/character/crowd.py ROCKETBOX_FOLDER OUT_FOLDER [name ...]

ROCKETBOX_FOLDER is a copy of https://github.com/microsoft/Microsoft-Rocketbox. Needs numpy, scipy, Pillow and bpy (Blender as a Python package).
Writes one <name>.bin and <name>.webp per person. The format is read by src/render/people.ts. Who is who is in cast.py.
"""
import gzip
import json
import os
import sys

import bpy  # noqa: F401  (makes mathutils available)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gear as G  # noqa: E402
from cast import CAST, RIDES  # noqa: E402
from rocket import BONES, FINGER, JOINTS, ONE, TURN, Person, Rocketbox, axis_quat, drawn, fill_gaps, lum, quat_mul, quat_rot, skin_mask, soft, steady, tone  # noqa: E402

WIDE, TALL = 896, 1344
SLOT = {'body': (0, 0, 896, 896), 'head': (0, 896, 576, 448), 'opacity': (576, 896, 320, 224), 'cloth': (576, 1120, 224, 160), 'scarf': (576, 1280, 224, 64), 'swatch': (800, 1120, 96, 48)}
ROUGH = {'top': 0.86, 'bottom': 0.88, 'skin': 0.52, 'shoes': 0.55, 'hair': 0.72, 'face': 0.5, 'cloth': 0.85}
BUDGET = [None, 2300, 640]
# What everyone can do. A person's own picks in cast.py come first. Name: clip per sex, from second, seconds, poses a second.
MOVES = {
    'idle': (('m_idle_neutral_02', 'f_idle_neutral_02'), 0, 11, 7), 'look': (('m_idle_look_around_02', 'f_idle_look_around_02'), 0, 11, 8), 'talk': (('m_gestic_talk_neutral_02', 'f_gestic_talk_neutral_02'), 2, 13, 9),
    'listen': (('m_gestic_listen_neutral_01', 'f_gestic_listen_neutral_01'), 0, 11, 7), 'phone': (('m_cell_phone_textmessage', 'f_cell_phone_textmessage'), 12, 10, 7),
    'sit': (('m_sit_chair_idle_neutral_01', 'f_sit_chair_idle_neutral_01'), 2, 11, 6), 'sittalk': (('m_sit_chair_gestic_shrug_01', 'f_sit_chair_gestic_shrug_01'), 0, 9, 8),
}
rng = np.random.default_rng(7)


# ---------- where things are on a Rocketbox picture ----------
def region(sex, u, t, joint):
    """Which garment a face belongs to: from its place on the body picture, whose layout every figure of one sex shares, and the joint it follows. t runs down from the top."""
    side, kind = min(u, 1 - u), joint.rsplit('_', 1)[0]
    if (t < 0.425 and side < 0.31) if sex == 'male' else (t > 0.53 and side < 0.335):
        return 'bottom'
    if kind == 'hand' or joint.split('_')[0] in FINGER:
        return 'skin'
    return 'shoes' if kind in ('foot', 'ball', 'calf') else 'top'


def take_off(h):
    """Leaves out a cap: loose pieces of the head that sit high up."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    head = [f for g, f in h.faces if g == 'head']
    _, same = np.unique(np.round(h.pts, 4), axis=0, return_inverse=True)
    same = same.ravel()
    a, b = [same[f[0][0]] for f in head for _ in f], [same[i] for f in head for i, _ in f]
    label = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (len(h.pts), len(h.pts))), False)[1]
    size = np.bincount([label[same[f[0][0]]] for f in head], minlength=label.max() + 1)
    main = size.argmax()
    high = {k: np.mean([h.pts[f[0][0], 1] for f in head if label[same[f[0][0]]] == k]) > h.eyes[0][1] + 0.02 for k in set(label[same[f[0][0]]] for f in head)}
    return [(g, f) for g, f in h.faces if g != 'head' or label[same[f[0][0]]] == main or not high[label[same[f[0][0]]]]]


def dress(c, box):
    """The person's pieces, each with its place in one shared picture."""
    h = Person(box, c['body'], c['head'], c['height'])
    atlas = np.zeros((TALL, WIDE, 4), 'float32')
    parts = []
    skin = np.array(c['skin'], float)

    def put(slot, rgb, alpha):
        x, y, w, hh = SLOT[slot]
        im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).round().astype('uint8'))
        # Colour and mask are shrunk apart, so a see-through or undyed pixel keeps its colour.
        a = np.asarray(Image.fromarray(np.asarray(im)[..., :3]).resize((w, hh), Image.LANCZOS))
        atlas[y:y + hh, x:x + w] = np.dstack([a, np.asarray(im.getchannel('A').resize((w, hh), Image.LANCZOS))])

    def to(slot, uv, lo=(0, 0), hi=(1, 1)):
        x, y, w, hh = SLOT[slot]
        t = (np.asarray(uv, float) - lo) / (np.subtract(hi, lo))
        return np.stack([(x + t[:, 0] * w) / WIDE, (y + (1 - t[:, 1]) * hh) / TALL], 1)

    def open_(kind):
        return np.asarray(Image.open(h.pics[kind]).convert('RGBA'), 'float32')
    # ---------- body ----------
    a = open_('body_color')
    n = a.shape[0]
    rgb = a[..., :3].copy()
    for (u0, t0, u1, t1), (du, dt) in c.get('patch', []):      # plain cloth or skin over a print or a tattoo
        y0, y1, x0, x1 = int(t0 * n), int(t1 * n), int(u0 * n), int(u1 * n)
        m = np.zeros((n, n), 'float32')
        m[y0:y1, x0:x1] = 1
        m = soft(m, n * 0.006)[..., None]
        rgb = rgb * (1 - m) + np.roll(rgb, (-int(dt * n), -int(du * n)), (0, 1)) * m
    for u0, t0, u1, t1 in c.get('erase', []):      # small light lettering: filled from the cloth around it
        box_ = (slice(int(t0 * n), int(t1 * n)), slice(int(u0 * n), int(u1 * n)))
        near = rgb[box_]
        rgb[box_] = fill_gaps(near, ~ndimage.binary_dilation((lum(near) > 45) & (near[..., 2] < near[..., 0] + 40), iterations=4))
    if c.get('bare_head'):
        h.faces = take_off(h)
    faces = {k: [f for g, f in h.faces if g == k] for k in ('body', 'head', 'opacity')}
    where = [region(c['sex'], *np.mean([(u, 1 - v) for _, (u, v) in f], 0), BONES[int(h.w[[i for i, _ in f]].sum(0).argmax())]) for f in faces['body']]
    hands = np.zeros((n, n), bool)
    hands[(slice(int(0.86 * n), int(0.97 * n)) if c['sex'] == 'male' else slice(int(0.03 * n), int(0.14 * n))), int(0.02 * n):int(0.13 * n)] = True
    like = np.median(rgb[hands & (lum(rgb) > 60)], 0)
    zone = {k: drawn([f for f, w in zip(faces['body'], where) if w == k], n) for k in ('top', 'bottom', 'skin', 'shoes')}
    bare = skin_mask(rgb, like) if c.get('bare', True) else np.zeros((n, n))
    if 'sleeve' in c:      # a garment of nearly skin colour: say where the bare arm lies instead
        uu, tt = np.meshgrid(np.arange(n) / n, np.arange(n) / n)
        side = np.minimum(uu, 1 - uu)
        bare = soft(((side > c['sleeve'][0]) & (side < c['sleeve'][1]) & (tt > 0.27) & (tt < 0.53)).astype(float), 3)
    bare = np.where(zone['skin'], 1, bare * (zone['top'] | zone['bottom'] & (c['sex'] == 'female')))
    alpha = np.zeros((n, n), 'float32')
    out = tone(rgb, bare, like, skin)
    for k in ('top', 'bottom'):
        if k not in c['dye']:
            continue
        m = zone[k] & (bare < 0.5)
        if not m.any():
            continue
        L = lum(rgb)
        mid = max(np.median(L[m]), 14)
        grey = np.clip(196 * np.clip((L + 6) / (mid + 6), 0, 2) ** (0.62 if mid < 60 else 0.85), 0, 250)
        if c.get('print') and k == 'top':
            blank = Image.new('RGBA', (n, n), (255, 255, 255, 255))
            grey = grey * lum(np.asarray(G.print_on(blank, c['print'], 5), float)) / 255
        s = np.where(zone[k], 1 - bare, 0)[..., None]
        out = out * (1 - s) + grey[..., None] * s
        alpha = np.maximum(alpha, s[..., 0])
    good = zone['top'] | zone['bottom'] | zone['skin'] | zone['shoes']
    put('body', fill_gaps(out, good), fill_gaps(alpha[..., None], good)[..., 0])
    look = {'top': (1, ROUGH['top']), 'bottom': (2, ROUGH['bottom']), 'skin': (0, ROUGH['skin']), 'shoes': (0, ROUGH['shoes'])}

    def piece(name, fs, uv_of, looks):
        uv = uv_of(np.array([t for f in fs for _, t in f]))
        k, idx = 0, []
        for f in fs:
            idx.append([(i, k + j) for j, (i, _) in enumerate(f)])
            k += len(f)
        p = G.Part(name, h.pts, h.w, uv, idx)
        p.kinds = [t * 256 + int(r * 255) for t, r in looks]
        return p
    body = piece('body', faces['body'], lambda t: to('body', t), [look[w] for w in where])
    # ---------- head ----------
    a = open_('head_color')
    n = a.shape[0]
    rgb, used = a[..., :3].copy(), drawn(faces['head'], n)
    yy, xx = np.mgrid[0:n, 0:n] / n
    face = rgb[int(0.30 * n):int(0.50 * n):4, int(0.40 * n):int(0.60 * n):4].reshape(-1, 3)
    L = lum(face)
    face = face[(L > np.percentile(L, 45)) & (L < np.percentile(L, 85))]
    like_h = np.median(face, 0)
    corner = (yy > 0.58) & (xx < 0.36) | (yy > 0.76) & (c['sex'] == 'male')      # the mouth and eyeballs
    rel = lum(rgb) / lum(like_h[None])[0]
    m = skin_mask(rgb, like_h, 0.085) * soft(np.clip((rel - 0.36) / 0.16, 0, 1), 1.5) * ~corner
    dark = c.get('hair', 0.62)
    hair = (1 - m) * ~corner * np.clip((0.60 - yy) / 0.05, 0, 1) if c['sex'] == 'male' else (1 - m) * ~((yy > 0.58) & (xx < 0.36))
    grey = lum(rgb)[..., None] * np.array([1.0, 0.93, 0.88])
    lips = (abs(xx - 0.5) < 0.075) & (yy > 0.36) & (yy < 0.46)
    hair = hair * ~lips
    rgb = tone(rgb, m, like_h, skin, c.get('pores', 0.85)) * (1 - hair[..., None]) + grey * dark * hair[..., None]
    iris = ((yy > 0.78) & (xx < 0.36) & (xx > 0.14) & (lum(rgb) < 150))[..., None]
    rgb = np.where(iris, rgb * np.array([0.72, 0.55, 0.42]), rgb)
    put('head', fill_gaps(rgb, used), np.zeros((n, n)))
    if c['head'] != c['body'] and c['sex'] == 'female':      # a collar that belongs to the other outfit stays behind
        flesh, neck = skin_mask(a[..., :3], like_h, 0.085), h.head['neck_01']

        def collar(f):
            at, (u, v) = h.pts[[i for i, _ in f]].mean(0), np.mean([t for _, t in f], 0)
            row, col = min(int((1 - v) * n), n - 1), min(int(u * n), n - 1)
            return at[1] < neck[1] + 0.03 and at[2] > neck[2] - 0.05 and flesh[row, col] < 0.3 and lum(a)[row, col] > 24 and abs(u - 0.52) > 0.24
        faces['head'] = [f for f in faces['head'] if not collar(f)]
    head = piece('head', faces['head'], lambda t: to('head', t), [(0, ROUGH['face'])] * len(faces['head']))
    # ---------- strands ----------
    if faces['opacity'] and 'opacity_color' in h.pics:
        uv = np.array([t for f in faces['opacity'] for _, t in f])
        lo, hi = np.clip(uv.min(0) - 0.004, 0, 1), np.clip(uv.max(0) + 0.004, 0, 1)
        a = open_('opacity_color')
        hh, ww = a.shape[:2]
        a = a[int((1 - hi[1]) * hh):int(np.ceil((1 - lo[1]) * hh)), int(lo[0] * ww):int(np.ceil(hi[0] * ww))]
        solid = a[..., 3] > 90
        a[..., :3] = lum(a)[..., None] * np.array([1.0, 0.93, 0.88]) * c.get('hair', 0.62)
        put('opacity', fill_gaps(a[..., :3], solid) if solid.any() else a[..., :3], np.clip(a[..., 3] / 255 * 1.2, 0, 1))
        hair = piece('hair', faces['opacity'], lambda t: to('opacity', t, lo, hi), [(0, ROUGH['hair'])] * len(faces['opacity']))
        parts.append(hair)
    # ---------- things made in code ----------
    whole = G.Part('all', h.pts, h.w, np.concatenate([body.uv, head.uv]), body.faces + [[(i, t + len(body.uv)) for i, t in f] for f in head.faces])
    whole.kinds = body.kinds + head.kinds
    parts.insert(0, whole)
    top = G.Part('top', h.pts, h.w, body.uv, [f for f, w in zip(body.faces, where) if w == 'top'], None, 1)
    if c.get('hem'):
        to_y = c['hem'] * c['height']
        round_ = 1.15 / 2      # metres of cloth the picture covers; it goes round the skirt twice
        im = Image.new('RGBA', (1024, 1024), (196, 196, 196, 255))
        im = G.print_on(im, c['print'], 5) if c.get('print') else im
        drop = h.head['spine_01'][1] - to_y
        im = im.crop((0, 0, 512, int(min(drop / round_, 2) * 512))).resize((512, 512), Image.LANCZOS)
        cloth = G.lengthen(h, top, to_y, 0.03, im)
        uv, into = [], []
        for f in cloth.faces:
            u = cloth.uv[[t for _, t in f]].copy()
            u[:, 0] = u[:, 0] * 2 - np.floor(u[:, 0].min() * 2 + 1e-6)
            into.append([(i, len(uv) + k) for k, (i, _) in enumerate(f)])
            uv += u.tolist()
        cloth.faces, cloth.uv = into, to('cloth', np.clip(uv, 0.006, 0.994))
        cloth.kinds = [1 * 256 + int(ROUGH['cloth'] * 255)] * len(cloth.faces)
        put('cloth', np.asarray(im.convert('RGB'), float), np.ones((512, 512)))
        # Legs hidden inside the skirt are left out, so they can't poke through it.
        keep = [k for k, f in enumerate(whole.faces) if k >= len(where) or where[k] != 'bottom' or max(h.pts[i][1] for i, _ in f) < to_y + 0.10]
        whole.faces, whole.kinds = [whole.faces[k] for k in keep], [whole.kinds[k] for k in keep]
        parts.append(cloth)
    if c.get('dupatta'):
        scarf = G.dupatta(h, [])
        scarf.kinds = [3 * 256 + int(ROUGH['cloth'] * 255)] * len(scarf.faces)
        put('scarf', np.asarray(scarf.image.convert('RGB'), float), np.ones((512, 512)))
        scarf.uv = to('scarf', np.clip(scarf.uv, 0.01, 0.99))
        parts.append(scarf)
    x, y, w, hh = SLOT['swatch']
    sw = np.asarray(G.swatch_image().convert('RGB').resize((w, hh), Image.NEAREST), float)
    atlas[y:y + hh, x:x + w] = np.dstack([sw, np.full((hh, w), 255)])
    kit = G.Gear()
    for g in c.get('gear', []) + (['phone'] if 'ride' not in c.get('use', ()) else []):
        {'phone': lambda: kit.shy.update(G.mobile(h, kit)), 'glasses': lambda: G.glasses(h, kit, 0), 'helmet': lambda: G.helmet(h, kit, False), 'fullhelmet': lambda: G.helmet(h, kit, True), 'backpack': lambda: G.backpack(h, kit, [])}[g]()
    if kit.pts:
        su = np.array([G.swatch_uv(i) for i in range(len(G.SWATCHES))])
        g = G.Part('gear', kit.pts, kit.w, to('swatch', su), [[(i, k) for i in f] for f, k in zip(kit.faces, kit.colour)])
        g.kinds = [(4 if i in kit.shy else t) * 256 + int(r * 255) for i, (t, r) in enumerate(zip(kit.tint, kit.rough))]
        parts.append(g)
    if 'fullhelmet' in c.get('gear', []) or 'helmet' in c.get('gear', []):      # hair would poke through the shell
        parts = [p for p in parts if p.name != 'hair']
    for p in parts:      # points shared again where the file splits them, and only the ones in use
        ids = sorted({i for f in p.faces for i, _ in f})
        key, inv = np.unique(np.round(p.pts[ids], 5), axis=0, return_inverse=True)
        into = dict(zip(ids, inv.ravel()))
        first = {int(b): i for i, b in reversed(list(zip(ids, inv.ravel())))}
        keep = [first[k] for k in range(len(key))]
        p.pts, p.w = p.pts[keep], p.w[keep]
        ok = [k for k, f in enumerate(p.faces) if len({into[i] for i, _ in f}) == len(f)]
        p.kinds, p.faces = [p.kinds[k] for k in ok], [[(int(into[i]), t) for i, t in p.faces[k]] for k in ok]
        p.normal = G.normals_of(p.pts, p.faces)
        if p.name == 'hair':      # strands are lit like the head they lie on, not like flat cards
            p.normal = p.pts - (h.head['head'] + [0, 0.09, 0])
            p.normal /= np.linalg.norm(p.normal, axis=1, keepdims=True)
    return h, parts, atlas


# ---------- movements ----------
def looped(h, box, name, start, seconds, rate):
    """A stretch of a clip whose end melts into its beginning."""
    turn, path = box.clip(name)
    total, fps = len(path) - 1, 30
    start, n = int(start * fps), int(seconds * fps)
    if start + n + 30 > total:
        start, n = 0, total
    frames = max(8, round(n / fps * rate))
    local, way = h.perform(box, name, total)
    pick = start + np.arange(frames + 1) * n / frames
    i, f = np.minimum(np.floor(pick).astype(int), total - 1), (pick % 1)[:, None]
    get = lambda v: v[i] * (1 - f) + v[i + 1] * f
    out, where = {b: get(v) for b, v in local.items()}, get(way)
    if n < total:      # for the last second, blend towards what came just before the beginning, or the beginning itself
        k = np.clip((np.arange(frames + 1) - (frames - rate)) / rate, 0, 1)[:, None]
        k = k * k * (3 - 2 * k)
        for b, v in out.items():
            a = v[:1] * np.sign((v * v[:1]).sum(1, keepdims=True))
            out[b] = v * (1 - k) + a * k
        where = where * (1 - k) + where[:1] * k
    return {b: steady(v / np.linalg.norm(v, axis=1, keepdims=True)) for b, v in out.items()}, where, n / fps


def seat(h, ride, sway=0.006):
    """Sitting on a vehicle. Goals are in the vehicle's own space: x to its left, y up, z forward."""
    n = 8
    local = {b: np.tile(ONE, (n + 1, 1)) for b in BONES}
    path = np.tile(np.array(ride['hips'], float), (n + 1, 1))
    path[:, 1] += np.sin(np.arange(n + 1) / n * 2 * np.pi) * sway * 0.4
    lean = ride['lean']
    local['pelvis'][:] = axis_quat([1, 0, 0], lean * 0.5 - 0.08)
    for b in ('spine_01', 'spine_02', 'spine_03'):
        local[b][:] = axis_quat([1, 0, 0], lean * 0.2 + 0.03)
    for b in ('neck_01', 'head'):
        local[b][:] = axis_quat([1, 0, 0], -lean * 0.45)
    for s, k in (('l', 1), ('r', -1)):
        # The body was modelled with its arms half down, so the grip starts from there.
        hand, foot = np.array(ride['hand']) * [k, 1, 1], np.array(ride['foot']) * [k, 1, 1]
        d = h.head[f'middle_01_{s}'] - h.head[f'hand_{s}']
        flat = np.arctan2(-d[1], abs(d[0]))
        grip = quat_mul(axis_quat([1, 0, 0], ride.get('wrist', -0.2)), quat_mul(axis_quat([0, 1, 0], -k * 1.25), axis_quat([0, 0, 1], k * flat)))
        h.reach(local, path, 'arm', s, hand, [k * 0.75, -0.7, -0.3], grip)
        h.reach(local, path, 'leg', s, foot + [0, h.head['foot_l'][1] + 0.02, 0], [k * ride.get('knee', 0.25), 0.5, 1], axis_quat([1, 0, 0], ride.get('toe', 0.0)))
    return local, path


def clips(h, c, box):
    out, m = {}, 0 if c['sex'] == 'male' else 1
    if 'ride' not in c.get('use', ()):
        name = c['moves'].get('walk', ('m_walk_neutral_01', 'f_walk_neutral_01')[m])
        local, path = h.perform(box, name, 32)
        raw = box.clip(name)[1]
        h.cycle = float(raw[-1, 2] - raw[0, 2]) * h.head['pelvis'][1] / 0.90      # the recording really travels: this is how far
        path = path - (np.arange(33) % 32 / 32)[:, None] * [0, 0, h.cycle]
        # Our clock starts anywhere; the swing of the walk stays in the hips.
        out['walk'] = (local, path - [path[:, 0].mean(), 0, path[:, 2].mean()], 1.2)
        for k, (names, start, seconds, rate) in MOVES.items():
            out[k] = looped(h, box, c['moves'].get(k, names[m]), start, seconds, rate)
    else:
        h.cycle = 1.3
        out['idle'] = looped(h, box, MOVES['idle'][0][m], 0, 2, 4)
    for r in c['rides']:
        out[r] = (*seat(h, RIDES[r]), 4)
    done = {}
    for name, (local, path, seconds) in out.items():
        pos, rot = h.solve(local, path)
        if name not in RIDES:      # shoes on the floor, whatever the leg length
            low = min(np.percentile(pos[f'ball_{s}'][:, 1] - h.head[f'ball_{s}'][1], 8) for s in 'lr')
            for b in pos:
                pos[b] = pos[b] - [0, low, 0]
        done[name] = (np.concatenate([np.stack([rot[b] for b in JOINTS], 1), np.stack([pos[b] for b in JOINTS], 1)], 2)[:-1], seconds)
    return done


# ---------- packing ----------
def curl(h, box, c):
    """Fingers relax into one lasting curl, so the crowd needs 22 joints instead of 52. Returns a function that applies it."""
    local, _ = h.perform(box, 'm_idle_neutral_01' if c['sex'] == 'male' else 'f_idle_neutral_01', 8)
    still = {b: (local[b][:1] if b.split('_')[0] in FINGER else np.tile(ONE, (1, 1))) for b in BONES}
    if 'ride' in c.get('use', ()) or 'auto' in c['rides']:
        for s, k in (('l', 1), ('r', -1)):
            for f in FINGER[1:]:
                for j in (1, 2, 3):
                    still[f'{f}_0{j}_{s}'] = quat_mul(still[f'{f}_0{j}_{s}'], axis_quat([0, 0, 1], -k * 0.35))
    pos, rot = h.solve(still, h.head['pelvis'][None])
    fingers = [i for i, b in enumerate(BONES) if b.split('_')[0] in FINGER]
    into = [JOINTS.index(b if b in JOINTS else 'hand_' + b[-1]) for b in BONES]

    def settle(pts, w):
        w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        out = pts * (1 - w[:, fingers].sum(1, keepdims=True))
        for i in fingers:
            b, on = BONES[i], w[:, i] > 0
            if on.any():
                out[on] += w[on, i:i + 1] * (quat_rot(rot[b][0], pts[on] - h.head[b]) + pos[b][0])
        small = np.zeros((len(w), len(JOINTS)))
        for i, j in enumerate(into):
            small[:, j] += w[:, i]
        return out, small
    return settle


def shader(parts):
    """Soft shade where cloth, arms and chin block the sky."""
    allp, allf = [], []
    for p in parts:
        n = len(allp)
        allp += [Vector(q) for q in p.pts]
        allf += [[i + n for i, _ in f] for f in p.faces]
    tree = BVHTree.FromPolygons(allp, allf)
    k = np.arange(24) + 0.5
    phi, el = k * 2.39996, np.arccos(1 - k / 24)
    dome = np.stack([np.cos(phi) * np.sin(el), np.sin(phi) * np.sin(el), np.cos(el)], 1)

    def shade(pts, normal):
        out = np.ones(len(pts))
        for i, (q, n) in enumerate(zip(pts, normal)):
            t = np.cross(n, [0.3, 1, 0.2])
            t /= np.linalg.norm(t) + 1e-9
            b, o, hits = np.cross(n, t), Vector(q + n * 0.004), 0
            for d in dome:
                r = tree.ray_cast(o, Vector(d[0] * t + d[1] * b + d[2] * n), 0.35)
                if r[0] is not None:
                    hits += 1 - r[3] / 0.35 * 0.6
            out[i] = 1 - hits / 24
        return np.clip(out, 0, 1)
    return shade


def pack(h, parts, settle):
    shade, levels = shader(parts), []
    for li, budget in enumerate(BUDGET):
        V, index, base = {k: [] for k in ('pos', 'normal', 'uv', 'joint', 'weight', 'kind')}, [], 0
        tris = [sum(len(f) - 2 for f in p.faces) for p in parts]
        for p, n in zip(parts, tris):
            want = n if budget is None else budget * n / sum(tris)
            if p.name == 'gear' and li == 2 and n < 900:
                continue
            pts, tri, uv, kind = G.thin(p.pts, p.w, p.uv, p.faces, p.kinds, max(want, 12))
            i, share = G.nearest(p.pts, pts)
            normal = (p.normal[i] * share[..., None]).sum(1)
            own = G.normals_of(pts, [[(a, a) for a in t] for t in tri.reshape(-1, 3)])
            bad = (normal * own).sum(1) < 0.5 * np.linalg.norm(normal, axis=1)
            if p.name == 'hair':      # strips have two sides, whose own directions cancel out
                bad[:] = False
            normal = np.where((bad | (np.linalg.norm(normal, axis=1) < 0.4))[:, None], own, normal)
            normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
            weight = (p.w[i] * share[..., None]).sum(1)
            uniq, first, inv = np.unique(np.concatenate([tri[:, None], np.round(uv * TALL * 8).astype(int), kind[:, None]], 1), axis=0, return_index=True, return_inverse=True)
            v = uniq[:, 0]
            pp, small = settle(pts, weight)
            ao = shade(pts, normal) if li < 2 else np.full(len(pts), 0.85)
            top = np.argsort(-small[v], 1)[:, :4]
            tw = np.take_along_axis(small[v], top, 1)
            q = np.round(tw / tw.sum(1, keepdims=True) * 255).astype(int)
            q[:, 0] += 255 - q.sum(1)
            top[q == 0] = 0
            for k, x in (('pos', pp[v]), ('normal', normal[v]), ('uv', uv[first]), ('joint', top), ('weight', q),
                         ('kind', np.stack([uniq[:, 3] // 256, uniq[:, 3] % 256, np.round(ao[v] * 255).astype(int), np.full(len(v), 255 if p.name == 'hair' else 0)], 1))):
                V[k].append(x)
            index.append(inv.reshape(-1) + base)
            base += len(v)
        levels.append(({k: np.concatenate(v) for k, v in V.items()}, np.concatenate(index)))
    return levels


def write(folder, name, c, box):
    h, parts, atlas = dress(c, box)
    levels, moves = pack(h, parts, curl(h, box, c)), clips(h, c, box)
    lo, hi = np.array([-1.2, -0.3, -1.2]), np.array([1.2, 2.3, 1.2])
    blob = bytearray()
    info = {'name': name, 'sex': c['sex'], 'height': c['height'], 'cycle': round(h.cycle, 3), 'dyes': [[G.mute(x) for x in d] for d in c['dyes']] or [['#ffffff'] * 3], 'levels': [], 'clips': {}, 'lo': lo.tolist(), 'hi': hi.tolist(),
            'rest': np.round(np.array([h.head[b] for b in JOINTS]), 5).ravel().tolist()}

    def put(a, kind):
        while len(blob) % 4:
            blob.append(0)
        at = len(blob)
        blob.extend(np.ascontiguousarray(a, kind).tobytes())
        return at
    for V, index in levels:
        info['levels'].append({'verts': len(V['pos']), 'tris': len(index) // 3, 'pos': put(np.round((V['pos'] - lo) / (hi - lo) * 65535), '<u2'), 'normal': put(np.round(V['normal'] * 127), 'i1'), 'uv': put(np.clip(np.round(V['uv'] * 65535), 0, 65535), '<u2'),
                               'joint': put(V['joint'], 'u1'), 'weight': put(V['weight'], 'u1'), 'kind': put(V['kind'], 'u1'), 'index': put(index, '<u2')})
    for n, (m, seconds) in moves.items():
        info['clips'][n] = {'frames': len(m), 'seconds': round(seconds, 2), 'at': put(np.concatenate([np.round(m[..., :4] * 32767), np.round(m[..., 4:] * 8000)], -1), '<i2')}
    text = json.dumps(info, separators=(',', ':')).encode()
    text += b' ' * (-(len(text) + 4) % 4)
    data = gzip.compress(len(text).to_bytes(4, 'little') + text + bytes(blob), 9, mtime=0)
    open(f'{folder}/{name}.bin', 'wb').write(data)
    Image.fromarray(np.clip(atlas, 0, 255).round().astype('uint8')).save(f'{folder}/{name}.webp', quality=86, method=5, exact=True)
    print(name, [(l['verts'], l['tris']) for l in info['levels']], 'cycle', info['cycle'], len(data) // 1024, 'KB +', os.path.getsize(f'{folder}/{name}.webp') // 1024, 'KB', flush=True)


if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    library = Rocketbox(sys.argv[1])
    for who, cc in CAST.items():
        if not sys.argv[3:] or who in sys.argv[3:]:
            write(sys.argv[2], who, cc, library)
