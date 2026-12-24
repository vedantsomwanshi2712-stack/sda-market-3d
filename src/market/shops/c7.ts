/**
 * Plot C-7: a made-up café in front 38, Ikviti, and the brick and white upper floors with gloo.
 * Front 38 is really a closed green shutter. The piers, the white band and its rusty frame are real; the café between them is invented.
 */
import { Matrix4 } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import jost from '../../assets/fonts/jost.typeface.json';
import { COOL, Front, SOFT, uv, WARM, type Span } from '../front';
import { awning } from '../parts';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';
import type { P3 } from '../kit';

const JOST = new Font(jost as unknown as ConstructorParameters<typeof Font>[0]);
/** Turns a shape made about the upright axis so it faces out of the wall. */
const facing = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2));
const MINT = '#6db39b', WHITE = '#dedcd6';

// ---------- the made-up café ----------
const N_AT = { sign: [0, 0, 1024, 252], menu: [0, 260, 400, 260], window: [410, 260, 360, 150], tariff: [780, 260, 200, 300], cup: [410, 420, 180, 180], card: [600, 420, 160, 180] } satisfies Record<string, Area>;
function neemPrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, wear, lines, r } = printer(c, N_AT), green = '#1f4a36', cream = '#f1e7cf';
  const sprig = (x: number, y: number, s: number, t: string) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = t; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(40, -26, 90, -20); c.stroke(); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const u = 12 + i * 14; c.save(); c.translate(u, -u * 0.42 + u * u * 0.0021); c.rotate(q * 0.95 - 0.2); c.beginPath(); c.ellipse(12, 0, 13, 4.2, 0, 0, 7); c.fill(); c.restore(); } c.restore(); };
  a('sign', cream, 1, (w, h) => { c.strokeStyle = green; c.lineWidth = 5; c.strokeRect(14, 14, w - 28, h - 28); fit('Neem & Kettle', 236, 50, 936, 150, green, { font: 'serif' }); fit('CHAI  ·  COFFEE  ·  SNACKS', 312, 178, 860, 204, '#a2502f', { font: 'plain', gap: 0.06 }); sprig(60, 168, 1.65, '#5f8a3e'); wear(w, h, 0.16, 60); });
  a('menu', '#263a30', 1, (w) => { fit('Chai & Coffee', 20, 14, 180, 40, cream, { font: 'serif' }); fit('Snacks', 222, 14, 306, 40, cream, { font: 'serif' }); lines(20, 58, 165, 11, 17, '#d9cfb4', true); lines(222, 58, w - 244, 11, 17, '#d9cfb4', true); });
  a('window', '#1f4a36', 1, () => { fit('FRESH CHAI', 40, 26, 320, 66, cream, { font: 'slab' }); fit('ALL DAY', 100, 84, 260, 120, '#e3a94a', { font: 'slab' }); });
  a('tariff', '#fbf7ec', 1, (w) => { box(0, 0, w, 44, '#a2502f'); fit('TODAY', 56, 12, 144, 32, cream); lines(18, 64, 164, 13, 17, '#6b6458', true); }); a('cup', '#e3a94a', 1, () => { c.fillStyle = '#7a3a1c'; c.beginPath(); c.moveTo(50, 60); c.lineTo(130, 60); c.lineTo(118, 140); c.lineTo(62, 140); c.fill(); c.fillStyle = cream; c.beginPath(); c.ellipse(90, 60, 41, 12, 0, 0, 7); c.fill(); c.fillStyle = '#b06a35'; c.beginPath(); c.ellipse(90, 61, 34, 8, 0, 0, 7); c.fill(); }); a('card', '#f4f1e6', 1, () => { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (r() < 0.55) box(34 + i * 10, 40 + j * 10, 44 + i * 10, 50 + j * 10, '#26241f'); lines(30, 144, 100, 2, 12, '#77736a'); });
}
export const NEEM: Design = {
  name: 'Neem & Kettle (made up)', width: 3.6, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: neemPrints,
  build(base) {
    const f = new Front(base, 97), { k } = f, rect = (n: keyof typeof N_AT) => area(1024, N_AT[n]), W = 3.6, G = -1.3, B = -5.4;
    // Real: peeling white band, rusty frame, dark strip of window above, mint piers and ceiling. The board in the frame is made up.
    f.wall('#e4dccd', [-0.05, 3.58], [3.15, 4.2], [-0.25, 0.04], [0.8, 0.7], { seg: 0.35 }); const rust = { tint: '#4a332c', bevel: 0.003, seg: 0.8, grime: [0.5, 0.5] as Span };
    f.print(rect('sign'), [0.42, 3.16], [3.42, 4.02], 0.075, { grime: [0.25, 0.15] }); f.box('paint', [0.4, 3.18], [3.4, 4.04], [0.045, 0.073], { tint: '#cfc6b0' }); for (const y of [3.35, 4.07]) f.box('metal', [0.2, 3.4], [y, y + 0.03], [0.04, 0.09], rust); for (const x of [0.2, 0.36, 1.78, 3.2, 3.37]) f.box('metal', [x, x + 0.03], [3.35, 4.1], [0.04, 0.07], rust);
    for (let i = 0; i < 14; i++) { const x = 0.1 + f.r() * 3.3, l = 0.1 + f.r() * 0.3; f.flat('paint', [x, x + 0.012 + f.r() * 0.02], [4.2 - l, 4.19], 0.0425, { tint: '#8d8577', cell: 2 }); }
    f.wall(WHITE, [0, W], [4.2, 4.34], [-0.5, 0.04], [0.9, 0.6]); f.wall(WHITE, [0, W], [4.94, 5.2], [-0.8, 0.05], [0.9, 0.4]); f.flat('paint', [0.18, 3.42], [4.3, 5.0], -0.62, { tint: '#35393a' }); f.pane([0.18, 3.42], [4.34, 4.94], -0.55, 0.25); for (const x of [0, 3.42]) f.wall(WHITE, [x, x + 0.18], [4.3, 5.0], [-0.7, 0.04], [0.8, 0.5]); f.box('paint', [0.18, 3.42], [4.86, 4.92], [-0.57, -0.52], { tint: '#6d6a63' });
    k.turned('plaster', 2.05, f.h(4.34), -0.08, [[0.13, 0], [0.18, 0.12], [0.2, 0.13], [0.2, 0.16], [0.16, 0.16], [0.12, 0.06], [0, 0.06]], { tint: '#e2ddd0', round: 18 }); f.cables(3, [0.1, 3.5], [4.1, 4.4], 0.08, 0.2);
    f.level('plaster', [0, W], 3.0, [G, 0.0], false, { tint: '#5fa38c' }); f.box('plaster', [0, W], [2.98, 3.16], [-0.25, 0.03], { tint: MINT, seg: 0.6 }); for (const x of [-0.05, 3.3]) { f.column([x, x + 0.34], [base, 3.0], [-0.42, 0.02], MINT, { grime: [0.9, 0.2] }); f.solid([x, x + 0.34], [-0.42, 0.02], 3); }
    f.side('plaster', 0.0, [base, 3], [G, -0.4], 1, { tint: '#79b8a2' }); f.side('plaster', W, [base, 3], [G, -0.4], -1, { tint: '#79b8a2' }); f.level('marble', [0, W], base + 0.004, [G, -0.2], true, { tint: '#b98f6c' });
    // Made up from here in: shutter rolled up over an ordinary glass front, tube light, a tea counter.
    f.box('paint', [0.1, 3.5], [2.66, 2.96], [G - 0.05, G + 0.24], { tint: '#3f7a66', seg: 0.5 }); f.shutter([0.12, 3.48], [2.52, 2.66], G + 0.09, '#4a8a74', { hood: false }); f.glazing([0.1, 3.5], [base, 2.6], G, { frame: '#5a3a26', bars: [0.95], doors: [[2.2, 3.15]], sill: 0.42, w: 0.06 });
    f.print(rect('window'), [0.98, 1.98], [1.62, 2.02], G + 0.012); f.print(rect('tariff'), [2.4, 2.72], [1.55, 2.03], G + 0.012); f.box('glow', [1.2, 2.4], [2.93, 2.96], [-0.75, -0.7], { tint: '#f2f6ff', gain: 2.4, bevel: 0 }); f.box('paint', [1.15, 2.45], [2.95, 2.99], [-0.77, -0.68], { tint: '#e8e8e4' }); f.lamps.push({ at: [1.8, f.h(2.88), -0.72], colour: COOL, power: 1.1 });
    f.room([0.05, 3.55], 2.95, [B, G], { floor: '#9a7a5c', ceiling: '#ece5d4', back: '#e9dcbc', sides: '#79a890' }); f.print(rect('menu'), [1.1, 2.4], [1.95, 2.8], B + 0.03, { gain: 1.2 }); f.shelves([0.2, 1.0], [1.65, 2.0, 2.35], B + 0.02, ['#c9b48a', '#a2502f', '#1f4a36', '#e9dcbc', '#6b4a2a'], { gap: 0.13, lit: true }); f.shelves([2.55, 3.4], [1.65, 2.0, 2.35], B + 0.02, ['#d9c9a0', '#a2502f', '#1f4a36', '#efe6cf'], { gap: 0.13, lit: true });
    f.counter([0.6, 3.0], base + 1.0, [-4.3, -3.7], { front: '#7a5233' }); f.print(rect('cup'), [1.5, 2.1], [base + 0.2, base + 0.8], -3.695); k.turned('metal', 0.95, f.h(base + 1), -4, [[0.12, 0], [0.13, 0.32], [0.08, 0.4], [0.02, 0.44]], { tint: '#c9a24a', round: 18 }); k.turned('metal', 1.35, f.h(base + 1), -3.95, [[0.1, 0], [0.12, 0.08], [0.09, 0.17], [0.03, 0.2]], { tint: '#b9bbbd', round: 16 }); f.box('glow', [2.05, 2.9], [base + 1.33, base + 1.35], [-4.2, -3.8], { tint: '#ffdf9e', gain: 1.8, bevel: 0 }); f.pane([2.0, 2.95], [base + 1, base + 1.4], -3.72); for (let i = 0; i < 6; i++) k.turned('paint', 2.12 + i * 0.14, f.h(base + 1.01), -3.98, [[0.05, 0], [0.05, 0.05], [0, 0.07]], { tint: f.pick(['#c98a3e', '#8a4a24', '#e2b25a']), round: 9 });
    for (const [x, z] of [[1, -2.3], [2.6, -2.5], [1.8, -3.5]]) f.pendant(x, 2.3, z, 2.95, 0.8, '#2f5a45'); f.put('cafe-set', 0.85, base + 0.008, -2.4, 0.1, 1, true); f.put('cafe-set', 2.75, base + 0.008, -2.9, 1.5, 1, true);
    f.plant(0.52, base, -0.42, { pot: '#a34436', R: 0.17, H: 0.3 }); f.put('palm-far', 0.52, base + 0.05, -0.42, 1, 0.62); f.solid([0.3, 0.72], [-0.62, -0.2], base + 0.6); f.print(rect('card'), [3.38, 3.52], [1.6, 1.76], 0.022);
    return f.done();
  },
};

