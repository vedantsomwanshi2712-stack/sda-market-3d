/**
 * Works out which trees, plants and street pieces stand in a layout, and what you bump into. No three.js here: the robot walker reads it too.
 * A layout can carry its own list as a data file (see data/street.real.json); without one, its plain trees, fences and props are dressed.
 */
import { areaPoly, type Layout, type V2 } from '../core/layout';
import { headingDir, inPoly, orientedRect } from '../core/geom';
import type { Green } from './flora';
import type { Piece, Rail, StreetList, Wire } from './street';

/** What you bump into: width along the piece, then its depth. Pieces missing here let you walk through. */
const SOLID: Record<string, [number, number]> = { poleConcrete: [0.27, 0.27], poleLight: [0.2, 0.2], poleSlim: [0.15, 0.15], lampTwin: [0.3, 0.3], lampPost: [0.12, 0.12], bollardRed: [0.12, 0.12], bollardWhite: [0.1, 0.1], bollardSteel: [0.1, 0.1], bollardStone: [0.26, 0.26], bench: [1.8, 0.45], seatWall: [2.44, 0.48], matkas: [1.7, 0.6], barricade: [2.35, 0.64], binGreen: [0.6, 0.6], binBlue: [0.6, 0.6], cabinet: [1.28, 0.55], tank: [1, 1], unipole: [0.25, 0.25],  cart: [1.86, 0.9], prepTable: [1.1, 0.6], teaStall: [2.4, 0.85], umbrella: [0.4, 0.4], drum: [0.42, 0.42], stool: [0.34, 0.34], menuBoard: [0.6, 0.5], cafeTable: [0.75, 0.75], cafeChair: [0.44, 0.46], signSubway: [0.08, 0.08], signNoStop: [0.08, 0.08], signDirection: [0.08, 0.08], signParking: [0.08, 0.08], cage: [1.2, 0.8], hoseReel: [0.6, 0.3], signTall: [0.92, 0.12], sheetFence: [4.8, 0.12], redBox: [2.16, 0.66], cupboard: [1.05, 0.45], barGate: [2.5, 0.06], barGateWide: [6.2, 0.08], boardDTDC: [1.3, 0.1] };
/** Pieces that stand on two posts, and how far to each side the posts are. */
const POSTS: Record<string, number[]> = { billboard: [0, -2.3], welcome: [-1.05, 1.05], hoarding: [-1.1, 1.1] };
/** Trunk or pot width at scale 1. */
const GIRTH: Record<string, number> = { fig: 0.9, figTall: 0.8, avenue: 0.5, neem: 0.45, neemLean: 0.4, kikar: 0.3, kikarTall: 0.35, young: 0.14, rubber: 0.14 };
const OPEN_PLANTS = new Set(['lily', 'tuft', 'bush', 'croton', 'bigleaf', 'fallen']);
const RAIL_TOP: Record<string, number> = { hairpin: 1, median: 1.2, 'gate-green': 1, garden: 0.95, steel: 1, grille: 0.7 };

export const isTree = (kind: string) => kind in GIRTH;
export interface Solid { poly: V2[]; y0: number; y1: number }
export interface Dressing { greens: Green[]; street: StreetList; solids: Solid[] }
/** A layout's own list. `source` and `from` say how sure each place is; the app ignores them. */
export interface StreetFile { greens: Green[]; pieces: Piece[]; rails?: Rail[]; wires?: Wire[] }

/** Height of the ground at a spot, so pieces follow kerbs and plinths when those move. */
export function groundAt(l: Layout, x: number, z: number): number { let y: number | null = null; for (const g of l.grounds) if (inPoly(x, z, areaPoly(g)) && (y === null || g.y > y)) y = g.y; return y ?? 0; }

