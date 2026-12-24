"""Builds the third-person character from a Microsoft Rocketbox figure (MIT): body, clothes, face, backpack, joints and surface detail.

  python3 tools/character/hero.py ROCKETBOX_FOLDER OUT.glb

The movement is added afterwards by stride.mts, which needs OUT.glb as its input. Needs numpy, scipy, Pillow and bpy.
"""
import io
import json
import os
import struct
import sys

import crowd as C
import numpy as np
from PIL import Image, ImageDraw
from rocket import BONES, PARENT, Rocketbox

BIG = 2      # the player's own body is looked at all the time, so its pictures are twice the crowd's
HERO = C.CAST['student-tee'] | dict(height=1.76, body='Male_Adult_11', head='Business_Male_06', patch=[], dyes=[['#7d98a3', '#4a5f80', '#2c3038']], gear=['backpack'], use=('ride',), rides=[])

C.WIDE, C.TALL = C.WIDE * BIG, C.TALL * BIG
C.SLOT = {k: tuple(x * BIG for x in v) for k, v in C.SLOT.items()}
box = Rocketbox(sys.argv[1])
h, parts, atlas = C.dress(HERO, box)


# ---------- pictures ----------
def linear(a):
    a = np.asarray(a, float) / 255
    return np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055) * 255


