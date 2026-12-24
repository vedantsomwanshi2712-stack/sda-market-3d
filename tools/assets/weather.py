"""Makes the weathering picture that dirties every wall, board and shutter: src/assets/tex/weather-mask.webp.

  python3 tools/assets/weather.py

Red: rain streaks, black at the top of a run and fading downwards. Green: flakes of missing paint, with hard edges. Blue: slow blotches.
Each channel is spread evenly from 0 to 1, so the shader can ask for "the dirtiest 20%" with a plain threshold. One copy covers 6 m and repeats without a seam.
Everything is generated here; no photo is used.
"""
import os
import numpy as np
from PIL import Image

N = 1024
r = np.random.default_rng(12)
FY, FX = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.rfftfreq(N) * N, indexing='ij')

def soft(a, sx, sy):
    """Blurs by sx, sy pixels, wrapping round the edges."""
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi / N) ** 2 * ((FX * sx) ** 2 + (FY * sy) ** 2)), s=(N, N))
def even(a):
    """Spreads the values evenly over 0 to 1."""
    out = np.empty(N * N, np.float32); out[np.argsort(a, axis=None)] = np.linspace(0, 1, N * N, dtype=np.float32); return out.reshape(N, N)
def cloud(first, fall=1.1):
    """Noise whose detail gets fainter as it gets finer; `first` is its largest patch, in pixels."""
    f = np.hypot(FX, FY); return np.fft.irfft2(np.fft.rfft2(r.standard_normal((N, N))) * np.where(f < N / first, 0, 1 / np.maximum(f, 1) ** fall), s=(N, N))
unit = lambda a: (a - a.mean()) / a.std()

# Water leaves a ledge at a point and runs down. Runs of three lengths, each a sharp start with a long tail.
fibre = unit(soft(r.standard_normal((N, N)), 1.1, 60)) * 0.6 + unit(soft(r.standard_normal((N, N)), 5, 140)) * 0.5
runs = np.zeros((N, N)); y = np.arange(N)
for count, wide, tail in ((420, 1.6, 90), (150, 4.5, 170), (46, 13, 240)):
    dots = np.zeros((N, N)); dots[r.integers(0, N, count), r.integers(0, N, count)] = r.uniform(0.3, 1, count)
    down = np.where(y < 26, y / 26, np.exp(-(y - 26) / tail))[:, None] * np.ones((1, 1)); k = np.zeros((N, N)); k[:, 0] = down[:, 0]
    s = np.fft.irfft2(np.fft.rfft2(dots) * np.fft.rfft2(k), s=(N, N)); s = soft(s, wide, 2); runs += s / s.max()
streak = even(unit(runs) + 0.55 * fibre + 0.25 * unit(cloud(160)))

edge = unit(cloud(130, 1.55)); flake = even(edge + 0.35 * unit(cloud(40, 1.2)))
blotch = even(unit(cloud(420, 1.9)))
Image.fromarray((np.stack([streak, flake, blotch], 2) * 255).round().astype('uint8')).save(os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'assets', 'tex', 'weather-mask.webp'), quality=88, method=6)