// ---------- Ikviti ----------
export const IKVITI: Design = {
  name: 'Ikviti', signs: ['ikviti-2'], width: 3.9, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 512,
  paint(c) { const { area: a, fit, ring, lines } = printer(c, { disc: [0, 0, 200, 200], easel: [210, 0, 200, 280] }); a('disc', '#ffd873', 1, () => { ring(100, 100, 92, 14, '#1b1a18'); ring(100, 100, 76, 4, '#c98f1c'); fit('IKVITI', 48, 88, 152, 112, '#3a2f1c', { font: 'plain', weight: 400, gap: 0.12 }); }); a('easel', '#cfa27a', 1, () => { c.fillStyle = '#f3e4cf'; c.beginPath(); c.arc(100, 104, 58, 0, 7); c.fill(); c.fillStyle = '#8a4f2c'; c.beginPath(); c.arc(100, 104, 40, 0, 7); c.fill(); fit('IKVITI', 60, 20, 140, 36, '#3a2a1e', { weight: 400, gap: 0.15 }); lines(40, 190, 120, 5, 14, '#6b4630'); }); },
  build(base) {
    const f = new Front(base, 103), { k } = f, W = 3.9, G = -1.25, B = -6, r: Record<string, Area> = { disc: area(512, [0, 0, 200, 200]), easel: area(512, [210, 0, 200, 280]) };
    f.box('paint', [0.1, 3.82], [3.2, 4.27], [-0.25, 0.1], { tint: '#ecebe6', bevel: 0.008, seg: 0.5, grime: [0.2, 0.1] }); const ink = { tint: '#4a4844' }; for (const [ch, x, w] of [['I', 1.07, 0.05], ['K', 1.41, 0.25], ['V', 1.8, 0.27], ['I', 2.13, 0.05], ['T', 2.43, 0.23], ['I', 2.73, 0.05]] as [string, number, number][]) f.word(ch, [x - w / 2, x + w / 2], [3.54, 3.87], 0.115, 0.04, ink, { tint: '#2f2d2a' }, JOST);
    for (let x = 1.02; x < 2.78;) { const w = 0.02 + f.r() * 0.05; f.box('paint', [x, x + w], [3.445, 3.47], [0.1, 0.106], { ...ink, bevel: 0 }); x += w + 0.014; } // the line under the name is too small to read
    // The loft window, lit, with things on its sill.
    f.wall(WHITE, [0, W], [4.27, 4.36], [-0.6, 0.02], [0.6, 0.5]); f.wall(WHITE, [0, W], [5.0, 5.2], [-0.8, 0.05], [0.9, 0.4]); for (const x of [0, W - 0.12]) f.wall(WHITE, [x, x + 0.12], [4.3, 5.05], [-0.7, 0.03], [0.8, 0.4]); f.glazing([0.12, 3.78], [4.36, 5.0], -0.1, { frame: '#17181a', bars: [1.34, 2.56] }); f.flat('plaster', [0.1, 3.8], [4.3, 5.1], -2.2, { tint: '#e8dcc0' }); f.level('plaster', [0.1, 3.8], 5.04, [-2.2, -0.1], false, { tint: '#efe8d8' }); for (const x of [0.7, 1.9, 3.1]) f.down(x, 5.03, -0.9, 0.8, SOFT); for (let i = 0; i < 9; i++) k.turned('paint', 1.5 + i * 0.13 + (i > 4 ? 0.7 : 0), f.h(4.36), -0.3, [[0.04, 0], [0.05, 0.09], [0.03, 0.12 + f.r() * 0.09], [0, 0.13]], { tint: f.pick(['#f4efe2', '#4f7f8a', '#c98a5a', '#8fae7c']), round: 9 });
    // Green awning with a pale scalloped edge.
    awning(k, 0.0, 3.8, f.h(3.17), { tint: '#8fbf7c', reach: 0.95, drop: 0.2, skirt: 0.2, z: 0.12 }); k.tube('paint', Array.from({ length: 77 }, (_, i): P3 => { const x = (3.8 * i) / 76; return [x, f.h(3.17) - 0.4 + 0.022 * Math.abs(Math.sin(x * 13)), 1.07 + 0.02 * Math.sin(x * 4.1) + 0.032]; }), 0.007, { tint: '#f3f0df', round: 4 });
    for (const [a, b] of [[-0.05, 0.28], [3.62, 3.9]] as Span[]) { f.column([a, b], [base, 3.2], [-0.45, 0.0], '#e4e2dc', { grime: [0.8, 0.2] }); f.solid([a, b], [-0.45, 0], 3); } f.level('plaster', [0, W], 3.05, [G, 0], false, { tint: '#eeebe2' }); f.box('plaster', [0, W], [3.03, 3.24], [-0.04, 0], { tint: '#e4e2dc', bevel: 0, seg: 0.8 }); for (const x of [0.9, 1.95, 3.0]) f.down(x, 3.05, -0.6, 0.8, SOFT); f.side('plaster', 0.02, [base, 3.05], [G, -0.4], 1, { tint: '#e6e2d8' }); f.side('plaster', W, [base, 3.05], [G, -0.4], -1, { tint: '#e6e2d8' }); f.level('marble', [0, W], base + 0.004, [G, -0.2], true, { tint: '#f1ece0' });
    f.glazing([0.1, 3.8], [base, 2.98], G, { frame: '#d9d5ca', bars: [2.75], doors: [[1.4, 2.35]], head: 2.72, w: 0.045 });
    // Inside: pale walls, a staircase going up to the left, a lit cake counter on the right.
    f.room([0.05, 3.85], 3.02, [B, G], { floor: '#efe6d2', ceiling: '#f4efe2', back: '#ecdcb4', sides: '#f0e4c4' }); for (let i = 0; i < 11; i++) { f.box('veneer', [0.12, 1.05], [base + 0.18 * (i + 1) - 0.04, base + 0.18 * (i + 1)], [-2.0 - i * 0.26 - 0.3, -2.0 - i * 0.26], { tint: '#e0b04a', bevel: 0 }); f.box('plaster', [0.12, 1.05], [base + 0.18 * i, base + 0.18 * (i + 1) - 0.04], [-2.0 - i * 0.26 - 0.3, -2.0 - i * 0.26 - 0.27], { tint: '#f4ead0', bevel: 0 }); } for (const s of [0.95]) { k.tube('metal', [[s + 0.12, f.h(base + 0.95), -2.1], [s + 0.12, f.h(base + 2.5), -4.35]], 0.018, { tint: '#22211f' }); for (let i = 0; i < 10; i++) k.tube('metal', [[s + 0.12, f.h(base + 0.18 * i + 0.1), -2.12 - i * 0.24], [s + 0.12, f.h(base + 0.95 + i * 0.165), -2.12 - i * 0.24]], 0.008, { tint: '#22211f' }); }
    f.counter([2.0, 3.7], base + 0.75, [-4.4, -3.8], { front: '#e8dcc0', skin: 'plaster' }); f.box('glow', [2.05, 3.65], [base + 1.28, base + 1.295], [-4.3, -3.9], { tint: '#ffe2ae', gain: 2, bevel: 0 }); f.pane([2.02, 3.68], [base + 0.75, base + 1.32], -3.82); f.lamps.push({ at: [2.8, f.h(base + 1.2), -4.05], colour: WARM, power: 0.6 }); for (const y of [base + 0.78, base + 1.04]) for (let i = 0; i < 8; i++) k.turned('paint', 2.15 + i * 0.2, f.h(y), -4.05, [[0.07, 0], [0.07, 0.06], [0.03, 0.09], [0, 0.09]], { tint: f.pick(['#e9c77a', '#8a4a2a', '#f4ead8', '#c96a4a', '#d9b48a']), round: 10 }); f.shelves([2.0, 3.7], [1.75, 2.1, 2.45], B + 0.02, ['#efe4c8', '#c9964a', '#7a4a2a', '#8fae7c', '#f7f2e6'], { lit: true });
    for (const [x, z] of [[1.6, -2.4], [3.0, -2.4], [1.6, -4], [3, -5]]) f.pendant(x, 2.4, z, 3.0, 0.7, '#e6d9b8'); f.put('cafe-set', 2.9, base + 0.008, -2.6, 1.5, 1, true);
    k.move(0.12, 0, 0.3, () => f.blade(r.disc, 0, 3.07, 0, 0.27, '#1b1a18', 0.08), 0); f.tube('metal', [[0.12, 3.34, 0.3], [0.12, 3.45, 0.05]], 0.012, { tint: '#222' }); f.easel(r.easel, 2.9, base, -0.35, 0.42, 0.6, -0.15); f.solid([2.65, 3.15], [-0.6, -0.15], base + 0.9);
    // Frangipani in a grey tub on the left, a big pot on the right.
    const trunk: P3[] = [[0.62, base + 0.35, -0.15], [0.58, base + 0.8, -0.1], [0.68, base + 1.2, 0.0]]; f.plant(0.62, base, -0.15, { pot: '#aaa89f', R: 0.2, H: 0.36, rx: 0.12, ry: 0.08, n: 14 }); f.tube('paint', trunk, 0.022, { tint: '#8f8a78', round: 7 }); for (const [dx, dy, dz] of [[-0.35, 1.75, 0.1], [0.1, 1.9, 0.25], [0.45, 1.65, 0.05], [0.2, 1.55, -0.3], [-0.15, 1.5, 0.35]]) { f.tube('paint', [trunk[2], [0.68 + dx * 0.6, base + 1.2 + (dy - 1.2) * 0.6, dz * 0.6], [0.68 + dx, base + dy, dz]], 0.014, { tint: '#8f8a78', round: 6 }); k.leaves(13, 0.27, ['#4c7a2d', '#5d8a34', '#7a9f3c'], (e) => { const a = e() * 6.28; return { p: [0.68 + dx, f.h(base + dy), dz], away: [Math.cos(a), 0.7, Math.sin(a)] }; }); } f.solid([0.4, 0.85], [-0.37, 0.07], base + 1); f.plant(3.42, base, -0.6, { pot: '#2f6f8a', R: 0.19, H: 0.36, rx: 0.3, ry: 0.36, n: 130 });
    return f.done();
  },
};

