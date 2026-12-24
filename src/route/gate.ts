/**
 * The IIT Delhi main gate: tall pylon, long beam, guard room, blue leaves and the small gate for walkers.
 * a runs along the beam towards the guard room, `out` is metres towards the road. Sizes are good to about 0.2 m.
 */
import type { GateDef } from '../core/layout';
import type { Finish, Mason, P3, Skin } from './mason';

const CREAM = '#eee0d9', BLUE = '#2d6690', DARK = '#20242a', STEEL = '#8d9294';

export function gate(m: Mason, def: GateDef) {
  m.frame(def.at[0], def.at[1], def.heading, () => {
    const box = (s: Skin, a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, o: Finish = {}) => m.box(s, a0, a1, y0, y1, -o1, -o0, o);
    const wall: Finish = { tint: CREAM, bevel: 0.018, grime: [0.5, 0.12], wear: 0.05 }, P = (a: number, y: number, out: number): P3 => [a, y, -out];

    // ---------- pylon: the top slopes down towards the campus ----------
    const [w, d, h] = def.pylon, x = w / 2, f = 0.5, b = f - d, fall = 0.85, e = 0.02;
    m.solid(-x, x, -0.2, h, -f, -b);
    for (let k = 0; k < 5; k++) { // in lifts, so dirt can fade with height
      const y0 = -0.2 + ((h - fall + 0.2) * k) / 5, y1 = -0.2 + ((h - fall + 0.2) * (k + 1)) / 5, g: [number, number] = k ? [0.1, k === 4 ? 0.35 : 0.1] : [0.65, 0.1];
      for (const [q, n] of [[[P(-x + e, y0, f), P(x - e, y0, f), P(x - e, y1, f), P(-x + e, y1, f)], [0, 0, -1]], [[P(-x + e, y0, b), P(x - e, y0, b), P(x - e, y1, b), P(-x + e, y1, b)], [0, 0, 1]], [[P(x, y0, b + e), P(x, y0, f - e), P(x, y1, f - e), P(x, y1, b + e)], [1, 0, 0]], [[P(-x, y0, b + e), P(-x, y0, f - e), P(-x, y1, f - e), P(-x, y1, b + e)], [-1, 0, 0]]] as [P3[], P3][]) m.face('plaster', q, { ...wall, n, grime: g });
      for (const i of [-1, 1]) for (const o of [0, 1]) m.face('plaster', [P(i * x, y0, o ? f - e : b + e), P(i * (x - e), y0, o ? f : b), P(i * (x - e), y1, o ? f : b), P(i * x, y1, o ? f - e : b + e)], { ...wall, n: [i * 0.7, 0, o ? -0.7 : 0.7], grime: g });
    }
    const t0 = h - fall; m.face('plaster', [P(-x, t0, f), P(x, t0, f), P(x, h, f), P(-x, h, f)], { ...wall, n: [0, 0, -1], grime: [0.35, 0.7] });
    for (const i of [-1, 1]) m.face('plaster', [P(i * x, t0, b), P(i * x, t0, f), P(i * x, h, f)], { ...wall, n: [i, 0, 0], grime: [0.35, 0.7] });
    m.face('plaster', [P(-x, h, f), P(x, h, f), P(x, t0, b), P(-x, t0, b)], { ...wall, n: [0, 1, 0], grime: 0.8 });

    // ---------- beam: two lengths that meet the pylon, with a drip groove underneath ----------
    const [a0, a1, y0, y1] = def.beam, bf = 0.26, bb = -0.64;
    for (const [s, t] of [[a0, -x + 0.005], [x - 0.005, a1]]) { const n = Math.max(1, Math.round((t - s) / 3.6)); for (let k = 0; k < n; k++) box('plaster', s + ((t - s) * k) / n, s + ((t - s) * (k + 1)) / n, y0, y1, bb, bf, { ...wall, grime: [0.12, 0.35], skip: `${k ? 'a-' : ''}${k < n - 1 ? 'a+' : ''}`, shift: [k * 0.7, 0] }); box('paint', s + 0.06, t - 0.06, y0 - 0.002, y0 + 0.004, bf - 0.1, bf - 0.08, { tint: '#8d827b', skip: 'y+' }); }
    m.solid(a0, a1, y0, y1, -bf, -bb);
    // Flood light in the corner of the beam and pylon.
    { const a = x + 0.24, out = 0.12; box('metal', a - 0.03, a + 0.03, y1, y1 + 0.42, out - 0.03, out + 0.03, { tint: STEEL }); box('paint', a - 0.19, a + 0.19, y1 + 0.4, y1 + 0.72, out - 0.1, out + 0.12, { tint: '#b9b6ae', bevel: 0.02, grime: 0.3 }); box('paint', a - 0.16, a + 0.16, y1 + 0.43, y1 + 0.69, out + 0.12, out + 0.13, { tint: '#3d4246' }); }
    m.tube('metal', [P(x + 0.05, y1 + 0.3, 0.3), P(x + 0.02, y1 + 1.4, 0.32), P(x + 0.02, h - 1.2, 0.3)], 0.012, { tint: '#26282b', round: 4 });

    // ---------- guard room: doorway on the left, long window that turns the corner ----------
    const [r0, r1, rh] = def.room, F = 0.6, B = -1.85, T = 0.2, room: Finish = { ...wall, grime: [0.6, 0.12] };
    // Seen from the road, left is the far end of a, so the door is at r1.
    const dr1 = r1 - 0.28, dr0 = dr1 - 0.78, wa0 = r0, wa1 = r0 + 1.72, s0 = 1.42, s1 = 2.12;
    box('plaster', dr1, r1, -0.2, rh, F - T, F, room); box('plaster', wa1, dr0, -0.2, rh, F - T, F, room); box('plaster', dr0, dr1, 2.3, rh, F - T, F, { ...room, grime: 0.2 }); box('plaster', wa0, wa1, -0.2, s0, F - T, F, { ...room, bevel: 0.03 }); box('plaster', wa0, wa1, s1, rh, F - T, F, { ...room, grime: 0.2 });
    box('plaster', r0, r0 + T, -0.2, s0, B, F - T, room); box('plaster', r0, r0 + T, s1, rh, B, F - T, { ...room, grime: 0.2 }); box('plaster', r0, r0 + T, s0, s1, B, B + 1.0, room);
    box('plaster', r1 - T, r1, -0.2, rh, B, F - T, room); box('plaster', r0, r1, -0.2, rh, B, B + T, room); m.solid(r0, r1, -0.2, rh, -F, -B);
    box('kota', r0 + T, r1 - T, -0.02, 0.03, B + T, F, { skip: 'y-' }); box('plaster', r0 + T, r1 - T, rh - 0.08, rh - 0.02, B + T, F - T, { tint: '#cfc6bd' });
    box('plaster', r0 - 0.22, r1 + 0.18, rh, rh + 0.2, B - 0.2, F + 0.32, { ...wall, grime: [0.3, 0.7] }); box('plaster', r0 - 0.05, r1 + 0.02, rh + 0.2, rh + 0.26, B - 0.05, F + 0.1, { ...wall, grime: 0.8 });
    box('granite', wa0 - 0.05, wa1 + 0.03, s0 - 0.03, s0 + 0.012, F - T - 0.02, F + 0.06, { tint: '#6f6a64', bevel: 0.006 }); box('granite', wa0 - 0.05, wa0 + T + 0.02, s0 - 0.03, s0 + 0.012, B + 1.0, F - T, { tint: '#6f6a64', bevel: 0.006 });
    const frame: Finish = { tint: '#4a4f52', bevel: 0.004, wear: 0.4 };
    for (const a of [wa0 + 0.02, wa0 + 0.58, wa0 + 1.14, wa1 - 0.05]) box('metal', a, a + 0.035, s0, s1, F - 0.13, F - 0.09, frame); for (const y of [s0 + 0.012, s1 - 0.035]) box('metal', wa0, wa1, y, y + 0.035, F - 0.13, F - 0.09, frame); for (const y of [s0 + 0.012, s1 - 0.035]) box('metal', r0 + 0.07, r0 + 0.11, y, y + 0.035, B + 1, F - 0.1, frame);
    m.face('pane', [P(wa0, s0, F - 0.11), P(wa1, s0, F - 0.11), P(wa1, s1, F - 0.11), P(wa0, s1, F - 0.11)], { tint: '#1d2426', n: [0, 0, -1] }); m.face('pane', [P(r0 + 0.09, s0, B + 1), P(r0 + 0.09, s0, F - 0.1), P(r0 + 0.09, s1, F - 0.1), P(r0 + 0.09, s1, B + 1)], { tint: '#1d2426', n: [-1, 0, 0] });
    // Door leaf standing open inside, a desk, a chair and a tube light.
    box('paint', dr0 - 0.02, dr0 + 0.02, 0.04, 2.24, F - T - 0.74, F - T, { tint: '#6e5a48', wear: 0.4 }); box('paint', r0 + 0.4, r0 + 1.7, 0.72, 0.76, F - 0.95, F - T - 0.05, { tint: '#7c6048' }); box('paint', r0 + 0.45, r0 + 0.5, 0.03, 0.72, F - 0.9, F - T - 0.1, { tint: '#5e4836' }); box('paint', r0 + 1.6, r0 + 1.65, 0.03, 0.72, F - 0.9, F - T - 0.1, { tint: '#5e4836' }); box('glow', r0 + 0.8, r0 + 2.0, rh - 0.14, rh - 0.1, B + T + 0.02, B + T + 0.06, {});
    // White notice board on legs in front.
    const n0 = r1 - 1.42, n1 = r1 - 0.12, no = F + 0.95; for (const a of [n0 + 0.03, n1 - 0.03]) m.tube('metal', [P(a, 0, no), P(a, 1.72, no)], 0.02, { tint: '#d6d3ca', wear: 0.4 }); box('paint', n0, n1, 0.82, 1.7, no - 0.012, no + 0.012, { tint: '#e8e6df', bevel: 0.004, grime: 0.15 }); m.solid(n0, n1, 0, 1.7, -no - 0.03, -no + 0.03);
    // The board's few lines of text, too small to read: dark strokes only.
    const r = m.r; for (let line = 0; line < 4; line++) { let a = n1 - 0.12 - r() * 0.1; const y = 1.52 - line * 0.185; while (a > n0 + 0.14) { const l = 0.05 + r() * 0.13; box('paint', Math.max(n0 + 0.08, a - l), a, y - 0.035, y + 0.035, no + 0.012, no + 0.0135, { tint: '#2b2b30', skip: 'c+' }); a -= l + 0.035; } }

    // ---------- the two big leaves standing open, and the small gate ----------
    /** A gate leaf from (a, out) running `len` along a or inwards: sheet below, bars with pointed tops above. */
    const leaf = (a: number, out: number, len: number, across: boolean, h0: number, sheet: number, tint: string) => {
      const L = (u: number, y: number, t = 0): P3 => (across ? P(a + u, y, out + t) : P(a + t, y, out - u)), bx = (u0: number, u1: number, y0: number, y1: number, t: number, o: Finish) => (across ? box('metal', a + u0, a + u1, y0, y1, out - t, out + t, o) : box('metal', a - t, a + t, y0, y1, out - u1, out - u0, o)), paint: Finish = { tint, wear: 0.24, bevel: 0.005, grime: [0.5, 0.05] };
      for (const u of [0, len / 2 - 0.02, len - 0.045]) bx(u, u + 0.045, 0.07, h0, 0.024, paint); for (const y of [0.07, h0 * 0.52, h0 - 0.12]) bx(0, len, y, y + 0.045, 0.02, paint); if (sheet) bx(0.03, len - 0.03, 0.1, sheet, 0.004, { ...paint, bevel: 0 });
      const n = Math.round(len / 0.13); for (let k = 1; k < n; k++) { const u = (len * k) / n, top = h0 + 0.1 + 0.05 * Math.sin((k / n) * Math.PI); m.tube('metal', [L(u, sheet || 0.1), L(u, top)], 0.0095, { ...paint, round: 5 }); m.face('metal', [L(u - 0.017, top - 0.005), L(u + 0.017, top - 0.005), L(u, top + 0.075)], paint); m.face('metal', [L(u + 0.017, top - 0.005), L(u - 0.017, top - 0.005), L(u, top + 0.075)], paint); }
      m.tube('metal', [L(0.05, 0.2, 0.012), L(len / 2 - 0.03, h0 * 0.5, 0.012)], 0.011, { ...paint, round: 5 }); m.tube('metal', [L(len / 2 + 0.03, h0 * 0.5, 0.012), L(len - 0.05, 0.2, 0.012)], 0.011, { ...paint, round: 5 });
      if (across) m.solid(a, a + len, 0, h0, -out - 0.03, -out + 0.03); else m.solid(a - 0.03, a + 0.03, 0, h0, -out, -out + len);
    };
    leaf(x + 0.22, -0.35, 3.4, false, 2.0, 0.9, BLUE); leaf(r0 - 0.16, -0.35, 3.4, false, 2.0, 0.9, BLUE);
    const [g0, g1] = def.wicket; for (const a of [g0 - 0.11, g1]) { box('metal', a, a + 0.11, -0.1, 2.1, -0.06, 0.06, { tint: BLUE, bevel: 0.006, wear: 0.4 }); } leaf(g0 + 0.02, 0, (g1 - g0) / 3 - 0.03, true, 1.8, 0, DARK); leaf(g0 + (g1 - g0) / 3 + 0.01, 0, ((g1 - g0) * 2) / 3 - 0.03, true, 1.8, 0, DARK);
    m.solid(g0 - 0.11, g1 + 0.11, -0.1, 2.1, -0.06, 0.06);
  });
}
