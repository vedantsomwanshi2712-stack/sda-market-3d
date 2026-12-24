/**
 * The west side of block E, facing the main court: The Beer Cafe, theobroma, Sprouts & Berries, Canara Bank on its corner, the closed C-13 front, and the floors above.
 * Signs stand on the wall line; doors and glass are set back under the building, as they are there.
 */
import type { Look, P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { printer, type Area } from '../print';
import { MARKS } from '../../render/marks';
import { Matrix4, Path } from 'three';
import { Bench, RED_BRICK, WHITE_BRICK, line, poly, shapesOf, sheetOf, terrace, type Outline } from './common';
import { bush } from '../parts';
import beer from './marks/beer-cafe.json';
import theo from './marks/theobroma.json';

const letters = beer as Outline, THE = letters.slice(0, 3), BEER = letters.slice(3, 7), CAFE = letters.slice(7, 12);
/** Fits some of the traced letters into a new box. */
const into = (o: Outline, x0: number, x1: number, y0: number, y1: number) => { const xs = o.flatMap((s) => s[0].filter((_, i) => !(i % 2))), ys = o.flatMap((s) => s[0].filter((_, i) => i % 2)), a = Math.min(...xs) / 1000, b = Math.max(...xs) / 1000, c = Math.min(...ys) / 1000, d = Math.max(...ys) / 1000; return (x: number, y: number): [number, number] => [x0 + ((x - a) / (b - a)) * (x1 - x0), y0 + ((y - c) / (d - c)) * (y1 - y0)]; };
const RED_PLANKS: Look = { tint: '#ffa37f', gain: 7.5 };

// ---------------------------------------------------------------- The Beer Cafe
const BN = 1024, BA: Record<string, Area> = { mug: [0, 0, 330, 660], text: [334, 0, 260, 520], square: [598, 0, 300, 300], note: [598, 304, 200, 140], note2: [802, 304, 200, 200], menu: [334, 524, 400, 300] };
function paintBeer(c: CanvasRenderingContext2D) {
  const { area, fit, r, box, round } = printer(c, BA);
  area('mug', '#0e0d0d', 1, (w, h) => {
    const g = c.createLinearGradient(0, 110, 0, h - 40); g.addColorStop(0, '#f6c445'); g.addColorStop(0.5, '#e08a1e'); g.addColorStop(1, '#8e3a0e'); c.fillStyle = '#d9c9a8'; c.beginPath(); c.roundRect(30, 60, 270, h - 90, 34); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(42, 100, 246, h - 150, 20); c.fill();
    for (let i = 0; i < 5; i++) { const x = 52 + i * 48; const q = c.createLinearGradient(x, 0, x + 40, 0); q.addColorStop(0, 'rgba(255,240,200,.5)'); q.addColorStop(0.3, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(90,30,0,.35)'); c.fillStyle = q; c.beginPath(); c.roundRect(x, 190, 40, h - 270, 16); c.fill(); }
    for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,244,205,${0.25 + r() * 0.5})`; c.beginPath(); c.arc(50 + r() * 230, 190 + r() * (h - 260), 1 + r() * 3.4, 0, 7); c.fill(); } c.fillStyle = '#efe2c8'; c.beginPath(); c.roundRect(32, 34, 266, 150, 60); c.fill(); for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(255,252,244,.5)', 'rgba(222,200,160,.4)', 'rgba(255,255,255,.55)'][i % 3]; c.beginPath(); c.arc(46 + r() * 238, 46 + r() * 124, 2 + r() * 6, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(160,60,10,.5)'; for (let i = 0; i < 6; i++) c.fillRect(60 + i * 40, h - 66, 24, 22);
  });
  area('text', '#0d0d0c', 1, (w) => ['BEER.', 'THE 3RD', 'LARGEST', 'CONSUMED', 'BEVERAGE'].forEach((t, i) => fit(t, 20, 20 + i * 76, 20 + [140, 190, 196, 218, 214][i], 74 + i * 76, '#e2c51e', { font: 'rounded' })) as unknown as void ?? void w);
  area('square', '#0e0d0d', 1, (w) => { c.save(); c.scale(w, w); MARKS.beerSquare(c, '#ffd21e'); c.restore(); });
  area('note', '#e9e6de', 1, (w) => { for (let j = 0; j < 9; j++) box(12, 12 + j * 13, w - 20 - r() * 50, 16 + j * 13, '#555'); });
  area('note2', '#171614', 1, (w) => { round('HAPPY HOURS', w / 2, w / 2, 70, 20, 0.36, '#ffd21e'); fit('1+1', 56, 74, 144, 128, '#ffd21e', { font: 'slabHeavy' }); });
  area('menu', '#17130f', 1, (w) => { fit('ON TAP', 30, 20, w - 30, 70, '#ffd21e', { font: 'slabHeavy' }); for (let i = 0; i < 2; i++) for (let j = 0; j < 12; j++) { box(24 + i * 190, 92 + j * 16, 90 + i * 190 + r() * 50, 98 + j * 16, '#e9e2d0'); box(174 + i * 190, 92 + j * 16, 192 + i * 190, 98 + j * 16, '#ffd21e'); } });
}
/** The turned yellow square: THE and BEER in black, CAFE in red, all standing off the plate. */
function square(b: Bench, x: number, y: number, z: number, s: number) {
  b.k.at(new Matrix4().makeTranslation(x, b.h(y), z).multiply(new Matrix4().makeRotationZ(0.21)), () => { const h = b.base, put = (o: Outline, x0: number, x1: number, y0: number, y1: number, t: string) => b.raised(o, 0.05 * s, 0.05 * s, { tint: t }, { tint: t === '#17150f' ? '#3a3210' : '#7a1018' }, (p, q) => { const [a, c] = into(o, x0 * s, x1 * s, y0 * s, y1 * s)(p, q); return [a, c + h]; });
    b.k.box('paint', -s / 2, s / 2, -s / 2, s / 2, 0, 0.05 * s, { tint: '#ffd814', bevel: 0.006 }); put(THE, -0.42, 0.02, 0.24, 0.38, '#17150f'); put(BEER, -0.42, 0.56, -0.14, 0.2, '#17150f'); put(CAFE, -0.16, 0.44, -0.4, -0.17, '#e4142e'); });
}
const BEER_FLOOR = 0.3;
function buildBeer(base: number): Shop {
  const b = new Bench(base, 91, sheetOf(BN, BA)), { k } = b, W = 7.6, F = BEER_FLOOR, S = 0.24, G = -1.7;
  // ---------- red plank board and its letters ----------
  b.box('paint', 0, W, 3.08, 4.22, -0.1, 0.1, { tint: '#3a1a12' }); for (let i = 0; i < 5; i++) for (const [x0, x1] of [[0, 2.44], [2.445, 5.1], [5.105, W]]) b.box('planks', x0, x1, 3.08 + i * 0.228, 3.304 + i * 0.228, 0.08, S, { ...RED_PLANKS, bevel: 0.004, seg: 1.2, grime: [0.1, 0.1] });
  const white = { tint: '#fffdf8', gain: 1.2 }, side = { tint: '#4a4642' }, Y = { tint: '#ffd814' }, Yr = { tint: '#6a5408' }, Z = S + 0.05, D = 0.07; b.raised(letters, Z, D, white, side); b.raised(BEER, Z, D, Y, Yr, into(BEER, 4.56, 5.68, 3.5, 3.83));
  const U = (x0: number, p: [number, number][]) => poly(p.map(([x, y]) => [x0 + x, 3.5 + y])), O = U(6.23, [[0, 0.09], [0.025, 0.035], [0.08, 0], [0.18, 0], [0.235, 0.035], [0.26, 0.09], [0.26, 0.24], [0.235, 0.295], [0.18, 0.33], [0.08, 0.33], [0.025, 0.295], [0, 0.24]]); O.holes.push(new Path(poly([[6.31, 3.6], [6.31, 3.73], [6.34, 3.755], [6.38, 3.755], [6.41, 3.73], [6.41, 3.6], [6.38, 3.575], [6.34, 3.575]]).getPoints()));
  b.solids([U(5.84, [[0, 0], [0, 0.33], [0.09, 0.33], [0.165, 0.19], [0.24, 0.33], [0.33, 0.33], [0.33, 0], [0.25, 0], [0.25, 0.19], [0.195, 0.09], [0.135, 0.09], [0.08, 0.19], [0.08, 0]]), O], Z, D, Y, Yr); b.raised([BEER[3]], Z, D, Y, Yr, into([BEER[3]], 6.55, 6.8, 3.5, 3.83)); b.raised([BEER[2]], Z, D, Y, Yr, into([BEER[2]], 6.86, 7.08, 3.5, 3.83));
  square(b, 0.56, 3.7, S + 0.03, 0.98);
  // ---------- white ceiling, dark pillars, black front set back behind a chequered floor ----------
  b.level('plaster', 0, W, G - 0.1, 0.1, 3.07, { tint: '#efece5', under: true }); for (const x of [1.4, 2.6, 5.4, 6.6]) b.downlight(x, 3.07, -0.7, 0.7);
  b.box('veneer', 4.2, 4.72, 0, 3.08, -0.5, -0.02, { tint: '#6a4a3c', seg: 0.6, grime: [0.3, 0.1] }); b.box('veneer', -0.02, 0.36, 0, 3.08, -0.5, 0.05, { tint: '#4a3830', seg: 0.6 }); b.box('veneer', W - 0.3, W, 0, 3.08, -0.5, 0.05, { tint: '#6a4a3c', seg: 0.6 }); b.print('square', 4.36, 4.56, 1.95, 2.15, -0.018);
  for (let i = 0; i < 25; i++) for (let j = 0; j < 6; j++) b.level('marble', i * 0.304, (i + 1) * 0.304, G + 0.284 * j, G + 0.284 * (j + 1), F, { tint: (i + j) % 2 ? '#3a3836' : '#fff8ec', gain: (i + j) % 2 ? 0.8 : 1.15, seg: 1 });
  b.box('stone', 0, W, 0, F - 0.004, -0.02, 0.3, { tint: '#8d8780', grime: [0.7, 0.3] }); b.level('stone', 0, W, 0, 0.3, F, { tint: '#9a948c' }); b.box('paint', 0, W, F - 0.1, F + 0.003, 0.27, 0.31, { tint: '#f0b81c', seg: 1, grime: [0.6, 0.4] }); b.box('stone', 1.2, 4.1, 0, 0.15, 0.3, 0.62, { tint: '#8d8780', grime: [0.7, 0.3] }); b.box('paint', 1.2, 4.1, 0.05, 0.153, 0.59, 0.63, { tint: '#f0b81c', seg: 1, grime: [0.7, 0.4] });
  const blk = (x0: number, x1: number, y0: number, y1: number) => b.box('paint', x0, x1, y0, y1, G - 0.08, G, { tint: '#141312', seg: 1 }); blk(0, 1.55, F, 3.07); blk(3.35, 4.9, F, 3.07); blk(1.55, 3.35, 2.75, 3.07); blk(4.9, W, F, 0.9); blk(4.9, W, 2.7, 3.07);
  b.glazing(1.55, 3.35, F, 2.75, G - 0.03, { tint: '#1a1918', cols: [1.95, 3.0] }); b.glazing(4.9, W, 0.9, 2.7, G - 0.03, { tint: '#1a1918', cols: [5.8, 6.7] });
  b.print('mug', 2.02, 2.92, F + 0.35, F + 2.1, G + 0.005, { gain: 1.25 }); for (const x of [2.44, 2.52]) b.handle(x, 1.35, 1.9, G + 0.07); b.lamp(2.5, 2.4, G + 0.7, 0.4); b.print('text', 3.5, 4.12, 1.35, 2.6, G + 0.003, { gain: 1.75 }); b.print('note', 1.02, 1.42, 2.28, 2.56, G + 0.003); b.print('note2', 1.02, 1.42, 1.78, 2.18, G + 0.003);
  square(b, 0.62, 2.1, G + 0.02, 0.72); k.move(1.32, b.h(F), G + 0.5, () => { k.box('paint', -0.16, 0.16, 0, 0.72, -0.12, 0.12, { tint: '#26221e' }); }); square(b, 1.32, F + 1.0, G + 0.6, 0.46);
  // ---------- inside: dark, with a lit bar ----------
  b.room(0.1, W - 0.1, F, 3.0, -7, G - 0.1, { wall: '#4a2c20', side: '#33241c', floor: '#5a4a3c', ceil: '#1f1b18', ground: 'deck' }); b.box('veneer', 1.4, 5.6, F, F + 1.12, -5.9, -5.3, { tint: '#6a4228', seg: 0.6 }); b.box('stone', 1.35, 5.65, F + 1.12, F + 1.17, -5.95, -5.2, { tint: '#3a3633' }); b.shelves(1.5, 5.5, 1.6, 2.7, -6.95, 3, ['#4d6b3a', '#8a5a2a', '#c9b98a', '#5d2a22', '#d9a21e'], { deep: 0.28, wide: [0.06, 0.1] }); b.print('menu', 5.75, 7.2, 1.5, 2.6, -6.95, { gain: 1.3 });
  for (const [x, z] of [[1.0, -3], [3.2, -3.2], [5.4, -2.7], [6.6, -3.6]]) { b.table(x, F, z, 0.34, '#7a5030', '#1a1a1a', 0.95); for (const s of [-1, 1]) { k.turned('paint', x + s * 0.55, b.h(F), z, [[0.16, 0], [0.16, 0.02], [0.02, 0.04], [0.02, 0.66], [0.17, 0.68], [0.17, 0.73], [0, 0.73]], { tint: '#2a211b', round: 12 }); } } for (const [x, z] of [[1.4, -2.8], [3.2, -3.1], [5.4, -2.7], [2.4, -5.4], [4.6, -5.4]]) { k.tube('paint', [[x, b.h(3), z], [x, b.h(2.45), z]], 0.006, { tint: '#111', round: 4 }); k.turned('glow', x, b.h(2.38), z, [[0, -0.05], [0.04, -0.02], [0.045, 0.02], [0, 0.07]], { tint: '#ffbf70', gain: 3, round: 10 }); b.lamp(x, 2.35, z, 0.9, [1, 0.7, 0.4]); }
  // ---------- the bushes in front ----------
  for (const [x0, x1, H] of [[0.45, 1.15, 0.45], [4.85, 7.45, 0.5]]) { b.box('plaster', x0, x1, F, F + H, -0.42, 0.2, { tint: '#8a857b', grime: [0.8, 0.4] }); b.level('concrete', x0 + 0.05, x1 - 0.05, -0.37, 0.15, F + H + 0.002, { tint: '#5a4634' }); } const G2 = ['#6fa850', '#83c05c', '#a5d472', '#568c42'];
  bush(k, 0.8, b.h(1.55), -0.1, 0.5, 0.7, 170, 0.13, G2); for (const [x, y, s] of [[5.3, 1.7, 0.62], [6.05, 1.75, 0.7], [6.85, 1.6, 0.68]]) bush(k, x, b.h(y), -0.1, s, 0.85, 190, 0.14, G2);
  return b.done();
}
export const BEER_CAFE: Design = { name: 'The Beer Cafe', width: 7.6, line: { x: 0, z: 0.2 }, wall: [0, 4.25], sheet: BN, paint: paintBeer, build: buildBeer, floors: [...terrace(0, 7.6, -0.1, 0.3, BEER_FLOOR), { box: [1.2, 4.1, 0.3, 0.62], y: 0.15, surface: 'concrete' }] };

// ---------------------------------------------------------------- theobroma
const TN = 1024, TA: Record<string, Area> = { sign: [0, 0, 1020, 290], band: [0, 294, 800, 90], mango: [0, 388, 480, 330], combo: [484, 388, 190, 380], cake: [678, 388, 340, 330], plate: [804, 294, 120, 80] }, MINT = '#9adbb9', MINT2 = '#7fc7a4', GOLD = '#b58b34';
function paintTheo(c: CanvasRenderingContext2D) {
  const { area, fit, r, box } = printer(c, TA);
  const cake = (x: number, y: number, s: number, t: string, top: string) => { c.fillStyle = 'rgba(60,30,10,.25)'; c.beginPath(); c.ellipse(x, y + s * 0.42, s * 0.62, s * 0.16, 0, 0, 7); c.fill(); c.fillStyle = t; c.fillRect(x - s * 0.5, y - s * 0.1, s, s * 0.5); c.beginPath(); c.ellipse(x, y + s * 0.4, s * 0.5, s * 0.14, 0, 0, 7); c.fill(); c.fillStyle = top; c.beginPath(); c.ellipse(x, y - s * 0.1, s * 0.5, s * 0.15, 0, 0, 7); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff3d8' : '#d8402a'; c.beginPath(); c.arc(x - s * 0.35 + i * s * 0.14, y - s * 0.16, s * 0.06, 0, 7); c.fill(); } };
  area('sign', '#a4dfc0', 1, (w, h) => {
    const m = w / 3.7, g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a9e3c5'); g.addColorStop(1, '#98d8b7'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = GOLD;
    for (const [q, l] of [[0.11, 5], [0.15, 2.2]] as const) { c.lineWidth = l; c.strokeRect(q * m, q * m * 0.85, w - 2 * q * m, h - 1.7 * q * m); } box(0.24 * m, 0.235 * m, w - 0.24 * m, h - 0.235 * m, '#a97f34'); const p = c.createLinearGradient(0, 0, 0, h); p.addColorStop(0, '#efc5b2'); p.addColorStop(1, '#e8b7a6'); c.fillStyle = p; c.fillRect(0.255 * m, 0.25 * m, w - 0.51 * m, h - 0.5 * m);
    for (const [x, y, sx, sy] of [[0.13, 0.11, 1, 1], [3.57, 0.11, -1, 1], [0.13, 0.94, 1, -1], [3.57, 0.94, -1, -1]]) { c.save(); c.translate(x * m, y * m); c.scale(sx, sy); c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.arc(9, 9, 11, 0, 7); c.stroke(); for (const t of [0, 1]) { c.save(); if (t) c.transform(0, 1, 1, 0, 0, 0); c.beginPath(); c.moveTo(20, 2); c.bezierCurveTo(34, -9, 44, 14, 62, 2); c.moveTo(24, 8); c.bezierCurveTo(32, 20, 44, 6, 40, 0); c.stroke(); c.restore(); } c.restore(); }
    fit('food of the gods', 2.86 * m, 0.735 * m, 3.4 * m, 0.785 * m, '#8a6420', { font: 'thin', bold: 0.05 });
  });
  area('band', '#8fd2b0', 1, (w, h) => { c.strokeStyle = GOLD; c.lineWidth = 3; c.strokeRect(12, 12, w - 24, h - 24); fit('PATISSERIE · BAKERY · CHOCOLATERIE', 46, 32, w - 46, 60, '#a57a2a', { font: 'rounded', gap: 0.08 }); });
  area('mango', '#f0a93a', 1, (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3b548'); g.addColorStop(1, '#d9822a'); c.fillStyle = g; c.fillRect(0, 0, w, h); fit('theobroma', 180, 20, 300, 44, '#fff7e6', { font: 'hand' }); fit('Mango Season', 90, 54, 390, 96, '#fff7e6', { font: 'serif' }); fit('Treats from', 170, 106, 310, 124, '#fff7e6', { font: 'thin', bold: 0.04 }); fit('₹99', 184, 132, 296, 168, '#fff7e6', { font: 'serif' }); for (const [x, y, s, t, u] of [[70, 230, 74, '#f0c97a', '#ffd84a'], [150, 262, 82, '#f6e2b2', '#ffb82a'], [250, 236, 104, '#4a2414', '#2f140c'], [356, 262, 84, '#f3d79a', '#ffc83a'], [430, 226, 66, '#f8ead0', '#f0a030']] as const) cake(x, y, s, t, u); });
  area('combo', '#f0c9bd', 1, (w, h) => { box(0, 0, w, 46, '#8a2a3a'); fit('theobroma', 30, 10, w - 30, 38, '#fff', { font: 'hand' }); fit('Combos starting', 16, 60, w - 16, 80, '#6a2030', { font: 'rounded' }); fit('at ₹199', 46, 88, w - 46, 110, '#6a2030', { font: 'rounded' }); for (let i = 0; i < 3; i++) cake(w / 2 + (i % 2 ? 26 : -26), 172 + i * 78, 70, ['#5a2a18', '#f0d9a8', '#d8908a'][i], ['#3a1a10', '#fff0cf', '#f3c0ba'][i]); box(0, h - 18, w, h, '#8a2a3a'); });
  area('cake', '#f7ecdf', 1, (w) => { for (let i = 0; i < 9; i++) cake(60 + (i % 3) * 110, 70 + Math.floor(i / 3) * 100, 62, ['#5a2a18', '#f0d9a8', '#d8908a', '#e8c88a'][Math.floor(r() * 4)], ['#3a1a10', '#fff0cf', '#f3c0ba'][Math.floor(r() * 3)]); void w; });
  area('plate', '#2c2b29', 1, (w) => { for (let j = 0; j < 5; j++) box(12, 14 + j * 12, w - 20 - r() * 30, 18 + j * 12, '#a59a80'); });
}
const TF = 0.3;
function buildTheo(base: number): Shop {
  const b = new Bench(base, 92, sheetOf(TN, TA)), { k } = b, W = 3.7, F = TF, S = 0.24, G = -1.6, mint = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, t = MINT) => b.box('paint', x0, x1, y0, y1, z0, z1, { tint: t, seg: 0.8, bevel: 0.008, grime: [0.12, 0.05] }), gold = (x0: number, x1: number, y0: number, y1: number, z: number) => { for (const [a, c, d, e] of [[x0, x1, y0, y0 + 0.01], [x0, x1, y1 - 0.01, y1], [x0, x0 + 0.01, y0, y1], [x1 - 0.01, x1, y0, y1]]) b.box('metal', a, c, d, e, z, z + 0.004, { tint: '#c39a42', bevel: 0, seg: 3 }); };
  mint(0, W, 3.12, 4.22, -0.05, S); b.print('sign', 0.005, W - 0.005, 3.135, 4.205, S + 0.002); b.raised(theo as Outline, S + 0.05, 0.05, { tint: '#bfc4c4' }, { tint: '#6f7372' }); b.lamp(1.2, 3.7, S + 0.5, 0.2, [0.9, 0.96, 1]); b.lamp(2.6, 3.7, S + 0.5, 0.2, [0.9, 0.96, 1]);
  mint(-0.18, W + 0.1, 4.32, 4.42, -0.05, S + 0.85, '#a9e3c5'); mint(-0.18, W + 0.1, 4.42, 4.72, S + 0.77, S + 0.85, '#a9e3c5'); b.level('paint', -0.18, W + 0.1, 0.1, S + 0.77, 4.43, { tint: '#8fcbae', grime: [0.4, 0.4] });
  for (const [x0, x1] of [[0, 0.62], [W - 0.62, W]]) { mint(x0, x1, 0, 3.14, -0.42, 0.1); gold(x0 + 0.09, x1 - 0.09, 0.5, 3.0, 0.101); k.turned('paint', (x0 + x1) / 2 - 0.08, b.h(2.28), 0.17, [[0, 0], [0.045, 0], [0.045, 0.24], [0, 0.24]], { tint: '#fbfaf6', round: 14 }); k.turned('glow', (x0 + x1) / 2 - 0.08, b.h(2.275), 0.17, [[0.035, 0], [0, 0]], { tint: '#ffe6bd', gain: 2, round: 12 }); b.lamp((x0 + x1) / 2 - 0.08, 2.2, 0.24, 0.12); } b.poster('plate', 0.64, 0.66, 2.0, 2.1, 0.05);
  b.level('plaster', 0, W, G, 0, 3.12, { tint: '#f2efe8', under: true }); for (const x of [0.9, 1.9, 2.9]) for (const z of [-0.5, -1.15]) b.downlight(x, 3.12, z, 0.55);
  mint(0, W, 2.86, 3.12, G - 0.05, G + 0.02); mint(0, W, 2.42, 2.86, G - 0.05, G + 0.1, '#92d5b2'); b.print('band', 0.55, W - 0.5, 2.46, 2.82, G + 0.102);
  // Louvred shutter, the way in, then a window with the seasonal poster over panelling
  mint(0, 0.62, F, 2.42, G - 0.05, G + 0.02); mint(0.62, 1.08, F, 2.42, G - 0.05, G + 0.01, MINT2); for (let y = F + 0.25; y < 2.3; y += 0.058) k.move(0.85, b.h(y), G + 0.02, () => k.box('paint', -0.17, 0.17, -0.004, 0.004, -0.026, 0.026, { tint: '#8fd2b0', bevel: 0, seg: 2 }), 0, 0.7); mint(1.08, 1.16, F, 2.42, G - 0.05, G + 0.05); b.glazing(1.16, 1.98, F, 2.42, G - 0.6, { tint: '#3a3733' }); b.handle(1.86, 1.1, 1.9, G - 0.53); mint(1.98, 2.06, F, 2.42, G - 0.05, G + 0.05); mint(2.06, W, F, 1.1, G - 0.05, G + 0.03); gold(2.14, W - 0.65, F + 0.12, 1.02, G + 0.031);
  b.glazing(2.06, W, 1.1, 2.42, G, { tint: '#8fd2b0', w: 0.06 }); b.poster('mango', 2.12, 3.62, 1.2, 2.24, G - 0.06); b.board('combo', 2.62, 3.08, F, F + 1.15, G + 0.55, G + 0.6, '#1c1b1a');
  b.room(0.1, W - 0.1, F, 3.0, -5.8, G - 0.62, { wall: '#b5e3cb', side: '#f0dfd2', floor: '#cbb8a2', ceil: '#f4efe6' }); b.box('veneer', 0.4, 3.0, F, F + 0.5, -4.9, -4.3, { tint: '#b9855a' }); b.box('glow', 0.45, 2.95, F + 0.52, F + 0.56, -4.85, -4.35, { tint: '#fff0cf', gain: 1.6 }); b.pane(0.42, 2.98, F + 0.5, F + 1.2, -4.28); b.box('paint', 0.4, 3.0, F + 1.2, F + 1.24, -4.9, -4.26, { tint: '#f0e6d6' }); b.print('cake', 0.5, 2.9, F + 0.56, F + 1.16, -4.75, { gain: 1.3 }); b.shelves(0.4, 3.2, 1.7, 2.7, -5.78, 3, ['#e8b7a6', '#f3e2cf', '#8a4a2a', '#b5e3cb', '#d8a03a']); for (const [x, z] of [[1.2, -2.6], [2.6, -3.0], [1.8, -4.6]]) b.downlight(x, 3.0, z, 1.0);
  // Dark steps, mint planters and palms
  b.level('stone', 0, W, G - 0.05, 0.28, F, { tint: '#6d6a68' }); b.box('stone', 0, W, 0, F - 0.003, 0.24, 0.3, { tint: '#4b4a4c' }); b.flight(0.95, 2.75, 0.3, F, 2, 0.3, 'stone', { tint: '#4b4a4c' });
  for (const [x0, x1] of [[0.02, 0.8], [W - 0.85, W - 0.02]]) { mint(x0, x1, 0, 0.62, 0.32, 0.72); b.level('concrete', x0 + 0.04, x1 - 0.04, 0.36, 0.68, 0.6, { tint: '#4a3a2a' }); b.put('palm-small', (x0 + x1) / 2, 0.5, 0.52, x0 * 3, 0.95); b.solid(x0, x1, 0.32, 0.72, 0.9); } b.palm(3.35, F, 0.02, 0.24, 0.13, 0.6, '#8a3a2c'); return b.done();
}
export const THEOBROMA: Design = { name: 'theobroma', width: 3.7, line: { x: 0, z: 0.19 }, wall: [0, 4.25], sheet: TN, paint: paintTheo, build: buildTheo, floors: terrace(0, 3.7, -0.1, 0.3, TF, 2, 0.3, 0.95, 2.75) };

// ---------------------------------------------------------------- Sprouts & Berries
const SN = 1024, SA: Record<string, Area> = { must: [0, 0, 300, 460], line: [304, 0, 700, 50], chalk: [304, 54, 260, 400], menu: [568, 54, 440, 260] }, TAN = '#c4a674';
function paintSprouts(c: CanvasRenderingContext2D) {
  const { area, fit, r, box } = printer(c, SA);
  area('must', '#f3f0e8', 1, (w, h) => { fit('MUST TRY', 70, 26, w - 70, 50, '#3a2c28', { font: 'serif' }); for (let i = 0; i < 6; i++) { const x = 84 + (i % 2) * 132, y = 130 + Math.floor(i / 2) * 118; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 50, 0, 7); c.fill(); c.strokeStyle = '#cfc6b8'; c.lineWidth = 2; c.stroke(); for (let j = 0; j < 16; j++) { c.fillStyle = [['#7a1f3a', '#c23a5a', '#3f7a34'], ['#e8a03a', '#f4d28a', '#7a4a2a'], ['#5a8a3a', '#c9d86a', '#d8402a']][i % 3][j % 3]; c.beginPath(); c.arc(x + (r() - 0.5) * 62, y + (r() - 0.5) * 62, 5 + r() * 9, 0, 7); c.fill(); } box(x - 40, y + 54, x + 30, y + 58, '#8a7f76'); } box(0, h - 4, w, h, '#ccc'); });
  area('line', '#b89a69', 1, (w, h) => { c.fillStyle = TAN; c.fillRect(0, 0, w, h); fit('Where Guilt Takes A Break', 190, 8, w - 190, 42, '#7d6a49', { font: 'thin', bold: 0.05 }); box(0, 24, 176, 27, '#efe3c8'); box(w - 176, 24, w, 27, '#efe3c8'); });
  area('chalk', '#23282a', 1, (w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#3a4144'); g.addColorStop(1, '#1c2022'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(230,235,235,${r() * 0.05})`; c.fillRect(r() * w, r() * h, 80, 12); } fit("today's bowl", 40, 60, w - 40, 96, '#dfe3df', { font: 'hand' }); fit('acai + granola', 40, 130, w - 50, 158, '#e8a8b8', { font: 'hand' }); fit('avo toast', 60, 190, w - 80, 220, '#c9dca0', { font: 'hand' }); });
  area('menu', '#2a211c', 1, (w) => { for (let i = 0; i < 3; i++) { fit(['BOWLS', 'SMOOTHIES', 'TOASTS'][i], 16 + i * 144, 16, 118 + i * 144, 36, '#d9b46a', { font: 'serif' }); for (let j = 0; j < 12; j++) { box(16 + i * 144, 52 + j * 16, 70 + i * 144 + r() * 40, 57 + j * 16, '#e9e2d4'); box(130 + i * 144, 52 + j * 16, 142 + i * 144, 57 + j * 16, '#e9e2d4'); } } void w; });
}
const SF = 0.3;
function buildSprouts(base: number): Shop {
  const b = new Bench(base, 93, sheetOf(SN, SA)), { k } = b, W = 3.9, F = SF, S = 0.24, G = -1.7, CR = '#e7dcc4';
  b.box('paint', 0.02, W - 0.02, 3.08, 4.05, -0.05, S, { tint: TAN, seg: 1, grime: [0.1, 0.25] }); b.words('SPROUTS & BERRIES', 0.42, 3.2, 3.52, 3.78, S + 0.04, 0.05, { tint: '#6a3f4c' }, { tint: '#3f242c' }); b.print('line', 0.6, 3.0, 3.36, 3.47, S + 0.002);
  // Pale slope up to the underside of the black balcony
  k.sheet('plaster', 6, 2, (u, v): P3 => [-0.3 + 4.3 * u, b.h(4.05 + 0.42 * v), S - 0.03 + 0.62 * v], { tint: '#efe9dc', grime: [0.4, 0.3] }); b.level('plaster', -0.3, 4.0, 0.0, 1.0, 4.47, { tint: '#efe9dc', under: true });
  b.level('plaster', 0, W, G, 0.1, 3.07, { tint: '#efeae0', under: true }); b.box('metal', 1.3, 3.6, 2.96, 3.0, -0.52, -0.48, { tint: '#d9d8d4' }); for (const x of [1.6, 2.4, 3.2]) { k.turned('paint', x, b.h(2.78), -0.5, [[0.045, 0], [0.045, 0.17], [0, 0.18]], { tint: '#f2f1ec', round: 12 }); k.turned('glow', x, b.h(2.779), -0.5, [[0.036, 0], [0, 0]], { tint: '#ffe4b8', gain: 2.4, round: 12 }); b.lamp(x, 2.72, -0.5, 0.6, [1, 0.82, 0.6], true); }
  b.wall(CR, 0, 0.98, 0, 3.08, -0.55, 0.12, [0.35, 0.1]); b.poster('must', 0.22, 0.78, 1.55, 2.42, 0.12, '#d9d4c8'); b.box('paint', 0.98, 1.22, 1.55, 2.75, -0.5, 0.06, { tint: '#ded3ba', bevel: 0.012 }); for (const y of [1.85, 2.4]) b.box('paint', 1.05, 1.16, y, y + 0.1, 0.06, 0.066, { tint: '#3a3733' });
  b.wall(CR, W - 0.16, W, 0, 3.08, -0.55, 0.1, [0.35, 0.1]); b.box('plaster', 0, W, 2.62, 3.08, G - 0.05, G, { tint: '#cbb99c' }); b.box('plaster', 0, 1.5, F, 2.62, G - 0.05, G, { tint: '#d6c8ae' });
  b.glazing(1.5, W - 0.1, F, 2.62, G, { tint: '#2a2420', cols: [2.3, 3.1] }); b.handle(2.4, 1.1, 2.0, G + 0.07);
  k.move(1.55, b.h(F), -0.05, () => { k.box('paint', -0.34, 0.34, 0.02, 1.3, -0.02, 0.02, { tint: '#f0eee8' }); k.panel(sheetOf(SN, SA)('chalk'), -0.29, 0.29, 0.07, 1.25, 0.0215); }, 0.25, -0.2);
  b.room(0.1, W - 0.1, F, 3.0, -5.8, G - 0.03, { wall: '#5a4432', side: '#8a6f52', floor: '#a08a70', ceil: '#d9cdb8' }); for (const x of [0.6, 1.5, 2.4, 3.3]) { b.box('glow', x, x + 0.3, 0.9, 2.7, -5.75, -5.72, { tint: '#ffcf80', gain: 1.1, seg: 3 }); b.lamp(x + 0.15, 1.8, -5.4, 0.7, [1, 0.72, 0.4]); } b.box('veneer', 0.6, 2.6, F, F + 1.05, -4.7, -4.1, { tint: '#c99a68' }); b.box('stone', 0.55, 2.65, F + 1.05, F + 1.09, -4.75, -4.05, { tint: '#efeae0' }); b.print('menu', 0.7, 2.5, 1.9, 2.8, -4.6, { gain: 1.3 }); for (const [x, z] of [[1.9, -2.7], [3.1, -3.2]]) { b.table(x, F, z, 0.32, '#b98a58'); b.chair(x - 0.55, F, z, 1.5, '#2a2420', '#5a7a4a'); b.chair(x + 0.5, F, z, -1.5, '#2a2420', '#5a7a4a'); }
  b.level('stone', 0, W, G - 0.05, 0.28, F, { tint: '#8d8881' }); b.box('stone', 0, W, 0, F - 0.003, 0.24, 0.3, { tint: '#6d6a68' }); b.flight(1.3, 3.8, 0.3, F, 2, 0.3, 'stone', { tint: '#6d6a68' }); b.palm(0.55, 0, 0.62, 0.55, 0.3, 1.0, '#e9e6de'); b.cables(-0.2, 1.1, 3.02, 0.26, 6); return b.done();
}
export const SPROUTS: Design = { name: 'Sprouts & Berries', width: 3.9, line: { x: 0, z: 0.19 }, wall: [0, 4.5], sheet: SN, paint: paintSprouts, build: buildSprouts, floors: terrace(0, 3.9, -0.1, 0.3, SF, 2, 0.3, 1.3, 3.8) };

// ---------------------------------------------------------------- Canara Bank
const CN = 1024, CA: Record<string, Area> = { west: [0, 0, 1020, 330], north: [0, 334, 1020, 330], shut: [0, 668, 420, 90], atm: [424, 668, 200, 260], poster: [628, 668, 180, 260], plinth: [0, 762, 420, 90] }, BLUE = '#1a8ed8', PIER = '#1b6fa8', CF = 0.45;
function paintCanara(c: CanvasRenderingContext2D) {
  const { area, fit, r, box, wear } = printer(c, CA);
  const tri = (x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); MARKS.canara(c, '#ffd42a'); c.restore(); }, atm = (x: number, y: number, s: number) => { box(x, y, x + s, y + s, '#f58220'); fit('atm', x + s * 0.14, y + s * 0.32, x + s * 0.86, y + s * 0.68, '#fff', { font: 'rounded' }); };
  const yellow = (x: number, y: number, w: number, h: number) => { box(x, y, x + w, y + h, '#ffd42a'); fit('सिंडिकेट', x + w * 0.08, y + h * 0.18, x + w * 0.45, y + h * 0.84, '#1c3f8f', { font: 'hindi' }); fit('Syndicate', x + w * 0.52, y + h * 0.22, x + w * 0.94, y + h * 0.86, '#c8242c', { font: 'rounded' }); };
  const ground = (w: number, h: number) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a9ce4'); g.addColorStop(1, '#1583cc'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  area('west', BLUE, 1, (w, h) => { ground(w, h); const m = w / 2.8; tri(0.08 * m, 34, 0.42 * m); fit('केनरा बैंक', 0.55 * m, 40, 1.24 * m, 138, '#fff', { font: 'hindi' }); fit('Canara Bank', 1.35 * m, 50, 2.45 * m, 138, '#fff', { font: 'rounded', weight: 700 }); atm(2.5 * m, 44, 0.27 * m); yellow(0.95 * m, 176, 0.95 * m, 60); fit('एस. डी. एरिया शाखा, नई दिल्ली', 0.12 * m, 272, 1.1 * m, 304, '#fff', { font: 'hindi' }); fit('S. D. AREA BRANCH, NEW DELHI', 1.7 * m, 278, 2.68 * m, 302, '#fff', { font: 'rounded' }); });
  area('north', BLUE, 1, (w, h) => { ground(w, h); atm(26, 62, 98); fit('केनरा बैंक', 142, 50, 432, 158, '#fff', { font: 'hindi' }); fit('Canara Bank', 474, 66, 876, 158, '#fff', { font: 'rounded' }); tri(888, 50, 108); yellow(400, 182, 330, 56); fit('एस. डी. एरिया शाखा', 30, 280, 330, 316, '#fff', { font: 'hindi' }); fit('S. D. AREA BRANCH', 610, 284, w - 30, 314, '#fff', { font: 'rounded' }); });
  area('shut', '#8f9a9c', 1, (w, h) => { fit('TOLL FREE 1800-103-0018', 20, 26, w - 20, 62, '#e9eef0', { font: 'rounded' }); void h; });
  area('atm', '#0f5f9a', 1, (w, h) => { fit('ATM', 40, 24, w - 40, 86, '#ffd42a', { font: 'rounded' }); for (let j = 0; j < 9; j++) box(20, 108 + j * 14, 70 + r() * 100, 114 + j * 14, '#e9f2f8'); box(20, h - 26, w - 20, h - 16, '#ffd42a'); });
  area('poster', '#f7f7f2', 1, (w) => { box(0, 0, w, 60, '#1a8ed8'); fit('Home Loan', 20, 16, w - 20, 44, '#fff', { font: 'rounded' }); box(40, 110, 140, 180, '#e8b04a'); c.fillStyle = '#b0402a'; c.beginPath(); c.moveTo(28, 114); c.lineTo(90, 70); c.lineTo(152, 114); c.fill(); for (let j = 0; j < 4; j++) box(20, 200 + j * 13, 100 + r() * 60, 205 + j * 13, '#666'); });
  area('plinth', '#3a3a3a', 1, (w, h) => { wear(w, h, 0.4, 120); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(220,215,205,${r() * 0.5})`; c.fillRect(r() * w, r() * h, 10 + r() * 26, 6 + r() * 14); } });
}
function buildCanara(base: number): Shop {
  const b = new Bench(base, 94, sheetOf(CN, CA)), W = 7.4, G = -2.6, pier = (x: number, z = -0.28) => { b.box('paint', x, x + 0.34, 0, 3.12, z - 0.2, z + 0.24, { tint: BLUE, seg: 0.8, grime: [0.5, 0.05], bevel: 0.01 }); };
  b.wall('#efede6', -0.12, W, 3.1, 4.5, -0.3, 0.16, [0.3, 0.35], { gain: 1.75 }); b.wall('#d9d5cb', -0.12, W, 3.02, 3.12, -0.3, 0.2, [0.7, 0.5]); b.board('west', 0.25, 3.05, 3.22, 4.18, 0.16, 0.34, '#e9ebec', { gain: 1.1 });
  for (const x of [0.02, 2.75, 4.6, W - 0.34]) pier(x); b.level('plaster', 0, W, G, 0, 3.02, { tint: '#f0ede5', under: true }); for (const x of [0.7, 3.2, 5.4]) b.tubeLight(x, x + 1.2, 2.98, -1.3, 1.5);
  b.box('paint', 0, W, CF, 3.02, G - 0.08, G, { tint: PIER, seg: 1 }); b.shutter(3.1, 5.0, CF, 2.7, G + 0.02, '#a9b4b6', [0.3, 0.2]); b.print('shut', 3.35, 4.75, 1.45, 1.75, G + 0.045); b.shutter(5.3, 7.1, CF, 2.7, G + 0.02, '#a9b4b6', [0.3, 0.2]); b.print('shut', 5.5, 6.9, 1.45, 1.75, G + 0.045);
  b.glazing(0.4, 1.5, CF, 2.7, G + 0.03, { tint: '#c9ccce', cols: [0.95] }); b.flat('glow', 0.45, 1.45, CF + 0.05, 2.65, G + 0.005, { tint: '#e9eef0', gain: 0.55, seg: 3 }); b.print('atm', 0.5, 0.92, 1.2, 1.75, G + 0.04); b.handle(1.05, 1.1, 1.9, G + 0.09); b.print('poster', 1.7, 2.35, 1.3, 2.24, G + 0.004); b.print('atm', 2.45, 2.95, 1.35, 2.0, G + 0.004);
  b.level('marble', -0.02, W, G, 0.34, CF, { tint: '#c9c0b2' }); b.box('concrete', 0, W, 0, CF - 0.003, 0.28, 0.36, { tint: '#8d8983', grime: [0.8, 0.4] }); b.flight(0.4, W - 0.1, 0.36, CF, 3, 0.29, 'concrete', { tint: '#9a958d', grime: [0.7, 0.4] }); b.palm(W - 0.28, CF, 0.05, 0.3, 0.16, 0.7, '#2f7a4a'); b.cables(0, W, 3.0, 0.14, 4); return b.done();
}
export const CANARA: Design = { name: 'Canara Bank', width: 7.4, line: { x: 0, z: 0.2 }, wall: [0, 4.5], signs: ['canara-bank'], sheet: CN, paint: paintCanara, build: buildCanara, floors: terrace(0, 7.4, -0.1, 0.36, CF, 3, 0.29, 0.4, 7.3) };

/** The blank white side wall with caged AC units, the second board, and the ramp up to the corner. */
function buildCanaraN(base: number): Shop {
  const b = new Bench(base, 95, sheetOf(CN, CA)), { k } = b, W = 14.5, OPEN = 10.9, ROOF = 13, RZ = 1.25;
  b.box('brick', 0, OPEN, 0, 4.9, -0.3, 0, { ...WHITE_BRICK, seg: 0.9, grime: [0.55, 0.15] }); b.box('brick', 0, W, 4.9, ROOF, -0.3, 0, { ...WHITE_BRICK, seg: 1.1, grime: [0.2, 0.3] }); b.wall('#efede6', OPEN, W, 3.05, 4.9, -0.3, 0.02, [0.3, 0.3], { gain: 1.75 }); b.wall('#efede6', OPEN - 0.2, OPEN, 0, 3.1, -0.4, 0.03, [0.5, 0.2], { gain: 1.75 });
  for (const y of [4.95, 7.6, 10.3]) b.wall('#dedbd2', 0, W, y, y + 0.1, -0.1, 0.05, [0.8, 0.6]); b.wall('#d9d5cb', -0.05, W + 0.05, ROOF, ROOF + 0.75, -0.25, 0.05, [0.5, 0.9]);
  b.board('north', 10.5, 14.8, 3.2, 4.62, 0.05, 0.42, '#e9ebec', { gain: 1.1 }); for (const x of [11.5, 13.2, 14.0]) b.box('paint', x, x + 0.32, 0, 3.1, -0.45, -0.05, { tint: BLUE, seg: 0.8, grime: [0.5, 0.05] });
  // Caged AC units on brackets
  for (const x of [2.9, 4.7, 6.45, 8.0, 9.5]) { const w = x > 7 ? 0.5 : 0.72; b.put('aircon', x, 2.52, 0.38, 0); for (let i = 0; i <= 8; i++) for (const y of [2.42, 3.32]) k.tube('metal', [[x - w + (2 * w * i) / 8, b.h(y), 0.02], [x - w + (2 * w * i) / 8, b.h(y), 0.74]], 0.007, { tint: '#2a2624', round: 4 }); for (let i = 0; i <= 8; i++) k.tube('metal', [[x - w + (2 * w * i) / 8, b.h(2.42), 0.74], [x - w + (2 * w * i) / 8, b.h(3.32), 0.74]], 0.007, { tint: '#2a2624', round: 4 }); for (const y of [2.42, 2.72, 3.02, 3.32]) k.tube('metal', [[x - w, b.h(y), 0.02], [x - w, b.h(y), 0.74], [x + w, b.h(y), 0.74], [x + w, b.h(y), 0.02]], 0.01, { tint: '#2a2624', round: 4 }); if (x > 7) for (const s of [-1, 1]) k.tube('metal', [[x + s * w * 0.9, b.h(2.42), 0.7], [x + s * w * 0.9 + 0.12, b.h(1.5), 0.03]], 0.018, { tint: '#2a2624' }); }
  b.cables(0, 5, 4.35, 0.05, 4); b.cables(5, 10.6, 4.5, 0.05, 4); b.cables(0, 8, 1.9, 0.03, 2); for (const [x, y] of [[10.1, 1.95], [10.5, 1.7]]) { b.box('paint', x, x + 0.34, y, y + 0.4, 0, 0.14, { tint: '#8a7358', grime: [0.4, 0.4] }); }
  // Two upper rows of plain windows: guess
  for (const y of [5.6, 8.2, 10.9]) for (const x of [1.5, 5.2, 8.9, 12.4]) { k.sheet('paint', 1, 1, (u, v): P3 => [x + 1.1 * u, b.h(y + 1.1 * v), 0.006], { tint: '#1f262a' }); b.glazing(x, x + 1.1, y, y + 1.1, 0.03, { tint: '#9a9890', cols: [x + 0.55], w: 0.04 }); b.wall('#d9d5cb', x - 0.1, x + 1.2, y + 1.14, y + 1.22, 0, 0.3, [0.7, 0.6]); }
  // Plinth, ramp and rails
  b.level('concrete', 9.9, 14.75, -0.1, RZ, CF, { tint: '#a39e96' }); b.box('concrete', 9.9, 14.75, 0, CF - 0.003, RZ - 0.04, RZ, { tint: '#55524f', grime: [0.8, 0.5] }); b.print('plinth', 11.7, 14.3, 0.02, CF - 0.03, RZ + 0.002); b.box('concrete', 14.71, 14.75, 0, CF, 0, RZ, { tint: '#55524f' });
  k.sheet('concrete', 12, 2, (u, v): P3 => [4.4 + 5.5 * u, b.h(0.005 + (CF - 0.005) * u), 0.02 + (RZ - 0.02) * v], { flip: true, tint: '#c9c2b4', uv: (u, v) => [5.5 * u, 1.2 * v] }); k.sheet('concrete', 10, 1, (u, v): P3 => [4.4 + 5.5 * u, b.h((0.005 + (CF - 0.005) * u) * v), RZ], { tint: '#6d6965' }); b.railing([[4.45, 0, RZ - 0.04], [9.9, CF, RZ - 0.04], [14.7, CF, RZ - 0.04]], { bars: 3, h: 0.95 });
  return b.done();
}
export const CANARA_N: Design = { name: 'Canara Bank, side wall', width: 14.5, at: line(34.6, 118.9, 20.1, 118.9), line: { x: 0, z: 0 }, wall: [0, 14.5], sheet: CN, paint: paintCanara, build: buildCanaraN, floors: [...terrace(9.9, 14.7, -0.1, 1.21, CF), ...Array.from({ length: 9 }, (_, i) => ({ box: [4.4 + i * 0.611, 5.011 + i * 0.611, 0, 1.21] as [number, number, number, number], y: (CF * (i + 0.5)) / 9, surface: 'concrete' as const }))] };

// ---------------------------------------------------------------- C-13, closed. Everything here is a guess
function build13(base: number): Shop {
  const b = new Bench(base, 96), W = 7.1; b.wall('#c9bda8', 0, W, 3.0, 4.25, -0.25, 0.12, [0.6, 0.5]); for (const x of [0, 2.35, 4.7, W - 0.35]) b.wall('#c9bda8', x, x + 0.35, 0, 3.05, -0.35, 0.05, [0.8, 0.3]); b.box('paint', 0, W, 2.92, 3.02, -0.2, 0.55, { tint: '#8a3a2c', grime: [0.6, 0.5] });
  b.shutter(0.35, 2.35, 0.1, 2.95, -0.18, '#a9a196'); b.shutter(2.7, 4.7, 0.1, 2.95, -0.18, '#8f978f'); b.box('paint', 5.05, W - 0.35, 0.1, 1.0, -0.2, -0.12, { tint: '#6a5a48', grime: [0.5, 0.2] }); b.glazing(5.05, W - 0.35, 1.0, 2.95, -0.16, { tint: '#5a4c3e', cols: [5.9] }); b.flat('fabric', 5.05, W - 0.35, 1.0, 2.95, -0.4, { tint: '#a99a82' }); b.box('concrete', 0, W, 0, 0.1, -0.3, 0.2, { tint: '#8d8983', grime: [0.8, 0.6] }); b.put('aircon', 1.2, 3.3, 0.42, 0.04); b.put('aircon', 5.8, 3.3, 0.42, -0.05); b.cables(0, W, 3.1, 0.16, 4); b.palm(2.52, 0.1, 0.0, 0.3, 0.15, 0.6); return b.done();
}
export const C13: Design = { name: 'C-13 ground floor', width: 7.1, line: { x: 0, z: 0.2 }, wall: [0, 4.25], build: build13 };

// ---------------------------------------------------------------- the floors above, 29.7 m long
function buildUp(base: number): Shop {
  const b = new Bench(base, 97), { k } = b, W = 29.7, ROOF = 13, C = '#f1efe8', band = (x0: number, x1: number, y0: number, y1: number, t = C, out = 0.12, g: [number, number] = [0.25, 0.3]) => b.wall(t, x0, x1, y0, y1, -0.35, out, g, { seg: 1, gain: 1.35 });
  // C-10 and C-11: white, with small windows low down and deep white fins above
  const E = 11.3; band(0, E, 4.48, 4.95); band(0, E, 5.95, 6.35, C, 0.5); b.level('plaster', 0, E, 0, 0.5, 5.95, { tint: '#dcd9d0', under: true, seg: 1 }); for (let i = 0; i < 6; i++) { const x = 0.35 + i * 1.88; band(x - 0.35, x + 0.02, 4.95, 5.95); b.window(x + 0.02, x + 1.18, 4.98, 5.92, 0, { tint: '#8d8d88', cols: 2, deep: 0.16 }); band(x + 1.18, x + 1.53, 4.95, 5.95); } band(E - 0.02, E, 4.95, 5.95);
  // C-12 and C-13: plaster above theobroma, then dark glass between red brick piers over the Beer Cafe
  band(E, 15, 4.24, 6.35, '#dbe6dc'); b.window(12.0, 14.2, 4.95, 6.0, 0.13, { tint: '#8d8d88', cols: 3, sill: '#dbe6dc', deep: 0.02 }); band(14.9, W, 4.24, 4.5, '#5c5f60'); b.box('paint', 14.9, 15.3, 4.5, 6.1, -0.3, 0.12, { tint: '#d8788a', seg: 1 }); for (const x of [17.65, 20.1, 22.4, 24.8, 27.2, 29.35]) b.box('brick', x, x + 0.35, 4.5, 6.15, -0.3, 0.13, { ...RED_BRICK, seg: 0.8 }); [15.3, 18.0, 20.45, 22.75, 25.15, 27.55].forEach((x, i) => { const x1 = [17.65, 20.1, 22.4, 24.8, 27.2, 29.35][i]; b.glazing(x, x1, 4.5, 6.12, -0.1, { tint: '#2b2c2d', cols: [(x + x1) / 2] }); }); b.flat('paint', 14.9, W, 4.3, 6.4, -0.5, { tint: '#16181a', seg: 3 }); b.level('paint', 14.9, W, -0.5, 0, 4.42, { tint: '#24272a', seg: 3 }); band(14.9, W, 6.12, 6.5, '#a8453a', 0.2);
  for (let i = 0; i < 15; i++) k.turned('paint', 15.6 + i * 0.13, b.h(4.55), -0.3, [[0.035, 0], [0.045, 0.13], [0.04, 0.13], [0, 0.02]], { tint: '#c9ced0', round: 8 });
  // The two floors above: fins, windows set back, a ledge at each floor
  for (const [y0, y1] of [[6.35, 9.0], [9.4, 12.2]]) { for (const [x0, x1, t] of [[0, E, C], [E, W, '#efebe0']] as const) { band(x0, x1, y1 - 0.02, y1 + 0.4, t, 0.5); b.level('plaster', x0, x1, -0.9, 0.5, y1 - 0.02, { tint: '#c9c6bd', under: true, seg: 1.2 }); b.flat('plaster', x0, x1, y0, y1, -0.92, { tint: '#eeece5', seg: 1.2, grime: [0.3, 0.2] }); const n = Math.round((x1 - x0) / 0.95), w = (x1 - x0) / n; for (let j = 0; j <= n; j++) { const x = Math.min(x1 - 0.06, Math.max(x0 + 0.06, x0 + w * j)); b.wall(t, x - 0.055, x + 0.055, y0, y1, -0.9, 0.42, [0.3, 0.3], { seg: 1.4, gain: 1.35 }); if (j < n && j % 3 !== 2) { b.flat('paint', x + 0.14, x + w - 0.14, y0 + 0.8, y1 - 0.35, -0.905, { tint: '#22282b', seg: 3 }); b.glazing(x + 0.14, x + w - 0.14, y0 + 0.8, y1 - 0.35, -0.88, { tint: '#eceae4', w: 0.05 }); } } } }
  band(0, W, ROOF - 0.4, ROOF + 0.8, '#e2dfd6', 0.1, [0.4, 0.8]);
  // C-11: the balcony of black flat slats over Sprouts & Berries
  const x0 = 7.2, x1 = 11.5, Z = 1.0; b.box('plaster', x0, x1, 4.47, 4.58, 0, Z, { tint: '#efe9dc', seg: 1 }); for (let i = 0; i < 15; i++) { const y = 4.6 + i * 0.068; b.box('paint', x0, x1, y, y + 0.036, Z - 0.03, Z + 0.02, { tint: '#2a2a2c', bevel: 0.004, seg: 2.5 }); for (const x of [x0, x1 - 0.04]) b.box('paint', x, x + 0.04, y, y + 0.036, 0, Z - 0.03, { tint: '#2a2a2c', bevel: 0, seg: 2 }); } for (let i = 0; i <= 5; i++) b.box('paint', x0 + 0.02 + ((x1 - x0 - 0.1) * i) / 5, x0 + 0.07 + ((x1 - x0 - 0.1) * i) / 5, 4.58, 5.66, Z - 0.08, Z - 0.03, { tint: '#1f1f21', bevel: 0, seg: 2 });
  for (const [x, y, z] of [[7.9, 4.6, 0.45], [9.2, 4.6, 0.45], [10.6, 4.6, 0.45], [11.75, 4.8, 0.62], [13.1, 4.8, 0.5], [14.3, 4.8, 0.5], [3.0, 6.4, 0.2], [18.6, 6.55, 0.42], [23.4, 6.55, 0.42], [27.9, 6.55, 0.42], [6.2, 9.45, 0.2], [21, 9.45, 0.2]]) b.put('aircon', x, y, z, (b.r() - 0.5) * 0.12); for (const [a, c] of [[11.4, 14.9]]) for (const z of [0.25, 0.75]) b.box('metal', a, c, 4.75, 4.79, z, z + 0.04, { tint: '#3a3632', seg: 2 });
  for (const x of [E, 14.95, 22.5]) b.pipe(x, 4.3, ROOF, 0.56, 0.05, '#a9a59a'); b.cables(0, 7, 4.45, 0.22, 4); b.cables(15, 22.5, 4.3, 0.3, 6); b.cables(22.5, W, 4.35, 0.2, 4); return b.done();
}
export const UPPER_E_WEST: Design = { name: 'Floors above the Beer Cafe row', width: 29.7, at: line(20.1, 118.9, 20.1, 89.2), line: { x: 0, z: 0 }, wall: [4.5, 14.5], build: buildUp };
void shapesOf;
