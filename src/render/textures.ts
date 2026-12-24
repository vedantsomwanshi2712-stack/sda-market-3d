/** Ground and wall patterns painted in code. Each covers `metres` of the world before it repeats. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { rng } from '../core/geom';

type Paint = (c: CanvasRenderingContext2D, n: number, r: () => number) => void;
const shade = (hex: string, k: number) => {
  const v = parseInt(hex.slice(1), 16), f = (s: number) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
  return `rgb(${f(16)},${f(8)},${f(0)})`;
};
const speckle = (c: CanvasRenderingContext2D, n: number, r: () => number, count: number, alpha: number, size = 2) => {
  for (let i = 0; i < count; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * alpha})`; const s = 1 + r() * size; c.fillRect(r() * n, r() * n, s, s); }
};
const slabs = (hex: string, across: number, down: number, gap: number, joint: string, vary: number, bond = false): Paint => (c, n, r) => {
  c.fillStyle = joint; c.fillRect(0, 0, n, n);
  const w = n / across, h = n / down;
  for (let j = 0; j < down; j++) for (let i = bond ? -1 : 0; i < across; i++) {
    const off = bond && j % 2 ? w / 2 : 0;
    c.fillStyle = shade(hex, 1 - vary / 2 + r() * vary);
    c.fillRect(i * w + off + gap / 2, j * h + gap / 2, w - gap, h - gap);
    if (bond && off && i === across - 1) c.fillRect(-w / 2 + gap / 2, j * h + gap / 2, w - gap, h - gap);
  }
  speckle(c, n, r, 5000, 0.05);
};
const plain = (hex: string, count: number, alpha: number, size = 2, blotch = 0.05): Paint => (c, n, r) => {
  c.fillStyle = hex; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 26; i++) {
    const x = r() * n, y = r() * n, rad = n * (0.1 + r() * 0.2), dark = r() < 0.5;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, `rgba(${dark ? '0,0,0' : '255,255,255'},${blotch})`); g.addColorStop(1, `rgba(${dark ? '0,0,0' : '255,255,255'},0)`);
      c.fillStyle = g; c.fillRect(0, 0, n, n);
    }
  }
  speckle(c, n, r, count, alpha, size);
};
const leaves: Paint = (c, n, r) => {
  c.fillStyle = '#a58f6c'; c.fillRect(0, 0, n, n); speckle(c, n, r, 5000, 0.08);
  const tones = ['#b9853a', '#8d5f2b', '#c9a04c', '#7c7434', '#a56b2f'];
  for (let i = 0; i < 520; i++) {
    c.save(); c.translate(r() * n, r() * n); c.rotate(r() * 6.3); c.fillStyle = tones[Math.floor(r() * 5)];
    c.beginPath(); c.ellipse(0, 0, 8 + r() * 6, 3 + r() * 3, 0, 0, 6.3); c.fill(); c.restore();
  }
};

export const PATTERNS: Record<string, { metres: number; paint: Paint }> = {
  paving: { metres: 4.8, paint: slabs('#cdb592', 8, 8, 5, '#a08b6c', 0.16) },
  asphalt: { metres: 5, paint: plain('#77736d', 26000, 0.14) },
  road: { metres: 6, paint: plain('#5d5d60', 26000, 0.13) },
  concrete: { metres: 4, paint: plain('#c4bcad', 9000, 0.07) },
  tile: { metres: 2.4, paint: slabs('#dccfb8', 6, 6, 3, '#b6a88f', 0.09) },
  wallTile: { metres: 2.4, paint: slabs('#e9e4d3', 8, 16, 3, '#c5bfae', 0.07) },
  brick: { metres: 1.84, paint: slabs('#b4603f', 8, 24, 5, '#cdb79c', 0.3, true) },
  leaves: { metres: 3, paint: leaves },
  cream: { metres: 6, paint: plain('#f0dfb8', 5000, 0.035, 2, 0.018) },
  rose: { metres: 6, paint: plain('#e2ab8c', 5000, 0.035, 2, 0.018) },
  sand: { metres: 6, paint: plain('#dfc08c', 5000, 0.035, 2, 0.018) },
  plaster: { metres: 6, paint: plain('#ebe1cb', 5000, 0.035, 2, 0.018) },
  ceiling: { metres: 4, paint: plain('#d9d8d2', 5000, 0.04) },
  stone: { metres: 2.4, paint: slabs('#857c70', 6, 10, 9, '#5f574d', 0.4, true) },
  granite: { metres: 3, paint: plain('#8b8078', 26000, 0.2, 3) },
  earth: { metres: 9, paint: plain('#8f8a5c', 16000, 0.12, 4) },
};

export function pattern(name: string, anisotropy: number): CanvasTexture {
  const n = 1024, canvas = document.createElement('canvas'); canvas.width = canvas.height = n;
  PATTERNS[name].paint(canvas.getContext('2d')!, n, rng(name.length * 77 + name.charCodeAt(0)));
  const t = new CanvasTexture(canvas); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(1 / PATTERNS[name].metres);
  t.colorSpace = SRGBColorSpace; t.anisotropy = anisotropy; return t;
}
