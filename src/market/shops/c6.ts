/**
 * Plot C-6: Spice Aangan, The Cakecity Patisserie, and the white upper floors with the Mayfair board.
 * Signs are measured. Everything else was judged by eye.
 */
import { Shape } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import jost from '../../assets/fonts/jost.typeface.json';
import { Front, SOFT, uv, WARM, type Span } from '../front';
import { COFFEE, spice } from '../lettering';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';
import type { P3 } from '../kit';

const JOST = new Font(jost as unknown as ConstructorParameters<typeof Font>[0]);
const TEAL = '#86c2bd', WHITE = '#dcdad4', JARS = ['#e0a24a', '#b8602e', '#f0cc70', '#8a9440', '#f4e8cc', '#cc7a3a', '#7a5030'];

// ---------- Spice Aangan ----------
const S_AT = { tiles: [0, 0, 1024, 340], stripes: [0, 350, 340, 370], clover: [350, 350, 90, 520], paper: [450, 350, 180, 130], indian: [640, 350, 180, 76], chinese: [830, 350, 180, 76], mughlai: [640, 436, 180, 76], shawarma: [830, 436, 180, 76], biryani: [640, 522, 180, 76], rolls: [830, 522, 180, 76], menu: [450, 610, 270, 400], floor: [730, 610, 290, 130] } satisfies Record<string, Area>;
function spicePrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, wear, lines, r } = printer(c, S_AT);
  /** A four-lobed roof tile. */
  const tile = (x: number, y: number, q: number, t: string) => { c.fillStyle = t; c.beginPath(); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { c.moveTo(x + i * q * 0.5, y + j * q * 0.5); c.arc(x + i * q * 0.44, y + j * q * 0.44, q * 0.52, 0, 7); } c.fill(); c.fillRect(x - q * 0.62, y - q * 0.62, q * 1.24, q * 1.24); };
  a('tiles', '#c9d9e2', 1, (w, h) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { const x = 39 + i * 79, y = 34 + j * 68, t = ['#b5656f', '#a95a66', '#c0727b', '#a3535f'][Math.floor(r() * 4)]; if (r() < 0.03) continue; c.save(); c.translate(0, 5); tile(x, y, 35, 'rgba(60,40,60,.45)'); c.restore(); tile(x, y, 35, t); } wear(w, h, 0.12, 60); });
  a('stripes', '#b9e0e6', 1, (w, h) => { c.fillStyle = '#c05c66'; for (let i = -6; i < 8; i++) { const x = i * 84; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 40, h); c.lineTo(x + 40 + h * 0.85, 0); c.lineTo(x + h * 0.85, 0); c.fill(); } wear(w, h, 0.2, 30); });
  a('clover', '#efe3c4', 1, (w) => { for (let j = 0; j < 7; j++) tile(w / 2, 38 + j * 74, 21, '#c2503c'); }); a('paper', '#f6f5f1', 1, () => { lines(16, 18, 148, 6, 17, '#6f6d68'); });
  for (const [n, t] of [['indian', 'INDIAN'], ['chinese', 'CHINESE'], ['mughlai', 'MUGHLAI'], ['shawarma', 'SHAWARMA'], ['biryani', 'BIRYANI'], ['rolls', 'ROLLS']] as const) a(n, '#f0a035', 1, (w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, 100); g.addColorStop(0, '#ffd070'); g.addColorStop(1, '#d9801c'); c.fillStyle = g; c.fillRect(0, 0, w, h); fit(t, w / 2 - t.length * 9.5, 24, w / 2 + t.length * 9.5, 52, '#fffbe0', { italic: true, bold: 0.06 }); });
  a('menu', '#22201e', 1, (w, h) => { fit('MENU', 90, 18, 180, 44, '#f0b34a'); for (const [x, y] of [[20, 64], [146, 64], [20, 230], [146, 230]]) { box(x, y, x + 100, y + 60, ['#b8682c', '#8f3f22', '#c99a4a', '#6f7a34'][(x + y) % 4]); lines(x, y + 72, 104, 7, 12, '#d9d2c0', true); } c.strokeStyle = '#f0b34a'; c.strokeRect(6, 6, w - 12, h - 12); });
  a('floor', '#8a6a4a', 1, (w, h) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) box(i * 33, j * 33, i * 33 + 31, j * 33 + 31, (i + j) % 2 ? '#d9cdb4' : '#7a4a35'); wear(w, h, 0.2, 20); });
}
export const SPICE_AANGAN: Design = {
  name: 'Spice Aangan', width: 4.4, over: 0.5, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: spicePrints,
  build(base) {
    const f = new Front(base, 61), { k } = f, rect = (n: keyof typeof S_AT) => area(1024, S_AT[n]), sx = (s: number) => s - 0.3, X1 = 4.5, W = 4.4;
    // ---------- the roof over the way in: striped panel, timber gable, tiled slope ----------
    const E = 0.95; // how far the eave stands out: judged
    f.box('paint', [sx(0), sx(1.1)], [3.07, 4.27], [E - 0.14, E - 0.06], { tint: TEAL, bevel: 0.008, grime: [0.6, 0.4] }); f.print(rect('stripes'), [sx(0.09), sx(1.02)], [3.17, 4.16], E - 0.058, { grime: [0.4, 0.2] });
    for (const [y0, y1] of [[3.07, 3.17], [4.16, 4.27]] as Span[]) f.box('paint', [sx(0), sx(1.1)], [y0, y1], [E - 0.08, E], { tint: TEAL, grime: [0.6, 0.4] }); for (const x of [0, 1.0]) f.box('paint', [sx(x), sx(x + 0.09)], [3.07, 4.27], [E - 0.08, E], { tint: TEAL, grime: [0.6, 0.4] });
    f.box('paint', [sx(0), sx(4.75)], [4.12, 4.27], [0.02, 0.16], { tint: TEAL, grime: [0.7, 0.5] }); f.box('paint', [sx(0), sx(0.09)], [4.14, 4.26], [0, E], { tint: TEAL }); f.box('paint', [sx(0), sx(4.8)], [3.05, 3.14], [0.8, 0.88], { tint: '#e9e9ea', grime: [0.4, 0.4] });
    const slope = (u: number, v: number): P3 => [sx(1.7) + (sx(4.55) - sx(1.7)) * u + (v < 1 ? (1 - v) * (0.4 - 0.15 * u) : 0), f.h(3.25 + 0.87 * v), E - 0.05 - 0.8 * v]; const tr = rect('tiles');
    k.sheet('print', 26, 7, slope, { grime: [0.25, 0.12], uv: (u, v) => [tr[0] + tr[2] * u, tr[1] + tr[3] * v] }); k.sheet('paint', 6, 2, (u, v) => { const p = slope(u, v); p[1] -= 0.02; return p; }, { flip: true, tint: '#6b5140' });
    const ax = sx(1.38), ay = 4.8, gl = sx(0.7), gr = sx(2.1), gz = E + 0.06; // the gable
    for (let x = gl + 0.05; x < gr - 0.05;) { // odd old boards, each cut to the slope, some pieced from two lengths
      const w = Math.min(gr - 0.05 - x, 0.1 + f.r() * 0.13), edge = (q: number) => 3.12 + (ay - 3.12) * Math.min((q - gl) / (ax - gl), (gr - q) / (gr - ax)), cut = 3.3 + f.r() * 0.9, seam = x + w - 0.007, peak = x < ax && seam > ax;
      for (const [lo, hi] of [[3.1, cut - 0.006], [cut, 9]] as Span[]) {
        const l = Math.min(hi, edge(x)), m = Math.min(hi, edge(seam)); if (l <= lo + 0.01 && m <= lo + 0.01) continue; const board = new Shape(); board.moveTo(x, f.h(lo)); board.lineTo(seam, f.h(lo)); board.lineTo(seam, f.h(Math.max(lo, m))); if (peak && hi > ay) board.lineTo(ax, f.h(ay)); board.lineTo(x, f.h(Math.max(lo, l)));
        const look = { tint: f.pick(['#b87848', '#8f5a36', '#a66a3c', '#74482c', '#c48a58']), gain: 1.3 }; k.solid([board], gz - 0.02 + f.r() * 0.015, 0.02, { skin: 'veneer', ...look }, { tint: '#4a2c1a' });
      }
      x += w;
    }
    k.sheet('paint', 6, 6, (u, v) => { const l = gl + (ax - gl) * v, q = gr + (ax - gr) * v; return [l + (q - l) * u, f.h(3.12 + (ay - 3.12) * v), gz - 0.025]; }, { tint: '#2a1a10' });
    for (const [x, s] of [[gl, 1], [gr, -1]] as Span[]) { k.sheet('veneer', 4, 6, (u, v) => [x + (ax - x) * v - s * 0.02, f.h(3.12 + (ay - 3.12) * v) + 0.02, gz + 0.12 - 0.95 * u], { both: true, tint: '#8b7a55' }); const bar = new Shape(); const n = [0.06 * s, 0.03]; bar.moveTo(x - n[0], f.h(3.1)); bar.lineTo(x + n[0] * 0.4, f.h(3.1)); bar.lineTo(ax, f.h(ay - 0.09)); bar.lineTo(ax, f.h(ay + 0.07)); k.solid([bar], gz + 0.002, 0.1, { tint: TEAL }, { tint: '#6aa5a0' }); } f.box('paint', [gl, gr], [3.07, 3.14], [gz, gz + 0.1], { tint: TEAL });
    // The name in brush letters along the eave.
    f.flat('plaster', [0, X1], [3.3, 4.25], 0.0, { tint: '#4a4335' }); k.solid(spice((x, y) => [x / 170 - 0.6, f.h(4.97 - y / 170)]), E + 0.06, 0.035, { tint: '#f6f5f0' }, { tint: '#d6d6d7' }); f.tube('metal', [[sx(2.3), 3.24, E + 0.04], [sx(4.8), 3.24, E + 0.04]], 0.012, { tint: '#7a7a74' });
    // Copper bowls turned over the lamps, and six lit boxes.
    for (const s of [2.75, 3.25, 3.85, 4.4]) { k.turned('metal', sx(s), f.h(2.98), 0.62, [[0.0, -0.13], [0.09, -0.11], [0.16, -0.03], [0.175, 0.03], [0.165, 0.035]], { tint: '#b5602e', round: 20 }); f.tube('paint', [[sx(s), 3.02, 0.62], [sx(s), 3.3, 0.62]], 0.006, { tint: '#222' }); f.lamps.push({ at: [sx(s), f.h(2.8), 0.62], colour: WARM, power: 0.35 }); }
    for (const [n, s] of [['indian', 0.85], ['chinese', 1.48], ['mughlai', 2.15], ['shawarma', 2.8], ['biryani', 3.55], ['rolls', 4.15]] as [keyof typeof S_AT, number][]) { f.box('paint', [sx(s) - 0.02, sx(s + 0.5) + 0.02], [2.6, 2.85], [0.28, 0.38], { tint: '#5a3a1e' }); f.print(rect(n), [sx(s), sx(s + 0.5)], [2.62, 2.83], 0.382, { gain: 1.35 }); f.lamps.push({ at: [sx(s + 0.25), f.h(2.72), 0.5], colour: WARM, power: 0.22 }); for (const d of [0.06, 0.44]) f.tube('paint', [[sx(s + d), 2.85, 0.33], [sx(s + d), 3.1, 0.33]], 0.004, { tint: '#222' }); }
    // ---------- the shop wall behind: brick piers, jars, teal doors ----------
    const G = -0.75, top = 3.0; f.box('plaster', [0, W], [2.9, 3.3], [G - 0.1, 0.02], { tint: '#b8ad86', seg: 0.6 }); f.level('plaster', [0, W], 2.9, [G, 0.4], false, { tint: '#c9bd94' });
    const pier = (a: number, b: number) => f.box('brick', [sx(a), sx(b)], [base, top], [G - 0.1, G + 0.16], { tint: '#e7e7f0', gain: 1.1, seg: 0.35, bevel: 0.01, grime: [0.3, 0.1], skip: 'y-y+' }); pier(0.95, 1.28); pier(2.02, 2.25); pier(2.95, 3.15); pier(4.28, 4.7); f.solid([0, W], [G, G + 0.16], 3); f.box('brick', [0, sx(0.95)], [base, top], [G - 0.1, G + 0.05], { tint: '#e0e0ea', seg: 0.4 });
    f.print(rect('clover'), [sx(1.28), sx(1.42)], [base + 0.6, base + 0.6 + 0.8], G + 0.02); f.print(rect('clover'), [sx(1.28), sx(1.42)], [base + 1.4, base + 2.2], G + 0.02); f.print(rect('clover'), [sx(3.76), sx(3.9)], [base + 1.4, base + 2.2], G + 0.02); f.box('plaster', [sx(1.28), sx(1.42)], [base, 2.9], [G - 0.05, G + 0.018], { tint: '#efe3c4' }); f.box('plaster', [sx(3.75), sx(4.28)], [base, 2.9], [G - 0.05, G + 0.015], { tint: '#efe3c4' });
    f.room([0, W], 2.95, [-4, G - 0.02], { floor: '#b98d68', ceiling: '#5a4a38', back: '#a5733f', sides: '#8d6338' });
    for (const [a, b] of [[1.42, 2.02], [3.15, 3.75]] as Span[]) { f.flat('veneer', [sx(a), sx(b)], [base + 1, 2.85], G - 0.32, { tint: '#ffe2a8', gain: 1.6 }); f.shelves([sx(a) + 0.02, sx(b) - 0.02], [base + 1.05, base + 1.42, base + 1.79], G - 0.3, JARS, { board: '#c08a50', gap: 0.075, tall: 0.2, lit: true }); f.box('veneer', [sx(a), sx(b)], [base, base + 1.02], [G - 0.35, G + 0.05], { tint: '#8a5f3a' }); }
    for (const [a, b] of [[2.25, 2.6], [2.6, 2.95]] as Span[]) { f.box('paint', [sx(a) + 0.005, sx(b) - 0.005], [base + 0.02, 2.72], [G - 0.03, G + 0.02], { tint: '#6fa9a6' }); for (const [y0, y1] of [[0.15, 0.75], [0.9, 1.3], [1.36, 1.72], [1.78, 2.06]] as Span[]) { f.box('paint', [sx(a) + 0.06, sx(b) - 0.06], [base + y0, base + y1], [G + 0.012, G + 0.024], { tint: y0 > 0.8 ? '#20302f' : '#5f9894' }); } } f.box('paint', [sx(2.22), sx(2.98)], [2.72, 2.8], [G - 0.04, G + 0.05], { tint: '#3f7a7d' });
    // The counter: a dark chest with a blue rim and a white tiled ledge.
    f.box('paint', [sx(3.05), sx(4.35)], [base, base + 0.92], [-0.42, 0.02], { tint: '#1d1f22', bevel: 0.012 }); f.box('paint', [sx(3.04), sx(4.36)], [base + 0.66, base + 0.74], [-0.43, 0.035], { tint: '#2c86c4' }); f.print(rect('paper'), [sx(3.75), sx(4.05)], [base + 0.76, base + 0.9], 0.023); f.solid([sx(3), sx(4.4)], [-0.45, 0.05], base + 1);
    f.box('veneer', [sx(0.95), sx(1.95)], [base, base + 0.9], [-0.42, 0.0], { tint: '#a8733f' }); f.box('stone', [sx(0.92), sx(1.98)], [base + 0.9, base + 0.95], [-0.45, 0.03], {}); f.solid([sx(0.9), sx(2)], [-0.45, 0.05], base + 1); for (let i = 0; i < 5; i++) k.turned('paint', sx(1.05 + i * 0.2), f.h(base + 0.95), -0.2, [[0.05, 0], [0.055, 0.14], [0.03, 0.16], [0.03, 0.19]], { tint: JARS[i], round: 10 });
    // ---------- the strip between the roof and the first floor ----------
    f.box('plaster', [-0.0, X1], [4.2, 5.2], [-0.3, -0.02], { tint: WHITE, gain: 1.3, seg: 0.4, grime: [0.35, 0.6] }); f.box('paint', [1.75, 2.95], [4.32, 5.1], [-0.06, 0.0], { tint: '#b9d4c4' }); for (const a of [1.82, 2.4]) { f.flat('paint', [a, a + 0.5], [4.38, 5.04], 0.003, { tint: '#3f5a4c' }); f.pane([a, a + 0.5], [4.38, 5.04], 0.006, 0.05); } for (let i = 0; i < 5; i++) f.tube('metal', [[0.55 + i * 0.09, 4.35, 0.01], [0.55 + i * 0.09, 5.1, 0.01]], 0.008, { tint: '#8a877f' });
    f.windowAC(1.35, 4.5, 0); f.windowAC(3.45, 4.5, 0.02); f.cables(7, [-0.3, 4.8], [4.3, 5.1], 0.12, 0.25);
    k.turned('paint', -0.05, f.h(4.3), -0.0, [[0.42, 0], [0.42, 0.7], [0.36, 0.8], [0.14, 0.84], [0.14, 0.9], [0, 0.9]], { tint: '#1f3236', round: 24, grime: [0.4, 0.2] }); for (const y of [4.45, 4.62, 4.79]) k.turned('paint', -0.05, f.h(y), 0, [[0.42, 0], [0.435, 0.015], [0.42, 0.03]], { tint: '#1f3236', round: 24 });
    // String lights on the left, a menu on an easel.
    const wire = Array.from({ length: 13 }, (_, i): P3 => [-0.3 + i * 0.1, 2.95 - 0.14 * Math.sin((i / 12) * Math.PI) - i * 0.01, 0.75 - i * 0.03]); f.tube('paint', wire, 0.004, { tint: '#222', round: 3 }); for (let i = 0; i < 12; i += 2) k.turned('glow', wire[i][0], f.h(wire[i][1]) - 0.05, wire[i][2], [[0, -0.02], [0.018, 0], [0, 0.03]], { tint: '#ffc56a', gain: 2.6, round: 7 });
    f.easel(rect('menu'), -0.05, base, 0.05, 0.5, 0.74, 0.1, '#6b4a2e'); f.solid([-0.35, 0.25], [-0.25, 0.2], base + 1);
    return f.done();
  },
};

