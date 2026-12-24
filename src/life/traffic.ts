/** Vehicles on the roads and parked beside them. India drives on the left. */
import type { Layout } from '../core/layout';
import { rng } from '../core/geom';

export type VehicleKind = 'sedan' | 'hatch' | 'tall' | 'suv' | 'carrier' | 'bus' | 'auto' | 'scooter' | 'motorbike';
export interface Rider { who: string; dye: number; seat: 'scooter' | 'bike' | 'pillion' | 'auto' | 'fare'; /** Metres to the left of the usual place. */ shift: number }
export interface Vehicle {
  kind: VehicleKind; x: number; y: number; z: number; dx: number; dz: number; speed: number; u: number; dir: 1 | -1; lane: number;
  /** Metres left of the road's middle line, seen the way it drives; where it is heading for; and how fast it is moving across. */ off: number; want: number; slide: number;
  push: number; rolled: number; paint: string; riders: Rider[]; heading: number; pitch: number; lean: number; cruise: number; /** How long someone has been pressed against its front half, in seconds, on a road you can walk on. */ held?: number;
}
/** Length, height and width in metres. */
export const SIZE: Record<VehicleKind, [number, number, number]> = { sedan: [4, 1.52, 1.74], hatch: [3.86, 1.53, 1.74], tall: [3.57, 1.59, 1.53], suv: [4.3, 1.64, 1.79], carrier: [4.74, 1.8, 1.83], bus: [12, 3.05, 2.55], auto: [2.64, 1.71, 1.3], scooter: [1.86, 1.15, 0.7], motorbike: [1.9, 1.15, 0.74] };
const TWO = (k: VehicleKind) => k === 'scooter' || k === 'motorbike';

/** Unit vector to the left of a direction of travel, seen from above (x east, z south). */
export const leftOf = (dx: number, dz: number): [number, number] => [dz, -dx];

const MIX: VehicleKind[] = ['hatch', 'motorbike', 'auto', 'sedan', 'scooter', 'tall', 'motorbike', 'suv', 'auto', 'hatch', 'scooter', 'carrier', 'motorbike', 'sedan', 'bus', 'hatch', 'auto', 'motorbike', 'suv', 'tall'];
const SLOW_MIX: VehicleKind[] = ['scooter', 'auto', 'hatch', 'motorbike', 'sedan', 'auto'];
const CAR_PAINT = ['#d6d7d6', '#d9d9d6', '#a9adb0', '#d6d7d6', '#5c6165', '#17181a', '#d4d5d3', '#6b1917', '#2c3f63', '#b9bcbd', '#dcdcd8', '#6d5a48', '#3d4347', '#d6d7d6'];
const BIKE_PAINT = ['#141416', '#17181b', '#6f1a1d', '#1f2f4d', '#141416', '#54585c', '#c9cacb', '#141416'], BUS_PAINT = ['#b3312b', '#2e7d46', '#2f6db5', '#d9702a'];

function dressed(kind: VehicleKind, r: () => number): { paint: string; riders: Rider[] } {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], who = (name: string, seat: Rider['seat'], shift = 0): Rider => ({ who: name, dye: Math.floor(r() * 8), seat, shift });
  if (kind === 'auto') {
    const riders = [who('auto-driver', 'auto')], n = r() < 0.3 ? 0 : r() < 0.55 ? 1 : 2, fares = ['student-tee', 'girl-tee', 'girl-shirt', 'student-check', 'polo'], first = Math.floor(r() * 5);
    for (let i = 0; i < n; i++) riders.push(who(fares[(first + i) % 5], 'fare', n === 1 ? (r() < 0.5 ? 0.2 : -0.2) : i ? 0.25 : -0.25));
    return { paint: '#ffffff', riders };
  }
  if (kind === 'scooter') return { paint: pick(BIKE_PAINT), riders: [who(pick(['girl-rider', 'courier', 'rider', 'girl-rider']), 'scooter')] };
  if (kind === 'motorbike') { const riders = [who(pick(['rider', 'rider', 'courier']), 'bike')]; if (r() < 0.35) riders.push(who(pick(['student-check', 'girl-shirt']), 'pillion')); return { paint: pick(BIKE_PAINT), riders }; }
  return { paint: kind === 'bus' ? pick(BUS_PAINT) : kind === 'carrier' ? pick(['#d6d7d6', '#d6d7d6', '#a9adb0']) : pick(CAR_PAINT), riders: [] };
}

type Road = Layout['roads'][number];
/** Metres sideways per step of 1/60 s while pressed against a stopped vehicle. */
const STEP_ROUND = 0.02;
interface Stream { road: Road; dir: 1 | -1; len: number; lanes: number; inner: number; width: number; list: Vehicle[] }
export interface Walker { x: number; y: number; z: number }

