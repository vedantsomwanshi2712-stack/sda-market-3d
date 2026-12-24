/** Detailed fronts on blocks B, L, C17, C and E: everything south of the main court. One line a shop. */
import type { Design } from '../shop';
import { SANDOZ } from './sandoz';
import { KENANGAN } from './kenangan';
import { LORENZO_NORTH, LORENZO_SOUTH } from './lorenzo';
import { CHAAYOS_N, CHAAYOS_W, KATHIS, UPPER_C_NORTH } from './c-north';
import { LABNEH, LENSKART, UPPER_C_WEST, VETIC_LIFT } from './c-west';
import { BEER_CAFE, C13, CANARA, CANARA_N, SPROUTS, THEOBROMA, UPPER_E_WEST } from './e-west';
import { AURA, FIRST, KUKS, OPTIK, STAIRS, SUDERSHAN, SUDERSHAN_E, UPPER_L_EAST, WAGH_N, WAGH_S } from './l-ground';
import { ARCHES, BLACK, JB, KOHLI, KOTAK, SHUT1, SHUT2, SINGH, TIMBER_S, TIMBER_W, YES } from './b-west';
import { ANGELS, B_NORTH, BIZIBEAN, BIZIBEAN_S, BROWN_DOOR, COCOBA_E, COCOBA_STAIRS, GUPTA_D, GUPTA_M, ICS, RACHNA, ROW_UP, SOUTH_LOW, SOUTH_SHUTTER, TIWARI, WHITE_WALL } from './b-east';
import { C17_E, C17_S, C_E, E_E, E_S } from './south-backs';

export const SOUTH: Record<string, Design> = {
  'cafe-sandoz': SANDOZ,
  kenangan: KENANGAN,
  'upper-l-south': LORENZO_SOUTH, 'upper-l-north': LORENZO_NORTH,
  'the-kathis': KATHIS, 'chaayos-n': CHAAYOS_N, chaayos: CHAAYOS_W, 'upper-c-north': UPPER_C_NORTH,
  lenskart: LENSKART, 'humble-pizzeria': LABNEH, 'upper-c-west': UPPER_C_WEST, 'vetic-lift': VETIC_LIFT,
  'wagh-bakri': WAGH_S, 'wagh-bakri-n': WAGH_N, 'first-coffee': FIRST, sudershan: SUDERSHAN, 'sudershan-e': SUDERSHAN_E, 'lorenzo-stairs': STAIRS, 'aura-care-clinic': AURA, 'kuks-shack': KUKS, 'optik-zone': OPTIK, 'upper-l-east': UPPER_L_EAST,
  'jb-automobiles': JB, 'singh-tyre-house': SINGH, 'c20-west-shutter-1': SHUT1, 'kohli-auto': KOHLI, 'c20-west-shutter-2': SHUT2, 'upper-c20-west': ARCHES,
  'kotak-mahindra-bank': KOTAK, 'c18-black-stairs': BLACK, 'yes-bank': YES, 'upper-c18-west': TIMBER_W, 'upper-c18-south': TIMBER_S,
  bizibean: BIZIBEAN, 'bizibean-s': BIZIBEAN_S, 'angels-in-my-kitchen': ANGELS, 'upper-c18-east': COCOBA_E, 'cocoba-stairs': COCOBA_STAIRS, 'c18-south-shutter': SOUTH_SHUTTER, 'c18-south-low': SOUTH_LOW,
  'ics-house-door': ICS, 'c19-white-wall': WHITE_WALL, 'b-brown-door': BROWN_DOOR, tiwari: TIWARI, 'gupta-departmental': GUPTA_D, 'gupta-medical': GUPTA_M, 'rachna-book-house': RACHNA, 'upper-c20-east': ROW_UP, 'c20-north': B_NORTH,
  'c17-south': C17_S, 'c17-east': C17_E, 'c-east': C_E, 'e-east': E_E, 'e-south': E_S,
  'the-beer-cafe': BEER_CAFE, theobroma: THEOBROMA, 'sprouts-and-berries': SPROUTS, 'canara-bank': CANARA, 'canara-n': CANARA_N, 'c13-ground-floor': C13, 'upper-e-west': UPPER_E_WEST,
};
