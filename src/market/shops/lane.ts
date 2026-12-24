/**
 * The back lane: the rear of plots C-1 to C-5, Richmond Chambers across it, and the plain sides of the north blocks.
 * Doors, boards and their wording are real. Windows, pipes and the plain sides are guesses.
 */
import type { P3 } from '../kit';
import { F, ROOM } from '../../rooms/plan';
import { Matrix4 } from 'three';
import { Front, uv, type Span } from '../front';
import { gothic } from '../lettering';
import { awning } from '../parts';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';

const disc = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2)), tilt = (a: number) => new Matrix4().makeRotationZ(a);
/** A window set in a plain wall: frame, dark glass, bars, a sill and a concrete hood. */
function window(f: Front, x: number, y: number, w: number, h: number, o: { frame?: string; hood?: string; panes?: number; grille?: boolean; ac?: boolean } = {}) {
  const t = { tint: o.frame ?? '#8a8278', bevel: 0, seg: 2 }, n = o.panes ?? 2; f.flat('paint', [x, x + w], [y, y + h], 0.006, { tint: f.pick(['#39454c', '#4c5b65', '#2c3337', '#5f717c']), cell: 2 });
  // Curtains or a blind behind real glass, picked from the position so nothing else on the wall moves.
  const pick = Math.abs(Math.sin(x * 12.9 + y * 78.2)) * 10, cloth = ['#b9ac92', '#8f8674', '#a7b0b0', '#c9c2b2', '#7d6a5c'][Math.floor(pick * 7) % 5];
  if (pick % 1 < 0.35) f.flat('fabric', [x, x + w], [y + h * (0.25 + 0.4 * (pick % 0.35)), y + h], 0.01, { tint: cloth }); else if (pick % 1 < 0.75) for (const [a, b] of [[0, 0.26], [0.72, 1]]) f.flat('fabric', [x + w * a, x + w * b], [y, y + h], 0.01, { tint: cloth });
  f.pane([x, x + w], [y, y + h], 0.018, 0.35);
  f.box('paint', [x - 0.05, x + w + 0.05], [y + h, y + h + 0.05], [0, 0.05], t); f.box('paint', [x - 0.05, x + w + 0.05], [y - 0.05, y], [0, 0.09], t); for (let i = 0; i <= n; i++) f.box('paint', [x + (w * i) / n - 0.025, x + (w * i) / n + 0.025], [y, y + h], [0, 0.04], t);
  if (o.hood) f.box('plaster', [x - 0.15, x + w + 0.15], [y + h + 0.12, y + h + 0.2], [0, 0.5], { tint: o.hood, bevel: 0, seg: 1, grime: [0.6, 0.6] }); if (o.grille) for (let i = 1; i < 6; i++) f.box('metal', [x, x + w], [y + (h * i) / 6 - 0.006, y + (h * i) / 6 + 0.006], [0.035, 0.047], { tint: '#6a6660', bevel: 0, seg: 3 }); if (o.ac) f.windowAC(x + w / 2, y - 0.02, 0.02);
}
interface Wall { name: string; over?: number; a: [number, number]; b: [number, number]; len: number; top: number; from?: number; tint: string; seed: number; rows: number[]; every: number; win: Span; hood?: string; frame?: string; panes?: number; bands?: boolean; acs?: number; skip?: Span[]; sheet?: number; paint?: Design['paint']; signs?: string[]; /** A doorway left open: x from, x to, y from, y to. */ hole?: [number, number, number, number]; extra?: (f: Front) => void }
/** A plain rear or side wall from the ground (or `from`) up to the roof. */
const wall = (w: Wall): Design => ({
  name: w.name, over: w.over, width: w.len, line: { x: 0, z: 0 }, at: { a: uv(...w.a), b: uv(...w.b) }, wall: [w.from ?? 0, w.top + 0.8], base: w.from ?? 0, ...(w.sheet ? { sheet: w.sheet, paint: w.paint } : {}), ...(w.signs ? { signs: w.signs } : {}),
  build(base) {
    const f = new Front(base, w.seed), y0 = w.from ?? 0, skin = { tint: w.tint, gain: 1.25, cell: 1.1, grime: [0.42, 0.5] as Span }, h = w.hole;
    if (h) { f.flat('plaster', [0, h[0]], [y0, h[3]], 0, skin); f.flat('plaster', [h[1], w.len], [y0, h[3]], 0, skin); f.flat('plaster', [h[0], h[1]], [y0, h[2]], 0, skin); f.flat('plaster', [0, w.len], [h[3], w.top + 0.65], 0, skin); } else f.flat('plaster', [0, w.len], [y0, w.top + 0.65], 0, skin);
     f.box('plaster', [0, w.len], [w.top + 0.55, w.top + 0.68], [-0.3, 0.08], { tint: w.tint, gain: 1.25, seg: 1.2, grime: [0.45, 0.6] });
    const n = Math.max(1, Math.round(w.len / w.every)), c = w.len / n; for (const y of w.rows) for (let i = 0; i < n; i++) { const x = c * (i + 0.5) - w.win[0] / 2; if (w.skip?.some(([p, q]) => x + w.win[0] > p && x < q) || f.r() < 0.06) continue; window(f, x, y, w.win[0], w.win[1], { frame: w.frame, hood: w.hood, panes: w.panes, grille: f.r() < 0.3, ac: f.r() < 0.12 }); }
    if (w.bands) for (const y of w.rows) f.box('plaster', [0, w.len], [y - 0.55, y - 0.38], [0, 0.07], { tint: w.tint, bevel: 0, seg: 1.2, grime: [0.9, 0.5] });
    for (let i = 0; i < (w.acs ?? 0); i++) f.ac(0.8 + f.r() * (w.len - 1.6), f.pick(w.rows) - 0.75, 0.02); for (let i = 0, m = Math.round(w.len / 5); i < m; i++) f.pipe(0.15 + ((w.len - 0.3) * (i + f.r() * 0.6)) / m, [y0 + 0.1, w.top], 0, f.pick(['#b9b4a6', '#d3cfc4', '#8d8a82']), 0.05); f.cables(Math.round(w.len / 2.2), [0, w.len], [Math.max(3, y0 + 0.4), 7], 0.08, 0.35);
    w.extra?.(f); return f.done();
  },
});
/** Granite steps up to a door. */
const steps = (f: Front, [x0, x1]: Span, n: number, tint: string, solid = true) => { for (let i = 0; i < n; i++) f.box('concrete', [x0, x1], [0, (i + 1) * 0.15], [0, 0.32 * (n - i)], { tint, bevel: 0.006, seg: 0.8, skip: 'y-z-' }); if (solid) f.solid([x0, x1], [0, 0.32 * n], 0.15 * n); };
const recess = (f: Front, x: Span, y: Span, tint: string) => f.flat('paint', x, y, 0.008, { tint, cell: 1 });

