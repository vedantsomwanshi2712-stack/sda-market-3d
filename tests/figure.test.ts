import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WALK } from '../src/core/config';
import { layouts } from '../src/core/layout';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Player } from '../src/player/player';
import { Autopilot } from '../src/core/autopilot';
import { Figure, flight, mixFor } from '../src/render/figure';

/** Loads the character without its pictures, which need a browser. */
async function load() {
  Object.assign(globalThis, { ProgressEvent: class {} });
  const file = readFileSync('src/assets/person.glb'), n = file.readUInt32LE(12), doc = JSON.parse(file.subarray(20, 20 + n).toString());
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = doc.materials.map((m: { name: string }) => ({ name: m.name }));
  doc.buffers[0].uri = `data:application/octet-stream;base64,${file.subarray(28 + n).toString('base64')}`;
  const { scene, animations } = await new GLTFLoader().parseAsync(JSON.stringify(doc), '');
  return new Figure(scene, animations);
}
const figure = await load();
const rate = (v: number) => WALK.cadence * Math.pow(v / WALK.strollSpeed, WALK.cadenceExponent);
const speeds = [0, 0.4, WALK.strollSpeed, WALK.walkSpeed, WALK.jogSpeed], N = 80;

test('a foot is always on the ground, except between the steps of a run, and never below it', () => {
  for (const v of speeds) for (let i = 0; i < N; i++) {
    const mix = mixFor(v, rate(v || 1)), up = flight(mix, (i / N) * 2); figure.pose(mix, (i / N) * 2); if (v <= WALK.strollSpeed) assert.equal(up, 0);
    // At a sprint the heel is already rising as the leg trails out behind.
    const low = Math.min(figure.low(0), figure.low(1)); assert.ok(low > -0.012 && low < (mix.stretch! > 1.3 ? 0.045 : 0.012) + up * 0.13, `${v} m/s, step ${(i / N) * 2}: lowest foot at ${low}`);
  }
});

test('the character bounces no more than intended', () => {
  for (const [v, limit] of [[WALK.walkSpeed, 0.075], [WALK.jogSpeed, 0.11]]) {
    const h = Array.from({ length: N }, (_, i) => { figure.pose(mixFor(v, rate(v)), (i / N) * 2); return figure.pelvis.getWorldPosition(new THREE.Vector3()).y; });
    const range = Math.max(...h) - Math.min(...h); assert.ok(range > 0.01 && range <= limit, `${v} m/s bounces ${range}`);
  }
});

test('the left foot lands on even counts and the right on odd, and a planted foot does not skate', () => {
  for (const v of speeds.slice(2)) for (const k of [0, 1]) {
    const at = (ph: number) => { figure.pose(mixFor(v, rate(v)), ph); return { low: figure.low(k), z: figure.shoe(k)[1].z }; };
    // In a relaxed walk the shoe swings through only two or three centimetres up.
    assert.ok(at(k - 0.3).low > 0.02, `${v} m/s: foot ${k} is still in the air before landing, at ${at(k - 0.3).low}`);
    assert.ok(at(k + 0.12).low < 0.025, `${v} m/s: foot ${k} is down at ${at(k + 0.12).low}`);
    // From just after landing to mid-stance the foot should go back as fast as the ground does.
    const back = at(k + 0.5).z - at(k + 0.1).z, ground = (0.4 / rate(v)) * v; assert.ok(Math.abs(back - ground) < 0.09, `${v} m/s: foot moves ${back}, ground ${ground}`);
  }
});

test('on the real stairs, feet stand on the steps instead of floating or sinking in', () => {
  const world = new Collision(build(layouts.standin)), p = new Player(world), dt = 1 / 60;
  for (const route of [layouts.standin.route, [...layouts.standin.route].reverse()]) {
    const pilot = new Autopilot(route); let deep = 0, n = 0; const planted: number[] = [], gaps: number[] = [], ease = 1 - Math.exp(-dt / 0.08); let speed = 0, rhythm: number = WALK.cadence, jolt = 0, last = -9, before = 0;
    p.teleport(route[0][0], 0, route[0][1]);
    for (let i = 0; i < 60 * 120 && !pilot.done; i++) {
      const phase = p.phase; p.step(pilot.next(p)); speed += (p.speed - speed) * ease; rhythm += ((p.phase - phase) / dt - rhythm) * ease; if (p.ground.tread < 1) continue;
      figure.root.position.set(p.x, p.camY, p.z); figure.root.rotation.y = Math.atan2(-p.vx, -p.vz);
      const mix = mixFor(speed, rhythm); figure.pose(mix, p.phase, 0, { ground: (x, z) => world.ground(x, z, p.y + 0.45)?.y, base: p.camY, dt });
      const clear = [0, 1].map((k) => Math.min(...figure.shoe(k).map((s) => s.y - (world.ground(s.x, s.z, p.y + 0.45)?.y ?? s.y)))); n++; const m = Math.min(...clear); const hip = figure.pelvis.getWorldPosition(new THREE.Vector3()).y - p.camY; if (last === i - 1) jolt = Math.max(jolt, Math.abs(hip - before)); last = i; before = hip; deep += +(m < -0.05); gaps.push(m); if (!flight(mix, p.phase)) planted.push(m);
    }
    for (const g of [gaps, planted]) g.sort((x, y) => x - y); const mid = planted[planted.length >> 1];
    assert.ok(pilot.done && n > 200 && Math.abs(mid) < 0.025, `usual gap ${mid}`);
    assert.ok(deep === 0 && gaps[0] > -0.03, `sunk in ${deep} of ${n}, deepest ${gaps[0]}`);
    assert.ok(jolt < 0.03, `hips jump ${jolt} m in one frame`);
  }
});

test('when you stop, planted feet stay put and any foot out of place steps home', () => {
  const dt = 1 / 60, p = new Player({ ground: () => flat, resolve: (x: number, z: number) => [x, z], depth: () => 0, nextFlight: () => null } as unknown as Collision), flat = { y: 0, walk: true, glide: 0, surface: 'paving', tread: 0, s: 0 };
  p.teleport(0, 0, 0); let speed = 0, rhythm: number = WALK.cadence; const ease = 1 - Math.exp(-dt / 0.08), feet: { x: number; y: number; z: number }[][] = [];
  for (let i = 0; i < 180; i++) {
    const phase = p.phase; p.step({ forward: i < 90 ? 1 : 0, right: 0, jog: false, yaw: 0 }); speed += (p.speed - speed) * ease; const beat = (p.phase - phase) / dt; if (beat > 0.2 && beat < 8) rhythm += (beat - rhythm) * ease;
    figure.root.position.set(p.x, 0, p.z); figure.root.rotation.y = 0; figure.pose(mixFor(speed, rhythm), p.phase, 0, { ground: () => 0, base: 0, dt }, { forward: 0, side: 0, gaze: 0 });
    feet.push([0, 1].map((k) => figure.shoe(k)[1]));
  }
  // Once the body has stopped, a foot may move only while it is off the ground.
  for (let i = 115; i < 180; i++) for (const k of [0, 1]) {
    const [a, b] = [feet[i - 1][k], feet[i][k]]; if (Math.min(figureLift(a), figureLift(b)) < 0.004) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.012, `foot ${k} slides ${Math.hypot(a.x - b.x, a.z - b.z)} m at frame ${i}`);
  }
  const [l, r] = feet[179]; assert.ok(Math.abs(l.z - r.z) < 0.08, `feet end ${Math.abs(l.z - r.z)} m apart`);
});
/** Height of the ball of a foot above where it rests when standing. */
const figureLift = (p: { y: number }) => p.y;
