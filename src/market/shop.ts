/**
 * What a detailed shopfront is made of, and how it is hung on the real layout.
 *
 * Every shop is one file in src/market/shops that exports a Design, listed in one of the two row files there. A design takes over the plain
 * front with the same id in data/layout.real.json: the plain glass and sign disappear, the wall behind is opened, and the design stands in their place.
 *
 * The shop's own frame, in metres: x = right as you face it, y = up from the shop floor, z = out towards you. `base` is the shop floor's height above the court.
 */
import type { Kit, P3 } from './kit';
import type { Surface, V2 } from '../core/layout';

export interface Prop { model: string; x: number; y: number; z: number; turn: number; scale: number; inside?: boolean }
export interface Lamp { at: P3; colour: P3; power: number; down?: boolean }
/** Solid things, as x0 x1 z0 z1 and height, for walking into. */
export interface Block { box: [number, number, number, number]; y0: number; y1: number }
export interface Shop { kit: Kit; props: Prop[]; lamps: Lamp[]; blocks: Block[] }

export interface Design {
  name: string;
  /** How much of the wall it covers, from x = 0. */ width: number;
  /** Metres it hangs past the end of the building on purpose: a corner column, or a canopy that turns the corner. */ over?: number;
  /** Where the left end of the front's sign line in the layout falls in the shop's own frame. */ line: { x: number; z: number };
  /** For things with no front in the layout, such as upper floors: their own line on the map, left to right as you face it. */ at?: { a: V2; b: V2 };
  /** Heights above the court between which it replaces the building's wall. Left out: all of it. */ wall?: [number, number];
  /** Height of the shop floor above the court. Left out: the front's own `floor`, or 0. */ base?: number;
  /** Ids of other plain signs in the layout that it replaces. */ signs?: string[];
  /** Raised floors of its own that you can stand on: x0 x1 z0 z1, and height above the court. */ floors?: { box: [number, number, number, number]; y: number; surface: Surface }[];
  /** Steps down from such a floor, straight out towards you. `x` and `z` are the middle of the top edge. */ steps?: { x: number; z: number; y: number; width: number; risers: number; riser: number; tread: number; surface: Surface }[];
  /** Size of its print sheet in pixels: 512, 1024 or 2048. Left out: nothing is printed. */ sheet?: number;
  paint?(c: CanvasRenderingContext2D): void;
  build(base: number): Shop;
}
