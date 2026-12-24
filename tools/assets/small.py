"""Makes the small copies in src/assets/small that the website starts with. Run again after changing a surface picture: python3 tools/assets/small.py"""
import glob, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'assets')
out = os.path.join(ROOT, 'small')
os.makedirs(out, exist_ok=True)
for old in glob.glob(os.path.join(out, '*.webp')):
    os.remove(old)
total = 0
for path in sorted(glob.glob(os.path.join(ROOT, 'tex', '*.webp')) + glob.glob(os.path.join(ROOT, 'props', 'bark*.webp'))):
    im = Image.open(path)
    # The paving photo is only used by the stand-in market. Half-size pictures are small enough already.
    if im.width < 1024 or os.path.basename(path).startswith('paving'):
        continue
    to = os.path.join(out, os.path.basename(path))
    im.convert('RGB').resize((512, 512), Image.LANCZOS).save(to, quality=72, method=6)
    total += os.path.getsize(to)
print(f'{len(os.listdir(out))} small copies, {total / 1e6:.2f} MB')
