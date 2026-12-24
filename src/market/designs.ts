/** Every detailed shopfront, by the id of the front it takes over in the layout. */
import type { Layout } from '../core/layout';
import type { Design } from './shop';
import { NORTH } from './shops/north';
import { SOUTH } from './shops/south';

export const DESIGNS: Record<string, Design> = { ...NORTH, ...SOUTH };

/** Ids of the plain fronts and signs in a layout that a detailed shop has replaced. */
export function replaced(layout: Layout): Set<string> {
  if (!layout.fronts) return new Set();
  return new Set(Object.entries(DESIGNS).flatMap(([id, d]) => [id, ...(d.signs ?? []), ...layout.fronts!.flatMap((f) => (f.id === id && f.sign ? [f.sign.id] : []))]));
}
