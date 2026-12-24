/** People: walkers who follow a path and give way, and people who stand, talk, read a phone or sit. They are never solid to the player, so they can't trap anyone. */
import { TICK } from '../core/config';
import { rng } from '../core/geom';
import type { Layout, PersonDef, SpotDef } from '../core/layout';
import type { Collision } from '../world/collision';

const SPACE = 0.62;
/** Names match tools/character/cast.py. */
const WALKERS = ['student-tee', 'student-check', 'girl-tee', 'polo', 'kurti', 'student-hoodie', 'girl-shirt', 'sweater', 'office-woman', 'kurta', 'girl-cardigan', 'salwar', 'office', 'uncle', 'hijab', 'aunty'];
const MIXERS = ['girl-shirt', 'student-tee', 'kurti', 'polo', 'girl-tee', 'student-check', 'office-woman', 'student-hoodie', 'girl-cardigan', 'office', 'sweater', 'salwar', 'uncle', 'aunty', 'kurta'];
/** Heights of things made to sit on, and how far from their middle people sit. */
const SEATS: Record<string, number[]> = { bench: [-0.5, 0.45], seatWall: [-0.7, 0.1, 0.8], cafeChair: [0], stool: [0] };

export interface Spot { x: number; y: number; z: number }

export class Person {
  x: number; z: number; y: number; heading = 0; speed = 0; phase = 0; /** Metres walked. */ gone: number;
  readonly who: string; readonly dye: number; readonly size: number;
  private target = 1; private way: 1 | -1 = 1; private wait = 0; private aside = 0; private rx: number; private rz: number; private keep: number; private pace: number;
  constructor(readonly def: PersonDef, private world: Collision, seed: number, nth = 0, /** Someone to stroll beside. */ private friend: Person | null = null) {
    const r = rng(seed * 131 + nth * 17 + 5), many = def.count ?? 1, path = def.path;
    this.who = def.who ?? WALKERS[(seed * 3 + nth * 4) % WALKERS.length]; this.dye = Math.floor(r() * 8); this.size = 0.97 + r() * 0.07; this.gone = r() * 5;
    if (def.count === undefined) {
      const [a, b] = path, t = (seed * 0.37) % 1; this.rx = a[0] + (b[0] - a[0]) * t; this.rz = a[1] + (b[1] - a[1]) * t; this.keep = 0; this.pace = 1;
    } else {
      // Spread along the whole path, half of them walking back.
      const legs = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), total = legs.reduce((a, b) => a + b, 0);
      let d = ((nth + 0.2 + r() * 0.6) / many) * total, i = 0; while (i < legs.length - 1 && d > legs[i]) d -= legs[i++];
      const t = Math.min(1, d / legs[i]); this.rx = path[i][0] + (path[i + 1][0] - path[i][0]) * t; this.rz = path[i][1] + (path[i + 1][1] - path[i][1]) * t;
      this.way = nth % 2 ? -1 : 1; this.target = this.way > 0 ? i + 1 : i; this.keep = -0.2 - r() * 0.45; this.pace = 0.86 + r() * 0.3;
    }
    if (friend) { this.rx = friend.rx; this.rz = friend.rz; this.way = friend.way; this.target = friend.target; this.pace = friend.pace; friend.keep = -0.12; this.keep = -0.84; }
    this.x = this.rx; this.z = this.rz; this.y = def.y ?? 0;
    // Follow the floor from the start of the path, so that people in the underpass start on its level.
    if (def.count !== undefined) {
      let y = world.ground(path[0][0], path[0][1], this.y)?.y ?? this.y;
      walk: for (let i = 0; i < path.length - 1; i++) { const n = Math.ceil(Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) / 0.15);
        for (let k = 0; k <= n; k++) { const x = path[i][0] + ((path[i + 1][0] - path[i][0]) * k) / n, z = path[i][1] + ((path[i + 1][1] - path[i][1]) * k) / n; y = world.ground(x, z, y)?.y ?? y; if (Math.hypot(x - this.x, z - this.z) < 0.16) break walk; } }
      this.y = y;
    }
    const goal = path[this.target]; this.heading = Math.atan2(this.rx - goal[0], this.rz - goal[1]);
  }
  private next() {
    const n = this.def.path.length; if (this.target + this.way < 0 || this.target + this.way >= n) { this.way = this.way > 0 ? -1 : 1; this.wait = 1.5; }
    this.target += this.way;
  }
  /** `others` are people to walk round. The player always comes first. */
  step(px: number, py: number, pz: number, others: readonly Spot[] = []) {
    const goal = this.def.path[this.target];
    let dx = goal[0] - this.rx, dz = goal[1] - this.rz;
    const left = Math.hypot(dx, dz);
    if (left < (this.keep ? 0.45 : 0.1)) { this.next(); return; }
    dx /= left; dz /= left;
    const near = Math.abs(py - this.y) < 1.5, ex = px - this.x, ez = pz - this.z, gap = Math.hypot(ex, ez);
    const ahead = near && gap < 2.4 && (ex * dx + ez * dz) / (gap || 1) > 0.4;
    // Step to the side the player isn't on; pause if they are right in front.
    const side = ex * -dz + ez * dx;
    let wantAside = ahead ? (side > 0 ? -0.7 : 0.7) : this.keep, slow = 1;
    if (!ahead) for (const o of others) {
      if (o === this || Math.abs(o.y - this.y) > 1.2) continue;
      const ox = o.x - this.x, oz = o.z - this.z, along = ox * dx + oz * dz, off = ox * -dz + oz * dx;
      if (along < 0.05 || along > 1.9 || Math.abs(off) > 0.6) continue;
      wantAside = this.aside + (off > 0 ? -0.5 : 0.5); if (along < 0.75) slow = 0.55; break;
    }
    wantAside = Math.max(-1.1, Math.min(1.1, wantAside));
    this.aside += (wantAside - this.aside) * (ahead ? 0.06 : 0.035);
    this.wait = Math.max(0, this.wait - TICK);
    let go = this.wait > 0 ? 0 : ahead && gap < 1 ? 0.15 : slow;
    if (this.friend && this.friend.way === this.way) go *= 1 + Math.max(-0.5, Math.min(0.5, ((this.friend.x - this.x) * dx + (this.friend.z - this.z) * dz) * 0.8));
    this.speed += (this.def.speed * this.pace * go - this.speed) * 0.1;
    this.rx += dx * this.speed * TICK; this.rz += dz * this.speed * TICK;
    let nx = this.rx - dz * this.aside, nz = this.rz + dx * this.aside;
    // Still too close: the person moves, not the player.
    const qx = nx - px, qz = nz - pz, q = Math.hypot(qx, qz);
    if (near && q < SPACE) { const k = q > 0.01 ? SPACE / q : 0; nx = px + (k ? qx * k : SPACE); nz = pz + (k ? qz * k : 0); }
    const free = this.world.resolve(nx, nz, this.y), ox = this.x, oz = this.z;
    if (free) { this.x += (free[0] - this.x) * 0.25; this.z += (free[1] - this.z) * 0.25; }
    const g = this.world.ground(this.x, this.z, this.y); if (g) this.y += (g.y - this.y) * 0.3;
    // Left behind by something solid: turn round instead of pushing at it.
    if (Math.hypot(this.rx - this.x, this.rz - this.z) > 2) { this.rx = this.x; this.rz = this.z; this.aside = 0; if (this.keep) { this.way = this.way > 0 ? -1 : 1; this.target = Math.max(0, Math.min(this.def.path.length - 1, this.target + this.way)); } }
    if (this.speed > 0.1) {
      const h = Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading));
      this.heading += d * (this.keep ? 0.07 : 0.12);
    }
    this.phase += (this.speed / 0.7) * TICK; this.gone += Math.min(Math.hypot(this.x - ox, this.z - oz), 0.05);
  }
}

