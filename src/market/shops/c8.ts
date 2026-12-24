/**
 * Plot C-8: Ammy's Coffee, Subway, and the black upper floors with Euphoria Spa and Typsy Crow.
 * Signs are measured. Shop insides, the upper windows and AC positions were judged by eye.
 */
import { Font } from 'three/addons/loaders/FontLoader.js';
import comfortaa from '../../assets/fonts/rounded-letters.typeface.json';
import damion from '../../assets/fonts/damion.typeface.json';
import poppins from '../../assets/fonts/poppins.typeface.json';
import { COOL, Front, uv, WARM } from '../front';
import { sub, way } from '../lettering';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';

type F = ConstructorParameters<typeof Font>[0];
const COMFORTAA = new Font(comfortaa as unknown as F), DAMION = new Font(damion as unknown as F), POPPINS = new Font(poppins as unknown as F);
const TILE = '#3a4148', TIN = '#b9babc';

/** Dark tiled pier shared by the fronts of C-8 and C-9. */
export const darkPier = (f: Front, x: number, w = 0.42, top = 3.15) => { f.column([x - w / 2, x + w / 2], [f.base, top], [-0.5, -0.04], TILE, { skin: 'paint', tiles: 0.6, grime: [0.5, 0.1] }); f.solid([x - w / 2, x + w / 2], [-0.5, -0.04], top); };

