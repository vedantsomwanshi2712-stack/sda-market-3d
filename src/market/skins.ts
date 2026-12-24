/** How each surface looks. `photo` names a texture set in src/assets/tex, `metres` is how much wall one copy covers. */
import type { Skin } from './kit';

export interface SkinInfo { photo?: string; metres: number; rough: number; metal: number; bump: number; /** Average colour, for bounced light. */ mean: [number, number, number] }
const PLAIN: [number, number, number] = [0.8, 0.8, 0.8];
export const SKINS: Record<Skin, SkinInfo> = {
  plaster: { photo: 'plaster', metres: 2, rough: 0.95, metal: 0, bump: 1, mean: PLAIN }, planks: { photo: 'planks', metres: 1.5, rough: 0.8, metal: 0, bump: 1, mean: [0.056, 0.033, 0.026] },
  deck: { photo: 'deck', metres: 1.5, rough: 1, metal: 0, bump: 1.3, mean: [0.1, 0.095, 0.085] }, veneer: { photo: 'veneer', metres: 1.4, rough: 0.9, metal: 0, bump: 0.6, mean: [0.36, 0.212, 0.098] },
  fabric: { photo: 'fabric', metres: 0.35, rough: 1, metal: 0, bump: 0.7, mean: PLAIN }, shutter: { photo: 'shutter', metres: 1.6, rough: 0.9, metal: 0, bump: 1.4, mean: PLAIN },
  stone: { photo: 'stone', metres: 2.3, rough: 1, metal: 0, bump: 1, mean: [0.15, 0.152, 0.148] }, concrete: { photo: 'concrete', metres: 1.5, rough: 1, metal: 0, bump: 1, mean: [0.299, 0.278, 0.219] },
  marble: { photo: 'marble', metres: 3, rough: 1, metal: 0, bump: 0.5, mean: [0.62, 0.6, 0.56] }, brick: { photo: 'brick', metres: 3, rough: 1, metal: 0, bump: 1, mean: [0.434, 0.193, 0.101] },
  paint: { metres: 1, rough: 0.5, metal: 0, bump: 0, mean: [1, 1, 1] }, metal: { metres: 1, rough: 0.34, metal: 0.85, bump: 0, mean: [1, 1, 1] },
  print: { metres: 1, rough: 0.6, metal: 0, bump: 0, mean: [0.4, 0.4, 0.4] }, glow: { metres: 1, rough: 1, metal: 0, bump: 0, mean: [0, 0, 0] }, leaf: { metres: 1, rough: 0.5, metal: 0, bump: 0, mean: [1, 1, 1] }, glass: { metres: 1, rough: 0, metal: 0, bump: 0, mean: [0, 0, 0] },
  gloss: { metres: 1, rough: 0.12, metal: 0, bump: 0, mean: [1, 1, 1] }, patch: { metres: 2.4, rough: 0.34, metal: 0, bump: 0, mean: [0.24, 0.18, 0.13] }, lit: { metres: 1, rough: 1, metal: 0, bump: 0, mean: [0, 0, 0] },
};