export type Act = 'idle' | 'look' | 'phone' | 'talk' | 'listen' | 'sit' | 'sittalk';
/** What someone who stays put does next, and for how many seconds. */
const HABITS: Record<SpotDef['pose'], [Act, number][]> = { stand: [['idle', 9], ['look', 8], ['idle', 12], ['phone', 10]], phone: [['phone', 19], ['look', 6], ['phone', 14], ['idle', 5]], talk: [['talk', 9]], sit: [['sit', 20]], sittalk: [['sittalk', 9], ['sit', 7]] };

/** Someone who stays put. If you walk into them they shuffle aside and come back. */
export class Stander {
  x: number; y: number; z: number; readonly heading: number; readonly who: string; readonly dye: number; readonly size: number; readonly start: number;
  act: Act; was: Act; /** When the present movement began, and the one before it. */ since: number; before = 0; private until: number; private turn: number; private r: () => number;
  constructor(readonly def: SpotDef, i: number) {
    const r = rng(i * 53 + 11); this.x = def.at[0]; this.z = def.at[1]; this.y = def.at[2] ?? 0; this.heading = (-def.heading * Math.PI) / 180;
    this.who = def.who ?? MIXERS[(i * 5 + 2) % MIXERS.length]; this.dye = Math.floor(r() * 8); this.size = 0.97 + r() * 0.06; this.start = r(); this.r = r;
    this.turn = Math.floor(r() * HABITS[def.pose].length); this.act = this.was = HABITS[def.pose][this.turn][0]; this.since = -r() * 20; this.until = r() * 8 + 1;
  }
  /** Moves on to another movement; the drawing blends the two. */
  begin(act: Act, now: number) { if (act === this.act) return; this.was = this.act; this.before = this.since; this.act = act; this.since = now; }
  /** Only for people on their own; a group shares its turns. */
  live(now: number) { if (now < this.until) return; const list = HABITS[this.def.pose]; this.turn = (this.turn + 1) % list.length; this.until = now + list[this.turn][1] * (0.6 + this.r() * 0.8); this.begin(list[this.turn][0], now); }
  step(px: number, py: number, pz: number, world: Collision) {
    if (this.def.pose === 'sit' || this.def.pose === 'sittalk') return;
    let gx = this.def.at[0], gz = this.def.at[1];
    const ex = gx - px, ez = gz - pz, d = Math.hypot(ex, ez);
    if (Math.abs(py - this.y) < 1.5 && d < SPACE + 0.08) { const k = d > 0.01 ? (SPACE + 0.08) / d : 0; gx = px + (k ? ex * k : 0.7); gz = pz + ez * k; }
    if (Math.hypot(gx - this.x, gz - this.z) < 0.002) return;
    const free = world.resolve(gx, gz, this.y); if (free) { this.x += (free[0] - this.x) * 0.16; this.z += (free[1] - this.z) * 0.16; }
  }
}

