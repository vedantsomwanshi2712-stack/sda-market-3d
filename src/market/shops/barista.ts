/**
 * Plot C-5: Barista on two sides of the corner, its terrace, and the white building with the Xero Degrees boards above.
 * Signs and the outer columns are measured; doors, planting and the inside were judged by eye.
 */
import { Matrix4, Path, Shape } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import bebas from '../../assets/fonts/bebas.typeface.json';
import poppins from '../../assets/fonts/poppins.typeface.json';
import type { P3 } from '../kit';
import { Front, SOFT, uv, type Span } from '../front';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';

/** Turns a shape made about the upright axis so it faces out of the wall. */
const facing = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2));
type F = ConstructorParameters<typeof Font>[0];
const BEBAS = new Font(bebas as unknown as F), POPPINS = new Font(poppins as unknown as F);
const GREY = '#d3d6da', PANEL = '#b9c4ca', DARK = '#93a0a8', OUT = -1.3;

const B_AT = { disc: [0, 0, 250, 250], red: [260, 0, 250, 250], band: [0, 260, 512, 60], menu: [0, 330, 400, 200], stand: [410, 330, 100, 330], notice: [0, 540, 120, 150], menu2: [130, 540, 270, 180] } satisfies Record<string, Area>;
function prints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, lines, r } = printer(c, B_AT), word = (x0: number, y0: number, x1: number, y1: number, t: string) => fit('BARISTA', x0, y0, x1, y1, t, { font: 'narrow' });
  a('disc', '#f4f1ea', 1, () => { c.fillStyle = '#e8622c'; c.beginPath(); c.arc(125, 125, 112, 0, 7); c.fill(); word(46, 96, 204, 154, '#fdf6ee'); }); a('red', '#23242a', 1, () => { c.fillStyle = '#c4252f'; c.beginPath(); c.arc(125, 125, 116, 0, 7); c.fill(); word(46, 92, 204, 156, '#fdf6ee'); });
  a('band', '#c5cbcf', 1, () => { for (const x of [30, 200, 370]) word(x, 12, x + 112, 48, '#f7f8f8'); });
  for (const n of ['menu', 'menu2'] as const) a(n, '#1f1d1c', 1, (w, h) => { word(16, 14, 96, 38, '#ee6a32'); for (let i = 0; i < 4; i++) { const x = 16 + (i * (w - 20)) / 4; lines(x, 54, (w - 90) / 4, Math.floor((h - 100) / 13), 13, '#d8d2c4', true); box(x, h - 40, x + 46, h - 12, ['#8a5a34', '#c9964f', '#5a3420', '#d9b27a'][Math.floor(r() * 4)]); } });
  a('stand', '#c8462a', 1, (w) => { word(20, 18, 80, 44, '#fff4e8'); c.fillStyle = '#5a2a18'; c.fillRect(10, 60, w - 20, 170); c.fillStyle = '#d9a066'; c.beginPath(); c.ellipse(50, 130, 24, 40, 0, 0, 7); c.fill(); c.fillStyle = '#f4e4cc'; c.beginPath(); c.ellipse(50, 98, 24, 9, 0, 0, 7); c.fill(); lines(16, 250, w - 32, 5, 13, '#ffe6cf'); }); a('notice', '#f3f3ee', 1, () => lines(12, 14, 96, 9, 14, '#77746e'));
}
const rect = (n: keyof typeof B_AT) => area(1024, B_AT[n]);

