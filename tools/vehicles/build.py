"""Builds the cars, bus, auto-rickshaw, scooter and motorbike in code, at real sizes.

  python3 tools/vehicles/build.py OUT_FOLDER [name ...]

Needs bpy (Blender as a Python package), numpy, scipy and Pillow. Everything is made here; nothing is downloaded.
Writes <name>.bin, <name>-colour.webp and <name>-surface.webp. The format is read by src/render/vehicles.ts.
"""
import gzip
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars import CARS, bus, car  # noqa: E402
from kit import assemble  # noqa: E402
from light import auto, motorbike, scooter  # noqa: E402

MAKE = {**{n: (lambda c=c: car(c)) for n, c in CARS.items()}, 'bus': bus, 'auto': auto, 'scooter': scooter, 'motorbike': motorbike}
BUDGET = {'bus': (5000, 1500, 400), 'auto': (9000, 2600, 700), 'scooter': (8000, 2000, 450), 'motorbike': (9500, 2400, 500)}


def write(folder, name):
    b = MAKE[name]()
    levels = assemble(b, BUDGET.get(name, (9000, 2600, 600)))
    pos = levels[0][0]['pos']
    lo, hi = pos.min(0) - 0.01, pos.max(0) + 0.01
    blob, info = bytearray(), {'name': name, 'lo': lo.tolist(), 'hi': hi.tolist(), 'levels': []}

    def put(a, kind):
        while len(blob) % 4:
            blob.append(0)
        at = len(blob)
        blob.extend(np.ascontiguousarray(a, kind).tobytes())
        return at
    for V, index in levels:
        info['levels'].append({'verts': len(V['pos']), 'tris': len(index) // 3, 'pos': put(np.clip(np.round((V['pos'] - lo) / (hi - lo) * 65535), 0, 65535), '<u2'), 'normal': put(np.round(V['normal'] * 127), 'i1'),
                               'uv': put(np.clip(np.round(V['uv'] * 65535), 0, 65535), '<u2'), 'hub': put(V['hub'], '<f4'), 'kind': put(V['kind'], 'u1'), 'index': put(index, '<u2')})
    text = json.dumps(info, separators=(',', ':')).encode()
    text += b' ' * (-(len(text) + 4) % 4)
    data = gzip.compress(len(text).to_bytes(4, 'little') + text + bytes(blob), 9, mtime=0)
    open(f'{folder}/{name}.bin', 'wb').write(data)
    colour, surface = b.paint.finish()
    colour.save(f'{folder}/{name}-colour.webp', quality=88, method=5, exact=True)
    surface.save(f'{folder}/{name}-surface.webp', quality=90, method=5, exact=True)
    print(name, 'size', np.round(hi - lo, 2).tolist(), [(l['verts'], l['tris']) for l in info['levels']], len(data) // 1024, 'KB +', sum(os.path.getsize(f'{folder}/{name}-{k}.webp') for k in ('colour', 'surface')) // 1024, 'KB', flush=True)


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:] or MAKE:
        write(sys.argv[1], n)
