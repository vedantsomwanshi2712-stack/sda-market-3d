/**
 * Where everything stands inside Helter Skelter, for walking round. The look is in helter.ts, which is only fetched when you get near the door.
 *
 * The room's own frame is the back lane wall of plot C-3 as you face it from the lane: x = right (roughly west), z = out towards you (north), y = up.
 * All heights here are above the restaurant floor, `F` above the lane.
 *
 * The bar, the MUSIC wall and the corner seats are real. How they join up, the straight flight and all sizes in metres are guesses that fit the plot.
 */
import { uv } from '../market/uv';
import type { V2 } from '../core/layout';

/** Height of the restaurant floor above the lane. */
export const F = 4.3;
export const ROOM = {
  id: 'helter-skelter', block: 'A', at: uv(-6.4, 117.8), end: uv(-13.4, 117.8),
  /** Inner faces of the outside walls. */ x0: 0.1, x1: 6.9, z0: -13.1, z1: -0.2,
  ceiling: 2.95,
  door: { x0: 0.2, x1: 1.4, head: 2.45, sill: 0.3 },
  stair: { x0: 0.15, x1: 1.45, risers: 23, tread: 0.26, top: -7.0 },
  /** The wall between the stairs and the bar, and where it ends. */ wall: { x0: 1.45, x1: 1.6, z: -6.95 },
  /** Windows over the lane: x from, x to. */ windows: [[3.5, 4.05], [4.35, 5.8], [6.05, 6.5]] as V2[], sill: 1.0, lintel: 1.95,
  /** Low beams boxed in wood: one across the room, one from it to the windows. */ beam: { z: [-6.1, -5.55] as V2, x: [3.75, 4.3] as V2, y: 2.5 },
};
const { stair: S } = ROOM;
export const RISER = (F - ROOM.door.sill) / S.risers, RUN = (S.risers - 1) * S.tread;
/** Where the last step meets the floor inside the door. */
export const FOOT = S.top + RUN;

export type TableKind = 'four' | 'two' | 'bench' | 'corner';
/** Tables, by the middle of the top; `w` runs along x and `d` along z. `chairs` say which side each stands on and how far along. */
export interface Seat { x: number; z: number; /** Which way someone sitting there faces, in quarter turns: 0 looks towards -z, 1 towards -x, 2 towards +z, 3 towards +x. */ turn: number; style: 'ladder' | 'horseshoe'; /** Pulled out or askew a little. */ skew?: number }
export interface Table { x: number; z: number; w: number; d: number; things?: 'caddy' | 'menus' | 'station' | 'napkins' }
export const TABLES: Table[] = [
  // Along the MUSIC wall, in front of the long seat.
  { x: 5.72, z: -1.75, w: 0.7, d: 0.8, things: 'caddy' }, { x: 5.72, z: -3.35, w: 0.7, d: 0.8, things: 'menus' }, { x: 5.72, z: -4.95, w: 0.7, d: 0.8, things: 'caddy' },
  { x: 5.66, z: -7.55, w: 0.8, d: 1.2, things: 'station' }, { x: 5.66, z: -9.45, w: 0.8, d: 1.2, things: 'caddy' }, { x: 5.55, z: -11.55, w: 0.9, d: 1.1, things: 'caddy' },
  // Down the middle.
  { x: 3.3, z: -8.35, w: 0.8, d: 1.3, things: 'napkins' }, { x: 3.2, z: -11.6, w: 1.2, d: 0.8, things: 'menus' },
  // Along the inner wall.
  { x: 0.95, z: -10.5, w: 0.8, d: 1.2, things: 'caddy' },
];
export const CHAIRS: Seat[] = [
  { x: 5.08, z: -1.75, turn: 3, style: 'ladder' }, { x: 5.08, z: -3.35, turn: 3, style: 'ladder', skew: 0.12 }, { x: 5.08, z: -4.95, turn: 3, style: 'ladder' },
  { x: 4.98, z: -7.25, turn: 3, style: 'horseshoe', skew: -0.1 }, { x: 4.98, z: -7.88, turn: 3, style: 'horseshoe', skew: 0.14 }, { x: 4.98, z: -9.15, turn: 3, style: 'horseshoe', skew: 0.1 }, { x: 4.98, z: -9.78, turn: 3, style: 'horseshoe', skew: -0.16 }, { x: 4.8, z: -11.4, turn: 3, style: 'horseshoe', skew: 0.2 },
  { x: 3.98, z: -8.05, turn: 1, style: 'ladder', skew: 0.1 }, { x: 3.98, z: -8.67, turn: 1, style: 'ladder' }, { x: 2.62, z: -8.05, turn: 3, style: 'ladder', skew: -0.08 }, { x: 2.62, z: -8.67, turn: 3, style: 'ladder', skew: 0.1 },
  { x: 2.9, z: -10.92, turn: 0, style: 'ladder', skew: 0.12 }, { x: 3.52, z: -10.92, turn: 0, style: 'ladder', skew: -0.06 },
  { x: 1.62, z: -10.2, turn: 1, style: 'ladder' }, { x: 1.62, z: -10.82, turn: 1, style: 'ladder', skew: 0.1 },
];
export const BAR = { shelf: { x: [1.6, 1.98] as V2, z: [-5.35, -0.75] as V2 }, fridge: { x: [1.62, 2.24] as V2, z: [-6.2, -5.55] as V2 }, counter: { x: [3.12, 3.72] as V2, z: [-5.3, -0.2] as V2, top: 1.12 }, box: { x: [2.62, 3.12] as V2, z: [-5.3, -4.55] as V2, top: 0.92 } };
export const STOOLS: V2[] = [[4.06, -1.0], [4.06, -1.6], [4.06, -2.2], [4.06, -2.8]];
/** The long buttoned seats: depth from the wall, and from..to along it. */
export const BENCH = { deep: 0.55, west: [-12.55, -0.95] as V2, south: [2.45, 6.35] as V2, seat: 0.46, back: 0.95 };

