/** Ready-made pieces any shop can use. All sizes in metres, in the shop's own frame. */
import type { Kit, Look, P3 } from './kit';
import type { Area } from './print';

const GREENS = ['#5d8a34', '#6f9a3c', '#4c7a2d', '#86a849'];

/** An outdoor AC unit, 0.86 m wide: cream case, round wire guard over a dark fan. `badge` is a print for the maker's name. For rows of them use the prop called "aircon" instead: it costs far less. */
export function aircon(k: Kit, x: number, y: number, z: number, turn: number, o: { tint?: string; spin?: number; badge?: Area; plain?: boolean; /** Few corners, for upper floors. */ far?: boolean; /** Just the case and a dark round, for a long way off. */ box?: boolean } = {}) {
  if (o.box) { k.move(x, y, z, () => { const body: Look = { tint: o.tint ?? '#d9d2c4', bevel: 0, seg: 2, grime: [0.5, 0.35] }; k.box('paint', -0.43, 0.43, 0.03, 0.6, -0.16, 0.165, body); k.sheet('paint', 16, 1, (u, v) => { const a = -u * 6.2832; return [-0.13 + Math.cos(a) * 0.235 * v, 0.3 + Math.sin(a) * 0.235 * v, 0.17]; }, { tint: '#3d3a37' }); }, turn); return; }
  const far = o.far, W = far ? 9 : o.plain ? 14 : 30, ring = far ? 14 : 28;
  k.move(x, y, z, () => {
    const body: Look = { tint: o.tint ?? '#d9d2c4', bevel: far ? 0 : 0.012, seg: far ? 1 : 0.25, grime: [0.5, 0.35] }, R = 0.235, fx = -0.13, fy = 0.3, F = 0.165;
    k.box('paint', -0.43, 0.43, 0.03, 0.6, -0.16, F - 0.05, body); for (const s of [-1, 1]) k.box('paint', s * 0.3 - 0.05, s * 0.3 + 0.05, 0, 0.03, -0.17, 0.17, { tint: '#2b2826' });
    // The front is a plate with a round hole, so the fan sits inside.
    k.sheet('paint', far ? 24 : 40, far ? 1 : 2, (u, v) => { const a = u * 6.2832, c = Math.cos(a), s = Math.sin(a), ex = c > 0 ? (0.42 - fx) / Math.max(c, 1e-4) : (-0.42 - fx) / Math.min(c, -1e-4), ey = s > 0 ? (0.59 - fy) / Math.max(s, 1e-4) : (0.04 - fy) / Math.min(s, -1e-4), out = Math.min(ex, ey), q = R + (out - R) * v; return [fx + c * q, fy + s * q, F]; }, { ...body, flip: true });
    k.box('paint', -0.42, 0.42, 0.585, 0.6, -0.05, F + 0.002, body); k.box('paint', -0.42, 0.42, 0.03, 0.045, -0.05, F + 0.002, body); for (const s of [-1, 1]) k.box('paint', s * 0.424 - 0.007, s * 0.424 + 0.007, 0.03, 0.6, -0.05, F + 0.002, body);
    k.sheet('paint', far ? 16 : 40, 1, (u, v) => { const a = u * 6.2832; return [fx + Math.cos(a) * R, fy + Math.sin(a) * R, F - 0.045 * v]; }, { flip: true, tint: '#8d877b' }); k.sheet('paint', far ? 16 : 30, 1, (u, v) => { const a = -u * 6.2832; return [fx + Math.cos(a) * R * v, fy + Math.sin(a) * R * v, F - 0.044]; }, { tint: '#191817' });
    for (let b = 0; b < 3; b++) k.sheet('paint', far ? 2 : 6, far ? 1 : 4, (u, v) => { const a = b * 2.094 + (o.spin ?? 0) + (u - 0.5) * 1.35 * (0.55 + 0.45 * v), q = 0.04 + (R - 0.06) * v; return [fx + Math.cos(a) * q, fy + Math.sin(a) * q, F - 0.026 + (u - 0.5) * 0.03]; }, { both: true, tint: '#3a3836' });
    for (let i = 0; i < W; i++) { const a = (i / W) * 6.2832; k.tube('paint', (far ? [0, 1] : [0, 0.5, 1]).map((t): P3 => { const q = 0.05 + (R + 0.005 - 0.05) * t, b = a + t * 0.55; return [fx + Math.cos(b) * q, fy + Math.sin(b) * q, F + 0.018 - 0.012 * t]; }), 0.0018, { tint: '#7d786e', round: 3 }); }
    for (const q of far ? [0.15, R + 0.004] : [0.11, 0.17, R + 0.004]) k.tube('paint', Array.from({ length: ring + 1 }, (_, i): P3 => [fx + Math.cos((i / ring) * 6.2832) * q, fy + Math.sin((i / ring) * 6.2832) * q, F + 0.012]), 0.0022, { tint: '#8b867b', round: 3 }); k.sheet('paint', 16, 1, (u, v) => { const a = -u * 6.2832; return [fx + Math.cos(a) * 0.052 * v, fy + Math.sin(a) * 0.052 * v, F + 0.022]; }, { tint: '#d3ccbe' });
    if (o.badge) k.panel(o.badge, 0.19, 0.37, 0.4, 0.54, F + 0.0015);
  }, turn);
}