/** BARISTA in tall narrow capitals. The I and S stop short, over a line too small to read. Shares of the width come from the straightened picture. */
function barista(f: Front, [x0, x1]: Span, [y0, y1]: Span, z: number, tint: string, gain: number) {
  const w = x1 - x0, h = y1 - y0, at: [string, number, number][] = [['B', 0, 0.16], ['A', 0.165, 0.32], ['R', 0.335, 0.475], ['I', 0.505, 0.55], ['S', 0.575, 0.705], ['T', 0.715, 0.845], ['A', 0.845, 1]];
  for (const [ch, a, b] of at) { const low = ch === 'I' || ch === 'S' ? 0.13 * h : 0; f.word(ch, [x0 + a * w, x0 + b * w], [y0 + low, y1], z, 0.06, { tint, gain, skin: 'glow' }, { tint: '#f1ede8' }, BEBAS); } f.box('paint', [x0 + 0.5 * w, x0 + 0.71 * w], [y0 + 0.03 * h, y0 + 0.08 * h], [z, z + 0.02], { tint: '#3b3330', bevel: 0 });
}
/** Shrubs in white troughs or clay pots, as they stand along the walkway. */
const shrub = (f: Front, x: number, y: number, z: number, tall: number) => { const trunk: P3[] = [[x, y, z], [x + 0.03, y + tall * 0.5, z], [x - 0.02, y + tall * 0.8, z + 0.02]]; f.tube('paint', trunk, 0.014, { tint: '#6a5a44', round: 5 }); f.k.leaves(58, 0.16, ['#3f6630', '#4f7a34', '#6f8f4e', '#345627', '#a9b98a'], (e) => { const a = e() * 6.283, q = e(); return { p: [x + Math.cos(a) * 0.2 * q, f.h(y + tall * (0.35 + 0.65 * e())), z + Math.sin(a) * 0.17 * q], away: [Math.cos(a), 0.3, Math.sin(a)] }; }); };
const chair = (f: Front, x: number, z: number, turn: number) => f.k.move(x, 0.004, z, () => { const k = f.k, t = { tint: '#1a1a1c' }; for (const s of [-0.19, 0.19]) { k.tube('metal', [[s, 0, 0.2], [s, 0.44, 0.17]], 0.012, { tint: '#8d8f92', round: 5 }); k.tube('metal', [[s, 0, -0.22], [s, 0.46, -0.17], [s * 0.95, 0.86, -0.24]], 0.012, { tint: '#8d8f92', round: 5 }); } k.box('paint', -0.2, 0.2, 0.43, 0.47, -0.19, 0.2, { ...t, bevel: 0.012 }); k.box('paint', -0.19, 0.19, 0.58, 0.86, -0.245, -0.215, { ...t, bevel: 0.01 }); }, turn);
const table = (f: Front, x: number, z: number) => { f.k.box('veneer', x - 0.32, x + 0.32, 0.7, 0.735, z - 0.32, z + 0.32, { tint: '#6a4a34', bevel: 0.006 }); f.k.turned('metal', x, 0.004, z, [[0.2, 0], [0.19, 0.02], [0.03, 0.04], [0.03, 0.7]], { tint: '#2a2a2c', round: 12 }); };

