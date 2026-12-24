"""Makes the bark every tree shares from a free (CC0) Poly Haven photo: deep ridges, evened out so the repeat does not show.
Run: python3 tools/assets/bark.py"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__)); sys.argv = sys.argv[:1] + ['none']
from fetch import CACHE, files, get
A, OUT = 'bark_willow_02', os.path.join(os.path.dirname(__file__), '../../src/assets/props'); f = files(A)
load = lambda key, kind: Image.open(get(f[key]['1k']['jpg']['url'], f'{CACHE}/{A}/{kind}.jpg')).convert('RGB')
d = np.asarray(load('Diffuse', 'diff'), np.float32); wide = np.asarray(Image.fromarray(np.tile(d, (3, 3, 1)).astype('uint8')).resize((768, 768)).filter(ImageFilter.GaussianBlur(40)).resize((3072, 3072)), np.float32)[1024:2048, 1024:2048]
c = np.clip((d / np.maximum(wide, 1)) ** 1.8 * np.array([112, 106, 99]), 0, 255)  # mid grey-brown, so each kind of tree can tint it
Image.fromarray(c.astype('uint8')).save(f'{OUT}/bark.webp', quality=82, method=6); load('nor_gl', 'nor').save(f'{OUT}/bark-nor.webp', quality=84, method=6)
