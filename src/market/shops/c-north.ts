/**
 * The north side of block C: The Kathi's, Chaayos on its corner, and Buddha Spa and Ouranos Spa on the painted wall above.
 * The inside of Chaayos and everything above 10 m are guesses.
 */
import type { P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { printer, type Area } from '../print';
import { MARKS } from '../../render/marks';
import { Bench, LIGHT, RED_BRICK, WHITE_BRICK, line, sheetOf, terrace, type Outline } from './common';
import { heart } from './kenangan';
import { trace } from './lorenzo';
import kathis from './marks/kathis.json';
import chaayos from './marks/chaayos.json';
import tagline from './marks/chai-snacks.json';
import buddha from './marks/buddha.json';

// ---------------------------------------------------------------- The Kathi's
const KN = 1024, KA: Record<string, Area> = { board: [0, 0, 1020, 230], menu1: [0, 234, 250, 500], menu2: [254, 234, 250, 500], stripes: [508, 234, 300, 500], cooler: [812, 234, 200, 90], cards: [812, 328, 200, 400] };
function paintKathis(c: CanvasRenderingContext2D) {
  const { area, fit, wear, r, box } = printer(c, KA), INK = '#c9c5c8';
  area('board', '#141c36', 1, (w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#10172e'); g.addColorStop(1, '#1b2442'); c.fillStyle = g; c.fillRect(0, 0, w, h); const m = w / 4.05;
    for (const [a, b] of [[0, 0.52], [3.5, 4.05]]) { box(a * m, 0, b * m, h, '#c01c28'); c.save(); c.translate((a + 0.05) * m, h * 0.4); c.rotate(-0.05); fit("Depaul's", 0, 0, (b - a - 0.1) * m, 28, '#f3e9e4', { font: 'rounded', italic: true }); fit('COFFEE', 26, 34, (b - a - 0.13) * m, 48, '#f3e9e4', { font: 'rounded' }); c.restore(); }
    trace(c, kathis as Outline, 0.59 * m, h - (3.83 - 2.95) * m, 3.3 * m, h - (3.17 - 2.95) * m, INK); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(3.39 * m, h - 0.75 * m, 0.075 * m, 0, 7); c.stroke(); fit('R', 3.36 * m, h - 0.79 * m, 3.425 * m, h - 0.71 * m, INK); fit('HOUSE OF KATHI KABABS', 0.72 * m, h - 0.215 * m, 3.12 * m, h - 0.065 * m, INK, { gap: 0.03 }); wear(w, h, 0.08);
  });
  const roll = (x: number, y: number, s: number) => { for (let i = 0; i < 5; i++) { c.save(); c.translate(x + (i - 2) * s * 0.42, y); c.rotate(-0.7); c.fillStyle = ['#a8501e', '#c06a2a', '#8a3a16'][i % 3]; c.beginPath(); c.ellipse(0, 0, s * 0.75, s * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#e0a052'; c.beginPath(); c.ellipse(-s * 0.1, -s * 0.06, s * 0.5, s * 0.06, 0, 0, 7); c.fill(); c.restore(); } };
  for (const [n, side] of [['menu1', 0], ['menu2', 1]] as const) area(n, '#17171b', 1, (w, h) => {
    c.fillStyle = '#f2efe8'; c.beginPath(); c.ellipse(w / 2, 34, 40, 26, 0, 0, 7); c.fill(); fit("The Kathi's", w / 2 - 28, 26, w / 2 + 28, 40, '#c01c28', { font: 'swash' });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 17; j++) { const x = 14 + i * 116; if (j % 6 === 0) { box(x, 76 + j * 14, x + 60, 83 + j * 14, '#e0a43a'); continue; } c.globalAlpha = 0.7; box(x, 77 + j * 14, x + 44 + r() * 34, 81 + j * 14, '#e6e2da'); box(x + 92, 77 + j * 14, x + 106, 81 + j * 14, '#e6e2da'); c.globalAlpha = 1; }
    if (side) { box(8, 330, 124, 490, '#f3f1ea'); fit("Depaul's", 20, 340, 112, 358, '#c01c28', { font: 'rounded', italic: true }); for (let j = 0; j < 9; j++) { box(18, 372 + j * 12, 70 + r() * 20, 377 + j * 12, '#5a5a5a'); box(100, 372 + j * 12, 114, 377 + j * 12, '#5a5a5a'); } roll(188, 420, 44); } else { roll(w / 2, 370, 62); roll(w / 2, 440, 62); }
  });
  area('stripes', '#e9e6de', 1, (w, h) => { for (let i = 0; i < 10; i++) box(i * 30, 0, i * 30 + 15, h, '#1a2038'); wear(w, h, 0.15); });
  area('cooler', '#c01c28', 1, (w) => { fit("Depaul's", 20, 16, w - 20, 52, '#fff', { font: 'rounded', italic: true }); fit('COFFEE', 60, 60, w - 60, 76, '#fff', { font: 'rounded' }); });
  area('cards', '#e8e4da', 1, (w) => { fit('MENU', 40, 20, w - 40, 60, '#c01c28', { font: 'slabHeavy' }); for (let j = 0; j < 20; j++) box(20, 80 + j * 15, 90 + r() * 80, 86 + j * 15, '#4a4a4a'); });
}
function buildKathis(base: number): Shop {
  const b = new Bench(base, 51, sheetOf(KN, KA)), { k } = b, X = 0.8, W = 4.9;
  // Painted wall either side, then the kiosk itself: hatch and counter on the left, menus on the right.
  b.wall('#dcd7cb', 0, X, 0, 4.2, -0.25, 0, [0.95, 0.4]); b.wall('#dcd7cb', X, W, 3.85, 4.2, -0.25, 0, [0.5, 0.4]); const S = 0.4;
  b.board('board', X, X + 4.05, 2.95, 3.85, S - 0.2, S, '#1b1f2c');
  for (const x of [X + 1.35, X + 2.45]) b.box('paint', X + (x - X), X + (x - X) + 0.002, 2.95, 3.85, S + 0.001, S + 0.003, { tint: '#0b0f1c', bevel: 0 });
  b.box('metal', -0.1, W + 0.02, 3.9, 3.95, 0, S + 0.42, { tint: '#d9d9d6', grime: [0.4, 0.3] }); b.box('metal', -0.1, W + 0.02, 3.82, 3.95, S + 0.4, S + 0.43, { tint: '#eceae4' });
  for (const [i, x] of [0.43, 1.2, 1.98, 2.82, 3.5].entries()) { const lx = X + x; k.tube('paint', [[lx, b.h(2.95), S + 0.1], [lx, b.h(2.86), S + 0.1]], 0.006, { tint: '#1a1a1a', round: 4 }); for (let j = 0; j < 9; j++) { const a = (j / 9) * 6.283; k.tube('paint', [0, 0.35, 0.7, 1].map((t): P3 => [lx + Math.cos(a) * (0.03 + 0.13 * Math.sin(t * 1.5)), b.h(2.86 - 0.26 * t), S + 0.1 + Math.sin(a) * (0.03 + 0.13 * Math.sin(t * 1.5))]), 0.0035, { tint: '#24262c', round: 3 }); } for (const [y, R] of [[2.6, 0.16], [2.72, 0.125]]) k.tube('paint', Array.from({ length: 17 }, (_, j): P3 => [lx + Math.cos((j / 16) * 6.283) * R, b.h(y), S + 0.1 + Math.sin((j / 16) * 6.283) * R]), 0.004, { tint: '#24262c', round: 3 }); k.turned('glow', lx, b.h(2.76), S + 0.1, [[0, -0.05], [0.032, -0.02], [0.03, 0.01], [0, 0.05]], { tint: '#ffd9a0', gain: 1.8, round: 8 }); if (i % 2 === 0) b.lamp(lx, 2.7, S + 0.14, 0.4); }
  // Hatch
  const H0 = X + 0.62, H1 = X + 2.38; b.room(X, X + 4.05, 0.02, 3.2, -2.6, -0.02, { wall: '#4a443e', floor: '#5a554e', ceil: '#3a3633', side: '#3c3834', ground: 'concrete' }); b.box('paint', H0, H1, 0.12, 1.32, S - 0.14, S - 0.06, { tint: '#1d1e22', grime: [0.7, 0.3] });
  for (let y = 0.2; y < 1.3; y += 0.075) b.box('paint', H0 + 0.02, H1 - 0.02, y, y + 0.05, S - 0.06, S - 0.045, { tint: '#26272c', bevel: 0.004, seg: 2 }); b.box('stone', H0 - 0.02, H1 + 0.03, 1.32, 1.37, S - 0.5, S + 0.02, { tint: '#3a3b40' });
  b.box('paint', H1 - 0.55, H1 - 0.08, 1.37, 2.1, S - 0.5, S - 0.12, { tint: '#8a1a22' }); b.print('cooler', H1 - 0.53, H1 - 0.1, 1.95, 2.09, S - 0.118); b.flat('glow', H1 - 0.5, H1 - 0.13, 1.42, 1.92, S - 0.118, { tint: '#c9d8e0', gain: 0.6, seg: 2 });
  for (const x of [0.95, 1.1, 1.24]) k.turned('paint', X + x, b.h(1.37), S - 0.2, [[0.035, 0], [0.035, 0.12], [0.012, 0.16], [0.012, 0.19]], { tint: ['#b5231d', '#d9a21e', '#3f7a34'][Math.round(x * 10) % 3], round: 10 });
  b.shelves(X + 0.7, X + 2.3, 1.5, 2.5, -2.55, 3, ['#b9b3a6', '#8a5a34', '#c01c28', '#d9d5ca', '#5a6a4a']); b.box('metal', X + 0.7, X + 2.4, 0.9, 1.0, -2.2, -1.5, { tint: '#b9babc' }); b.lamp(X + 1.4, 2.7, -1.4, 1.1); b.tubeLight(X + 0.9, X + 2.1, 2.9, -1.5, 0.6);
  k.tube('paint', [[X + 0.58, b.h(0), S + 0.02], [X + 0.58, b.h(2.95), S + 0.02]], 0.04, { tint: '#1c3c86', round: 12, grime: [0.6, 0.1] });
  // Striped panels, menus
  b.print('stripes', X, X + 0.52, 0.1, 2.95, S - 0.05); b.box('paint', X, X + 0.52, 0.1, 2.95, S - 0.1, S - 0.052, { tint: '#d9d6ce' }); b.box('paint', X + 2.4, X + 4.05, 0.1, 2.95, S - 0.12, S - 0.032, { tint: '#20222a' }); b.print('stripes', X + 2.42, X + 4.03, 0.12, 2.93, S - 0.03);
  b.poster('menu1', X + 2.48, X + 3.24, 1.15, 2.74, S - 0.02); b.poster('menu2', X + 3.27, X + 4.02, 1.15, 2.74, S - 0.02); b.print('stripes', X + 4.07, W + 0.35, 0.3, 1.75, 0.12); b.box('paint', X + 4.07, W + 0.35, 0.3, 1.75, 0.08, 0.118, { tint: '#d9d6ce' });
  b.box('stone', X, X + 4.05, 0, 0.12, 0, S + 0.02, { tint: '#6f6c68', grime: [0.8, 0.5] }); b.solid(X, X + 4.05, 0, S + 0.02, 2.6);
  b.cables(0, W, 4.05, 0.05, 3); b.pipe(0.2, 0, 4.2, 0.07, 0.04); return b.done();
}
export const KATHIS: Design = { name: "The Kathi's", width: 4.9, line: { x: 0.8, z: 0.4 }, wall: [0, 4.2], sheet: KN, paint: paintKathis, build: buildKathis };

// ---------------------------------------------------------------- Chaayos
const CN = 1024, CA: Record<string, Area> = { heart: [0, 0, 420, 420], hours: [424, 0, 256, 256], menu: [0, 424, 640, 220], art: [684, 0, 330, 420], green: [644, 424, 200, 300], wifi: [848, 424, 160, 220] }, GREEN = '#2f9455', CREAM = '#f5f2ea', T = 0.6;
function paintChaayos(c: CanvasRenderingContext2D) {
  const { area, fit, r, box, round } = printer(c, CA), INK = '#f0ecdc';
  area('heart', '#1f6b4a', 1, (w, h) => {
    c.strokeStyle = '#e9e2c4'; c.lineWidth = 3.4; for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(w / 2, h * 0.99); c.lineTo(w / 2 + i * w * 0.082, -h * 0.05); c.stroke(); } const p = heart(30).map(([x, y]): [number, number] => [w / 2 + x * w * 0.97, h * 0.99 - y * h * 0.98]); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.lineWidth = 9; c.stroke();
    c.lineWidth = 78; c.strokeStyle = '#1f6b4a'; c.beginPath(); c.arc(w / 2, h * 1.02, h * 0.58, -Math.PI * 0.76, -Math.PI * 0.24); c.stroke(); round('RELAX', w / 2, h * 1.02, h * 0.58, 76, 0.265, INK, false, { font: 'slabHeavy' });
  });
  area('hours', '#1f6b4a', 1, (w, h) => { MARKS.dot(c, '#1f6b4a'); c.strokeStyle = '#d9d4bc'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, 0, 7); c.stroke(); trace(c, chaayos as Outline, 74, 40, 182, 84, '#fff'); fit('24', 70, 94, 186, 168, '#fff', { font: 'rounded' }); fit('HOURS', 76, 178, 180, 206, '#fff', { font: 'rounded' }); });
  area('menu', '#1f4a3a', 1, (w, h) => { for (let i = 0; i < 4; i++) { const x = 8 + i * 158; box(x, 8, x + 150, h - 8, i === 1 ? '#f1ead6' : '#17352a'); const ink = i === 1 ? '#1f6b4a' : '#e9e2c4'; fit(['CHAI', 'SNACKS', 'COOLERS', 'MEALS'][i], x + 12, 20, x + 96, 38, ink, { font: 'slabHeavy' }); for (let j = 0; j < 10; j++) { c.globalAlpha = 0.8; box(x + 12, 52 + j * 15, x + 50 + r() * 50, 57 + j * 15, ink); box(x + 122, 52 + j * 15, x + 138, 57 + j * 15, ink); } c.globalAlpha = 1; } });
  area('art', '#f0c668', 1, (w, h) => { c.fillStyle = '#e5a63a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, h * 0.62, 180 - i * 20, Math.PI, 0); c.fillStyle = i % 2 ? '#e5a63a' : '#f4d88e'; c.fill(); } c.fillStyle = '#b0552a'; c.fillRect(w * 0.3, h * 0.5, w * 0.4, h * 0.26); c.fillStyle = '#7a3418'; c.beginPath(); c.ellipse(w / 2, h * 0.5, w * 0.2, 14, 0, 0, 7); c.fill(); fit('meri wali chai', 50, h * 0.85, w - 50, h * 0.94, '#7a3418', { font: 'hand' }); });
  area('green', '#d8d27a', 1, (w, h) => { box(0, 0, w, h, '#8cc34a'); c.fillStyle = '#e8f2c8'; c.beginPath(); c.arc(w / 2, h * 0.4, 66, 0, 7); c.fill(); fit('chai', 60, h * 0.34, w - 60, h * 0.46, '#2f7a3a', { font: 'hand' }); fit('aaj kya?', 40, h * 0.7, w - 40, h * 0.8, '#fff', { font: 'hand' }); });
  area('wifi', '#f3efe2', 1, (w) => { trace(c, chaayos as Outline, 24, 20, w - 24, 66, '#1f6b4a'); for (let j = 0; j < 8; j++) box(20, 86 + j * 15, 90 + r() * 50, 91 + j * 15, '#555'); });
}
const TOP = (x: number) => (x < 8.05 ? 4.1 : x < 8.6 ? 4.1 + ((x - 8.05) / 0.55) * 0.68 : 4.78);
function buildChaayosN(base: number): Shop {
  const b = new Bench(base, 52, sheetOf(CN, CA)), { k } = b, Z = 1.55, END = 9.7, B = -6.4, wall = (x0: number, x1: number, y0: number, y1: number) => b.wall(CREAM, x0, x1, y0, y1, -0.25, 0, [0.2, 0.1], { gain: 1.35 });
  // ---------- cream wall with two tall windows and the open corner ----------
  wall(0, 1.05, T, 3.3); wall(2.5, 3.3, T, 3.3); wall(1.05, 2.5, T, 0.95); wall(4.65, 6.85, T, 3.3); wall(0, END, 3.2, 4.2); wall(1.05, 2.5, 3.05, 3.2); wall(3.3, 4.65, 3.05, 3.2);
  b.glazing(1.05, 2.5, 0.95, 3.05, -0.12, { tint: '#26282a', cols: [1.78] }); b.glazing(3.3, 4.65, T, 3.05, -0.12, { tint: '#26282a', cols: [3.98], rows: [2.6] }); b.handle(4.06, 1.4, 2.3, -0.03); b.print('wifi', 3.42, 3.7, 1.75, 2.1, -0.11);
  k.turned('paint', 6.2, b.h(T), 0.12, [[0.09, 0], [0.09, 2.7]], { tint: '#d9d4c6', round: 14, grime: [0.6, 0.4] }); b.cables(0, 6.8, 3.12, 0.04, 3); for (const x of [5.05, 5.12, 5.2]) k.tube('paint', [[x, b.h(1.1 + (x % 0.1) * 6), 0.02], [x + 0.03, b.h(2.4), 0.03], [x, b.h(3.2), 0.02]], 0.008, { tint: '#cfc9ba', round: 5 });
  for (const x of [6.85, 9.35]) b.wall(CREAM, x, x + 0.35, T, 3.3, -0.35, 0.0, [0.7, 0.3]); b.wall(CREAM, 7.9, 8.2, T, 3.2, -3.6, -3.3, [0.6, 0.3]);
  // ---------- inside: one bright room to the back, open at the corner ----------
  b.level('marble', 0.1, END, B, 0, T + 0.004, { tint: '#b9ae9c' }); b.level('plaster', 0.1, END, B, 0, 3.2, { tint: '#eee8da', under: true }); b.flat('plaster', 0.1, END, T, 3.2, B, { tint: '#f0d9a0' }); k.sheet('plaster', 8, 4, (u, v): P3 => [0.1, b.h(T + 2.6 * v), -6.4 * u], { tint: '#e6dcc4', uv: (u, v) => [6.4 * u, 2.6 * v] });
  b.box('veneer', 0.5, 4.6, T, T + 1.05, -5.0, -4.4, { tint: '#b98a58', seg: 0.6 }); b.box('stone', 0.45, 4.65, T + 1.05, T + 1.1, -5.05, -4.35, { tint: '#e9e5db' }); b.print('menu', 0.9, 4.3, 2.3, 3.05, B + 0.05, { gain: 1.4 }); b.shelves(0.8, 4.3, 1.75, 2.25, B + 0.02, 1, ['#c0392b', '#e8c33a', '#2f9455', '#f0ead8'], { deep: 0.3 }); b.poster('art', 5.4, 6.6, 1.5, 2.9, B + 0.02, '#5a3a22'); b.poster('green', 7.2, 7.9, 1.6, 2.65, B + 0.02, '#f0ead8');
  for (const [x, z] of [[1.4, -1.6], [3.3, -2.0], [5.4, -1.5], [5.6, -3.6], [7.6, -4.7]]) { b.table(x, T, z, 0.36, '#c49a64', '#2a2a2a'); b.chair(x - 0.62, T, z, 1.5, '#2a2a2a', '#c8702a'); b.chair(x + 0.62, T, z, -1.5, '#2a2a2a', '#2f7a4a'); }
  for (const [x, z] of [[1.6, -1.4], [3.6, -1.6], [5.6, -1.6], [2, -3.8], [5.2, -4], [7.6, -4.6], [8.3, -1.8]]) { b.k.tube('paint', [[x, b.h(3.2), z], [x, b.h(2.62), z]], 0.006, { tint: '#222', round: 4 }); k.turned('paint', x, b.h(2.42), z, [[0.17, 0], [0.13, 0.13], [0.03, 0.21]], { tint: '#2f6a48', round: 16 }); k.turned('glow', x, b.h(2.45), z, [[0, -0.02], [0.05, 0.01], [0, 0.06]], { tint: '#ffdf9a', gain: 2.6, round: 10 }); b.lamp(x, 2.38, z, 1.0); }
  // The open corner: dark chairs, a pedestal fan and an easel.
  for (const [x, z] of [[7.7, -0.9], [8.7, -1.6]]) { b.table(x, T, z, 0.32, '#3a2c24'); b.chair(x - 0.55, T, z, 1.4, '#1c1c1d'); b.chair(x + 0.55, T, z + 0.1, -1.5, '#1c1c1d'); }
  k.turned('paint', 7.15, b.h(T), 0.3, [[0.17, 0], [0.17, 0.03], [0.018, 0.06], [0.018, 1.05]], { tint: '#e6e4de', round: 14 }); b.drum(7.15, T + 1.2, 0.24, 0.24, 0.06, '#d9d7d0', 'paint', 22); b.drum(7.15, T + 1.2, 0.3, 0.05, 0.03, '#f2f0ea', 'paint', 12); for (let i = 0; i < 12; i++) k.tube('paint', [[7.15, b.h(T + 1.2), 0.33], [7.15 + Math.cos(i * 0.5236) * 0.24, b.h(T + 1.2) + Math.sin(i * 0.5236) * 0.24, 0.305]], 0.003, { tint: '#bdbbb4', round: 3 });
  b.k.move(8.75, b.h(T), 0.35, () => { for (const x of [-0.3, 0.3]) k.tube('paint', [[x, 0, 0.12], [x * 0.7, 1.4, -0.05]], 0.015, { tint: '#c9b48a', round: 6 }); k.box('paint', -0.32, 0.32, 0.45, 1.35, 0.0, 0.03, { tint: '#f4f2ec' }); }, -0.3);
  // ---------- the green lattice, with the sign standing off it ----------
  b.lattice(0.0, 10.15, 3.25, TOP, Z, GREEN); b.lattice(0.0, 8.0, 3.3, () => 4.05, Z - 0.42, '#2a7f49', { pitch: 0.3 }); for (let x = 0.05; x < 10.1; x += 2.02) { b.box('paint', x, x + 0.05, 3.25, 3.3, 0, Z - 0.05, { tint: GREEN, seg: 2 }); b.box('paint', x, x + 0.05, 4.05, 4.1, 0, Z - 0.05, { tint: GREEN, seg: 2 }); }
  const mv = (x: number, y: number): [number, number] => [x + 0.05, y - 0.02]; b.raised(chaayos as Outline, Z + 0.05, 0.07, { tint: '#fbfaf5', gain: 1.25 }, { tint: '#a9aca6' }, mv); b.raised(tagline as Outline, Z + 0.05, 0.05, { tint: '#fbfaf5', gain: 1.25 }, { tint: '#a9aca6' }, mv); for (const y of [3.45, 3.85]) b.box('paint', 1.1, 3.8, y, y + 0.02, Z + 0.012, Z + 0.05, { tint: '#24693f', seg: 3, bevel: 0 });
  const H = heart(18).map(([x, y]): [number, number] => [9.35 + x * 1.28, 3.42 + y * 1.24]); b.cut('heart', H, Z + 0.085); k.tube('paint', [...H, H[0], H[1]].map(([x, y]): P3 => [x, b.h(y), Z + 0.07]), 0.018, { tint: '#d9d2b2', round: 5 });
  b.drum(8.4, 2.87, Z - 0.1, 0.25, 0.05, '#1a5a3e'); b.disc('hours', 8.4, 2.87, Z - 0.048, 0.247); for (const x of [8.25, 8.55]) k.tube('paint', [[x, b.h(3.05), Z - 0.08], [x, b.h(3.25), Z - 0.08]], 0.008, { tint: '#1a5a3e', round: 4 });
  // ---------- black granite terrace with a ramp and steel rails ----------
  const D = 1.5, RZ = 2.55; b.level('stone', 0, 10.35, 0, D, T + 0.002, { tint: '#8d8a86' }); b.box('paint', 0, 7.3, 0, T - 0.03, D - 0.03, D, { tint: '#2c2d31', seg: 1 }); b.box('stone', 0, 10.35, T - 0.03, T, D - 0.05, D + 0.02, { tint: '#3a3b3f' }); b.box('paint', 7.3, 10.35, 0, T - 0.03, RZ - 0.03, RZ, { tint: '#2c2d31', seg: 1 }); b.level('stone', 7.3, 10.35, D, RZ, T + 0.002, { tint: '#8d8a86' }); b.box('paint', 10.32, 10.35, 0, T, 0, RZ, { tint: '#2c2d31', seg: 1 }); b.box('paint', -0.02, 0, 0, T, 0, D, { tint: '#2c2d31', seg: 1 });
  k.sheet('stone', 14, 2, (u, v): P3 => [1.3 + 6 * u, b.h(0.005 + T * u), D + 0.02 + (RZ - D - 0.02) * v], { flip: true, tint: '#7d7a76', uv: (u, v) => [6 * u, v] }); k.sheet('paint', 10, 1, (u, v): P3 => [1.3 + 6 * u, b.h((0.005 + T * u) * v), RZ], { tint: '#2c2d31' });
  b.railing([[0.02, T, D], [7.25, T, D]], { bars: 3 }); b.railing([[1.35, 0, RZ - 0.03], [7.3, T, RZ - 0.03], [10.3, T, RZ - 0.03], [10.3, T, 0.1]], { bars: 3 }); b.railing([[0.02, T, D], [0.02, T, 0.05]], { bars: 3 });
  for (const [x, z, s, H2, y] of [[0.55, 0.45, 0.7, 0.4, T], [1.75, 0.5, 1.0, 0.42, T], [3.0, 0.42, 0.6, 0.3, T], [5.5, 0.45, 0.85, 0.36, T], [9.85, 0.5, 0.8, 0.4, T]] as const) b.palm(x, y, z, H2, 0.2, s, '#e4e0d6'); b.palm(0.75, 0, 2.1, 0.5, 0.26, 0.9, '#e4e0d6');
  b.box('paint', 1.15, 1.45, T, T + 0.24, 0.12, 0.42, { tint: '#2a8a5a' }); b.box('paint', 1.13, 1.47, T + 0.24, T + 0.48, 0.1, 0.44, { tint: '#2a62b0' });
  return b.done();
}
const ramp = Array.from({ length: 12 }, (_, i) => ({ box: [1.3 + i * 0.5, 1.8 + i * 0.5, 1.52, 2.5] as [number, number, number, number], y: (T * (i + 0.5)) / 12, surface: 'tile' as const }));
export const CHAAYOS_N: Design = { name: 'Chaayos', width: 10.2, line: { x: 0, z: 1.6 }, wall: [0, 4.2], sheet: CN, paint: paintChaayos, build: buildChaayosN, floors: [...terrace(0, 10.3, 0, 1.5, T), ...terrace(7.3, 10.3, 1.5, 2.5, T), ...ramp] };

function buildChaayosW(base: number): Shop {
  const b = new Bench(base, 53, sheetOf(CN, CA)), { k } = b, W = 6.45, Z = 0.7, wall = (x0: number, x1: number, y0: number, y1: number) => b.wall(CREAM, x0, x1, y0, y1, -0.25, 0, [0.2, 0.1], { gain: 1.35 });
  wall(0, W, 3.1, 4.6); wall(3.35, 3.75, 0, 3.2); wall(6.1, W, 0, 3.2); wall(0.35, W, 0, T); wall(0, 0.35, 0, 3.2); wall(3.75, 6.1, T, 0.95);
  b.glazing(3.75, 6.1, 0.95, 3.1, -0.12, { tint: '#26282a', cols: [4.93] }); b.print('green', 3.95, 4.45, 1.5, 2.2, -0.11); b.railing([[0.35, T, -0.05], [3.35, T, -0.05]], { h: 0.8, bars: 3 }); k.sheet('paint', 1, 1, (u, v): P3 => [3.75 + 2.35 * u, b.h(T + 2.6 * v), -1.4], { tint: '#6d5a42' }); b.lamp(4.9, 2.7, -0.7, 0.8);
  b.lattice(-1.5, W, 3.0, (x) => (x < -1.15 ? 4.5 : x < -0.8 ? 4.5 - ((x + 1.15) / 0.35) * 0.7 : 3.8), Z, GREEN); b.raised(chaayos as Outline, Z + 0.05, 0.07, { skin: 'glow', tint: '#fff3d6', gain: 1.2 }, { tint: '#b9b49a' }, (x, y) => [(x - 1.1) * 0.95 + 0.85, (y - 3.35) * 0.95 + 3.08]); for (const x of [1.6, 3.2]) b.lamp(x, 3.4, Z + 0.4, 0.3, LIGHT.warm); for (let x = 0.2; x < W; x += 2) for (const y of [3.0, 3.75]) b.box('paint', x, x + 0.05, y, y + 0.05, 0, Z - 0.05, { tint: GREEN, seg: 2 });
  for (const [x, s] of [[0.8, 0.8], [2.4, 0.9], [4.3, 0.7], [5.6, 0.8]]) b.palm(x, 0, 0.36, 0.36, 0.2, s, '#e4e0d6'); b.cables(0, W, 4.3, 0.04, 3); return b.done();
}
export const CHAAYOS_W: Design = { name: 'Chaayos, garden side', width: 6.45, line: { x: -1.6, z: 0.7 }, wall: [0, 4.6], sheet: CN, paint: paintChaayos, build: buildChaayosW };

// ---------------------------------------------------------------- the wall above
const UN = 1024, UA: Record<string, Area> = { keys: [0, 0, 110, 980], disc: [114, 0, 360, 360], phone: [114, 364, 900, 80], ouranos: [114, 450, 760, 220] };
function paintUpper(c: CanvasRenderingContext2D) {
  const { area, fit, wear, box, ring } = printer(c, UA), GOLD = '#efaa36';
  area('keys', '#121213', 1, (w, h) => { const n = 11, s = h / n; for (let i = 0; i < n; i++) { const y = i * s, q = 68, x = (w - q) / 2; c.strokeStyle = GOLD; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y + s - 14); c.lineTo(x, y + 14); c.lineTo(x + q, y + 14); c.lineTo(x + q, y + s - 32); c.lineTo(x + 24, y + s - 32); c.lineTo(x + 24, y + 38); c.lineTo(x + 46, y + 38); c.stroke(); c.beginPath(); c.moveTo(x - 4, y + s - 14); c.lineTo(x + q + 4, y + s - 14); c.stroke(); } });
  area('disc', GOLD, 1, (w) => { const m = w / 2, INK = '#6a4312'; ring(m, m, 172, 5, INK); ring(m, m, 138, 4, INK); for (let i = 0; i < 40; i++) { c.save(); c.translate(m, m); c.rotate((i / 40) * 6.2832); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-9, -146); c.lineTo(-9, -165); c.lineTo(9, -165); c.lineTo(9, -152); c.lineTo(-1, -152); c.stroke(); c.restore(); } ring(m, m, 98, 4, INK, 0.7, 5.6); fit('B', m - 42, m - 66, m + 46, m + 66, INK, { font: 'serif', italic: true }); });
  area('phone', '#f3a62f', 1, (w) => { c.strokeStyle = '#4a3014'; c.lineWidth = 6; c.beginPath(); c.arc(40, 40, 22, 2.2, 5.6); c.stroke(); c.beginPath(); c.arc(46, 34, 10, 4.7, 7); c.stroke(); fit('9599689176 / 9  9948  176', 78, 18, w - 22, 62, '#3d3428', { gap: 0.03 }); });
  area('ouranos', '#93484a', 1, (w, h) => { c.fillStyle = '#dfe9ee'; c.beginPath(); c.moveTo(34, 124); c.lineTo(76, 66); c.lineTo(94, 80); c.lineTo(110, 58); c.lineTo(142, 124); c.fill(); c.fillStyle = '#7fb0cc'; c.beginPath(); c.moveTo(94, 80); c.lineTo(110, 58); c.lineTo(142, 124); c.lineTo(104, 124); c.fill(); fit('OURANOS SPA', 156, 50, w - 22, 126, '#dfb765', { font: 'roman', bold: 0.02 }); fit('C-14, SECOND FLOOR, S.D.A. MARKET', 156, 150, w - 60, 170, '#e9d6cc'); box(0, h - 12, w, h, '#6d3335'); wear(w, h, 0.2, 40); });
}
function buildUpper(base: number): Shop {
  const b = new Bench(base, 54, sheetOf(UN, UA)), { k } = b, W = 14.6, WHITE = '#f1eee6', ROOF = 14.4, wall = (x0: number, x1: number, y0: number, y1: number, t = WHITE, g: [number, number] = [0.14, 0.2], s: 'plaster' | 'brick' = 'plaster') => b.box(s, x0, x1, y0, y1, -0.3, 0, { tint: t, grime: g, seg: 0.7, bevel: 0.006, gain: 1.45 });
  // ---------- wall round the holes ----------
  wall(0, 4.4, 5.9, ROOF); wall(0, 11.6, 5.3, 6.4); wall(4.15, W, 6.4, ROOF); b.box('brick', 11.6, W, 4.2, 6.4, -0.3, 0, { tint: '#d8a888', grime: [0.6, 0.4], seg: 0.7 }); wall(0, 1.7, 4.2, 5.3); wall(2.8, 3.5, 4.2, 5.3); wall(1.7, 2.8, 5.2, 5.3); wall(1.7, 2.8, 4.2, 4.55); wall(3.5, 4.25, 4.2, 4.55); wall(3.5, 4.25, 5.2, 5.3); wall(4.25, 6.05, 4.2, 5.3); wall(7.35, 9.05, 4.2, 5.3); wall(9.4, 11.6, 4.2, 5.3); wall(6.05, 7.35, 4.2, 4.4); wall(9.05, 9.4, 4.2, 4.4); wall(6.05, 7.35, 5.15, 5.3); wall(9.05, 9.4, 5.15, 5.3);
  for (const [x0, x1, y0, y1] of [[1.7, 2.8, 4.55, 5.2], [3.5, 4.25, 4.55, 5.2], [6.05, 7.35, 4.4, 5.15], [9.05, 9.4, 4.4, 5.15]]) b.window(x0, x1, y0, y1, 0, { tint: x0 < 5 ? '#3a3430' : '#8f9294', cols: x1 - x0 > 1 ? 2 : 1, sill: '#a49c8c' });
  // Patched cement round the two small windows.
  for (const [x0, x1] of [[1.7, 2.8], [3.5, 4.25]]) for (let i = 0; i < 26; i++) { const t = b.r() * 4, s = t % 1, x = t < 1 ? x0 + (x1 - x0) * s : t < 2 ? x1 + 0.07 : t < 3 ? x0 + (x1 - x0) * s : x0 - 0.07, y = t < 1 ? 5.27 : t < 2 ? 4.55 + 0.7 * s : t < 3 ? 4.49 : 4.55 + 0.7 * s; b.box('plaster', x - 0.09 - b.r() * 0.05, x + 0.09 + b.r() * 0.05, y - 0.05 - b.r() * 0.03, y + 0.05 + b.r() * 0.04, -0.01, 0.008 + b.r() * 0.008, { tint: '#9b9282', bevel: 0.006, seg: 1, grime: [0.7, 0.7] }); }
  // Red painted brick, a bricked-up opening under a concrete hood, and the white brick on the right.
  b.box('brick', 0.8, 3.2, 5.92, 9.6, -0.1, 0.02, { ...RED_BRICK, seg: 0.7, grime: [0.5, 0.4] }); b.box('concrete', 3.24, 4.1, 6.55, 7.85, -0.1, 0.006, { tint: '#d6d2c8', seg: 0.5 }); for (let y = 6.55; y < 7.8; y += 0.22) for (let x = 3.26 + ((Math.round(y / 0.22) % 2) * 0.2); x < 4.0; x += 0.42) b.box('concrete', x, Math.min(4.08, x + 0.4), y + 0.01, y + 0.21, 0, 0.02 + b.r() * 0.012, { tint: ['#c9c4b8', '#b5afa2', '#d9d5ca'][Math.floor(b.r() * 3)], bevel: 0.006, seg: 1 }); b.wall('#c4beb0', 3.1, 4.2, 7.88, 8.05, -0.1, 0.55, [0.8, 0.8]);
  b.box('brick', 11.65, W, 5.35, ROOF, -0.1, 0.015, { ...WHITE_BRICK, seg: 0.9, grime: [0.3, 0.1] }); b.box('paint', 7.55, 9.9, 5.8, 6.1, 0, 0.1, { tint: '#8e1f35', grime: [0.4, 0.4] });
  // ---------- machinery ----------
  b.box('paint', 4.95, 5.98, 4.25, 5.55, 0.12, 0.5, { tint: '#e4e2da', bevel: 0.015, grime: [0.4, 0.2] }); for (const y of [4.6, 5.18]) { b.drum(5.3, y, 0.5, 0.25, 0.008, '#1b1b1c', 'paint', 26); for (const R of [0.08, 0.14, 0.2, 0.25]) k.tube('paint', Array.from({ length: 25 }, (_, i): P3 => [5.3 + Math.cos((i / 24) * 6.2832) * R, b.h(y) + Math.sin((i / 24) * 6.2832) * R, 0.522]), 0.004, { tint: '#77756e', round: 3 }); }
  for (const [x0, x1] of [[8.1, 9.0], [9.95, 10.95]]) { b.box('paint', x0, x1, 4.2, 5.2, 0, 0.55, { tint: '#dedcd4', grime: [0.4, 0.3] }); b.box('paint', x0 + 0.14, x1 - 0.2, 4.25, 4.8, 0.55, 0.56, { tint: '#23282a' }); for (let x = x0 + 0.14; x < x1 - 0.2; x += 0.09) b.box('paint', x, x + 0.012, 4.25, 4.8, 0.56, 0.572, { tint: '#6a7a70', bevel: 0, seg: 2 }); for (let y = 4.25; y < 4.8; y += 0.09) b.box('paint', x0 + 0.14, x1 - 0.2, y, y + 0.012, 0.56, 0.572, { tint: '#6a7a70', bevel: 0, seg: 2 }); }
  for (const [x, w] of [[12.1, 1.1], [13.65, 0.85]]) { b.box('paint', x, x + w, 4.55, 5.15, 0.15, 0.6, { tint: '#2f5a48', bevel: 0.012, grime: [0.6, 0.4] }); b.drum(x + w * 0.42, 4.85, 0.6, 0.22, 0.01, '#14201b', 'paint', 22); for (const R of [0.1, 0.16, 0.22]) k.tube('paint', Array.from({ length: 21 }, (_, i): P3 => [x + w * 0.42 + Math.cos((i / 20) * 6.2832) * R, b.h(4.85) + Math.sin((i / 20) * 6.2832) * R, 0.622]), 0.005, { tint: '#5f7a6c', round: 3 }); } b.box('metal', 12.0, 14.6, 4.48, 4.54, 0.1, 0.65, { tint: '#3a3c3a' });
  for (const [x, y, w, h, t] of [[12.15, 5.6, 0.55, 0.45, '#dcd8cc'], [13.05, 5.65, 0.5, 0.48, '#bdb5a2'], [13.62, 5.6, 0.42, 0.4, '#a9a08e'], [14.08, 5.6, 0.42, 0.38, '#c9c2b2']] as const) { b.box('paint', x, x + w, y, y + h, 0.02, 0.2, { tint: t, bevel: 0.01, grime: [0.5, 0.4] }); b.box('paint', x + w * 0.3, x + w * 0.7, y + h * 0.5, y + h * 0.78, 0.2, 0.206, { tint: '#3a4246' }); }
  k.sheet('paint', 6, 2, (u, v): P3 => [11.9 + 1.3 * u, b.h(6.32 - 0.12 * v), 0.02 + 0.75 * v], { tint: '#2a2c2d', both: true }); for (const x of [11.75, 13.2]) { k.tube('metal', [[x, b.h(4.3), 0.6], [x + 0.05, b.h(6.25), 0.6]], 0.016, { tint: '#3a3632' }); k.tube('metal', [[x, b.h(6.2), 0.03], [x, b.h(6.2), 0.7]], 0.014, { tint: '#3a3632' }); }
  for (let i = 0; i < 4; i++) k.tube('paint', [[12.3 + i * 0.4, b.h(5.6), 0.1], [12.3 + i * 0.3, b.h(5.4), 0.12], [12.9 + i * 0.2, b.h(5.25), 0.1], [13 + i * 0.3, b.h(4.9), 0.12]], 0.012, { tint: b.pick(['#1d1d1e', '#8f8b82', '#c9c5ba']), round: 5 }); b.put('aircon', 3.0, 9.75, 0.35, 0.05);
  b.cables(0, 11.8, 5.35, 0.03, 4); b.pipe(0.35, 4.2, ROOF, 0.09, 0.055, '#c9c3b4'); b.pipe(4.6, 4.2, 6.1, 0.05, 0.025, '#d9d5ca'); b.pipe(11.55, 4.2, ROOF, 0.07, 0.04, '#8b3a36');
  // ---------- Buddha Spa: grey slats between two strips of gold key pattern ----------
  const X = 4.15, Z = 0.3; b.box('paint', X, X + 7.43, 6.1, 8.87, 0.02, Z - 0.08, { tint: '#3b3b41' }); const n = 78; k.sheet('paint', n * 4, 4, (u, v): P3 => { const p = (u * n) % 1, d = p < 0.12 || p > 0.68 ? 0 : 1; return [X + 0.31 + 6.81 * u, b.h(6.1 + 2.77 * v), Z - 0.075 + 0.045 * d]; }, { tint: '#77777f', grime: [0.35, 0.2] });
  for (const x of [X, X + 7.12]) b.board('keys', x, x + 0.31, 6.1, 8.87, 0.05, Z, '#121213'); b.raised(buddha as Outline, Z + 0.02, 0.07, { tint: '#ffab2e' }, { tint: '#a8660c' }, (x, y) => [x + X, y], 0.008);
  b.drum(X + 0.85, 8.07, Z - 0.03, 0.43, 0.09, '#a8660c'); b.disc('disc', X + 0.85, 8.07, Z + 0.062, 0.428); b.words('WELLNESS', X + 2.85, X + 4.6, 7.1, 7.4, Z, 0.05, { tint: '#f6f6f4' }, { tint: '#a6a6a8' }); for (const x of [1.85, 4.65]) b.box('paint', X + x, X + x + 0.9, 7.22, 7.27, Z, Z + 0.03, { tint: '#f6f6f4' }); b.board('phone', X + 1.72, X + 5.72, 6.53, 6.88, Z - 0.02, Z + 0.03, '#b9781c');
  // ---------- Ouranos Spa, and two plainer floors above ----------
  b.board('ouranos', 4.13, 6.92, 9.1, 9.9, 0.02, 0.2, '#5d2d30');
  for (const y of [9.95, 12.35]) b.wall('#cfcabd', 0, W, y, y + 0.16, -0.1, 0.18, [0.9, 0.7]); for (const y of [10.55, 12.9]) for (const x of [1.0, 4.4, 7.7, 10.6]) { b.box('paint', x - 0.06, x + 1.56, y - 0.06, y + 1.16, -0.01, 0.012, { tint: '#b9b3a4' }); k.sheet('paint', 1, 1, (u, v): P3 => [x + 1.5 * u, b.h(y + 1.1 * v), 0.014], { tint: '#20262a' }); b.glazing(x, x + 1.5, y, y + 1.1, 0.04, { tint: '#8d8d88', cols: [x + 0.75], w: 0.04 }); b.wall('#cfcabd', x - 0.12, x + 1.62, y + 1.16, y + 1.24, 0, 0.35, [0.8, 0.7]); }
  for (const [x, y] of [[2.95, 10.6], [6.4, 10.6], [9.8, 12.95], [12.9, 10.6]]) { b.put('aircon', x, y, 0.36, (b.r() - 0.5) * 0.12); b.box('metal', x - 0.45, x + 0.45, y - 0.04, y, 0, 0.6, { tint: '#3a3632' }); }
  b.wall('#d5d0c4', 0, W, ROOF, ROOF + 0.75, -0.25, 0.04, [0.6, 0.95]); return b.done();
}
export const UPPER_C_NORTH: Design = { name: 'Buddha Spa and Ouranos Spa', width: 14.6, at: line(21, 89.1, 6.4, 89.1), line: { x: 0, z: 0 }, wall: [4.2, 16], signs: ['up-buddha-spa', 'up-buddha-spa-2', 'up-ouranos-spa'], sheet: UN, paint: paintUpper, build: buildUpper };
