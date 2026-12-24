/**
 * The bank side, plots C-1, C-2 and C-4: ICICI Bank, Axis Bank and Union Bank of India, and the floors above them.
 * Boards are measured. Shutters, doors and posters were judged by eye. Posters carry no faces.
 */
import { COOL, Front, uv, type Span } from '../front';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';

const WHITE = '#e3e1dc';
/** A row of square columns along the front of a covered walkway, with its ceiling and lights. */
function walkway(f: Front, W: number, cols: Span[], top: number, back: number, o: { tint: string; ceiling: string; floor: string; lights: number; cap?: string }) {
  for (const [a, b] of cols) { f.column([a, b], [f.base, top], [-0.5, -0.1], o.tint, { foot: '#5b5a58', cap: o.cap, grime: [0.6, 0.1] }); f.solid([a, b], [-0.5, -0.1], 3); }
  f.level('plaster', [0, W], top, [back, 0], false, { tint: o.ceiling }); f.level('stone', [0, W], f.base + 0.004, [back, 0], true, { tint: o.floor }); for (let i = 0; i < o.lights; i++) f.down((W * (i + 0.5)) / o.lights, top, back * 0.55, 0.9, COOL, 0.07);
}

// ---------- Union Bank of India ----------
const U_AT = { sign: [0, 0, 1024, 167], side: [0, 180, 90, 420], atm: [100, 180, 300, 100], glass: [100, 290, 200, 260] } satisfies Record<string, Area>;
export const UNION: Design = {
  name: 'Union Bank of India', width: 7.35, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024,
  paint(c) {
    const { area: a, fit, box, wear, lines } = printer(c, U_AT), red = '#a3203f', white = '#f7f4f2';
    const mark = (x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'butt'; c.lineWidth = 0.17; c.strokeStyle = '#3c4f9c'; c.beginPath(); c.moveTo(0.02, 0.36); c.lineTo(0.02, -0.12); c.arc(0.24, -0.12, 0.22, Math.PI, 0); c.lineTo(0.46, 0.4); c.stroke(); c.strokeStyle = '#d32a3c'; c.beginPath(); c.moveTo(-0.46, -0.4); c.lineTo(-0.46, 0.12); c.arc(-0.24, 0.12, 0.22, Math.PI, 0, true); c.lineTo(-0.02, -0.36); c.stroke(); c.restore(); };
    a('sign', red, 1024 / 7.4, (w, h) => { const y = (v: number) => 4.2 - v; fit('यूनियन बैंक', 0.12, y(4.05), 2.55, y(3.58), white, { font: 'hindi' }); fit('ऑफ इंडिया', 1.72, y(3.55), 2.62, y(3.38), white, { font: 'hindi' }); fit('एस. डी. ए. शाखा', 0.45, y(3.32), 2.42, y(3.08), white, { font: 'hindi' }); box(2.9, 0, 4.4, h, '#e9e8ec'); mark(3.65, h / 2, 0.98); fit('Union Bank', 4.45, y(4.02), 7.15, y(3.68), white, { bold: 0.03 }); fit('of India', 6.2, y(3.6), 7.05, y(3.45), white); fit('S.D.A. BRANCH', 4.65, y(3.28), 6.0, y(3.16), white); wear(w, h, 0.1, 40); });
    a('side', red, 1, (w) => { box(0, 0, w, 84, '#e9e8ec'); mark(w / 2, 42, 66); [...'UNION BANK'].forEach((ch, i) => { const q = ch === 'I' ? 4 : 15; if (ch !== ' ') fit(ch, 45 - q, 100 + i * 31, 45 + q, 124 + i * 31, white); }); }); a('atm', '#8e1f3c', 1, () => { box(0, 0, 80, 100, '#e9e8ec'); mark(40, 50, 62); fit('Union Bank', 96, 12, 284, 38, white); fit('ATM', 120, 46, 262, 92, white); }); a('glass', '#f4e9ec', 1, (w) => { box(0, 0, w, 50, red); fit('24 x 7', 56, 14, 144, 38, white); lines(20, 70, 160, 11, 16, '#8d6a74'); });
  },
  build(base) {
    const f = new Front(base, 211), W = 7.35, rect = (n: keyof typeof U_AT) => area(1024, U_AT[n]), G = -2.3, T = 2.98;
    f.box('paint', [-0.15, 7.25], [3.0, 4.2], [-0.22, 0.06], { tint: '#7f1a35', bevel: 0.01, seg: 0.6 }); f.print(rect('sign'), [-0.14, 7.24], [3.01, 4.19], 0.063); f.wall('#c9c8c4', [0, W], [2.84, 3.02], [-0.6, 0.02], [0.7, 0.2]);
    walkway(f, W, [[0.1, 0.42], [3.5, 3.84], [6.95, 7.3]], T, G, { tint: '#b9bbbd', ceiling: '#d5d4d0', floor: '#c2bfba', lights: 3 });
    f.wall('#d8d5cf', [0, W], [2.5, T], [G - 0.2, G + 0.02], [0.2, 0.1]); for (const [a, b] of [[0, 0.3], [2.3, 2.6], [4.6, 4.85], [6.2, W]] as Span[]) f.wall('#d8d5cf', [a, b], [base, T], [G - 0.2, G + 0.02], [0.6, 0.1]); f.solid([0, W], [G - 0.2, G], 3); f.shutter([0.3, 2.3], [base + 0.02, 2.5], G - 0.05, '#c9c2b8', { rail: '#b9b2a8' }); f.shutter([2.6, 4.6], [base + 0.02, 2.5], G - 0.05, '#c9c2b8', { rail: '#b9b2a8' });
    f.glazing([4.85, 6.2], [base, 2.5], G - 0.05, { frame: '#b32a58', bars: [], doors: [[5.0, 6.05]], w: 0.09 }); f.flat('plaster', [4.85, 6.2], [base, 2.5], G - 1.4, { tint: '#e6d4da' }); f.level('stone', [4.85, 6.2], base + 0.003, [G - 1.4, G], true, {}); f.level('plaster', [4.85, 6.2], 2.5, [G - 1.4, G], false, { tint: '#f0ecea' }); f.side('plaster', 4.85, [base, 2.5], [G - 1.4, G], 1, { tint: '#d9b9c4' }); f.side('plaster', 6.2, [base, 2.5], [G - 1.4, G], -1, { tint: '#d9b9c4' }); f.down(5.5, 2.49, G - 0.7, 1.4, COOL, 0.08); f.box('paint', [5.2, 5.85], [base, base + 1.5], [G - 1.35, G - 0.95], { tint: '#9aa0a6', bevel: 0.02 }); f.flat('glow', [5.35, 5.7], [base + 1.02, base + 1.28], G - 0.945, { tint: '#8fc4ee', gain: 1.6 }); f.print(rect('glass'), [5.62, 5.98], [1.5, 1.97], G - 0.038); f.print(rect('atm'), [4.9, 6.15], [2.52, 2.92], G + 0.03, { gain: 1.3 });
    for (const [x, z] of [[1.75, 0.1], [6.7, 0.1]]) { f.box('paint', [x - 0.05, x + 0.05], [1.35, 2.85], [z - 0.02, z + 0.36], { tint: '#8e1f3c', bevel: 0.006 }); for (const s of [-1, 1]) f.sidePrint(rect('side'), x + s * 0.053, [1.36, 2.84], [z - 0.01, z + 0.35], s, { gain: 1.2 }); }
    for (const x of [0.75, 3.1, 4.4]) { f.plant(x, base, -0.45, { pot: '#9c4a34', R: 0.18, H: 0.3, n: 20, rx: 0.12, ry: 0.12 }); f.put('palm-far', x, base + 0.05, -0.45, x, 0.62); f.solid([x - 0.2, x + 0.2], [-0.65, -0.25], base + 0.6); }
    f.wall('#b9bbbc', [0, W], [4.2, 5.2], [-0.5, -0.35], [0.7, 0.4]); f.level('concrete', [0, W], 4.2, [-0.5, 0.05], true, { tint: '#8f8c86' }); f.cables(5, [0, W], [4.25, 4.9], 0.02, 0.2);
    return f.done();
  },
};