// ---------- The Cakecity ----------
const C_AT = { board: [0, 0, 1024, 338], blade: [0, 350, 200, 200], mosaic: [210, 350, 256, 256], sticker: [476, 350, 140, 100], easel: [626, 350, 200, 280], tag: [0, 560, 200, 90] } satisfies Record<string, Area>;
function cakePrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, lines } = printer(c, C_AT), brown = '#5a3a2a';
  // The perforated board, in metres from its top left corner.
  a('board', '#8c2a4c', 1024 / 3.55, () => {
    c.fillStyle = '#4a1027'; for (let i = 0; i < 71; i++) for (let j = 0; j < 23; j++) { c.beginPath(); c.arc(0.025 + i * 0.05, 0.03 + j * 0.05, 0.0135, 0, 7); c.fill(); }
    for (const [x, y, q, t] of [[-0.06, 3.78, 0.2, '#b9b0d8'], [0.37, 3.8, 0.06, '#b9b0d8'], [0.65, 3.37, 0.22, '#93b58c'], [0.05, 3.2, 0.21, '#cfe0dc'], [1.07, 3.14, 0.1, '#a9d3b8'], [1.57, 3.17, 0.29, '#e6c3b4'], [2.73, 3.66, 0.2, '#a9d3b8'], [2.4, 3.28, 0.07, '#93b58c'], [3.02, 3.35, 0.05, '#b9b0d8'], [3.2, 4.21, 0.13, '#dfe9e0'], [2.81, 3.1, 0.21, '#dfe9e0'], [3.5, 3.46, 0.39, '#93b58c']] as [number, number, number, string][]) { c.fillStyle = t; c.beginPath(); c.arc(x, 4.23 - y, q, 0, 7); c.fill(); }
  });
  a('blade', '#f4f1ec', 1, (w) => { box(0, 104, w, w, '#dc4a44'); fit('THE CAKECITY', 40, 58, 160, 72, brown, { weight: 400 }); fit('PATISSERIE', 58, 78, 142, 92, brown, { weight: 400 }); fit('order on', 74, 120, 126, 130, '#ffe9e2', { weight: 400 }); fit('SWIGGY', 62, 136, 138, 152, '#ffffff'); });
  a('mosaic', '#8f8d87', 1, () => { for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) box(i * 20 + 1.5, j * 20 + 1.5, i * 20 + 19, j * 20 + 19, ['#f3f1ea', '#ebe8df', '#f7f5ef'][(i * 7 + j * 3) % 3]); });
  a('sticker', '#5a4630', 1, () => { c.fillStyle = '#f3c98e'; c.beginPath(); c.moveTo(4, 50); c.lineTo(70, 6); c.lineTo(136, 50); c.lineTo(70, 94); c.fill(); fit('CAKECITY', 34, 44, 106, 56, brown); });
  a('easel', '#f8f8f4', 1, (w) => { fit('THE CAKECITY', 40, 16, 160, 28, brown, { weight: 400 }); for (const [x, y, t] of [[30, 48, '#8fae5c'], [108, 48, '#c9574a'], [30, 122, '#d9a25a'], [108, 122, '#6f8f45']] as [number, number, string][]) { box(x, y, x + 62, y + 60, '#eee8da'); c.fillStyle = t; c.beginPath(); c.arc(x + 31, y + 30, 22, 0, 7); c.fill(); } lines(30, 200, w - 60, 4, 14, '#9a968c'); }); a('tag', '#f6f2e8', 1, () => { lines(16, 14, 168, 5, 15, '#8a8578', true); });
}
export const CAKECITY: Design = {
  signs: ['the-cakecity-2'],
  name: 'The Cakecity Patisserie', width: 3.6, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: cakePrints,
  build(base) {
    const f = new Front(base, 73), { k } = f, rect = (n: keyof typeof C_AT) => area(1024, C_AT[n]), L = -0.1, G = -1.4, B = -5.8, W = 3.6;
    f.box('paint', [L, L + 3.55], [3.07, 4.23], [-0.2, 0.2], { tint: '#6f1f3b', bevel: 0.006, seg: 0.6 }); f.print(rect('board'), [L, L + 3.55], [3.07, 4.23], 0.203, { seg: 0.4 });
    // The lit diamond with its gold line and brown lettering.
    const dia = (g: number, X: (v: number) => number = (v) => v) => { const s = new Shape(), mx = L + 1.78, my = f.h(3.7); s.moveTo(X(L + 0.78 + g * 1.9), my); s.lineTo(mx, my - 0.6 + g); s.lineTo(L + 2.75 - g * 1.9, my); s.lineTo(mx, my + 0.6 - g); return s; };
    k.solid([dia(0)], 0.2, 0.11, { tint: '#c99a4a' }, { tint: '#b9833a' }); k.solid([dia(0.018)], 0.305, 0.012, { skin: 'glow', tint: '#fbe3bd', gain: 1.0 }, { tint: '#d9b070' }); { const o = dia(0.05), i = dia(0.062); o.holes.push(i); k.solid([o], 0.316, 0.004, { tint: '#c08a35' }, { tint: '#a87428' }); }
    const ink = { tint: '#54341f' }, Z = 0.317; f.word('THE', [L + 1.6, L + 1.93], [3.88, 3.99], Z, 0.012, ink, ink, JOST); f.word('C', [L + 1.15, L + 1.29], [3.64, 3.82], Z, 0.012, ink, ink, JOST);
    { const s = new Shape(), a = L + 1.31, y = f.h(3.645), t = 0.022; s.moveTo(a, y); s.lineTo(a + 0.075, y + 0.17); s.lineTo(a + 0.075 + t, y + 0.17); s.lineTo(a + 0.15 + t, y); s.lineTo(a + 0.15, y); s.lineTo(a + 0.075 + t / 2, y + 0.135); s.lineTo(a + t, y); k.solid([s], Z, 0.012, ink, ink); } // the A has no bar
    f.word('KECITY', [L + 1.515, L + 2.42], [3.64, 3.82], Z, 0.012, ink, ink, JOST); f.word('PATISSERIE', [L + 1.37, L + 2.2], [3.45, 3.55], Z, 0.012, ink, ink, JOST); for (const [a, y, w] of [[1.4, 3.93, 0.15], [1.98, 3.93, 0.15], [1.66, 3.33, 0.26]]) f.box('paint', [L + a, L + a + w], [y, y + 0.01], [Z, Z + 0.012], { tint: '#c08a35', bevel: 0 });
    f.lamps.push({ at: [1.7, f.h(3.7), 0.7], colour: SOFT, power: 0.35 }); f.box('metal', [L, L + 3.55], [3.02, 3.07], [-1.3, 0.2], { tint: '#6b4a2c' });
    // White ceiling with three lights, walls of small white tiles, black-framed glass.
    f.level('plaster', [0, W], 3.0, [G, 0.1], false, { tint: '#f1ede4' }); for (const x of [0.75, 1.75, 2.7]) f.down(x, 3.0, -0.65, 1.1, SOFT, 0.075);
    const mr = rect('mosaic'), mosaic = (x0: number, x1: number, y0: number, y1: number, z: number) => { for (let x = x0; x < x1 - 0.01; x += 0.5) for (let y = y0; y < y1 - 0.01; y += 0.5) { const a = Math.min(0.5, x1 - x), b = Math.min(0.5, y1 - y); f.print([mr[0], mr[1], mr[2] * a * 2, mr[3] * b * 2], [x, x + a], [y, y + b], z, { grime: [0.3, 0.2] }); } };
    f.box('plaster', [3.32, 3.66], [base, 3.02], [-0.42, 0.0], { tint: '#efece4', seg: 0.6 }); mosaic(3.32, 3.66, base, 3.02, 0.003); f.solid([3.32, 3.66], [-0.42, 0], 3); f.box('brick', [-0.12, 0.2], [base, 3.02], [-0.42, 0.0], { tint: '#a08f86', seg: 0.4 }); f.solid([-0.12, 0.2], [-0.42, 0], 3); f.side('plaster', 0.0, [base, 3.02], [G, -0.42], 1, { tint: '#efece4' }); f.side('plaster', W, [base, 3.02], [G, -0.42], -1, { tint: '#efece4' });
    mosaic(0, 0.3, base, 3.0, G + 0.02); mosaic(3.3, W, base, 3.0, G + 0.02); mosaic(0.3, 3.3, 2.75, 3.0, G + 0.02); f.level('marble', [0, W], base + 0.004, [G, -0.2], true, { tint: '#e8e0d2' });
    f.glazing([0.3, 3.3], [base, 2.76], G, { frame: '#17181a', bars: [0.36], doors: [[0.42, 1.42]], w: 0.07 }); f.print(rect('sticker'), [1.55, 1.95], [2.1, 2.38], G + 0.012); f.print(rect('tag'), [3.34, 3.62], [2.35, 2.5], 0.006);
    // The neon word in the window.
    k.tube('glow', COFFEE[0].map(([x, y]): P3 => [2.22 + x * 0.0085, f.h(2.62) - y * 0.0085, G + 0.045]), 0.009, { tint: '#ffc65a', gain: 2.8, round: 5 }); f.lamps.push({ at: [2.65, f.h(2.35), G + 0.25], colour: WARM, power: 0.16 });
    // Inside: cake counter, shelves of jars, a high table at the glass.
    f.room([0.05, 3.55], 2.95, [B, G], { floor: '#d9c9ae', ceiling: '#efe8da', back: '#e4d3b0', sides: '#efe6d4' }); f.shelves([0.4, 1.5], [1.6, 1.95, 2.3, 2.6], B + 0.02, ['#f4ead4', '#b5653a', '#d9a0a8', '#7a4a2c', '#e8c25a', '#ffffff'], { board: '#b98a55', lit: true, gap: 0.1 }); f.shelves([1.8, 3.3], [1.95, 2.3], B + 0.02, ['#f4ead4', '#b5653a', '#8c2a4c', '#7a4a2c', '#ffffff'], { board: '#b98a55', lit: true });
    f.counter([0.9, 3.3], base + 0.7, [-4.7, -4.05], { front: '#7a2442', skin: 'plaster' }); f.box('glow', [0.95, 3.25], [base + 1.27, base + 1.285], [-4.62, -4.12], { tint: '#ffe2ae', gain: 1.8, bevel: 0 }); f.lamps.push({ at: [2, f.h(base + 1.2), -4.3], colour: WARM, power: 0.7 }); f.pane([0.95, 3.25], [base + 0.7, base + 1.3], -4.06); for (const y of [base + 0.74, base + 1.0]) for (let i = 0; i < 11; i++) { const x = 1.05 + i * 0.2; k.turned('paint', x, f.h(y), -4.3, [[0.075, 0], [0.075, 0.07], [0.02, 0.1], [0, 0.1]], { tint: f.pick(['#7a3a24', '#f5ecdc', '#d98a96', '#e8c25a', '#a8482f', '#5d2f1f']), round: 10 }); }
    for (const [x, z] of [[1, -2.4], [2.5, -2.4], [1, -3.6], [2.5, -3.6]]) f.down(x, 2.95, z, 1.1, WARM); f.box('veneer', [1.6, 3.25], [base + 1.0, base + 1.05], [G - 0.45, G - 0.1], { tint: '#3a2a20' }); for (const x of [1.9, 2.5, 3.05]) { k.turned('paint', x, f.h(base), G - 0.65, [[0.17, 0], [0.17, 0.01], [0.02, 0.03], [0.02, 0.66], [0.16, 0.68], [0.16, 0.74], [0, 0.75]], { tint: '#6b2a3e', round: 12 }); } f.put('cafe-set', 1.3, base + 0.008, -3.0, 0.1, 1, true);
    // Two outdoor units in the gap over the board, and what holds up the floor above.
    f.flat('veneer', [0, W], [4.2, 5.0], -0.85, { tint: '#8a5a3e' }); f.wall(WHITE, [1.4, 2.1], [4.2, 4.95], [-0.84, -0.8], [0.5, 0.4]); f.wall(WHITE, [0, W], [4.92, 5.2], [-0.9, 0.05], [0.45, 0.4]); f.wall(WHITE, [0, 0.25], [4.2, 4.95], [-0.8, 0.02], [0.45, 0.4]); f.wall(WHITE, [3.3, W], [4.2, 4.95], [-0.8, 0.02], [0.45, 0.4]); f.level('concrete', [0, W], 4.232, [-0.9, 0.2], true, { tint: '#8a8781' }); f.ac(0.85, 4.24, -0.35, { bracket: false }); f.ac(2.62, 4.24, -0.35, { bracket: false }); f.cables(4, [-0.2, 3.9], [4.2, 4.5], 0.24, 0.12);
    // Blade sign on the right pier, picture board on the step.
    f.blade(rect('blade'), 3.46, 2.7, 0.36, 0.3, '#f1efe9'); f.tube('metal', [[3.46, 3.0, 0.36], [3.46, 3.05, 0.1]], 0.014, { tint: '#333' }); f.easel(rect('easel'), 2.98, base, -0.18, 0.5, 0.75, -0.1, '#efeae0'); f.solid([2.7, 3.25], [-0.45, 0], base + 0.9);
    f.trough([0.4, 1.1], base, -1.2, { tint: '#e8e2d4', n: 60, high: 0.4 }); for (const x of [2.1, 2.45]) f.plant(x, base, -1.15, { pot: '#eeeae0', R: 0.11, H: 0.2, rx: 0.16, ry: 0.2, n: 50 });
    return f.done();
  },
};

