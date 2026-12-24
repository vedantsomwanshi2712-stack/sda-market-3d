import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts, type Layout } from '../src/core/layout';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Player, type Footfall } from '../src/player/player';
import { Autopilot } from '../src/core/autopilot';
import { Person } from '../src/life/crowd';
import { Traffic } from '../src/life/traffic';
import { FollowCamera } from '../src/player/follow';
import { PerspectiveCamera } from 'three';
import { WALK } from '../src/core/config';

const world = new Collision(build(layouts.standin));
const DT = 1 / 60, go = { forward: 1, right: 0, jog: false, yaw: 0 }, stop = { ...go, forward: 0 };
function player(x: number, y: number, z: number) {
  const p = new Player(world), falls: Footfall[] = []; p.teleport(x, y, z); p.onFootfall = (f) => falls.push(f);
  return { p, falls, run: (input: typeof go, secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) p.step(input); } };
}

test('reaches normal speed in about 0.22 s, without overshooting', () => {
  const { p } = player(0, 0, 5); let t = 0, top = 0;
  while (p.speed < WALK.walkSpeed * 0.95 && t < 60) { p.step(go); t++; }
  for (let i = 0; i < 60; i++) { p.step(go); top = Math.max(top, p.speed); }
  assert.ok(t * DT > 0.15 && t * DT < 0.28, `${t * DT}`); assert.ok(Math.abs(top - WALK.walkSpeed) < 0.005, `${top}`);
});

test('stops in about 0.18 s and then stays exactly still', () => {
  const { p, run } = player(0, 0, 5); run(go, 1); let t = 0;
  while (p.speed > WALK.walkSpeed * 0.05) { p.step(stop); t++; }
  assert.ok(t * DT > 0.1 && t * DT < 0.24, `${t * DT}`);
  run(stop, 0.3); const z = p.z; run(stop, 2); assert.equal(p.z, z); assert.equal(p.bob, 0);
});

test('jog, diagonal and backward speeds', () => {
  const speed = (i: Partial<typeof go>) => { const { p, run } = player(0, 0, 5); run({ ...go, ...i }, 1); return p.speed; };
  assert.ok(Math.abs(speed({ jog: true }) - WALK.jogSpeed) < 0.01);
  assert.ok(Math.abs(speed({ right: 1 }) - WALK.walkSpeed) < 0.01);
  const back = speed({ forward: -1 }); assert.ok(Math.abs(back - WALK.walkSpeed * WALK.backFactor) < 0.02, `${back}`);
});

test('steps are taken at about 60% speed', () => {
  const { p } = player(0, 0, -11); const v: number[] = [];
  for (let i = 0; i < 600; i++) { p.step(go); if (p.ground.tread > 5 && p.ground.tread < 11) v.push(p.speed); }
  const mean = v.reduce((a, b) => a + b, 0) / v.length; assert.ok(Math.abs(mean / WALK.walkSpeed - 0.6) < 0.03, `${mean}`);
});

test('on flat ground feet land at an even, natural rhythm, and stop when you stop', () => {
  // Strolling gives 1.9 landings a second, 0.74 m apart. Faster speeds lengthen the stride as well as the rhythm.
  const measure = (forward: number, secs: number) => {
    const { falls, run } = player(0, 0, 11); run({ ...go, forward }, 1); falls.length = 0; run({ ...go, forward }, secs);
    return (falls.length - 1) / ((falls[falls.length - 1].tick - falls[0].tick) * DT);
  };
  const stroll = measure(WALK.strollSpeed / WALK.walkSpeed, 5), normal = measure(1, 1.5); // short enough to stay clear of the steps
  assert.ok(Math.abs(stroll - 1.9) < 0.05 && Math.abs(1.4 / stroll - 0.74) < 0.02, `${stroll}`);
  assert.ok(normal > 3.45 && normal < 3.85, `${normal}`);
  const { falls, run } = player(0, 0, 11); run(go, 1); falls.length = 0; run(go, 1.5);
  const gaps = falls.slice(1).map((f, i) => (f.tick - falls[i].tick) * DT);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.02);
  assert.ok(falls.every((f, i) => i === 0 || f.foot !== falls[i - 1].foot));
  run(stop, 0.2); falls.length = 0; run(stop, 5); assert.equal(falls.length, 0);
});

test('the head is lowest at the moment a foot lands', () => {
  const { p, run } = player(0, 0, 11); run(go, 1);
  const low: number[] = [], land: number[] = []; let a = p.pose().bobY, b = a; p.onFootfall = (f) => land.push(f.tick);
  for (let i = 0; i < 240; i++) { p.step(go); const c = p.pose().bobY; if (b < a && b <= c) low.push(p.tick - 1); a = b; b = c; }
  assert.ok(land.length > 7);
  for (const t of land.slice(1, -1)) assert.ok(low.some((l) => Math.abs(l - t) <= 1), `no dip near tick ${t}`);
});

for (const down of [true, false]) for (const jog of [false, true]) test(`feet land on the treads going ${down ? 'down' : 'up'}, ${jog ? 'jogging' : 'walking'}`, () => {
  const { p, falls } = player(0, down ? 0 : -3.9, down ? -9 : -24.5), input = { ...go, jog, yaw: down ? 0 : Math.PI };
  const edges: number[] = []; let last = -1, n = 0;
  while ((down ? p.z > -23 : p.z < -10.5) && n++ < 2000) {
    const y = p.y; p.step(input); if (Math.abs(p.y - y) > 0.01) edges.push(p.tick); last = p.tick;
  }
  assert.ok(n < 2000); assert.equal(edges.length, 26); assert.ok(last > 0);
  // Every landing on the steps must meet a step edge, three treads at a time at normal speed and four with Shift.
  const on = falls.filter((f) => f.onSteps), far = on.slice(1).map((f) => Math.min(...edges.map((t) => Math.abs(t - f.tick))));
  assert.ok(far.every((d) => d <= 3), `worst ${Math.max(...far)} ticks from an edge`);
  assert.ok(jog ? on.length >= 4 && on.length <= 8 : on.length >= 6 && on.length <= 10, `${on.length}`);
});

