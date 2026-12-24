/**
 * The pedestrian subway: covered entrances, steps, tiled walls and the passage below the road.
 * Outside follows the real one: stone-faced side walls, a brown steel and plastic barrel roof with two newer pale bays,
 * a louvred band on one side, beige tiles and a brown pipe handrail. The inside of the passage is a guess.
 * a runs down the steps, c across them.
 */
import type { CoverDef, PassageDef } from '../core/layout';
import { inPoly } from '../core/geom';
import type { Stair } from '../world/build';
import type { Finish, Mason, P3 } from './mason';

const IRON = '#3b2a25', RAIL = '#5f4230', MAROON = '#55302c', WALL = 0.3;

export function steps(m: Mason, s: Stair, roof: number | null) {
  const { def } = s, w = def.width / 2, bottom = -s.drop, pit = def.pit;
  m.frame(def.top[0], def.top[1], def.heading, () => {
    const tread: Finish = { tint: '#a39a8c', bevel: 0.006, grime: [0.3, 0.3], turn: true }, riser: Finish = { tint: '#9b958a', grime: [0.75, 0.35] };
    for (const [fi, f] of s.flights.entries()) {
      const Y = f.y0 - def.topY;
      for (let k = 1; k <= f.n; k++) {
        const a = f.s0 + (k - 1) * def.tread, y = Y - k * def.riser; m.face('slab', [[a, y, -w], [a, y, w], [a, y + def.riser, w], [a, y + def.riser, -w]], { ...riser, n: [1, 0, 0], shift: [k * 0.37, k * 0.19] }); if (k === f.n) break;
        m.box('granite', a - 0.012, a + def.tread + 0.018, y - 0.032, y, -w, w, { ...tread, shift: [k * 0.61, k * 0.23], skip: 'y-' });
        if (!pit) m.box('slab', a, a + def.tread, y - def.riser * 2 - 0.02, y - 0.032, -w + 0.005, w - 0.005, { tint: '#b0a798', grime: 0.4, skip: 'y-y+' });
        // Two worn anti-slip strips near the edge people step off from.
        for (const u of [0.035, 0.075]) m.box('paint', a + def.tread - u, a + def.tread - u + 0.02, y, y + 0.0025, -w + 0.06, w - 0.06, { tint: '#6a635c', wear: 0.25, skip: 'y-' });
      }
      if (fi < s.flights.length - 1) { const a = f.s0 + f.run, y = Y - f.n * def.riser; m.box('kota', a - 0.02, a + def.landing + 0.018, y - 0.05, y, -w, w, { bevel: 0.006, grime: 0.3 }); for (const u of [0.035, 0.075]) m.box('paint', a + def.landing - u, a + def.landing - u + 0.02, y, y + 0.0025, -w + 0.06, w - 0.06, { tint: '#6a635c', wear: 0.25, skip: 'y-' }); }
    }
    if (!pit) return;
    // The lip at the top: a dark red strip, then the first step.
    m.box('granite', -0.16, 0.008, -0.2, 0.004, -w, w, { tint: '#8a817a', bevel: 0.005, grime: 0.3 });
    const L = s.length, top = 1.02, inner: Finish = { grime: [0.55, 0.2] };
    for (const k of [-1, 1]) {
      const c = k * w, out = k * (w + WALL), n: P3 = [0, 0, -k]; m.solid(0, L + 0.3, bottom - 0.2, top, Math.min(c, out), Math.max(c, out));
      for (let a = 0; a < L; a += 1.6) { const b = Math.min(L, a + 1.6), low = def.topY === 0 ? s.glide(a) - def.topY - 0.5 : bottom; for (const [y0, y1, g0, g1] of [[Math.max(bottom, Math.min(low, s.glide(b) - def.topY - 0.5)), Math.max(-1.3, bottom), 0.7, 0.3], [Math.max(-1.3, bottom), top, 0.3, 0.25]]) if (y1 > y0) m.face('glaze', [[a, y0, c], [b, y0, c], [b, y1, c], [a, y1, c]], { ...inner, n, grime: [g0, g1] }); }
      // Dirty skirting that follows the slope, pipe handrail on brackets.
      for (let i = 0; i < s.flights.length; i++) { const f = s.flights[i], q = f.s0 + f.run, y = (u: number) => s.glide(u) - def.topY; const band = (u0: number, u1: number) => m.face('granite', [[u0, y(u0) - 0.12, c - k * 0.012], [u1, y(u1) - 0.12, c - k * 0.012], [u1, y(u1) + 0.2, c - k * 0.012], [u0, y(u0) + 0.2, c - k * 0.012]], { tint: MAROON, n, grime: 0.4 }); band(f.s0, q); if (i < s.flights.length - 1) band(q, q + def.landing); }
      const hr = (u: number, dy = 0.88): P3 => [u, s.glide(Math.max(0, Math.min(L, u))) - def.topY + dy, c - k * 0.075], marks = [0.1, 0.42, ...s.flights.flatMap((f, i) => [i ? f.s0 : 0.5, f.s0 + f.run]), L - 0.02].filter((v, i, a) => !i || v > a[i - 1] + 0.05);
      m.tube('metal', [[0.1, 0.88, c - k * 0.02], ...marks.map((u) => hr(u)), [L - 0.02, hr(L - 0.02)[1], c - k * 0.02]], 0.022, { tint: RAIL, wear: 0.75, round: 8 });
      for (let u = 0.45; u < L; u += 1.15) { const [a, y, z] = hr(u); m.tube('metal', [[a, y - 0.02, z], [a, y - 0.09, z], [a, y - 0.1, c]], 0.008, { tint: RAIL, wear: 0.7, round: 4 }); m.box('metal', a - 0.03, a + 0.03, y - 0.14, y - 0.06, Math.min(c, c - k * 0.006), Math.max(c, c - k * 0.006), { tint: RAIL, wear: 0.8 }); }
      // Outside: dark stained stone slabs, a cement coping with a drip.
      for (let a = 0; a < L + 0.3; a += 1.2) { const b = Math.min(L + 0.3, a + 1.2) - 0.006; m.box('granite', a, b, -0.3, top - 0.004, Math.min(out - k * 0.03, out), Math.max(out - k * 0.03, out), { tint: ['#5a4c44', '#63554b', '#524540', '#6a5a4f'][Math.floor(m.r() * 4)], bevel: 0.004, grime: [0.9, 0.75], shift: [m.r() * 2, m.r()], skip: k > 0 ? 'c-y-' : 'c+y-' }); }
      m.box('slab', 0, L + 0.34, top, top + 0.07, Math.min(c - k * 0.03, out + k * 0.05), Math.max(c - k * 0.03, out + k * 0.05), { tint: '#8d857a', bevel: 0.012, grime: 0.6 });
    }
    // Wall over the way through at the bottom, and the end wall above ground.
    const r = (roof ?? def.topY + bottom + 2.7) - def.topY; m.face('glaze', [[L, r, -w], [L, r, w], [L, top, w], [L, top, -w]], { n: [-1, 0, 0], grime: [0.35, 0.25] }); m.solid(L, L + 0.3, r, top, -w - WALL, w + WALL);
    m.box('granite', L - 0.03, L + 0.3, r - 0.02, r + 0.24, -w, w, { tint: MAROON, bevel: 0.01, grime: 0.3 }); m.box('granite', L + 0.27, L + 0.3, -0.3, top, -w - WALL, w + WALL, { tint: '#5a4c44', grime: [0.9, 0.7], skip: 'a-' }); m.box('slab', L - 0.03, L + 0.35, top, top + 0.07, -w - WALL - 0.05, w + WALL + 0.05, { tint: '#8d857a', bevel: 0.012, grime: 0.6 });
  }, def.topY);
}

