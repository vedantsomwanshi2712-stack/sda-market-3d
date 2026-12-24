/** Garden and pot plants seen around SDA, and the pots they stand in. Sizes are for a scale of 1. */
import { Color, Vector3 } from 'three';
import { rng } from '../core/geom';
import { BARK, Buf, CELL, PLAINLY, blade, onSheet, tube, twig, v3, LEAF, type Leaf } from './mesh';

const TAU = Math.PI * 2, UP = v3(0, 1, 0), white = new Color('#ffffff');
const colour = (h: string) => new Color(h);

/** A shape turned about the upright axis, from [radius, height] pairs. */
function turned(b: Buf, profile: [number, number][], round: number, c: Color, shade = (h: number) => (h < 0.06 ? 0.7 : 1)) {
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, h0] = profile[k], [r1, h1] = profile[k + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1; let last: number[] = [];
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * TAU, x = Math.cos(a), z = Math.sin(a), n = v3((x * (h1 - h0)) / l, (r0 - r1) / l, (z * (h1 - h0)) / l), ids = [b.vert(v3(x * r0, h0, z * r0), n, 0, 0, c, shade(h0), PLAINLY), b.vert(v3(x * r1, h1, z * r1), n, 0, 0, c, shade(h1), PLAINLY)];
      if (i) b.quad(last[0], last[1], ids[1], ids[0]); last = ids;
    }
  }
}
export type Pot = 'terracotta' | 'white' | 'black' | 'none';
/** Returns the height of the soil. */
function pot(b: Buf, kind: Pot, fine: boolean): number {
  const n = fine ? 28 : 10; if (kind === 'none') return 0;
  if (kind === 'terracotta') { turned(b, fine ? [[0.17, 0], [0.185, 0.02], [0.255, 0.3], [0.268, 0.335], [0.292, 0.34], [0.3, 0.355], [0.3, 0.42], [0.29, 0.43], [0.265, 0.43], [0.255, 0.37]] : [[0.18, 0], [0.265, 0.33], [0.3, 0.35], [0.3, 0.43], [0.255, 0.42]], n, colour('#98583f')); turned(b, [[0.257, 0.372], [0.0001, 0.39]], n, colour('#4a3a2b')); return 0.38; }
  if (kind === 'white') { turned(b, [[0.13, 0], [0.15, 0.02], [0.235, 0.6], [0.24, 0.64], [0.215, 0.64], [0.205, 0.58]], n, colour('#c9c5b8')); turned(b, [[0.206, 0.585], [0.0001, 0.6]], n, colour('#4a3a2b')); return 0.59; }
  turned(b, [[0.12, 0], [0.165, 0.24], [0.175, 0.25], [0.175, 0.28], [0.155, 0.28], [0.15, 0.24]], n, colour('#26282a')); turned(b, [[0.151, 0.245], [0.0001, 0.255]], n, colour('#4a3a2b')); return 0.25;
}
function plate(b: Buf, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Color) {
  const P = (x: number, y: number, z: number) => v3(x, y, z), f = (q: Vector3[], n: Vector3) => { const i = q.map((p) => b.vert(p, n, 0, 0, c, p.y < 0.06 ? 0.75 : 1, PLAINLY)); b.quad(i[0], i[1], i[2], i[3]); };
  f([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], v3(0, 0, 1)); f([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], v3(0, 0, -1)); f([P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], v3(1, 0, 0)); f([P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], v3(-1, 0, 0)); f([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], UP);
}