// ---------- upper floors ----------
export const C7_UP: Design = {
  name: 'C-7 upper floors', width: 7.5, line: { x: 0, z: 0 }, at: { a: uv(12.5, 127.4), b: uv(20.0, 127.4) }, wall: [5.2, 14.5], base: 5.2, signs: ['up-gloo'],
  build(base) {
    const f = new Front(base, 109), { k } = f, W = 7.5, brick = '#cfc9ee', white = '#f2f1ed', n = 8, B = W / n;
    const o = { n, stripN: 8, wall: brick, skin: 'brick' as const, fin: white, deep: 0.7, frame: '#f0efea', glass: '#2a2d2e', heavy: [0, 4, 8], heavySkin: 'brick' as const, heavyTint: brick, blinds: ['#c9b38a', '#8a8f90', '#d9cfb8'], grime: [0.3, 0.15] as Span };
    for (const [y0, y1] of [[5.2, 8.55], [8.55, 11.75]] as Span[]) {
      f.storey([0, W], [y0, y1], { ...o, sill: 0.55, front: 0.26, strip: 0.5 }); const lo = y0 + 0.85, hi = y1 - 0.75; f.box('plaster', [0.13, W - 0.13], [lo - 0.12, lo], [-0.75, -0.5], { tint: white, bevel: 0, seg: 0.8 }); f.box('brick', [0, W], [y1 - 0.16, y1 + 0.02], [-0.1, 0.03], { tint: brick, seg: 0.8 });
      // Pairs of white-framed windows pushed out to the face, with a white box under each.
      for (const c of [1, 5]) { const a = B * c + 0.04, b = B * (c + 2) - 0.04, m = (a + b) / 2; for (const x of [a, m - 0.05, b - 0.1]) f.box('paint', [x, x + 0.1], [lo - 0.02, hi], [-0.55, 0.0], { tint: white, bevel: 0.006, seg: 0.7 }); f.box('paint', [a, b], [hi - 0.08, hi], [-0.55, 0], { tint: white, seg: 0.8 }); f.box('paint', [a, b], [lo - 0.02, lo + 0.06], [-0.55, 0], { tint: white, seg: 0.8 }); for (const [p, q] of [[a + 0.1, m - 0.05], [m + 0.05, b - 0.1]] as Span[]) { f.pane([p, q], [lo + 0.06, hi - 0.08], -0.07, 0.3); f.flat('fabric', [p, q], [lo + 0.06, hi - 0.08], -0.16, { tint: f.pick(['#aab4b6', '#c9c4b4', '#98a4a8']) }); f.box('paint', [p - 0.02, q + 0.02], [lo - 0.3, lo - 0.05], [-0.5, 0.02], { tint: '#e6e4de', bevel: 0.012, seg: 0.6, grime: [0.6, 0.3] }); } }
    }
    f.wall(white, [0, W], [11.77, 12.0], [-0.9, 0.05], [0.7, 0.4]); f.box('brick', [0, W], [12.0, 13.25], [-0.3, 0.0], { tint: brick, seg: 0.6, grime: [0.4, 0.4] }); f.wall(white, [0, W], [13.25, 13.35], [-0.35, 0.05], [0.8, 0.6]);
    // gloo: rings and a bar, the first o in gold.
    const ring = (x: number, y: number, R: number, r: number, tint: string) => k.at(facing(x, f.h(y), 0.005), () => { k.turned('paint', 0, 0, 0, [[R, 0], [R, 0.05], [r, 0.05], [r, 0]], { tint, round: 32 }); });
    const S = 0.0, dark = '#26262b'; ring(S + 0.98, 12.63, 0.15, 0.065, dark); ring(S + 0.98, 12.32, 0.13, 0.055, dark); f.box('paint', [S + 1.1, S + 1.17], [12.34, 12.72], [0, 0.055], { tint: dark }); f.box('paint', [S + 1.24, S + 1.32], [12.49, 13.0], [0, 0.055], { tint: dark }); ring(S + 1.51, 12.63, 0.155, 0.06, '#c9952e'); ring(S + 1.86, 12.63, 0.15, 0.065, dark); f.word('STARTUP STUDIO', [5.6, 6.65], [12.2, 12.3], 0.002, 0.012, { tint: '#4a2f28' }, { tint: '#3a241e' }, JOST);
    for (const [x, y] of [[0.55, 8.9], [6.95, 8.9]]) f.plant(x, y + 0.02, -0.35, { pot: '#7a4a35', R: 0.15, H: 0.25, rx: 0.2, ry: 0.35, n: 50 }); f.ac(2.0, 5.5, 0.0, { bracket: true }); f.ac(5.55, 5.5, 0.0); f.cables(3, [0, W], [5.2, 5.5], 0.08, 0.12);
    return f.done();
  },
};
