import type { V2 } from './layout';

export function inPoly(x: number, z: number, p: V2[]): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Positive when the outline runs so that the inside is on one fixed side; only the sign matters. */
export function signedArea(p: V2[]): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return a / 2;
}

export function bbox(p: V2[]): [number, number, number, number] {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of p) {
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z);
  }
  return b;
}

/** Nearest point on the outline, its distance, and whether the query is inside. */
export function nearestOnPoly(x: number, z: number, p: V2[]): { x: number; z: number; d: number; inside: boolean } {
  let best = { x: 0, z: 0, d: Infinity };
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], az = p[j][1], bx = p[i][0] - ax, bz = p[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
    const qx = ax + bx * t, qz = az + bz * t, d = Math.hypot(x - qx, z - qz);
    if (d < best.d) best = { x: qx, z: qz, d };
  }
  return { ...best, inside: inPoly(x, z, p) };
}

/** Rectangle around a point: `along` runs in the heading direction, `across` at right angles. */
export function orientedRect(cx: number, cz: number, along: number, across: number, headingDeg: number): V2[] {
  const [dx, dz] = headingDir(headingDeg);
  const a = along / 2, c = across / 2;
  return ([[-a, -c], [a, -c], [a, c], [-a, c]] as V2[]).map(([u, v]) => [cx + dx * u - dz * v, cz + dz * u + dx * v]);
}

/** 0 = north (-z), 90 = east (+x), 180 = south (+z). */
export function headingDir(deg: number): V2 {
  const r = (deg * Math.PI) / 180;
  const clean = (n: number) => (Math.abs(n) < 1e-12 ? 0 : n);
  return [clean(Math.sin(r)), clean(-Math.cos(r))];
}

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Part of a wall left open because something more detailed stands there: metres along edge `edge`, and heights. */
export interface Cut { edge: number; from: number; to: number; y0: number; y1: number; /** Which shop asked for it. */ shop?: string }
/** What is left of a wall `len` long, from `lo` to `hi` high, once the cuts are taken out: rectangles as u0 u1 y0 y1. */
export function uncut(len: number, lo: number, hi: number, cuts: Cut[]): [number, number, number, number][] {
  const out: [number, number, number, number][] = [], marks = [...new Set([0, len, ...cuts.flatMap((c) => [c.from, c.to])])].filter((u) => u >= 0 && u <= len).sort((a, b) => a - b);
  for (let i = 0; i < marks.length - 1; i++) {
    const u0 = marks[i], u1 = marks[i + 1]; if (u1 - u0 < 1e-4) continue; let y = lo;
    for (const c of cuts.filter((c) => c.from < u1 - 1e-6 && c.to > u0 + 1e-6).sort((a, b) => a.y0 - b.y0)) { if (c.y0 - y > 1e-3) out.push([u0, u1, y, Math.min(hi, c.y0)]); y = Math.max(y, c.y1); }
    if (hi - y > 1e-3) out.push([u0, u1, y, hi]);
  }
  return out;
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
