/**
 * Lorenzo Luxury Spa on the first floor of C-21, with What a Comic Show on the parapet above: the upper south and north walls of block L.
 * The north wall behind the board is a guess.
 */
import type { P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { printer, type Area } from '../print';
import { MARKS } from '../../render/marks';
import { Bench, line, sheetOf, type Outline } from './common';
import word from './marks/lorenzo.json';
import spa from './marks/lorenzo-spa.json';
import lotus from './marks/lotus.json';

const N = 1024, AT: Record<string, Area> = { first: [0, 0, 560, 130], phones: [0, 134, 420, 168], small: [564, 0, 320, 393], bubble: [0, 400, 300, 300], resto: [310, 400, 240, 86], bar: [310, 490, 240, 86], cute: [888, 0, 130, 160] };
const LORENZO = word as Outline, RED = '#ff3a55';

/** Paints traced shapes on a canvas, stretched into a box. */
export function trace(c: CanvasRenderingContext2D, o: Outline, x0: number, y0: number, x1: number, y1: number, colour: string) {
  const xs = o.flatMap((s) => s[0].filter((_, i) => !(i % 2))), ys = o.flatMap((s) => s[0].filter((_, i) => i % 2)), [a, b, d, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; c.fillStyle = colour;
  for (const loops of o) { c.beginPath(); for (const l of loops) { for (let i = 0; i < l.length; i += 2) { const X = x0 + ((l[i] - a) / (b - a)) * (x1 - x0), Y = y1 - ((l[i + 1] - d) / (e - d)) * (y1 - y0); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); } c.fill('evenodd'); }
}
/** The board as three short lines under a lotus, used on small signs. */
export function lorenzoStack(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  trace(c, lotus as Outline, x + w * 0.34, y + h * 0.05, x + w * 0.66, y + h * 0.21, '#f6f2ea'); trace(c, LORENZO.slice(0, 7), x + w * 0.08, y + h * 0.27, x + w * 0.93, y + h * 0.47, RED); trace(c, LORENZO.slice(7), x + w * 0.08, y + h * 0.51, x + w * 0.93, y + h * 0.71, RED); trace(c, spa as Outline, x + w * 0.1, y + h * 0.75, x + w * 0.9, y + h * 0.95, RED);
}
/** The same in one line. */
export function lorenzoLine(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour = RED) { const k = w / 7.42; trace(c, LORENZO, x, y, x + 6.05 * k, y + h, colour); trace(c, spa as Outline, x + 6.6 * k, y, x + w, y + h, colour); }

function paint(c: CanvasRenderingContext2D) {
  const { area, fit, wear, r } = printer(c, AT), GOLD = '#f7cf1c';
  area('first', '#15120f', 1, (w, h) => { c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.ellipse(68, h / 2, 48, 40, 0, 0, 7); c.stroke(); fit('F', 48, 36, 90, 94, GOLD, { font: 'slab', italic: true, bold: 0.03 }); fit('FIRST FLOOR', 138, 34, w - 18, 96, GOLD, { font: 'slab', italic: true, bold: 0.02 }); });
  area('phones', '#15120f', 1, (w) => { fit('9773510078', 18, 16, w - 18, 74, GOLD, { font: 'slab' }); fit('9773510079', 18, 92, w - 18, 150, GOLD, { font: 'slab' }); });
  area('small', '#17171a', 1, (w, h) => lorenzoStack(c, 0, 0, w, h));
  area('bubble', '#3e3542', 1, (w, h) => { ['WHAT', 'A COMIC', 'SHOW!'].forEach((t, i) => { const [a, b] = [[78, 212], [44, 254], [66, 232]][i], y = 56 + i * 64; c.save(); c.translate(w / 2, y + 26); c.rotate(-0.06); c.translate(-w / 2, -y - 26); fit(t, a + 5, y + 5, b + 5, y + 54, '#17131a', { font: 'heavyItalic' }); fit(t, a, y, b, y + 49, '#cfcad6', { font: 'heavyItalic', bold: 0.06 }); fit(t, a + 3, y + 3, b - 3, y + 46, '#8d8896', { font: 'heavyItalic' }); c.restore(); }); });
  for (const [n, t] of [['resto', 'RESTO'], ['bar', 'BAR']]) area(n, '#d9a520', 1, (w, h) => { const inset = t === 'BAR' ? 46 : 18; fit(t, inset + 3, 25, w - inset + 3, 68, 'rgba(255,220,120,.6)', { font: 'slabHeavy' }); fit(t, inset, 21, w - inset, 64, '#4a4038', { font: 'slabHeavy' }); wear(w, h, 0.12); });
  area('cute', '#5a4a30', 1, (w, h) => { for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(20,14,8,${r() * 0.4})`; c.fillRect(r() * w, r() * h, 30, 3); } }); void MARKS;
}

/** The lit board: x0 is its left end, k the length of the word against the southern one. */
function sign(b: Bench, x0: number, w: number, z: number, k: number, y0 = 5.2, y1 = 6.95) {
  b.box('paint', x0, x0 + w, y0, y1, z - 0.12, z, { tint: '#2c1f28', bevel: 0.006, seg: 1 }); for (let x = x0 + 1.95; x < x0 + w - 0.4; x += 1.95) b.box('paint', x, x + 0.012, y0, y1, z, z + 0.002, { tint: '#120b10', bevel: 0, seg: 4 });
  const lift = y0 - 5.2, mv = (x: number, y: number): [number, number] => [x0 + x * k, y + lift]; for (const o of [LORENZO, spa as Outline]) b.raised(o, z + 0.02, 0.09, { skin: 'glow', tint: RED, gain: 1.25 }, { tint: '#5a0f1c' }, mv);
  b.raised(lotus as Outline, z + 0.02, 0.09, { skin: 'glow', tint: '#f3dcf6', gain: 1.15 }, { tint: '#8a6a94' }, mv);
  for (let i = 0; i < 6; i++) b.lamp(x0 + (w * (i + 0.5)) / 6, 5.75 + lift, z + 0.45, 0.22, [1, 0.22, 0.3]);
}

function south(base: number): Shop {
  const b = new Bench(base, 77, sheetOf(N, AT)), { k } = b, W = 12, Z = 1.1;
  // ---------- old wall behind, with one window ----------
  b.wall('#8f9da6', 0, 4.4, 4.98, 7.0, -0.25, 0, [0.9, 0.7]); b.wall('#a59f94', 4.4, W, 4.98, 7.0, -0.25, 0, [0.9, 0.7]); b.window(1.2, 2.7, 5.45, 6.6, 0.02, { tint: '#6d6a64', cols: 2, sill: '#8f9da6', deep: 0.02 });
  b.pipe(3.6, 5.0, 7.0, 0.07); b.put('aircon', 0.65, 5.12, 0.4, 0.05); b.put('aircon', 3.0, 5.12, 0.4, -0.06); b.box('metal', 0, 4.1, 5.05, 5.1, 0.1, 0.62, { tint: '#3a3632' });
  // ---------- parapet in grey tin, pipe rail above, darker wall behind ----------
  b.wall('#9c9a94', 0, W, 6.9, 7.02, -0.2, Z - 0.08, [0.9, 0.9]); const T = 60;
  k.sheet('paint', T * 4, 1, (u, v): P3 => { const p = (u * T) % 1, d = p < 0.28 ? 0 : p < 0.36 ? (p - 0.28) / 0.08 : p < 0.86 ? 1 : (1 - p) / 0.14; return [W * u, b.h(7.0 + 1.04 * v), Z - 0.1 + 0.03 * d]; }, { tint: '#b7b8ba', grime: [0.6, 0.25] });
  for (const y of [7.0, 8.02]) b.box('metal', -0.02, W + 0.02, y, y + 0.05, Z - 0.12, Z - 0.03, { tint: '#a3a4a6', seg: 2 }); b.box('paint', 0, W, 8.07, 8.13, Z - 0.35, Z - 0.3, { tint: '#2f6a50', seg: 2, grime: [0.6, 0.6] });
  for (let i = 0; i <= 6; i++) b.box('metal', (W * i) / 6 - 0.025, (W * i) / 6 + 0.025, 7.0, 8.75, Z - 0.16, Z - 0.11, { tint: '#b9bab8', seg: 2 }); b.box('metal', 0, W, 8.7, 8.75, Z - 0.16, Z - 0.11, { tint: '#b9bab8', seg: 2 });
  b.wall('#6f7375', 0, W, 7.0, 8.85, -0.2, 0.2, [0.7, 0.95]); b.level('concrete', 0, W, 0.2, Z - 0.1, 7.03, { tint: '#b5b0a6', seg: 1.5 }); for (let x = 0; x < W; x += 0.5) b.wall('#666a6c', x, x + 0.5, 8.85, 8.86 + b.r() * 0.1, -0.2, 0.18, [0.9, 0.9], { bevel: 0.02 });
  k.turned('paint', 10.4, b.h(8.85), -0.9, [[0.55, 0], [0.55, 0.9], [0.4, 1.08], [0.18, 1.12], [0.18, 1.18], [0, 1.18]], { tint: '#17181a', round: 22 });
  // ---------- the boards ----------
  const X = 4.15; sign(b, X, 8, Z + 0.06, 1); b.board('first', X - 0.05, X + 2.3, 6.4, 6.95, Z + 0.06, Z + 0.17, '#15120f'); b.board('phones', X + 6.25, X + 8, 6.25, 6.95, Z + 0.06, Z + 0.18, '#15120f');
  b.box('paint', 12.25, 13.35, 5.0, 6.35, Z + 0.05, Z + 0.17, { tint: '#121214' }); b.print('small', 12.255, 13.345, 5.005, 6.345, Z + 0.172, { gain: 1.35 }); b.lamp(12.8, 5.7, Z + 0.5, 0.15, [1, 0.25, 0.3]); for (const y of [5.2, 6.2]) b.box('metal', 11.9, 12.3, y, y + 0.04, Z + 0.06, Z + 0.1, { tint: '#2b2826' });
  b.board('resto', 5.85, 6.7, 7.25, 7.55, Z - 0.05, Z + 0.1, '#b98a16'); b.board('bar', 8.05, 8.85, 7.22, 7.55, Z - 0.05, Z + 0.1, '#b98a16');
  // Speech bubble: a purple rim standing proud of a dark plate.
  const tail = (g: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i <= 44; i++) { const a = -0.62 - (i / 44) * 5.72; p.push([7.35 + Math.cos(a) * 0.5 * g, 7.6 + Math.sin(a) * 0.45 * g]); } p.push([7.35 + 0.42 * g, 7.6 - 0.6 * g]); return p; };
  b.cut('bubble', tail(0.94), Z + 0.03); const rim = tail(1); k.tube('paint', [...rim, rim[0], rim[1]].map(([x, y]): P3 => [x, b.h(y), Z + 0.04]), 0.04, { tint: '#8a5076', round: 6 });
  for (const x of [5.6, 7.9, 10.9]) k.tube('paint', [[x, b.h(8.74), Z - 0.12], [x + 1.4, b.h(8.95), -0.1]], 0.012, { tint: '#8d8f90' }); b.cables(4.2, 12, 5.12, Z + 0.02, 4);
  for (const x of [0.3, 4.2, 8, 11.8]) b.box('metal', x, x + 0.05, 4.98, 7.0, Z - 0.14, Z - 0.09, { tint: '#4d443c', seg: 2 });
  return b.done();
}

function north(base: number): Shop {
  const b = new Bench(base, 78, sheetOf(N, AT)), W = 12;
  b.wall('#b9b1a2', 0, W, 4.18, 7.3, -0.25, 0, [0.9, 0.5]); b.wall('#8d8a84', 0, W, 7.3, 8.9, -0.25, 0.02, [0.5, 0.9]); b.wall('#a39c8f', -0.02, W + 0.02, 7.22, 7.4, -0.2, 0.14, [0.9, 0.9]); b.wall('#a39c8f', 0, W, 8.86, 9.0, -0.25, 0.08, [0.8, 0.9]);
  for (const x of [7.6, 9.5]) b.window(x, x + 1.3, 5.3, 6.6, 0.03, { tint: '#8b7a66', cols: 2, sill: '#a9a294', curtain: '#8f8676', deep: 0.02 });
  sign(b, 0.3, 6.7, 0.3, 6.5 / 7.4, 5.2, 7.05); b.board('first', 0.3, 2.5, 6.62, 7.0, 0.3, 0.42, '#15120f'); b.board('phones', 5.1, 7.0, 6.45, 7.03, 0.3, 0.42, '#15120f'); for (const x of [0.6, 3.6, 6.7]) b.box('metal', x, x + 0.05, 5.3, 6.9, 0, 0.2, { tint: '#3a3632', seg: 2 });
  for (const x of [7.9, 9.2, 10.9]) b.put('aircon', x, 4.45, 0.42, (b.r() - 0.5) * 0.1); b.box('metal', 7.3, 11.6, 4.4, 4.44, 0.1, 0.65, { tint: '#2b2826' }); b.pipe(11.6, 4.2, 8.8, 0.08); b.pipe(7.25, 4.2, 8.8, 0.08, 0.035); b.cables(7, 12, 5.05, 0.05, 4); b.cables(0, 7, 4.9, 0.08, 3);
  return b.done();
}
export const LORENZO_SOUTH: Design = { name: 'Lorenzo Luxury Spa, south', width: 12, at: line(-11.6, 68, 0.4, 68), line: { x: 0, z: 0 }, wall: [5, 10], signs: ['up-lorenzo-spa', 'up-lorenzo-spa-3', 'up-what-a-comic-show'], sheet: N, paint, build: south };
export const LORENZO_NORTH: Design = { name: 'Lorenzo Luxury Spa, north', width: 12, at: line(0.4, 77.7, -11.6, 77.7), line: { x: 0, z: 0 }, wall: [4.2, 10], signs: ['up-lorenzo-spa-2'], sheet: N, paint, build: north };
