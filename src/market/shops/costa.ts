/** Plot C-3: Costa Coffee, and above it the Helter Skelter board on the light blue floors. Both signs are measured. */
import { Font } from 'three/addons/loaders/FontLoader.js';
import spartan from '../../assets/fonts/league-spartan.typeface.json';
import { Front, SOFT, uv, WARM, type Span } from '../front';
import { costaS, gothic } from '../lettering';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';
import type { P3 } from '../kit';

const SPARTAN = new Font(spartan as unknown as ConstructorParameters<typeof Font>[0]);
const RED = '#7b1737', BLACK = '#1b1a1d';
const C_AT = { blue: [0, 0, 220, 400], pink: [230, 0, 220, 400], disc: [460, 0, 200, 200], m1: [670, 0, 110, 200], m2: [790, 0, 110, 200], m3: [910, 0, 110, 200], paper: [460, 210, 160, 110], mural: [670, 210, 350, 300] } satisfies Record<string, Area>;
function prints(c: CanvasRenderingContext2D) {
  const { area: a, fit, box, lines } = printer(c, C_AT);
  a('blue', '#4db3d8', 1, (w, h) => { box(0, h - 70, w, h, '#ef6f8c'); fit('SPARKLING', 24, 40, 196, 74, '#ffffff', { font: 'slab' }); fit('SUMMER', 50, 82, 170, 108, '#ffffff', { font: 'slab' }); for (const [x, t] of [[70, '#5a2c1c'], [140, '#e9a14c']] as [number, string][]) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x - 30, 150); c.lineTo(x + 30, 150); c.lineTo(x + 22, 270); c.lineTo(x - 22, 270); c.fill(); c.fillStyle = t; c.beginPath(); c.moveTo(x - 27, 172); c.lineTo(x + 27, 172); c.lineTo(x + 20, 265); c.lineTo(x - 20, 265); c.fill(); } fit('COSTA', 30, h - 50, 110, h - 24, '#ffffff'); });
  a('pink', '#f6b7c0', 1, () => { fit('COSTA', 130, 18, 200, 36, '#8e1f45'); fit('Egg-licious', 22, 52, 170, 88, '#8e1f45', { font: 'rounded' }); lines(22, 108, 120, 4, 13, '#a3506a'); for (const [y, t] of [[180, '99'], [250, '199']] as [number, string][]) { lines(22, y, 90, 3, 13, '#a3506a'); c.fillStyle = '#f7d14a'; c.beginPath(); c.arc(166, y + 14, 26, 0, 7); c.fill(); fit(t, 146, y + 2, 186, y + 28, '#5a1a30'); } for (const x of [50, 110, 170]) { c.fillStyle = '#fff4e4'; c.beginPath(); c.ellipse(x, 350, 27, 20, 0, 0, 7); c.fill(); c.fillStyle = '#f2a93a'; c.beginPath(); c.arc(x, 348, 9, 0, 7); c.fill(); } });
  a('disc', '#e9d2a0', 1, () => { c.fillStyle = '#f2ede2'; c.beginPath(); c.arc(100, 100, 94, 0, 7); c.fill(); fit('COSTA', 32, 72, 168, 106, '#8e1f45'); fit('COFFEE', 62, 116, 138, 130, '#8e1f45'); });
  for (const [n, t] of [['m1', '#2f7f9c'], ['m2', '#3a2620'], ['m3', '#b8473a']] as const) a(n, t, 1, (w) => { fit('COSTA', 20, 14, 90, 32, '#fff3e0'); c.fillStyle = '#e9c08a'; c.beginPath(); c.ellipse(w / 2, 92, 26, 36, 0, 0, 7); c.fill(); lines(16, 146, w - 32, 4, 12, '#fff3e0'); });
  a('paper', '#eef1ee', 1, () => lines(14, 14, 132, 6, 14, '#77807c')); a('mural', '#d9b878', 1, (_w, h) => { c.strokeStyle = '#a4763a'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const x = 26 + i * 50; c.beginPath(); c.moveTo(x, h); c.bezierCurveTo(x - 20, h * 0.7, x + 30, h * 0.5, x + 4, h * 0.2 + (i % 3) * 24); c.stroke(); for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(x + (j % 2 ? 14 : -12), h * (0.35 + j * 0.15), 13, 6, j % 2 ? -0.7 : 0.7, 0, 7); c.stroke(); } } });
}
export const COSTA: Design = {
  name: 'Costa Coffee', width: 7.35, line: { x: 0, z: 0 }, wall: [0, 4.2], sheet: 1024, paint: prints,
  build(base) {
    const f = new Front(base, 181), { k } = f, rect = (n: keyof typeof C_AT) => area(1024, C_AT[n]), W = 7.35, G = -1.5, B = -7, X0 = 0.1, X1 = 7.25;
    // The ribbed burgundy board, its frame, and thick white capitals.
    f.box('paint', [X0, X1], [2.98, 4.13], [-0.32, 0.0], { tint: '#651330', bevel: 0.006, seg: 0.6, grime: [0.2, 0.3] }); for (let x = X0 + 0.07; x < X1 - 0.08; x += 0.13) f.box('paint', [x, x + 0.075], [3.03, 4.08], [0, 0.035], { tint: '#87183c', bevel: 0.004, seg: 0.6, grime: [0.12, 0.2], skip: 'z-y-y+' });
    for (const [y0, y1] of [[2.96, 3.03], [4.08, 4.15]] as Span[]) f.box('paint', [X0 - 0.02, X1 + 0.02], [y0, y1], [-0.02, 0.055], { tint: RED, bevel: 0.005, seg: 0.8 }); for (const x of [X0 - 0.02, X1 - 0.05]) f.box('paint', [x, x + 0.07], [2.96, 4.15], [-0.02, 0.055], { tint: RED, seg: 0.8 });
    const px = (v: number) => (v - 50) / 154.5 + 0.1, face = { tint: '#f1f2f5' }, rim = { tint: '#6d1a38' }; for (const [ch, a, b] of [['C', 82, 168], ['O', 175, 263], ['T', 355, 416], ['A', 430, 515], ['C', 580, 657], ['O', 670, 762], ['F', 788, 848], ['F', 875, 935], ['E', 965, 1030], ['E', 1052, 1118]] as [string, number, number][]) f.word(ch, [px(a), px(b)], ch === 'O' || ch === 'C' ? [3.29, 3.87] : [3.3, 3.86], 0.07, 0.09, face, rim, SPARTAN);
    k.solid([costaS((x, y) => [px(285) + (x * 0.311) / 62, f.h(3.3) + ((100 - y) * 0.634) / 118])], 0.07, 0.09, face, rim);
    // Black polished columns, soffit and a strip of brass-coloured glass between them.
    for (const [a, b] of [[0.42, 0.8], [3.45, 3.9], [6.5, 6.95]] as Span[]) { f.column([a, b], [base, 2.98], [-0.5, -0.12], BLACK, { skin: 'paint', tiles: 0.82, grime: [0.25, 0] }); f.solid([a, b], [-0.5, -0.12], 3); } f.level('paint', [0, W], 2.62, [G, -0.45], false, { tint: '#39363a' }); f.flat('paint', [0, W], [2.62, 3.6], -0.46, { tint: '#2b2829' }); for (const [a, b] of [[0.8, 3.45], [3.9, 6.5]] as Span[]) { for (let i = 0; i < 6; i++) { const p = a + ((b - a) * i) / 6, q = a + ((b - a) * (i + 1)) / 6; f.flat('metal', [p, q], [2.66, 2.96], -0.45, { tint: f.pick(['#5f4715', '#4f3a12', '#6d5420', '#43300d']) }); } }
    for (const x of [1.4, 2.6, 4.6, 5.8]) f.down(x, 2.62, -0.95, 0.7, SOFT); f.level('marble', [0, W], base + 0.004, [G, 0], true, { tint: '#8d8a88' }); f.wall('#d9d5cc', [0, 0.42], [base, 2.7], [G - 0.1, G + 0.05], [0.5, 0.1]); f.side('plaster', 0.02, [base, 2.7], [G, -0.5], 1, { tint: '#dedad2' }); f.side('plaster', W, [base, 2.7], [G, -0.5], -1, { tint: '#dedad2' }); f.wall('#cfcac0', [6.95, W], [base, 2.7], [G - 0.1, G + 0.05], [0.5, 0.1]);
    f.glazing([0.42, 6.95], [base, 2.62], G, { frame: '#1a1a1c', bars: [3.3, 3.98], doors: [[4.1, 5.25], [5.25, 6.4]], w: 0.055, head: 2.48 });
    f.print(rect('paper'), [3.5, 3.82], [1.5, 1.72], -0.117); f.print(rect('disc'), [4.45, 4.85], [1.95, 2.35], G + 0.006);
    // Inside: pale oak, a long counter on the left under menu boards, tables on the right, the lit bean ring on the back wall.
    f.room([0.1, 7.25], 2.95, [B, G], { floor: '#c9a878', ceiling: '#3a322c', back: '#dcbc80', sides: '#d4b074' }); f.counter([0.5, 3.4], base + 1.08, [-3.6, -2.9], { front: '#c69a5a', top: '#4a4446' }); f.print(rect('mural'), [5.6, 7.2], [1.0, 2.7], B + 0.02, { gain: 1.1 });
    for (const [i, n] of (['m1', 'm2', 'm3', 'm2'] as const).entries()) f.print(rect(n), [0.7 + i * 0.68, 1.26 + i * 0.68], [1.95, 2.8], -5.2, { gain: 1.7 }); f.box('veneer', [0.5, 3.5], [1.88, 2.88], [-5.3, -5.22], { tint: '#6d2a35', seg: 1 }); f.shelves([0.5, 3.4], [1.3, 1.62], -5.6, ['#f0e6d2', '#8e1f45', '#d9b27a', '#5a3420', '#b9bcc0'], { lit: true, gap: 0.12 }); f.wall('#c9a066', [0.1, 3.6], [base, 1.25], [-5.7, -5.4], [0, 0]);
    f.box('metal', [1.0, 1.85], [base + 1.08, base + 1.55], [-3.55, -3.1], { tint: '#b9bbbe', bevel: 0.02 }); f.box('glow', [2.2, 3.3], [base + 1.5, base + 1.515], [-3.5, -3.0], { tint: '#ffe0a8', gain: 2, bevel: 0 }); f.pane([2.15, 3.35], [base + 1.08, base + 1.53], -2.92); for (let i = 0; i < 7; i++) k.turned('paint', 2.3 + i * 0.15, f.h(base + 1.09), -3.2, [[0.055, 0], [0.055, 0.06], [0, 0.085]], { tint: f.pick(['#c98a3e', '#7a4424', '#e2b25a']), round: 9 });
    const cx = 5.0, cy = 1.85, z = B + 0.05; for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.2832; k.turned('glow', cx + Math.cos(t) * 0.62, f.h(cy) + Math.sin(t) * 0.62, z + 0.04, [[0, -0.022], [0.024, 0], [0, 0.022]], { tint: '#ffe2a8', gain: 3, round: 7 }); } for (const s of [-0.17, 0, 0.17]) { const arc = Array.from({ length: 11 }, (_, i): P3 => { const t = i / 10; return [cx + s + 0.1 * Math.sin(t * 6.28) + (t - 0.5) * 0.12, cy + (t - 0.5) * 0.66, z]; }); f.tube('glow', arc, 0.024, { tint: '#fff0cc', gain: 2.4, round: 6 }); } f.lamps.push({ at: [cx, f.h(cy), z + 0.35], colour: WARM, power: 1 });
    for (const [x, zz] of [[0.9, -2.3], [1.9, -2.3], [2.9, -2.3], [4.4, -3], [5.4, -3], [6.4, -3], [4.4, -5], [5.4, -5], [6.4, -5], [2, -4.4]]) f.pendant(x, 2.25, zz, 2.95, 1.0, '#231f1c'); for (const [x, zz, t] of [[4.4, -3.4, 0.2], [6.3, -3.1, 1.2], [5.0, -5.4, 0.6], [6.4, -5.1, 1.5]]) f.put('cafe-set', x, base + 0.008, zz, t, 1, true);
    f.easel(rect('blue'), 1.12, base, -0.32, 0.5, 0.92, 0.12); f.easel(rect('pink'), 6.1, base, -0.3, 0.52, 0.94, -0.1); f.solid([0.85, 1.4], [-0.6, -0.1], base + 1.2); f.solid([5.85, 6.4], [-0.6, -0.1], base + 1.2);
    // The dried garland on the left corner of the board.
    for (let i = 0; i < 9; i++) f.tube('paint', [[0.02 + f.r() * 0.05, 3.35, 0.05], [f.r() * 0.12 - 0.02, 3.1, 0.07 + f.r() * 0.03], [f.r() * 0.16 - 0.04, 2.82 + f.r() * 0.12, 0.06]], 0.011, { tint: f.pick(['#b8924e', '#a07c3e', '#8a6a34']), round: 4 });
    return f.done();
  },
};

