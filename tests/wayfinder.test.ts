import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../src/core/layout';
import { build } from '../src/world/build';
import { Collision } from '../src/world/collision';
import { Player } from '../src/player/player';
import { Wayfinder } from '../src/core/wayfinder';

for (const [name, starts] of [['real', ['gate', 'forecourt', 'passage', 'arrival', 'welcome']], ['standin', ['gate', 'passage', 'arrival']]] as const) {
  const layout = layouts[name], world = new Collision(build(layout)), way = new Wayfinder(world, layout.points['market-front']);
  way.work();
  for (const from of starts) test(`${name}: walking where the arrow points leads from ${from} to the market`, () => {
    const p = new Player(world), [x, y, z] = layout.points[from].at; p.teleport(x, y, z);
    const first = way.guide(x, y, z)!, said = new Set<string>(); let walked = 0, ticks = 0, turn = 0;
    // The arrow is refreshed five times a second, as on the screen.
    for (let g = first; !way.arrived(p.x, p.y, p.z); ticks++) {
      assert.ok(ticks < 60 * 150, `held up at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`);
      if (ticks % 12 === 0) { const was = g.yaw; g = way.guide(p.x, p.y, p.z)!; assert.ok(g, 'lost the way'); turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(g.yaw - was), Math.cos(g.yaw - was)))); if (g.steps) said.add(g.steps); }
      const [ax, az] = [p.x, p.z]; p.step({ forward: 1, right: 0, jog: false, yaw: g.yaw }); walked += Math.hypot(p.x - ax, p.z - az);
    }
    assert.ok(Math.abs(walked - first.left) < 6 + first.left * 0.12, `said ${first.left.toFixed(0)} m, walked ${walked.toFixed(0)} m`);
    assert.ok(turn < 1.8, `arrow jumped ${turn.toFixed(2)} rad`);
    if (from === 'gate') assert.deepEqual([...said], ['down', 'up']);
  });
}