export class Traffic {
  readonly vehicles: Vehicle[] = []; readonly parked: Vehicle[] = [];
  private streams: Stream[] = [];
  constructor(layout: Layout) {
    const r = rng(3);
    for (const road of layout.roads) {
      const [a, b] = road.path, len = Math.hypot(b[0] - a[0], b[1] - a[1]), lanes = road.lanes ?? 3;
      for (const dir of road.oneway ? [road.oneway as 1 | -1] : ([1, -1] as const)) {
        const inner = road.oneway ? -road.width / 2 : road.median / 2, s: Stream = { road, dir, len, lanes, inner, width: (road.width / 2 - inner) / lanes, list: [] }, mix = road.walk ? SLOW_MIX : MIX;
        for (let lane = 0; lane < lanes; lane++) {
          // Uneven gaps, tighter for two-wheelers.
          let u = r() * 12;
          for (let i = lane * 7 + (dir > 0 ? 0 : 3); u < len - 12; i++) {
            const kind = mix[i % mix.length]; if (kind === 'bus' && lane > 1) continue;
            const top = road.speed ?? { bus: 9.5, auto: 10, scooter: 11.5, motorbike: 13, sedan: 14, hatch: 13.5, tall: 12.5, suv: 14.5, carrier: 13 }[kind], cruise = top * (0.9 + r() * 0.2) * (road.speed ? 1 : 1 + (lanes - 1 - lane) * 0.05);
            const mid = this.middle(s, lane) + (TWO(kind) ? (r() - 0.5) * 1.1 : (r() - 0.5) * 0.35);
            const v: Vehicle = { kind, dir, lane, u, speed: cruise * 0.9, cruise, x: 0, y: road.y, z: 0, dx: 0, dz: 0, off: mid, want: mid, slide: 0, push: 0, rolled: r() * 9, heading: 0, pitch: 0, lean: 0, ...dressed(kind, r) };
            this.vehicles.push(v); s.list.push(v); u += SIZE[kind][0] + (road.walk ? 38 + r() * 25 : (TWO(kind) ? 7 : 11) + r() * 17);
          }
        }
        this.streams.push(s);
      }
    }
    (layout.parked ?? []).forEach((p, i) => {
      const kind = p.kind as VehicleKind, h = (-p.heading * Math.PI) / 180, k = rng(i * 91 + 7), d = dressed(kind, k), two = TWO(kind);
      this.parked.push({ kind, x: p.at[0], y: p.at[2] ?? 0, z: p.at[1], dx: -Math.sin(h), dz: -Math.cos(h), speed: 0, cruise: 0, u: 0, dir: 1, lane: 0, off: 0, want: 0, slide: 0, push: 0, rolled: k() * 5, heading: h, pitch: 0, lean: two ? 0.13 + k() * 0.04 : 0, paint: d.paint, riders: p.driver ? d.riders.slice(0, 1) : [] });
    });
    this.place();
  }
  /** Lane 0 is the slow one, next to the kerb on the left. */
  private middle(s: Stream, lane: number) { return s.inner + s.width * (s.lanes - 0.5 - lane); }

  /** `walkers` are people who may be on a road you can walk on. */
  step(dt: number, walkers: readonly Walker[] = []) { for (let left = dt; left > 1e-6; left -= 0.05) this.move(Math.min(left, 0.05), walkers); this.place(); }