export function dress(layout: Layout, file: StreetFile | null): Dressing {
  const plain = file ? null : fromBlockout(layout), greens = [...(file?.greens ?? plain!.greens)], pieces = [...(file?.pieces ?? plain!.pieces)], solids: Solid[] = [];
  const rails: Rail[] = [...(file?.rails ?? []), ...layout.fences.map((f) => ({ style: f.style ?? 'steel', path: f.path, y: f.y0 }))];
  const lift = (at: number[]) => (at.length > 2 ? at : [at[0], groundAt(layout, at[0], at[1]), at[1]]);
  const out: Dressing = {
    greens: greens.map((g) => ({ ...g, at: lift(g.at) })), solids,
    street: { pieces: pieces.map((p) => ({ ...p, at: lift(p.at) })), rails: rails.map((r) => ({ ...r, y: r.y ?? groundAt(layout, ...middle(r.path)) })), wires: file?.wires ?? [] },
  };
  for (const g of out.greens) { const [x, y, z] = g.at, s = g.scale ?? 1, w = GIRTH[g.kind] ? GIRTH[g.kind] * s : g.pot && g.pot !== 'none' ? 0.42 * s : OPEN_PLANTS.has(g.kind) ? 0 : 0.3 * s; if (w) solids.push({ poly: orientedRect(x, z, w * 0.9, w * 0.9, 0), y0: y - 0.3, y1: y + (GIRTH[g.kind] ? 3 : 0.8) }); }
  for (const p of out.street.pieces) {
    const [x, y, z] = p.at, s = p.scale ?? 1, turn = p.turn ?? 180, size = SOLID[p.kind], [dx, dz] = headingDir(turn);
    if (size) solids.push({ poly: orientedRect(x, z, size[1] * s, size[0] * s, turn), y0: y - 0.3, y1: y + 1.6 });
    for (const u of POSTS[p.kind] ?? []) solids.push({ poly: orientedRect(x + dz * u * s, z - dx * u * s, 0.25, 0.25, turn), y0: y - 0.3, y1: y + 2.5 });
  }
  for (const r of out.street.rails) for (let i = 0; i < r.path.length - 1; i++) {
    const [ax, az] = r.path[i], [bx, bz] = r.path[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < 0.05) continue;
    solids.push({ poly: orientedRect((ax + bx) / 2, (az + bz) / 2, len, 0.12, (Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI), y0: r.y! - 0.3, y1: r.y! + (RAIL_TOP[r.style] ?? 1) });
  }
  return out;
}
const middle = (path: number[][]): [number, number] => { const a = path[0], b = path[1] ?? a; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };

/** Turns the block-out's plain lists into real pieces, the same way every time. */
function fromBlockout(l: Layout): { greens: Green[]; pieces: Piece[] } {
  const greens: Green[] = [], pieces: Piece[] = [], kinds = ['neem', 'avenue', 'figTall', 'neemLean', 'fig', 'avenue'];
  l.trees.forEach(([x, z, s], i) => greens.push({ kind: kinds[i % kinds.length], at: [x, z], turn: (i * 137) % 360, scale: 0.85 * s }));
  l.farTrees.forEach(([x, z, s], i) => greens.push({ kind: ['avenue', 'neem', 'kikarTall'][i % 3], at: [x, -0.2, z], turn: (i * 137) % 360, scale: 0.85 * s }));
  l.props.forEach((p, i) => {
    const [x, z] = p.at, turn = p.yaw ?? 0;
    if (p.kind === 'table') { pieces.push({ kind: 'cafeTable', at: [x, z], turn: i * 31 }); for (const k of [0, 1, 2]) { const a = i * 40 + k * 120 + 15, [dx, dz] = headingDir(a); pieces.push({ kind: 'cafeChair', at: [x + dx * 0.72, z + dz * 0.72], turn: a + 180 + ((i + k) % 3) * 9 }); } }
    else if (p.kind === 'bench') pieces.push({ kind: 'bench', at: [x, z], turn }); else if (p.kind === 'stall') pieces.push({ kind: 'teaStall', at: [x, z], turn: turn + 180 });
    else if (p.kind === 'planter') { const [dx, dz] = headingDir(turn + 90); for (const k of [-1, 0, 1]) greens.push({ kind: ['dieffenbachia', 'palm', 'ficus', 'dracaena'][(i + k + 4) % 4], at: [x + dx * k * 0.62, z + dz * k * 0.62], pot: k ? 'terracotta' : 'white', turn: i * 70 + k * 50 }); }
    else throw new Error(`Unknown prop: ${p.kind}`);
  });
  return { greens, pieces };
}