// ---------- Ammy's Coffee ----------
const A_AT = { bean: [0, 0, 300, 300], stand: [310, 0, 330, 700], wall: [650, 0, 370, 300], menu: [650, 310, 370, 240], yellow: [0, 310, 300, 390] } satisfies Record<string, Area>;
function ammysPrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, ring, box, lines, r } = printer(c, A_AT), dark = '#1f1b18', cream = '#fbe9c8';
  const bean = (x: number, y: number, q: number, colour: string) => { c.fillStyle = colour; c.save(); c.translate(x, y); for (const s of [-1, 1]) { c.save(); c.rotate(s * 0.5); c.beginPath(); c.ellipse(s * q * 0.42, 0, q * 0.36, q * 0.62, 0, 0, 7); c.fill(); c.restore(); } c.restore(); };
  a('bean', dark, 1.5, () => { ring(100, 100, 90, 12, '#f3cf8a'); bean(100, 72, 34, cream); for (const [y, w] of [[112, 120], [130, 104]]) { c.strokeStyle = '#eebd78'; c.lineWidth = 9; c.beginPath(); c.moveTo(100 - w / 2, y + 12); c.lineTo(100 + w / 2, y - 8); c.stroke(); } });
  a('stand', '#f5f1ea', 1, (w, h) => { bean(w / 2, 46, 24, '#33261c'); fit("ammy's", 110, 78, 220, 104, '#33261c', { font: 'rounded' }); fit('Biscoff', 52, 170, 278, 226, '#c8551f', { font: 'rounded' });
    const cup = (x: number, y: number, s: number, t: string, top: string) => { c.fillStyle = t; c.beginPath(); c.moveTo(x - 26 * s, y); c.lineTo(x + 26 * s, y); c.lineTo(x + 18 * s, y + 92 * s); c.lineTo(x - 18 * s, y + 92 * s); c.fill(); c.fillStyle = top; c.beginPath(); c.ellipse(x, y, 28 * s, 12 * s, 0, 0, 7); c.fill(); };
    cup(120, 270, 1.3, '#d9a06a', '#f7ecd9'); cup(236, 300, 0.8, '#b06b3a', '#efd9b4'); for (const [x, y, q, t] of [[90, 470, 52, '#e2b27c'], [220, 500, 60, '#f0e3cf'], [120, 590, 58, '#c98344'], [246, 610, 44, '#e6c08c']] as [number, number, number, string][]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, q, q * 0.6, 0, 0, 7); c.fill(); c.fillStyle = t; c.beginPath(); c.ellipse(x, y - 8, q * 0.7, q * 0.42, 0, 0, 7); c.fill(); } lines(60, 660, 210, 2, 14, '#8a7a6a'); box(0, h - 6, w, h, '#33261c'); });
  a('wall', '#c79a62', 1, (w, h) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (r() < 0.6) bean(22 + i * 41, 24 + j * 42, 11, '#b08450'); c.fillStyle = '#231a14'; c.beginPath(); c.arc(w / 2, h / 2, 104, 0, 7); c.fill(); ring(w / 2, h / 2, 104, 8, '#f2c87e'); bean(w / 2, h / 2, 54, cream); });
  a('menu', '#26201b', 1, (w) => { fit('COFFEE', 24, 20, 150, 40, cream); fit('EATS', 210, 20, 290, 40, cream); lines(24, 56, 150, 12, 14, '#cdbb9b', true); lines(210, 56, w - 234, 12, 14, '#cdbb9b', true); });
  a('yellow', '#e9c21c', 1, (w, h) => { box(0, h - 90, w, h, '#1d1a17'); fit("ammy's", 60, h - 66, 240, h - 26, cream, { font: 'rounded' }); c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(80, 60); c.lineTo(220, 60); c.lineTo(196, 270); c.lineTo(104, 270); c.fill(); c.fillStyle = '#f6e6c8'; c.beginPath(); c.ellipse(150, 60, 74, 26, 0, 0, 7); c.fill(); });
}
export const AMMYS: Design = {
  name: "Ammy's Coffee", width: 3.3, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: ammysPrints,
  build(base) {
    const f = new Front(base, 21), { k } = f, rect = (n: keyof typeof A_AT) => area(1024, A_AT[n]), G = -1.45, B = -6.4;
    // Charcoal board with lit letters standing off it.
    f.box('paint', [0, 3.32], [3.22, 4.28], [-0.2, 0.1], { tint: '#2b2e33', bevel: 0.006, seg: 0.5, grime: [0.1, 0.05] }); f.box('paint', [-0.01, 3.32], [3.18, 3.225], [-0.2, 0.11], { tint: '#1a1b1d', bevel: 0 });
    const glow = { skin: 'glow' as const, tint: '#fff0d4', gain: 1.25 }, rim = { tint: '#e8cfa2' };
    f.word("ammy's", [0.55, 2.68], [3.68, 4.13], 0.125, 0.035, glow, rim, COMFORTAA); k.turned('glow', 2.72, f.h(4.13), 0.14, [[0.02, 0], [0.036, 0]], glow); f.word('COFFEE', [1.1, 2.2], [3.42, 3.55], 0.115, 0.03, glow, rim, POPPINS); for (const x of [0.6, 2.35]) f.box('glow', [x, x + 0.35], [3.472, 3.498], [0.11, 0.14], { ...glow, bevel: 0 });
    k.move(0.24, 0, 0.34, () => f.blade(rect('bean'), 0, 3.63, 0, 0.33, '#e9bd72', 0.07), 0.62); f.tube('metal', [[0.24, 3.98, 0.34], [0.24, 4.1, 0.1]], 0.012, { tint: '#222' });
    // Loft above the board: brown glass with bulbs behind, and an AC unit in front.
    f.wall('#26282a', [0, 3.3], [4.28, 4.42], [-0.5, 0.02]); f.wall('#1f2123', [0, 3.3], [5.02, 5.2], [-0.6, 0.06], [0.8, 0.5]); f.level('veneer', [0, 3.3], 5.0, [-2.4, -0.45], false, { tint: '#8a6238' }); f.flat('plaster', [0, 3.3], [4.3, 5.05], -2.4, { tint: '#6f4d2e' }); f.pane([0, 3.3], [4.42, 5.02], -0.45, 0.1); for (const x of [0.4, 1.0, 1.7]) f.pendant(x, 4.74, -0.9, 5, 0.3); f.ac(2.75, 4.42, 0.0, { bracket: false });
    // The way in: slatted timber ceiling with black spotlights, white pier on the left, dark tiles on the right.
    f.box('plaster', [0, 3.3], [2.98, 3.22], [-0.5, 0.0], { tint: '#77757a', seg: 0.6, grime: [0.4, 0.2] }); for (let z = -1.42; z < -0.5; z += 0.075) f.box('veneer', [0.02, 3.28], [2.99, 3.03], [z, z + 0.055], { tint: '#6f4c2c', bevel: 0, seg: 0.8, turn: true, skip: 'y+' }); f.level('paint', [0, 3.3], 3.05, [-1.5, -0.4], false, { tint: '#1b1613' });
    for (const [x, z] of [[0.7, -0.75], [1.65, -0.95], [2.6, -0.75]]) { k.turned('paint', x, f.h(2.84), z, [[0.045, 0], [0.045, 0.15], [0, 0.15]], { tint: '#141414', round: 12 }); f.down(x, 2.845, z, 0.9, WARM, 0.035); }
    f.column([0, 0.26], [base, 3.0], [-0.5, -0.02], '#dcdad3', { grime: [0.8, 0.3] }); f.solid([0, 0.26], [-0.5, 0], 3); f.box('paint', [0.03, 0.24], [2.1, 2.42], [-0.02, 0.05], { tint: '#b9b3a4', grime: [0.8, 0.8] }); darkPier(f, 3.3);
    f.side('plaster', 0.0, [base, 3.0], [G, -0.5], 1, { tint: '#d8d4ca' }); f.side('plaster', 3.3, [base, 3.0], [G, -0.5], -1, { tint: '#3b3d40' }); f.level('stone', [0, 3.3], base + 0.004, [G, -0.2], true, { tint: '#d9d6d0' });
    f.glazing([0, 3.3], [base, 2.98], G, { frame: '#3a2a1d', bars: [0.95], doors: [[1.0, 2.0]], head: 2.5 });
    // Inside: warm timber, art on the left wall, the counter at the back.
    f.room([0, 3.3], 3.0, [B, G], { floor: '#bda489', floorSkin: 'marble', ceiling: '#7a5636', back: '#c49a68', sides: '#b98d5c' });
    f.sidePrint(rect('wall'), 0.02, [1.2, 2.65], [-4.4, -2.4], 1); f.print(rect('menu'), [0.5, 2.0], [2.1, 2.85], B + 0.05, { gain: 1.4 }); f.counter([0.4, 3.0], base + 1.08, [-5.2, -4.6], { front: '#8a5d34' }); f.shelves([2.1, 3.1], [1.6, 1.95, 2.3], B + 0.02, ['#5d3b22', '#d9c7a4', '#2d2a26', '#a06a3a', '#efe6d2'], { board: '#6b4526', lit: true });
    k.box('metal', 0.8, 1.4, f.h(base + 1.08), f.h(base + 1.45), -5.15, -4.75, { tint: '#d0d0d0', bevel: 0.02 }); for (const [x, z] of [[0.8, -2.2], [1.7, -2.6], [2.6, -2.2], [0.8, -3.8], [1.7, -4.3], [2.6, -3.8]]) f.pendant(x, 2.35, z, 3, 0.5, '#2a211a');
    f.put('cafe-set', 2.5, base + 0.008, -2.5, 1.57, 1, true); f.put('cafe-set', 0.75, base + 0.008, -3.4, 0, 1, true);
    // Out front: the Biscoff stand and a low picture board.
    k.move(2.62, f.h(base + 0.01), -0.12, () => { k.panel(rect('stand'), -0.31, 0.31, 0.12, 1.42, 0.012); k.box('paint', -0.33, 0.33, 0.1, 1.44, -0.012, 0.01, { tint: '#181716', bevel: 0.004 }); for (const s of [-1, 1]) k.tube('paint', [[s * 0.3, 0.1, 0], [s * 0.3, 0.012, 0.16]], 0.012, { tint: '#181716' }); for (const s of [-1, 1]) k.tube('paint', [[s * 0.3, 0.1, 0], [s * 0.3, 0.012, -0.16]], 0.012, { tint: '#181716' }); }, 0.12); f.solid([2.25, 3], [-0.3, 0.05], base + 1.4);
    f.easel(rect('yellow'), 0.75, base, -0.2, 0.48, 0.62, 0.15, '#2a2522'); f.solid([0.45, 1.05], [-0.5, 0], base + 0.8);
    return f.done();
  },
};

