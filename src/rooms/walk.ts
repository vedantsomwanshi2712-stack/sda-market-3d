/** Opens the building for the room behind Helter Skelter's back door: what is solid, what you stand on, and the flight of steps. */
import type { Floor, Prism } from '../world/build';
import type { StairDef, V2 } from '../core/layout';
import type { Cut } from '../core/geom';
import { F, FOOT, LUMPS, OUT, RISER, ROOM, toMap } from './plan';

const { door: D, stair: S } = ROOM, rect = (x0: number, x1: number, z0: number, z1: number): V2[] => [toMap(x0, z0), toMap(x1, z0), toMap(x1, z1), toMap(x0, z1)];

/** The building's outline with a slot cut in from the lane side: x from..to, back to z. */
function slot(poly: V2[], x0: number, x1: number, z: number): V2[] {
  // The lane wall is the outline edge both ends of the slot fall on.
  const a = toMap(x0, 0), b = toMap(x1, 0), on = (p: V2, q: V2, m: V2) => Math.abs((q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]);
  const e = poly.findIndex((p, i) => { const q = poly[(i + 1) % poly.length]; return on(p, q, a) < 0.05 && on(p, q, b) < 0.05; }); if (e < 0) throw new Error('Helter Skelter: the lane wall is not where the plan expects it');
  const near = (m: V2) => Math.hypot(m[0] - poly[e][0], m[1] - poly[e][1]), cut: V2[] = [a, toMap(x0, z), toMap(x1, z), b]; if (near(a) > near(b)) cut.reverse();
  return [...poly.slice(0, e + 1), ...cut, ...poly.slice(e + 1)];
}

export function openRoom(poly: V2[], height: number): { prisms: Prism[]; floors: Floor[]; stairs: StairDef[] } {
  const solid = (p: V2[], y0: number, y1: number): Prism => ({ poly: p, y0, y1, mat: 'concrete', solid: true, hidden: true }), top = F + ROOM.ceiling;
  const floor = (p: V2[], y: number): Floor => ({ poly: p, holes: [], y, mat: 'tile', walk: true, surface: 'tile', hidden: true });
  const prisms = [
    // Below the restaurant only the stairs are hollow. Their slot runs on a little past the top step, so the edge of the floor doesn't stop your feet.
    solid(slot(poly, S.x0, S.x1, S.top - 0.4), 0, F - 0.02), solid(slot(poly, ROOM.x0, ROOM.x1, ROOM.z0), F - 0.02, top), solid(poly, top, height),
    // The lane wall: whole above the restaurant floor, and round the door below it.
    solid(rect(0, 7, ROOM.z1, 0), F, top), solid(rect(S.x0 - 0.1, S.x1 + 0.1, ROOM.z1, 0), D.sill + D.head, F), solid(rect(S.x0 - 0.1, D.x0, ROOM.z1, 0), 0, F), solid(rect(D.x1, S.x1 + 0.1, ROOM.z1, 0), 0, F),
    ...LUMPS.map((l) => solid(rect(...l.box), F + l.y0, F + l.y1)),
  ];
  // A sloping ceiling follows the steps up; only the camera ever meets it.
  for (let i = 0; i < 6; i++) { const z1 = ROOM.z1 - i * 0.95, y = Math.min(top - 0.1, 3.0 + Math.max(0, i - 1) * 0.66); prisms.push(solid(rect(S.x0, S.x1, z1 - 0.95, z1), y, top)); }
  return {
    prisms,
    floors: [floor(rect(D.x0 - 0.05, D.x1 + 0.1, FOOT - 0.01, 0.34), D.sill), floor(rect(D.x0 - 0.1, D.x1 + 0.1, 0.3, 0.68), D.sill / 2), floor(rect(ROOM.x0, ROOM.x1, ROOM.z0, S.top), F), floor(rect(S.x1, ROOM.x1, S.top - 0.01, ROOM.z1), F)],
    stairs: [{ id: 'steps-helter-skelter', top: toMap((S.x0 + S.x1) / 2, S.top), heading: (Math.atan2(OUT[0], -OUT[1]) * 180) / Math.PI, width: S.x1 - S.x0, topY: F, flights: [S.risers], riser: RISER, tread: S.tread, landing: 0, surface: 'tile' }],
  };
}

/** The door and windows as gaps in the lane wall, for working out the daylight inside. */
export function gaps(poly: V2[]): Cut[] {
  return poly.flatMap((p, edge) => {
    const q = poly[(edge + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), along = (m: V2) => ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / len, off = (m: V2) => Math.abs((q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0])) / len;
    if (off(toMap(0, 0)) > 0.05 || off(toMap(7, 0)) > 0.05) return [];
    return ([[D.x0, D.x1, D.sill, D.sill + D.head], ...ROOM.windows.map(([a, b]) => [a, b, F + ROOM.sill, F + ROOM.lintel])] as number[][]).map(([a, b, y0, y1]) => { const u = [along(toMap(a, 0)), along(toMap(b, 0))]; return { edge, from: Math.min(...u), to: Math.max(...u), y0, y1 }; });
  });
}
