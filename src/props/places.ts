/** Which layout has its own list of trees and street pieces. Layouts missing here get their plain trees, fences and props dressed instead. */
import type { StreetFile } from './dressing';
import real from '../../data/street.real.json';

export const streetFiles: Record<string, StreetFile> = { real: real as StreetFile };