// ---------- the boards ----------
const L_AT = { she: [0, 0, 620, 188], senkay: [0, 196, 1024, 184], physio: [0, 390, 760, 195], bravo: [0, 595, 480, 175], krause: [640, 0, 120, 60], clinic: [770, 0, 180, 60] } satisfies Record<string, Area>;
function boardsC1(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, ring, wear } = printer(c, L_AT), w0 = '#f1f0ee';
  a('she', '#6f5866', 188, () => { fit('she', 0.2, 0.12, 1.25, 0.68, w0, { font: 'rounded', bold: 0.05 }); c.strokeStyle = w0; c.lineWidth = 0.05; c.beginPath(); c.arc(1.68, 0.4, 0.27, 0.75, 5.5); c.stroke(); fit('APITAL', 2.02, 0.22, 3.1, 0.6, w0, { font: 'rounded' }); fit('C-1, 3rd Floor, SDA Market', 0.2, 0.78, 2.9, 0.92, w0, { weight: 400 }); });
  a('senkay', '#2b4f9e', 204.8, (w, h) => { fit('Senkay Travel with Difference Pvt. Ltd.', 0.4, 0.15, 1.95, 0.32, w0, { italic: true }); fit('SK', 2.2, 0.12, 2.5, 0.4, w0, { font: 'tall', italic: true }); fit('Senkay Global Tours & Event Management Pvt. Ltd.', 2.6, 0.15, 4.9, 0.33, w0, { italic: true }); ring(0.25, 0.23, 0.08, 0.015, w0); fit('Group Tours | Corporate Events | Travel', 2.6, 0.45, 4.6, 0.56, w0, { weight: 400 }); fit('C-1, First Floor, SDA Commercial Complex', 0.3, 0.68, 4.7, 0.83, w0, { weight: 400 }); wear(w, h, 0.12, 30); });
  a('physio', '#70747c', 195, () => { ring(0.27, 0.32, 0.1, 0.04, '#23429a'); c.fillStyle = '#23429a'; c.fillRect(0.2, 0.42, 0.09, 0.32); fit('PHYSIOEXPERT', 0.5, 0.14, 2.1, 0.42, w0, { font: 'plain', bold: 0.02 }); box(0.46, 0.48, 2.14, 0.68, w0); fit('ADVANCE PHYSIOTHERAPY CLINIC', 0.52, 0.52, 2.08, 0.64, '#23429a'); box(2.4, 0.08, 3.72, 0.38, w0); fit('Sport|Sync', 2.5, 0.12, 3.62, 0.35, '#23429a', { weight: 400 }); box(2.3, 0.44, 3.8, 0.62, w0); fit('PERFORMANCE ASSESSMENT', 2.35, 0.47, 3.75, 0.59, '#23429a'); });
  a('bravo', '#efefec', 145.4, () => { fit('BP', 1.35, 0.1, 2.05, 0.45, '#24439b', { italic: true, bold: 0.08 }); c.fillStyle = '#24439b'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(1.7 + s * 0.3, 0.14); c.lineTo(1.7 + s * 0.75, 0.1); c.lineTo(1.7 + s * 0.4, 0.34); c.fill(); } fit('BRAVO PHARMA', 0.2, 0.52, 3.0, 0.77, '#24439b', { italic: true, bold: 0.03 }); fit('BRAVO PHARMACEUTICALS PVT. LTD.', 0.3, 0.84, 3.0, 0.97, '#2a2a2c'); fit('C-2, 3rd Floor, Commercial Complex SDA', 0.5, 1.03, 2.8, 1.13, '#4a4a4c', { weight: 400 }); });
  a('krause', '#26262a', 1, () => fit('C-2', 30, 18, 90, 42, '#f0eee8')); a('clinic', '#e8e08a', 1, () => { fit('PHYSIOTHERAPY', 14, 12, 166, 28, '#3a3a2a'); fit('CLINIC', 56, 34, 124, 50, '#3a3a2a'); });
}
const D_AT = { du: [0, 0, 700, 208], tallA: [710, 0, 60, 938], tallB: [780, 0, 60, 938], xero: [0, 220, 160, 200], xeroDoor: [170, 220, 300, 110], hours: [0, 430, 150, 330], summer: [160, 430, 150, 330], notices: [320, 430, 380, 330] } satisfies Record<string, Area>;
function boardsC4(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, lines, wear, r } = printer(c, D_AT), dark = '#232326', orange = '#c8502f';
  a('du', '#f1f1ef', 259, () => { fit('DUD', 0.4, 0.1, 0.86, 0.35, '#c42b2b', { weight: 400 }); fit('igital Global', 0.88, 0.1, 2.3, 0.4, dark, { weight: 400 }); fit('Empowering Global Solutions', 0.7, 0.44, 2.0, 0.52, dark); fit('VISAS • MIGRATION • VERIFICATION', 0.2, 0.58, 2.5, 0.7, dark); });
  const L: [string, number, number, string][] = [['D', 12.35, 12.6, dark], ['U', 11.95, 12.2, orange], ['D', 11.15, 11.4, dark], ['I', 10.65, 10.9, orange], ['G', 10.2, 10.45, orange], ['I', 9.75, 10, orange], ['T', 9.3, 9.55, orange], ['A', 8.85, 9.1, orange], ['L', 8.4, 8.65, orange], ['G', 7.45, 7.7, dark], ['L', 6.95, 7.2, orange], ['O', 6.4, 6.65, orange], ['B', 5.95, 6.2, orange], ['A', 5.3, 5.55, orange], ['L', 4.8, 5.05, orange], ['C-4', 4.35, 4.6, dark]];
  for (const n of ['tallA', 'tallB'] as const) a(n, '#e9e2d8', 938 / 8.6, (w, h) => { for (const [t, y0, y1, k] of L) { const m = t === 'I' ? 0.03 : t === 'C-4' ? 0.17 : 0.11; fit(t, w / 2 - m, 12.85 - y1, w / 2 + m, 12.85 - y0, k); } wear(w, h, 0.1, 20); });
  a('xero', '#26262a', 1, () => { fit('0', 58, 24, 102, 100, '#e8606f', { font: 'rounded' }); fit('xero', 40, 112, 120, 138, '#e8606f', { font: 'rounded' }); fit('degrees', 28, 146, 132, 178, '#e9b45f', { font: 'rounded' }); }); a('xeroDoor', '#4a4344', 1, () => { fit('xero', 80, 14, 220, 48, '#e8606f', { font: 'rounded' }); fit('degrees', 50, 54, 250, 98, '#e9b45f', { font: 'rounded' }); });
  a('hours', '#7e2230', 1, () => { fit('1 + 1', 24, 24, 126, 74, '#f3d25a', { font: 'slab' }); fit('HAPPY', 20, 92, 130, 126, '#fff'); fit('HOURS', 20, 134, 130, 168, '#fff'); lines(24, 190, 100, 7, 17, '#f0c8b8'); }); a('summer', '#2f8a5a', 1, () => { fit('Summer', 14, 40, 136, 84, '#fff3c4', { font: 'brush' }); fit('Coolers', 20, 96, 130, 132, '#fff3c4', { font: 'brush' }); c.fillStyle = '#f0a43a'; c.beginPath(); c.arc(75, 220, 46, 0, 7); c.fill(); });
  a('notices', '#a9a79f', 1, (w, h) => { for (let i = 0; i < 26; i++) { const x = r() * (w - 60), y = r() * (h - 70), k = 34 + r() * 30; box(x, y, x + k, y + k * 1.3, ['#f1efe8', '#e9c94a', '#e6a7b4', '#d9e4ea', '#f6f4ee'][Math.floor(r() * 5)]); lines(x + 4, y + 8, k - 8, 4, 7, '#6d6a64'); } });
}
const L1 = (n: keyof typeof L_AT) => area(1024, L_AT[n]), L4 = (n: keyof typeof D_AT) => area(1024, D_AT[n]);
const reel = (f: Front, x: number, y: number) => { f.k.at(disc(x, f.h(y), 0.03), () => f.k.turned('paint', 0, 0, 0, [[0.3, 0], [0.3, 0.04], [0.22, 0.05], [0.22, 0.12], [0.29, 0.13], [0.29, 0.16], [0.07, 0.16], [0, 0.2]], { tint: '#b32a30', round: 20 })); f.tube('paint', [[x - 0.55, 0, 0.1], [x - 0.55, 6, 0.1]], 0.05, { tint: '#7d2028', round: 7 }); };

