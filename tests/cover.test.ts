import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { layouts, type V2 } from '../src/core/layout';
import { inPoly, rng } from '../src/core/geom';
import { build } from '../src/world/build';
import { Cover } from '../src/render/cover';

const built = build(layouts.real), blocks = built.layout.blocks.map((b) => ({ poly: b.poly as V2[], height: b.height })), holes = built.openings.map((o) => o.poly), r = rng(9);
/** Walks along the line of sight and sees whether it meets a building or the ground. */
const clear = (a: Vector3, b: Vector3) => {
  const p = new Vector3(), n = Math.ceil(a.distanceTo(b) / 0.15);
  for (let i = 0; i <= n; i++) { p.lerpVectors(a, b, i / n); if (blocks.some((q) => p.y > 0 && p.y < q.height && inPoly(p.x, p.z, q.poly))) return false; }
  if (a.y * b.y < 0) { p.lerpVectors(a, b, a.y / (a.y - b.y)); if (!holes.some((h) => inPoly(p.x, p.z, h))) return false; }
  return true;
};
const some = (n: number, eyeY: () => number, boxY: () => number) => {
  const cover = new Cover(blocks, holes); let hidden = 0, reallyHidden = 0;
  for (let i = 0; i < n; i++) {
    const eye = new Vector3(-15 + r() * 90, eyeY(), -135 + r() * 135), c = new Vector3(-15 + r() * 90, boxY(), -135 + r() * 135), size = new Vector3(0.5 + r() * 6, 0.5 + r() * 3, 0.5 + r() * 6), box = new Box3().setFromCenterAndSize(c, size);
    if (blocks.some((b) => inPoly(eye.x, eye.z, b.poly))) continue;
    cover.look(new Vector3(0, 900, 0)); cover.look(eye); const said = cover.hides(box); let seen = false;
    // The eye may since have moved a little without anything being worked out again.
    for (let k = 0; k < 60 && !seen; k++) { const t = new Vector3(c.x + (r() - 0.5) * size.x, c.y + (r() - 0.5) * size.y, c.z + (r() - 0.5) * size.z), e = eye.clone().add(new Vector3(r() - 0.5, 0, r() - 0.5).setLength(0.24)); seen = !blocks.some((b) => t.y < b.height && inPoly(t.x, t.z, b.poly)) && clear(e, t); }
    if (said) { hidden++; assert.ok(!seen, `eye ${eye.toArray()} box ${JSON.stringify(box)}`); } if (!seen) reallyHidden++;
  }
  return hidden / Math.max(1, reallyHidden);
};
test('nothing that can be seen is ever left out, up in the market', () => { assert.ok(some(1000, () => 1.6, () => 1 + r() * 8) > 0.4); });
test('nothing that can be seen is ever left out, from the subway or into it', () => { assert.ok(some(300, () => -2.4, () => 3) > 0.8); assert.ok(some(300, () => 1.6, () => -2.6) > 0.8); });