/** A round plant pot with a rim. `R` radius, `H` height, `belly` how far it swells. */
export const pot = (k: Kit, ground: number, x: number, z: number, R: number, H: number, tint: string, belly = 0, y = ground) => { k.turned('plaster', x, y + 0.004, z, [[R * 0.62, 0], [R * (0.82 + belly), H * 0.3], [R * (0.95 + belly), H * 0.62], [R * 0.98, H * 0.92], [R * 1.08, H * 0.93], [R * 1.08, H], [R * 0.94, H], [R * 0.9, H * 0.88]], { tint, round: 26, grime: [0.8, 0.15] }); k.turned('concrete', x, y + H * 0.9, z, [[R * 0.92, 0], [0, 0.012]], { tint: '#6a5540', round: 16 }); };
/** A ball of leaves on stems: `rx` wide, `ry` high, `n` leaves of `size`. */
export const bush = (k: Kit, x: number, y: number, z: number, rx: number, ry: number, n: number, size: number, tints = GREENS) => { k.leaves(n, size, tints, (e) => { const a = e() * 6.283, c = e() * 2 - 1, s = Math.sqrt(1 - c * c), q = 0.45 + 0.55 * e() ** 0.5, away: P3 = [Math.cos(a) * s, c, Math.sin(a) * s]; return { p: [x + away[0] * rx * q, y + away[1] * ry * q, z + away[2] * rx * q], away }; }); for (let i = 0; i < 5; i++) { const a = i * 1.3; k.tube('paint', [[x, y - ry - 0.12, z], [x + Math.cos(a) * rx * 0.3, y - ry * 0.3, z + Math.sin(a) * rx * 0.3], [x + Math.cos(a) * rx * 0.6, y + ry * 0.5, z + Math.sin(a) * rx * 0.6]], 0.007, { tint: '#6b5a40', round: 5 }); } };