export const BARISTA: Design = {
  name: 'Barista, garden side', width: 7.4, line: { x: 0, z: 0 }, wall: [0, 4.25], sheet: 1024, paint: prints,
  build(base) {
    const f = new Front(base, 151), { k } = f, W = 11.4, G = OUT, B = -7;
    f.wall('#d9dadb', [0, 3.2], [3.2, 4.2], [-0.2, 0], [0.8, 0.5]); for (const [a, b, t] of [[3.2, 5.05, PANEL], [5.05, 8.3, '#c3cbcf'], [8.3, W, DARK]] as [number, number, string][]) f.box('paint', [a, b - 0.006], [3.2, 4.15], [-0.1, 0.02], { tint: t, bevel: 0.004, seg: 0.7, grime: [0.12, 0.2] });
    barista(f, [5.3, 7.0], [3.25, 4.05], 0.025, '#f4452f', 1.05); f.level('concrete', [0, 7.4], 4.21, [G, 0], true, { tint: '#b7b3aa' }); f.level('plaster', [0, 7.4], 3.2, [G, 0], false, { tint: '#e2e4e6', grime: [0.35, 0.35] }); for (const x of [1.6, 3.9, 5.4, 6.9]) f.down(x, 3.2, -0.65, 0.8, SOFT, 0.07); f.tube('metal', [[7.4, 3.17, -1.1], [0.2, 3.17, -1.1]], 0.014, { tint: '#b4b6b8' });
    for (const x of [0.4, 4.05, 8.0]) { f.column([x - 0.2, x + 0.2], [base, 3.2], [-1.18, -0.78], GREY, { cap: '#dadde0', foot: '#3b3a3a', grime: [0.25, 0.05] }); f.solid([x - 0.17, x + 0.17], [-1.15, -0.8], 3); }
    // Garden wall at the left, then the shop glass.
    f.wall(GREY, [0, 3.35], [base, 3.2], [G - 0.2, G], [0.2, 0.05]); f.glazing([3.35, 7.35], [base, 3.05], G - 0.04, { frame: '#2b2c2f', bars: [4.35, 6.35], doors: [[5.0, 6.0]], head: 2.72, w: 0.06 }); f.print(rect('band'), [3.45, 4.95], [1.45, 1.62], G - 0.028); f.print(rect('notice'), [2.9, 3.15], [1.7, 2.02], G + 0.004); f.wall(GREY, [3.35, 7.4], [3.05, 3.22], [G - 0.2, G], [0.2, 0.2]);
    // Inside, seen from both sides of the corner.
    f.level('marble', [0.15, 7.38], base + 0.004, [B, G], true, { tint: '#b48f68' }); f.level('plaster', [0.15, 7.38], 3.05, [B, G], false, { tint: '#d9cdb8' }); f.flat('plaster', [0.15, 7.38], [base, 3.05], B, { tint: '#d9b98a', cell: 0.45 }); f.side('brick', 0.15, [base, 3.05], [B, G], 1, { tint: '#d8b9a0' }); f.wall('#cdb690', [4.6, 7.38], [base, 3.05], [B - 0.15, B + 0.02], [0.1, 0.1]);
    f.counter([0.9, 4.4], base + 1.05, [-5.6, -4.95], { front: '#6d4a30' }); f.print(rect('menu'), [1.0, 3.0], [2.05, 2.95], B + 0.03, { gain: 1.4 }); f.print(rect('menu2'), [3.1, 4.4], [2.05, 2.9], B + 0.03, { gain: 1.4 }); f.shelves([0.4, 4.5], [1.35, 1.75], B + 0.02, ['#c98a3e', '#5a3420', '#e6d9be', '#a03a2a', '#d9b27a'], { lit: true, gap: 0.14 }); k.box('metal', 1.4, 2.2, f.h(base + 1.05), f.h(base + 1.55), -5.5, -5.05, { tint: '#b8babd', bevel: 0.02 }); f.pane([2.7, 4.3], [base + 1.05, base + 1.45], -4.93); f.box('glow', [2.75, 4.25], [base + 1.4, base + 1.415], [-5.4, -5.0], { tint: '#ffe0a8', gain: 2, bevel: 0 }); for (let i = 0; i < 9; i++) k.turned('paint', 2.85 + i * 0.165, f.h(base + 1.06), -5.2, [[0.06, 0], [0.06, 0.06], [0, 0.09]], { tint: f.pick(['#c98a3e', '#7a4424', '#e2b25a', '#f0e2c6']), round: 9 });
    for (const [x, z] of [[1.4, -2.6], [3.2, -2.6], [5, -2.6], [6.6, -2.6], [2.2, -4.4], [4.2, -4.4], [6.2, -4.6], [6.2, -6.2]]) f.pendant(x, 2.45, z, 3.05, 1.0, '#2b2622'); for (const [x, z, t] of [[1.5, -2.7, 0.2], [3.4, -2.9, 1.2], [6.5, -2.6, 0.4], [6.3, -4.5, 1.6], [5.9, -6.0, 0.1]]) f.put('cafe-set', x, base + 0.008, z, t, 1, true);
    for (const [x, z, p] of [[2.6, -0.45, '#9c3a2c'], [7.95, -0.55, '#9c3a2c'], [8.5, -0.5, '#8d3226']] as [number, number, string][]) { f.plant(x, base, z, { pot: p, R: 0.2, H: 0.36, n: 30, rx: 0.15, ry: 0.15 }); shrub(f, x, base + 0.3, z, 1.15); f.solid([x - 0.2, x + 0.2], [z - 0.2, z + 0.2], base + 0.8); }
    f.box('paint', [3.62, 4.0], [base, base + 1.55], [-0.72, -0.6], { tint: '#c8462a', bevel: 0.02 }); f.print(rect('stand'), [3.64, 3.98], [base + 0.12, base + 1.52], -0.598); f.solid([3.6, 4.02], [-0.75, -0.55], base + 1.5);
    f.blade(rect('red'), 3.25, 3.5, 0.42, 0.33, '#25262a', 0.1); f.tube('metal', [[3.25, 3.5, 0.1], [3.25, 3.5, 0]], 0.03, { tint: '#25262a' });
    slats(f, [8.0, W], 0, false);
    return f.done();
  },
};
/** The dark slatted railing round the terrace. */
function slats(f: Front, [a, b]: Span, z: number, across: boolean) {
  const put = (p: Span, y: Span, d: Span, tint: string) => (across ? f.box('paint', d, y, p, { tint, bevel: 0, seg: 2.5, grime: [0.2, 0.2] }) : f.box('paint', p, y, d, { tint, bevel: 0, seg: 2.5, grime: [0.2, 0.2] }));
  for (let i = 0; i < 11; i++) put([a, b], [4.26 + i * 0.073, 4.31 + i * 0.073], [z - 0.05, z - 0.03], ['#29221f', '#332a26', '#231e1c', '#3a302b'][i % 4]); for (let i = 0, n = Math.round((b - a) / 1.55); i <= n; i++) { const p = a + ((b - a - 0.05) * i) / n; put([p, p + 0.05], [4.2, 5.08], [z - 0.1, z - 0.05], '#1f1b1a'); }
}