test('the view glides over steps instead of jolting', () => {
  for (const [y, z, yaw] of [[0, -11, 0], [-3.9, -23, Math.PI]]) {
    const { p } = player(0, y, z); let prev = p.camY, dPrev = 0, worst = 0, jolt = 0, wrongWay = 0;
    for (let i = 0; i < 900; i++) {
      p.step({ ...go, yaw }); const d = p.camY - prev; prev = p.camY;
      worst = Math.max(worst, Math.abs(d)); jolt = Math.max(jolt, Math.abs(d - dPrev)); dPrev = d;
      if (yaw === 0 ? d > 1e-4 : d < -1e-4) wrongWay++;
    }
    // A raw step would move the view 0.15 m in one tick. Going down an even slope at this speed moves it 0.029.
    assert.ok(worst < (WALK.walkSpeed * WALK.stairFactor * 0.5 * DT) * 1.25, `moves ${worst}`); assert.ok(jolt < 0.0065, `jolts ${jolt}`); assert.equal(wrongWay, 0);
  }
});

test('walking into a wall at an angle slides along it', () => {
  const { p, run } = player(-28, 0, -2); run({ ...go, yaw: Math.PI / 4 }, 2); const z = p.z; run({ ...go, yaw: Math.PI / 4 }, 1);
  assert.ok(Math.abs(z - p.z - WALK.walkSpeed * Math.SQRT1_2) < 0.05, `${z - p.z}`);
});

test('pushing straight at a wall makes no footsteps', () => {
  const { falls, run } = player(-28, 0, -10); run({ ...go, yaw: Math.PI / 2 }, 3); falls.length = 0; run({ ...go, yaw: Math.PI / 2 }, 3); assert.equal(falls.length, 0);
});

test('the road and the passage beneath it are separate levels', () => {
  assert.equal(world.ground(0, -40, -3.9)!.y, -3.9);
  const above = world.ground(0, -40, 0)!; assert.equal(above.y, -0.15); assert.equal(above.walk, false);
});

test('people give way: walking at one head-on costs almost no time', () => {
  const p = new Player(world), person = new Person({ path: [[0, -76], [0, -58]], speed: 1.2 }, world, 0); p.teleport(0, 0, -60);
  let close = Infinity, t = 0;
  for (; t < 900 && p.z > -74; t++) { p.step(go); person.step(p.x, p.y, p.z); close = Math.min(close, Math.hypot(p.x - person.x, p.z - person.z)); }
  assert.ok(t * DT < 14 / WALK.walkSpeed + 0.8, `${t * DT}`); assert.ok(close > 0.35, `${close}`);
});

test('the third-person camera is never left inside a wall, the ground or a ceiling', () => {
  const follow = new FollowCamera(world), cam = new PerspectiveCamera(), pilot = new Autopilot(layouts.standin.route), p = new Player(world); p.teleport(0, 0, 5);
  let nearest = Infinity;
  for (let t = 0; t < 60 * 90 && !pilot.done; t++) {
    p.step(pilot.next(p)); if (t % 5) continue;
    for (const turn of [0, 1.3, 2.6, 3.9, 5.2]) for (const pitch of [-1, 0, 0.7]) {
      follow.place(cam, p.pose(), pilot.yaw + turn, pitch, 1 / 60); nearest = Math.min(nearest, follow.distance);
      if (follow.distance > 0.1) assert.ok(!world.cameraBlocked(cam.position.x, cam.position.y, cam.position.z, 0.1), `at ${cam.position.toArray()}`);
    }
  }
  assert.ok(pilot.done);
});

test('traffic keeps left', () => {
  const t = new Traffic(layouts.standin); t.step(3);
  for (const v of t.vehicles) { if (v.dx > 0) assert.ok(v.z < -41, 'eastbound is on the north side'); else assert.ok(v.z > -41, 'westbound is on the south side'); }
});

test('a layout turned to a different angle still walks from end to end', () => {
  const turn = (deg: number): Layout => {
    const l = structuredClone(layouts.standin), c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
    const r = ([x, z, ...rest]: number[]) => [x * c - z * s, x * s + z * c, ...rest];
    const area = (a: { rect?: number[]; poly?: number[][] }) => { if (a.rect) { const [x0, z0, x1, z1] = a.rect; a.poly = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; delete a.rect; } a.poly = a.poly!.map(r); };
    [...l.grounds, ...l.patches, ...l.blocks, ...l.masses, ...l.passages].forEach(area);
    for (const x of [...l.stairs, ...l.ramps]) { x.top = r(x.top); x.heading += deg; }
    for (const x of [...l.roads, ...l.walls, ...l.fences]) x.path = x.path.map(r);
    l.gates = []; l.trees = l.trees.map(r); l.props = []; l.route = l.route.map(r);
    return l;
  };
  const l = turn(23), w = new Collision(build(l)), p = new Player(w), pilot = new Autopilot(l.route); p.teleport(l.route[0][0], 0, l.route[0][1]);
  let t = 0; for (; t < 60 * 200 && !pilot.done; t++) p.step(pilot.next(p));
  assert.ok(pilot.done, `stopped at ${p.x}, ${p.y}, ${p.z}`); assert.ok(WALK.radius > 0);
});
