/** The ground and the route: everything you walk on, plus the gate, the kerbs, the walls and the subway. */
import { areaPoly, type Layout, type Look, type V2 } from '../core/layout';
import type { Ramp, Stair } from '../world/build';
import { signedArea } from '../core/geom';
import { gate } from './gate';
import { kerbs, marks, masonry, plinths } from './ground';
import { Mason, type Part, type Skin } from './mason';
import { cover, passage, steps } from './subway';

/** A flat or evenly sloping surface. `ys` gives a height per corner when it slopes; `lift` is how many layers it lies above the floor. */
export interface Flat { poly: V2[]; holes: V2[][]; y: number; ys?: number[]; look: Look; up: 1 | -1; lift: number }
export interface Route { parts: Map<Skin, Part>; flats: Flat[]; solids: Mason['solids']; /** Compass turn of the paving pattern. */ turn: number }

export function route(layout: Layout, stairs: Stair[], ramps: Ramp[]): Route {
  const m = new Mason(), flats: Flat[] = [], flat = (poly: V2[], y: number, look: Look, o: Partial<Flat> = {}) => flats.push({ poly, holes: [], y, look, up: 1, lift: 0, ...o });
  const roof = (s: Stair) => { const p = layout.passages.find((q) => Math.abs(q.y - (s.def.topY - s.drop)) < 0.01); return p ? p.y + p.height : null; };
  for (const s of stairs) steps(m, s, s.def.pit ? roof(s) : null);
  for (const c of layout.covers ?? []) cover(m, stairs.find((s) => s.def.id === c.stair)!, c);
  for (const p of layout.passages) { passage(m, p); flat(p.poly as V2[], p.y, p.look ?? { skin: 'kota', tint: '#e6dac6', grime: 0.35 }); flat(p.poly as V2[], p.y + p.height, { skin: 'plaster', tint: '#e4dfd2', grime: 0.35 }, { up: -1 }); }
  if (layout.gatehouse) gate(m, layout.gatehouse);
  if (layout.kerbs) kerbs(m, layout.kerbs); if (layout.marks) marks(m, layout.marks); if (layout.masonry) masonry(m, layout.masonry); if (layout.plinths) plinths(m, layout.plinths);
  for (const g of layout.grounds) if (g.look && !g.plinth && !g.id.startsWith('bed')) m.skirt('slab', areaPoly(g), g.y - (g.y > 0.05 ? g.y : 0.4), g.y, { tint: '#a79e90', grime: 0.6 });
  for (const p of layout.patches) if (p.look) flat(areaPoly(p), (p.y ?? 0) + 0.004, p.look, { lift: 1 });
  for (const b of layout.beds ?? []) { m.solids.push({ poly: b.poly as V2[], y0: -0.3, y1: b.y }); }
  for (const r of ramps) if (r.def.look) {
    const ys = r.poly.map(([x, z]) => r.y(x, z) + 0.003), n = r.poly.length, side = signedArea(r.poly) > 0 ? 1 : -1; flat(r.poly, 0, r.def.look, { ys, lift: 1 });
    r.poly.forEach(([x, z], i) => { const [p, q] = r.poly[(i + 1) % n], len = Math.hypot(p - x, q - z) || 1; m.face('slab', [[x, -0.3, z], [p, -0.3, q], [p, ys[(i + 1) % n], q], [x, ys[i], z]], { tint: '#a79e90', grime: 0.6, n: [(side * (q - z)) / len, 0, (-side * (p - x)) / len], uv: [[0, -0.3], [len, -0.3], [len, ys[(i + 1) % n]], [0, ys[i]]] }); });
  }
  return { parts: m.parts, flats, solids: m.solids, turn: layout.covers?.length ? layout.stairs[0].heading - 270 : 0 };
}