/** People talking together: one speaks, the others listen, then someone else takes over. */
class Talk {
  private until = 0; private speaker = 0;
  constructor(readonly members: Stander[], private r: () => number) { this.speaker = Math.floor(r() * members.length); }
  step(now: number) {
    if (now < this.until) return;
    this.until = now + 4 + this.r() * 7; const n = this.members.length; if (n > 1) this.speaker = (this.speaker + 1 + Math.floor(this.r() * (n - 1))) % n;
    this.members.forEach((m, i) => m.begin(i === this.speaker ? 'talk' : 'listen', now));
  }
}

export class Crowd {
  readonly walkers: Person[] = []; readonly standers: Stander[] = []; time = 0;
  private all: Spot[]; private talks: Talk[] = [];
  constructor(layout: Layout, private world: Collision, seats: { kind: string; at: number[]; turn?: number }[] = []) {
    layout.people.forEach((d, i) => { const first = this.walkers.length; for (let n = 0; n < (d.count ?? 1); n++) this.walkers.push(new Person(d, world, i, n, (d.count ?? 1) > 3 && (n === 3 || n === 6) ? this.walkers[first + n - 2] : null)); });
    const spots: SpotDef[] = [...(layout.spots ?? [])], r = rng(77);
    for (const s of seats) for (const u of SEATS[s.kind] ?? []) {
      if (r() < 0.45) continue;
      const turn = s.turn ?? 180, a = (turn * Math.PI) / 180; spots.push({ at: [s.at[0] + Math.cos(a) * u, s.at[2] + Math.sin(a) * u, s.at[1]], heading: turn, pose: r() < 0.5 ? 'sittalk' : 'sit' });
    }
    spots.forEach((d, i) => { const s = new Stander(d, i); if (d.pose !== 'sit' && d.pose !== 'sittalk') s.y = world.ground(s.x, s.z, s.y + 0.6)?.y ?? s.y; this.standers.push(s); }); this.all = [...this.walkers, ...this.standers];
    const left = this.standers.filter((s) => s.def.pose === 'talk');
    while (left.length) { const a = left.pop()!, group = [a]; for (let i = left.length - 1; i >= 0; i--) if (Math.hypot(left[i].x - a.x, left[i].z - a.z) < 2) group.push(...left.splice(i, 1)); this.talks.push(new Talk(group, r)); }
  }
  step(px: number, py: number, pz: number) { this.time += TICK; for (const p of this.walkers) p.step(px, py, pz, this.all); for (const p of this.standers) { p.step(px, py, pz, this.world); if (p.def.pose !== 'talk') p.live(this.time); } for (const t of this.talks) t.step(this.time); }
}
