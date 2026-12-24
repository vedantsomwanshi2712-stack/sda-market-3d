/**
 * The inside of Helter Skelter: stairs, bar and dining room. Follows photographs where they show it; the rest is a guess.
 * Same frame as plan.ts, with y = 0 on the restaurant floor. Fetched only when you come near the door.
 */
import { Matrix4 } from 'three';
import { rng } from '../core/geom';
import { Kit, type Look, type P3 } from '../market/kit';
import { gothic } from '../market/lettering';
import type { Area } from '../market/print';
import type { Lamp, Shop } from '../market/shop';
import { BAR, BENCH, CHAIRS, F, FOOT, RISER, ROOM, STOOLS, TABLES, type Seat, type Table } from './plan';
import { FLAGS, P } from './prints';

/** The tinsel, stars and fairy lights from Christmas. */
const FESTIVE = true;

const DARK = '#957f75', WALNUT = '#ba9d92', TEAK = '#bb937a', MAROON = '#7c2f3c', CREAM = '#efe4cb', BLACK = '#17161a', WARM: P3 = [1, 0.72, 0.42], WHITE: P3 = [1, 0.96, 0.9], GOLD: P3 = [1, 0.7, 0.24], ICE: P3 = [0.72, 0.88, 1];
const { x0: X0, x1: X1, z0: Z0, z1: Z1, ceiling: TOP } = ROOM, Q = Math.PI / 2;
/** The band with the lit music lines. */
const BAND = [1.02, 1.42] as const;