// ---------- Axis Bank ----------
const A_AT = { sign: [0, 0, 1024, 126], atm: [0, 136, 330, 96], blade: [340, 136, 200, 200], upper: [550, 136, 474, 190], tall: [0, 246, 150, 400], dil: [160, 346, 230, 300], hours: [400, 346, 120, 150] } satisfies Record<string, Area>;
const AXIS_RED = '#821539';
export const AXIS: Design = {
  name: 'Axis Bank', width: 6.9, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024,
  paint(c) {
    const { area: a, fit, wear, lines, box } = printer(c, A_AT), w0 = '#fbf7f7';
    /** The A: a tall slanted bar with a short foot leaning on it. */
    const A = (x0: number, y0: number, x1: number, y1: number, t = w0) => { const X = (v: number) => x0 + (x1 - x0) * v, Y = (v: number) => y0 + (y1 - y0) * v; c.fillStyle = t; c.beginPath(); c.moveTo(X(0.36), Y(0)); c.lineTo(X(0.6), Y(0)); c.lineTo(X(1), Y(1)); c.lineTo(X(0.72), Y(1)); c.closePath(); c.fill(); c.beginPath(); c.moveTo(X(0.3), Y(0.36)); c.lineTo(X(0.46), Y(0.68)); c.lineTo(X(0.27), Y(1)); c.lineTo(X(0), Y(1)); c.closePath(); c.fill(); };
    a('sign', '#eceae8', 1024 / 6.9, (w, h) => { const y = (v: number) => 3.85 - v; c.fillStyle = AXIS_RED; c.beginPath(); c.moveTo(0, 0); c.lineTo(5.15, 0); c.lineTo(4.88, y(3.24)); c.quadraticCurveTo(4.82, y(3.14), 4.7, y(3.14)); c.lineTo(0, y(3.14)); c.fill(); fit('ऐक्सिस बैंक', 0.45, y(3.66), 1.72, y(3.36), w0, { font: 'hindi' }); A(1.8, y(3.78), 2.46, y(3.2)); fit('AXIS BANK', 2.52, y(3.66), 4.32, y(3.4), w0, { weight: 400, bold: 0.02 }); fit('S.D.A. MARKET BRANCH', 5.25, y(3.64), 6.4, y(3.54), '#4a4648', { weight: 400 }); fit('एस.डी.ए. मार्किट शाखा', 5.25, y(3.42), 6.3, y(3.29), '#4a4648', { font: 'hindi' }); wear(w, h, 0.08, 30); });
    a('atm', '#7e1a2c', 1, (w, h) => { fit('ATM', 110, 14, 220, 62, w0); fit('AXIS BANK', 120, 72, 210, 86, w0); box(0, h - 5, w, h, '#e9e4e2'); }); a('blade', AXIS_RED, 1, () => { A(62, 20, 138, 92); fit('AXIS BANK', 26, 106, 174, 130, w0); fit('ऐक्सिस बैंक', 40, 142, 160, 168, w0, { font: 'hindi' }); box(0, 180, 200, 200, '#eceae8'); fit('ATM', 152, 184, 186, 196, AXIS_RED); }); a('upper', AXIS_RED, 1, () => { A(20, 34, 100, 108); fit('AXIS BANK', 118, 48, 420, 92, w0); fit('ऐक्सिस बैंक', 160, 116, 380, 158, w0, { font: 'hindi' }); });
    a('tall', '#5e1b38', 1, (w) => { fit('BRANCH TIMINGS', 16, 24, w - 16, 40, w0); lines(18, 66, w - 36, 9, 18, '#c9a3b0'); lines(18, 250, w - 36, 7, 18, '#c9a3b0'); }); a('dil', '#efe6e2', 1, () => { fit('dil se', 26, 30, 150, 74, '#6d4a54', { font: 'rounded' }); fit('open', 26, 88, 160, 140, '#6d4a54', { font: 'rounded' }); A(120, 180, 214, 286, AXIS_RED); }); a('hours', '#f6f6f4', 1, () => lines(12, 14, 96, 9, 14, '#807a7a'));
  },
  build(base) {
    const f = new Front(base, 223), W = 6.9, rect = (n: keyof typeof A_AT) => area(1024, A_AT[n]), G = -2.1, T = 2.98;
    f.box('paint', [0.0, 6.88], [3.0, 3.85], [-0.2, 0.05], { tint: '#dedcda', bevel: 0.008, seg: 0.6, grime: [0.3, 0.3] }); f.print(rect('sign'), [0.01, 6.87], [3.01, 3.84], 0.053); walkway(f, W, [[0.05, 0.4], [2.2, 2.6], [4.45, 4.85], [6.5, 6.88]], T, G, { tint: WHITE, ceiling: '#e6e4df', floor: '#c6b89e', lights: 3 });
    f.box('paint', [0.45, 1.95], [2.42, 2.86], [-0.06, 0.12], { tint: '#6a1626', bevel: 0.008 }); f.print(rect('atm'), [0.46, 1.94], [2.43, 2.85], 0.123, { gain: 1.4 }); for (const x of [0.7, 1.7]) f.tube('metal', [[x, 2.86, 0.03], [x, 3.0, 0.03]], 0.012, { tint: '#444' });
    f.wall('#e9e7e2', [0, 1.0], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#e9e7e2', [2.9, 4.9], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#e9e7e2', [5.95, W], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#e9e7e2', [0, W], [2.55, T], [G - 0.2, G], [0.1, 0.1]); f.solid([0, W], [G - 0.2, G], 3); f.shutter([1.0, 2.9], [base + 0.02, 2.5], G - 0.05, '#5b2238', { rail: '#6d2a44', hood: false }); f.glazing([4.9, 5.95], [base, 2.55], G - 0.05, { frame: '#d3d1cb', doors: [[4.98, 5.87]], film: 0.3 }); f.flat('plaster', [4.9, 5.95], [base, 2.55], G - 1, { tint: '#9fb8a6' }); f.level('plaster', [4.9, 5.95], 2.54, [G - 1, G], false, { tint: '#f0f0ea' }); f.level('stone', [4.9, 5.95], base + 0.003, [G - 1, G], true, {}); f.down(5.4, 2.53, G - 0.5, 1.2, COOL, 0.08);
    f.box('paint', [3.55, 4.25], [0.85, 2.5], [G, G + 0.02], { tint: '#4a1730', bevel: 0.004 }); f.print(rect('tall'), [3.57, 4.23], [0.87, 2.48], G + 0.022); f.print(rect('dil'), [3.0, 3.48], [1.7, 2.35], G + 0.005); f.print(rect('hours'), [6.1, 6.32], [1.6, 1.88], G + 0.005); f.box('paint', [4.42, 4.6], [1.5, 1.85], [G, G + 0.06], { tint: '#d9d7d1' }); f.box('stone', [0, W], [base, base + 0.12], [G, G + 0.015], { tint: '#4b5654', bevel: 0 });
    // The square hanging sign near the left end, seen as you walk along.
    f.box('paint', [0.0, 0.09], [3.95, 4.95], [0.12, 1.0], { tint: '#d9d7d5', bevel: 0.01 }); for (const [x, s] of [[-0.003, -1], [0.093, 1]] as Span[]) f.sidePrint(rect('blade'), x, [3.96, 4.94], [0.13, 0.99], s, { gain: 1.25 }); f.tube('metal', [[0.045, 4.7, -0.5], [0.045, 4.7, 0.12]], 0.025, { tint: '#55575a' });
    f.wall('#a4a4ad', [0, W], [3.85, 5.2], [-0.52, -0.42], [0.7, 0.5]); for (const x of [2.0, 3.6, 5.2]) f.print(rect('dil'), [x, x + 0.9], [4.1, 4.95], -0.415); f.level('concrete', [0, W], 3.86, [-0.5, 0.05], true, { tint: '#918e88' }); f.cables(6, [0, W], [4.0, 5.1], -0.2, 0.3);
    return f.done();
  },
};

// ---------- ICICI Bank ----------
const I_AT = { sign: [0, 0, 1024, 118], poster: [0, 130, 460, 300], poster2: [470, 130, 240, 300], atm: [720, 130, 160, 110] } satisfies Record<string, Area>;
function iciciPrints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, wear, lines } = printer(c, I_AT), w0 = '#fff6ee';
  a('sign', '#e06a26', 1024 / 7.95, (w, h) => { const y = (v: number) => 3.9 - v, g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8e2322'); g.addColorStop(0.42, '#bf431f'); g.addColorStop(1, '#ee7f2c'); c.fillStyle = g; c.fillRect(0, 0, w, y(3.16)); box(0, y(3.16), w, h, '#eceae6');
    fit('आई सी आई सी आई बैंक', 0.75, y(3.77), 4.25, y(3.4), w0, { font: 'hindi' }); fit('SDA Branch', 0.6, y(3.12), 1.6, y(3.03), '#5a3a34', { italic: true }); fit('24 Hour ATM', 6.75, y(3.12), 7.8, y(3.03), '#5a3a34', { italic: true }); fit('ICICI Bank', 5.2, y(3.72), 7.65, y(3.36), w0, { italic: true, bold: 0.02 });
    // The i inside its slanted ring: an orange crescent, a dark red body, a white i.
    c.save(); c.translate(4.78, y(3.55)); c.rotate(0.35); c.fillStyle = '#f4a63a'; c.beginPath(); c.ellipse(0, 0, 0.27, 0.35, 0, 0, 7); c.fill(); c.fillStyle = '#8a1f24'; c.beginPath(); c.ellipse(0.055, 0.0, 0.215, 0.33, 0, 0, 7); c.fill(); c.fillStyle = w0; c.beginPath(); c.arc(0.035, -0.19, 0.062, 0, 7); c.fill(); c.beginPath(); c.moveTo(-0.045, -0.08); c.quadraticCurveTo(0.04, -0.12, 0.085, -0.08); c.lineTo(0.06, 0.2); c.quadraticCurveTo(0.08, 0.27, 0.15, 0.22); c.quadraticCurveTo(0.06, 0.34, -0.02, 0.27); c.quadraticCurveTo(-0.05, 0.2, -0.02, 0.0); c.fill(); c.restore(); wear(w, h, 0.08, 40); });
  a('poster', '#f3d9cf', 1, (w, h) => { box(0, h - 60, w, h, '#c9502a'); fit('Banking for every day', 30, 30, 300, 62, '#8e2322'); lines(30, 84, 210, 5, 16, '#a3685a'); c.fillStyle = '#f0a868'; c.beginPath(); c.arc(350, 150, 74, 0, 7); c.fill(); c.fillStyle = '#fff3ea'; c.fillRect(306, 116, 88, 62); box(306, 128, 394, 142, '#8e2322'); fit('ICICI Bank', 300, h - 44, 430, h - 18, w0, { italic: true }); });
  a('poster2', '#f6e6de', 1, (w) => { fit('Home', 24, 26, 120, 56, '#8e2322'); fit('Loans', 24, 66, 132, 96, '#c9502a'); c.fillStyle = '#e8a070'; c.beginPath(); c.moveTo(60, 190); c.lineTo(120, 130); c.lineTo(180, 190); c.fill(); box(78, 190, 162, 240, '#c9502a'); lines(24, 254, w - 48, 2, 14, '#a3685a'); }); a('atm', '#c9502a', 1, () => { fit('24 Hour', 24, 14, 136, 40, w0); fit('ATM', 34, 50, 126, 96, w0); });
}
const iRect = (n: keyof typeof I_AT) => area(1024, I_AT[n]);
const CREAM = '#d6cbb4';
/** Cream columns faced in big tiles. */
const tiled = (f: Front, a: number, b: number, z0: number) => { f.column([a, b], [f.base, 2.98], [z0, z0 + 0.42], CREAM, { foot: '#6a6258', grime: [0.5, 0.1] }); for (let y = f.base + 0.42; y < 2.9; y += 0.42) f.box('paint', [a - 0.003, b + 0.003], [y, y + 0.012], [z0 - 0.002, z0 + 0.423], { tint: '#8f8672', bevel: 0, seg: 2 }); f.solid([a, b], [z0, z0 + 0.42], 3); };
export const ICICI: Design = {
  name: 'ICICI Bank', width: 8.0, over: 0.2, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: iciciPrints,
  build(base) {
    const f = new Front(base, 227), W = 8.0, G = -2.2, T = 2.98;
    f.box('paint', [0, 7.95], [3.0, 3.9], [-0.3, 0.06], { tint: '#b5431f', bevel: 0.01, seg: 0.6 }); f.print(iRect('sign'), [0.01, 7.94], [3.01, 3.89], 0.063); walkway(f, W, [], T, G, { tint: CREAM, ceiling: '#d9d1c0', floor: '#cbbfa8', lights: 4 }); for (const x of [0.05, 4.0, 5.9, 7.5]) tiled(f, x, x + 0.44, -0.55);
    f.wall('#ddd2bd', [0, 1.2], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#ddd2bd', [5.0, 5.5], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#ddd2bd', [7.4, W], [base, T], [G - 0.2, G], [0.5, 0.1]); f.wall('#ddd2bd', [0, W], [2.6, T], [G - 0.2, G], [0.1, 0.1]); f.solid([0, W], [G - 0.2, G], 3); f.flat('plaster', [1.2, 7.4], [base, 2.6], G - 1.3, { tint: '#c9bca4' }); f.level('plaster', [1.2, 7.4], 2.59, [G - 1.3, G], false, { tint: '#eceadf' }); f.level('stone', [1.2, 7.4], base + 0.003, [G - 1.3, G], true, {}); for (const x of [2, 4.4, 6.4]) f.down(x, 2.58, G - 0.6, 1.1, COOL, 0.08);
    f.glazing([1.2, 5.0], [base, 2.6], G - 0.05, { frame: '#8f8f8d', bars: [3.75], doors: [[3.85, 4.85]] }); f.print(iRect('poster'), [1.3, 3.7], [base + 0.25, 2.35], G - 0.035); f.glazing([5.5, 7.4], [base, 2.6], G - 0.05, { frame: '#8f8f8d', bars: [] }); f.print(iRect('poster2'), [5.6, 7.3], [base + 0.35, 2.4], G - 0.035); f.box('paint', [7.3, 7.9], [2.45, 2.88], [-0.08, 0.08], { tint: '#a8421f' }); f.print(iRect('atm'), [7.31, 7.89], [2.46, 2.87], 0.083, { gain: 1.3 });
    for (const x of [0.95, 3.3, 5.1]) { f.plant(x, base, -0.35, { pot: '#e6e2d8', R: 0.19, H: 0.34, n: 20, rx: 0.12, ry: 0.1 }); f.put('palm-far', x, base + 0.08, -0.35, x * 2, 0.66); f.solid([x - 0.2, x + 0.2], [-0.55, -0.15], base + 0.6); }
    f.wall('#d9ccb0', [0, W], [3.9, 5.32], [-0.52, -0.4], [0.6, 0.4]); f.wall('#cbbd9f', [0, W], [5.14, 5.34], [-0.52, 0.03], [0.8, 0.6]); f.level('concrete', [0, W], 3.91, [-0.5, 0.05], true, { tint: '#a39c8c' }); f.box('paint', [0.6, 1.0], [4.35, 4.7], [-0.4, -0.37], { tint: '#8f8570' }); f.box('paint', [4.9, 5.2], [4.3, 4.6], [-0.4, -0.37], { tint: '#8f8570' });
    return f.done();
  },
};
export const ICICI_W: Design = {
  name: 'ICICI Bank, west side', width: 14.8, over: 0.2, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024, paint: iciciPrints,
  build(base) {
    const f = new Front(base, 229), W = 14.8, G = -1.2, T = 2.98;
    f.box('paint', [0, W], [3.0, 3.9], [-0.3, 0.06], { tint: '#b5431f', bevel: 0.01, seg: 0.7 }); f.box('paint', [0, W], [3.0, 3.16], [0.06, 0.066], { tint: '#e4e1da', bevel: 0, seg: 1 }); f.print(iRect('sign'), [6.84, 14.79], [3.01, 3.89], 0.068);
    walkway(f, W, [], T, G, { tint: CREAM, ceiling: '#d9d1c0', floor: '#cbbfa8', lights: 4 }); for (const x of [0.05, 3.6, 7.2, 10.8, 14.3]) tiled(f, x, x + 0.44, -0.55); f.solid([0, W], [G - 0.2, G], 3);
    let at = 0; for (const [a, b] of [[0.9, 3.2], [4.5, 6.8], [8.1, 10.4], [11.7, 14.0], [W, W]] as Span[]) { f.wall('#ddd2bd', [at, a], [base, T], [G - 0.2, G], [0.5, 0.1]); if (a < W) { f.wall('#ddd2bd', [a, b], [base, base + 0.8], [G - 0.2, G], [0.6, 0.3]); f.wall('#ddd2bd', [a, b], [2.6, T], [G - 0.2, G], [0.1, 0.1]); f.glazing([a, b], [base + 0.8, 2.6], G - 0.08, { frame: '#8f8f8d', bars: [(a + b) / 2], film: 0.3 }); f.flat('fabric', [a, b], [base + 0.8, 2.6], G - 0.3, { tint: '#c9c0ae' }); for (let i = 1; i < 9; i++) f.box('metal', [a + ((b - a) * i) / 9 - 0.008, a + ((b - a) * i) / 9 + 0.008], [base + 0.8, 2.6], [G - 0.03, G - 0.015], { tint: '#d9d6cd', bevel: 0, seg: 2 }); } at = b; }
    f.wall('#d9ccb0', [0, W], [3.9, 5.32], [-1.24, -1.1], [0.6, 0.4]); f.wall('#cbbd9f', [0, W], [5.14, 5.34], [-1.24, 0.03], [0.8, 0.6]); f.level('concrete', [0, W], 3.91, [-1.2, 0.05], true, { tint: '#a39c8c' }); return f.done();
  },
};

// ---------- the floors above ----------
interface Row { name: string; over?: number; u: Span; seed: number; wall: string; fin: string; glass: string; blinds: string[]; n: number; heavy: number[]; acs: [number, number][]; rails?: boolean; racks?: boolean; sign?: boolean; grime: Span }
const up = (r: Row): Design => ({
  name: `${r.name} upper floors`, over: r.over, width: r.u[1] - r.u[0], line: { x: 0, z: 0 }, at: { a: uv(r.u[0], 103.6), b: uv(r.u[1], 103.6) }, wall: [5.2, 17.5], base: 5.2, ...(r.sign ? { sheet: 1024, paint: AXIS.paint } : {}),
  build(base) {
    const f = new Front(base, r.seed), W = r.u[1] - r.u[0], o = { n: r.n, stripN: r.n / 2, wall: r.wall, fin: r.fin, deep: 0.62, front: r.rails ? 0.8 : 0.3, glass: r.glass, blinds: r.blinds, frame: '#dcd9d1', heavy: r.heavy, grime: r.grime };
    const floors: Span[] = [[5.2, 8.9], [8.9, 12.6], [12.6, 16.1]]; for (const s of floors) f.storey([0, W], s, { ...o, sill: 0.85, strip: 0.55 }); f.wall(r.wall, [0, W], [16.1, 17.35], [-0.3, 0.04], [0.4, 0.9]);
    // Air conditioners along the sills, some on black racks, some behind a white rail.
    for (const [x, k] of r.acs) f.ac(x, floors[k][0] + 0.25, 0.04, { bracket: !r.racks }); if (r.racks) for (const [y] of floors) { f.box('metal', [0.4, W - 0.3], [y + 0.2, y + 0.24], [0.0, 0.62], { tint: '#2c2b2b', bevel: 0, seg: 2 }); for (let x = 0.4; x < W - 0.2; x += 1.1) f.tube('metal', [[x, y - 0.25, 0.02], [x, y + 0.2, 0.6], [x, y + 0.85, 0.6]], 0.014, { tint: '#2c2b2b', round: 4 }); f.tube('metal', [[0.4, y + 0.85, 0.6], [W - 0.3, y + 0.85, 0.6]], 0.014, { tint: '#2c2b2b', round: 4 }); }
    if (r.rails) for (const [y] of floors) for (const [a, b] of [[0.3, W / 2 - 0.3], [W / 2 + 0.3, W - 0.3]] as Span[]) { for (const h of [0.3, 0.75, 1.1]) f.tube('metal', [[a, y + h, 0.0], [a, y + h, 0.62], [b, y + h, 0.62], [b, y + h, 0.0]], 0.018, { tint: '#e4e2dc', round: 4 }); for (let i = 0; i <= 4; i++) f.tube('metal', [[a + ((b - a) * i) / 4, y + 0.3, 0.62], [a + ((b - a) * i) / 4, y + 1.1, 0.62]], 0.014, { tint: '#e4e2dc', round: 4 }); }
    if (r.sign) { f.box('paint', [2.3, 4.8], [8.3, 9.3], [0.1, 0.2], { tint: '#d9d7d5' }); f.print(area(1024, A_AT.upper), [2.32, 4.78], [8.32, 9.28], 0.203, { gain: 1.1 }); }
    f.pipe(W - 0.12, [5.2, 17], 0.0, r.fin, 0.05); f.cables(5, [0, W], [5.3, 9], 0.12, 0.35); return f.done();
  },
});
export const C1_UP = up({ name: 'C-1', over: 0.2, u: [-30, -21.6], seed: 241, wall: '#ecdcbc', fin: '#efe3ca', glass: '#1f5fae', blinds: ['#1f63b4', '#1f63b4', '#2f74c0', '#d9d2c0'], n: 8, heavy: [0, 4, 8], acs: [[1.3, 0], [2.6, 0], [5.4, 0], [6.8, 0], [1.6, 1], [5.6, 1], [6.6, 1], [2.2, 2], [6.1, 2]], rails: true, grime: [0.3, 0.12] });
export const C2_UP = up({ name: 'C-2', u: [-21.6, -14.6], seed: 251, wall: '#b9b8c4', fin: '#c6c5cf', glass: '#23282c', blinds: ['#c9c2ae', '#6f7478', '#97928a'], n: 12, heavy: [6], acs: [[1, 0], [1.9, 0], [2.9, 0], [4.2, 0], [5.1, 0], [6, 0], [1.3, 1], [5.3, 1], [6.1, 1], [2, 2], [4, 2]], racks: true, sign: true, grime: [0.5, 0.3] });
export const C4_UP = up({ name: 'C-4', u: [-7.25, 0.1], seed: 257, wall: '#e4e6e6', fin: '#e9eae8', glass: '#272d30', blinds: ['#c9c2ae', '#6b7072'], n: 10, heavy: [5], acs: [[1.2, 0], [3.4, 0], [5.6, 0], [2.3, 1], [6, 1], [4.2, 2]], grime: [0.6, 0.35] });
