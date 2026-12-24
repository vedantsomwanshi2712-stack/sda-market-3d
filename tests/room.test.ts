import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../src/core/layout';
import { TICK } from '../src/core/config';
import { Autopilot } from '../src/core/autopilot';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Player } from '../src/player/player';
import { CHAIRS, F, indoors, LUMPS, STOOLS, TABLES, toMap } from '../src/rooms/plan';

const world = new Collision(build(layouts.real)), p = new Player(world);
/** Room places on the way in: the lane, the doorway, the top of the stairs, past the bar to the windows, then the corner seats. */
const IN = [[0.8, 2.2], [0.8, 0.1], [0.8, -7.5], [2.3, -7.4], [4.45, -7.2], [4.45, -4], [4.45, -0.8], [4.45, -7.2], [4.4, -9.6], [4.3, -10.5]];

test('you can walk from the lane up to Helter Skelter, round the room and back down', () => {
  for (const jog of [false, true]) for (const way of [IN, [...IN].reverse()]) {
    const route = way.map(([x, z]) => toMap(x, z)); p.teleport(route[0][0], way === IN ? 0 : F, route[0][1]); const pilot = new Autopilot(route, jog); let t = 0;
    for (; t < 60 / TICK && !pilot.done; t++) { p.step(pilot.next(p)); if (p.y > 0.4) assert.ok(indoors(p.x, p.y, p.z), `outside at ${p.x}, ${p.y}, ${p.z}`); }
    assert.ok(pilot.done, `stopped at point ${pilot.i}, height ${p.y.toFixed(2)}`); assert.ok(Math.abs(p.y - (way === IN ? F : 0)) < 0.01);
  }
});

test('the furniture does not overlap', () => {
  const solid = [...TABLES.map((t) => [t.x - t.w / 2, t.x + t.w / 2, t.z - t.d / 2, t.z + t.d / 2]), ...CHAIRS.map((c) => [c.x - 0.2, c.x + 0.2, c.z - 0.2, c.z + 0.2]), ...STOOLS.map(([x, z]) => [x - 0.16, x + 0.16, z - 0.16, z + 0.16])];
  solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => assert.ok(!(a[0] < b[1] - 0.12 && b[0] < a[1] - 0.12 && a[2] < b[3] - 0.12 && b[2] < a[3] - 0.12), `${a} and ${b}`)));
  assert.ok(LUMPS.every((l) => l.box[0] < l.box[1] && l.box[2] < l.box[3] && l.y0 < l.y1));
});
