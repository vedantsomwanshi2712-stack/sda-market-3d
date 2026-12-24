/** Rooms you can walk into, set up like a detailed shop so the light bake and the drawing can treat them alike. */
import type { PlacedShop } from '../world/build';
import { helter } from './helter';
import { F, OUT, RIGHT, ROOM } from './plan';
import { paint, SHEET } from './prints';

export function rooms(): PlacedShop[] {
  const shop = helter();
  return [{ id: 'helter-inside', shop, block: ROOM.block, at: [ROOM.at[0], F, ROOM.at[1]], right: RIGHT, out: OUT, design: { name: 'Inside Helter Skelter', width: 7, line: { x: 0, z: 0 }, sheet: SHEET, paint, build: () => shop } }];
}