type Rnd = () => number;
/** Fronds that rise together and arch over under their own weight. */
function fronds(b: Buf, r: Rnd, y: number, count: number, len: number, wide: number, open: [number, number], fine: boolean, base = v3()) {
  const greens = ['#ffffff', '#f1ffd6', '#dcebc2', '#ffedb0'].map(colour);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + r() * 0.6, q = i / count, lean = open[0] + (open[1] - open[0]) * q + r() * 0.12, L = len * (0.82 + 0.3 * r()) * (1 - 0.18 * q), bx = Math.cos(a), bz = Math.sin(a), rise = 1.12 - lean * 0.35, sag = 0.2 + lean * 0.62;
    const spine = (t: number) => { const out = lean * L * (0.4 * t + 0.55 * t * t); return v3(base.x + bx * (0.04 + out), base.y + y + L * (rise * t - sag * t * t), base.z + bz * (0.04 + out)); };
    blade(b, CELL.palm[0], spine, wide * (0.9 + 0.2 * r()), 0.32 + 0.2 * r(), fine ? 8 : 3, greens[q > 0.85 && r() < 0.4 ? 3 : Math.floor(r() * 3)], { flex: 0.5, twist: (r() - 0.5) * 0.7, shade: 0.72 + 0.28 * (1 - q) + 0.1 * r() });
  }
}
/** Loose ball of twigs, for clipped heads and bushes. */
function ball(b: Buf, r: Rnd, c: Vector3, rx: number, ry: number, n: number, size: number, leaf: Leaf, tint: string[], fine: boolean) {
  const cells = CELL[leaf] as number[][], cs = tint.map(colour), every = fine ? 1 : 4, grown = fine ? 1 : 1.9;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, h = r() * 1.8 - 0.8, q = Math.sqrt(Math.max(0, 1 - h * h)), d = 0.3 + 0.7 * Math.sqrt(r()), out = v3(Math.cos(a) * q, h, Math.sin(a) * q), at = c.clone().add(v3(out.x * rx * d, out.y * ry * d, out.z * rx * d)), dir = out.clone().multiplyScalar(0.8).add(v3((r() - 0.5) * 1.5, (r() - 0.2) * 1.1, (r() - 0.5) * 1.5)).normalize(), face = v3(r() - 0.5, r(), r() - 0.5).normalize(), s = size * (0.7 + 0.6 * r()), cell = cells[Math.floor(r() * cells.length)], col = cs[Math.floor(r() * cs.length)], shade = (0.42 + 0.58 * d * d) * (0.75 + 0.3 * (h + 0.8) / 1.8) * (0.9 + 0.2 * r());
    if (i % every === 0) twig(b, cell, at.addScaledVector(dir, -s * grown * 0.4), dir, face, s * grown, out.add(v3(0, 0.3, 0)).normalize(), col, shade, 0.25, false);
  }
}
/** Rosette of long leaves. */
function rosette(b: Buf, r: Rnd, at: Vector3, leaf: Leaf, count: number, len: number, wide: number, open: [number, number], fine: boolean, fold = 0.5, tint = ['#ffffff', '#e6f0d0'], sag = 0.7) {
  const cell = CELL[leaf][0], cs = tint.map(colour);
  for (let i = 0; i < count; i++) {
    const q = i / count, a = i * 2.399 + r() * 0.4, lean = open[0] + (open[1] - open[0]) * q + (r() - 0.5) * 0.15, L = len * (0.75 + 0.4 * r()), x = Math.cos(a), z = Math.sin(a), drop = sag * (0.3 + lean * 0.6);
    blade(b, cell, (t) => v3(at.x + x * (0.02 + L * Math.sin(lean) * t), at.y + L * (Math.cos(lean) * t - drop * t * t * 0.8), at.z + z * (0.02 + L * Math.sin(lean) * t)), wide * (0.85 + 0.3 * r()), fold, fine ? 5 : 2, cs[Math.floor(r() * cs.length)], { flex: 0.12, shade: 0.7 + 0.35 * (1 - q) });
  }
}