export const BARISTA_E: Design = {
  name: 'Barista, court side', width: 15.6, over: 1, line: { x: 0, z: 4 }, wall: [0, 4.25], sheet: 1024, paint: prints, signs: ['barista-3'],
  build(base) {
    const f = new Front(base, 157), { k } = f, W = 15.6, Z = 4, x0 = 1.3, T = 3.2;
    for (const [a, b, t] of [[0, 2.2, '#aab6bd'], [2.2, 4.65, PANEL], [4.65, 7.1, '#b2bdc4'], [7.1, 9.55, '#c4ccd0'], [9.55, 12.6, '#a3afb7'], [12.6, W, '#b3bec5']] as [number, number, string][]) f.box('paint', [a, b - 0.006], [3.22, 4.2], [Z - 0.1, Z + 0.02], { tint: t, bevel: 0.004, seg: 0.6, grime: [0.12, 0.2] });
    barista(f, [6.6, 8.75], [3.35, 4.1], Z + 0.025, '#f3303a', 1.25); f.box('paint', [W - 0.1, W + 0.01], [3.22, 4.2], [0, Z], { tint: '#b0bbc2', seg: 0.7, grime: [0.15, 0.2] }); f.box('paint', [0, 0.05], [3.22, 4.2], [0, Z], { tint: DARK, seg: 0.8 });
    f.level('concrete', [0, W], 4.21, [0, Z], true, { tint: '#aaa69d', cell: 1.2 }); f.level('plaster', [0, W], T, [0, Z], false, { tint: '#e4e6e8', cell: 0.5, grime: [0.38, 0.38] }); for (const z of [1.3, 2.7]) f.tube('metal', [[0.2, T - 0.03, z], [W - 0.2, T - 0.03, z]], 0.014, { tint: '#a6a8aa' });
    for (let i = 0; i < 8; i++) for (const z of [0.9, 2.5]) f.down(1.2 + i * 1.95, T, z, z > 2 ? 1.5 : 0, SOFT, 0.075);
    // Outer columns: three are measured, the rest carry on the spacing.
    for (const x of [1.0, 3.9, 7.2, 10.8, 14.3]) { f.column([x - 0.21, x + 0.21], [base, T], [2.8, 3.2], GREY, { cap: '#dadde0', foot: '#3b3a3a', grime: [0.25, 0.05] }); f.solid([x - 0.21, x + 0.21], [2.8, 3.2], 3); }
    f.pipe(12.5, [0.05, 3.2], 3.86, '#b9bbbd', 0.05);
    // The wall behind, with tall dark-framed openings.
    const open: Span[] = [[2.0, 3.3], [4.8, 6.1], [7.7, 9.0], [10.3, 11.6], [13.0, 14.3]], hi = 2.8; let at = x0; for (const [a, b] of [...open, [W, W] as Span]) { f.wall(GREY, [at, a], [base, T], [-0.2, 0], [0.2, 0.05]); if (a < W) { f.wall(GREY, [a, b], [hi, T], [-0.2, 0], [0.1, 0.1]); f.glazing([a, b], [base, hi], -0.1, { frame: '#2a3034', bars: [(a + b) / 2], w: 0.06, head: 2.45 }); f.print(rect('band'), [a + 0.07, b - 0.07], [1.45, 1.6], -0.088); } at = b; } f.solid([x0, W], [-0.2, 0], 3.2);
    f.box('stone', [x0, W], [base, base + 0.1], [0, 0.015], { tint: '#4a4747', bevel: 0, seg: 1 }); for (const x of [1.42, 6.9, 12.2]) f.wall(GREY, [x - 0.12, x + 0.3], [base, T], [0, 0.22], [0.4, 0.1]); f.print(rect('notice'), [7.32, 7.5], [2.1, 2.4], 0.004);
    // The wall is boarded: a seam every metre or so, and a cable run round the openings.
    for (let x = 1.8; x < W; x += 0.62) if (!open.some(([a, b]) => x > a - 0.05 && x < b + 0.05)) f.flat('paint', [x, x + 0.008], [base + 0.1, T], 0.002, { tint: '#8d9195', cell: 4 }); for (const [a] of open) f.tube('paint', [[a - 0.22, base + 0.9, 0.012], [a - 0.22, T - 0.06, 0.012]], 0.009, { tint: '#6f7478', round: 4 });
    // The north half of the inside.
    const B = -3.2, lx: Span = [7.15, W - 0.25]; f.room(lx, T, [B, -0.2], { floor: '#b48f68', ceiling: '#d9cdb8', back: '#dcc094', sides: '#cfae80' }); f.print(rect('menu'), [8.0, 9.6], [1.8, 2.55], B + 0.02, { gain: 1.2 }); f.shelves([10.2, 12.8], [1.3, 1.7, 2.1], B + 0.02, ['#c98a3e', '#5a3420', '#e6d9be', '#a03a2a'], { lit: true, gap: 0.15 }); for (const x of [8.3, 10.0, 11.7, 13.6]) f.pendant(x, 2.4, -1.6, T, 1.0, '#2b2622'); for (const [x, t] of [[8.4, 0.2], [11, 1.3], [13.7, 0.5]]) f.put('cafe-set', x, base + 0.008, -1.5, t, 1, true);
    // Tables and planting on the walkway.
    for (const x of [2.85, 5.6, 8.6, 12.0]) { table(f, x, 1.7); chair(f, x - 0.62, 1.7, Math.PI / 2); chair(f, x + 0.62, 1.65, -Math.PI / 2 - 0.2); f.solid([x - 0.85, x + 0.85], [1.35, 2.05], base + 0.8); }
    const trough = (x: number, w: number, tint: string) => { f.box('paint', [x - w / 2, x + w / 2], [base, base + 0.24], [3.3, 3.58], { tint, bevel: 0.02, seg: 0.6, grime: [0.7, 0.2] }); f.level('concrete', [x - w / 2 + 0.03, x + w / 2 - 0.03], base + 0.243, [3.32, 3.56], true, { tint: '#5a4634' }); for (const s of [-0.28, 0.26]) shrub(f, x + s * w, base + 0.2, 3.44, 0.62 + f.r() * 0.35); f.solid([x - w / 2, x + w / 2], [3.28, 3.6], base + 0.8); };
    for (const x of [1.8, 2.75, 4.9, 5.85, 6.55]) trough(x, 0.82, '#e4e3dd'); for (const x of [8.3, 9.3, 10.1, 11.7]) trough(x, 0.85, '#e8e7e1');
    // Hose reel and red pipes by the north end.
    k.at(facing(15.0, f.h(1.95), 0.02), () => k.turned('paint', 0, 0, 0, [[0.27, 0], [0.27, 0.04], [0.2, 0.05], [0.2, 0.12], [0.26, 0.13], [0.26, 0.16], [0.06, 0.16], [0, 0.18]], { tint: '#b5402c', round: 24 })); f.tube('paint', [[15.35, base, 0.08], [15.35, 3.2, 0.08]], 0.04, { tint: '#a8322a', round: 8 }); f.tube('paint', [[15.35, 1.3, 0.08], [15.0, 1.3, 0.1], [15.0, 1.7, 0.1]], 0.03, { tint: '#a8322a', round: 8 }); f.box('paint', [14.55, 15.2], [base + 0.35, base + 0.85], [0, 0.12], { tint: '#7c4a34', bevel: 0.006 });
    slats(f, [1.6, W], Z, false); slats(f, [0, Z], W, true); f.blade(rect('disc'), W + 0.06, 3.5, 3.3, 0.29, '#f1ede6', 0.09);
    for (const [a, b] of [[2, 4], [4.2, 6]]) f.k.sheet('fabric', 8, 3, (u, v) => [a + (b - a) * u, f.h(5.12 + 0.35 * v + 0.05 * Math.sin(u * 9)), 2.6 - 1.1 * v], { both: true, tint: '#1f9270' });
    k.turned('paint', 14.6, f.h(4.25), 2.2, [[0.42, 0], [0.42, 0.95], [0.34, 1.05], [0.12, 1.08], [0, 1.08]], { tint: '#d6d4cc', round: 20 });
    return f.done();
  },
};

