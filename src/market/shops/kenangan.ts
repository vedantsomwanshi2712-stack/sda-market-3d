/**
 * Kenangan Coffee, plot C-16: glossy black sign, open terrace under a white ceiling, two-faced pink price column, red-framed glass.
 * The inside is a guess apart from its colours.
 */
import type { Look, P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { printer, type Area } from '../print';
import { Bench, poly, sheetOf, terrace, type Outline } from './common';
import letters from './marks/kenangan.json';

export const KENANGAN_WIDTH = 5.4; const W = KENANGAN_WIDTH, BASE = 0.3, G = -1.5, N = 1024;
const AT: Record<string, Area> = { left: [0, 0, 190, 984], front: [194, 0, 190, 984], line: [390, 0, 634, 24], hang: [390, 28, 634, 384], menu: [390, 416, 400, 250], card: [794, 416, 150, 250], sticker: [390, 670, 140, 200], plate: [534, 670, 200, 70] };

/** The house heart: two lobes running down to a rounded foot. x from -0.5 to 0.5, y from 0 at the foot to 1. */
export const heart = (n = 14): [number, number][] => {
  const curve = (a: number[], b: number[], c: number[], d: number[]) => Array.from({ length: n }, (_, i): [number, number] => { const t = i / n, s = 1 - t; return [0, 1].map((k) => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]) as [number, number]; });
  const L = [...curve([0, 0.87], [-0.1, 1.04], [-0.5, 1.07], [-0.5, 0.74]), ...curve([-0.5, 0.74], [-0.5, 0.54], [-0.12, 0.46], [-0.085, 0.18]), ...curve([-0.085, 0.18], [-0.06, -0.06], [0.06, -0.06], [0.085, 0.18])];
  return [...L, ...L.slice(0, 2 * n).reverse().map(([x, y]): [number, number] => [-x, y])].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
};
/** Lowest and highest point of a closed outline at x. */
const span = (p: [number, number][], x: number): [number, number] => { const ys: number[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[0] <= x) !== (b[0] <= x)) ys.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); }); return [Math.min(...ys), Math.max(...ys)]; };
/** Upright stripes that fill the heart, `inset` in from its edge. */
export const heartStripes = (stripes: number, inset: number, duty = 0.55): [number, number][][] => { const p = heart().map(([x, y]): [number, number] => [x * (1 - 2 * inset), 0.55 + (y - 0.55) * (1 - 1.5 * inset)]), R = 0.5 - inset; return Array.from({ length: stripes }, (_, i) => { const w = (2 * R) / stripes, a = -R + w * (i + (1 - duty) / 2), b = a + w * duty, m = [0, 0.33, 0.67, 1].map((t) => Math.max(-R + 0.004, Math.min(R - 0.004, a + (b - a) * t))), q = m.map((x) => span(p, x)); return [...m.map((x, j): [number, number] => [x, q[j][0]]), ...m.map((x, j): [number, number] => [x, q[j][1]]).reverse()]; }); };

