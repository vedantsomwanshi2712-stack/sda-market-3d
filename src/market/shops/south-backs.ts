/** The outer sides of blocks C17, C and E, which could not be seen from the walkable side. Everything here is a guess. */
import type { Look, P3 } from '../kit';
import type { Design, Shop } from '../shop';
import { Bench, line } from './common';

/** A panelled steel or wood door in its frame, with a step, a shade and a bulkhead light. 1 m wide. */
function backDoor(b: Bench, x: number, tint: string) {
  const L: Look = { tint, bevel: 0.008, seg: 0.6, grime: [0.7, 0.2] }, frame: Look = { tint: '#8b8579', bevel: 0.006, seg: 0.8, grime: [0.7, 0.3] }; b.box('concrete', x - 0.2, x + 1.2, 0, 0.12, 0, 0.42, { tint: '#8f8a80', grime: [0.8, 0.4] });
  for (const [a, c] of [[x - 0.08, x], [x + 1, x + 1.08]]) b.box('paint', a, c, 0.12, 2.3, -0.02, 0.07, frame); b.box('paint', x - 0.08, x + 1.08, 2.22, 2.3, -0.02, 0.07, frame); b.box('paint', x, x + 1, 0.13, 2.22, -0.02, 0.012, { ...L, tint });
  for (const [y0, y1] of [[0.13, 0.32], [1.06, 1.2], [2.1, 2.22]]) b.box('paint', x, x + 1, y0, y1, 0.01, 0.034, L); for (const a of [x, x + 0.45, x + 0.88]) b.box('paint', a, a + 0.12, 0.13, 2.22, 0.01, 0.034, L); b.box('metal', x + 0.8, x + 0.98, 1.09, 1.12, 0.034, 0.06, { tint: '#b9b6ae' }); b.box('metal', x + 0.86, x + 0.93, 1.0, 1.09, 0.034, 0.055, { tint: '#8a7a4a' });
  b.wall('#c9c3b6', x - 0.25, x + 1.25, 2.5, 2.58, 0, 0.6, [0.8, 0.7], { seg: 1 }); b.box('paint', x + 0.44, x + 0.56, 2.34, 2.46, 0, 0.09, { tint: '#d9d5c8' });
}
/** A plain back wall: rows of windows with shades, ledges, AC units, pipes and wires. */
const back = (name: string, seed: number, a: [number, number], c: [number, number], H: number, tint: string, trim: string, step: number): Design => {
  const W = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) * 100) / 100;
  return { name, width: W, at: line(a[0], a[1], c[0], c[1]), line: { x: 0, z: 0 }, wall: [0, H], build: (base): Shop => {
    const b = new Bench(base, seed), { k } = b, L: Look = { seg: 1.3 }, n = Math.max(2, Math.round(W / step)), w = W / n; b.wall(tint, 0, W, 0, H, -0.3, 0, [0.55, 0.35], L); b.wall(trim, -0.03, W + 0.03, H, H + 0.85, -0.25, 0.1, [0.5, 0.9], L);
    for (let y = 3.3, f = 0; y < H - 1; y += 3.25, f++) { b.wall(trim, 0, W, y, y + 0.16, 0, 0.14, [0.8, 0.7], L); for (let i = 0; i < n; i++) { const x = i * w + (w - 1.35) / 2, q = y + 1.05; if (b.r() < 0.12) continue; k.sheet('paint', 1, 1, (u, v): P3 => [x + 1.35 * u, b.h(q + 1.25 * v), 0.006], { tint: b.pick(['#1f262a', '#2b3032', '#5a5648', '#8d8878']) }); b.glazing(x, x + 1.35, q, q + 1.25, 0.03, { tint: '#9a9890', cols: [x + 0.675], w: 0.04 }); b.wall(trim, x - 0.12, x + 1.47, q + 1.32, q + 1.4, 0, 0.42, [0.8, 0.7], L); if (b.r() < 0.3) b.put('aircon', x + 0.6, y + 0.18, 0.42, (b.r() - 0.5) * 0.1); } }
    for (let i = 0; i < n; i++) { const x = i * w + (w - 1.9) / 2, t = b.r(); if (t < 0.45) { b.shutter(x, x + 1.9, 0.08, 2.75, 0.02, b.pick(['#8f8a80', '#7a6a5c', '#5f7a78', '#9a9a94']), [0.8, 0.4]); } else if (t < 0.7) { backDoor(b, x + 0.4, b.pick(['#5a4334', '#465254', '#66352f'])); } else { k.sheet('paint', 1, 1, (u, v): P3 => [x + 0.3 + 1.2 * u, b.h(1.4 + 1.1 * v), 0.006], { tint: '#22282b' }); b.glazing(x + 0.3, x + 1.5, 1.4, 2.5, 0.03, { tint: '#8a8a84', cols: [x + 0.9] }); for (let j = 1; j < 8; j++) k.tube('paint', [[x + 0.3 + j * 0.15, b.h(1.4), 0.07], [x + 0.3 + j * 0.15, b.h(2.5), 0.07]], 0.007, { tint: '#3a3632', round: 4 }); } }
    b.box('stone', 0, W, 0, 0.35, 0, 0.05, { tint: '#b5b0a6', gain: 1.6, seg: 1.3, grime: [0.8, 0.4] }); for (let x = 0.4; x < W; x += w * 2) b.pipe(x, 0, H, 0.09, 0.05, '#a5a29a'); b.cables(0, W, 3.1, 0.1, 5); return b.done(); } };
};
export const C17_S = back('C-17, south side', 161, [6.4, 61.2], [21, 61.2], 12.3, '#e8dfca', '#c23a56', 2.9);
export const C17_E = back('C-17, east side', 162, [21, 61.2], [21, 69.4], 12.3, '#e8dfca', '#d9d2c2', 2.7);
export const C_E = back('Block C, east side', 163, [21, 69.4], [21, 89.1], 14.4, '#e6e1d6', '#cfc9bc', 2.8);
export const E_E = back('Block E, east side', 164, [34.6, 89.2], [34.6, 118.9], 13, '#e9e4d8', '#c9b9ae', 3.0);
export const E_S = back('Block E, south side', 165, [20.2, 89.2], [34.6, 89.2], 13, '#e3dccf', '#cfc4b8', 2.9);
