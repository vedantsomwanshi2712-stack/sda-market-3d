/** An areca palm in a pot, the plant that stands outside half the shops in SDA. Grown in code. */
import { Vector3 } from 'three';
import { Kit, type P3 } from './kit';
import { rng } from '../core/geom';

/** `light` grows a quarter of the triangles, for the many small pots on terraces and rooms seen through glass. */
export function palm(potted = true, seed = 3, light = false, /** For beyond about 20 m: half the leaflets, wider. */ far = false, /** Where the stems start; 0 stands them on the soil. */ rise = 0.32): Kit {
  const N = light ? 16 : 21; if (far) light = true;
  const k = new Kit(), r = rng(seed), greens = ['#3f6a28', '#4c7a2e', '#5f8a35', '#355d24'];
  if (potted) { k.turned('plaster', 0, 0, 0, [[0.13, 0], [0.15, 0.02], [0.2, 0.3], [0.225, 0.31], [0.225, 0.36], [0.2, 0.36], [0.19, 0.31]], { tint: '#a8552f', round: 24, grime: [0.7, 0.3] }); k.turned('concrete', 0, 0.31, 0, [[0.195, 0], [0, 0.012]], { tint: '#6a5038', round: 16 }); }
  for (let i = 0; i < N; i++) {
    const a = i * 2.4 + r() * 0.5, lean = 0.12 + (i / N) * 0.62 + r() * 0.12, len = 1.15 + r() * 0.4, bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05;
    // The stem climbs, then arches over under its own weight.
    const spine = (t: number): P3 => { const out = lean * len * (0.35 * t + 0.65 * t * t), y = rise + len * (1.25 * t - (0.18 + lean * 0.62) * t * t); return [bx + Math.cos(a) * out, y, bz + Math.sin(a) * out]; };
    k.tube('paint', Array.from({ length: far ? 6 : 9 }, (_, j) => spine(j / (far ? 5 : 8))), 0.0065, { tint: '#74853a', round: light ? 3 : 5 });
    const n = far ? 7 : light ? 12 : 15;
    for (let j = 0; j < n; j++) for (const side of [-1, 1]) {
      const t = 0.36 + (0.64 * (j + r() * 0.4)) / n, p = new Vector3(...spine(t)), f = new Vector3(...spine(Math.min(1, t + 0.02))).sub(p).normalize(), across = new Vector3().crossVectors(f, new Vector3(0, 1, 0)).normalize().multiplyScalar(side), up = new Vector3().crossVectors(across, f).multiplyScalar(side).normalize(); if (up.y < 0) up.negate();
      const L = (0.46 - 0.24 * Math.abs((t - 0.5) * 1.7) ** 1.6) * (0.85 + r() * 0.3), w = far ? 0.034 : light ? 0.021 : 0.016, droop = 0.7 + r() * 0.7, dir = across.clone().multiplyScalar(0.82).addScaledVector(f, 0.5 + t * 0.5).addScaledVector(up, 0.32).normalize(), wide = new Vector3().crossVectors(dir, up).normalize();
      k.sheet('leaf', far ? 1 : light ? 4 : 5, light ? 1 : 2, (u, v) => { const q = p.clone().addScaledVector(dir, L * u); q.y -= droop * L * u * u; const ww = w * (far ? 0.9 - u * 0.75 : Math.sin(Math.min(1, 0.18 + u * 1.1) * Math.PI) ** 0.7), s = (v - 0.5) * 2; q.addScaledVector(wide, ww * s).addScaledVector(up, 0.006 * Math.abs(s) * (1 - u)); return [q.x, q.y, q.z]; }, { tint: greens[Math.floor(r() * 4)] });
    }
  }
  return k;
}