// ---------- upper floors ----------
const M_AT = { mayfair: [0, 0, 1024, 144] } satisfies Record<string, Area>;
export const C6_UP: Design = {
  name: 'C-6 upper floors', width: 7.1, line: { x: 0, z: 0 }, at: { a: uv(5.4, 127.4), b: uv(12.5, 127.4) }, wall: [5.2, 14.5], base: 5.2, sheet: 1024, signs: ['up-mayfair'],
  paint(c) {
    const { area: a, fit, box, wear } = printer(c, M_AT);
    a('mayfair', '#f1f3ee', 1024 / 6.9, (w, h) => { box(0, 0.72, w, h - 0.03, '#1f7a45'); c.fillStyle = '#8aa13a'; for (const t of [-0.75, -0.25, 0.25, 0.75]) { c.save(); c.translate(0.42, 0.33); c.rotate(t); c.beginPath(); c.ellipse(0, -0.1, 0.045, 0.11, 0, 0, 7); c.fill(); c.restore(); } fit('MAYFAIR', 0.17, 0.4, 0.68, 0.52, '#3d6b50', { font: 'tall', weight: 900 }); fit('Hotels & Resorts', 0.22, 0.55, 0.63, 0.61, '#6b7d72', { weight: 400 });
      fit('MAYFAIR Hotels & Resorts Limited', 0.9, 0.13, 6.6, 0.44, '#4d5e55', { weight: 400 }); fit('Bhubaneswar | Puri | Gopalpur | Darjeeling | Kalimpong | Gangtok | Raipur | Goa | Siliguri | Rourkela | Guwahati | Bihar | Jungpana | Jharsuguda', 0.95, 0.53, 6.55, 0.62, '#6b7a72', { weight: 400 });
      fit('C-6, 1st Floor, SDA Commercial Complex, New Delhi 110016', 0.2, 0.78, 2.6, 0.87, '#e9f4ec', { weight: 400 }); fit('www.mayfairhotels.com', 5.2, 0.77, 6.5, 0.88, '#e9f4ec', { weight: 400 }); wear(w, h, 0.1, 40); });
  },
  build(base) {
    const f = new Front(base, 87), W = 7.1, wall = '#f1f2f3', fin = '#eceeef', o = { n: 8, stripN: 4, wall, fin, deep: 0.62, frame: '#f0f0ee', glass: '#1c2022', blinds: ['#3a4044', '#8a8780', '#2f3436'], heavy: [4], grime: [0.75, 0.4] as Span };
    f.storey([0.2, W], [5.2, 8.55], { ...o, sill: 0.95, strip: 0.62 }); f.storey([0.2, W], [8.55, 11.75], { ...o, sill: 0.65, strip: 0.62 }); f.wall(wall, [-0.05, 0.3], [5.2, 13.3], [-1, 0.04], [0.7, 0.7]); f.wall(wall, [W - 0.12, W + 0.1], [5.2, 13.3], [-1, 0.05], [0.6, 0.6]);
    f.wall(wall, [0, W], [11.75, 12.0], [-0.9, 0.05], [0.9, 0.5]); f.wall('#e4e4e2', [0, W], [12.0, 13.35], [-0.3, 0], [0.8, 0.95]);
    f.box('paint', [-0.1, 6.8], [5.4, 6.37], [0.05, 0.13], { tint: '#d9dcd4', bevel: 0.006, seg: 0.8 }); f.print(area(1024, M_AT.mayfair), [-0.09, 6.79], [5.41, 6.36], 0.133, { seg: 0.7 }); f.pipe(7.0, [5.2, 13.2], 0.05, '#cbc9c2', 0.045); f.cables(4, [0, 7], [5.3, 5.5], 0.15, 0.15); f.k.leaves(60, 0.12, ['#5d7a34', '#6f8f3c'], (e) => ({ p: [5.6 + e() * 0.7, f.h(7.95) + e() * 0.35, -0.2 + e() * 0.3], away: [e() - 0.5, 0.5, 0.7] }));
    return f.done();
  },
};
