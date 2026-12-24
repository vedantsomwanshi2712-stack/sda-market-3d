import { WALK } from './config';
import type { Collision } from '../world/collision';

interface Node { i: number; j: number; y: number; left: number; next: Node | null; done: boolean }
export interface Guide { /** The way to face, in the same sense as the player's yaw. */ yaw: number; /** Metres still to walk. */ left: number; steps: 'up' | 'down' | null }

/** Grid spacing, room kept from walls, how far ahead the arrow looks, and how far past the entrance counts as inside. All metres. */
const G = 0.5, ROOM = WALK.radius + 0.05, AHEAD = [7, 5, 3.5, 2, 1], INSIDE = 2, NEAR = 3;

/**
 * Knows the way on foot to one place from anywhere you can walk outside it, through the subway and round walls.
 * The ways are worked out once from the collision world, so a changed layout needs no changes here.
 */
export class Wayfinder {
  private cells = new Map<number, Node[]>();
  private heap: Node[] = [];
  private dir: [number, number];
  ready = false;

  /** `goal` is the way in, and its yaw (degrees, clockwise from north) points inwards. */
  constructor(private world: Collision, private goal: { at: number[]; yaw: number }) {
    const a = (goal.yaw * Math.PI) / 180, [x, y, z] = goal.at; this.dir = [Math.sin(a), -Math.cos(a)];
    this.offer(Math.round(x / G), Math.round(z / G), y, 0, null);
  }

  /** Past the way in, or right beside it. */
  arrived(x: number, y: number, z: number) {
    const [gx, gy, gz] = this.goal.at, dx = x - gx, dz = z - gz;
    return Math.abs(y - gy) < 2 && (dx * this.dir[0] + dz * this.dir[1] > INSIDE || Math.hypot(dx, dz) < NEAR);
  }

  /** Works for about `ms` milliseconds. Returns true once every way is known. */
  work(ms = Infinity) {
    const until = performance.now() + ms;
    for (let n = 0; !this.ready; n++) {
      if (n % 16 === 15 && performance.now() > until) return false;
      const a = this.pop(); if (!a) { this.ready = true; break; }
      if (a.done) continue;
      a.done = true;
      if (a.left > NEAR && this.arrived(a.i * G, a.y, a.j * G)) continue;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue;
        const y = this.walk(a.i * G, a.j * G, a.y, (a.i + i) * G, (a.j + j) * G);
        if (y !== null) this.offer(a.i + i, a.j + j, y, a.left + G * Math.hypot(i, j), a);
      }
    }
    return this.ready;
  }

  /** Which way to go from here, or null when no way is known. */
  guide(x: number, y: number, z: number): Guide | null {
    const from = this.nearest(x, y, z); if (!from) return null;
    const path: Node[] = [from];
    for (let n = from.next; n && from.left - n.left <= AHEAD[0]; n = n.next) path.push(n);
    // Aim at the furthest point of the way ahead that can be reached in a straight line, so the arrow is steady and never points through a wall.
    let aim = path[Math.min(2, path.length - 1)];
    for (const far of AHEAD) {
      const n = path.filter((p) => from.left - p.left <= far).pop()!;
      if (this.walk(x, z, y, n.i * G, n.j * G) !== null) { aim = n; break; }
    }
    const rise = path.reduce((most, p) => (Math.abs(p.y - y) > Math.abs(most) ? p.y - y : most), 0);
    return {
      yaw: Math.atan2(x - aim.i * G, z - aim.j * G), left: from.left + Math.hypot(from.i * G - x, from.j * G - z),
      steps: Math.abs(rise) < 0.5 ? null : rise > 0 ? 'up' : 'down',
    };
  }

  /** The height you end up at after walking straight from one point to another, or null if something is in the way. */
  private walk(x0: number, z0: number, y: number, x1: number, z1: number): number | null {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25));
    for (let k = 1; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n, g = this.world.ground(x, z, y);
      if (!g?.walk || y - g.y > WALK.maxStepUp || this.world.depth(x, z, g.y, ROOM) > 0) return null;
      y = g.y;
    }
    return y;
  }

  private key(i: number, j: number) { return (i + 5000) * 10000 + (j + 5000); }
  private nearest(x: number, y: number, z: number): Node | null {
    const ci = Math.round(x / G), cj = Math.round(z / G);
    for (const r of [1, 4]) {
      let best: Node | null = null, how = Infinity;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (const n of this.cells.get(this.key(i, j)) ?? []) {
        const d = Math.hypot(i * G - x, j * G - z) + Math.abs(n.y - y) * 0.5;
        if (n.done && d < how && Math.abs(n.y - y) < 0.7) { how = d; best = n; }
      }
      if (best) return best;
    }
    return null;
  }

  private offer(i: number, j: number, y: number, left: number, next: Node | null) {
    const k = this.key(i, j), here = this.cells.get(k), old = here?.find((n) => Math.abs(n.y - y) < 1);
    if (old && old.left <= left) return;
    const n: Node = { i, j, y, left, next, done: false };
    if (old) { old.done = true; here![here!.indexOf(old)] = n; } else if (here) here.push(n); else this.cells.set(k, [n]);
    const h = this.heap; let c = h.length; h.push(n);
    while (c > 0) { const p = (c - 1) >> 1; if (h[p].left <= n.left) break; h[c] = h[p]; c = p; }
    h[c] = n;
  }
  private pop(): Node | undefined {
    const h = this.heap, top = h[0], n = h.pop(); if (!n || !h.length) return top;
    let p = 0;
    for (;;) { let c = 2 * p + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1].left < h[c].left) c++; if (h[c].left >= n.left) break; h[p] = h[c]; p = c; }
    h[p] = n; return top;
  }
}
