/** What can be seen of the market from inside: only what shows through the door or the windows over the lane. */
import type { Box3, Vector3 } from 'three';
import { F, ROOM, toRoom } from './plan';

/** The gaps in the lane wall, in the room's frame with y above the lane: x from and to, y from and to. A little larger than they are. */
const D = ROOM.door, PAD = 0.3;
const GAPS = [[D.x0, D.x1, D.sill, D.sill + D.head], [ROOM.windows[0][0], ROOM.windows[ROOM.windows.length - 1][1], F + ROOM.sill, F + ROOM.lintel]].map(([a, b, c, d]) => [a - PAD, b + PAD, c - PAD, d + PAD]);

export function seenFromInside(eye: Vector3, b: Box3): boolean {
  const [ex, ez] = toRoom(eye.x, eye.z), deep = Math.max(0.05, -ez); let out = false; const at: number[][] = [];
  // Where the sight line to each corner crosses the wall. A corner this side of it can't be placed, so the box counts as seen.
  for (let k = 0; k < 8; k++) { const [x, z] = toRoom(k & 1 ? b.min.x : b.max.x, k & 4 ? b.min.z : b.max.z), y = k & 2 ? b.min.y : b.max.y; if (z > 0) out = true; at.push(z > 0 ? [ex + ((x - ex) * deep) / (z + deep), eye.y + ((y - eye.y) * deep) / (z + deep)] : []); }
  if (!out) return false; if (at.some((p) => !p.length)) return true;
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return GAPS.some(([a, c, d, e]) => x1 > a && x0 < c && y1 > d && y0 < e);
}