dyes = [np.ones(3)] + [linear([int(C.G.mute(c)[i:i + 2], 16) for i in (1, 3, 5)]) * 1.15 for c in HERO['dyes'][0]]
group, rough = Image.new('L', (C.WIDE, C.TALL), 0), Image.new('L', (C.WIDE, C.TALL), 200)
for p in parts:
    for f, k in zip(p.faces, p.kinds):
        q = [(p.uv[t][0] * C.WIDE, p.uv[t][1] * C.TALL) for _, t in f]
        if p.name == 'gear':
            continue
        ImageDraw.Draw(group).polygon(q, fill=k // 256, outline=k // 256)
        ImageDraw.Draw(rough).polygon(q, fill=k % 256, outline=k % 256)
x, y, w, hh = C.SLOT['swatch']      # the light swatch is the one that takes the bag's dye
ImageDraw.Draw(group).rectangle((x + w // 2, y + hh // 2, x + w * 3 // 4 - 1, y + hh - 1), fill=3)
strength = atlas[..., 3:] / 255
which = np.asarray(group)
colour = linear(atlas[..., :3])
tint = np.array(dyes)[np.minimum(which, 3)]
colour = colour * (1 - strength * (which > 0)[..., None] + tint * strength * (which > 0)[..., None])
picture = screen(colour)
x, y, w, hh = C.SLOT['opacity']
clear = np.full((C.TALL, C.WIDE), 255.0)
clear[y:y + hh, x:x + w] = atlas[y:y + hh, x:x + w, 3]
bumps = np.zeros((C.TALL // 2, C.WIDE // 2, 3)) + [128, 128, 255]
for slot, kind in (('body', 'body_normal'), ('head', 'head_normal')):
    x, y, w, hh = (v // 2 for v in C.SLOT[slot])
    bumps[y:y + hh, x:x + w] = np.asarray(Image.open(h.pics[kind]).convert('RGB').resize((w, hh), Image.LANCZOS))


def webp(a, quality):
    b = io.BytesIO()
    Image.fromarray(np.clip(a, 0, 255).round().astype('uint8')).save(b, 'WEBP', quality=quality, method=6, exact=True)
    return b.getvalue()


small = np.asarray(rough.resize((C.WIDE // 4, C.TALL // 4), Image.BOX))
pictures = {'colour': webp(np.dstack([picture, clear]), 88), 'bumps': webp(bumps, 90), 'rough': webp(np.dstack([np.full_like(small, 255), small, np.zeros_like(small)]), 85)}

# ---------- the file ----------
blob, views, accessors = bytearray(), [], []


def view(data):
    while len(blob) % 4:
        blob.append(0)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
    blob.extend(data)
    return len(views) - 1


def accessor(a, kind, **extra):
    a = np.ascontiguousarray(a, {'f': '<f4', 'H': '<u2', 'B': 'u1'}[kind])
    shape = 'SCALAR' if a.ndim == 1 else {2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[a.shape[1]]
    accessors.append({'bufferView': view(a.tobytes()), 'componentType': {'f': 5126, 'H': 5123, 'B': 5121}[kind], 'count': len(a), 'type': shape, **extra})
    return len(accessors) - 1


def triangles(p):
    """One vertex per point and texture coordinate."""
    tri = np.array([(f[0], f[i], f[i + 1]) for f in p.faces for i in range(1, len(f) - 1)])
    pairs, index = np.unique(tri.reshape(-1, 2), axis=0, return_inverse=True)
    v, t = pairs.T
    top = np.argsort(-p.w[v], 1)[:, :4]
    tw = np.take_along_axis(p.w[v], top, 1)
    q = np.round(tw / tw.sum(1, keepdims=True) * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    top[q == 0] = 0
    return dict(pos=p.pts[v], normal=p.normal[v], uv=p.uv[t], joints=top, weights=q, index=index.ravel())


order = {b: i for i, b in enumerate(BONES)}
nodes = []
for b in BONES:
    n = {'name': b, 'translation': (h.head[b] - (h.head[PARENT[b]] if b != 'pelvis' else 0)).tolist()}
    kids = [order[k] for k in BONES if PARENT.get(k) == b]
    nodes.append(n | ({'children': kids} if kids else {}))
inverse = np.tile(np.eye(4), (len(BONES), 1, 1))
for b, i in order.items():
    inverse[i, 3, :3] = -h.head[b]
skin = {'joints': list(range(len(BONES))), 'inverseBindMatrices': accessor(inverse.reshape(-1, 16), 'f')}
images = [{'name': k, 'mimeType': 'image/webp', 'bufferView': view(v)} for k, v in pictures.items()]
textures = [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(images))]
materials = [{'name': n, 'normalTexture': {'index': 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}, 'metallicFactor': 0, 'roughnessFactor': 1}, **more}
             for n, more in (('body', {}), ('hair', {'alphaMode': 'MASK', 'alphaCutoff': 0.42, 'doubleSided': True}))]
meshes, count = [], 0
merged = {}
for p in parts:
    t = triangles(p)
    merged.setdefault('hair' if p.name == 'hair' else 'body', []).append(t)
for name, ts in merged.items():
    base = np.cumsum([0] + [len(t['pos']) for t in ts])
    t = {k: np.concatenate([x[k] + (b if k == 'index' else 0) for x, b in zip(ts, base)]) for k in ts[0]}
    count += len(t['index']) // 3
    meshes.append({'name': name, 'primitives': [{'attributes': {
        'POSITION': accessor(t['pos'], 'f', min=t['pos'].min(0).tolist(), max=t['pos'].max(0).tolist()), 'NORMAL': accessor(t['normal'], 'f'), 'TEXCOORD_0': accessor(t['uv'], 'f'),
        'JOINTS_0': accessor(t['joints'], 'B'), 'WEIGHTS_0': accessor(t['weights'], 'B', normalized=True)}, 'indices': accessor(t['index'], 'H'), 'material': 0 if name == 'body' else 1}]})
    nodes.append({'name': name, 'mesh': len(meshes) - 1, 'skin': 0})
soles = {}
for s in 'lr':
    own = h.w[:, [order[f'foot_{s}'], order[f'ball_{s}']]].sum(1) > 0.5
    q = h.pts[own]
    q = q[q[:, 1] < q[:, 1].min() + 0.025]
    lo, hi, mid = q[:, 2].min(), q[:, 2].max(), h.head[f'ball_{s}'][2]
    at = lambda z: [float(q[abs(q[:, 2] - z) < 0.04][:, 0].mean()), float(q[abs(q[:, 2] - z) < 0.04][:, 1].min()), float(z)]
    soles[s] = {'heel': at(lo + 0.02), 'ball': at(mid), 'toe': at(hi - 0.02)}
nodes.append({'name': 'person', 'children': [0] + [i for i, n in enumerate(nodes) if 'mesh' in n], 'extras': {'soles': soles}})
notice = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/licences/microsoft-rocketbox.txt')).read().strip()
doc = {'asset': {'version': '2.0', 'copyright': 'Body and clothes: Microsoft Rocketbox (MIT)', 'extras': {'bodyLicence': notice}}, 'scene': 0, 'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'skins': [skin], 'meshes': meshes, 'materials': materials,
       'images': images, 'textures': textures, 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}], 'animations': []}
while len(blob) % 4:
    blob.append(0)
doc['buffers'][0]['byteLength'] = len(blob)
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(sys.argv[2], 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob)
print(count, 'triangles', {k: len(v) // 1024 for k, v in pictures.items()}, 'KB', soles)