export const C3_UP: Design = {
  name: 'C-3 upper floors', width: 7.35, line: { x: 0, z: 0 }, at: { a: uv(-14.6, 103.6), b: uv(-7.25, 103.6) }, wall: [4.2, 17.5], base: 4.2, signs: ['up-helter-skelter'],
  build(base) {
    const f = new Front(base, 191), { k } = f, W = 7.35, BLUE = '#a4b9cb', D = -0.75, mauve = '#9c7f84';
    // A grey canopy over Costa's board, and the set-back wall that carries Helter Skelter.
    f.wall('#9a9ea2', [0, W], [4.2, 4.42], [D, 0.5], [0.7, 0.4]); f.flat('plaster', [0, W], [4.4, 6.6], D - 0.12, { tint: '#9fa9b4', grime: [0.8, 0.5] }); for (const x of [0, W]) f.side('plaster', x, [4.4, 6.6], [D - 0.1, 0], x ? -1 : 1, { tint: BLUE, grime: [0.6, 0.3] }); f.level('plaster', [0, W], 6.6, [D - 0.1, 0], false, { tint: '#8f9aa5' });
    const s0 = 1.2; // the board starts at u = -13.4
    for (const [a, b, lift] of [[0, 2.4, 0], [2.4, 4.9, 0.1]] as [number, number, number][]) { k.sheet('fabric', 8, 3, (u, v) => [s0 + a + (b - a) * u, f.h((lift ? 5.28 - 0.06 * u : 5.18 + 0.1 * u) + v * (lift ? 0.9 : 1.02 - 0.1 * u)), D + 0.1], { tint: mauve, grime: [0.3, 0.2] }); for (const v of [0.03, 0.97]) for (let i = 0; i < 30; i++) { const u = (i + 0.3) / 30, y = (lift ? 5.28 - 0.06 * u : 5.18 + 0.1 * u) + v * (lift ? 0.9 : 1.02 - 0.1 * u); f.flat('paint', [s0 + a + (b - a) * u, s0 + a + (b - a) * u + 0.035], [y - 0.006, y + 0.006], D + 0.104, { tint: '#e4dcdc' }); } } f.box('paint', [s0, s0 + 4.9], [5.14, 5.3], [D - 0.05, D + 0.09], { tint: '#5c4a50', bevel: 0, seg: 1 });
    const x = (p: number) => s0 + p / 272.7 - 0.3, letters: [string, number][] = [['H', 180], ['e', 287], ['l', 385], ['t', 452], ['e', 530], ['r', 625], ['S', 828], ['k', 920], ['e', 1018], ['l', 1110], ['t', 1165], ['e', 1235], ['r', 1310]]; for (const [ch, p] of letters) k.solid([gothic(ch, x(p), f.h(p > 800 ? 6.22 : 6.27), 0.0028, 0, 0.0042)], D + 0.13, 0.06, { tint: '#ffd23a', gain: 1.5, skin: 'glow' }, { tint: '#a87a12' }); for (const p of [2.0, 3.4, 4.9]) f.lamps.push({ at: [p, f.h(5.7), D + 0.6], colour: WARM, power: 0.25 });
    // Bare brick between blue stubs, then two floors of blue fins.
    f.box('brick', [0, W], [6.6, 7.35], [-0.35, -0.12], { tint: '#9f948c', seg: 0.6, grime: [0.4, 0.3] }); for (let i = 0; i <= 5; i++) f.wall(BLUE, [Math.max(0, (W * i) / 5 - 0.09), Math.min(W, (W * i) / 5 + 0.09)], [6.6, 7.35], [-0.4, 0], [0.6, 0.3]); f.tube('metal', [[1.5, 6.62, 0.05], [5.6, 6.8, 0.02]], 0.02, { tint: '#d5d5d0' });
    const o = { n: 10, stripN: 5, wall: BLUE, fin: '#b3c5d4', deep: 0.8, glass: '#2a3338', blinds: ['#c8c2b0', '#7c8488', '#a9b2b6'], frame: '#8b979f', heavy: [5], grime: [0.45, 0.25] as Span }; f.storey([0, W], [7.35, 10.5], { ...o, sill: 0.5 }); f.storey([0, W], [10.5, 13.6], o); f.storey([0, W], [13.6, 16.3], { ...o, strip: 0, sill: 0.6 }); f.wall(BLUE, [0, W], [16.3, 17.3], [-0.3, 0.03], [0.4, 0.8]);
    for (const [a, y] of [[1.1, 7.45], [3.0, 7.45], [5.1, 7.45], [2.2, 10.6], [4.4, 10.6], [6.3, 10.6], [1.5, 13.7]]) f.ac(a, y, 0.02); f.cables(8, [0, W], [4.6, 7.4], 0.1, 0.4); f.pipe(7.2, [4.4, 17], 0, '#b9c6d0', 0.05);
    return f.done();
  },
};