// ---------- Subway ----------
const S_AT = { cravers: [0, 0, 330, 460], day: [340, 0, 250, 200], hot: [340, 210, 250, 170], m0: [600, 0, 210, 130], m1: [815, 0, 209, 130], m2: [600, 140, 210, 130], notice: [815, 140, 130, 170], door: [0, 470, 420, 60] } satisfies Record<string, Area>;
function subwayPrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, lines } = printer(c, S_AT), roll = (x: number, y: number, q: number) => { c.fillStyle = '#d79a4c'; c.beginPath(); c.ellipse(x, y, q, q * 0.36, -0.2, 0, 7); c.fill(); c.fillStyle = '#5f9a3a'; c.beginPath(); c.ellipse(x, y + q * 0.14, q * 0.94, q * 0.16, -0.2, 0, 7); c.fill(); c.fillStyle = '#b5452c'; c.beginPath(); c.ellipse(x, y + q * 0.24, q * 0.88, q * 0.1, -0.2, 0, 7); c.fill(); c.fillStyle = '#c98a3e'; c.beginPath(); c.ellipse(x, y + q * 0.4, q * 0.95, q * 0.22, -0.2, 0, 7); c.fill(); };
  a('cravers', '#0b8a4a', 1, (w, h) => { fit('SUB', 226, 20, 262, 36, '#f6c21a', { italic: true, bold: 0.05 }); fit('WAY', 263, 20, 306, 36, '#ffffff', { italic: true, bold: 0.05 }); box(60, 62, 124, 86, '#ffffff'); fit('NEW', 68, 67, 116, 82, '#0b6b3b', { italic: true }); fit('sub', 46, 92, 140, 134, '#f4a62a', { font: 'rounded' }); fit('cravers', 46, 140, 276, 186, '#fff6e2', { font: 'rounded' }); fit('STARTING JUST AT ₹', 48, 206, 162, 217, '#ffffff'); fit('79', 46, 224, 146, 300, '#f4a62a', { font: 'rounded' }); roll(222, 380, 120); lines(24, h - 22, 200, 1, 14, '#bfe2cd'); box(0, h - 4, w, h, '#0a6f3c'); });
  a('day', '#22252a', 1, () => { fit('SUB OF', 18, 18, 132, 46, '#ffffff'); fit('THE DAY', 18, 54, 168, 84, '#ffffff'); lines(18, 106, 210, 2, 18, '#f4b62a'); lines(18, 150, 180, 2, 16, '#c9ccd0'); }); a('hot', '#262a30', 1, () => { fit('HOT & CHEESY', 40, 18, 232, 46, '#ffffff'); lines(40, 60, 170, 1, 18, '#f4b62a'); roll(130, 120, 70); });
  for (const [n, t] of [['m0', '#e9f3ee'], ['m1', '#dff0ea'], ['m2', '#f1f4ec']] as const) a(n, t, 1, (w) => { box(0, 0, w, 22, '#0b8a4a'); roll(56, 66, 40); roll(150, 74, 34); lines(14, 100, 80, 2, 11, '#3c5a4a', true); lines(116, 104, 80, 2, 11, '#c0622c', true); });
  a('notice', '#eeeae0', 1, () => { lines(12, 16, 104, 9, 16, '#8a8880'); }); a('door', '#0b8a4a', 1, () => { fit('SUB', 120, 12, 206, 48, '#f6c21a', { italic: true, bold: 0.06 }); fit('WAY', 210, 12, 312, 48, '#ffffff', { italic: true, bold: 0.06 }); });
}
export const SUBWAY: Design = {
  name: 'Subway', width: 3.5, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: subwayPrints,
  build(base) {
    const f = new Front(base, 33), { k } = f, rect = (n: keyof typeof S_AT) => area(1024, S_AT[n]), G = -1.5, B = -6;
    f.box('paint', [0.02, 3.76], [3.2, 4.25], [-0.2, 0.12], { tint: '#f0f0ee', bevel: 0.006, seg: 0.5, grime: [0.25, 0.1] }); f.box('metal', [0.02, 3.76], [3.17, 3.2], [-0.2, 0.13], { tint: TIN, bevel: 0 });
    // Deep built-up letters, lit from inside.
    const at = (x: number, y: number): [number, number] => [0.02 + x / 170 - 0.3, f.h(4.55 - y / 170)]; k.solid(sub(at), 0.14, 0.17, { skin: 'glow', tint: '#ffc20d', gain: 1.05 }, { tint: '#c98a00' }, 0); k.solid(way(at), 0.14, 0.17, { skin: 'glow', tint: '#00b551', gain: 1.0 }, { tint: '#04712f' }, 0);
    // Dark void over the board, with a rack of AC units.
    f.wall('#232527', [0, 3.5], [4.25, 4.36], [-0.6, 0.02]); f.wall('#1f2123', [0, 3.5], [5.02, 5.2], [-0.6, 0.06], [0.8, 0.5]); f.flat('plaster', [0, 3.5], [4.3, 5.05], -0.62, { tint: '#2a2c2e' }); for (let i = 0; i < 5; i++) f.box('metal', [0.1, 3.4], [4.42 + i * 0.12, 4.44 + i * 0.12], [0.02, 0.05], { tint: '#1b1c1d', bevel: 0, seg: 2 }); f.ac(2.7, 4.36, -0.02, { bracket: false });
    // Concrete soffit, a grey beam, then the shutter box and the glass.
    f.box('plaster', [0, 3.5], [3.02, 3.2], [-1.0, 0.0], { tint: '#9b989b', seg: 0.5, grime: [0.5, 0.2] }); f.box('plaster', [0.2, 3.3], [2.78, 3.02], [-1.05, -0.7], { tint: '#6d6b6e', seg: 0.5, grime: [0.2, 0.3] }); f.level('plaster', [0, 3.5], 3.0, [G, -0.95], false, { tint: '#d9d7d2' });
    f.box('paint', [0.2, 3.3], [2.72, 2.98], [G - 0.05, G + 0.2], { tint: '#8b8f92', seg: 0.6 }); for (const x of [0.9, 2.5]) f.down(x, 2.99, -1.15, 0.6, COOL);
    f.side('plaster', 0.0, [base, 3.0], [G, -0.5], 1, { tint: '#5a5c60' }); f.side('plaster', 3.5, [base, 3.0], [G, -0.5], -1, { tint: '#a9a7a4' }); darkPier(f, 3.5); f.level('stone', [0, 3.5], base + 0.004, [G, -0.2], true, { tint: '#d9d6d0' });
    f.glazing([0.05, 3.45], [base, 2.72], G, { frame: '#3c3f42', bars: [], doors: [[0.75, 1.7]], w: 0.045 });
    f.print(rect('cravers'), [1.95, 2.8], [1.05, 2.24], G + 0.012); f.print(rect('day'), [1.98 - 0.6, 1.98 - 0.02], [1.45, 1.92], G - 0.03); f.print(rect('hot'), [2.84, 3.38], [1.3, 1.68], G + 0.012); f.print(rect('door'), [0.8, 1.65], [1.5, 1.62], G + 0.012); f.print(rect('notice'), [-0.15, 0.13], [1.7, 2.06], -0.036);
    // Inside: pale tiles, menu screens over the counter, square ceiling lights, a green line of light.
    f.room([0.05, 3.45], 2.95, [B, G], { floor: '#d6d3cb', ceiling: '#eceae4', back: '#dfe0d6', sides: '#cfc98f' }); for (const [i, n] of (['m0', 'm1', 'm2'] as const).entries()) { f.box('paint', [0.3 + i * 0.98, 1.24 + i * 0.98], [2.0, 2.6], [B + 0.03, B + 0.07], { tint: '#111' }); f.print(rect(n), [0.32 + i * 0.98, 1.22 + i * 0.98], [2.03, 2.57], B + 0.075, { gain: 2.2 }); }
    f.box('glow', [0.1, 3.4], [2.72, 2.745], [B + 0.6, B + 0.62], { tint: '#6be08a', gain: 1.8, bevel: 0 }); for (const [x, z] of [[0.95, -2.6], [2.5, -2.6], [0.95, -4.3], [2.5, -4.3]]) { f.box('glow', [x - 0.3, x + 0.3], [2.93, 2.945], [z - 0.3, z + 0.3], { tint: '#f4f9ff', gain: 2.4, bevel: 0 }); f.lamps.push({ at: [x, f.h(2.85), z], colour: COOL, power: 2.2, down: true }); }
    f.counter([0.5, 3.4], base + 0.95, [-4.6, -4.0], { front: '#3e7f4f', skin: 'plaster', top: '#e8e6de' }); f.pane([0.55, 3.35], [base + 0.95, base + 1.35], -4.05, 0.05); for (let i = 0; i < 8; i++) k.box('paint', 0.62 + i * 0.34, 0.9 + i * 0.34, f.h(base + 0.95), f.h(base + 1.02), -4.42, -4.12, { tint: f.pick(['#7fae3c', '#c8452e', '#e9c85a', '#d9d2b8', '#5d7f33', '#8a4a30']), bevel: 0.01 });
    f.box('metal', [0.4, 1.2], [base, base + 1.7], [B + 0.05, B + 0.65], { tint: '#c4c8c9', bevel: 0.01 }); f.box('metal', [1.35, 2.1], [base + 0.9, base + 1.45], [B + 0.05, B + 0.5], { tint: '#aeb2b4', bevel: 0.015 }); f.box('paint', [2.3, 3.2], [base, base + 0.92], [B + 0.05, B + 0.6], { tint: '#cfd3d2' }); f.put('cafe-set', 2.55, base + 0.008, -2.6, 1.57, 1, true);
    return f.done();
  },
};