/** White wall in cells, each with one arched window: a grid of small panes under a fan. */
function arches(f: Front, xs: number[], cell: number, [y0, y1]: Span, foot: number, w: number, h: number, tint: string) {
  const k = f.k, R = w / 2, rise = 0.32, frame = { tint: '#53666f' };
  for (const x of xs) {
    const c = x + cell / 2, s = new Shape(), hole = new Path(), a = c - R, b = c + R, top = foot + h - rise, yy = (y: number) => f.h(y);
    s.moveTo(x, yy(y0)); for (let i = 1; i <= 4; i++) s.lineTo(x + (cell * i) / 4, yy(y0)); for (let i = 1; i <= 4; i++) s.lineTo(x + cell, yy(y0 + ((y1 - y0) * i) / 4)); for (let i = 1; i <= 4; i++) s.lineTo(x + cell - (cell * i) / 4, yy(y1)); for (let i = 1; i < 4; i++) s.lineTo(x, yy(y1 - ((y1 - y0) * i) / 4));
    const edge: [number, number][] = [[a, foot], [b, foot], ...Array.from({ length: 11 }, (_, i): [number, number] => { const t = i / 10; return [b - w * t, top + rise * Math.sin(Math.PI * t)]; })]; edge.forEach(([p, q], i) => (i ? hole.lineTo(p, yy(q)) : hole.moveTo(p, yy(q)))); s.holes.push(hole);
    k.solid([s], -0.14, 0.14, { tint, skin: 'plaster' }, { tint });
    f.flat('paint', [a - 0.05, b + 0.05], [foot - 0.05, foot + h + 0.05], -0.2, { tint: f.pick(['#2d383d', '#39474d', '#26302f', '#56666c']) }); f.pane([a, b], [foot, foot + h], -0.125, 0.12); const bar = (p: P3[], r = 0.018) => f.tube('paint', p, r, { ...frame, round: 4 });
    for (const t of [0.02, 0.25, 0.5, 0.75, 0.98]) bar([[a + w * t, foot, -0.1], [a + w * t, top + (t > 0.1 && t < 0.9 ? 0.02 : 0), -0.1]], t === 0.5 ? 0.026 : 0.018); for (const y of [foot + 0.02, foot + (top - foot) / 3, foot + ((top - foot) * 2) / 3, top]) bar([[a, y, -0.1], [b, y, -0.1]], y === top ? 0.026 : 0.018); bar(edge.slice(2).map(([p, q]): P3 => [p, q - 0.015, -0.1]), 0.026); for (const t of [0.25, 0.5, 0.75]) bar([[c, top, -0.1], [b - w * t, top + rise * Math.sin(Math.PI * t), -0.1]]);
    f.box('plaster', [a - 0.08, b + 0.08], [foot - 0.09, foot], [-0.1, 0.07], { tint, seg: 1, grime: [1, 0.9] });
  }
}
const WHITE = '#ebebed';
export const C5_E: Design = {
  name: 'C-5 upper floors, court side', width: 14.2, line: { x: 0, z: 0 }, at: { a: uv(7.5, 103.6), b: uv(7.5, 117.8) }, wall: [4.25, 17.5], base: 4.25, signs: ['up-xero-degrees'],
  build(base) {
    const f = new Front(base, 163), cell = 14.2 / 6, xs = [0, 1, 2, 3, 4, 5].map((i) => i * cell);
    arches(f, xs, cell, [4.2, 7.9], 5.15, 1.25, 1.75, WHITE); arches(f, xs, cell, [7.9, 11.6], 8.75, 1.25, 1.75, WHITE); arches(f, xs, cell, [11.6, 15.3], 12.4, 1.25, 1.75, WHITE); f.wall(WHITE, [0, 14.2], [15.3, 17.35], [-0.25, 0.0], [0.3, 0.8]); f.wall(WHITE, [0, 14.2], [17.35, 17.45], [-0.3, 0.05], [0.8, 0.8]);
    // The board: dark blue-grey, standing off on struts.
    f.box('paint', [8.6, 13.7], [9.25, 11.6], [0.72, 1.1], { tint: '#3f4e59', bevel: 0.01, seg: 0.8, grime: [0.3, 0.2] }); for (const x of [9.8, 11.05, 12.3]) f.box('paint', [x, x + 0.012], [9.27, 11.58], [1.1, 1.104], { tint: '#2e3a43', bevel: 0 }); for (const [x, y] of [[8.9, 9.5], [8.9, 11.3], [13.4, 9.5], [13.4, 11.3], [11.1, 11.3], [11.1, 9.5]]) f.box('metal', [x, x + 0.05], [y, y + 0.05], [0, 0.75], { tint: '#2b2c2e', bevel: 0 });
    const word = (t: string, x: Span, y: Span, tint: string, rim: string) => f.word(t, x, y, 1.105, 0.07, { tint }, { tint: rim }, POPPINS); word('xero', [10.85, 12.98], [10.68, 11.22], '#e8606f', '#93303e'); f.k.at(facing(13.06, f.h(11.33), 1.11), () => f.k.turned('paint', 0, 0, 0, [[0.075, 0], [0.075, 0.07], [0, 0.07]], { tint: '#e8606f', round: 14 })); word('degrees', [8.9, 13.15], [9.52, 10.62], '#e9b45f', '#8a6228');
    // Floodlights on arms, a dish of cables, a tank.
    for (const [x, y] of [[3.0, 10.9], [6.4, 8.2], [8.1, 8.2], [5.0, 11.2]]) { f.tube('metal', [[x, y, 0], [x, y + 0.1, 0.45]], 0.016, { tint: '#3a3a3c' }); f.box('paint', [x - 0.16, x + 0.16], [y, y + 0.22], [0.42, 0.52], { tint: '#2b2b2d', bevel: 0.01 }); } f.pipe(7.1, [4.25, 17.2], 0, '#cfccc4', 0.05); f.cables(7, [0, 14], [7.5, 15], 0.3, 0.6); f.tube('metal', [[3.55, 4.3, 0.1], [3.55, 6.9, 0.1], [3.7, 7.1, 0.25], [3.85, 6.95, 0.35]], 0.04, { tint: '#3a3d40' });
    return f.done();
  },
};
export const C5_S: Design = {
  name: 'C-5 upper floors, garden side', width: 7.4, line: { x: 0, z: 0 }, at: { a: uv(0.1, 103.6), b: uv(7.5, 103.6) }, wall: [4.25, 17.5], base: 4.25, signs: ['up-xero-degrees-2'],
  build(base) {
    const f = new Front(base, 167), W = 7.4;
    // Xero Degrees at the first floor: a lit window band under a dark board.
    f.wall('#8b8d8f', [0, W], [4.2, 4.45], [-0.2, 0.02], [0.8, 0.4]); f.glazing([0.05, W - 0.05], [4.45, 5.42], -0.1, { frame: '#2a2b2e', bars: [1.3, 2.55, 3.8, 5.05, 6.3], sill: 0.05 }); f.flat('plaster', [0, W], [4.3, 5.5], -2.6, { tint: '#c39a63' }); f.level('plaster', [0, W], 5.4, [-2.6, -0.1], false, { tint: '#6a5a48' }); f.level('veneer', [0, W], 4.32, [-2.6, -0.1], true, { tint: '#7a5a3c' }); for (const x of [1, 2.4, 3.8, 5.2, 6.6]) f.pendant(x, 5.05, -0.9, 5.4, 0.8, '#d9a94a');
    f.box('paint', [0.3, W + 0.5], [5.45, 6.2], [-0.2, 0.12], { tint: '#3a3f45', bevel: 0.008, seg: 0.8, grime: [0.3, 0.3] }); f.word('xero', [2.95, 4.05], [5.7, 5.95], 0.122, 0.04, { tint: '#a3a7ac' }, { tint: '#5d6166' }, POPPINS); f.word('degrees', [4.35, 6.6], [5.62, 6.05], 0.122, 0.04, { tint: '#a3a7ac' }, { tint: '#5d6166' }, POPPINS);
    const o = { n: 6, wall: '#cfd2d2', fin: '#c4c8c9', glass: '#2b464c', blinds: ['#9fb4b8', '#5f7a80'], frame: '#a9b6ba', deep: 0.4, strip: 0, sill: 0.75, grime: [0.5, 0.3] as Span }; for (const y of [6.2, 9.45, 12.7]) f.storey([0, W], [y, y + 3.25], o); f.wall('#d5d4cf', [0, W], [15.95, 17.4], [-0.3, 0.02], [0.4, 0.9]);
    f.ac(1.2, 6.4, 0.02); f.ac(5.6, 9.7, 0.02); f.ac(2.7, 12.9, 0.02); f.cables(4, [0, W], [6.3, 9], 0.1, 0.3);
    return f.done();
  },
};
