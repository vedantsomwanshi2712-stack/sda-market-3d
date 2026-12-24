/**
 * Two flat pieces in exactly the same plane flicker, because the graphics card can't tell which is in front. This finds them in a finished shop and
 * lifts the smaller piece a few millimetres, so a board, tile or ceiling always lies on top of the wall or box it covers.
 */
import type { Kit, Part } from './kit';

const CELL = 0.1, LIFT = 0.004;
interface Sheet { part: Part; skin: string; tris: number[]; area: number; tint: number[] }

/** Twice, with the height steps shifted by half, so two pieces a millimetre apart can't fall either side of a step and be missed. */
export function separate(kit: Kit) { sweep(kit, 0); sweep(kit, 0.5); }

function sweep(kit: Kit, shift: number) {
  const planes = new Map<string, Sheet[]>();
  for (const [skin, p] of kit.parts) {
    if (skin === 'glass' || skin === 'leaf') continue;
    // Corners that share a triangle belong to one sheet. Only flat, axis-facing triangles count.
    const up = new Int32Array(p.pos.length / 3).map((_, i) => i), top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    const flat: [number, number][] = [];
    for (let i = 0; i < p.idx.length; i += 3) {
      const [a, b, c] = [p.idx[i] * 3, p.idx[i + 1] * 3, p.idx[i + 2] * 3];
      for (let k = 0; k < 3; k++) if (Math.abs(p.nor[a + k]) > 0.999 && Math.abs(p.pos[a + k] - p.pos[b + k]) < 2e-4 && Math.abs(p.pos[a + k] - p.pos[c + k]) < 2e-4) { flat.push([i, k]); up[top(b / 3)] = top(a / 3); up[top(c / 3)] = top(a / 3); break; }
    }
    const sheets = new Map<string, Sheet>();
    for (const [i, k] of flat) {
      const a = p.idx[i] * 3, b = p.idx[i + 1] * 3, c = p.idx[i + 2] * 3, u = (k + 1) % 3, v = (k + 2) % 3, plane = k + (p.nor[a + k] > 0 ? '+' : '-') + Math.round(p.pos[a + k] * 400 + shift), key = top(a / 3) + plane;
      let s = sheets.get(key); if (!s) { sheets.set(key, (s = { part: p, skin, tris: [], area: 0, tint: [p.col[a], p.col[a + 1], p.col[a + 2]] })); const list = planes.get(plane); if (list) list.push(s); else planes.set(plane, [s]); }
      s.tris.push(i); s.area += Math.abs((p.pos[b + u] - p.pos[a + u]) * (p.pos[c + v] - p.pos[a + v]) - (p.pos[b + v] - p.pos[a + v]) * (p.pos[c + u] - p.pos[a + u])) / 2;
    }
  }
  for (const [plane, all] of planes) {
    const list = all.filter((s) => s.area > 0.02); if (list.length < 2) continue; const front = (s: Sheet) => +(s.skin === 'print' || s.skin === 'glow'); list.sort((a, b) => front(a) - front(b) || b.area - a.area);
    const k = +plane[0], sign = plane[1] === '+' ? 1 : -1, u = (k + 1) % 3, v = (k + 2) % 3, seen = new Map<number, { s: Sheet; level: number }>();
    for (const s of list) {
      const p = s.part.pos, cells: number[] = []; let level = 0;
      for (const i of s.tris) {
        const q = [0, 1, 2].map((n) => s.part.idx[i + n] * 3).map((n) => [p[n + u], p[n + v]]), turn = Math.sign((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]));
        const lo = [0, 1].map((n) => Math.ceil(Math.min(q[0][n], q[1][n], q[2][n]) / CELL - 0.37)), hi = [0, 1].map((n) => Math.max(q[0][n], q[1][n], q[2][n]) / CELL - 0.37);
        for (let x = lo[0]; x < hi[0]; x++) for (let y = lo[1]; y < hi[1]; y++) {
          const X = (x + 0.37) * CELL, Y = (y + 0.37) * CELL; if (![0, 1, 2].every((n) => { const a = q[n], b = q[(n + 1) % 3]; return ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) * turn > 1e-6; })) continue;
          const cell = (x + 5000) * 10000 + y + 5000, under = seen.get(cell); cells.push(cell);
          if (under) level = Math.max(level, under.level + (under.s.skin === s.skin && under.s.tint.every((t, n) => Math.abs(t - s.tint[n]) < 0.02) ? 0 : 1));
        }
      }
      for (const c of cells) seen.set(c, { s, level });
      if (level) for (const n of new Set(s.tris.flatMap((i) => [0, 1, 2].map((j) => s.part.idx[i + j])))) p[n * 3 + k] += sign * LIFT * level;
    }
  }
}