export function helter(): Shop {
  const k = new Kit(), r = rng(41), lamps: Lamp[] = [], pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const lamp = (at: P3, colour: P3, power: number, down = false) => { lamps.push({ at, colour, power, down }); };
  /** Flat work on a wall, as you face it: across, up, and out from the wall. */
  const west = (make: () => void) => k.move(X1, 0, 0, make, -Q), east = (x: number, make: () => void) => k.move(x, 0, 0, make, Q), south = (make: () => void) => k.move(0, 0, Z0, make), north = (z: number, make: () => void) => k.move(0, 0, z, make, Math.PI);
  const sheet = (s: Parameters<Kit['sheet']>[0], a0: number, a1: number, y0: number, y1: number, z: number, o: Look & { cell?: number } = {}) => { const c = o.cell ?? 0.3; k.sheet(s, Math.max(1, Math.ceil((a1 - a0) / c)), Math.max(1, Math.ceil((y1 - y0) / c)), (u, v) => [a0 + (a1 - a0) * u, y0 + (y1 - y0) * v, z], { ...o, uv: (u, v) => (o.turn ? [y0 + (y1 - y0) * v, a0 + (a1 - a0) * u] : [a0 + (a1 - a0) * u, y0 + (y1 - y0) * v]) }); };
  const flat = (s: Parameters<Kit['sheet']>[0], x0: number, x1: number, z0: number, z1: number, y: number, up: boolean, o: Look & { cell?: number } = {}) => { const c = o.cell ?? 0.3; k.sheet(s, Math.max(1, Math.ceil((x1 - x0) / c)), Math.max(1, Math.ceil((z1 - z0) / c)), (u, v) => [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v], { ...o, flip: up, uv: (u, v) => (o.turn ? [z0 + (z1 - z0) * v, x0 + (x1 - x0) * u] : [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v]) }); };
  const picture = (a: Area, x0: number, x1: number, y0: number, y1: number, z: number, skin: 'print' | 'lit' = 'print', o: Look = {}) => k.sheet(skin, Math.max(1, Math.ceil((x1 - x0) / 0.4)), Math.max(1, Math.ceil((y1 - y0) / 0.4)), (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z], { ...o, uv: (u, v) => [a[0] + a[2] * u, a[1] + a[3] * v] });
  const box = (s: Parameters<Kit['box']>[0], a: number, b: number, c: number, d: number, e: number, g: number, o: Look = {}) => k.box(s, a, b, c, d, e, g, { bevel: 0, seg: 0.6, ...o });

  // ---------- floor ----------
  const patch = { tint: '#ffffff', cell: 0.3 };
  // Black behind everything laid in strips, so no daylight shows through the joints.
  flat('paint', ROOM.wall.x0, X1, -7, Z1, -0.012, true, { tint: '#0d0a09', cell: 2 }); flat('paint', X0, X1, Z0, -7, -0.012, true, { tint: '#0d0a09', cell: 2 });
  /** Dark boards laid along z, each a slightly different brown. */
  const boards = (x0: number, x1: number, z0: number, z1: number) => { const n = Math.max(1, Math.round((x1 - x0) / 0.15)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) flat('veneer', x0 + i * w, x0 + i * w + w - 0.003, z0, z1, 0, true, { tint: pick(['#8a7266', '#9a8175', '#7b665c', '#927a6f']), turn: true, cell: 0.4 }); flat('paint', x0, x1, z0, z1, -0.003, true, { tint: '#0d0a09', cell: 2 }); };
  // Dark boards round the edges with a path of patchwork tiles between the tables; grey stone where the bar opens.
  flat('planks', 1.6, 3.72, -5.3, Z1, 0, true, { tint: '#8a8a8a', cell: 0.6 }); flat('concrete', X0, 3.72, -7.3, -5.3, 0.001, true, { tint: '#c6cad4' }); flat('patch', 3.72, 5.3, -7.3, Z1, 0, true, patch); boards(5.3, X1, -7.3, Z1);
  boards(X0, 2.0, Z0, -7.3); boards(2.0, 3.72, -9.1, -7.3); flat('patch', 2.0, 3.72, -10.6, -9.1, 0, true, patch); flat('patch', 3.72, 5.3, -10.9, -7.3, 0, true, patch); boards(5.3, X1, Z0, -7.3); boards(2.0, 3.72, Z0, -10.6); boards(3.72, 5.3, Z0, -10.9);
  k.sheet('print', 2, 10, (u, v) => [2.04 + 1.04 * u, 0.012, -5.6 + 5.2 * v], { flip: true, uv: (u, v) => { const m = P('mat'); return [m[0] + m[2] * u, m[1] + m[3] * v]; } });

  // ---------- ceiling: black, with wooden slats hung below it ----------
  flat('plaster', 1.6, X1, Z0, Z1, TOP, false, { tint: '#1d1a19', cell: 1 }); flat('plaster', X0, 1.6, Z0, -7, TOP, false, { tint: '#1d1a19', cell: 1 });
  const slat = (x0: number, x1: number, z: number) => box('veneer', x0, x1, TOP - 0.2, TOP - 0.09, z - 0.02, z + 0.02, { tint: pick([DARK, '#a18a7f', '#837067']), seg: 0.45, skip: 'x-x+' });
  for (let z = Z0 + 0.12; z < ROOM.beam.z[0] - 0.05; z += 0.2) slat(X0, X1, z);
  for (let z = ROOM.beam.z[1] + 0.1; z < Z1; z += 0.2) { slat(ROOM.beam.x[1], X1, z); slat(1.98, ROOM.beam.x[0], z + 0.05); }
  for (const [x0, x1, z] of [[4.6, 6.2, -3.32], [4.4, 6.0, -8.72], [1.2, 2.8, -10.32], [4.4, 6.0, -11.72]]) { box('glow', x0, x1, TOP - 0.215, TOP - 0.195, z - 0.016, z + 0.016, { tint: '#fff3dd', gain: 2.2, seg: 2 }); for (let i = 0; i < 4; i++) lamp([x0 + (x1 - x0) * (i + 0.5) / 4, TOP - 0.25, z], WHITE, 0.42, true); }
  // Low beams, boarded in upright strips.
  const [bz0, bz1] = ROOM.beam.z, [bx0, bx1] = ROOM.beam.x, by = ROOM.beam.y, strip = (a: number, b: number, z: number) => { for (let x = a; x < b - 0.001; x += 0.11) box('veneer', x + 0.002, Math.min(b, x + 0.108), by, TOP, z - 0.012, z, { tint: pick([WALNUT, '#aa9084', '#c9ab9b', '#b19b92']), turn: true, seg: 0.3, skip: 'y+z-' }); };
  k.move(0, 0, bz0, () => strip(-X1, -X0, 0), Math.PI); k.move(0, 0, bz1, () => { strip(1.98, bx0, 0); strip(bx1, X1, 0); }); k.move(bx1, 0, 0, () => strip(-Z1, -bz1, 0), Q); k.move(bx0, 0, 0, () => strip(bz1, Z1, 0), -Q);
  flat('veneer', X0, X1, bz0, bz1, by, false, { tint: '#947c71', cell: 0.3 }); flat('veneer', bx0, bx1, bz1, Z1, by, false, { tint: '#947c71', cell: 0.3 });

  // ---------- the MUSIC wall and the wall by the corner ----------
  const bandOn = (a: number, b: number) => {
    // Three broken lines of light in a brown board, with notes sitting on them.
    box('veneer', a, b, BAND[0], BAND[1], 0, 0.035, { tint: '#9a7e70', seg: 0.3, bevel: 0.004 });
    for (const y of [1.12, 1.215, 1.31]) for (let x = a + 0.02; x < b - 0.1;) { const n = Math.min(b - 0.02 - x, 0.35 + r() * 0.75); box('glow', x, x + n, y - 0.005, y + 0.005, 0.034, 0.038, { tint: '#ffd25e', gain: 1.5, seg: 3, skip: 'z-' }); x += n + 0.05; }
  };
  const G: Look & { round: number } = { tint: '#ffe39a', gain: 2.1, round: 5 }, line = (p: [number, number][], w = 0.006) => k.tube('glow', p.map(([x, y]): P3 => [x, y, 0.041]), w, G), curl = (x: number, y: number, a: number, b: number, t0: number, t1: number, n = 14) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = t0 + ((t1 - t0) * i) / n; return [x + Math.cos(t) * a, y + Math.sin(t) * b]; }), head = (x: number, y: number) => k.sheet('glow', 14, 1, (u, v) => { const t = u * 6.2832, c = Math.cos(t) * 0.026 * v, s = Math.sin(t) * 0.018 * v; return [x + c * 0.94 - s * 0.34, y + c * 0.34 + s * 0.94, 0.042]; }, G);
  const NOTES: Record<string, (x: number, y: number) => void> = {
    ring: (x, y) => line(curl(x, y, 0.026, 0.02, 0, 6.2832), 0.008), eighth: (x, y) => { head(x, y); line([[x + 0.024, y], [x + 0.024, y + 0.17]]); line([[x + 0.024, y + 0.17], [x + 0.05, y + 0.13], [x + 0.062, y + 0.1], [x + 0.052, y + 0.06]]); },
    pair: (x, y) => { for (const d of [0, 0.09]) { head(x + d, y); line([[x + d + 0.024, y], [x + d + 0.024, y + 0.13]]); } line([[x + 0.024, y + 0.13], [x + 0.114, y + 0.13]], 0.01); },
    rest: (x, y) => { head(x - 0.03, y + 0.08); line([[x - 0.03, y + 0.07], [x, y + 0.065], [x + 0.03, y + 0.1], [x - 0.005, y - 0.05]]); line([[x - 0.02, y + 0.01], [x + 0.012, y + 0.012]]); },
    clef: (x, y) => line([[x - 0.02, y - 0.06], [x - 0.005, y - 0.078], [x + 0.014, y - 0.05], [x + 0.002, y + 0.06], [x - 0.012, y + 0.15], [x + 0.008, y + 0.2], [x + 0.022, y + 0.16], [x - 0.01, y + 0.1], [x - 0.042, y + 0.05], [x - 0.03, y + 0.005], [x + 0.008, y - 0.005], [x + 0.036, y + 0.025], [x + 0.022, y + 0.06], [x - 0.006, y + 0.056], [x - 0.014, y + 0.03]], 0.0065),
  };
  /** The board has lines of words cut into it. They are song words, so here they are only short dark marks. */
  const words = (a: number, b: number) => { for (const y of [1.385, 1.055]) for (let x = a + 0.3; x < b - 0.5; x += 0.9 + r() * 1.1) for (let q = x, n = 4 + Math.floor(r() * 5); n > 0; n--) { const w = 0.02 + r() * 0.055; box('paint', q, Math.min(b, q + w), y, y + 0.014 + r() * 0.008, 0.034, 0.0362, { tint: '#2a1e18', skip: 'z-', seg: 1 }); q += w + 0.018; } };
  const notes = (list: [string, number, number][]) => { for (const [n, x, y] of list) NOTES[n](x, y); };
  /** A small black spotlight between two slats, shining down the wall. */
  const spots: number[][] = [];
  west(() => {
    // Here x runs north: from Z0 at the corner to Z1 at the windows.
    sheet('plaster', Z0, Z1, 0, BAND[0], 0, { tint: CREAM }); sheet('paint', Z0, Z1, BAND[1], TOP, 0, { tint: '#fbf1da', cell: 0.09 });
    bandOn(Z0, Z1); words(Z0, Z1);
    notes([['pair', -12.95, 1.14], ['ring', -12.72, 1.35], ['ring', -12.2, 1.27], ['rest', -11.7, 1.17], ['pair', -11.0, 1.27], ['rest', -10.55, 1.14], ['ring', -10.2, 1.1], ['clef', -9.35, 1.17], ['eighth', -9.0, 1.11], ['rest', -8.3, 1.2], ['eighth', -7.4, 1.13], ['rest', -6.6, 1.15], ['eighth', -5.7, 1.12], ['clef', -4.4, 1.17], ['pair', -3.6, 1.22], ['ring', -2.9, 1.14], ['eighth', -2.1, 1.12], ['rest', -1.2, 1.16]]);
    const bar = (z: number, y0: number, y1: number, w = 0.028) => box('veneer', z - w, z + w, y0, y1, 0, 0.055, { tint: pick([DARK, '#7f6d66', '#a48b84']), turn: true, seg: 0.22, bevel: 0.003, skip: 'z-' });
    const M0 = -6.95, M1 = -4.7; let i = 0;
    for (let z = Z0 + 0.1; z < Z1 - 0.05; z += 0.165, i++) {
      const hung = z > bz0 && z < bz1 ? by : TOP;
      if (z > M0 && z < M1) { // over MUSIC, short ones hang down and a row like sound levels stands up
        const t = (z - M0) / (M1 - M0); bar(z, Math.max(2.36, hung - 0.12 - 0.42 * Math.abs(Math.sin(t * 9.5 + 0.6)) * (0.5 + 0.5 * r())), hung); if (i % 3 === 1) spots.push([z + 0.08, 2.42]); continue;
      }
      const long = i % 3 !== 1; bar(z, long && r() < 0.86 ? BAND[1] : 1.62 + r() * 0.75, hung); if (i % 4 === 1) spots.push([z + 0.0825, 1.95 + r() * 0.45]);
    }
    for (let z = M0 + 0.05; z < M1 - 0.02; z += 0.094) { const t = (z - M0) / (M1 - M0); bar(z, BAND[1], BAND[1] + 0.08 + 0.26 * (0.25 + 0.75 * Math.abs(Math.sin(t * 7.2 + 0.4))) * (0.4 + 0.6 * r()), 0.02); }
    picture(P('music'), -6.68, -4.97, 1.78, 2.34, 0.03); box('paint', -6.69, -4.96, 1.77, 2.35, 0, 0.028, { tint: '#efeae0', skip: 'z-' });
    for (const [z, y] of spots) { k.turned('paint', z, y, 0.055, [[0, 0.075], [0.03, 0.075], [0.03, 0], [0, 0.004]], { tint: BLACK, round: 10 }); k.turned('glow', z, y - 0.001, 0.055, [[0, 0], [0.022, 0.001]], { tint: '#fff1cf', gain: 3, round: 10 }); }
  });
  for (const [z, y] of spots) lamp([X1 - 0.09, y - 0.03, z], WHITE, 0.17, true);
  for (let z = Z0 + 0.7; z < Z1; z += 1.5) lamp([X1 - 0.16, 1.22, z], GOLD, 0.02);
  south(() => {
    sheet('plaster', X0, X1, 0, BAND[0], 0, { tint: CREAM }); sheet('paint', X0, X1, BAND[1], TOP, 0, { tint: '#f3e4c4', cell: 0.16 }); sheet('paint', X0, 2.2, BAND[0], BAND[1], 0, { tint: '#f3e4c4', cell: 0.2 }); bandOn(2.2, X1); words(2.2, X1); notes([['clef', 6.72, 1.17], ['eighth', 6.35, 1.13], ['ring', 5.85, 1.17], ['pair', 4.9, 1.25], ['rest', 4.1, 1.16], ['eighth', 3.1, 1.12]]);
    // The framed picture and three records, then more frames along the wall.
    const frame = (n: 'poster' | 'live' | 'guitar', x0: number, x1: number, y0: number, y1: number) => { box('paint', x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, 0, 0.03, { tint: '#141214', bevel: 0.004, skip: 'z-' }); picture(P(n), x0, x1, y0, y1, 0.032); };
    frame('poster', 5.0, 6.02, 1.52, 2.18); frame('live', 3.35, 4.25, 1.6, 2.14); frame('guitar', 2.45, 2.87, 1.58, 2.16);
    for (const [x, y, c] of [[6.4, 2.02, '#c8432c'], [6.26, 1.7, '#5b3b62'], [6.54, 1.69, '#2d5a4a']] as [number, number, string][]) k.at(new Matrix4().makeTranslation(x, y, 0.004).multiply(new Matrix4().makeRotationX(Q)), () => { k.turned('gloss', 0, 0, 0, [[0.115, 0], [0.115, 0.006], [0.042, 0.008]], { tint: '#0c0b0d', round: 26 }); k.turned('paint', 0, 0, 0, [[0.042, 0.009], [0.006, 0.01]], { tint: c, round: 18 }); });
  });
  for (const [x, z] of [[5.5, Z0 + 0.5], [3.8, Z0 + 0.5], [2.6, Z0 + 0.5]]) { k.turned('paint', x, TOP - 0.3, z, [[0, 0.1], [0.035, 0.1], [0.035, 0], [0, 0.004]], { tint: BLACK, round: 10 }); k.turned('glow', x, TOP - 0.301, z, [[0, 0], [0.026, 0.001]], { tint: '#ffe9c0', gain: 3, round: 10 }); lamp([x, TOP - 0.34, z], WARM, 0.5, true); }

  // ---------- the long seats ----------
  const couch = (a: number, b: number) => {
    // Buttoned back: the cloth is pulled in at each button, in a diamond pattern.
    const N = Math.max(8, Math.round((b - a) / 0.0317)), D = 0.19, dip = (x: number, y: number) => { let d = 9; for (let j = 0; j < 3; j++) for (const s of [Math.round((x - a) / D - (j % 2) / 2) + (j % 2) / 2]) d = Math.min(d, Math.hypot(x - a - s * D, y - 0.6 - j * 0.13)); return Math.exp(-d * d * 420); }, /** Seams run up between the buttons. */ pleat = (x: number) => { const q = (x - a) / (D / 2), f = Math.abs(q - Math.round(q)) * (D / 2); return Math.exp(-f * f * 9000); };
    k.sheet('fabric', N, 14, (u, v) => { const x = a + (b - a) * u, y = BENCH.seat - 0.02 + (BENCH.back - BENCH.seat + 0.02) * v, e = Math.min(1, Math.min(u, 1 - u) * (b - a) / 0.03, (1 - v) / 0.09); return [x, y, 0.015 + 0.105 * Math.sqrt(Math.max(0, e)) - 0.03 * dip(x, y) - 0.006 * pleat(x)]; }, { tint: MAROON, uv: (u, v) => [(b - a) * u, 0.5 * v] });
    k.sheet('paint', N, 2, (u, v) => [a + (b - a) * u, BENCH.back, 0.02 * (1 - v)], { tint: MAROON, flip: false }); box('paint', a, b, BENCH.seat - 0.03, BENCH.back, 0.001, 0.016, { tint: '#4c0e1a', skip: 'z-' });
    k.sheet('fabric', Math.round(N / 3), 12, (u, v) => { const t = v * 1.35, over = Math.max(0, t - 1); return [a + (b - a) * u, BENCH.seat + 0.02 * Math.sin(Math.min(1, t) * Math.PI) - over * 0.3 - (over ? 0.012 : 0), over ? BENCH.deep + 0.012 * Math.sin(Math.min(1, over * 8) * Q) : 0.09 + (BENCH.deep - 0.09) * t]; }, { tint: '#9a4650', flip: true, uv: (u, v) => [(b - a) * u, 0.7 * v] });
    box('paint', a, b, 0.08, BENCH.seat - 0.1, 0.05, BENCH.deep - 0.02, { tint: MAROON, seg: 0.4, skip: 'y-y+z-' }); box('veneer', a, b, 0, 0.08, 0.05, BENCH.deep - 0.05, { tint: '#3a2820', skip: 'y-y+z-' });
  };
  west(() => { for (const [a, b] of [[-12.5, -10.45], [-10.4, -8.35], [-8.3, -6.25], [-6.2, -4.35], [-4.3, -2.45], [-2.4, -0.95]]) couch(a, b); }); south(() => { couch(2.45, 4.35); couch(4.4, 6.35); });
  // The square of seat that fills the corner.
  box('paint', X1 - BENCH.deep, X1, 0.08, BENCH.seat, Z0, Z0 + 0.6, { tint: '#96505a', bevel: 0.015, skip: 'y-' });

  // ---------- windows over the lane ----------
  north(Z1, () => {
    // x runs the other way here: a window from 3.5 to 4.05 is at -4.05 to -3.5.
    const W = ROOM.windows.map(([a, b]) => [-b, -a]).sort((a, b) => a[0] - b[0]), lo = ROOM.sill, hi = ROOM.lintel, board = (a: number, b: number, y0: number, y1: number) => { for (let x = a; x < b - 0.001; x += 0.1) sheet('veneer', x, Math.min(b, x + 0.098), y0, y1, (Math.abs(Math.round(x * 10)) % 3) * 0.0015, { tint: pick([WALNUT, '#a88e83', '#c8a898']), turn: true, cell: 0.35 }); };
    for (const [y0, y1] of [[hi + 0.12, TOP], [0, lo - 0.06]]) sheet('paint', -X1, -1.6, y0, y1, -0.003, { tint: '#1a1210', cell: 1 }); board(-X1, -1.6, hi + 0.12, TOP); board(-X1, -1.6, 0, lo - 0.06); let at = -X1; for (const [a, b] of [...W, [-1.6, -1.6]]) { if (a > at) sheet('plaster', at, a, lo - 0.06, hi + 0.12, 0.002, { tint: CREAM, cell: 0.2 }); at = b; }
    for (const [i, [a, b]] of W.entries()) {
      const t = { tint: ['#c79a63', '#efe7d6', '#6a4a36'][i], bevel: 0.004 }, d = -0.19; box('paint', a, b, lo - 0.06, lo, d, 0.05, t); box('paint', a, b, hi, hi + 0.12, d, 0.02, t); for (const x of [a, b - 0.045]) box('paint', x, x + 0.045, lo, hi, d, 0.02, t);
      if (i === 1) box('paint', (a + b) / 2 - 0.015, (a + b) / 2 + 0.015, lo, hi, d, d + 0.03, t);
      box('fabric', a - 0.03, b + 0.03, hi - 0.03, hi + 0.05, 0.02, 0.07, { tint: '#e9e2d0' });
    }
    box('veneer', -X1, -3.3, lo - 0.1, lo - 0.06, -0.01, 0.12, { tint: TEAK, bevel: 0.006 });
    // The indoor AC and a tube light under it.
    box('gloss', -5.15, -4.2, 2.42, 2.72, 0, 0.2, { tint: '#eef0f0', bevel: 0.03, seg: 0.3 }); box('paint', -5.1, -4.25, 2.425, 2.445, 0.05, 0.19, { tint: '#8f9698' }); box('paint', -5.75, -4.35, 2.2, 2.245, 0, 0.035, { tint: '#e8e8e4' }); box('glow', -5.7, -4.4, 2.2, 2.235, 0.03, 0.055, { tint: '#fff6e2', gain: 1.8, seg: 2 });
    // The TV on its arm.
    box('gloss', -3.98, -3.02, 1.86, 2.42, 0.32, 0.36, { tint: '#0b0b0d', bevel: 0.004 }); picture(P('tv'), -3.96, -3.04, 1.885, 2.4, 0.363, 'lit', { gain: 1.15 }); box('metal', -3.55, -3.45, 2.05, 2.2, 0, 0.32, { tint: '#26262a' });
    picture(P('board'), -2.95, -2.55, 1.3, 1.66, 0.03); box('paint', -2.97, -2.53, 1.28, 1.68, 0, 0.026, { tint: '#6a4630', skip: 'z-' });
  });
  for (const x of [4.5, 5.1, 5.6]) lamp([x, 2.18, Z1 - 0.12], WHITE, 0.16); lamp([3.5, 2.1, Z1 - 0.6], ICE, 0.12);

  // ---------- the bar ----------
  const { counter: C, shelf: SH, box: BX, fridge: PF } = BAR, [s0, s1] = SH.z, L = s1 - s0;
  east(ROOM.wall.x1, () => {
    // x runs south here: 0.75 to 5.35. Three lit niches between gold screens.
    const a = -s1, b = -s0, deep = SH.x[1] - ROOM.wall.x1, low = 1.18, high = 2.3, post = 0.26, n = (L - post * 4) / 3, screen = (x0: number, x1: number, y0: number, y1: number) => {
      // The pattern runs on from tile to tile, so the screen is cut where the drawing repeats.
      const m = P('lattice'), S = 0.62, cuts = (p: number, q: number, o: number) => { const c = [p]; for (let g = Math.floor((p - o) / S + 1e-6) + 1; o + g * S < q - 1e-6; g++) c.push(o + g * S); return [...c, q]; }, xs = cuts(x0, x1, a), ys = cuts(y0, y1, 0), part = (p: number, o: number) => { const t = (p - o) / S; return t - Math.floor(t + 1e-6); };
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const X = xs[i], Y = ys[j], w = xs[i + 1] - X, h = ys[j + 1] - Y, u0 = part(X, a), v0 = part(Y, 0); k.sheet('lit', 1, 1, (u, v) => [X + w * u, Y + h * v, deep], { tint: '#ffd690', gain: 0.8, uv: (u, v) => [m[0] + m[2] * (u0 + (w / S) * u), m[1] + m[3] * (v0 + (h / S) * v)] }); }
    };
    screen(a, b, high, 2.72); for (let i = 0; i < 4; i++) { const x = a + i * (n + post); screen(x, x + post, 0.95, high); for (const q of [x, x + post]) k.sheet('veneer', 1, 4, (u, v) => [q, low - 0.2 + (high - low + 0.2) * v, deep * u], { both: true, tint: '#4b3d36' }); }
    box('veneer', a - 0.04, a, 0, 2.76, 0, deep + 0.01, { tint: '#3b2820' }); box('veneer', b, b + 0.04, 0, 2.76, 0, deep + 0.01, { tint: '#3b2820' }); box('veneer', a, b, 2.72, 2.78, 0, deep + 0.01, { tint: '#3b2820' });
    sheet('plaster', a, b, 0.9, high, 0.012, { tint: '#e0a51e', cell: 0.09 });
    box('stone', a, b, 0.86, 0.92, 0, 0.62, { tint: '#a8655a', bevel: 0.006 }); box('paint', a, b, 0, 0.86, 0, 0.56, { tint: '#141416', skip: 'y-y+z-' });
    for (let i = 0; i < 3; i++) {
      const x0 = a + post + i * (n + post), x1 = x0 + n; k.sheet('paint', 6, 2, (u, v) => [x0 + n * u, high, deep * v], { tint: '#6a4a20', flip: false });
      for (const [j, y] of [low + 0.16, low + 0.47, low + 0.78].entries()) {
        box('paint', x0, x1, y - 0.018, y, 0.01, deep - 0.03, { tint: '#2c1f1a', seg: 0.3 });
        for (let x = x0 + 0.09 + r() * 0.05; x < x1 - 0.06; x += 0.115 + r() * 0.075) bottle(x, y, 0.16 + r() * 0.07, j);
        for (const t of [0.27, 0.73]) { const x = x0 + n * t, yy = j < 2 ? y + 0.29 : high; k.turned('glow', x, yy - 0.004, 0.2, [[0, 0], [0.02, 0.001]], { tint: '#fff0c4', gain: 3, round: 9 }); }
      }
      // Glasses on the counter under the shelves.
      for (let q = 0; q < 26; q++) glass(x0 + 0.06 + r() * (n - 0.12), 0.92, 0.12 + r() * 0.36);
      // Under-counter coolers, lit inside.
      if (i > 0) { const c0 = x0 - 0.1, c1 = x1 + 0.02; box('paint', c0 - 0.03, c1 + 0.03, 0.08, 0.82, 0.55, 0.575, { tint: '#1d1e21', bevel: 0.004 }); picture(P('chill'), c0, c1, 0.13, 0.78, 0.578, 'lit', { gain: 0.85 }); box('metal', (c0 + c1) / 2 - 0.012, (c0 + c1) / 2 + 0.012, 0.08, 0.82, 0.575, 0.595, { tint: '#3a3b3f' }); }
    }
    box('metal', a + 0.35, a + 0.8, 0.92, 1.24, 0.14, 0.5, { tint: '#b9bbbe', bevel: 0.012 }); box('paint', a + 0.4, a + 0.75, 1.0, 1.1, 0.5, 0.505, { tint: '#1b1b1d' });
  });
  for (let i = 0; i < 3; i++) { const n = (L - 0.26 * 4) / 3, z = -(-s1 + 0.26 + i * (n + 0.26) + n / 2); for (const y of [2.26, 1.92, 1.61, 1.3]) for (const d of [-0.23, 0.23]) lamp([ROOM.wall.x1 + 0.2, y, z + n * d], GOLD, 0.13, true); }
  for (const z of [-1.2, -2.6, -4.0, -5.0]) lamp([SH.x[1] + 0.12, 2.35, z], GOLD, 0.1); for (const z of [-2.8, -4.4]) lamp([2.35, 0.5, z], ICE, 0.12);
  function bottle(x: number, y: number, z: number, row: number) {
    const h = 0.17 + r() * 0.08, w = 0.026 + r() * 0.012, [glass, neck] = pick([['#8a3d10', '#1b1412'], ['#c7762a', '#2a1a10'], ['#1f3d22', '#c8b04a'], ['#dfe6e2', '#b9322b'], ['#e9eef0', '#22315c'], ['#3a1a10', '#caa24a'], ['#a9541c', '#111111'], ['#cfd8d2', '#1a1a1a'], ['#5a2412', '#d8d2c4']]);
    if (r() < 0.22) { box('gloss', x - w * 1.25, x + w * 1.25, y, y + h * 0.62, z - w * 0.7, z + w * 0.7, { tint: glass, bevel: 0.006, seg: 1 }); k.turned('gloss', x, y, z, [[w * 0.36, h * 0.61], [w * 0.36, h * 0.86], [0, h * 0.86]], { tint: neck, round: 7 }); }
    else k.turned('gloss', x, y, z, [[w, 0], [w, h * 0.6], [w * 0.38, h * 0.76], [w * 0.36, h * 0.88]], { tint: glass, round: 9 }); k.turned('paint', x, y, z, [[w * 0.42, h * 0.87], [w * 0.42, h], [0, h]], { tint: neck, round: 7 });
    const l = P('label'), q = r() * 0.5; k.sheet('print', 5, 1, (u, v) => { const t = -1.15 + 2.3 * u, R = w * 1.03; return [x + Math.sin(t) * R, y + h * (0.16 + 0.26 * v), z + Math.cos(t) * R]; }, { tint: pick(['#ffffff', '#e8c98a', '#2a2a2a', '#c9d2dc', '#b8433a']), uv: (u, v) => [l[0] + l[2] * (q + 0.45 * u), l[1] + l[3] * v] }); void row;
  }
  function glass(x: number, y: number, z: number, s = 1) { k.turned('glass', x, y, z, [[0.026 * s, 0], [0.004, 0.006], [0.004, 0.07 * s], [0.03 * s, 0.1 * s], [0.027 * s, 0.155 * s]], { tint: '#d7dfe2', round: 12 }); }
  // The Pepsi cooler, facing the room.
  east(PF.x[0], () => {
    const a = -PF.z[1], b = -PF.z[0], d = PF.x[1] - PF.x[0]; box('paint', a, b, 0.06, 1.95, 0, d - 0.05, { tint: '#0c1524', bevel: 0.01, skip: 'y-' }); box('paint', a, b, 1.62, 1.95, d - 0.06, d, { tint: '#0a3f8c', bevel: 0.01 }); picture(P('pepsi'), a + 0.012, b - 0.012, 1.69, 1.88, d + 0.002, 'lit', { gain: 1.2 });
    box('paint', a + 0.01, b - 0.01, 0.16, 1.6, d - 0.05, d, { tint: '#15171b', bevel: 0.006 }); const c = P('chill'); for (const [y0, y1] of [[0.24, 0.92], [0.92, 1.56]]) k.sheet('lit', 1, 1, (u, v) => [a + 0.05 + (b - a - 0.1) * u, y0 + (y1 - y0) * v, d + 0.003], { gain: 1.1, uv: (u, v) => [c[0] + c[2] * (0.02 + 0.62 * u), c[1] + c[3] * v] }); k.tube('metal', [[a + 0.06, 0.7, d + 0.05], [a + 0.06, 1.2, d + 0.05]], 0.011, { tint: '#c9cbce', round: 7 });
  });
  for (const y of [0.6, 1.2, 1.7]) lamp([PF.x[1] + 0.12, y, (PF.z[0] + PF.z[1]) / 2], ICE, 0.13);
  // The counter: dark top, upright slats in front with strips of light between some of them, and a square post at the open end.
  box('veneer', C.x[0], C.x[1] - 0.05, 0, 1.04, C.z[0] + 0.3, C.z[1], { tint: '#4a413d', seg: 0.4, skip: 'y-y+' }); box('stone', C.x[0] - 0.05, C.x[1] + 0.1, 1.06, 1.12, C.z[0] - 0.02, C.z[1], { tint: '#93827b', bevel: 0.008, seg: 0.4 }); box('veneer', C.x[0] - 0.03, C.x[1] + 0.07, 1.0, 1.06, C.z[0], C.z[1], { tint: '#5a4c46', seg: 0.5 });
  box('veneer', C.x[0], C.x[1] + 0.02, 0, 1.0, C.z[0], C.z[0] + 0.3, { tint: '#6a5a52', turn: true, seg: 0.3, bevel: 0.004, skip: 'y-y+' }); box('veneer', BX.x[0], BX.x[1], 0, BX.top - 0.04, BX.z[0], BX.z[1], { tint: '#6a5a52', seg: 0.35, skip: 'y-' }); box('veneer', BX.x[0] - 0.02, BX.x[1], BX.top - 0.04, BX.top, BX.z[0] - 0.02, BX.z[1] + 0.02, { tint: TEAK, bevel: 0.005 });
  k.move(C.x[1] - 0.05, 0, 0, () => { let i = 0; for (let x = -C.z[1] + 0.05; x < -C.z[0] - 0.33; x += 0.1, i++) { box('veneer', x, x + 0.05, 0.02, 1.0, 0, 0.05, { tint: pick(['#5b4d47', '#685850', '#52453f']), turn: true, seg: 0.3, bevel: 0.003, skip: 'y-y+z-' }); if (i % 3 === 1) { const y0 = r() * 0.45, y1 = 0.62 + r() * 0.34; box('glow', x + 0.069, x + 0.081, y0 + 0.05, y1, 0, 0.008, { tint: '#ffe9c8', gain: 0.75, seg: 2, skip: 'z-' }); } } }, Q);
  box('metal', 3.72, 3.78, 0.16, 0.19, C.z[0] + 0.35, C.z[1] - 0.05, { tint: '#8f7a52', bevel: 0.006 });
  // On the counter: a till, folded cloths, a big bottle and jars.
  box('paint', 3.2, 3.6, 1.12, 1.22, -4.75, -4.2, { tint: '#1a1a1c', bevel: 0.008 }); box('paint', 3.25, 3.55, 1.12, 1.2, -4.05, -3.75, { tint: '#d9d5cb', bevel: 0.01 }); k.turned('gloss', 3.4, 1.12, -0.75, [[0.07, 0], [0.075, 0.2], [0.03, 0.27], [0.028, 0.34], [0, 0.34]], { tint: '#9a5218', round: 14 }); for (const z of [-0.45, -0.62]) k.turned('gloss', 3.58, 1.12, z, [[0.05, 0], [0.055, 0.1], [0.02, 0.15], [0, 0.17]], { tint: '#b3202a', round: 12 });
  for (let i = 0; i < 10; i++) glass(3.3 + r() * 0.25, 1.12, -3.4 + i * 0.17, 1.1);
  for (const [x, z] of STOOLS) { for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.tube('veneer', [[x + a * 0.15, 0, z + b * 0.15], [x + a * 0.1, 0.66, z + b * 0.1]], 0.02, { tint: '#8a5a38', round: 6 }); for (const s of [-1, 1]) { box('veneer', x - 0.13, x + 0.13, 0.25, 0.28, z + s * 0.13 - 0.012, z + s * 0.13 + 0.012, { tint: '#8a5a38' }); box('veneer', x + s * 0.13 - 0.012, x + s * 0.13 + 0.012, 0.33, 0.36, z - 0.13, z + 0.13, { tint: '#8a5a38' }); } k.turned('paint', x, 0.66, z, [[0.165, 0], [0.175, 0.02], [0.17, 0.055], [0.12, 0.08], [0, 0.088]], { tint: '#8f6a35', round: 20 }); }

  // ---------- tables and chairs ----------
  const table = ({ x, z, w, d, things }: Table) => k.move(x, 0, z, () => {
    const W = w / 2, D = d / 2, t = { tint: TEAK, seg: 0.25 }; box('veneer', -W, W, 0.715, 0.755, -D, D, { ...t, bevel: 0.005, turn: d > w }); for (const s of [-1, 1]) { box('veneer', -W + 0.05, W - 0.05, 0.635, 0.715, s * (D - 0.045) - 0.011, s * (D - 0.045) + 0.011, t); box('veneer', s * (W - 0.045) - 0.011, s * (W - 0.045) + 0.011, 0.635, 0.715, -D + 0.05, D - 0.05, t); for (const q of [-1, 1]) box('veneer', s * (W - 0.055) - 0.032, s * (W - 0.055) + 0.032, 0, 0.715, q * (D - 0.055) - 0.032, q * (D - 0.055) + 0.032, { ...t, turn: true, bevel: 0.004, skip: 'y-y+' }); }
    const y = 0.755, sauce = (sx: number, sz: number, c: string, cap: string) => k.turned('gloss', sx, y + 0.012, sz, [[0.024, 0], [0.026, 0.1], [0.013, 0.13], [0.012, 0.15], [0, 0.155]], { tint: c, round: 9 }), shaker = (sx: number, sz: number) => { k.turned('gloss', sx, y + 0.012, sz, [[0.019, 0], [0.017, 0.06]], { tint: '#e9ebea', round: 8 }); k.turned('metal', sx, y + 0.072, sz, [[0.018, 0], [0.012, 0.018], [0, 0.02]], { tint: '#c9cbce', round: 8 }); };
    const caddy = (cx: number, cz: number) => { for (const s of [-1, 1]) { box('veneer', cx - 0.13, cx + 0.13, y, y + 0.075, cz + s * 0.075 - 0.006, cz + s * 0.075 + 0.006, { tint: '#6f4630' }); box('veneer', cx + s * 0.13 - 0.006, cx + s * 0.13 + 0.006, y, y + 0.075, cz - 0.075, cz + 0.075, { tint: '#6f4630' }); } box('veneer', cx - 0.13, cx + 0.13, y, y + 0.01, cz - 0.075, cz + 0.075, { tint: '#6f4630' }); sauce(cx - 0.09, cz + 0.03, '#a81e1c', '#fff'); sauce(cx - 0.03, cz + 0.035, '#d9a21c', '#fff'); shaker(cx + 0.03, cz + 0.04); shaker(cx + 0.08, cz + 0.035); box('paint', cx + 0.02, cx + 0.1, y + 0.01, y + 0.14, cz - 0.05, cz - 0.01, { tint: '#f4f2ec' }); for (let i = 0; i < 6; i++) k.tube('metal', [[cx - 0.08 + i * 0.013, y + 0.01, cz - 0.04], [cx - 0.09 + i * 0.018, y + 0.17 + r() * 0.03, cz - 0.045 + r() * 0.02]], 0.004, { tint: '#d3d5d8', round: 4 }); };
    const card = (cx: number, cz: number, turn: number) => k.move(cx, y, cz, () => { for (const s of [0, Math.PI]) k.move(0, 0, 0, () => k.sheet('print', 1, 1, (u, v) => [-0.05 + 0.1 * u, 0.14 * v, 0.04 * (1 - v) + 0.002], { uv: (u, v) => { const m = P('card'); return [m[0] + m[2] * u, m[1] + m[3] * v]; } }), s); }, turn), menu = (cx: number, cz: number, turn: number, h = 0) => k.move(cx, y + h, cz, () => { box('paint', -0.105, 0.105, 0, 0.006, -0.148, 0.148, { tint: '#1b2440' }); const m = P('menu'); k.sheet('print', 1, 1, (u, v) => [-0.105 + 0.21 * u, 0.0075, 0.148 - 0.296 * v], { uv: (u, v) => [m[0] + m[2] * u, m[1] + m[3] * v] }); }, turn);
    if (things === 'station') { for (let i = 0; i < 5; i++) caddy(((i % 2) - 0.5) * 0.36, -D + 0.16 + i * 0.2); }
    else if (things === 'caddy') { caddy(-W + 0.2, D - 0.16); card(W - 0.16, -0.05, 0.5); menu(0.02, -D + 0.24, 1.7); }
    else if (things === 'menus') { caddy(W - 0.2, -D + 0.14); menu(-0.05, 0.16, 0.25); menu(-0.02, 0.18, 0.55, 0.007); }
    else if (things === 'napkins') { caddy(0, 0.1); box('paint', -0.12, 0.12, y, y + 0.09, -0.33, -0.2, { tint: '#f2efe8', bevel: 0.006 }); card(-0.2, 0.42, 1.2); }
  });
  TABLES.forEach(table);
  const cushion = (w: number, z0: number, z1: number, y: number) => k.sheet('fabric', 8, 8, (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v), h = 0.045 * Math.sqrt(Math.min(1, e / 0.2)); return [-w + 2 * w * u, y + h, z1 + (z0 - z1) * v]; }, { tint: '#b04c55', uv: (u, v) => [u * 0.45, v * 0.45] });
  const chair = ({ x, z, turn, style, skew = 0 }: Seat) => k.move(x, 0, z, () => {
    // Built facing -z: the back is at +z.
    const t: Look = { tint: '#b5805e', bevel: 0.003, seg: 0.5 }, leg = (a: P3, b: P3, R = 0.02) => k.tube('veneer', [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], R, { tint: '#b5805e', round: 7 });
    for (const s of [-1, 1]) { box('veneer', s * 0.185 - 0.019, s * 0.185 + 0.019, 0, 0.43, -0.2, -0.162, { ...t, turn: true, skip: 'y-y+' }); box('veneer', s * 0.185 - 0.011, s * 0.185 + 0.011, 0.17, 0.2, -0.17, 0.18, t); }
    box('veneer', -0.2, 0.2, 0.375, 0.43, -0.2, 0.2, { ...t, skip: 'y-' }); box('veneer', -0.18, 0.18, 0.23, 0.26, 0.0, 0.022, t); cushion(0.195, -0.195, 0.175, 0.43);
    if (style === 'ladder') {
      const lean = (y: number) => 0.185 + Math.max(0, y - 0.43) * 0.17; for (const s of [-1, 1]) { k.sheet('veneer', 4, 10, (u, v) => { const y = 0.94 * v, a = u * 6.2832 + Q / 2, q = 0.021 * Math.SQRT2; return [s * 0.185 + Math.cos(a) * q, y, lean(y) - (y < 0.43 ? (0.43 - y) * -0.06 : 0) + Math.sin(a) * q]; }, { tint: '#b5805e', flip: true, uv: (u, v) => [v, u * 0.1] }); }
      for (const [y, h] of [[0.5, 0.04], [0.565, 0.04], [0.63, 0.04], [0.695, 0.04], [0.76, 0.05], [0.835, 0.11]]) k.move(0, y, lean(y), () => box('veneer', -0.17, 0.17, 0, h, -0.009, 0.009, { ...t, seg: 0.2 }), 0, 0.17);
    } else {
      for (const s of [-1, 1]) { leg([s * 0.18, 0, 0.21], [s * 0.2, 0.74, 0.22], 0.019); leg([s * 0.2, 0.43, 0.02], [s * 0.225, 0.74, 0.0], 0.015); }
      // A thick bent rail round the back, and a padded panel under it.
      const N = 16; k.sheet('veneer', N, 8, (u, v) => { const a = Math.PI * (1.0 + 0) * u, X = -Math.cos(a) * 0.235, Z = 0.02 + Math.sin(a) * 0.235, q = v * 6.2832, w = 0.032 + 0.014 * Math.sin(a), n: P3 = [-Math.cos(a), 0, Math.sin(a)]; return [X + n[0] * Math.cos(q) * 0.022, 0.755 + 0.045 * Math.sin(a) + Math.sin(q) * w * 0.8, Z + n[2] * Math.cos(q) * 0.022]; }, { tint: '#b5805e', flip: false, uv: (u, v) => [u * 0.7, v * 0.15] });
      for (const side of [1, -1]) k.sheet('fabric', 8, 6, (u, v) => { const a = Math.PI * (0.22 + 0.56 * u), R = 0.222 + side * (0.012 + 0.012 * Math.sin(v * Math.PI)); return [-Math.cos(a) * R, 0.47 + 0.27 * v, 0.02 + Math.sin(a) * R * (0.95 + 0.05 * v)]; }, { tint: '#b04c55', flip: side < 0, uv: (u, v) => [u * 0.5, v * 0.3] });
    }
  }, turn * Q + skew);
  CHAIRS.forEach(chair);

  // ---------- flags along the beams ----------
  const bunting = (a: P3, b: P3, n: number, first: number) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), sag = (t: number) => 0.05 * Math.sin(t * Math.PI * 3) ** 2; k.tube('paint', Array.from({ length: 25 }, (_, i): P3 => [a[0] + dx * i / 24, a[1] - sag(i / 24), a[2] + dz * i / 24]), 0.003, { tint: '#efece4', round: 4 }); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, m = P(FLAGS[(i * 4 + first) % 9]), w = 0.17 / l, tw = (r() - 0.5) * 0.05; k.sheet('print', 4, 4, (u, v) => { const q = t + (u - 0.5) * w, d = tw * (1 - v) + 0.008 * Math.sin(u * 9 + i); return [a[0] + dx * q + (dz / l) * d, a[1] - sag(q) - 0.115 * (1 - v), a[2] + dz * q - (dx / l) * d]; }, { both: true, uv: (u, v) => [m[0] + m[2] * u, m[1] + m[3] * v] }); } };
  bunting([X1 - 0.03, by + 0.03, bz0 - 0.03], [2.0, by + 0.03, bz0 - 0.03], 24, 0); bunting([bx1 + 0.03, by + 0.03, bz1], [bx1 + 0.03, by + 0.03, Z1 - 0.1], 28, 3);

  // ---------- inner wall ----------
  east(X0, () => {
    const a = 6.95, b = -Z0; sheet('paint', a, b, 0, 1.1, -0.003, { tint: '#1a1210', cell: 1 }); for (let x = a; x < b - 0.001; x += 0.12) { sheet('veneer', x, Math.min(b, x + 0.118), 0, 1.1, (Math.round(x * 8.33) % 2) * 0.002, { tint: pick([WALNUT, '#ab9186', '#c9ab9b']), turn: true, cell: 0.4 }); } box('veneer', a, b, 1.1, 1.14, 0, 0.03, { tint: '#5a4c46' }); sheet('paint', a, b, 1.14, TOP, 0, { tint: '#f0e2c4', cell: 0.25 });
    // The door to the floor above, kept shut.
    box('veneer', 7.95, 8.95, 0, 2.18, 0.002, 0.035, { tint: '#5a4c46', bevel: 0.004 }); box('veneer', 8.02, 8.88, 0, 2.1, 0.03, 0.055, { tint: '#8a5a40', bevel: 0.006, turn: true }); k.turned('metal', 8.78, 1.0, 0.09, [[0, -0.03], [0.026, -0.015], [0.026, 0.015], [0, 0.03]], { tint: '#c9a24a', round: 10 }); picture(P('way'), 8.2, 8.7, 1.62, 1.82, 0.058);
    for (const [x, n, w, h] of [[9.55, 'guitar', 0.42, 0.56], [10.3, 'live', 0.84, 0.5], [11.5, 'poster', 0.8, 0.52]] as const) { box('paint', x - 0.03, x + w + 0.03, 1.52, 1.58 + h, 0, 0.026, { tint: '#161416', bevel: 0.004, skip: 'z-' }); picture(P(n), x, x + w, 1.55, 1.55 + h, 0.028); }
  });
  for (const z of [-9.7, -10.8, -11.9]) { k.turned('paint', X0 + 0.45, TOP - 0.3, z, [[0, 0.1], [0.035, 0.1], [0.035, 0], [0, 0.004]], { tint: BLACK, round: 10 }); k.turned('glow', X0 + 0.45, TOP - 0.301, z, [[0, 0], [0.026, 0.001]], { tint: '#ffe9c0', gain: 3, round: 10 }); lamp([X0 + 0.45, TOP - 0.34, z], WARM, 0.45, true); }

  // ---------- the wall round the stairs ----------
  const w = ROOM.wall; east(w.x1, () => { board2(0.2, 0.75, 0, TOP); board2(5.35, -w.z, 0, TOP); }); function board2(a: number, b: number, y0: number, y1: number) { sheet('paint', a, b, y0, y1, -0.002, { tint: '#1a1210', cell: 1 }); for (let x = a; x < b - 0.001; x += 0.12) sheet('veneer', x, Math.min(b, x + 0.118), y0, y1, 0.001 + (Math.round(x * 8.33) % 2) * 0.002, { tint: pick(['#6a5a54', '#5d4f4a', '#a18a7f']), turn: true, cell: 0.4 }); }
  k.move(0, 0, w.z, () => sheet('veneer', -w.x1, -w.x0, 0, TOP, 0, { tint: '#5a4c46', turn: true }), Math.PI); sheetSide(w.x1, 2.78, TOP);
  function sheetSide(x: number, y0: number, y1: number) { east(x, () => sheet('veneer', 0.7, 5.4, y0, y1, 0, { tint: '#4b3d36' })); }

  // Closing pieces: the edge where the stair wall meets the room, and the ceiling over the wall itself.
  k.sheet('paint', 1, 8, (u, v) => [X0 + (ROOM.stair.x0 - X0 + 0.002) * u, TOP * v, ROOM.stair.top - 0.001], { tint: '#ecdcb8', flip: true }); flat('paint', w.x0 - 0.02, w.x1 + 0.02, -7.05, Z1, TOP - 0.001, false, { tint: '#1d1a19', cell: 1 }); flat('paint', X0, w.x1, -7.1, -6.9, TOP - 0.001, false, { tint: '#1d1a19', cell: 1 });

  stairs();
  function stairs() {
    const S = ROOM.stair, D = ROOM.door, x0 = S.x0, x1 = S.x1, low = D.sill - F, stone = { tint: '#8f8a86', bevel: 0.006, seg: 0.35 };
    flat('stone', x0, x1, FOOT, 0, low + 0.002, true, { tint: '#c9c6c0' }); box('stone', D.x0, D.x1, low - 0.02, low + 0.012, -0.2, 0.02, { tint: '#9a958e' });
    for (let i = 0; i < S.risers; i++) { const y = low + (i + 1) * RISER, z = FOOT - i * S.tread; k.sheet('stone', 4, 1, (u, v) => [x0 + (x1 - x0) * u, y - RISER + RISER * v, z - 0.02], { tint: '#6f625a' }); if (i < S.risers - 1) box('stone', x0, x1, y - 0.03, y, z - S.tread - 0.02, z, { ...stone, skip: 'y-x-x+z-' }); else box('stone', x0, x1, y - 0.03, y + 0.001, z - 0.3, z, { ...stone, skip: 'y-x-x+z-' }); box('metal', x0 + 0.02, x1 - 0.02, y, y + 0.003, z - 0.035, z - 0.015, { tint: '#b89a5a', skip: 'y-', seg: 2 }); }
    // Walls either side: brown boards to hip height, cream above, both climbing with the steps.
    const at = (z: number) => Math.max(low, Math.min(0, low + (F - D.sill) * ((FOOT - z) / (FOOT - S.top)))), hip = 1.05, roof = (z: number) => Math.min(TOP, at(z) + 2.75);
    const climb = (skin: 'veneer' | 'plaster', x: number, face: number, lo: (z: number) => number, hi: (z: number) => number, tint: string, rows: number) => k.sheet(skin, 30, rows, (u, v) => { const z = -0.2 + (S.top + 0.2) * u, a = lo(z), b = hi(z); return [x, a + (b - a) * v, z]; }, { flip: face > 0, tint, uv: (u, v) => { const z = (S.top + 0.2) * u, a = lo(z), b = hi(z); return [a + (b - a) * v, z]; } });
    for (const [x, face] of [[x0, -1], [x1, 1]]) { climb('veneer', x, face, (z) => at(z) - 0.3, (z) => at(z) + hip, '#7a5443', 4); climb('plaster', x, face, (z) => at(z) + hip, roof, '#ecdcb8', 7); k.tube('veneer', Array.from({ length: 9 }, (_, i): P3 => { const z = -1.0 + (S.top + 1.0) * (i / 8); return [x - face * 0.055, at(z) + 0.92, z]; }), 0.022, { tint: '#9a6440', round: 8 }); for (let i = 0; i < 5; i++) { const z = -1.2 - i * 1.4; k.tube('metal', [[x, at(z) + 0.84, z], [x - face * 0.05, at(z) + 0.9, z]], 0.008, { tint: '#3a3634', round: 5 }); } }
    k.sheet('plaster', 5, 30, (u, v) => { const z = -0.2 + (S.top + 0.2) * v; return [x0 + (x1 - x0) * u, roof(z), z]; }, { tint: '#cdbf9f', flip: true });
    // Pictures going up, and a light every few steps.
    for (const [i, n] of (['guitar', 'poster', 'live', 'guitar', 'poster'] as const).entries()) { const z = -1.5 - i * 1.15, y = at(z) + 1.32, wide = n === 'guitar' ? 0.32 : 0.52, tall = n === 'guitar' ? 0.44 : 0.34, left = i % 2; k.move(left ? x0 : x1, 0, 0, () => { const c = left ? -z : z; box('paint', c - wide / 2 - 0.02, c + wide / 2 + 0.02, y - 0.02, y + tall + 0.02, 0, 0.02, { tint: '#141214', skip: 'z-' }); picture(P(n), c - wide / 2, c + wide / 2, y, y + tall, 0.022); }, left ? Q : -Q); }
    for (let i = 0; i < 4; i++) { const z = -0.8 - i * 1.75, y = roof(z) - 0.03; k.turned('glow', 0.8, y, z, [[0, 0], [0.05, 0.001]], { tint: '#ffe3b0', gain: 2.4, round: 12 }); k.turned('paint', 0.8, y - 0.002, z, [[0.066, 0.02], [0.05, 0]], { tint: '#d8d2c4', round: 12 }); lamp([0.8, y - 0.08, z], WARM, 0.75, true); }
    // Inside of the lane wall over the door, its thickness, and the door itself folded back against the wall.
    north(-0.2, () => { sheet('plaster', -x1, -x0, low + D.head, roof(-0.2), 0, { tint: '#ecdcb8' }); }); for (const [x, f2] of [[D.x0, 1], [D.x1, -1]]) k.sheet('plaster', 1, 4, (u, v) => [x, low + D.head * v, -0.2 + 0.2 * u], { tint: '#d9c9a8', flip: f2 > 0 }); flat('plaster', D.x0, D.x1, -0.2, 0, low + D.head, false, { tint: '#d9c9a8' });
    k.move(D.x0 + 0.02, low, -0.2, () => { box('paint', 0, 1.0, 0.02, 2.2, -0.045, 0, { tint: '#2c1d16', bevel: 0.004 }); for (const s of [0.002, -0.047]) { sheet('gloss', 0.12, 0.88, 0.95, 2.06, s, { tint: '#1e2426' }); } picture(P('door'), 0.38, 0.62, 1.12, 1.3, 0.005); k.tube('metal', [[0.92, 0.9, 0.05], [0.92, 1.4, 0.05]], 0.013, { tint: '#c9a24a', round: 8 }); }, Q - 0.04);
    // The name at the head of the stairs, in the letters of the board outside, on the inner wall.
    south2(); function south2() { k.move(X0 + 0.62, 2.32, Z0 + 0.02, () => { let x = 0; for (const ch of 'Helter Skelter') { if (ch === ' ') { x += 0.09; continue; } const wd = ({ H: 48, e: 54, l: 32, t: 54, r: 55, S: 54, k: 74 } as Record<string, number>)[ch] * 0.0018; k.solid([gothic(ch, x, 0.4, 0.002, 0, 0.0018)], 0, 0.04, { tint: '#f2c42c', gain: 1.2, skin: 'glow' }, { tint: '#8a6512' }); x += wd + 0.014; } }); }
  }

  if (FESTIVE) festive();
  function festive() {
    const tinsel = (pts: P3[], colours: string[], n: number, R: number, bulbs: number) => {
      const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1], q[2] - pts[i][2])), all = seg.reduce((a, b) => a + b, 0), on = (t: number): P3 => { let d = t * all, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const q = Math.min(1, d / seg[i]); return [0, 1, 2].map((a) => pts[i][a] + (pts[i + 1][a] - pts[i][a]) * q) as P3; };
      k.tube('leaf', pts, R * 0.16, { tint: colours[0], round: 5 }); for (let i = 0; i < n * 3.2 * all; i++) { const p = on(r()), a = r() * 6.2832, b = r() * 2 - 1, l = R * (0.7 + r() * 0.6), d: P3 = [Math.cos(a) * l, b * l, Math.sin(a) * l], s: P3 = [-Math.sin(a) * 0.0065, 0.005, Math.cos(a) * 0.0065]; k.sheet('leaf', 1, 1, (u, v) => [p[0] + d[0] * u + s[0] * (v - 0.5) * 2, p[1] + d[1] * u + s[1] * (v - 0.5) * 2, p[2] + d[2] * u + s[2] * (v - 0.5) * 2], { tint: pick(colours) }); }
      for (let i = 0; i < bulbs * all; i++) { const p = on((i + r() * 0.6) / (bulbs * all)); k.turned('glow', p[0] + (r() - 0.5) * R, p[1] + (r() - 0.5) * R, p[2] + (r() - 0.5) * R, [[0, -0.009], [0.009, 0], [0, 0.011]], { tint: '#ffe39a', gain: 3, round: 5 }); }
    };
    const PINE = ['#1f4a26', '#2c5e2f', '#16381d', '#3a6b34'], RED = ['#b3202a', '#d8323a', '#8a141e'], front = C.x[1] + 0.05;
    const swag = (z0: number, z1: number, drop: number): P3[] => Array.from({ length: 11 }, (_, i): P3 => { const t = i / 10; return [front, 0.99 - drop * 4 * t * (1 - t), z0 + (z1 - z0) * t]; });
    tinsel(swag(-0.4, -1.5, 0.12), PINE, 170, 0.055, 9); tinsel(swag(-1.5, -2.2, 0.16), RED, 170, 0.045, 7); tinsel(swag(-2.2, -3.9, 0.14), PINE, 170, 0.055, 8); tinsel(swag(-3.9, -5.0, 0.24), RED, 200, 0.05, 9); tinsel([[front + 0.02, 1.02, -5.12], [front + 0.03, 0.55, -5.13], [front + 0.02, 0.03, -5.12]], PINE, 330, 0.075, 11);
    const gx = SH.x[1] + 0.05, n = (L - 0.26 * 4) / 3; tinsel(Array.from({ length: 19 }, (_, i): P3 => [gx, 2.42 - 0.07 * Math.abs(Math.sin((i / 18) * Math.PI * 3)), s1 - (L * i) / 18]), ['#2a4a2a', '#7a1f28', '#1c3a20'], 130, 0.045, 0); for (let i = 0; i < 4; i++) { const z = s1 - 0.13 - i * (n + 0.26); tinsel([[gx, 2.4, z], [gx + 0.01, 1.7, z], [gx, 1.15, z]], i % 2 ? RED : ['#2a4a2a', '#7a1f28', '#1c3a20'], 150, 0.045, 0); }
    /** A folded foil star on a cord. */
    const star = (x: number, y: number, z: number, R: number, tint: string, points = 5, thick = 0.3) => { k.tube('paint', [[x, TOP - 0.1, z], [x, y + R, z]], 0.002, { tint: '#1a1a1a', round: 3 }); const rim = (i: number): [number, number] => { const q = i % 2 ? R * 0.42 : R, t = (i * Math.PI) / points + Math.PI / 2; return [Math.cos(t) * q, Math.sin(t) * q]; }, ang = x * 7 + z * 3, ca = Math.cos(ang), sa = Math.sin(ang); for (let i = 0; i < points * 2; i++) for (const s of [-1, 1]) { const a = rim(i), b = rim(i + 1); k.sheet('metal', 1, 1, (u, v) => { const px = (a[0] + (b[0] - a[0]) * u) * v, py = (a[1] + (b[1] - a[1]) * u) * v, pz = s * R * thick * (1 - v); return [x + px * ca + pz * sa, y + py, z - px * sa + pz * ca]; }, { both: true, tint }); } };
    star(3.55, 1.98, -1.5, 0.13, '#c9d3dc', 2, 0.42); star(3.7, 2.02, -2.4, 0.16, '#e0b84a', 5); star(3.45, 2.2, -2.35, 0.11, '#cfd6da', 2, 0.42); star(2.75, 2.12, -3.2, 0.24, '#d3dae0', 6); star(2.45, 2.42, -4.3, 0.2, '#c9a23a', 5);
  }
  // Black shades over the counter.
  for (const z of [-1.0, -2.75, -4.5]) { k.tube('paint', [[3.42, TOP - 0.1, z], [3.42, 2.2, z]], 0.005, { tint: '#111', round: 4 }); k.turned('paint', 3.42, 2.08, z, [[0.14, 0], [0.12, 0.05], [0.03, 0.1], [0.02, 0.14]], { tint: '#1a191b', round: 18 }); k.turned('paint', 3.42, 2.08, z, [[0.02, 0.13], [0.115, 0.045], [0.135, 0]], { tint: '#c9bda2', round: 18 }); k.turned('glow', 3.42, 2.09, z, [[0, -0.025], [0.028, 0.0], [0.02, 0.04]], { tint: '#ffd596', gain: 2.6, round: 10 }); lamp([3.42, 2.04, z], WARM, 0.55, true); }
  lamp([3.0, 2.4, -6.6], WHITE, 0.9, true); lamp([1.2, 2.5, -7.8], WARM, 0.5, true);
  return { kit: k, props: [], lamps, blocks: [] };
}