/** The barrel roof over one flight of steps. */
export function cover(m: Mason, s: Stair, def: CoverDef) {
  const w = s.def.width / 2 + 0.16, L = s.length + 0.22, base = 1.09, spring = def.spring, rise = def.height - spring, arc = 14, steel: Finish = { tint: IRON, wear: 0.55, grime: 0.3 }, bays = Math.round(L / 0.95), louvre = def.louvre ?? -1;
  m.frame(s.def.top[0], s.def.top[1], s.def.heading, () => {
    const R = (a: number, t: number, off = 0): P3 => [a, spring + Math.sin(t * Math.PI) * (rise + off), -Math.cos(t * Math.PI) * (w + off)], at = (k: number) => (L * k) / bays;
    // Posts at the mouth, faced in dark red granite, and the beam that carries the sign.
    for (const k of [-1, 1]) { const c = k * (w + 0.0); m.hard('granite', -0.2, 0.12, -0.05, 2.2, c - 0.13, c + 0.13, { tint: '#4a2f2c', bevel: 0.01, grime: [0.8, 0.2] }); m.box('granite', -0.23, 0.15, -0.05, 0.12, c - 0.16, c + 0.16, { tint: '#3a2826', bevel: 0.01, grime: 0.6 }); }
    m.box('metal', -0.14, 0.02, 2.14, 2.24, -w - 0.12, w + 0.12, { ...steel, bevel: 0.006 }); m.box('metal', -0.1, -0.02, 2.95, 3.0, -w * 0.86, w * 0.86, steel);
    // Frames: a deep one at the front, then one between every bay.
    for (let k = 0; k <= bays; k++) { const a = at(k), t = k === 0 ? 0.075 : 0.03, h = k === 0 ? 0.075 : 0.045, sq = (i: number): P3[] => { const T = i / arc, o = R(a, T, 0.012), n = R(a, T, -h); return [[a - t, o[1], o[2]], [a + t, o[1], o[2]], [a + t, n[1], n[2]], [a - t, n[1], n[2]]]; };
      for (let i = 0; i < arc; i++) { const A = sq(i), B = sq(i + 1); for (let j = 0; j < 4; j++) { const q = [A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j]], mid = R(a, (i + 0.5) / arc), n: P3 = j === 0 ? [0, mid[1] - spring + 0.3, mid[2]] : j === 1 ? [1, 0, 0] : j === 2 ? [0, -(mid[1] - spring) - 0.3, -mid[2]] : [-1, 0, 0]; m.face('metal', q as P3[], { ...steel, n }); } }
      for (const c of [-1, 1]) m.box('metal', a - t, a + t, base, spring + 0.02, c * w - 0.03, c * w + 0.03, steel);
    }
    for (const t of [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1]) { const p = R(0, t, -0.012), q = R(L, t, -0.012); m.tube('metal', [p, q], t === 0 || t === 1 ? 0.03 : 0.016, { ...steel, round: 5 }); } for (const c of [-1, 1]) m.box('metal', 0, L, base - 0.01, base + 0.035, c * w - 0.03, c * w + 0.03, steel);
    // Plastic sheets: two newer pale ones, the rest smoked brown with years of dust.
    const tone = (k: number) => (k < 2 ? ['#efe2c4', '#f3e7cd'][k] : ['#7d6450', '#6f5847', '#846a54', '#75604f'][Math.floor(m.r() * 4)]);
    for (let k = 0; k < bays; k++) {
      const a = at(k) + 0.02, b = at(k + 1) - 0.02, tint = tone(k), wear = k < 2 ? 0.05 : 1; for (let i = 0; i < arc; i++) { const t0 = i / arc, t1 = (i + 1) / arc, q = [R(a, t0), R(b, t0), R(b, t1), R(a, t1)], n = (t: number): P3 => { const v: P3 = [0, Math.sin(t * Math.PI) * w, -Math.cos(t * Math.PI) * rise], l = Math.hypot(...v); return [0, v[1] / l, v[2] / l]; }; m.face('pane', q, { tint, wear, n: n((t0 + t1) / 2), normals: [n(t0), n(t0), n(t1), n(t1)], grime: 0.2 + 0.6 * Math.abs(t0 - 0.5) }); }
      for (const c of [-1, 1]) {
        if (c === louvre) for (let j = 0; j < 8; j++) { const y = base + 0.05 + j * ((spring - base - 0.07) / 8); m.face('metal', [[a, y, c * w - c * 0.02], [b, y, c * w - c * 0.02], [b, y + 0.045, c * w + c * 0.02], [a, y + 0.045, c * w + c * 0.02]], { tint: '#6b5648', wear: 0.5, n: [0, 0.6, -c] }); m.face('metal', [[a, y, c * w - c * 0.02], [a, y + 0.045, c * w + c * 0.02], [b, y + 0.045, c * w + c * 0.02], [b, y, c * w - c * 0.02]], { tint: '#6b5648', wear: 0.5, n: [0, -0.6, c] }); }
        else m.face('pane', [[a, base, c * w], [b, base, c * w], [b, spring, c * w], [a, spring, c * w]], { tint: k < 2 ? '#8f7a62' : tint, wear: 1, n: [0, 0, c], grime: [0.9, 0.5] });
      }
    }
    // Gable over the sign, and the closed far end.
    for (const [a, y0, pale] of [[0.0, 3.0, true], [L, base, false]] as const) { const pts: P3[] = []; for (let i = 0; i <= 24; i++) { const p = R(a, i / 24, -0.03); if (p[1] > y0) pts.push(p); } if (!pale) { pts.unshift([a, y0, -w]); pts.push([a, y0, w]); } else { const c = (y: number) => w * Math.sqrt(Math.max(0, 1 - ((y - spring) / rise) ** 2)); pts.unshift([a, y0, -c(y0)]); pts.push([a, y0, c(y0)]); } m.face('pane', pts, { tint: pale ? '#d8b98a' : '#80674f', wear: pale ? 0.3 : 1, n: [pale ? -1 : 1, 0, 0], grime: 0.4 }); for (const c of pale ? [0.55] : [-0.75, 0, 0.75]) { const y = spring + rise * Math.sqrt(1 - (c / w) ** 2); if (y > y0) m.box('metal', a - 0.02, a + 0.02, y0, y, c - 0.02, c + 0.02, steel); } }
    m.solid(L - 0.05, L + 0.08, 1, def.height, -w, w); for (const c of [-1, 1]) m.solid(0, L, 1, spring + 0.6, c * w - 0.05, c * w + 0.05);
    // The raised slab at the mouth with its dark red edge.
    if (def.apron) { const [o, c0, c1] = def.apron; m.box('slab', -o, -0.16, -0.1, 0.022, c0, c1, { tint: '#b5aa9b', bevel: 0.008, grime: 0.3, skip: 'y-' }); m.box('granite', -o - 0.05, -o, -0.1, 0.026, c0, c1, { tint: '#6b3b34', bevel: 0.006, grime: 0.4, skip: 'y-' }); }
  }, s.def.topY);
}

