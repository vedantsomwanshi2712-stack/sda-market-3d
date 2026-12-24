import standin from '../../data/layout.standin.json';
import real from '../../data/layout.real.json';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Surface = 'paving' | 'asphalt' | 'concrete' | 'tile' | 'leaves';
export interface Area { rect?: number[]; poly?: number[][] }
/** What a flat surface is made of: a skin from src/route/mason.ts and its colour. Without one it gets the plain block-out surface. */
export interface Look { skin: string; tint?: string; wear?: number; grime?: number; turn?: boolean }
/** The main gate. Metres along the beam from the middle of the pylon: [from, to, bottom, top] for the beam, [from, to, height] for the guard room, [from, to] for the walkers' gate. */
export interface GateDef { at: number[]; heading: number; pylon: number[]; beam: number[]; room: number[]; wicket: number[] }
/** A raised floor in front of shops, left to right as you face them from a to b. `back` and `reach` are metres behind and in front of that line. Steps run from..to along it. */
export interface PlinthDef { id: string; a: number[]; b: number[]; back: number; reach: number; height: number; style: string; steps: { from: number; to: number }[]; ramp?: { from: number; to: number; length: number }; /** Planters or columns line the edge, so nobody steps off it. */ edged?: boolean }
/** A built wall: `style` is one of those in src/route/walls.ts. */
export interface MasonryDef { path: number[][]; style: string; height: number; y0?: number; thick?: number; closed?: boolean }
/** Road paint along a path. `dash` is painted length, then gap. */
export interface MarkDef { path: number[][]; width: number; dash?: number[]; colour?: string; y?: number; wear?: number }

/** `heading` is the way the piece descends: 0 = north (-z), 90 = east, 180 = south. */
export interface StairDef { id: string; top: number[]; heading: number; width: number; topY: number; flights: number[]; riser: number; tread: number; landing: number; surface: string; pit?: boolean }
export interface RampDef { id: string; top: number[]; heading: number; width: number; length: number; topY: number; drop: number; surface: string; /** An outline to use in place of the plain rectangle. */ poly?: number[][]; look?: Look }
export interface PassageDef { id: string; poly: number[][]; open: number[]; y: number; height: number; surface: string; lamps: number[][]; heading?: number; look?: Look }
/** A line people walk along, there and back. `count` spreads several people over it; `who` is a name from tools/character/cast.py. */
export interface PersonDef { path: number[][]; speed: number; y?: number; count?: number; who?: string }
/** Someone who stays in one place: `at` is x, z and height. */
export interface SpotDef { at: number[]; heading: number; pose: 'stand' | 'talk' | 'phone' | 'sit' | 'sittalk'; who?: string }

/** One piece of lettering on a sign. `f` picks a typeface from src/render/signs.ts. */
export interface Run { t: string; c?: string; f?: string; k?: number }
/** A flat sign from a to b, left to right as you face it. Each line is a list of runs. */
export interface SignDef { id: string; a: number[]; b: number[]; y0: number; y1: number; bg: string; fg: string; lines: Run[][]; depth?: number; disc?: boolean; back?: boolean; look?: string; items?: SignItem[] }
/**
 * One word (`t`) or small picture (`m`, from src/render/marks.ts) at its measured place: `x` is metres from the board's left end, `y` metres above the ground.
 * `up` stands off the board as a solid letter, `lit` glows, `box` is the colour of a patch behind it.
 */
export interface SignItem { t?: string; m?: string; x: number[]; y: number[]; c: string; f?: string; up?: boolean; lit?: boolean; box?: string; /** Cut off at the board's edges. */ clip?: boolean }
/** One shop front, left to right as you face it. `depth` is how far the sign stands out from the wall behind. */
export interface FrontDef { id: string; name: string | null; plot: string | null; a: number[]; b: number[]; depth: number; kind: 'shop' | 'door' | 'shutter' | 'blank'; sign: SignDef | null; /** Height of the shop floor above the court. */ floor?: number }
/** A plain upright shape: `at` is its middle, `size` is along the heading, then across it. */
export interface SolidDef { at: number[]; size: number[]; heading: number; y0: number; y1: number; mat: string; ghost?: boolean }
/** Rounded see-through roof over a flight of steps. */
export interface CoverDef { stair: string; spring: number; height: number; /** Which side has louvres in place of a plastic band: -1 left or 1 right, going down. */ louvre?: number; /** Raised slab at the mouth: how far out, and from..to across. */ apron?: number[] }

export interface Layout {
  id: string; label: string; standin: boolean; bounds: number[];
  grounds: (Area & { id: string; y: number; surface: string; walk?: boolean; look?: Look; /** Drawn as part of this plinth, not as a floor. */ plinth?: string })[];
  patches: (Area & { surface: string; y?: number; look?: Look })[];
  stairs: StairDef[]; ramps: RampDef[]; passages: PassageDef[];
  roads: { id: string; path: number[][]; width: number; median: number; y: number; oneway?: number; lanes?: number; speed?: number; look?: Look; /** You can walk on it; its surface is one of the grounds. */ walk?: boolean }[];
  gates: { id: string; at: number[]; opening: number; height: number }[];
  walls: { path: number[][]; height: number; colour: string }[];
  /** `style` is a railing from src/props/pieces.ts; `y0` is what it stands on, worked out from the ground if left out. */
  fences: { path: number[][]; style?: string; y0?: number }[];
  blocks: (Area & { id: string; height: number; base: number; colour: string; fronts: number[]; unit: number; windows?: number[] })[];
  masses: (Area & { height: number; colour: string })[];
  trees: number[][]; farTrees: number[][];
  props: { kind: string; at: number[]; yaw?: number }[];
  people: PersonDef[]; spots?: SpotDef[];
  sounds: { type: string; at: number[] }[];
  points: Record<string, { at: number[]; yaw: number }>;
  fronts?: FrontDef[]; signs?: SignDef[]; solids?: SolidDef[]; covers?: CoverDef[];
  gatehouse?: GateDef; plinths?: PlinthDef[]; masonry?: MasonryDef[]; marks?: MarkDef[]; beds?: { poly: number[][]; y: number; look: Look }[];
  /** Marks on the ground: spilt water and bare earth as x, z, radius; tyre tracks as the path between the two wheels. */ groundMarks?: { wet: number[][]; pits: number[][]; tracks: number[][][] };
  kerbs?: { path: number[][]; style: string; /** How far it stands above the ground beside it. */ rise?: number }[];
  /** `kind` is a vehicle from src/life/traffic.ts, `at` is x, z and height. `driver` puts someone at the handlebar. */ parked?: { kind: string; at: number[]; heading: number; driver?: boolean }[];
  start: string; route: number[][];
  views: Record<string, { at: number[]; yaw: number; pitch: number; hour?: number; fov?: number }>;
}

export function areaPoly(a: Area): V2[] {
  if (a.poly) return a.poly as V2[];
  if (!a.rect) throw new Error('Layout piece has neither rect nor poly');
  const [x0, z0, x1, z1] = a.rect;
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
}

export const layouts: Record<string, Layout> = { real: real as unknown as Layout, standin };
