import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../src/core/layout';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Crowd } from '../src/life/crowd';
import { Player } from '../src/player/player';
import { WALK } from '../src/core/config';
import { SIZE, Traffic, type Vehicle } from '../src/life/traffic';

const layout = layouts.real, built = build(layout), world = new Collision(built);
/** How far two vehicles overlap along and across the first one's direction; both positive means they touch. */
const touch = (a: Vehicle, b: Vehicle) => {
  const rx = b.x - a.x, rz = b.z - a.z, along = Math.abs(rx * a.dx + rz * a.dz), across = Math.abs(rx * a.dz - rz * a.dx);
  return Math.min((SIZE[a.kind][0] + SIZE[b.kind][0]) / 2 - along, (SIZE[a.kind][2] + SIZE[b.kind][2]) / 2 - across);
};

test('traffic keeps moving for five minutes without vehicles driving through each other', () => {
  const t = new Traffic(layout); let worst = 0, who = '';
  for (let s = 0; s < 300 * 20; s++) {
    t.step(0.05); if (s % 10) continue;
    for (let i = 0; i < t.vehicles.length; i++) for (let j = i + 1; j < t.vehicles.length; j++) { const a = t.vehicles[i], b = t.vehicles[j]; if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 18) continue; const d = touch(a, b); if (d > worst) { worst = d; who = `${a.kind} and ${b.kind} at ${s / 20} s`; } }
  }
  assert.ok(worst < 0.12, `${worst.toFixed(2)} m: ${who}`);
  const fast = t.vehicles.filter((v) => v.cruise > 6), mean = fast.reduce((a, v) => a + v.speed, 0) / fast.length; assert.ok(mean > 7 && mean < 14, `average ${mean}`);
});

test('traffic on the real roads keeps left', () => {
  const t = new Traffic(layout), side = (id: string) => layout.roads.find((r) => r.id === id)!;
  for (const v of t.vehicles) {
    const west = v.dx < 0, road = side(west ? 'ring-road-west' : 'ring-road-east'), other = side(west ? 'ring-road-east' : 'ring-road-west');
    if (v.cruise < 6) continue;
    // Standing in the vehicle and facing forward, the other carriageway is on the right.
    const mid = (r: typeof road) => [(r.path[0][0] + r.path[1][0]) / 2, (r.path[0][1] + r.path[1][1]) / 2], [ox, oz] = mid(other), [mx, mz] = mid(road);
    assert.ok((ox - mx) * v.dz - (oz - mz) * v.dx < 0);
  }
});

test('parked vehicles stand clear of each other', () => {
  const t = new Traffic(layout);
  for (const a of t.parked) for (const b of t.parked) if (a !== b) assert.ok(touch(a, b) < 0.12, `${a.kind} and ${b.kind} near ${a.x.toFixed(1)}, ${a.z.toFixed(1)}: ${touch(a, b).toFixed(2)}`);
});

test('slow vehicles stop for someone standing in the service road', () => {
  const t = new Traffic(layout), road = layout.roads.find((r) => r.walk)!, [a, b] = road.path, me = { x: a[0] + (b[0] - a[0]) * 0.42, y: road.y, z: a[1] + (b[1] - a[1]) * 0.42 };
  let closest = Infinity;
  for (let s = 0; s < 60 * 20; s++) { t.step(0.05, [me]); if (s > 200) for (const v of t.vehicles) if (v.cruise < 6) closest = Math.min(closest, Math.hypot(v.x - me.x, v.z - me.z) - SIZE[v.kind][0] / 2); }
  assert.ok(closest > 0.4 && closest < 12, `${closest}`);
});

