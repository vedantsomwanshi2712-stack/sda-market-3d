"""Downloads the free (CC0) Poly Haven photo textures, skies and models, and shrinks them for the browser.

  python3 tools/assets/fetch.py            everything
  python3 tools/assets/fetch.py paving sky only those whose name matches

Needs: pip install opencv-python-headless pillow numpy, and npx @gltf-transform/cli for the models.
Downloads are kept in /tmp/sda-assets; only the small results go into src/assets.
"""
import json, os, subprocess, sys, urllib.request
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2
import numpy as np
from PIL import Image

CACHE, OUT = '/tmp/sda-assets', os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'assets')
# name in the app: (Poly Haven id, how strongly the photo keeps its own colour; None keeps it as shot)
TEXTURES = {
    'paving': ('concrete_pavement_02', None), 'stone': ('granite_tile', None), 'asphalt': ('asphalt_04', None), 'concrete': ('plaster_grey_04', None),
    'plaster': ('painted_plaster_wall', 0.35), 'brick': ('brick_wall_006', None), 'planks': ('wood_plank_wall', None), 'deck': ('wood_planks_grey', None),
    'shutter': ('painted_metal_shutter', 0.3), 'veneer': ('oak_veneer_01', None), 'leaves': ('forest_leaves_03', None), 'fabric': ('denim_fabric_04', 0.0),
    'cement': ('scuffed_cement', None), 'dirt': ('dirt_floor', None),
}
# Pictures kept at half size: ones that cover so little ground that they stay sharp even with your nose against them, and ones that only shade.
HALF = {'fabric': ('diff', 'nor', 'arm'), 'leaves': ('nor', 'arm'), **{n: ('arm',) for n in ('veneer', 'brick', 'concrete', 'deck', 'stone', 'shutter', 'planks', 'asphalt', 'plaster', 'paving', 'cement', 'dirt')}}
SKIES = {'day': 'kloofendal_48d_partly_cloudy_puresky', 'evening': 'table_mountain_2_puresky'}
# name: (Poly Haven id, triangles to aim for as a share of the original, texture size)
MODELS = {
    'table-set': ('outdoor_table_chair_set_01', 0.6, 512),
}

def get(url, path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch'})) as r, open(path, 'wb') as f: f.write(r.read())
    return path

def files(asset):
    return json.load(open(get(f'https://api.polyhaven.com/files/{asset}', f'{CACHE}/{asset}/files.json')))

def linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)

def texture(name, asset, keep):
    f = files(asset)
    for kind, key, q in (('diff', 'Diffuse', 84), ('nor', 'nor_gl', 86), ('arm', 'arm', 80)):
        im = Image.open(get(f[key]['1k']['jpg']['url'], f'{CACHE}/{asset}/{kind}.jpg')).convert('RGB')
        if kind == 'diff' and keep is not None:
            # Paintable surface: take out the photo's own colour and level so a paint colour can be multiplied in.
            c = linear(np.asarray(im, np.float32) / 255); c /= c.mean((0, 1))
            grey = c.mean(2, keepdims=True); c = (grey + (c - grey) * keep) * 0.8
            im = Image.fromarray((np.clip(srgb(np.clip(c, 0, 1)), 0, 1) * 255).round().astype('uint8'))
        if kind in HALF.get(name, ()): im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        im.save(f'{OUT}/tex/{name}-{kind}.webp', quality=q, method=6)

def sky(name, asset):
    p = get(files(asset)['hdri']['4k']['hdr']['url'], f'{CACHE}/{asset}/4k.hdr')
    im = cv2.imread(p, cv2.IMREAD_UNCHANGED)[:, :, ::-1]
    h, w = im.shape[:2]; lum = cv2.GaussianBlur(im.sum(2), (0, 0), 4); y, x = np.unravel_index(lum[: h // 2].argmax(), (h // 2, w))
    half = im[: h // 2 + 16]                                   # above the horizon, plus a sliver
    theta = (np.arange(h // 2) + 0.5) / h * np.pi
    # Even out the exposure: 1.0 is the average brightness of the sky seen from flat ground.
    soft = np.minimum(im[: h // 2], np.percentile(im[: h // 2], 98)); level = (soft.mean(1) * (np.sin(theta) * np.cos(theta))[:, None]).sum(0).mean() / (np.sin(theta) * np.cos(theta)).sum()
    c = np.clip(half / level / 6, 0, 1) ** (1 / 2.2)
    Image.fromarray((c * 255).round().astype('uint8')).save(f'{OUT}/sky/{name}.webp', quality=90, method=6)
    info = f'{OUT}/sky/skies.json'; all_ = json.load(open(info)) if os.path.exists(info) else {}
    mean = [round(float(v), 3) for v in (soft / level * (np.sin(theta) * np.cos(theta))[:, None, None]).mean(1).sum(0) / (np.sin(theta) * np.cos(theta)).sum()]
    all_[name] = {'sunU': round(float((x + 0.5) / w), 4), 'sunElevation': round(float(90 - (y + 0.5) / h * 180), 1), 'range': 6, 'rows': round((h // 2 + 16) / h, 5), 'mean': mean}
    json.dump(all_, open(info, 'w'), indent=1); print(name, all_[name])

def model(name, asset, ratio, size):
    f = files(asset)['gltf']['1k']['gltf']; d = f'{CACHE}/{asset}/gltf'
    src = get(f['url'], f'{d}/{asset}.gltf')
    for k, v in f['include'].items(): get(v['url'], f'{d}/{k}')
    cli = ['npx', 'gltf-transform']; tmp = f'{CACHE}/{asset}/tmp.glb'; out = f'{OUT}/models/{name}.glb'
    run = lambda *a: subprocess.run([*cli, *a], check=True, stdout=subprocess.DEVNULL)
    run('copy', src, tmp); run('weld', tmp, tmp)
    if ratio < 1: run('simplify', tmp, tmp, '--ratio', str(ratio), '--error', '0.004')
    run('resize', tmp, tmp, '--width', str(size), '--height', str(size)); run('webp', tmp, tmp, '--quality', '82'); run('prune', tmp, tmp); run('meshopt', tmp, out)

want = sys.argv[1:]
pick = lambda n: not want or any(w in n for w in want)
for n, a in TEXTURES.items():
    if pick(n): texture(n, *a)
for n, a in SKIES.items():
    if pick('sky-' + n): sky(n, a)
for n, a in MODELS.items():
    if pick(n): model(n, *a); print(n, os.path.getsize(f'{OUT}/models/{n}.glb') // 1024, 'KB')