export function paintKenangan(c: CanvasRenderingContext2D) {
  const { area, fit, wear, r } = printer(c, AT);
  const path = (p: [number, number][], x: number, y: number, w: number, h: number) => { c.beginPath(); p.forEach(([u, v], i) => (i ? c.lineTo(x + u * w, y - v * h) : c.moveTo(x + u * w, y - v * h))); c.closePath(); };
  const mark = (x: number, y: number, w: number, h: number, line: string, back = '') => { if (back) { path(heart(), x, y, w, h); c.fillStyle = back; c.fill(); } c.fillStyle = line; for (const s of heartStripes(7, 0.1)) { path(s, x, y, w, h); c.fill(); } path(heart(), x, y, w, h); c.strokeStyle = line; c.lineWidth = w * 0.05; c.stroke(); };
  /** The lettering itself, from the traced sign. */
  const word = (x0: number, y0: number, w: number, colour: string) => { const k = w / 2.67; c.fillStyle = colour; for (const loops of (letters as Outline).filter((s) => Math.min(...s[0].filter((_, i) => !(i % 2))) < 3250)) { c.beginPath(); for (const l of loops) { for (let i = 0; i < l.length; i += 2) { const X = x0 + (l[i] / 1000 - 0.6) * k, Y = y0 - (l[i + 1] / 1000 - 3.85) * k; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); } c.fill('evenodd'); } };
  const arc = (x: number, y: number, R: number, size: number, colour: string) => { c.fillStyle = colour; c.font = `700 ${size}px "SdaSans"`; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'COFFEE'].forEach((ch, i) => { const a = (2.5 - i) * (size * 0.95) / R; c.save(); c.translate(x + Math.sin(-a) * R, y + Math.cos(a) * R); c.rotate(a); c.fillText(ch, 0, 0); c.restore(); }); };
  const pink = (w: number, h: number) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e6128c'); g.addColorStop(1, '#d30a7c'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  const cup = (x: number, y: number, s: number) => { c.fillStyle = '#3a1a10'; c.beginPath(); c.moveTo(x - s * 0.42, y - s); c.lineTo(x + s * 0.42, y - s); c.lineTo(x + s * 0.3, y); c.lineTo(x - s * 0.3, y); c.fill(); const g = c.createLinearGradient(0, y - s * 0.95, 0, y); g.addColorStop(0, '#f6e6cf'); g.addColorStop(0.35, '#c98d55'); g.addColorStop(1, '#5d2f18'); c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.38, y - s * 0.94); c.lineTo(x + s * 0.38, y - s * 0.94); c.lineTo(x + s * 0.27, y - s * 0.04); c.lineTo(x - s * 0.27, y - s * 0.04); c.fill(); c.fillStyle = '#fbf3e4'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * s * 0.75, y - s * (1.02 + r() * 0.2), s * (0.12 + r() * 0.09), 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - s * 0.24, y - s * 0.85, s * 0.07, s * 0.7); };
  const bun = (x: number, y: number, s: number) => { c.fillStyle = '#b86a26'; c.beginPath(); c.ellipse(x, y, s, s * 0.55, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5c8a34'; c.fillRect(x - s, y, s * 2, s * 0.14); c.fillStyle = '#7a3a1c'; c.fillRect(x - s * 0.95, y + s * 0.14, s * 1.9, s * 0.2); c.fillStyle = '#d08838'; c.beginPath(); c.ellipse(x, y + s * 0.34, s * 0.95, s * 0.3, 0, 0, Math.PI); c.fill(); };
  const price = (x0: number, y0: number, x1: number, y1: number) => { const w = x1 - x0; fit('₹', x0, y0 + (y1 - y0) * 0.1, x0 + w * 0.2, y0 + (y1 - y0) * 0.62, '#fff', { font: 'rounded' }); fit('99', x0 + w * 0.24, y0, x1, y1, '#fff', { font: 'tall', weight: 900, bold: 0.03 }); };
  area('left', '#dd0f86', 1, (w, h) => {
    pink(w, h); mark(w / 2, 96, 40, 62, '#fff'); word(28, 132, 134, '#fff'); arc(w / 2, 96, 56, 15, '#fff'); fit('Handpicked & Curated for India', 18, 188, 172, 200, '#fff'); c.fillStyle = '#dcd23a'; c.fillRect(18, 208, 154, 16);
    fit('Mouth-watering', 22, 256, 168, 280, '#fff', { font: 'tall' }); fit('Brews', 26, 290, 164, 338, '#fff', { font: 'tall', bold: 0.02 }); fit('& Bites', 20, 348, 170, 396, '#fff', { font: 'tall', bold: 0.02 }); fit('Starting at Just', 30, 452, 146, 468, '#fff', { font: 'tall' }); price(18, 480, 172, 578); cup(66, 860, 150); bun(130, 880, 50); fit('T&C apply', 60, 950, 130, 962, '#fff');
  });
  area('front', '#dd0f86', 1, (w, h) => {
    pink(w, h); mark(w / 2, 66, 28, 42, '#fff'); word(44, 92, 102, '#fff'); arc(w / 2, 66, 42, 11, '#fff'); c.fillStyle = '#f4f4ee'; c.fillRect(16, 122, 158, 22); fit('Indonesia\'s Largest F&B Unicorn', 22, 127, 168, 139, '#2f8a3a');
    fit('Love', 34, 172, 156, 222, '#fff', { font: 'tall', bold: 0.02 }); fit('At', 80, 234, 110, 254, '#fff', { font: 'tall' }); c.fillStyle = '#fff'; c.fillRect(34, 243, 34, 2); c.fillRect(122, 243, 34, 2); fit('First', 38, 264, 152, 310, '#fff', { font: 'tall', bold: 0.02 }); fit('Bite!', 36, 322, 154, 370, '#fff', { font: 'tall', bold: 0.02 });
    fit('Starting at Just', 28, 436, 146, 452, '#fff', { font: 'tall' }); price(18, 464, 172, 566); bun(80, 780, 74); cup(136, 930, 110); c.fillStyle = '#f7d21e'; c.beginPath(); c.arc(140, 716, 36, 0, 7); c.fill(); fit('FRESH', 112, 706, 168, 728, '#2a2a2a', { font: 'rounded' }); fit('T&C apply', 60, 950, 130, 962, '#fff');
  });
  area('line', '#2b2b33', 1, (w, h) => fit('Indonesia | Malaysia | Singapore | Philippines | India | Australia', 2, 2, w - 2, h - 1, '#a3a3a8', { font: 'rounded' }));
  area('hang', '#24262c', 1, (w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#34373f'); g.addColorStop(1, '#1d1f25'); c.fillStyle = g; c.fillRect(0, 0, w, h); path(heart(), w / 2, 142, 78, 112); c.fillStyle = '#f02f4e'; c.fill(); c.fillStyle = '#ffe6ee'; for (const s of heartStripes(8, 0.11)) { path(s, w / 2, 142, 78, 112); c.fill(); } word(36, 236, 562, '#fbfbfd'); arc(w / 2, 122, 200, 47, '#fbfbfd'); });
  area('menu', '#2a1418', 1, (w, h) => { for (let i = 0; i < 4; i++) { const x = 6 + i * 98; c.fillStyle = i % 2 ? '#f4ead8' : '#d61f3c'; c.fillRect(x, 6, 92, h - 12); c.fillStyle = i % 2 ? '#d61f3c' : '#f4ead8'; c.fillRect(x + 8, 16, 60, 9); for (let j = 0; j < 12; j++) { c.globalAlpha = 0.75; c.fillRect(x + 8, 36 + j * 17, 34 + r() * 26, 5); c.fillRect(x + 74, 36 + j * 17, 12, 5); } c.globalAlpha = 1; } });
  area('card', '#f7efe2', 1, (w) => { mark(w / 2, 60, 30, 44, '#d61f3c'); fit('Kopi', 34, 74, 116, 104, '#d61f3c', { font: 'tall' }); cup(w / 2, 226, 92); });
  area('sticker', '#e9b98a', 1, (w, h) => mark(w / 2, h - 12, w - 24, h - 24, '#d8923e', '#f1cfa0'));
  area('plate', '#efe8dc', 1, (w, h) => { word(12, 48, w - 24, '#d61f3c'); wear(w, h, 0.1); });
}

function build(base: number): Shop {
  const b = new Bench(base, 41, sheetOf(N, AT)), { k } = b, RED = '#c3142c', GLOSS: Look = { tint: '#17171c', bevel: 0.006, seg: 1.2 };
  // ---------- dark granite terrace, two steps up ----------
  b.level('marble', 0, W, G - 0.05, 0.86, base, { tint: '#8d8782', seg: 0.45 }); b.box('stone', 0, W, base - 0.05, base + 0.002, 0.82, 0.9, { tint: '#6f6c6a', bevel: 0.01 }); b.box('stone', 0, W, 0.15, base - 0.05, 0.6, 0.87, { tint: '#55524f', skip: 'y-y+z-' });
  b.flight(0, W, 0.87, base, 2, 0.32, 'stone', { tint: '#6f6c6a' });
  // ---------- the sign: five glossy panels, a black underside ----------
  const S = 0.87, Y0 = 3.2, Y1 = 4.5; b.box('metal', -0.3, 5.2, Y0 + 0.01, Y1 - 0.01, 0.02, S - 0.02, { tint: '#0c0c0f', bevel: 0.004, seg: 1.2 });
  const cuts = [-0.3, 0.57, 1.72, 2.88, 4.04, 5.2]; for (let i = 0; i < 5; i++) b.box('paint', cuts[i] + 0.003, cuts[i + 1] - 0.003, Y0, Y1, S - 0.03, S, { ...GLOSS, tint: '#2b2b33' });
  for (let i = 0; i < 5; i++) b.box('metal', cuts[i] + 0.003, cuts[i + 1] - 0.003, Y0 - 0.02, Y0, -0.02, S, { ...GLOSS, tint: '#141417' });
  b.raised(letters as Outline, S + 0.03, 0.06, { skin: 'glow', tint: '#f4f8ff', gain: 1.5 }, { tint: '#2f63b4' }, (x, y) => [x, y + 0.02]); b.print('line', 0.62, 4.98, 3.49, 3.655, S + 0.002);
  for (const x of [1, 2.2, 3.4, 4.5]) b.lamp(x, 4.0, S + 0.3, 0.16, [0.6, 0.78, 1]);
  const H = (p: [number, number][], grow = 1) => poly(p.map(([x, y]) => [0.225 + x * 0.56 * grow, 3.5 + y * 0.92])); b.solids([H(heart())], S + 0.02, 0.09, { tint: '#f2355c' }, { tint: '#d01c40' }); b.solids(heartStripes(9, 0.09, 0.98).map((s) => H(s)), S + 0.111, 0.002, { tint: '#c04682' }); b.solids(heartStripes(9, 0.09, 0.6).map((s) => H(s)), S + 0.113, 0.004, { skin: 'glow', tint: '#ffe4f2', gain: 1.15 });
  b.lamp(0.2, 3.95, S + 0.35, 0.12, [1, 0.35, 0.5]);
  // ---------- white terrace ceiling with small round lights ----------
  b.level('plaster', 0, W, G, 0.02, 3.12, { tint: '#e9e6df', under: true }); b.box('plaster', 0, W, 3.1, 3.2, -0.04, 0.02, { tint: '#e2dfd7' }); for (const z of [-0.5, -1.0]) b.box('plaster', 0, W, 3.105, 3.12, z - 0.012, z + 0.012, { tint: '#cfccc4', bevel: 0 });
  for (const x of [0.7, 1.6, 3.2, 4.2, 4.95]) b.downlight(x, 3.12, x % 1 > 0.4 ? -0.75 : -0.35, 1.1, [1, 0.88, 0.7]);
  // ---------- the price column ----------
  const [a, c, z0, z1] = [2.0, 2.56, -0.5, 0.06]; b.box('metal', a, c, base, 3.18, z0, z1, { tint: '#101013', bevel: 0.006, seg: 1 });
  k.move(a - 0.004, 0, 0, () => k.sheet('print', 1, 3, (u, v): P3 => [0, b.h(0.42 + 2.72 * v), z0 + 0.03 + (z1 - z0 - 0.06) * u], { flip: true, gain: 1.5, uv: (u, v) => { const q = sheetOf(N, AT)('left'); return [q[0] + q[2] * u, q[1] + q[3] * v]; } }));
  b.print('front', a + 0.03, c - 0.03, 0.42, 3.14, z1 + 0.003, { gain: 1.5 }); b.lamp(a - 0.35, 1.9, -0.2, 0.3, [1, 0.25, 0.6]); b.lamp(2.28, 1.9, 0.42, 0.3, [1, 0.25, 0.6]);
  // ---------- cream piers at the ends ----------
  b.wall('#d9d2c2', 4.98, W, base, 3.2, -0.4, 0.05, [0.7, 0.2]); b.wall('#2a2523', 0, 0.12, base, 3.2, G, 0.05, [0.5, 0.2]); b.wall('#d9d2c2', W - 0.1, W, base, 3.2, G, -0.4, [0.5, 0.2]);
  // ---------- red-framed glass and the way in ----------
  const red = { tint: RED, w: 0.09, deep: 0.12 }; b.glazing(0.12, 1.75, base, 2.95, G, { ...red, cols: [0.95], w: 0.07 }); b.box('metal', 1.75, 1.98, base, 2.95, G - 0.1, G + 0.1, { tint: '#161416' }); b.glazing(3.05, 5.3, base, 2.95, G, { ...red, cols: [4.2] }); b.box('metal', 1.98, 3.05, 2.55, 2.95, G - 0.05, G + 0.05, { tint: '#161416' });
  b.box('plaster', 0, W, 2.95, 3.14, G - 0.08, G + 0.05, { tint: '#2a1d1b' }); b.glazing(1.98, 2.52, base, 2.55, G, { tint: '#1d1b1c', w: 0.045 }); b.handle(2.44, 0.95, 1.9, G + 0.09); b.print('plate', 1.77, 1.96, 1.62, 1.69, G + 0.104);
  for (const [x, y] of [[0.55, 1.35], [1.35, 1.35], [3.6, 1.4], [4.75, 1.4]]) { const p = heart(); b.solids([poly(p.map(([u, v]) => [x + u * 0.34, y + v * 0.5]))], G + 0.012, 0.001, { tint: '#e9bd86' }); b.solids(heartStripes(7, 0.08, 0.45).map((s) => poly(s.map(([u, v]) => [x + u * 0.34, y + v * 0.5]))), G + 0.0135, 0.001, { tint: '#c9822e' }); }
  // ---------- inside: warm, red and cream ----------
  const B = -6.2; b.room(0.1, W - 0.1, base, 3.05, B, G - 0.04, { wall: '#7d1f26', side: '#c9b496', floor: '#b8a48c', ceil: '#40322b' });
  b.box('veneer', 0.6, 4.3, base, 1.38, -4.9, -4.25, { tint: '#a9774a', seg: 0.6 }); b.box('stone', 0.55, 4.35, 1.38, 1.43, -4.95, -4.2, { tint: '#e8e2d8' }); b.print('menu', 0.9, 3.9, 2.0, 2.8, B + 0.06, { gain: 1.3 }); b.shelves(4.3, 5.2, 1.1, 2.6, B + 0.02, 4, ['#d61f3c', '#f4ead8', '#7a4a2a', '#e8b04a']); b.shelves(0.8, 2.2, 1.43, 1.85, -4.8, 1, ['#d6d2ca', '#2a2a2b', '#8a5a34', '#c9c9c6'], { deep: 0.4, wide: [0.14, 0.3] });
  k.turned('glow', 1.35, b.h(2.72), -3.3, [[0.0, 0], [0.34, 0], [0.34, 0.05]], { tint: '#ffe8c4', gain: 2.2, round: 30 }); k.turned('glow', 3.9, b.h(2.72), -3.4, [[0.0, 0], [0.34, 0], [0.34, 0.05]], { tint: '#ffe8c4', gain: 2.2, round: 30 }); b.lamp(1.35, 2.6, -3.3, 1.3); b.lamp(3.9, 2.6, -3.4, 1.3); for (const x of [1.2, 2.4, 3.6]) b.downlight(x, 3.05, -5.2, 0.7);
  b.tubeLight(0.4, 2.0, 2.98, -2.4, 0.5, [1, 0.8, 0.56], 0.03); b.tubeLight(3.2, 5.0, 2.98, -2.4, 0.5, [1, 0.8, 0.56], 0.03);
  for (const [x, z] of [[1.0, -2.6], [3.9, -2.6]]) { b.table(x, base, z, 0.32, '#8a5a36'); b.chair(x - 0.55, base, z, 1.4, '#231d1a', '#8f1f28'); b.chair(x + 0.55, base, z, -1.4, '#231d1a', '#8f1f28'); }
  // ---------- terrace: black wicker chairs and round tables, and two palms by the column ----------
  for (const [x, z, t] of [[1.0, -0.62, 0.2], [3.45, -0.6, -0.1], [4.35, -0.85, 0.5]]) { b.table(x, base, z, 0.3, '#3a2c24'); b.chair(x - 0.52, base, z + 0.05, 1.5 + t, '#1a1918'); b.chair(x + 0.52, base, z - 0.05, -1.5 + t, '#1a1918'); }
  for (const [x, z, s] of [[1.72, 0.42, 0.85], [2.88, 0.45, 0.95], [5.05, 0.5, 0.8]]) { k.turned('plaster', x, b.h(base), z, [[0.12, 0], [0.17, 0.3], [0.18, 0.33], [0.16, 0.33], [0, 0.3]], { tint: '#b04a34', round: 18, grime: [0.6, 0.1] }); b.put('palm-small', x, base + 0.28, z, x * 3, s * 0.6); b.solid(x - 0.18, x + 0.18, z - 0.18, z + 0.18, base + 0.6); }
  // ---------- black tin canopy over the sign ----------
  const ribs = 60; for (const [side, dy] of [[true, 0], [false, -0.006]] as const) k.sheet('paint', ribs * 2, 2, (u, v): P3 => [-0.35 + 5.75 * u, b.h(5.02 - 0.42 * v + dy) + 0.014 * Math.sin(u * ribs * Math.PI), 0.0 + 1.35 * v], { tint: '#1d1d20', flip: side, grime: [0.5, 0.7] });
  for (const x of [0.4, 2.7, 5.0]) { b.k.tube('metal', [[x, b.h(4.53), S], [x, b.h(4.66), 1.24]], 0.014, { tint: '#2b2826' }); b.k.tube('metal', [[x, b.h(4.95), 0.05], [x, b.h(4.58), 1.32]], 0.014, { tint: '#2b2826' }); }
  b.wall('#8c8577', 0, W, 4.4, 4.62, -0.2, 0.0, [0.8, 0.8]); b.cables(-0.2, W, 4.7, 0.05, 4);
  return b.done();
}
export const KENANGAN: Design = {
  name: 'Kenangan Coffee', width: W, line: { x: 0, z: 0.85 }, wall: [0, 4.6], base: BASE, sheet: N, paint: paintKenangan, build,
  floors: terrace(0, W, -0.1, 0.87, BASE, 2, 0.32),
};