const C1: Wall = {
  name: 'C-1 from the lane', over: 0.2, a: [-21.6, 117.8], b: [-30, 117.8], len: 8.4, top: 16.7, tint: '#cfc0a2', seed: 311, rows: [5.9, 9.3, 12.8], every: 2.8, win: [1.3, 1.5], hood: '#c9bb9d', sheet: 1024, paint: boardsC1, signs: ['c1-back-door', 'up-she-capital', 'up-senkay-global-tours'],
  extra(f) {
    // x runs west along the lane: x = -21.6 - u.
    for (let y = 0.6; y < 3.1; y += 0.55) f.box('paint', [0, 8.4], [y, y + 0.012], [0, 0.004], { tint: '#8f8268', bevel: 0, seg: 3 });
    f.box('paint', [2.1, 5.4], [3.2, 4.2], [0.02, 0.2], { tint: '#574552', seg: 1 }); f.print(L1('she'), [2.11, 5.39], [3.21, 4.19], 0.203); f.box('paint', [0.7, 5.7], [4.2, 5.1], [0.1, 0.16], { tint: '#1f3a78', seg: 1 }); f.print(L1('senkay'), [0.71, 5.69], [4.21, 5.09], 0.163);
    f.k.sheet('metal', 8, 1, (u, v) => [1.0 + 5 * u, f.h(3.12 - 0.22 * v), 1.0 * v], { both: true, tint: '#b9b3a4' }); for (const x of [1.2, 3.4, 5.8]) f.tube('metal', [[x, 2.6, 0.02], [x, 2.92, 0.95]], 0.016, { tint: '#8a8578' });
    steps(f, [1.1, 3.6], 2, '#6f9080'); recess(f, [1.3, 3.3], [0.3, 2.6], '#2a2320'); f.box('veneer', [2.35, 3.25], [0.3, 2.5], [0.01, 0.06], { tint: '#6a4a3a', bevel: 0.006, seg: 1 }); for (const y of [0.55, 1.2, 1.85]) for (const x of [2.45, 2.85]) f.box('veneer', [x, x + 0.3], [y, y + 0.5], [0.06, 0.075], { tint: '#7d5a47', bevel: 0.005, seg: 1 }); for (const y of [1.3, 1.5, 1.7, 1.9]) f.flat('paint', [1.4, 2.2], [y, y + 0.1], 0.054, { tint: '#b9d9c9' }); for (const x of [1.3, 2.25, 3.25]) f.box('paint', [x, x + 0.05], [0.3, 2.6], [0, 0.09], { tint: '#9a9890', bevel: 0 });
    reel(f, 5.0, 2.1); f.box('paint', [3.75, 4.1], [2.0, 2.45], [0, 0.14], { tint: '#dadad9' }); for (const x of [0.6, 6.4]) { f.plant(x, 0, 0.4, { pot: '#c9c2b2', R: 0.2, H: 0.34, n: 40 }); f.solid([x - 0.22, x + 0.22], [0.18, 0.62], 0.8); }
  },
};
const C2: Wall = {
  name: 'C-2 from the lane', a: [-14.6 + 1.2, 117.8], b: [-21.6, 117.8], len: 8.2, top: 16.7, tint: '#e3e4e6', seed: 313, rows: [6.2, 9.5, 12.9], every: 2.7, win: [0.9, 1.4], hood: '#d4d5d7', acs: 3, sheet: 1024, paint: boardsC1, signs: ['c2-back-door', 'c2-pale-door', 'up-physioexpert', 'up-bravo-pharmaceuticals'],
  extra(f) {
    // x = -13.4 - u.
    f.box('paint', [0.2, 3.5], [3.2, 4.4], [0.12, 0.3], { tint: '#dfe0e2', seg: 1 }); f.print(L1('bravo'), [0.21, 3.49], [3.21, 4.39], 0.303); f.box('paint', [3.7, 7.6], [3.2, 4.2], [0.0, 0.75], { tint: '#54585f', seg: 1 }); f.print(L1('physio'), [3.71, 7.59], [3.21, 4.19], 0.753); f.level('paint', [3.7, 7.6], 3.19, [0, 0.75], false, { tint: '#3a3b40' });
    f.box('concrete', [4.6, 6.6], [0, 3.2], [0, 0.12], { tint: '#b39c90', seg: 0.8 }); steps(f, [4.7, 6.5], 3, '#b09a8e'); f.flat('paint', [4.9, 6.35], [0.45, 2.7], 0.124, { tint: '#1d1b1a' }); f.k.move(4.92, 0, 0.14, () => f.k.box('veneer', 0, 0.8, f.h(0.46), f.h(2.65), 0, 0.045, { tint: '#8a6050', bevel: 0.004 }), -1.15); f.print(L1('krause'), [5.45, 5.8], [2.82, 3.0], 0.124); f.box('veneer', [6.75, 7.4], [0.1, 2.5], [0, 0.05], { tint: '#d6d6d6', seg: 1 }); f.print(L1('clinic'), [6.85, 7.3], [1.7, 1.86], 0.054);
    f.box('metal', [2.3, 2.75], [0.9, 2.2], [0, 0.22], { tint: '#77797a' }); f.box('metal', [2.8, 3.2], [1.1, 2.0], [0, 0.18], { tint: '#6a6c6d' }); f.cables(9, [1.6, 4.0], [1.6, 3.1], 0.12, 0.3); for (const x of [4.1, 5.2, 6.3]) f.ac(x, 4.3, 0.15, { bracket: false }); f.ac(1.6, 4.55, 0.05); f.box('concrete', [0.3, 4.2], [0, 0.35], [0, 0.3], { tint: '#cecdcd', seg: 1 }); f.plant(7.85, 0, 0.5, { pot: '#8d3a32', R: 0.26, H: 0.42, n: 60, rx: 0.36, ry: 0.42 }); f.put('palm-far', 3.0, 0, 0.75, 0.4, 0.7); f.solid([7.6, 8.1], [0.25, 0.75], 1);
  },
};
const C3: Wall = {
  name: 'C-3 from the lane', a: [-6.4, 117.8], b: [-13.4, 117.8], len: 7.0, top: 16.7, tint: '#8fb2d2', seed: 317, hole: [0.2, 1.4, 0.3, 2.75], rows: [8.4, 11.8, 14.6], every: 2.4, win: [0.95, 1.2], hood: '#86a9c8', frame: '#5d564e', acs: 2, signs: ['helter-skelter-back-door'], skip: [], sheet: 1024, paint: boardsC4,
  extra(f) {
    // x = -6.4 - u. Brown planks with a gold stitched edge and the gothic letters, tilted a little.
    // The board is pinched: its top edge dips and its bottom edge rises towards the middle.
    const edge = (x: number, side: number) => side > 0 ? 0.38 + 0.07 * (x / 1.13) ** 2 : -0.36 - 0.09 * Math.abs(x / 1.13);
    f.k.move(1.22, f.h(3.24), 0.22, () => f.k.at(tilt(0.05), () => {
      for (let i = 0; i < 15; i++) f.k.box('veneer', -1.13 + i * 0.151, -0.983 + i * 0.151, edge(-1.06 + i * 0.151, -1), edge(-1.06 + i * 0.151, 1), 0, 0.05, { tint: ['#6f645c', '#5e544e', '#7a6e64'][i % 3], turn: true, seg: 1 }); const stitch = (x: number, y: number, w: number, h: number) => f.k.box('paint', x - w, x + w, y - h, y + h, 0.05, 0.055, { tint: '#c9a94e', bevel: 0, seg: 1, skip: 'z-' });
      for (let x = -1.05; x < 1.1; x += 0.095) for (const side of [-1, 1]) stitch(x, edge(x, side) - side * 0.04, 0.026, 0.006); for (let y = -0.36; y < 0.4; y += 0.095) for (const x of [-1.095, 1.095]) stitch(x, y, 0.006, 0.026);
      let x = -1.0; for (const ch of 'Helter Skelter') { if (ch === ' ') { x += 0.11; continue; } const w = ({ H: 48, e: 54, l: 32, t: 54, r: 55, S: 54, k: 74 } as Record<string, number>)[ch] * 0.0026; f.k.solid([gothic(ch, x, 0.56, 0.0027, 0, 0.0026)], 0.055, 0.05, { tint: '#f2c42c', gain: 1.2, skin: 'glow' }, { tint: '#8a6512' }); x += w + 0.021; }
    }));
    // The narrow window over the board, and the restaurant's own windows, which line up with the ones inside.
    window(f, 0.2, 4.12, 0.85, 1.25, { frame: '#6a625a', panes: 1 }); for (const [p, q] of ROOM.windows) window(f, p, F + ROOM.sill, q - p, ROOM.lintel - ROOM.sill, { frame: '#4a3b30', panes: q - p > 1 ? 2 : 1 });
    // A bulb in a wire cage under the awning.
    { const cx = 1.3, cy = 2.32, cz = 0.8, ring = (R: number, y: number): P3[] => Array.from({ length: 7 }, (_, i): P3 => [cx + Math.cos(i * 1.0472) * R, y, cz + Math.sin(i * 1.0472) * R]), wire = { tint: '#16161a', round: 3 }, top = ring(0.045, cy + 0.1), mid = ring(0.13, cy), low = ring(0.08, cy - 0.08); for (const p of [top, mid, low]) f.tube('metal', p, 0.0035, wire); for (let i = 0; i < 6; i++) f.tube('metal', [top[i], mid[i], low[i]], 0.0035, wire); f.tube('paint', [[cx, cy + 0.08, cz], [cx, cy + 0.3, cz]], 0.006, { tint: '#111', round: 4 }); f.k.turned('glow', cx, f.h(cy - 0.02), cz, [[0, -0.035], [0.03, -0.01], [0.026, 0.02], [0.012, 0.05]], { tint: '#ffd08a', gain: 2, round: 10 }); }
    // A red fire hydrant by the step.
    f.tube('paint', [[1.62, 0, 0.42], [1.62, 0.62, 0.42], [1.62, 0.72, 0.52]], 0.055, { tint: '#8f2226', round: 10 }); f.tube('paint', [[1.5, 0.5, 0.42], [1.74, 0.5, 0.42]], 0.05, { tint: '#8f2226', round: 10 }); f.tube('paint', [[1.62, 0.7, 0.5], [1.62, 0.73, 0.56]], 0.075, { tint: '#7c1c20', round: 12 });
    awning(f.k, -0.9, 1.6, f.h(2.85), { tint: '#6a3a44', reach: 0.95, drop: 0.3, skirt: 0.16, z: 0.05 }); steps(f, [0.1, 1.5], 2, '#a09a90', false); f.box('leaf', [1.45, 2.35], [0.3, 2.6], [0, 0.03], { tint: '#31572a', bevel: 0 }); f.k.leaves(900, 0.045, ['#3f6a28', '#4c7a2e', '#31572a', '#5a8a38'], (e) => ({ p: [1.47 + e() * 0.86, f.h(0.35 + e() * 2.2), 0.05], away: [e() - 0.5, e() * 0.8, 0.9] }));
    for (const [n, x] of [['summer', 1.75], ['hours', 1.95]] as const) f.easel(L4(n), x, 0, n === 'hours' ? 0.75 : 0.42, 0.42, 0.95, 0.2); f.solid([1.5, 2.2], [0.2, 0.9], 1); for (const [x, y] of [[2.9, 1.2], [3.9, 1.25], [4.8, 2.4]]) f.ac(x, y, 0.05, { scale: 1.1 }); f.box('metal', [2.5, 3.2], [2.35, 2.75], [0, 0.03], { tint: '#4a4640' }); f.box('paint', [2.4, 6.9], [0, 1.0], [0, 0.03], { tint: '#e9eaec', seg: 1, grime: [0.9, 0.5] });
    for (let i = 0; i < 8; i++) f.tube('metal', [[4.6 + i * 0.22, 0.05, 0.9], [4.6 + i * 0.22, 1.35, 0.9]], 0.012, { tint: '#c9992f', round: 4 }); for (const y of [0.1, 0.7, 1.33]) f.tube('metal', [[4.55, y, 0.9], [6.2, y, 0.9]], 0.016, { tint: '#c9992f', round: 4 }); f.solid([4.5, 6.2], [0.05, 0.95], 1.3); f.tube('metal', [[5.8, 6.7, 0], [5.8, 7.3, 0.9], [3.6, 7.3, 0.9], [3.6, 6.7, 0]], 0.03, { tint: '#3a2f2a', round: 5 });
  },
};
const C4: Wall = {
  name: 'C-4 from the lane', a: [0.1, 117.8], b: [-6.4, 117.8], len: 6.5, top: 16.7, tint: '#e0dfdf', seed: 331, rows: [5.6, 9, 12.4], every: 3.2, win: [0.8, 1.3], hood: '#c9c2b3', skip: [[3.4, 5.6]], sheet: 1024, paint: boardsC4, signs: ['c4-folding-gate', 'du-digital-door', 'up-du-digital-global', 'up-du-digital-global-2'],
  extra(f) {
    // x = 0.1 - u. The tall panel stands out from the wall and reads the same from both ends of the lane.
    f.box('paint', [3.66, 3.74], [4.25, 12.85], [0.02, 0.58], { tint: '#e5e4e5', seg: 1.2 }); f.sidePrint(L4('tallA'), 3.655, [4.26, 12.84], [0.03, 0.57], -1); f.sidePrint(L4('tallB'), 3.745, [4.26, 12.84], [0.03, 0.57], 1); for (const y of [5, 8, 11, 12.6]) f.tube('metal', [[3.7, y, 0], [3.7, y, 0.1]], 0.03, { tint: '#8a8578' });
    for (const y of [4.3, 5.9, 7.5, 9.1, 10.7, 12.3]) { f.flat('paint', [4.2, 5.2], [y, y + 1.5], 0.01, { tint: '#6f7f86' }); f.box('paint', [4.15, 5.25], [y + 1.5, y + 1.6], [0, 0.06], { tint: '#d9a77a', bevel: 0 }); } for (const x of [4.15, 4.68, 5.2]) f.box('paint', [x, x + 0.05], [4.3, 13.9], [0, 0.06], { tint: '#c9b49a', bevel: 0, seg: 2 });
    f.box('paint', [3.8, 6.5], [2.8, 3.6], [0.05, 0.2], { tint: '#e3e4e6', seg: 1 }); f.print(L4('du'), [3.81, 6.49], [2.81, 3.59], 0.203); f.box('metal', [2.2, 3.75], [2.7, 3.0], [0, 0.4], { tint: '#d4d5d7', seg: 1 });
    // Folding gate: crossed flat bars.
    steps(f, [2.4, 3.9], 3, '#b0958a'); recess(f, [2.5, 3.8], [0.45, 2.65], '#211f1d'); for (let i = 0; i <= 12; i++) { const x = 2.5 + (1.3 * i) / 12; f.box('metal', [x - 0.012, x + 0.012], [0.45, 2.65], [0.05, 0.065], { tint: '#dbdbdb', bevel: 0, seg: 3 }); } for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = 2.5 + (1.3 * i) / 6, y = 0.5 + j * 0.3; f.tube('metal', [[x, y, 0.075], [x + 0.216, y + 0.3, 0.075]], 0.008, { tint: '#bdb8ae', round: 3 }); f.tube('metal', [[x + 0.216, y, 0.08], [x, y + 0.3, 0.08]], 0.008, { tint: '#bdb8ae', round: 3 }); }
    steps(f, [4.8, 6.0], 3, '#b0958a'); f.box('paint', [4.9, 5.9], [0.45, 2.6], [0, 0.05], { tint: '#26211f', seg: 1 }); for (let j = 0; j < 6; j++) for (const s of [0, 1]) for (let i = 0; i < 3; i++) f.box('paint', [4.95 + s * 0.48 + i * 0.13, 5.03 + s * 0.48 + i * 0.13], [0.52 + j * 0.34 + i * 0.05, 0.7 + j * 0.34 + i * 0.05], [0.05, 0.064], { tint: '#3f3733', bevel: 0 });
    f.ac(1.9, 1.7, 0.05); f.ac(1.9, 2.4, 0.05); f.ac(1.05, 1.9, 0.05); f.windowAC(1.9, 3.7, 0.02); for (const y of [6.6, 9.9]) { f.box('concrete', [1.0, 3.2], [y - 0.12, y], [0, 1.1], { tint: '#d7d5d4', seg: 1 }); for (const h of [0.3, 0.6, 0.9]) f.tube('metal', [[1.0, y + h, 0], [1.0, y + h, 1.08], [3.2, y + h, 1.08], [3.2, y + h, 0]], 0.014, { tint: '#8d7a62', round: 4 }); }
  },
};
const C5N: Wall = {
  name: 'C-5 from the lane', a: [7.5, 117.8], b: [0.1, 117.8], len: 7.4, top: 16.7, tint: '#e1e1e2', seed: 337, rows: [5.4, 8.9, 12.4], every: 2.5, win: [0.95, 1.3], hood: '#c9c5bb', frame: '#5a4a3c', acs: 2, sheet: 1024, paint: boardsC4, signs: ['xero-degrees-back-door'],
  extra(f) {
    // x = 7.5 - u. Peeling wall of notices, then the black grille door up three steps.
    f.box('plaster', [0.3, 4.7], [0.2, 3.7], [0, 0.03], { tint: '#a5a59d', seg: 0.8, grime: [0.7, 0.6] }); f.print(L4('notices'), [0.6, 2.6], [1.0, 2.7], 0.034, { grime: [0.5, 0.4] }); f.print(L4('notices'), [2.7, 4.5], [1.1, 2.8], 0.034, { grime: [0.5, 0.4] });
    steps(f, [5.1, 6.9], 3, '#b5b0a8'); f.box('paint', [5.2, 6.8], [0.45, 2.45], [0, 0.05], { tint: '#1f1e1e', seg: 1 }); for (let i = 1; i < 12; i++) f.box('metal', [5.2 + i * 0.133, 5.215 + i * 0.133], [0.5, 2.4], [0.05, 0.07], { tint: '#3a3836', bevel: 0, seg: 3 }); for (const y of [0.9, 1.4, 1.9]) f.box('metal', [5.2, 6.8], [y, y + 0.03], [0.05, 0.075], { tint: '#3a3836', bevel: 0, seg: 3 }); f.box('paint', [5.4, 6.6], [2.5, 2.94], [0, 0.06], { tint: '#3a3435' }); f.print(L4('xeroDoor'), [5.41, 6.59], [2.51, 2.93], 0.063);
    f.box('paint', [4.86, 4.92], [2.5, 3.25], [0.1, 0.7], { tint: '#1f1f22' }); for (const [x, s] of [[4.857, -1], [4.923, 1]] as Span[]) f.sidePrint(L4('xero'), x, [2.51, 3.24], [0.11, 0.69], s); f.tube('metal', [[4.89, 3.27, 0], [4.89, 3.27, 0.7]], 0.014, { tint: '#2a2a2c' }); f.tube('paint', [[0.2, 0, 0.12], [0.2, 6, 0.12]], 0.06, { tint: '#8f2a30', round: 8 });
    f.box('plaster', [0, 7.4], [3.75, 3.85], [0, 0.35], { tint: '#d0d0d0', seg: 1.2 });
  },
};