/** A cloth awning from `a` to `b`, fixed at height `top`, with a scalloped skirt. Colours only; print a `skirt` area for lettering. */
export function awning(k: Kit, a: number, b: number, top: number, o: { tint: string; reach?: number; drop?: number; skirt?: number; z?: number; stripes?: string; print?: Area }) {
  const { reach = 1.05, drop = 0.24, skirt = 0.22, z = 0.2, tint } = o, len = b - a, n = Math.max(6, Math.round(len * 5)), m = Math.max(12, Math.round(len * 16));
  const cloth = (u: number, v: number, lift: number): P3 => [a + len * u, top - drop * v - 0.018 * Math.sin(v * Math.PI) * (1 + 0.6 * Math.sin(u * len * 4.7)) + lift, z + reach * v];
  const bands = o.stripes ? Math.max(1, Math.round(len / 0.24)) : 1;
  for (let i = 0; i < bands; i++) { const c = o.stripes && i % 2 ? o.stripes : tint, q = Math.max(1, Math.round(n / bands)); for (const [lift, flip] of [[0.004, true], [-0.004, false]] as const) k.sheet('fabric', q, 5, (u, v) => cloth((i + u) / bands, v, lift), { tint: c, flip, grime: [0.7, 0.4], uv: (u, v) => [(len * (i + u)) / bands, reach * v] }); }
  const hem = (u: number, v: number): P3 => { const x = a + len * u; return [x, top - drop - skirt * (1 - v) + 0.022 * Math.abs(Math.sin(x * 13)) * (1 - v), z + reach + (0.02 * Math.sin(x * 4.1) + 0.03) * (1 - v)]; };
  if (o.print) { const p = o.print; k.sheet('print', m, 2, hem, { grime: [0.4, 0.1], uv: (u, v) => [p[0] + p[2] * u, p[1] + p[3] * v] }); } else k.sheet('fabric', m, 2, hem, { tint, grime: [0.4, 0.1] });
  k.sheet('fabric', m, 2, (u, v) => { const p = hem(u, v); p[2] -= 0.004; return p; }, { tint, flip: true });
  k.tube('paint', [[a, top - drop, z + reach], [b, top - drop, z + reach]], 0.018, { tint: '#c9c9c4' }); for (const x of [a + 0.05, b - 0.05]) k.tube('paint', [[x, top - 0.02, z + 0.02], [x, top - drop, z + reach]], 0.014, { tint: '#9b9b96' });
}

/** An iron rack for a row of AC units, from `a` to `b`, standing `out` from the wall at height `y`. */
export function rack(k: Kit, a: number, b: number, y: number, out = 0.65, z = 0) {
  const iron: Look = { tint: '#2b2826' }; for (const d of [0.12, out - 0.04]) k.box('metal', a, b, y - 0.04, y, z + d, z + d + 0.04, iron);
  for (let i = 0, n = Math.max(1, Math.round((b - a) / 1.2)); i <= n; i++) { const x = a + ((b - a - 0.035) * i) / n; k.box('metal', x, x + 0.035, y - 0.04, y, z, z + out, iron); k.tube('metal', [[x + 0.02, y - 0.36, z + 0.02], [x + 0.02, y - 0.03, z + out - 0.04]], 0.016, iron); }
}

/** A small cafe table with two cane-backed chairs, light enough to fill a room behind glass. Stands on y = 0. */
export function cafeSet(k: Kit) {
  const wood = { tint: '#8a5f3c', bevel: 0, seg: 2 }, dark = { tint: '#2a2523', round: 5 };
  k.turned('veneer', 0, 0.71, 0, [[0.33, 0], [0.335, 0.03], [0, 0.03]], { tint: '#9a6d45', round: 20 }); k.turned('metal', 0, 0, 0, [[0.21, 0], [0.19, 0.02], [0.03, 0.04], [0.03, 0.71]], { tint: '#2a2523', round: 10 }); k.turned('paint', 0.1, 0.74, 0.05, [[0.03, 0], [0.04, 0.08], [0, 0.07]], { tint: '#efe9dc', round: 8 });
  for (const s of [-1, 1]) k.move(s * 0.62, 0, 0.02 * s, () => {
    for (const x of [-0.18, 0.18]) { k.tube('metal', [[x, 0, 0.19], [x, 0.44, 0.17]], 0.012, dark); k.tube('metal', [[x, 0, -0.22], [x, 0.45, -0.17], [x, 0.84, -0.23]], 0.012, dark); }
    k.box('veneer', -0.2, 0.2, 0.43, 0.46, -0.19, 0.2, wood); for (const y of [0.6, 0.69, 0.78]) k.box('veneer', -0.19, 0.19, y, y + 0.05, -0.225, -0.205, wood);
  }, -s * Math.PI / 2);
}
