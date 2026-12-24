/** Detailed fronts on blocks A, X and D: the row north of the main court and the bank side. One line a shop. */
import type { Design } from '../shop';
import { AXIS, C1_UP, C2_UP, C4_UP, ICICI, ICICI_W, UNION } from './banks';
import { BARISTA, BARISTA_E, C5_E, C5_S } from './barista';
import { C6_UP, CAKECITY, SPICE_AANGAN } from './c6';
import { C7_UP, IKVITI, NEEM } from './c7';
import { AMMYS, C8_UP, SUBWAY } from './c8';
import { C9_UP, PNB } from './c9';
import { C3_UP, COSTA } from './costa';
import { LANE } from './lane';

export const NORTH: Record<string, Design> = {
  'spice-aangan': SPICE_AANGAN, 'the-cakecity': CAKECITY, 'c6-up': C6_UP, 'c7-shop-1': NEEM, ikviti: IKVITI, 'c7-up': C7_UP,
  'ammys-coffee': AMMYS, subway: SUBWAY, 'c8-up': C8_UP, 'punjab-national-bank': PNB, 'c9-up': C9_UP,
  barista: BARISTA, 'barista-e': BARISTA_E, 'c5-up-e': C5_E, 'c5-up-s': C5_S,
  'costa-coffee': COSTA, 'c3-up': C3_UP, 'union-bank': UNION, 'c4-up': C4_UP, 'axis-bank': AXIS, 'c2-up': C2_UP, 'icici-bank': ICICI, 'icici-bank-w': ICICI_W, 'c1-up': C1_UP,
  ...LANE,
};