// ---------- Richmond Chambers and the plain sides ----------
const FOOD_AT = { a: [0, 0, 180, 300], b: [190, 0, 180, 300], blank: [380, 0, 130, 60] } satisfies Record<string, Area>;
function food(c: CanvasRenderingContext2D) {
  const { area: a, fit, lines, wear } = printer(c, FOOD_AT); for (const [n, bg, t, k] of [['a', '#d9572c', 'THALI', '#f4c54a'], ['b', '#2f7a4a', 'MOMOS', '#fbeed0']] as const) a(n, bg, 1, () => { fit(t, 24, 22, 156, 62, k, { font: 'slab' }); c.fillStyle = '#e9e4da'; c.beginPath(); c.arc(90, 150, 64, 0, 7); c.fill(); for (const [x, y, q] of [[70, 130, '#b8742c'], [112, 136, '#7a8a3a'], [90, 172, '#c2502c'], [66, 168, '#efe3bb']] as [number, number, string][]) { c.fillStyle = q; c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); } lines(30, 234, 120, 4, 14, '#fff6e4'); }); a('blank', '#dfe3e4', 1, (w, h) => wear(w, h, 0.3, 30));
}
const FR = (n: keyof typeof FOOD_AT) => area(512, FOOD_AT[n]);
const RICH = { tint: '#d4d4d4', rows: [4.6, 7.9, 11.2, 14.2], win: [1.55, 1.3] as Span, hood: '#c7c7c7', frame: '#6a5a4a', panes: 3, bands: true, top: 16.5 };
const X_E: Wall = {
  ...RICH, name: 'Richmond Chambers, alley side', a: [2.45, 123.2], b: [2.45, 132.3], len: 9.1, seed: 347, every: 3, acs: 5, sheet: 512, paint: food, signs: ['richmond-courier'],
  extra(f) {
    // x = v - 123.2. A small takeaway with no name, and a snack stall at the next window: both guesses.
    steps(f, [0.5, 2.4], 3, '#b5b0a8'); recess(f, [0.6, 2.3], [0.45, 2.6], '#3a2c22'); for (const x of [0.6, 1.42, 2.24]) f.box('paint', [x, x + 0.06], [0.45, 2.6], [0, 0.07], { tint: '#eaeaec' }); f.print(FR('a'), [0.72, 1.36], [1.1, 2.2], 0.056); f.print(FR('b'), [1.54, 2.18], [1.1, 2.2], 0.056); f.box('paint', [0.45, 2.45], [2.75, 3.3], [0, 0.1], { tint: '#cfd3d4' }); f.print(FR('blank'), [0.46, 2.44], [2.76, 3.29], 0.103);
    recess(f, [3.2, 4.8], [1.0, 2.5], '#4a3524'); f.box('metal', [3.1, 4.9], [2.55, 2.6], [0, 0.8], { tint: '#8d9092' }); f.box('veneer', [3.15, 4.85], [0.9, 0.98], [0, 0.5], { tint: '#8a6240' }); f.box('paint', [3.2, 4.8], [0, 0.9], [0, 0.42], { tint: '#e6e6e6', seg: 1, grime: [0.8, 0.3] }); f.solid([3.1, 4.9], [0, 0.5], 1); f.box('glow', [3.6, 4.4], [2.45, 2.48], [0.3, 0.34], { tint: '#fff2d8', gain: 2, bevel: 0 });
    const packs = ['#7a2226', '#94762a', '#2c4660', '#345840', '#824a2a', '#4e3052', '#a39d90']; // Strips of sachets hang from the shutter box, one brand to a strip, as at any Delhi stall.
    for (let i = 0; i < 15; i++) { const x = 3.24 + i * 0.103, tint = f.pick(packs), band = f.pick(['#e6dfcc', '#d9b85a', '#e9e6de', '#b8402e']), n = 4 + Math.floor(f.r() * 4), z = 0.08 + f.r() * 0.05; for (let j = 0; j < n; j++) { const y = 2.42 - (j + 1) * 0.168; f.k.sheet('paint', 2, 2, (u, v) => [x + 0.09 * u, f.h(y + 0.16 * v), z + 0.018 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)], { tint, uv: (u, v) => [u, v] }); f.flat('paint', [x + 0.012, x + 0.078], [y + 0.06, y + 0.105], z + 0.019, { tint: band }); } }
    for (let i = 0; i < 6; i++) f.k.turned('paint', 3.35 + i * 0.12, f.h(0.98), 0.3, [[0.045, 0], [0.045, 0.14], [0.02, 0.17], [0.02, 0.2]], { tint: f.pick(packs), round: 8 });
  },
};
const D_W: Wall = {
  name: 'C-6 from the alley', a: [5.4, 141.8], b: [5.4, 127.6], len: 14.2, top: 13.3, tint: '#d2d2d2', seed: 353, rows: [5.6, 9.2], every: 3.5, win: [1.2, 1.3], hood: '#bab6ab', frame: '#6a5a4a', acs: 4, sheet: 512, signs: ['little-punjab', 'alley-canopy-door'],
  paint(c) { const { area: a, fit, ring } = printer(c, { disc: [0, 0, 256, 256] }); a('disc', '#b52c2a', 1, () => { ring(128, 128, 112, 8, '#ffe08a'); fit('LITTLE', 66, 82, 190, 116, '#ffe08a', { font: 'slab' }); fit('PUNJAB', 46, 128, 210, 168, '#ffe08a', { font: 'slab' }); }); },
  extra(f) { // x = 141.8 - v
    f.shutter([1.9, 3.3], [0.05, 2.45], 0.05, '#8d8f90', { rail: '#6f7172' }); f.blade(area(512, [0, 0, 256, 256]), 1.7, 3.1, 0.45, 0.4, '#e9c45a'); f.box('veneer', [6.05, 7.05], [0.05, 2.2], [0, 0.05], { tint: '#6a5242', seg: 1 }); f.k.sheet('metal', 4, 1, (u, v) => [5.8 + 1.5 * u, f.h(2.6 - 0.25 * v), 0.9 * v], { both: true, tint: '#7f8a8c' }); for (const x of [5.97, 7.05]) f.box('paint', [x, x + 0.08], [0.05, 2.28], [0, 0.08], { tint: '#8a8278', bevel: 0 }); f.box('paint', [5.97, 7.13], [2.2, 2.28], [0, 0.08], { tint: '#8a8278', bevel: 0 }); f.box('metal', [6.92, 6.96], [1.0, 1.16], [0.05, 0.09], { tint: '#b9babc', bevel: 0 });
  },
};
const PLAIN: Record<string, Wall> = {
  'x-south': { ...RICH, name: 'Richmond Chambers, lane side', a: [-7.4, 123.2], b: [2.45, 123.2], len: 9.85, seed: 359, every: 3.2, acs: 4, extra: (f) => { window(f, 1, 1.1, 1.5, 1.3, { grille: true, panes: 3 }); window(f, 7, 1.1, 1.5, 1.3, { grille: true, panes: 3 }); f.shutter([3.6, 6.0], [0.05, 2.5], 0.05, '#9a9a94'); } },
  'x-west': { ...RICH, name: 'Richmond Chambers, west side', a: [-7.4, 132.3], b: [-7.4, 123.2], len: 9.1, seed: 367, every: 3, acs: 2 }, 'x-north': { ...RICH, name: 'Richmond Chambers, far side', a: [2.45, 132.3], b: [-7.4, 132.3], len: 9.85, seed: 373, every: 3.3, acs: 2 },
  'c1-west-up': { name: 'C-1, west side above the bank', a: [-30, 117.8], b: [-30, 103.6], len: 14.2, from: 5.2, top: 16.7, tint: '#d6c7a8', seed: 379, rows: [6.3, 9.7, 13.1], every: 2.9, win: [1.4, 1.5], hood: '#cbbd9f', acs: 5 },
  'c9-east': { name: 'C-9, east side', a: [35, 127.6], b: [35, 141.8], len: 14.2, top: 13.3, tint: '#ddddde', seed: 383, rows: [1.4, 5.6, 9.2], every: 3.4, win: [1.3, 1.3], hood: '#c2bfb6', acs: 3 },
  'd-north': { name: 'C-6 to C-9 from behind', a: [35, 141.8], b: [5.4, 141.8], len: 29.6, top: 13.3, tint: '#d6d6d7', seed: 389, rows: [1.4, 5.6, 9.2], every: 3.6, win: [1.2, 1.3], hood: '#bdbab0', acs: 6 },
};
export const LANE: Record<string, Design> = { 'c1-lane': wall(C1), 'c2-lane': wall(C2), 'c3-lane': wall(C3), 'c4-lane': wall(C4), 'c5-lane': wall(C5N), 'x-east': wall(X_E), 'd-west': wall(D_W), ...Object.fromEntries(Object.entries(PLAIN).map(([k, w]) => [k, wall(w)])) };
