/** Plot C-9: Punjab National Bank behind its maroon columns, and the plain white floors above. The sign is measured; shutters, door and windows are judged by eye. */
import { COOL, Front, uv, type Span } from '../front';
import { area, printer, type Area } from '../print';
import type { Design } from '../shop';

const P_AT = { sign: [0, 0, 1024, 344], side: [0, 360, 128, 340], poster: [140, 360, 200, 290], atm: [350, 360, 260, 90], hours: [350, 460, 180, 240] } satisfies Record<string, Area>;
export const PNB: Design = {
  name: 'Punjab National Bank', width: 7.4, line: { x: 0, z: 0 }, wall: [0, 5.2], sheet: 1024,
  paint(c) {
    const { area: a, fit, box, wear, lines, ring } = printer(c, P_AT), gold = '#f9c23a', red = '#8c1033';
    a('sign', red, 1024 / 3.2, (w, h) => { const y = (v: number) => 4.42 - v; box(0, y(3.55), w, h, '#f9b233'); ring(1.7, y(4.27), 0.085, 0.022, gold); c.fillStyle = gold; c.beginPath(); c.arc(1.7, y(4.27), 0.04, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.save(); c.translate(1.7, y(4.27)); c.rotate((i * Math.PI) / 6); c.fillRect(-0.008, -0.115, 0.016, 0.03); c.restore(); }
      fit('पंजाब नैशनल बैंक', 0.6, y(4.13), 2.75, y(3.94), gold, { font: 'hindi' }); fit('punjab national bank', 0.6, y(3.9), 2.75, y(3.68), gold, { font: 'rounded' }); fit('...the name you can BANK upon!', 1.2, y(3.51), 2.4, y(3.41), '#7a1230', { weight: 700, italic: true }); wear(w, h, 0.12, 40); });
    a('side', '#e6ded8', 1, (w, h) => wear(w, h, 0.25, 20)); a('poster', '#fbf5ea', 1, (w, h) => { box(0, 0, w, 60, red); fit('pnb', 60, 14, 140, 48, gold, { font: 'rounded' }); box(24, 80, w - 24, 190, '#e9c98a'); lines(24, 208, 150, 4, 15, '#7a6a5a'); box(0, h - 18, w, h, '#f9b233'); }); a('atm', red, 1, () => { fit('ATM', 80, 18, 180, 72, '#ffffff', { bold: 0.05 }); }); a('hours', '#f4f4f0', 1, () => lines(14, 18, 150, 14, 15, '#77736c'));
  },
  build(base) {
    const f = new Front(base, 127), rect = (n: keyof typeof P_AT) => area(1024, P_AT[n]), W = 7.4, G = -1.6, M = '#7f3038', S = '#75343b';
    // Fascia of dark glazed tiles, some a little lighter, with the box sign on it.
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) f.box('paint', [0.36 + i * 0.47, 0.36 + (i + 1) * 0.47 - 0.008], [3.2 + j * 0.34, 3.2 + (j + 1) * 0.34 - 0.008], [-0.18, 0.02], { tint: f.pick(['#39454f', '#33404a', '#414e58', '#2d3840']), bevel: 0.003, seg: 0.6, grime: [0.2, 0.5], skip: 'z-' }); f.box('paint', [0.3, W], [3.18, 4.24], [-0.2, 0.0], { tint: '#1c2226', seg: 0.8 });
    f.box('paint', [3.3, 6.5], [3.35, 4.42], [0.02, 0.42], { tint: '#e4e3e4', bevel: 0.01, seg: 0.6, grime: [0.6, 0.5] }); f.print(rect('sign'), [3.31, 6.49], [3.36, 4.41], 0.423);
    f.box('plaster', [0, W], [3.02, 3.2], [-0.9, 0.04], { tint: '#dddedf', seg: 0.5, grime: [0.6, 0.2] }); f.level('plaster', [0, W], 3.05, [G, -0.1], false, { tint: '#e5e5e7' }); for (const x of [1.4, 3.6, 5.9]) f.down(x, 3.04, -0.9, 1.8, COOL, 0.08);
    for (const x of [0.5, 2.55, 4.95, 7.2]) { f.column([x - 0.17, x + 0.17], [base, 3.05], [-0.42, -0.06], M, { grime: [0.5, 0.15] }); f.solid([x - 0.17, x + 0.17], [-0.42, -0.06], 3); }
    // The back of the walkway: maroon piers, two shut shutters, a glass door.
    f.level('stone', [0, W], base + 0.004, [G, -0.2], true, { tint: '#dbdadb' }); f.flat('plaster', [0, W], [base, 3.05], G - 0.12, { tint: M }); for (const [a, b] of [[0, 0.42], [2.28, 2.6], [4.5, 4.86], [6.9, W]] as Span[]) f.wall(M, [a, b], [base, 3.05], [G - 0.12, G + 0.14], [0.6, 0.1]); f.wall(M, [0, W], [2.72, 3.05], [G - 0.12, G + 0.16], [0.1, 0.1]);
    f.shutter([0.42, 2.28], [base + 0.02, 2.5], G, S, { rail: M }); f.shutter([2.6, 4.5], [base + 0.02, 2.5], G, S, { rail: M }); f.glazing([4.86, 6.9], [base, 2.72], G, { frame: '#b9babc', bars: [6.0], doors: [[4.95, 5.9]] }); f.room([4.86, 6.9], 2.9, [-4, G], { floor: '#d9d4c8', ceiling: '#eeece4', back: '#e6e0d0', sides: '#e0d8c4' }); for (const z of [-2.4, -3.4]) { f.box('glow', [5.4, 6.4], [2.86, 2.88], [z - 0.05, z + 0.05], { tint: '#f2f7ff', gain: 2.4, bevel: 0 }); f.lamps.push({ at: [5.9, f.h(2.8), z], colour: COOL, power: 1.6 }); } f.counter([5.1, 6.7], base + 1.1, [-3.7, -3.2], { front: '#8a5a3a' });
    f.print(rect('poster'), [6.15, 6.75], [1.4, 2.25], G + 0.012); f.print(rect('atm'), [5.0, 5.85], [2.76, 3.02], G + 0.163, { gain: 1.4 }); f.print(rect('hours'), [6.98, 7.25], [1.7, 2.06], G + 0.143); f.side('plaster', W, [base, 3.05], [G, -0.4], -1, { tint: '#e8e8ea' }); f.side('plaster', 0, [base, 3.05], [G, -0.4], 1, { tint: '#8a8d90' });
    // The ladder left leaning on the first pier.
    for (const x of [0.68, 1.0]) f.tube('metal', [[x, base, 0.35], [x - 0.06, 3.3, 0.06]], 0.02, { tint: '#8d8f92' }); for (let i = 1; i < 10; i++) { const t = i / 10; f.tube('metal', [[0.68 - 0.06 * t, base + (3.3 - base) * t, 0.35 - 0.29 * t], [1.0 - 0.06 * t, base + (3.3 - base) * t, 0.35 - 0.29 * t]], 0.012, { tint: '#8d8f92' }); } f.solid([0.6, 1.05], [0.1, 0.4], 2);
    // Railing at the far end.
    for (const y of [0.45, 0.72, 0.98]) f.tube('metal', [[7.35, base + y, -0.1], [7.35, base + y, -1.5]], 0.02, { tint: '#b9babc' }); for (const z of [-0.1, -0.8, -1.5]) f.tube('metal', [[7.35, base, z], [7.35, base + 0.98, z]], 0.02, { tint: '#b9babc' });
    f.wall('#d9d7d1', [0, W], [4.24, 4.4], [-0.7, 0.02], [0.8, 0.6]); f.wall('#d9d7d1', [0, W], [5.0, 5.2], [-0.8, 0.05], [0.9, 0.5]); f.flat('plaster', [0, W], [4.4, 5.05], -0.7, { tint: '#b9b6ae' }); for (let i = 0; i < 4; i++) { f.box('paint', [0.4 + i * 1.8, 1.7 + i * 1.8], [4.5, 4.94], [-0.68, -0.64], { tint: '#8f8c85' }); f.flat('paint', [0.45 + i * 1.8, 1.65 + i * 1.8], [4.54, 4.9], -0.636, { tint: '#2a2f32' }); } for (const x of [0, 3.6, W - 0.2]) f.wall('#d9d7d1', [x, x + 0.2], [4.4, 5.05], [-0.7, 0.0], [0.7, 0.5]); f.ac(2.6, 4.4, -0.3, { bracket: false }); f.cables(5, [0, 7.4], [4.3, 5], 0.15, 0.25);
    return f.done();
  },
};

