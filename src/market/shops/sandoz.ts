/**
 * Cafe Sandoz, plot C-17, with T.I.M.E. coaching and the red upper floors above it.
 * Sizes were measured from flattened video frames, good to roughly 0.1 m. What could not be seen is marked "guess" below.
 * Metres, in the shop's own frame (see kit.ts): y = 0 is the timber deck and the court is `base` below it.
 * Heights passed to h() and box() are above the court, so h(3) is the underside of the sign.
 */
import { Matrix4 } from 'three';
import { Kit, type Look, type P3 } from '../kit';
import type { Block, Design, Lamp, Prop, Shop } from '../shop';
import { N, paintPrints, rect } from './sandoz-prints';
import { cafe, sandoz, SIGN_UNITS } from './sandoz-logos';
import { aircon, bush, pot } from '../parts';
import { rng } from '../../core/geom';

const SANDOZ_WIDTH = 8.2, BASE = 0.3, ROOF = 12.3;
const PINK = '#ec5672', SALMON = '#f0ac9c', CREAM = '#ddd2b8', TEAL = '#1d6f5c', DARK = '#1d1c1b', IRON = '#2b2826', WHITE = '#d9d5ca';

function build(base: number): Shop {
  const roof = ROOF - base;
  const k = new Kit(), W = SANDOZ_WIDTH, h = (v: number) => v - base, props: Prop[] = [], lamps: Lamp[] = [], blocks: Block[] = [], r = rng(31), ground = -base;
  const put = (model: string, x: number, y: number, z: number, turn = 0, scale = 1, inside = false) => props.push({ model, x, y, z, turn, scale, inside });
  const lamp = (at: P3, colour: P3, power: number, down = false) => lamps.push({ at, colour, power, down });
  const box = (s: Parameters<Kit['box']>[0], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: Look = {}) => k.box(s, x0, x1, h(y0), h(y1), z0, z1, o);
  const paint = (tint: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, g: [number, number] = [0.3, 0.5]) => box('plaster', x0, x1, y0, y1, z0, z1, { tint, bevel: 0.012, seg: 0.3, grime: [g[0] * 0.6, g[1] * 0.6] });

  // ---------- the grey timber deck across the way in, one step up between it and the court ----------
  const DX0 = 4.2, DX1 = 8.35, EDGE = 1.25, TREAD = 0.32;
  const boards = (y: number, z0: number, z1: number) => { const n = Math.round((z1 - z0) / 0.146), w = (z1 - z0) / n; for (let i = 0; i < n; i++) k.box('deck', DX0 + r() * 0.012, DX1 - r() * 0.012, y + 0.004, y + 0.034 + r() * 0.003, z0 + i * w, z0 + (i + 1) * w - 0.008, { bevel: 0.005, seg: 0.35, tint: ['#fff6f0', '#f4e9e2', '#e3d8d0'][i % 3], gain: 1.5, turn: true, grime: [0.3, 0.3] }); };
  boards(0, -0.45, EDGE); boards(-base / 2, EDGE, EDGE + TREAD);
  for (const [z, y0, y1] of [[EDGE, -base / 2, 0.004], [EDGE + TREAD, -base, -base / 2 + 0.004]]) k.box('deck', DX0, DX1, y0, y1, z - 0.004, z + 0.022, { tint: '#efe4dc', gain: 1.3, seg: 0.35, turn: true, grime: [0.8, 0.2] }); k.box('deck', DX1 - 0.03, DX1 - 0.002, ground, 0, -0.4, EDGE, { tint: '#efe4dc', gain: 1.3, seg: 0.35, grime: [0.8, 0.2] }); k.box('deck', DX0 + 0.002, DX0 + 0.03, ground, 0, 0, EDGE, { tint: '#efe4dc', gain: 1.3, seg: 0.35, grime: [0.8, 0.2] });

  // ---------- green posts ----------
  for (const [a, b] of [[4.22, 4.53], [7.78, 8.1]]) { box('plaster', a, b, 0, 3.05, -0.1, 0.22, { tint: TEAL, bevel: 0.012, seg: 0.2, grime: [0.8, 0.1], skip: 'y-' }); }
  paint(TEAL, 0, 0.3, 0, 3.05, -0.35, 0.1, [0.8, 0.1]);

  // ---------- the open entrance bay: cream surround, glass either side of the way in ----------
  const G = -0.75; // how far back the glass line sits: guess
  box('plaster', 4.2, 8.2, 2.62, 3.05, G - 0.1, 0.05, { tint: CREAM, seg: 0.25, grime: [0.3, 0.1] });
  for (const [a, b] of [[4.53, 4.78], [7.5, 7.78]]) box('plaster', a, b, base, 2.62, G - 0.1, G + 0.12, { tint: CREAM, seg: 0.25, grime: [0.6, 0.1], skip: 'y-' });
  const frame = (x0: number, x1: number, y0: number, y1: number) => box('paint', x0, x1, y0, y1, G - 0.03, G + 0.03, { tint: '#6b4a30', bevel: 0.005 });
  const pane = (x0: number, x1: number, y0: number, y1: number, z = G, film = 0) => k.sheet('glass', 1, 1, (u, v) => [x0 + (x1 - x0) * u, h(y0 + (y1 - y0) * v), z], { uv: (u, v) => [u, v], grime: [film, film] });
  const E0 = 5.55, E1 = 7.0; frame(4.78, 7.5, 2.55, 2.62); frame(4.78, 7.5, 2.38, 2.43); for (const x of [4.78, E0 - 0.05, E1, 7.45]) frame(x, x + 0.05, base, 2.55); frame(4.83, E0 - 0.05, base, 0.42); frame(E1 + 0.05, 7.45, base, 0.42);
  pane(4.83, E0 - 0.05, 0.42, 2.38); pane(E1 + 0.05, 7.45, 0.42, 2.38); pane(4.83, 7.45, 2.43, 2.55);

  // ---------- the left bay, mostly behind palms: glazing pattern is a guess ----------
  box('plaster', 0.3, 4.22, 0, 0.75, -0.42, -0.22, { tint: CREAM, seg: 0.25, grime: [0.8, 0.2] }); box('stone', 0.3, 4.22, 0.75, 0.79, -0.46, -0.18, { bevel: 0.008 }); box('plaster', 0.3, 4.22, 2.62, 3.05, -0.42, 0.05, { tint: CREAM, seg: 0.25, grime: [0.3, 0.1] });
  for (let i = 0; i <= 4; i++) { const x = 0.3 + i * 0.96; box('paint', x, x + 0.055, 0.79, 2.62, -0.35, -0.29, { tint: '#6b4a30', bevel: 0.005 }); } box('paint', 0.3, 4.2, 2.3, 2.35, -0.35, -0.29, { tint: '#6b4a30', bevel: 0.005 }); pane(0.33, 4.18, 0.79, 2.62, -0.32);

  // ---------- inside: dim and warm. Seen only through the doorway, so the furniture is a guess ----------
  const B = -6, T = 2.75;
  k.sheet('deck', 24, 16, (u, v) => [0.1 + (W - 0.2) * u, 0.006, B + (-0.45 - B) * v], { flip: true, tint: '#c8a888', uv: (u, v) => [5.5 * v, (W - 0.2) * u] }); k.sheet('plaster', 20, 14, (u, v) => [0.1 + (W - 0.2) * u, h(T), B + (-0.1 - B) * v], { tint: '#3c352f', uv: (u, v) => [8 * u, 5 * v] });
  k.sheet('plaster', 28, 8, (u, v) => [0.1 + (W - 0.2) * u, h(base + (T - base) * v), B], { tint: '#a27c56', uv: (u, v) => [8 * u, 2.6 * v] });
  k.sheet('plaster', 16, 8, (u, v) => [0.1, h(base + (T - base) * v), B + (-0.42 - B) * (1 - u)], { tint: '#80624a', uv: (u, v) => [5 * u, 2.6 * v] }); k.sheet('plaster', 16, 8, (u, v) => [W - 0.1, h(base + (T - base) * v), B + (-0.42 - B) * u], { tint: '#80624a', uv: (u, v) => [5 * u, 2.6 * v] });
  box('veneer', 4.4, 7.9, base, 1.4, -5.2, -4.6, { tint: '#6b4a30', seg: 0.3 }); box('stone', 4.35, 7.95, 1.4, 1.44, -5.25, -4.55, { bevel: 0.006 });
  for (let s = 0; s < 4; s++) { const y = 1.5 + s * 0.3; box('veneer', 4.5, 7.8, y - 0.025, y, B + 0.02, B + 0.28, { tint: '#5d4029' }); for (let x = 4.58; x < 7.72; x += 0.1 + r() * 0.05) { const q = 0.03 + r() * 0.012, t = 0.14 + r() * 0.08; k.turned('paint', x, h(y), B + 0.15, [[q, 0], [q, t * 0.62], [q * 0.4, t * 0.78], [q * 0.4, t]], { tint: ['#4d6b3a', '#8a5a2a', '#c9b98a', '#5d2a22', '#d9d5ca', '#34484a'][Math.floor(r() * 6)], round: 8 }); } }
  const bulb = (x: number, y: number, z: number, power: number, top: number) => { k.tube('paint', [[x, h(top), z], [x, h(y) + 0.05, z]], 0.004, { tint: DARK, round: 4 }); k.turned('glow', x, h(y), z, [[0, -0.045], [0.028, -0.028], [0.034, 0], [0.016, 0.05]], { tint: '#ffc77a', gain: 3, round: 10 }); lamp([x, h(y), z], [1, 0.72, 0.42], power); };
  /** Black wire lantern: a small square above and below a wide one. */
  const lantern = (x: number, y: number, z: number, turn: number) => {
    bulb(x, y, z, 0.5, 2.8); const lv = [[0.12, 0.075], [0, 0.15], [-0.13, 0.06]].map(([dy, q]) => [0, 1, 2, 3].map((i): P3 => { const a = turn + (i * Math.PI) / 2; return [x + Math.cos(a) * q, h(y) + dy, z + Math.sin(a) * q]; }));
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; for (const l of lv) k.tube('paint', [l[i], l[n]], 0.007, { tint: '#151413', round: 4 }); k.tube('paint', [lv[0][i], lv[1][i]], 0.007, { tint: '#151413', round: 4 }); k.tube('paint', [lv[1][i], lv[2][i]], 0.007, { tint: '#151413', round: 4 }); }
  };
  for (const [x, t] of [[5.36, 0.3], [6.95, 1.0], [3.78, 0.5], [3.42, 0.1], [2.0, 0.8], [0.9, 0.2]]) lantern(x, 2.36, 0.6, t);
  for (const [x, z] of [[5.3, -1.5], [6.1, -2.2], [7.2, -1.3], [7.35, -1.5], [1.5, -1.4], [3.0, -1.8], [6.0, -3.8], [7.2, -4.2], [2.4, -3.8]]) bulb(x, 2.2 + (r() - 0.5) * 0.16, z, 0.36, T);
  put('table-set', 1.6, 0.008, -1.9, 0.05, 1, true); put('table-set', 3.2, 0.008, -2.6, 1.5, 1, true); put('table-set', 1.6, 0.008, -4.2, -0.1, 1, true);

  // ---------- the signboard ----------
  const S = 0.26, TOP_Y = 4.29; box('paint', -0.14, 9.03, 3.01, TOP_Y - 0.01, 0.02, S - 0.012, { tint: '#17120f' });
  for (let i = 0; i < 10; i++) { const y0 = 3 + i * 0.129; for (const [a, b] of [[-0.15, 1.55 + (i % 2) * 0.02], [1.56 + (i % 2) * 0.02, 5.32], [5.325, 9.04]]) k.move(0, h(y0), 0, () => k.box('deck', a, b, 0, 0.123, 0.03, S, { bevel: 0.004, seg: 0.3, turn: true, grime: [0.1, 0.15], tint: ['#d0bcb8', '#dccac4', '#c0aca8'][Math.floor(r() * 3)], gain: 1.7 })); }
  const sx = (x: number) => -0.15 + x / SIGN_UNITS, sy = (y: number) => h(TOP_Y) - (y * 1.032) / SIGN_UNITS, at = (x: number, y: number): [number, number] => [sx(x), sy(y)];
  k.solid(sandoz(at), S + 0.012, 0.09, { tint: '#ffd400', gain: 1.25 }, { tint: '#d3a000' }); k.solid(cafe(at), S + 0.012, 0.1, { tint: '#f4143c', gain: 1.15 }, { tint: '#bd0229' }, 0.028);
  k.letters('PAN ASIAN, CONTINENTAL & MODERN INDIAN', sx(899), sy(256), S + 0.006, 1011 / SIGN_UNITS, (39 * 1.032) / SIGN_UNITS, 0.03, { tint: '#e8063a' }, { tint: '#a5062c' });
  const LX = sx(276), LY = sy(126), LR = 0.545, q = rect('logo'); k.at(new Matrix4().makeTranslation(LX, LY, S).multiply(new Matrix4().makeRotationX(Math.PI / 2)), () => k.turned('metal', 0, 0, 0, [[LR, 0], [LR, 0.1], [LR - 0.008, 0.108]], { tint: '#4a4648', round: 56 }));
  const disc = (n: typeof q, x: number, y: number, z: number, R: number) => k.sheet('print', 48, 3, (u, v) => { const a = -u * Math.PI * 2; return [x + Math.cos(a) * R * v, y + Math.sin(a) * R * v, z]; }, { uv: (u, v) => { const a = -u * Math.PI * 2; return [n[0] + n[2] * (0.5 + Math.cos(a) * v * 0.495), n[1] + n[3] * (0.5 + Math.sin(a) * v * 0.495)]; } });
  disc(q, LX, LY, S + 0.11, LR - 0.004);

  // ---------- two grey awnings ----------
  const CLOTH = '#525d58', rv = rect('valance'), top = h(3.0), reach = 1.05, drop = 0.24, skirt = 0.24;
  for (const [a, b, mid] of [[-0.33, 4.53, 1.95], [4.63, 9.45, 7.0]]) {
    const cloth = (u: number, v: number, lift: number): P3 => [a + (b - a) * u, top - drop * v - 0.018 * Math.sin(v * Math.PI) * (1 + 0.6 * Math.sin(u * 23)) + lift, 0.2 + reach * v];
    k.sheet('fabric', 36, 8, (u, v) => cloth(u, v, 0.004), { tint: CLOTH, flip: true, grime: [0.9, 0.6], uv: (u, v) => [(b - a) * u, reach * v] }); k.sheet('fabric', 36, 8, (u, v) => cloth(u, v, -0.004), { tint: CLOTH, uv: (u, v) => [(b - a) * u, reach * v] });
    // The skirt has a scalloped hem, piped in white.
    const hem = (u: number, v: number): P3 => { const x = a + (b - a) * u; return [x, top - drop - skirt * (1 - v) + 0.022 * Math.abs(Math.sin(x * 13)) * (1 - v), 0.2 + reach + (0.02 * Math.sin(x * 4.1) + 0.03) * (1 - v)]; };
    k.sheet('print', 150, 2, hem, { grime: [0.5, 0.1], uv: (u, v) => [rv[0] + rv[2] * Math.min(1, Math.max(0, 0.5 + (a + (b - a) * u - mid) / 5.0)), rv[1] + rv[3] * v] }); k.sheet('fabric', 150, 2, (u, v) => { const p = hem(u, v); p[2] -= 0.004; return p; }, { tint: CLOTH, flip: true });
    k.tube('paint', Array.from({ length: 151 }, (_, i) => hem(i / 150, 0)), 0.005, { tint: '#d9d6cc', round: 4 }); k.tube('paint', [[a, top - drop, 1.24], [b, top - drop, 1.24]], 0.02, { tint: '#c9c9c4' });
    for (const x of [a + 0.05, (a + b) / 2, b - 0.05]) k.tube('paint', [[x, top - 0.02, 0.22], [x, top - 0.2, 0.6], [x, top - drop - 0.01, 1.23]], 0.014, { tint: '#9b9b96' });
  }

  // The loose end of the left awning has flopped over and shows its pale back; a bright metal cassette runs along the top of both.
  k.sheet('fabric', 5, 5, (u, v) => { const a = 0.55 * u * (1 - v); return [4.53 - a, top - 0.03 - 0.44 * v - 0.2 * a, 0.36 + 0.9 * v + 0.05 * Math.sin(u * 3)]; }, { both: true, tint: '#c9c7c0' });
  for (const [a, b] of [[-0.33, 4.5], [4.66, 9.45]]) box('metal', a, b, 2.95, 3.03, 0.2, 0.32, { tint: '#c9c8c6', bevel: 0.02 });

  // ---------- low windows above the sign: brown slats behind glass ----------
  paint(WHITE, 0, 0.6, 4.2, 5.2, -0.3, 0, [0.4, 0.8]); paint(WHITE, 4.05, 4.45, 4.2, 5.2, -0.3, 0.03, [0.4, 0.8]); paint(WHITE, 7.78, W, 4.2, 5.2, -0.3, 0.03, [0.4, 0.8]); paint(CREAM, 0, W, 2.95, 4.3, -0.3, 0); paint('#cfc5ae', 0, W, 5.2, 5.5, -0.3, 0.1, [0.9, 0.8]);
  for (const [a, b] of [[0.6, 4.05], [4.45, 7.78]]) {
    for (let y = 4.3; y < 5.2; y += 0.075) k.move(0, h(y), -0.17, () => k.box('veneer', a, b, -0.003, 0.003, -0.036, 0.036, { tint: '#a08268', bevel: 0.002, seg: 0.6, turn: true }), 0, 0.75);
    for (const x of [a, (a + b) / 2, b - 0.04]) box('metal', x, x + 0.04, 4.3, 5.2, -0.1, -0.05, { tint: '#8a857c' }); pane(a, b, 4.3, 5.2, -0.07, 0.3); k.sheet('paint', 1, 1, (u, v) => [a + (b - a) * u, h(4.25 + v), -0.32], { tint: '#2f2822' });
  }
  k.tube('paint', [[4.2, h(5.1), 0.03], [4.2, h(5.12), 0.2]], 0.012, { tint: DARK }); box('paint', 4.1, 4.32, 5.0, 5.16, 0.18, 0.28, { tint: DARK, bevel: 0.01 });

  // ---------- seven AC units on an iron rack ----------
  for (const z of [0.12, 0.62]) box('metal', -0.1, W + 0.1, 5.72, 5.76, z, z + 0.04, { tint: IRON }); for (const z of [0.6]) box('metal', -0.1, W + 0.1, 5.5, 5.53, z, z + 0.03, { tint: IRON });
  for (let x = 0; x <= W; x += 1.17) { box('metal', x, x + 0.035, 5.72, 5.76, 0, 0.66, { tint: IRON }); k.tube('metal', [[x + 0.02, h(5.4), 0.02], [x + 0.02, h(5.73), 0.62]], 0.016, { tint: IRON }); box('metal', x, x + 0.03, 5.5, 5.74, 0.6, 0.63, { tint: IRON }); }
  box('brick', 0, W, 5.5, 6.0, -0.4, -0.25, { tint: SALMON, grime: [0.6, 0.4] }); k.sheet('paint', 1, 1, (u, v) => [W * u, h(5.9 + 0.75 * v), -0.55], { tint: '#1a1715' });
  for (let i = 0; i < 9; i++) { const x = (i * (W - 0.16)) / 8; paint(PINK, x, x + 0.16, 5.5, 6.6, -0.45, 0.06); if (i === 4 || i === 5) for (let y = 6.0; y < 6.6; y += 0.13) for (let u = x + 0.18; u < x + 0.98; u += 0.16) box('paint', u, u + 0.15, y, y + 0.12, -0.5, -0.47, { tint: ['#3f6a50', '#54806a', '#2f5440'][Math.floor(r() * 3)], bevel: 0.004 }); }
  const unit = (x: number, y: number, z: number, turn: number) => aircon(k, x, y, z, turn, { tint: ['#d9d2c4', '#cfc7b8', '#e0dacd'][Math.floor(r() * 3)], spin: x, badge: rect('lg') });
  [0.5, 1.55, 2.9, 4.05, 5.2, 6.35, 7.5].forEach((x, i) => {
    unit(x, h(5.76), 0.36, (r() - 0.5) * 0.09); const p = x + 0.36;
    k.tube('paint', [[p, h(6.1), 0.25], [p + 0.05, h(6.0), 0.08], [p + 0.06, h(5.6), 0.05], [p + 0.02 - r() * 0.2, h(5.3), 0.12], [p - 0.1, h(5.22), 0.12]], 0.02, { tint: '#cfcabd', round: 7 }); k.tube('paint', [[p - 0.05, h(5.9), 0.3], [p + 0.02, h(5.6), 0.66], [p + 0.04, h(5.05 - r() * 0.4), 0.3]], 0.008, { tint: '#2e3540', round: 5 });
  });

  // ---------- the T.I.M.E. banner, slack between its ropes ----------
  const flex = (u: number, v: number): P3 => { const x = 0.2 + 7.95 * u; return [x, h(6.55 + 1.25 * v) - 0.03 * Math.sin(u * Math.PI) * v, 0.34 + 0.018 * Math.sin(u * 17 + v * 2) + 0.012 * Math.sin(u * 41 + v * 5)]; }, bn = rect('banner');
  k.sheet('print', 60, 6, flex, { grime: [0.45, 0.25], uv: (u, v) => [bn[0] + bn[2] * u, bn[1] + bn[3] * v] }); k.sheet('fabric', 30, 4, (u, v) => { const p = flex(u, v); p[2] -= 0.005; return p; }, { flip: true, tint: '#d8c67a' });
  for (const y of [6.56, 7.79]) k.tube('metal', [[0.1, h(y), 0.31], [W, h(y), 0.31]], 0.018, { tint: '#6a6560' }); for (let x = 0.3; x < W; x += 1.55) k.tube('metal', [[x, h(7.79), 0.31], [x, h(7.79), 0]], 0.015, { tint: '#6a6560' });

  // ---------- red concrete frame: a low row of openings, then a tall row with fins ----------
  const hole = (x0: number, x1: number, y0: number, y1: number, deep: number) => { box('plaster', x0, x1, y0, y0 + 0.03, -deep, 0.02, { tint: SALMON, grime: [0.9, 0.9] }); box('plaster', x0, x1, y1 - 0.03, y1, -deep, 0.02, { tint: SALMON }); };
  paint(PINK, 0, W, 6.5, 8.28, -0.3, 0.02, [0.3, 0.7]); paint(PINK, -0.05, W + 0.05, 7.86, 8.28, 0, 0.32, [0.7, 0.4]); paint(PINK, 0, W, 9.1, 9.5, -0.9, 0.3, [0.7, 0.5]); paint(PINK, 0, W, 11.55, 11.9, -0.9, 0.3, [0.8, 0.4]);
  for (const x of [0, W / 2 - 0.17, W - 0.34]) paint(PINK, x, x + 0.34, 8.2, 12.3, -0.9, 0.36, [0.3, 0.5]);
  for (const bay of [0.34, W / 2 + 0.17]) {
    const bw = W / 2 - 0.51; paint(PINK, bay + bw / 2 - 0.05, bay + bw / 2 + 0.05, 8.28, 9.1, -0.9, 0.2); hole(bay, bay + bw, 8.28, 9.1, 0.9); box('plaster', bay, bay + bw, 8.28, 9.1, -0.95, -0.88, { tint: '#c87a66', grime: [0.8, 0.4] });
    hole(bay, bay + bw, 9.5, 11.55, 0.9);
    // Fins stand a little askew, which is what gives the front its rhythm.
    for (let i = 1; i < 4; i++) { const x = bay + (bw * i) / 4; k.move(x, 0, -0.32, () => { box('plaster', -0.035, 0.035, 9.5, 11.55, -0.55, 0.55, { tint: SALMON, bevel: 0.01, seg: 0.3, grime: [0.6, 0.3] }); box('plaster', -0.04, 0.04, 9.5, 11.55, 0.545, 0.57, { tint: PINK }); }, -0.2); }
    // Windows and curtains behind the fins.
    box('brick', bay, bay + bw, 9.5, 10.1, -0.95, -0.7, { tint: '#e08a72', grime: [0.9, 0.5] }); paint(PINK, bay, bay + bw, 10.1, 10.25, -0.95, -0.62); for (let i = 0; i < 10; i++) box('fabric', bay + (bw * i) / 10 + 0.01, bay + (bw * (i + 1)) / 10 - (r() < 0.3 ? 0.12 : 0.02), 10.25, 11.55, -1.02 - (i % 2) * 0.02, -1.0 - (i % 2) * 0.02, { tint: ['#b9ab96', '#a3937d', '#c8bda9'][i % 3] });
    pane(bay, bay + bw, 10.25, 11.55, -0.9, 0.05); k.sheet('paint', 1, 1, (u, v) => [bay + bw * u, h(10.1 + 1.5 * v), -1.2], { tint: '#2a2521' }); k.box('paint', bay, bay + bw, h(11.52), h(11.6), -1.25, -0.8, { tint: '#8a4a3c' });
    paint(PINK, bay + bw / 2 - 0.05, bay + bw / 2 + 0.05, 11.9, 12.3, -0.5, 0.2);
  }
  paint(PINK, 0, W, roof + base - 0.02, 12.42, -0.9, 0.3, [0.5, 0.6]); box('plaster', 0, W, 11.9, 12.3, -0.55, -0.5, { tint: '#c87a66', grime: [0.6, 0.4] });
  // Flaked paint along the beams.
  for (let i = 0; i < 90; i++) { const [y, z] = [[8.28, 0.324], [7.86, 0.324], [9.5, 0.304], [9.1, 0.304], [11.9, 0.304], [11.55, 0.304]][i % 6], x = r() * (W - 0.2), a = i === 7 ? 0.17 : 0.01 + r() ** 3 * 0.07, b = i === 7 ? 0.2 : 0.008 + r() ** 2 * 0.03, dn = i % 2 ? 1 : -1, n = 7; k.sheet('paint', n, 1, (u, v) => [x + (u - 0.5) * 2 * a * (0.6 + 0.4 * v), h(y) + dn * (0.012 + b * v * (0.4 + 0.6 * Math.abs(Math.sin(u * 9 + i)))), z], { flip: dn < 0, tint: '#d9b9ac' }); }
  const bd = rect('board'); k.panel(bd, 0.95, W - 0.05, h(12.42), h(13.35), 0.42, { grime: [0.5, 0.2], seg: 0.4 }); box('metal', 0.93, W - 0.03, 12.4, 13.37, 0.36, 0.415, { tint: '#9a958a' }); for (let x = 1.1; x < W; x += 1.35) k.tube('metal', [[x, h(13.2), 0.36], [x, h(12.35), -0.8]], 0.02, { tint: IRON }); paint(CREAM, 0, 0.9, 12.42, 13.1, -0.3, 0.2, [0.4, 0.9]);
  // Brackets with nothing on them, the dish and the tall AC past the corner.
  k.at(new Matrix4().makeTranslation(W + 0.35, h(6.3), 0.35).multiply(new Matrix4().makeRotationY(-0.35)).multiply(new Matrix4().makeRotationX(1.62)), () => { k.sheet('paint', 24, 5, (u, v) => [Math.cos(u * 6.2832) * 0.34 * v, 0.1 * v * v, Math.sin(u * 6.2832) * 0.43 * v], { both: true, tint: '#a08c72', grime: [0.9, 0.7] }); const an = rect('airtel'); k.sheet('print', 24, 4, (u, v) => { const a = u * 6.2832; return [Math.cos(a) * 0.33 * v, 0.1 * v * v + 0.004, Math.sin(a) * 0.42 * v]; }, { both: true, uv: (u, v) => { const a = u * 6.2832; return [an[0] + an[2] * (0.5 + Math.cos(a) * v * 0.49), an[1] + an[3] * (0.5 - Math.sin(a) * v * 0.49)]; } }); k.tube('metal', [[0, 0.09, 0.4], [0, 0.4, 0.3]], 0.01, { tint: IRON }); }); k.tube('metal', [[W, h(5.9), 0.1], [W + 0.3, h(6.0), 0.2], [W + 0.35, h(6.28), 0.33]], 0.018, { tint: IRON });
  box('metal', 8.4, 8.8, 4.3, 5.15, 0.05, 0.2, { tint: '#77746c', bevel: 0.01 }); for (const x of [8.38, 8.78]) box('paint', x, x + 0.04, 4.25, 5.2, 0.04, 0.24, { tint: '#d5d2c8' }); box('paint', 8.38, 8.82, 5.16, 5.2, 0.04, 0.24, { tint: '#d5d2c8' });

  // ---------- wires: a thick tangle on the left, loose runs across ----------
  for (let i = 0; i < 16; i++) { const y = 4.6 + r() * 1.5, z = 0.05 + r() * 0.2; k.wire([-1.5 - r() * 0.4, h(y + (r() - 0.5) * 0.7), z], [0.15 + r() * 0.4, h(y), z], 0.08 + r() * 0.3, 0.006 + r() * 0.007); } for (let i = 0; i < 5; i++) k.wire([0.1, h(5.2 + r() * 0.5), 0.13], [W + 0.4 + r(), h(5.2 + r() * 0.6), 0.16 + r() * 0.1], 0.12 + r() * 0.28, 0.006 + r() * 0.004);
  k.tube('paint', Array.from({ length: 14 }, (_, i) => [0.24 + 0.09 * Math.cos(i * 0.97), h(4.9) + 0.15 * Math.sin(i * 0.97), 0.1 + i * 0.002] as P3), 0.008, { tint: DARK }); k.wire([3, h(7.85), 0.34], [W + 0.6, h(6.9), 0.4], 0.14, 0.006);

  // ---------- out front ----------
  // Host stand with the green roundel.
  k.box('veneer', 6.98, 7.74, 0.034, 0.98, 0.62, 1.0, { tint: '#e0a878', bevel: 0.006, seg: 0.25, turn: true }); k.box('veneer', 6.94, 7.78, 0.98, 1.01, 0.58, 1.03, { tint: '#d09868', turn: true }); disc(rect('podium'), 7.36, 0.53, 1.004, 0.27);
  // The big menu board and the smaller picture menu on easels.
  const easel = (x: number, z: number, turn: number, w: number, y0: number, y1: number, name: 'menu' | 'hotels') => k.move(x, ground + 0.004, z, () => {
    k.move(0, 0, 0, () => { k.panel(rect(name), -w / 2, w / 2, y0, y1, 0.013, { seg: 0.3 }); k.box('paint', -w / 2 - 0.008, w / 2 + 0.008, y0 - 0.008, y1 + 0.008, -0.006, 0.011, { tint: '#e9e6dc', bevel: 0.003 }); for (const s of [-1, 1]) k.move(s * w * 0.3, 0, -0.025, () => k.box('veneer', -0.018, 0.018, 0, y1 + 0.1, -0.012, 0.012, { tint: '#9a6b42' })); k.box('veneer', -w * 0.42, w * 0.42, y0 - 0.045, y0 - 0.012, -0.03, 0.045, { tint: '#9a6b42', turn: true }); }, 0, -0.17); k.move(0, 0, -0.62, () => k.box('veneer', -0.016, 0.016, 0, y1, -0.012, 0.012, { tint: '#8a5f3a' }), 0, 0.24);
  }, turn);
  easel(2.5, 1.75, 0.08, 0.96, 0.16, 1.6, 'menu'); easel(3.36, 1.66, -0.04, 0.62, 0.52, 1.38, 'hotels');
  k.turned('glow', 2.62, ground + 1.4, 1.5, [[0, -0.02], [0.03, 0], [0.012, 0.04]], { tint: '#ffd27a', gain: 2.4, round: 10 }); // the clip-on lamp seen on the board
  // Palms in terracotta crowd the left bay.
  put('palm', 0.35, ground, 0.75, 0.3, 1.2); put('palm', 1.35, ground, 0.62, 2.1, 1.32); put('palm', 2.35, ground, 0.45, 4.0, 1.25); put('palm', -0.45, ground, 1.15, 5.2, 0.95); put('palm', 3.2, ground, 0.5, 1.2, 1.05);
  const G2 = ground; pot(k, ground, -0.35, 1.75, 0.24, 0.36, '#8d4636'); bush(k, -0.35, G2 + 0.75, 1.75, 0.3, 0.32, 170, 0.1); pot(k, ground, 0.62, 1.55, 0.27, 0.42, '#84402f'); bush(k, 0.62, G2 + 0.95, 1.55, 0.34, 0.42, 260, 0.1, ['#3f6427', '#527a30', '#6d8f3c']); pot(k, ground, 1.62, 1.5, 0.29, 0.45, '#8a4433'); put('palm-loose', 1.45, G2 + 0.1, 1.45, 2.6, 1.05);
  // Either side of the way in.
  pot(k, ground, 4.0, 1.62, 0.24, 0.5, '#e6e3dc', 0.1); bush(k, 4.0, G2 + 0.78, 1.62, 0.33, 0.27, 300, 0.1, ['#7fae3c', '#93bd4a', '#6a9a34', '#a9c95c']); bush(k, 3.92, G2 + 1.2, 1.5, 0.27, 0.28, 200, 0.09, ['#4c7a2d', '#5d8a34', '#3f6427']); pot(k, ground, 5.0, 1.86, 0.17, 0.3, '#17181a'); put('palm-loose', 5.0, G2 + 0.02, 1.86, 0.9, 0.62);
  pot(k, ground, 8.78, 0.95, 0.25, 0.55, '#e6e3dc', 0.08); bush(k, 8.75, G2 + 1.15, 0.9, 0.26, 0.55, 300, 0.07, ['#5d8a34', '#7a9f3c', '#4c7a2d']); bush(k, 8.72, G2 + 2.0, 0.75, 0.25, 0.5, 240, 0.065, ['#6f9a3c', '#8fb04a']); pot(k, ground, 8.1, 1.02, 0.14, 0.28, '#17181a', 0, 0.034); bush(k, 8.1, 0.46, 1.02, 0.2, 0.16, 120, 0.09); pot(k, ground, 8.45, 1.78, 0.17, 0.32, '#17181a'); bush(k, 8.45, G2 + 0.5, 1.78, 0.25, 0.17, 150, 0.1);
  // Climbers down the posts.
  for (const [px, lo, hi, n] of [[4.62, 1.75, 2.75, 90], [8.2, 1.7, 2.85, 110]]) { k.leaves(n, 0.07, ['#8fb040', '#a8bf55', '#6f9a3c'], (e) => { const t = e(); return { p: [px + 0.1 * (e() - 0.5) + 0.04 * Math.sin(t * 9), h(lo + (hi - lo) * t), 0.26 + 0.05 * e()], away: [e() - 0.5, -0.6, 0.6] }; }); k.tube('paint', Array.from({ length: 12 }, (_, i) => [px + 0.04 * Math.sin((i / 11) * 9), h(lo + ((hi - lo) * i) / 11), 0.26] as P3), 0.005, { tint: '#6c7440', round: 4 }); }
  for (const x of [9.2, 9.78]) k.turned('paint', x, ground + 0.004, 1.35, [[0.045, 0], [0.045, 0.78], [0.036, 0.8], [0, 0.805]], { tint: '#cfcdc6', round: 14, grime: [0.9, 0.2] });
  for (let i = 0; i < 60; i++) { const x = r() * (W + 2) - 1, z = 1.7 + r() * 0.9, a = r() * 6.3, l = 0.02 + r() * 0.02, c = Math.cos(a), s = Math.sin(a); k.sheet('leaf', 2, 2, (u, v) => { const p = (u - 0.5) * 2 * l, w = (v - 0.5) * 2 * l * 0.36 * (1 - (u * 2 - 1) ** 2 * 0.9); return [x + p * c - w * s, ground + 0.01 + 0.006 * (u * 2 - 1) ** 2, z + p * s + w * c]; }, { flip: true, tint: ['#a9813c', '#8a6a35', '#77803a'][i % 3] }); }

  // ---------- the left end: a green light box over the lane, with an AC unit on a bracket above it ----------
  { const lb = rect('lightbox'), x = -0.34, z0 = 0.3, z1 = 1.95, y0 = 3.08, y1 = 3.38; box('metal', x - 0.05, x + 0.05, y0 - 0.02, y1 + 0.02, z0 - 0.02, z1 + 0.02, { tint: '#3b3a38', bevel: 0.006 });
    for (const s of [1, -1]) k.sheet('print', 6, 1, (u, v) => [x + s * 0.053, h(y0 + (y1 - y0) * v), s > 0 ? z1 + (z0 - z1) * u : z0 + (z1 - z0) * u], { flip: false, gain: 1.7, uv: (u, v) => [lb[0] + lb[2] * u, lb[1] + lb[3] * v] });
    for (const z of [0.5, 1.3]) k.tube('metal', [[x, h(y1), z], [-0.1, h(4.1), 0.1]], 0.012, { tint: IRON });
    k.at(new Matrix4().makeTranslation(-0.52, h(3.62), 0.42).multiply(new Matrix4().makeScale(0.8, 0.95, 0.95)), () => unit(0, 0, 0, 0)); for (const z of [0.25, 0.6]) box('metal', -0.86, -0.1, 3.58, 3.62, z, z + 0.04, { tint: IRON }); }
  // The upper floors stand forward of the wall behind, so their sides close the gap.
  for (const x of [0.004, W - 0.024]) paint(CREAM, x, x + 0.02, 0, roof + base, -0.52, -0.02, [0.6, 0.7]);

  const solid = (x0: number, x1: number, z0: number, z1: number, y1: number) => blocks.push({ box: [x0, x1, z0, z1], y0: ground, y1 });
  solid(0, 4.53, -0.6, 0.1, 2.6); solid(7.78, 8.2, -0.6, 0.2, 2.6);
  solid(-0.7, 3.65, 0, 1.8, 0.9); solid(1.95, 3.7, 1.0, 1.95, 1.1); solid(3.65, 4.18, 0, 1.9, 0.6); solid(4.82, 5.18, 1.66, 2.05, 0.4); solid(6.9, 7.8, 0, 1.05, 1); solid(7.78, 8.3, 0, 1.2, 0.5); solid(8.25, 8.65, 1.58, 1.98, 0.3); solid(8.35, 9.05, 0, 1.25, 0.6); for (const x of [9.2, 9.78]) solid(x - 0.06, x + 0.06, 1.29, 1.41, 0.7);
  return { kit: k, props, lamps, blocks };
}

export const SANDOZ: Design = {
  name: 'Cafe Sandoz', width: SANDOZ_WIDTH, line: { x: -0.05, z: 0.26 }, base: BASE, signs: ['up-time-coaching'], sheet: N, paint: paintPrints, build,
  floors: [{ box: [4.2, 8.35, -0.52, 1.25], y: BASE, surface: 'tile' }],
  steps: [{ x: 6, z: 1.25, y: BASE, width: 1.6, risers: 2, riser: 0.15, tread: 0.32, surface: 'concrete' }],
};