export interface PlantLook { pot?: Pot; seed?: number }
const MAKE: Record<string, (b: Buf, r: Rnd, y: number, fine: boolean) => void> = {
  /** Bushy young areca, the plant in most pots here. About 1.7 m tall. */
  palm: (b, r, y, fine) => { fronds(b, r, y, fine ? 26 : 16, 1.4, 0.55, [0.06, 0.8], fine); for (let i = 0; i < 6; i++) { const a = i * 1.1; tube(b, [v3(Math.cos(a) * 0.06, y - 0.02, Math.sin(a) * 0.06), v3(Math.cos(a) * 0.1, y + 0.45, Math.sin(a) * 0.1)], [0.013, 0.008], 5, colour('#9a9a4a'), PLAINLY); } },
  /** Grown areca clump in the ground, ringed stems and fronds up to 4 m. */
  palmTall: (b, r, y, fine) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r(), out = 0.12 + r() * 0.16, H = 1.3 + r() * 1.5, lean = 0.1 + r() * 0.13, P = (t: number) => v3(Math.cos(a) * (out + lean * H * t * t), y + H * t, Math.sin(a) * (out + lean * H * t * t)), n = fine ? 9 : 2, pts = Array.from({ length: n + 1 }, (_, k) => P(k / n));
      tube(b, pts, pts.map((_, k) => 0.035 - 0.008 * (k / n) + (k % 2 ? 0.002 : 0)), fine ? 8 : 4, colour('#a9a27a'), PLAINLY, { shade: (h) => 0.72 + 0.28 * Math.abs(Math.sin(h * 26)) }); tube(b, [P(1), P(1).add(v3(0, 0.42, 0))], [0.036, 0.018], fine ? 8 : 4, colour('#8fa24c'), PLAINLY);
      fronds(b, r, 0, fine ? 8 : 6, 1.55, 0.72, [0.14, 1.05], fine, P(1).add(v3(0, 0.3, 0)));
    }
  },
  /** Weeping fig clipped into a ball on bare, twisted stems. */
  topiary: (b, r, y, fine) => {
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; tube(b, Array.from({ length: 7 }, (_, k) => v3(Math.cos(a + k * 0.7) * (0.028 + k * 0.003), y + k * 0.085, Math.sin(a + k * 0.7) * (0.028 + k * 0.003))), Array(7).fill(0.013), fine ? 6 : 3, colour('#8b7a66'), BARK); }
    ball(b, r, v3(0, y + 0.78, 0), 0.3, 0.36, 210, 0.27, 'small', ['#ffffff', '#e2efcf', '#f6ffd6'], fine);
  },
  /** Bigger, looser potted fig. */
  ficus: (b, r, y, fine) => { for (let i = 0; i < 3; i++) { const a = i * 2.1; tube(b, [v3(Math.cos(a) * 0.02, y, Math.sin(a) * 0.02), v3(Math.cos(a) * 0.07, y + 0.5, Math.sin(a) * 0.07), v3(Math.cos(a) * 0.2, y + 1.1, Math.sin(a) * 0.2)], [0.02, 0.016, 0.007], 5, colour('#85766a'), BARK); } ball(b, r, v3(0, y + 1.0, 0), 0.42, 0.68, 260, 0.36, 'small', ['#ffffff', '#dbe9c6'], fine); },
  dieffenbachia: (b, r, y, fine) => { tube(b, [v3(0, y, 0), v3(0.02, y + 0.35, 0)], [0.025, 0.02], 6, colour('#7f9350'), PLAINLY); rosette(b, r, v3(0.02, y + 0.12, 0), 'dieffen', 11, 0.62, 0.27, [0.15, 1.0], fine, 0.3); },
  /** Dark strap leaves on a cane, in the garden beds. */
  dracaena: (b, r, y, fine) => { for (let i = 0; i < 3; i++) { const a = i * 2.2 + r(), H = 0.45 + i * 0.36, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12; tube(b, [v3(x * 0.4, y, z * 0.4), v3(x, y + H, z)], [0.02, 0.016], 5, colour('#8a7c64'), BARK); rosette(b, r, v3(x, y + H - 0.12, z), 'strap', 15, 0.66, 0.105, [0.08, 1.35], fine); } },
  cordyline: (b, r, y, fine) => { for (let i = 0; i < 3; i++) { const a = i * 2.2 + r(), H = 0.3 + i * 0.26, x = Math.cos(a) * 0.1, z = Math.sin(a) * 0.1; tube(b, [v3(x * 0.4, y, z * 0.4), v3(x, y + H, z)], [0.016, 0.013], 5, colour('#8a7c64'), BARK); rosette(b, r, v3(x, y + H - 0.1, z), 'wine', 12, 0.5, 0.11, [0.08, 1.2], fine); } },
  /** Strappy clump of lilies, by the campus gate. */
  lily: (b, r, y, fine) => { for (let i = 0; i < 4; i++) rosette(b, r, v3((r() - 0.5) * 0.5, y, (r() - 0.5) * 0.5), i % 2 ? 'lime' : 'strap', 14, 0.72, 0.062, [0.08, 0.95], fine, 0.35, ['#ffffff', '#dff0b8'], 1.0); },
  banana: (b, r, y, fine) => { tube(b, [v3(0, y, 0), v3(0.03, y + 0.6, 0), v3(0.05, y + 1.2, 0.02)], [0.075, 0.06, 0.035], fine ? 10 : 5, colour('#8f9a55'), PLAINLY); rosette(b, r, v3(0.05, y + 0.75, 0.02), 'banana', 8, 1.75, 0.46, [0.12, 0.95], fine, 0.28, ['#ffffff', '#eef7cf'], 0.75); },
  bush: (b, r, y, fine) => ball(b, r, v3(0, y + 0.5, 0), 0.62, 0.62, 240, 0.42, 'small', ['#ffffff', '#cfe0b8', '#e8f3cc'], fine),
  bigleaf: (b, r, y, fine) => ball(b, r, v3(0, y + 0.75, 0), 0.6, 0.85, 190, 0.6, 'fig', ['#ffffff', '#d5e4be'], fine),
  croton: (b, r, y, fine) => ball(b, r, v3(0, y + 0.45, 0), 0.4, 0.5, 130, 0.42, 'croton', ['#ffffff', '#ffe9c0'], fine),
  /** One metre of clipped hedge, along x. */
  hedge: (b, r, y, fine) => { for (const x of [-0.33, 0, 0.33]) ball(b, r, v3(x, y + 0.42, 0), 0.32, 0.45, 90, 0.27, 'small', ['#ffffff', '#cddfb2'], fine); },
  /** Twelve metres of distant trees, so no bare horizon shows. Never stand it nearer than about 20 m. */
  treeline: (b, r) => {
    const cells = [...CELL.neem, ...CELL.fig, ...CELL.neem], cs = ['#8c9c78', '#a3b088', '#7b8c6a', '#b0b78e'].map(colour);
    for (let i = 0; i < 120; i++) {
      const x = (r() - 0.5) * 12, top = 7.2 + 1.5 * Math.sin(x * 0.9 + 1) + 0.9 * Math.sin(x * 2.3), h = r() ** 0.8, y = -0.4 + h * top, s = 2.3 + r() * 1.3, a = r() * TAU, dir = v3(Math.cos(a) * 0.8, 0.25 + r() * 0.8, Math.sin(a) * 0.35).normalize();
      twig(b, cells[Math.floor(r() * cells.length)], v3(x, y, (r() - 0.5) * 2.4 * (1.1 - h * 0.5)), dir, v3(r() - 0.5, 0.35, r() < 0.5 ? 1 : -1).normalize(), s, v3((r() - 0.5) * 0.7, 0.55, r() - 0.5).normalize(), cs[Math.floor(r() * cs.length)], (0.4 + 0.6 * h) * (0.8 + 0.35 * r()), 0.15, false);
    }
  },
  tuft: (b, r, y) => { const cell = CELL.tuft[0]; for (let i = 0; i < 4; i++) { const a = i * 0.8 + r() * 0.4, d = v3(Math.cos(a), 0, Math.sin(a)), s = 0.34 + r() * 0.12; const id = ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([k, t]) => b.vert(d.clone().multiplyScalar(k * s).add(v3(0, y + t * s, 0)), UP, ...onSheet(cell, k * 0.5 + 0.5, t), white, 0.6 + 0.4 * t, LEAF, 0, 0, t * 0.12)); b.quad(id[0], id[1], id[2], id[3]); } },
  /** Long terracotta trough with a row of low plants, as along Barista's walkway. About 0.9 m. */
  trough: (b, r, _y, fine) => { const c = colour('#935540'); plate(b, -0.45, 0.45, 0, 0.27, -0.13, 0.13, c); plate(b, -0.47, 0.47, 0.27, 0.32, -0.15, 0.15, c); plate(b, -0.42, 0.42, 0.29, 0.325, -0.11, 0.11, colour('#4a3a2b')); for (let i = 0; i < 4; i++) { const at = v3(-0.32 + i * 0.21, 0.32, (r() - 0.5) * 0.06); if (i % 2) ball(b, r, at.add(v3(0, 0.15, 0)), 0.13, 0.17, 30, 0.2, 'small', ['#ffffff', '#dfeec4'], fine); else rosette(b, r, at, 'lime', 9, 0.3, 0.045, [0.1, 1.1], fine); } },
  /** Dry leaves blown together over about two metres, thick in the middle. Each is a small folded leaf, so nothing see-through is drawn. */
  fallen: (b, r, _y, fine) => {
    const cs = ['#75593a', '#5e452c', '#8a7040', '#4d3b28', '#6b6638', '#7d5236', '#93794c'].map(colour);
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU, d = 1.25 * r() ** 0.75, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.75, t = r() * TAU, l = 0.028 + r() * 0.034, w = l * (0.32 + r() * 0.2), up = 0.006 + r() * 0.016, c = cs[Math.floor(r() * cs.length)], q = 0.75 + r() * 0.5; if (!fine && i % 3) continue; const g = fine ? 1 : 1.7;
      const P = (u: number, v: number, y: number) => v3(x + (Math.cos(t) * u - Math.sin(t) * v) * g, 0.004 + y, z + (Math.sin(t) * u + Math.cos(t) * v) * g), n = v3((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize(), V = (u: number, k: number, y: number, s: number) => b.vert(P(u, k, y), n, 0, 0, c, q * s, PLAINLY), tip = V(l, 0, up * r(), 1), end = V(-l, 0, up * r(), 0.85); for (const k of [1, -1]) { const f = V(l * 0.35, w * k, up, 1 + k * 0.1), h = V(-l * 0.55, w * 0.85 * k, up * 0.8, 0.95 + k * 0.1); if (k > 0) b.idx.push(tip, end, f, end, h, f); else b.idx.push(tip, f, end, end, f, h); }
    }
  },
  none: () => {},
};
export type PlantName = keyof typeof MAKE;
export const PLANTS = Object.keys(MAKE);

export function plantMesh(name: string, potKind: Pot, seed: number, detail: 0 | 1): Buf {
  const make = MAKE[name]; if (!make) throw new Error(`No plant called ${name}. Try: ${PLANTS.join(', ')}`);
  const b = new Buf(), fine = detail === 0; make(b, rng(seed * 31 + 7), pot(b, potKind, fine), fine); return b;
}