/** x0 x1 z0 z1, bottom and top above the restaurant floor. */
export interface Lump { box: [number, number, number, number]; y0: number; y1: number }
const lump = (x0: number, x1: number, z0: number, z1: number, y1: number, y0 = 0): Lump => ({ box: [x0, x1, z0, z1], y0, y1 });
/** Everything you bump into. */
export const LUMPS: Lump[] = [
  lump(ROOM.wall.x0, ROOM.wall.x1, ROOM.wall.z, ROOM.z1, ROOM.ceiling),
  // The bar as one piece: nobody walks behind it but the staff.
  lump(BAR.box.x[0], BAR.counter.x[1], BAR.counter.z[0], ROOM.z1, 1.12), lump(BAR.shelf.x[0], BAR.box.x[0], BAR.fridge.z[0], ROOM.z1, 2.1),
  lump(ROOM.x1 - BENCH.deep, ROOM.x1, ROOM.z0, ROOM.z1, 0.95), lump(BENCH.south[0], ROOM.x1, ROOM.z0, ROOM.z0 + BENCH.deep, 0.95),
  ...TABLES.map((t) => lump(t.x - t.w / 2, t.x + t.w / 2, t.z - t.d / 2, t.z + t.d / 2, 0.76)),
  ...CHAIRS.map((c) => lump(c.x - 0.2, c.x + 0.2, c.z - 0.2, c.z + 0.2, 0.9)), ...STOOLS.map(([x, z]) => lump(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0.75)),
  // Stops the camera, not the feet: beams, the TV and the lamp shades over the counter.
  lump(2.98, 4.02, -0.62, ROOM.z1, 2.45, 1.83), ...[-1.0, -2.75, -4.5].map((z) => lump(3.27, 3.57, z - 0.15, z + 0.15, 2.4, 2.03)),
  lump(ROOM.x0, ROOM.x1, ...ROOM.beam.z, ROOM.ceiling, ROOM.beam.y), lump(...ROOM.beam.x, ROOM.beam.z[1], ROOM.z1, ROOM.ceiling, ROOM.beam.y),
];

const len = Math.hypot(ROOM.end[0] - ROOM.at[0], ROOM.end[1] - ROOM.at[1]);
export const RIGHT: V2 = [(ROOM.end[0] - ROOM.at[0]) / len, (ROOM.end[1] - ROOM.at[1]) / len], OUT: V2 = [-RIGHT[1], RIGHT[0]];
/** From the room's frame to the map, and back. */
export const toMap = (x: number, z: number): V2 => [ROOM.at[0] + RIGHT[0] * x + OUT[0] * z, ROOM.at[1] + RIGHT[1] * x + OUT[1] * z];
export const toRoom = (X: number, Z: number): V2 => { const dx = X - ROOM.at[0], dz = Z - ROOM.at[1]; return [dx * RIGHT[0] + dz * RIGHT[1], dx * OUT[0] + dz * OUT[1]]; };
/** Whether a point (on the map, height above the lane) is through the door: on the stairs or in the restaurant. */
export function indoors(X: number, y: number, Z: number): boolean { const [x, z] = toRoom(X, Z); return y > 0 && y < F + ROOM.ceiling + 0.3 && x > 0 && x < 7 && z < -0.1 && z > ROOM.z0 - 0.1; }
/** From the lane up the stairs and in to the windows, for the walking tests. */
export const WAY_IN: V2[] = [[0.8, 0.1], [0.8, -7.5], [2.3, -7.4], [4.45, -7.2], [4.45, -4.2]].map(([x, z]) => toMap(x, z));