test('walkers keep walking for three minutes, on the ground and clear of walls', () => {
  const crowd = new Crowd(layout, world, built.dressing.street.pieces), from = crowd.walkers.map((p) => p.gone); let stuck = 0;
  for (let s = 0; s < 180 * 60; s++) crowd.step(0, 0, 999);
  crowd.walkers.forEach((p, i) => {
    if (p.gone - from[i] < 60) { stuck++; console.log(`${p.who} on path ${layout.people.indexOf(p.def)} only walked ${(p.gone - from[i]).toFixed(0)} m, now at ${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}`); }
    const g = world.ground(p.x, p.z, p.y); assert.ok(g && Math.abs(g.y - p.y) < 0.2, `${p.who} is off the ground at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  });
  assert.equal(stuck, 0);
  for (const s of crowd.standers) if (!s.def.pose.startsWith('sit')) assert.ok(world.resolve(s.x, s.z, s.y) && Math.hypot(world.resolve(s.x, s.z, s.y)![0] - s.x, world.resolve(s.x, s.z, s.y)![1] - s.z) < 0.15, `${s.who} stands inside something at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('parked vehicles and standing people are level with the ground under them', () => {
  for (const v of new Traffic(layout).parked) {
    const [l, , w] = SIZE[v.kind];
    for (const a of [-0.45, 0, 0.45]) for (const e of [-0.45, 0, 0.45]) {
      const x = v.x + v.dx * l * a - v.dz * w * e, z = v.z + v.dz * l * a + v.dx * w * e, g = world.ground(x, z, v.y + 0.7);
      assert.ok(!g || Math.abs(g.y - v.y) < 0.05, `${v.kind} at ${v.x.toFixed(1)}, ${v.z.toFixed(1)} is at ${v.y} but the ground is at ${g?.y}`);
    }
  }
  for (const s of new Crowd(layout, world, built.dressing.street.pieces).standers) {
    if (s.def.pose.startsWith('sit')) continue;
    assert.ok(Math.abs((world.ground(s.x, s.z, s.y + 0.3)?.y ?? 9) - s.y) < 0.02, `${s.who} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} is off the ground`);
  }
});

test('nobody and nothing that moves can trap you on the way to the market or back', () => {
  for (const back of [false, true]) for (const wait of [0, 3, 4, 8, 20]) {
    const t = new Traffic(layout), c = new Crowd(layout, world, built.dressing.street.pieces), p = new Player(world), at = layout.points[back ? 'back-lane' : 'gate'].at;
    const route = back ? [...layout.route].reverse().slice(1) : layout.route, live = () => { c.step(p.x, p.y, p.z); t.step(1 / 60, [p, ...c.walkers]); };
    p.teleport(at[0], at[1], at[2]); for (let i = 0; i < wait * 60; i++) live();
    let i = 0;
    for (let n = 0; n < 60 * 110 && i < route.length; n++) {
      const [x, z] = route[i]; if (Math.hypot(x - p.x, z - p.z) < 0.6) { i++; continue; }
      p.step({ forward: 1, right: 0, jog: false, yaw: Math.atan2(-(x - p.x), -(z - p.z)) }); live();
      const out = t.clear(p.x, p.y, p.z, WALK.radius), free = out && world.resolve(out[0], out[1], p.y); if (free) [p.x, p.z] = free;
    }
    assert.ok(i === route.length, `${back ? 'back' : 'out'} after ${wait} s: held up at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});

test('no tree stands in a subway stairwell', () => {
  const { greens } = JSON.parse(readFileSync('data/street.real.json', 'utf8')) as { greens: { kind: string; at: number[] }[] };
  for (const s of layouts.real.stairs) {
    const h = (s.heading * Math.PI) / 180, long = s.flights.reduce((a, n) => a + n, 0) * s.tread + s.landing;
    for (const g of greens) {
      const dx = g.at[0] - s.top[0], dz = g.at[g.at.length - 1] - s.top[1], along = dx * Math.sin(h) - dz * Math.cos(h), side = dx * Math.cos(h) + dz * Math.sin(h);
      assert.ok(along < -1 || along > long + 0.5 || Math.abs(side) > s.width / 2 + 0.3, `${g.kind} at ${g.at} stands in ${s.id}`);
    }
  }
});
