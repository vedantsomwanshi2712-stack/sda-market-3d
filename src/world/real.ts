/** Pieces that only the real layout uses: shop fronts, parked cars and plain shapes. */
import type { Layout } from '../core/layout';
import type { Material, Prism } from './build';
import { orientedRect } from '../core/geom';
import { SIZE, type VehicleKind } from '../life/traffic';

export const REAL_COLOURS = {
  white: '#e9e6df', black: '#24262a', gateCream: '#e3d3c6', gateBlue: '#24628f', kerbYellow: '#d9a51f', kerbBlack: '#2f2e2c', kerbWhite: '#dedbd2',
  hoop: '#23292b', railGreen: '#1d4a3c', shutter: '#9a9a94', maroonTile: '#6b4543', redFin: '#b5343f', soffit: '#d8d2c6', aluminium: '#b9bcbd', shade: '#2b2723', terracotta: '#a34e33', awning: '#8b9391',
};
export type RealMaterial = keyof typeof REAL_COLOURS | 'stone' | 'granite';

export function buildReal(layout: Layout, prisms: Prism[], done: Set<string>) {
  const box = (x: number, z: number, along: number, across: number, heading: number, y0: number, y1: number, mat: Material, solid = true, hidden = false) =>
    prisms.push({ poly: orientedRect(x, z, along, across, heading), y0, y1, mat, solid, hidden });

  for (const s of layout.solids ?? []) box(s.at[0], s.at[1], s.size[0], s.size[1], s.heading, s.y0, s.y1, s.mat as Material, !s.ghost);

  for (const f of layout.fronts ?? []) {
    if (done.has(f.id)) continue; // a detailed shop stands here
    const { a, b } = f, len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    const h = (Math.atan2(dx, -dz) * 180) / Math.PI;
    /** u runs left to right, v is metres out towards the street. The wall is at v = -depth. */
    const put = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, mat: Material, solid = false) => {
      const u = (u0 + u1) / 2, v = (v0 + v1) / 2, g = f.floor ?? 0, up = (y: number) => (y > 2.3 || !g ? y : g + y * (1 - g / 2.6)); box(a[0] + dx * u - dz * v, a[1] + dz * u + dx * v, u1 - u0, v1 - v0, h, up(y0), up(y1), mat, solid);
    };
    const w = -f.depth;
    if (f.sign && f.depth > 0.3 && f.kind !== 'door') {
      put(0, len, w, 0, f.sign.y0 - 0.02, f.sign.y1 - 0.05, 'soffit');
      if (f.depth > 1.5) for (let k = 0, n = Math.max(1, Math.round(len / 3.6)); k <= n; k++) { const u = 0.2 + ((len - 0.4) * k) / n; put(u - 0.2, u + 0.2, -0.45, -0.05, 0, f.sign.y0, 'soffit', true); }
    }
    if (f.kind === 'blank') continue;
    if (f.kind === 'shutter') {
      put(0.08, len - 0.08, w, w + 0.06, 0.02, 2.75, 'shutter');
      for (let y = 0.2; y < 2.7; y += 0.16) put(0.1, len - 0.1, w + 0.06, w + 0.075, y, y + 0.03, 'aluminium');
      continue;
    }
    if (f.kind === 'door') { put(0, len, w, w + 0.07, 0, 2.35, 'frame'); put(0.1, len - 0.1, w + 0.05, w + 0.1, 0.04, 2.22, 'shade'); continue; }
    const top = Math.min(2.9, (f.sign?.y0 ?? 3) - 0.1), n = Math.max(1, Math.round(len / 1.6)), door = Math.min(n - 1, Math.floor(n / 2));
    put(0.02, len - 0.02, w, w + 0.05, 0.02, top, 'shade');
    for (let k = 0; k < n; k++) { const u0 = 0.06 + ((len - 0.12) * k) / n, u1 = 0.06 + ((len - 0.12) * (k + 1)) / n; put(u0 + 0.04, u1 - 0.04, w + 0.03, w + 0.08, k === door ? 0.05 : 0.3, top - 0.08, 'glass'); }
    for (let k = 0; k <= n; k++) { const u = 0.06 + ((len - 0.12) * k) / n; put(u - 0.035, u + 0.035, w, w + 0.12, 0, top, 'aluminium'); }
    put(0.02, len - 0.02, w, w + 0.12, top - 0.08, top, 'aluminium');
    for (let k = 0; k < n; k++) if (k !== door) { const u0 = 0.06 + ((len - 0.12) * k) / n, u1 = 0.06 + ((len - 0.12) * (k + 1)) / n; put(u0, u1, w, w + 0.12, 0, 0.3, 'granite'); }
    { const u = 0.06 + ((len - 0.12) * (door + 0.85)) / n; put(u - 0.015, u + 0.015, w + 0.08, w + 0.15, 0.85, 1.35, 'white'); }
  }

  for (const p of layout.parked ?? []) { const [l, t, w] = SIZE[p.kind as VehicleKind]; box(p.at[0], p.at[1], l, w, p.heading, p.at[2] ?? 0, (p.at[2] ?? 0) + t, 'metal', true, true); }
}
