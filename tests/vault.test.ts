import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../src/core/layout';
import { build } from '../src/world/build';
import { vault } from '../src/render/vault';
import { TREES } from '../src/props/tree';

test('spots under trees see less sky than the middle of the main road, and above the roofs the sky is open', () => {
  const b = build(layouts.real), v = vault(b), trees = b.dressing.greens.filter((g) => TREES[g.kind] && (g.scale ?? 1) > 0.8 && Math.abs(g.at[0]) < 80 && g.at[g.at.length - 1] > -150 && g.at[g.at.length - 1] < 30);
  const under = trees.map((g) => v.at(g.at[0] + 1, 1, g.at[g.at.length - 1] + 1)), mean = under.reduce((a, x) => a + x, 0) / under.length;
  let open = 0; for (let x = -40; x <= 40; x += 2) for (let z = -120; z <= 20; z += 2) open = Math.max(open, v.at(x, 1, z));
  assert.ok(mean < 0.45, `under trees: ${mean.toFixed(2)}`); assert.ok(open > 0.8, `most open spot: ${open.toFixed(2)}`);
  for (const [x, z] of [[-60, -20], [0, -60], [50, -100]]) assert.ok(v.at(x, 18.6, z) > 0.4, `high up at ${x}, ${z}`);
});