// ---------- the black upper floors ----------
const U_AT = { pink: [0, 0, 420, 1024], cream: [430, 0, 594, 282] } satisfies Record<string, Area>;
function c8Prints(c: CanvasRenderingContext2D) {
  const { area: a, fit, wear } = printer(c, U_AT);
  // The spa's lotus: a heart-topped middle petal with three pairs of petals opening around it, drawn as lines.
  const lotus = (x: number, y: number, s: number, colour: string) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = colour; c.lineWidth = 0.075; c.lineJoin = 'round'; const petal = (A: number, L: number, W: number) => { c.save(); c.rotate(A); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-W, -L * 0.35, -W * 0.8, -L * 0.75, 0, -L); c.bezierCurveTo(W * 0.8, -L * 0.75, W, -L * 0.35, 0, 0); c.stroke(); c.restore(); }; petal(0, 1, 0.36); for (const q of [-1, 1]) { petal(q * 0.5, 0.95, 0.3); petal(q * 0.95, 0.92, 0.27); petal(q * 1.35, 0.8, 0.2); } c.restore(); };
  a('pink', '#d23f7d', 420 / 1.15, () => { const y = (v: number) => 8.15 - v; lotus(0.575, y(7.62), 0.4, '#fbf3f6'); fit('EUPHORIA', 0.1, y(7.45), 1.05, y(7.2), '#fbf3f6', { font: 'narrow', bold: 0.02 }); fit('SPA', 0.1, y(7.08), 1.05, y(6.46), '#ffffff', { font: 'narrow', bold: 0.1 }); fit('9899607848', 0.24, y(6.18), 1.02, y(6.05), '#fbf3f6', { font: 'narrow' }); fit('9560717848', 0.24, y(5.95), 1.02, y(5.82), '#fbf3f6', { font: 'narrow' }); for (const v of [6.17, 5.94]) { c.fillStyle = '#fbf3f6'; c.fillRect(0.12, y(v), 0.055, 0.11); } fit('C-8, 1st Floor', 0.13, y(5.53), 1.02, y(5.41), '#fbf3f6', { font: 'rounded' }); wear(1.15, 2.8, 0.06, 30); });
  a('cream', '#e9ece6', 594 / 3.7, () => { const y = (v: number) => 8.05 - v; lotus(0.45, y(7.16), 0.42, '#c79a3a'); const gold = '#c9992f'; fit('EUPHORIA SPA', 0.815, y(7.585), 3.615, y(7.135), '#8d6a1e', { font: 'roman' }); fit('EUPHORIA SPA', 0.8, y(7.6), 3.6, y(7.15), gold, { font: 'roman' }); fit('9899607848', 0.2, y(6.95), 1.65, y(6.66), gold, { font: 'plain' }); fit('9560717848', 2.1, y(6.95), 3.55, y(6.66), gold, { font: 'plain' }); wear(3.7, 1.75, 0.1, 40); });
}
export const C8_UP: Design = {
  name: 'C-8 upper floors', width: 6.9, line: { x: 0, z: 0 }, at: { a: uv(20.0, 127.4), b: uv(26.9, 127.4) }, wall: [5.2, 14.5], base: 5.2, sheet: 1024, paint: c8Prints, signs: ['up-euphoria-spa', 'up-euphoria-spa-2', 'up-typsy-crow', 'up-typsy-crow-2', 'up-typsy-crow-3'],
  build(base) {
    const f = new Front(base, 41), rect = (n: keyof typeof U_AT) => area(1024, U_AT[n]), W = 6.9, BLACK = '#35383a', FIN = '#2c2f31', wood = ['#5b3a28', '#6d4a34', '#2b2624', '#7a6a58'];
    f.storey([0, W], [5.2, 8.5], { n: 6, sill: 0.55, strip: 0.55, wall: BLACK, fin: FIN, deep: 0.65, blinds: wood, heavy: [3], frame: '#4a3226', grime: [0.9, 0.9] }); f.storey([0, W], [8.5, 11.8], { n: 6, sill: 0.6, strip: 0.6, wall: BLACK, fin: FIN, deep: 0.65, blinds: wood, heavy: [3], frame: '#5a3c2c', grime: [0.9, 0.9] });
    f.wall(BLACK, [0, W], [11.8, 12.1], [-0.8, 0.05], [0.9, 0.7]); f.wall('#2f3234', [0, W], [12.1, 13.3], [-0.3, 0], [0.8, 0.8]); for (const x of [0, W - 0.3]) f.wall(BLACK, [x, x + 0.3], [5.2, 13.3], [-0.8, 0.03], [0.6, 0.6]);
    // Pale streaks where the black paint has worn off the ledges.
    for (let i = 0; i < 26; i++) { const x = 0.3 + f.r() * 6, y = f.pick([5.75, 8.5, 9.1, 11.8, 12.1]), w = 0.04 + f.r() ** 2 * 0.5; f.flat('paint', [x, x + w], [y - 0.02 - f.r() * 0.05, y - 0.004], y > 11 ? 0.054 : 0.004, { tint: '#8d9194', cell: 3 }); }
    // Tall pink board and the wide cream one.
    f.box('paint', [0.35, 1.5], [5.35, 8.15], [0.1, 0.2], { tint: '#b22f66', bevel: 0.006, seg: 0.8 }); f.print(rect('pink'), [0.36, 1.49], [5.36, 8.14], 0.203); f.box('paint', [1.52, 5.2], [6.3, 8.05], [0.06, 0.14], { tint: '#cfd2cb', bevel: 0.006, seg: 0.8 }); f.print(rect('cream'), [1.53, 5.19], [6.31, 8.04], 0.143);
    for (const [x, y] of [[0.9, 8.1], [0.9, 5.4], [2, 8], [4.8, 8], [2, 6.35], [4.8, 6.35]]) f.tube('metal', [[x, y, 0.1], [x, y, -0.2]], 0.016, { tint: '#3b3b3b' });
    // TYPSY CROW, one white capital under another, straight on the wall.
    const high = [13.2, 12.68, 12.16, 11.64, 11.12, 10.6, 10.08, 9.56, 9.04]; f.wall('#2b2b2d', [-0.2, 0.3], [8.9, 13.62], [-0.3, 0.06], [0.4, 0.4]); [...'TYPSYCROW'].forEach((ch, i) => f.word(ch, [-0.12, 0.22], [high[i], high[i] + 0.33], 0.065, 0.045, { tint: '#f3f3f0' }, { tint: '#b9b9b5' }, POPPINS));
    f.box('paint', [2.0, 5.2], [12.1, 13.1], [0, 0.14], { tint: '#1d1f20', bevel: 0.006, seg: 0.7 }); f.word('Café & Bar', [2.4, 4.7], [12.24, 12.96], 0.145, 0.035, { tint: '#f4f4f1' }, { tint: '#a9a9a5' }, DAMION);
    // I (heart) BEER on the roof edge.
    f.box('metal', [2.7, 5.1], [13.3, 13.34], [-0.05, 0], { tint: '#4a4a4a', bevel: 0 }); const white = { tint: '#f4f4f1' }, edge = { tint: '#b5b5b0' }; f.word('I', [2.93, 2.99], [13.4, 13.7], -0.02, 0.05, white, edge, POPPINS); f.word('BEER', [3.55, 4.6], [13.4, 13.7], -0.02, 0.05, white, edge, POPPINS);
    f.k.sheet('paint', 24, 3, (u, v) => { const t = u * 6.2832, q = v; return [3.27 + q * 0.0118 * 16 * Math.sin(t) ** 3, f.h(13.56) + q * 0.0118 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), 0.03]; }, { flip: false, tint: '#d8203c', both: true });
    // Air conditioners on racks, and the cables that go with them.
    f.ac(1.95, 5.2, 0.02); f.ac(4.2, 5.2, 0.05, { scale: 1.05 }); f.ac(5.55, 5.2, 0.05, { scale: 1.05 }); f.ac(6.35, 5.85, 0.02); f.ac(6.35, 6.65, 0.02); for (const x of [2.35, 3.5, 4.15]) f.ac(x, 11.2, -0.5, { bracket: false, scale: 0.85 }); f.cables(9, [-0.3, 7.2], [5.1, 6.4], 0.12, 0.35); f.cables(4, [0, 7], [8.2, 9.4], 0.08, 0.25); f.pipe(5.35, [5.2, 11.9], 0.06, '#c9c7bf', 0.045); f.pipe(-0.12, [5.2, 9], 0.05, '#d9d7cf', 0.04);
    for (let i = 0; i < 6; i++) f.k.leaves(8, 0.13, ['#6f7f3a', '#7d9148'], (e) => ({ p: [5.1 + e() * 0.5, f.h(11.82) + e() * 0.2, 0.05], away: [e() - 0.5, 0.4, 0.8] }));
    return f.done();
  },
};