/** The passage below the road. A guess: see the note at the top. */
export function passage(m: Mason, p: PassageDef) {
  const poly = p.poly as [number, number][], n = poly.length, top = p.height, area = poly.reduce((s, q, i) => { const r = poly[(i + n - 1) % n]; return s + r[0] * q[1] - q[0] * r[1]; }, 0), sign = area > 0 ? 1 : -1;
  const ways = p.open.map((i) => [poly[i], poly[(i + 1) % n]]);
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]), heading = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, k = sign; // k: which side of the edge is outside
    m.frame(a[0], a[1], heading, () => {
      const o = (v: number) => -k * v, range = (u: number, v: number): [number, number] => [Math.min(o(u), o(v)), Math.max(o(u), o(v))];
      if (p.open.includes(i)) return;
      m.solid(-0.3, len + 0.3, -0.2, top + 0.1, ...range(0, 0.3));
      const face: P3 = [0, 0, -o(1)];
      for (let u = 0; u < len - 0.01; u += 2) { const v = Math.min(len, u + 2); m.face('glaze', [[u, 0, 0], [v, 0, 0], [v, 1.35, 0], [u, 1.35, 0]], { n: face, grime: [0.8, 0.12] }); m.face('glaze', [[u, 1.5, 0], [v, 1.5, 0], [v, 2.25, 0], [u, 2.25, 0]], { n: face, grime: [0.12, 0.2] }); m.face('plaster', [[u, 2.25, 0], [v, 2.25, 0], [v, top, 0], [u, top, 0]], { n: face, tint: '#e6e0d2', grime: [0.15, 0.6], wear: 0.2 }); }
      m.box('glaze', 0, len, 1.35, 1.5, ...range(0, -0.006), { tint: '#7a3a34', skip: k > 0 ? 'c-' : 'c+' }); m.box('granite', 0, len, 0, 0.16, ...range(0, -0.02), { tint: MAROON, bevel: 0.005, grime: 0.6 }); m.box('plaster', 0, len, 2.25, 2.29, ...range(0, -0.03), { tint: '#cfc6b4', bevel: 0.008, grime: 0.3 });
      if (len < 6) return;
      // Long walls: a covered drain at the foot, a cable pipe near the ceiling.
      m.box('paint', 0.05, len - 0.05, 0.0, 0.004, ...range(-0.12, -0.3), { tint: '#1d1b19' }); for (let u = 0.1; u < len - 0.15; u += 0.075) m.box('metal', u, u + 0.035, 0.002, 0.012, ...range(-0.11, -0.31), { tint: '#4b4a47', wear: 0.8, skip: 'y-' }); for (const z of [0.1, 0.32]) m.box('metal', 0.05, len - 0.05, 0.001, 0.013, ...range(-z, -z - 0.018), { tint: '#4b4a47', wear: 0.8 });
      m.tube('metal', [[0.1, 2.42, o(-0.03)], [len - 0.1, 2.42, o(-0.03)]], 0.013, { tint: '#c9c4b6', wear: 0.3, round: 6 }); for (let u = 1.2; u < len; u += 3.1) m.box('paint', u, u + 0.12, 2.36, 2.48, ...range(0, -0.06), { tint: '#d6d2c6', bevel: 0.006, grime: 0.3 });
    }, p.y);
  }
  // Beams across the ceiling between the lamps, and the lamps themselves.
  const h = p.heading ?? 0; p.lamps.forEach(([x, z], i) => m.frame(x, z, h, () => {
    const fit = (l: number) => { m.box('paint', -l / 2, l / 2, top - 0.075, top - 0.02, -0.05, 0.05, { tint: '#e9e7e0', bevel: 0.008, grime: 0.15 }); for (const c of [-0.026, 0.026]) m.tube('glow', [[-l / 2 + 0.05, top - 0.098, c], [l / 2 - 0.05, top - 0.098, c]], 0.013, { round: 6 }); for (const a of [-l / 2 + 0.03, l / 2 - 0.03]) m.box('paint', a - 0.02, a + 0.02, top - 0.12, top - 0.07, -0.045, 0.045, { tint: '#d9d6cc' }); }; fit(1.24);
    if (i === p.lamps.length - 1) return; const [nx, nz] = p.lamps[i + 1], mid = Math.hypot(nx - x, nz - z) / 2, reach = (c: number) => { const [wx, wz] = m.world(mid, c); return inPoly(wx, wz, poly); }; let c0 = 0, c1 = 0; while (c0 > -4 && reach(c0 - 0.05)) c0 -= 0.05; while (c1 < 4 && reach(c1 + 0.05)) c1 += 0.05;
    m.box('plaster', mid - 0.15, mid + 0.15, top - 0.2, top, c0 - 0.06, c1 + 0.06, { tint: '#e2dccf', bevel: 0.012, grime: [0.35, 0.2] });
  }, p.y));
  // Red-brown frame round each way out to the steps.
  for (const [a, b] of ways) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); m.frame(a[0], a[1], (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI, () => { for (const u of [0, len]) m.box('granite', u - 0.02, u + 0.02, 0, top, -0.03, 0.03, { tint: MAROON, bevel: 0.006, grime: [0.5, 0.2] }); }, p.y); }
}