  private move(dt: number, walkers: readonly Walker[]) {
    for (const s of this.streams) {
      const { list, len, road } = s;
      for (const v of list) {
        const [l, , w] = SIZE[v.kind], two = TWO(v.kind);
        let gap = 1e9, lead = 0, ahead: Vehicle | null = null;
        for (const o of list) {
          if (o === v) continue;
          const [ol, , ow] = SIZE[o.kind], d = (((o.u - v.u) % len) + len) % len;
          if (d > 60 || Math.min(Math.abs(o.off - v.off), Math.abs(o.off - v.want)) > (w + ow) / 2 + 0.22) continue;
          const g = d - (l + ol) / 2; if (g < gap) { gap = g; lead = o.speed; ahead = o; }
        }
        // Look for a clear strip when stuck behind something slower.
        if (ahead && v.speed > 3 && lead < v.cruise - 0.8 && gap < v.speed * 1.8 && Math.abs(v.want - v.off) < 0.15 && !road.walk) for (const go of [-s.width, s.width, ...(two ? [-1.3, 1.3] : [])]) {
          const to = v.off + go; if (to - w / 2 < s.inner + 0.25 || to + w / 2 > road.width / 2 - 0.3) continue;
          // Nobody may be on the strip it moves to, on the way there, or moving there themselves.
          const lo = Math.min(v.off, to) - w / 2 - 0.35, hi = Math.max(v.off, to) + w / 2 + 0.35;
          if (list.every((o) => { const ow = SIZE[o.kind][2] / 2; if (o === v || Math.max(o.off, o.want) + ow < lo || Math.min(o.off, o.want) - ow > hi) return true; const d = ((((o.u - v.u) % len) + len * 1.5) % len) - len / 2, q = (l + SIZE[o.kind][0]) / 2; return d > 0 ? d > q + 5 + v.speed * 0.5 : -d > q + 3 + Math.max(0, o.speed - v.speed + 1) * 3.2; })) { v.want = to; break; }
        }
        // However late it is noticed, nobody drives into the back of anybody.
        let limit = gap < 1e8 ? Math.sqrt(lead * lead + 14 * Math.max(0, gap - 0.6)) : 1e9; if (gap < 0.5) limit = Math.min(limit, Math.max(0, lead - 0.6));
        if (road.walk) for (const p of walkers) {
          if (Math.abs(p.y - road.y) > 1) continue;
          const rx = p.x - v.x, rz = p.z - v.z, along = rx * v.dx + rz * v.dz, across = Math.abs(rx * v.dz - rz * v.dx);
          if (along < 0 || along > 14 || across > w / 2 + 0.45) continue;
          const g = along - l / 2 - 1.1; if (g < gap) { gap = g; lead = 0; } limit = Math.min(limit, Math.sqrt(Math.max(0, g) * 7));
        }
        // Keep a gap that grows with speed, close up gently, brake in good time.
        const rest = two ? 1.2 : 1.8, wish = rest + Math.max(0, v.speed * 0.95 + (v.speed * (v.speed - lead)) / (2 * Math.sqrt(1.5 * 2.4)));
        const push = 1.5 * (1 - (v.speed / v.cruise) ** 4 - (gap < 1e8 ? (wish / Math.max(gap, 0.3)) ** 2 : 0));
        let speed = Math.min(limit, Math.max(0, v.speed + Math.max(-6, push) * dt));
        if (v.held) {
          v.held = Math.max(0, v.held - dt * 0.3);
          // Where there is no room to step round, the driver backs up, and so does anyone close behind.
          if (v.held > 1.2) {
            let room = 1e9, next: Vehicle | null = null; for (const o of list) if (o !== v) { const g = (((v.u - o.u) % len) + len) % len - (l + SIZE[o.kind][0]) / 2; if (g < room) { room = g; next = o; } }
            if (next && room < 2.5) next.held = Math.max(next.held ?? 0, v.held);
            speed = room > 0.8 ? -0.9 : 0;
          }
        }; v.push += ((speed - v.speed) / dt - v.push) * Math.min(1, dt * 4); v.speed = speed;
        v.u = (v.u + speed * dt + len) % len; v.rolled += speed * dt;
        // Drift across, never faster than the wheels allow.
        const slide = Math.max(-1, Math.min(1, (v.want - v.off) * 0.9)) * Math.min(1, speed / 6), was = v.slide; v.slide += (slide - v.slide) * Math.min(1, dt * 2.5); v.off += v.slide * dt;
        v.lean += ((two ? Math.max(-0.22, Math.min(0.22, ((v.slide - was) / dt) * 0.12)) : 0) - v.lean) * Math.min(1, dt * 5); v.pitch = two ? 0 : Math.max(-0.02, Math.min(0.012, v.push * 0.006));
      }
    }
  }
  private place() {
    for (const { road, len, dir, list } of this.streams) {
      const [a, b] = road.path, ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, [lx, lz] = leftOf(ux * dir, uz * dir);
      for (const v of list) {
        v.dx = ux * dir; v.dz = uz * dir; const s = dir > 0 ? v.u : len - v.u; v.x = a[0] + ux * s + lx * v.off; v.z = a[1] + uz * s + lz * v.off;
        v.heading = Math.atan2(-v.dx, -v.dz) + Math.atan2(v.slide, Math.max(v.speed, 2.5));
      }
    }
  }
  /** Moves someone out of any moving vehicle they are standing in, and a little sideways at its nose or tail so they step round it. Returns null when they are clear. */
  clear(x: number, y: number, z: number, r: number): [number, number] | null {
    for (const { road, list } of this.streams) if (road.walk && Math.abs(y - road.y) < 1) for (const v of list) {
      const [l, , w] = SIZE[v.kind], rx = x - v.x, rz = z - v.z, along = rx * v.dx + rz * v.dz, left = rx * v.dz - rz * v.dx, da = l / 2 + r - Math.abs(along), ds = w / 2 + r - Math.abs(left);
      if (da <= 0 || ds <= 0) continue;
      const side = Math.sign(left || 1), nose = Math.sign(along || 1); if (nose > 0) v.held = Math.min(3, (v.held ?? 0) + (ds >= da ? 1 : 0.6) / 60);
      return ds < da ? [x + v.dz * ds * side, z - v.dx * ds * side] : [x + v.dx * da * nose + v.dz * STEP_ROUND * side, z + v.dz * da * nose - v.dx * STEP_ROUND * side];
    }
    return null;
  }
}
