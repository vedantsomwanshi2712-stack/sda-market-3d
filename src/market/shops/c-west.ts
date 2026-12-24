/**
 * The garden side of block C: Labneh, the shutter of Indiadens beside it, lenskart.com and the concrete floors above them and Kenangan.
 * Labneh's glass and inside are guesses.
 */
import type { P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { printer, type Area } from '../print';
import { Bench, line, poly, sheetOf, terrace, type Outline } from './common';
import { paintKenangan } from './kenangan';
import lens from './marks/lenskart.json';

// ---------------------------------------------------------------- lenskart.com
const LN = 1024, LA: Record<string, Area> = { tv: [0, 0, 420, 250], next: [424, 0, 260, 120], post1: [0, 254, 200, 300], post2: [204, 254, 200, 300], wall: [424, 124, 590, 430], labneh: [0, 560, 640, 180], menu: [644, 560, 370, 250], hang: [0, 744, 420, 150] };
function paintLens(c: CanvasRenderingContext2D) {
  const { area, fit, r, box } = printer(c, LA);
  const face = (x: number, y: number, s: number, tone: string, hair: string) => { c.fillStyle = hair; c.beginPath(); c.ellipse(x, y - s * 0.12, s * 0.5, s * 0.62, 0, 0, 7); c.fill(); c.fillStyle = tone; c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.4, s * 0.52, 0, 0, 7); c.fill(); c.strokeStyle = '#1a1a1c'; c.lineWidth = s * 0.05; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * s * 0.19, y, s * 0.15, s * 0.12, 0, 0, 7); c.stroke(); } };
  const specs = (x: number, y: number, s: number, ink: string) => { c.strokeStyle = ink; c.lineWidth = s * 0.09; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * s * 0.3, y, s * 0.24, s * 0.18, 0, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x - s * 0.07, y - 2); c.lineTo(x + s * 0.07, y - 2); c.stroke(); };
  area('tv', '#dfe6ea', 1, (w, h) => { box(0, 0, w * 0.62, h, '#c7cfd4'); specs(w * 0.3, h * 0.45, 190, '#17181a'); box(w * 0.62, 0, w, h * 0.5, '#3a8fc4'); box(w * 0.62, h * 0.5, w, h, '#0f5f92'); fit('BUY 1', w * 0.66, 24, w * 0.95, 58, '#fff', { font: 'rounded' }); fit('GET 1', w * 0.66, 68, w * 0.95, 102, '#ffe14a', { font: 'rounded' }); });
  area('next', '#c21f2c', 1, (w) => { fit('NEXT DAY', 20, 18, w - 20, 54, '#fff', { font: 'heavyItalic' }); fit('DELIVERY', 20, 64, w - 20, 100, '#fff', { font: 'heavyItalic' }); });
  area('post1', '#e8e4dc', 1, (w, h) => { face(w / 2, h * 0.42, 130, '#c98f68', '#2a1c16'); box(0, h * 0.78, w, h, '#0f3f6a'); fit('lenskart.com', 26, h * 0.84, w - 26, h * 0.93, '#fff', { font: 'bubble' }); });
  area('post2', '#f2c94a', 1, (w, h) => { specs(w / 2, h * 0.36, 150, '#6a2a1a'); fit('AIR', 40, h * 0.58, w - 40, h * 0.78, '#1a1a1c', { font: 'heavyItalic' }); fit('from 1500', 50, h * 0.84, w - 50, h * 0.91, '#1a1a1c', { font: 'rounded' }); });
  area('wall', '#f4f4f0', 1, (w, h) => { for (let j = 0; j < 7; j++) { box(0, 52 + j * 60, w, 56 + j * 60, '#c4c4be'); for (let i = 0; i < 9; i++) specs(38 + i * 64, 38 + j * 60, 46, ['#1a1a1c', '#6a3a22', '#2a4a7a', '#8a8a8e', '#a83a3a'][Math.floor(r() * 5)]); } });
  const labneh = (w: number, h: number, ink: string) => { const y0 = h * 0.24, y1 = h * 0.78, o = { font: 'bubble' as const }; fit('L', w * 0.08, y0, w * 0.17, y1, ink, o); fit('bneh', w * 0.36, y0, w * 0.92, y1, ink, o); c.fillStyle = '#ee6a2c'; c.beginPath(); const x = w * 0.26, s = h * 0.3; c.moveTo(x - s, y1); c.lineTo(x - s, y1 - s * 1.1); c.lineTo(x, y1 - s * 1.95); c.lineTo(x + s, y1 - s * 1.1); c.lineTo(x + s, y1); c.fill(); c.fillStyle = '#17171a'; c.beginPath(); c.arc(x, y1 - s * 0.55, s * 0.4, 0, 7); c.fill(); c.fillRect(x - s * 0.4, y1 - s * 0.55, s * 0.8, s * 0.55); };
  area('labneh', '#17171a', 1, (w, h) => { c.save(); c.translate(w * 0.2, h * 0.24); labneh(w * 0.54, h * 0.52, '#f4f4f1'); c.restore(); }); area('hang', '#aeb7bb', 1, (w, h) => { labneh(w, h, '#f7f7f5'); });
  area('menu', '#231c17', 1, (w, h) => { for (let i = 0; i < 3; i++) { fit(['WRAPS', 'BOWLS', 'DIPS'][i], 14 + i * 122, 14, 84 + i * 122, 32, '#ee8a4c', { font: 'rounded' }); for (let j = 0; j < 12; j++) { box(14 + i * 122, 46 + j * 16, 50 + i * 122 + r() * 40, 51 + j * 16, '#e9e2d4'); box(108 + i * 122, 46 + j * 16, 120 + i * 122, 51 + j * 16, '#e9e2d4'); } } });
}
const B0 = 0.45;
/** A loop of thick band, as the lenskart mark is drawn: two rings that cross in the middle. */
function rings(b: Bench, x: number, y: number, w: number, h: number, z: number) {
  const n = 64, at = (t: number): [number, number] => { const a = t * Math.PI * 2, d = 1 + Math.sin(a) ** 2; return [x + ((w / 2) * Math.cos(a)) / d ** 0.62, y + (h * 1.22 * Math.sin(a) * Math.cos(a)) / d ** 0.62]; }, mix = (t: number) => { const p = at(t)[0], s = (p - x) / w + 0.5, st: [number, number, number][] = [[0x3f, 0xa3, 0x3e], [0x1a, 0x9e, 0xc4], [0x2c, 0x8f, 0xb4], [0xe0, 0xc4, 0x34], [0xf0, 0xd0, 0x2c]], q = Math.min(3.999, Math.max(0, s * 4)), i = Math.floor(q), f = q - i; return '#' + st[i].map((v, k) => Math.round(v + (st[i + 1][k] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const T = h * 0.17; for (let i = 0; i < n; i++) { const over = i > n * 0.12 && i < n * 0.4 ? 0.012 : 0, P = [i / n, (i + 1) / n].map((t) => { const [px, py] = at(t), [qx, qy] = at(t + 0.002), l = Math.hypot(qx - px, qy - py), nx = -(qy - py) / l, ny = (qx - px) / l; return [[px + nx * T, py + ny * T], [px - nx * T, py - ny * T]] as [number, number][]; }); b.solids([poly([P[0][0], P[1][0], P[1][1], P[0][1]])], z, 0.045 + over, { skin: 'glow', tint: mix(i / n), gain: 1.05 }, { tint: '#245a5a' }); }
}
function buildLens(base: number): Shop {
  const b = new Bench(base, 61, sheetOf(LN, LA)), W = 3.79, S = 0.55, G = -0.35;
  b.box('metal', -0.42, W + 0.38, 3.25, 4.6, 0.02, S - 0.02, { tint: '#0d0f15' }); for (const [a, c] of [[-0.42, 1.12], [1.125, 2.66], [2.665, W + 0.38]]) b.box('paint', a, c, 3.25, 4.6, S - 0.03, S, { tint: '#1c2130', seg: 1 });
  b.raised(lens as Outline, S + 0.03, 0.06, { skin: 'glow', tint: '#eef1ff', gain: 1.35 }, { tint: '#55618a' }, (x, y) => [x - 0.42, y + 0.03]); rings(b, 2.04, 4.08, 1.32, 0.5, S + 0.02); for (const x of [0.6, 2, 3.4]) b.lamp(x, 3.6, S + 0.35, 0.2, [0.75, 0.85, 1]);
  // Dark blue piers, clear glass, a bright white shop
  for (const [a, c] of [[0, 0.32], [W - 0.42, W - 0.06]]) b.box('metal', a, c, 0, 3.25, -0.4, 0.1, { tint: '#1c2c48', seg: 0.8 }); b.box('paint', W - 0.06, W, 0, 3.25, -0.4, 0.14, { tint: '#d5e2de' }); b.box('paint', 0.32, W - 0.42, 3.0, 3.25, G - 0.05, 0.05, { tint: '#20262f' });
  b.glazing(0.32, W - 0.42, B0, 3.0, G, { tint: '#22252b', cols: [1.3, 2.35], w: 0.045 }); b.handle(1.42, 1.2, 2.2, G + 0.07); b.handle(2.24, 1.2, 2.2, G + 0.07);
  b.room(0.1, W - 0.1, B0, 3.15, -5.6, G - 0.03, { wall: '#f1f1ec', side: '#ecece6', floor: '#c9bfae', ceil: '#f5f4f0' }); b.print('wall', 0.6, 3.1, 1.0, 2.8, -5.55, { gain: 1.2 }); for (const x of [0.16, W - 0.5]) b.shelves(x, x + 0.34, 0.9, 2.7, -4.2, 5, ['#1a1a1c', '#6a3a22', '#2a4a7a', '#d9d9d4'], { deep: 1.8, wide: [0.05, 0.11] });
  b.board('tv', 1.35, 2.75, 1.95, 2.8, -2.4, -2.33, '#111'); b.lamp(2.05, 2.3, -2.0, 0.5, [0.85, 0.94, 1]); b.board('next', 1.7, 2.45, 1.5, 1.85, -2.38, -2.34, '#8a141e'); b.box('paint', 1.3, 2.8, B0, 1.42, -2.7, -2.25, { tint: '#f0efe9' }); for (const z of [-1.2, -2.8, -4.4]) b.tubeLight(0.6, 3.1, 3.13, z, 1.6);
  b.poster('post1', 0.42, 0.98, 1.0, 1.84, G - 0.03); b.poster('post2', 2.62, 3.2, 1.0, 1.87, G - 0.03);
  // The old white menu frame leaning by the pier, and pale marble steps
  b.box('paint', 0.35, 1.2, 1.2, 2.75, 0.02, 0.06, { tint: '#d9d5cc', grime: [0.5, 0.3] }); b.box('paint', 0.42, 1.13, 1.27, 1.95, 0.06, 0.064, { tint: '#efece4', grime: [0.4, 0.2] }); b.box('paint', 0.42, 1.13, 2.0, 2.68, 0.06, 0.064, { tint: '#efece4', grime: [0.3, 0.2] });
  b.level('marble', 0, W, G - 0.02, 0.36, B0, { tint: '#d9d2c6' }); b.box('marble', 0, W, 0, B0 - 0.002, 0.3, 0.37, { tint: '#e5ded2', grime: [0.5, 0.2] }); b.flight(1.1, W, 0.37, B0, 3, 0.29, 'marble', { tint: '#e5ded2' }); b.box('marble', 0, 1.08, 0, B0, 0.36, 0.95, { tint: '#d9d2c6', grime: [0.5, 0.2] });
  b.wall('#cfcabd', 0, W, 4.55, 4.62, -0.2, 0.1); b.cables(-0.2, W, 4.62, 0.3, 4); return b.done();
}
export const LENSKART: Design = { name: 'lenskart.com', width: 3.79, line: { x: 0, z: 0.7 }, wall: [0, 4.6], base: B0, sheet: LN, paint: paintLens, build: buildLens, floors: terrace(0, 3.79, -0.1, 0.37, B0, 3, 0.29) };

/** Indiadens Dental Clinic: a grey shutter set back between Labneh and Kenangan. Its place was seen; its size, notice and side walls are guesses. */
function indiadens(b: Bench, x0: number, x1: number) {
  const D = -1.09, m = (x0 + x1) / 2; for (const [x, f] of [[x0, false], [x1, true]] as const) b.k.sheet('plaster', 3, 6, (u, v): P3 => [x, b.h(B0 + 2.75 * v), D + (0.05 - D) * u], { tint: '#cfd3cd', flip: !f, grime: [0.6, 0.3], uv: (u, v) => [u * 1.1, v * 2.75] }); b.level('stone', x0, x1, D, -0.3, B0, { tint: '#7d7f84' }); b.level('plaster', x0, x1, D, 0, 3.18, { tint: '#d9d6cc', under: true });
  b.wall('#cfd3cd', x0, x1, 2.72, 3.2, D - 0.1, D + 0.02, [0.3, 0.4]); b.shutter(x0 + 0.03, x1 - 0.03, B0, 2.72, D + 0.02, '#8f9394', [0.7, 0.3]); b.box('paint', x0 + 0.06, x1 - 0.06, 2.76, 3.12, D + 0.03, D + 0.07, { tint: '#eef1f2' });
  b.words('INDIADENS', x0 + 0.12, x1 - 0.12, 2.94, 3.05, D + 0.07, 0.006, { tint: '#1b5f8f' }); b.words('DENTAL CLINIC', x0 + 0.18, x1 - 0.18, 2.82, 2.89, D + 0.07, 0.006, { tint: '#3a3f44' }); b.tubeLight(m - 0.25, m + 0.25, 3.14, -0.55, 0.35);
}
/** The way in to the lift for Vetic, between Kenangan and Cafe Sandoz: a grey steel door 1.6 m back. Its place and wording were seen; the finish is a guess. */
function buildLift(base: number): Shop {
  const b = new Bench(base, 64), W = 0.68, D = -1.6, T = 2.5; b.level('stone', 0, W, D, 0.02, 0.05, { tint: '#8a8680' }); b.box('stone', 0, W, 0, 0.049, 0, 0.03, { tint: '#8a8680' }); b.level('plaster', 0, W, D, 0, T, { tint: '#e4e1d8', under: true }); for (const [x, f] of [[0, false], [W, true]] as const) b.k.sheet('plaster', 4, 6, (u, v): P3 => [x, b.h(0.05 + (T - 0.05) * v), D + (0 - D) * u], { tint: '#d9d4c8', flip: !f, grime: [0.7, 0.2], uv: (u, v) => [u * 1.6, v * 2.4] });
  b.wall('#d6d1c5', 0, W, T, T + 0.22, -0.3, 0.02, [0.4, 0.4]); b.box('metal', 0, W, 0.05, 2.3, D - 0.05, D + 0.03, { tint: '#6f7476', seg: 0.6 }); for (const [a, c] of [[0.07, W / 2 - 0.002], [W / 2 + 0.002, W - 0.07]]) b.box('metal', a, c, 0.07, 2.12, D + 0.02, D + 0.05, { tint: '#a4a9ab', bevel: 0.004, seg: 0.5, grime: [0.35, 0.05] }); b.wall('#d9d4c8', 0, W, 2.28, T, D - 0.05, D + 0.02);
  b.box('paint', 0.2, 0.48, 2.17, 2.25, D + 0.03, D + 0.045, { tint: '#141618' }); b.box('glow', 0.31, 0.37, 2.19, 2.23, D + 0.045, D + 0.047, { tint: '#ff5a3a', gain: 1.6, bevel: 0 }); b.tubeLight(0.14, 0.54, T - 0.02, -0.8, 0.6);
  b.box('paint', 0.06, W - 0.06, T - 0.02, T + 0.2, 0.02, 0.05, { tint: '#f2f4f3' }); b.words('PLEASE TAKE THE', 0.12, W - 0.12, T + 0.12, T + 0.16, 0.05, 0.004, { tint: '#2a2e30' }); b.words('LIFT TO VETIC', 0.1, W - 0.1, T + 0.02, T + 0.08, 0.05, 0.004, { tint: '#e0662a' }); return b.done();
}
export const VETIC_LIFT: Design = { name: 'Lift up to Vetic', width: 0.68, at: line(6.4, 70.1, 6.4, 69.42), line: { x: 0, z: 0 }, wall: [0, 2.7], build: buildLift };

function buildLabneh(base: number): Shop {
  const b = new Bench(base, 62, sheetOf(LN, LA)), { k } = b, W = 3.4, S = 0.62, G = -0.3, X = 2.4;
  b.wall('#dfe6e2', 0, 0.2, 0, 4.6, -0.3, 0.12); b.wall('#dfe6e2', W - 0.25, W, 3.1, 4.6, -0.3, 0.12); b.wall('#d9d5ca', 0, W, 4.15, 4.6, -0.3, 0.05, [0.5, 0.7]);
  b.box('paint', 0.02, W - 0.02, 3.2, 4.2, 0.0, S - 0.02, { tint: '#121215' }); b.box('paint', 0.02, W - 0.02, 3.2, 4.2, S - 0.02, S, { tint: '#1d1d21', seg: 1 }); b.print('labneh', 0.02, W - 0.02, 3.2, 4.2, S + 0.002, { gain: 1.15 }); for (const x of [0.8, 1.7, 2.6]) b.lamp(x, 3.7, S + 0.35, 0.18, [1, 0.95, 0.88]);
  b.level('plaster', 0, W, G, S, 3.18, { tint: '#efece4', under: true }); for (const x of [0.7, 1.7, 2.7]) b.downlight(x, 3.18, 0.15, 0.7); b.box('paint', 0.2, X - 0.18, 2.95, 3.2, G - 0.04, G + 0.04, { tint: '#2f9aa0' }); b.wall('#dfe6e2', X - 0.18, X, 0, 3.2, -0.3, 0.12);
  b.glazing(0.2, X - 0.18, B0, 2.95, G, { tint: '#232427', cols: [1.25] }); b.handle(1.36, 1.1, 2.1, G + 0.07); indiadens(b, X, W - 0.02);
  b.room(0.05, X - 0.06, B0, 3.1, -5.4, G - 0.03, { wall: '#d98a56', side: '#e9dcc6', floor: '#a58b70', ceil: '#efe7d8' }); b.box('veneer', 0.4, 1.9, B0, 1.5, -3.9, -3.3, { tint: '#d9a878', seg: 0.5 }); b.box('stone', 0.35, 1.95, 1.5, 1.55, -3.95, -3.25, { tint: '#efeae0' }); b.print('menu', 0.2, 1.6, 2.1, 2.95, -5.35, { gain: 1.4 }); b.shelves(1.66, 2.3, 1.0, 2.6, -5.36, 4, ['#e9dcc6', '#d96a2c', '#4a6a3a', '#8a5a34']);
  for (const [x, z] of [[1.15, -1.6]]) { b.table(x, B0, z, 0.32, '#c99a68', '#2a2523'); b.chair(x - 0.55, B0, z, 1.5, '#2a2523', '#d96a2c'); b.chair(x + 0.55, B0, z, -1.5, '#2a2523', '#e9dcc6'); } for (const [x, z] of [[0.7, -1.4], [1.75, -1.8], [1.2, -3.4]]) { k.tube('paint', [[x, b.h(3.1), z], [x, b.h(2.5), z]], 0.006, { tint: '#222', round: 4 }); k.turned('paint', x, b.h(2.3), z, [[0.16, 0], [0.15, 0.06], [0.04, 0.2]], { tint: '#d9b48a', round: 16 }); k.turned('glow', x, b.h(2.33), z, [[0, -0.02], [0.05, 0.01], [0, 0.06]], { tint: '#ffdca0', gain: 2.6, round: 10 }); b.lamp(x, 2.26, z, 1.1); }
  b.level('stone', 0, W, G - 0.02, 0.4, B0, { tint: '#7d7f84' }); b.box('stone', 0, W, 0, B0 - 0.002, 0.33, 0.41, { tint: '#5a5d63', grime: [0.4, 0.2] }); b.flight(0, W, 0.41, B0, 3, 0.29, 'stone', { tint: '#6a6d73' }); b.palm(2.2, B0, 0.16, 0.32, 0.17, 0.75, '#d9d4c8');
  return b.done();
}
export const LABNEH: Design = { name: 'Labneh', width: 3.4, line: { x: 0, z: 0.71 }, wall: [0, 4.6], base: B0, sheet: LN, paint: paintLens, build: buildLabneh, floors: terrace(0, 3.4, -0.1, 0.41, B0, 3, 0.29) };

// ---------------------------------------------------------------- the floors above, 19.7 m long
const UN = 1024, KH: Area = [390, 28, 634, 384], paintUp = (c: CanvasRenderingContext2D) => { paintKenangan(c); c.save(); c.translate(0, 0); const o = document.createElement('canvas'); o.width = o.height = LN; paintLens(o.getContext('2d')!); c.drawImage(o, 0, 744, 420, 150, 390, 700, 420, 150); c.restore(); }, UA: Record<string, Area> = { hang: KH, labneh: [390, 700, 420, 150] };
function buildUp(base: number): Shop {
  const b = new Bench(base, 63, sheetOf(UN, UA)), { k } = b, W = 19.7, ROOF = 14.4, C = '#d6d1c5', C2 = '#c3bfb5', band = (x0: number, x1: number, y0: number, y1: number, t = C, out = 0.12, g: [number, number] = [0.3, 0.35]) => b.wall(t, x0, x1, y0, y1, -0.35, out, g, { seg: 0.9 });
  const M = 8.75, posts = [0, 4.3, M, 13.0, 17.0, W];
  // Bands of concrete at each floor, and square columns between the bays
  band(0, W, 4.56, 4.75); band(0, W, 6.15, 6.6, '#e0dbd0'); for (const y of [9.0, 11.6]) band(0, W, y, y + 0.38, '#dcd7cb', 0.2); band(0, W, 14.0, ROOF + 0.8, '#dcd7cb', 0.1, [0.4, 0.8]); for (const x of posts) for (const [y0, y1] of [[4.7, 6.2], [6.55, 9.02], [9.36, 11.62], [11.96, 14.02]]) band(Math.max(0, x - 0.18), Math.min(W, x + 0.18), y0, y1, C, 0.16);
  // First floor: warm lit windows over Chaayos, plain grey rooms behind AC racks further right
  for (const [x0, x1] of [[0.18, 4.12], [4.48, M - 0.18]]) { b.glazing(x0, x1, 4.75, 6.15, -0.1, { tint: '#cfc9bb', cols: [(x0 + x1) / 2] }); b.flat('plaster', x0, x1, 4.6, 6.4, -2.6, { tint: '#ecc987' }); b.level('plaster', x0, x1, -2.6, -0.1, 6.14, { tint: '#f3dcae', under: true }); b.level('veneer', x0, x1, -2.6, -0.1, 4.74, { tint: '#c49a64' }); for (const x of [x0 + 0.9, x1 - 0.9]) { b.lamp(x, 5.9, -1.3, 1.6); k.turned('glow', x, b.h(6.04), -1.3, [[0, 0], [0.13, 0], [0.13, 0.08]], { tint: '#ffe0a0', gain: 2.4, round: 14 }); } }
  for (const [x0, x1] of [[M + 0.18, 12.82], [13.18, 16.82], [17.18, W - 0.18]]) { b.wall('#a7a59e', x0, x1, 4.7, 6.2, -0.7, -0.45, [0.8, 0.5]); const w = (x1 - x0) / 2 - 0.35; for (const x of [x0 + 0.2, x1 - 0.2 - w]) b.window(x, x + w, 5.0, 6.0, -0.44, { tint: '#8c8a84', cols: 2, sill: '#b9b5aa', deep: 0.03 }); }
  // Upper floors: thin upright fins in front of brick and windows
  [[6.6, 9.0], [9.38, 11.6], [11.98, 14.0]].forEach(([y0, y1], f) => posts.slice(0, -1).forEach((p, i) => {
    const x0 = p + 0.18, x1 = posts[i + 1] - 0.18, bare = i < 2, n = Math.round((x1 - x0) / 0.95), w = (x1 - x0) / n; b.wall('#8f8b82', x0, x1, y0 - 0.02, y0 + 0.02, -0.9, 0.1, [0.9, 0.9]); b.level('plaster', x0, x1, -0.95, 0, y1, { tint: '#a8a49a', under: true, seg: 1.2 });
    if (bare) b.flat('brick', x0, x1, y0, y1, -0.92, { tint: f ? '#d9c0ac' : '#e6b8a0', grime: [0.4, 0.4], seg: 1 }); else b.flat('plaster', x0, x1, y0, y1, -0.92, { tint: '#b9b6ae', grime: [0.7, 0.4], seg: 1 });
    for (let j = 0; j < n; j++) { const a = x0 + w * j; if (j) b.wall(C2, a - 0.045, a + 0.045, y0, y1, -0.9, 0.04, [0.6, 0.4], { seg: 1.3 }); if (bare ? (j + f + i) % 3 === 1 : (j + f) % 4 !== 3) { b.flat('paint', a + 0.12, a + w - 0.12, y0 + 0.75, y1 - 0.25, -0.905, { tint: '#1d2226', seg: 3 }); b.glazing(a + 0.12, a + w - 0.12, y0 + 0.75, y1 - 0.25, -0.88, { tint: bare ? '#7a6a58' : '#d9d7d0', w: 0.04 }); } }
  }));
  for (const [x, y] of [[7.9, 4.78], [9.6, 4.72], [11.4, 4.72], [14.4, 4.72], [6.0, 8.05], [7.4, 8.05], [6.6, 10.75], [10.2, 7.35], [12.1, 7.35], [16.2, 7.35], [15.0, 10.2]]) { b.put('aircon', x, y, 0.45, (b.r() - 0.5) * 0.14); b.box('metal', x - 0.52, x + 0.52, y - 0.05, y, 0.05, 0.72, { tint: '#3a2e28' }); for (const s of [-0.5, 0.47]) k.tube('metal', [[x + s, b.h(y - 0.35), 0.1], [x + s, b.h(y - 0.03), 0.68]], 0.014, { tint: '#3a2e28' }); }
  for (const [x0, x1, y] of [[5.4, 8.1, 8.0], [9.0, 12.6, 7.3]]) for (const h of [0.35, 0.7]) k.tube('metal', [[x0, b.h(y + h), 0.05], [x0, b.h(y + h), 0.72], [x1, b.h(y + h), 0.72], [x1, b.h(y + h), 0.05]], 0.012, { tint: '#4a3028', round: 5 });
  for (const [x, R, t] of [[M + 0.1, 0.07, '#b9b5ab'], [M - 0.12, 0.045, '#8f8b82'], [13.1, 0.055, '#c9c5ba'], [17.1, 0.05, '#a8a49a']] as const) b.pipe(x, 4.6, ROOF, 0.22, R, t); b.cables(0, M, 4.68, 0.16, 4); b.cables(M, W, 6.4, 0.16, 5); b.cables(M, W, 4.7, 0.2, 5);
  // Hanging boards across the lane: two for Kenangan, one for Labneh, on black iron arms
  const hang = (x: number, z0: number, z1: number, y0: number, y1: number, name: string, dark: string) => { b.box('paint', x - 0.05, x + 0.05, y0, y1, z0, z1, { tint: dark, seg: 1 }); for (const s of [1, -1]) k.move(x + s * 0.052, b.h(0), (z0 + z1) / 2, () => { const q = sheetOf(UN, UA)(name), w = z1 - z0; k.sheet('print', 2, 2, (u, v): P3 => [-w / 2 + w * u, y0 + (y1 - y0) * v, 0], { gain: 1.2, uv: (u, v) => [q[0] + q[2] * u, q[1] + q[3] * v] }); }, (s * Math.PI) / 2); for (const y of [y0 - 0.03, y1 + 0.03]) k.tube('metal', [[x, b.h(y), 0], [x, b.h(y), z1 + 0.15]], 0.022, { tint: '#2a2220' }); k.tube('metal', [[x, b.h(y0 - 0.75), 0.05], [x, b.h(y0 - 0.03), z0 + 0.6]], 0.018, { tint: '#2a2220' }); };
  hang(19.55, 0.95, 2.65, 5.25, 6.28, 'hang', '#1d1f25'); hang(14.6, 1.05, 2.35, 4.75, 5.55, 'hang', '#1d1f25'); hang(11.6, 0.9, 2.2, 5.6, 6.06, 'labneh', '#8d979b');
  return b.done();
}
export const UPPER_C_WEST: Design = { name: 'Floors above Kenangan and Chaayos', width: 19.7, at: line(6.4, 89.1, 6.4, 69.4), line: { x: 0, z: 0 }, wall: [4.6, 16], sheet: UN, paint: paintUp, build: buildUp };