export const C9_UP: Design = {
  name: 'C-9 upper floors', width: 8.1, line: { x: 0, z: 0 }, at: { a: uv(26.9, 127.4), b: uv(35.0, 127.4) }, wall: [5.2, 14.5], base: 5.2,
  build(base) {
    const f = new Front(base, 131), W = 8.1, wall = '#f3f2ee', o = { n: 10, stripN: 5, wall, fin: '#efeeea', deep: 0.7, frame: '#e6e4de', glass: '#23282a', blinds: ['#c9c2ae', '#6b7072', '#a8a08c'], heavy: [5], grime: [0.4, 0.2] as Span };
    f.storey([0.15, W], [5.2, 8.5], { ...o, sill: 0.7, strip: 0.6 }); f.storey([0.15, W], [8.5, 11.75], { ...o, sill: 0.65, strip: 0.6 }); for (const x of [0, W - 0.15]) f.wall(wall, [x, x + 0.2], [5.2, 13.3], [-0.95, 0.04], [0.7, 0.7]); f.wall(wall, [0, W], [11.75, 12.0], [-0.9, 0.05], [0.9, 0.5]); f.wall('#e9e7e1', [0, W], [12.0, 13.35], [-0.3, 0], [0.3, 0.7]);
    f.ac(1.4, 5.35, 0.02); f.ac(4.9, 5.35, 0.02); f.ac(6.6, 8.6, 0.02); f.pipe(7.7, [5.2, 13.2], 0.05, '#c9c6bd', 0.05); f.cables(5, [0, W], [5.2, 5.6], 0.1, 0.2);
    return f.done();
  },
};
