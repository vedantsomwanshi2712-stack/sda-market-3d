/** The open-licensed typefaces used on signs and shop prints. Each is loaded once. Names match FONTS in src/market/print.ts. */
import { file } from '../core/files';
import poppins from '@fontsource/poppins/files/poppins-latin-700-normal.woff2?url';
import poppinsItalic from '@fontsource/poppins/files/poppins-latin-700-italic.woff2?url';
import oswald from '@fontsource/oswald/files/oswald-latin-700-normal.woff2?url';
import pacifico from '@fontsource/pacifico/files/pacifico-latin-400-normal.woff2?url';
import slab from '@fontsource/roboto-slab/files/roboto-slab-latin-700-normal.woff2?url';
import hind from '@fontsource/hind/files/hind-devanagari-700-normal.woff2?url';
import playfair from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url';
import arimo from '../assets/fonts/arimo-latin-400-normal.woff2?url';
import arimoBold from '../assets/fonts/arimo-latin-700-normal.woff2?url';
import arimoItalic from '../assets/fonts/arimo-latin-400-italic.woff2?url';
import arimoBoldItalic from '../assets/fonts/arimo-latin-700-italic.woff2?url';
import cinzel from '../assets/fonts/cinzel-latin-700-normal.woff2?url';
import playfairBlack from '../assets/fonts/playfair-display-latin-900-normal.woff2?url';
import kaushan from '../assets/fonts/kaushan-script-latin-400-normal.woff2?url';
import slabHeavy from '@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2?url';
import cooper from '@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2?url';
import swash from '@fontsource/berkshire-swash/files/berkshire-swash-latin-400-normal.woff2?url';
import bubble from '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?url';
import hand from '@fontsource/caveat-brush/files/caveat-brush-latin-400-normal.woff2?url';
import thin from '@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2?url';
import heavyItalic from '@fontsource/poppins/files/poppins-latin-900-italic.woff2?url';
import dancing from '@fontsource/dancing-script/files/dancing-script-latin-700-normal.woff2?url';
import { FONTS } from '../market/print';

const FILES: [string, string, string, string?][] = [
  [FONTS.plain, arimo, '400'], [FONTS.plain, arimoBold, '700'], [FONTS.plain, arimoItalic, '400', 'italic'], [FONTS.plain, arimoBoldItalic, '700', 'italic'],
  [FONTS.roman, cinzel, '700'], [FONTS.tall, playfairBlack, '900'], [FONTS.script, kaushan, '400'],
  [FONTS.rounded, poppins, '700'], [FONTS.italic, poppinsItalic, '700'], [FONTS.narrow, oswald, '700'], [FONTS.brush, pacifico, '400'], [FONTS.slab, slab, '700'], [FONTS.serif, playfair, '700'], [FONTS.hindi, hind, '700'],
  [FONTS.slabHeavy, slabHeavy, '400'], [FONTS.cooper, cooper, '400'], [FONTS.swash, swash, '400'], [FONTS.bubble, bubble, '700'], [FONTS.hand, hand, '400'], [FONTS.thin, thin, '400'], [FONTS.heavyItalic, heavyItalic, '700'],
  // Names the small pictures in marks.ts use.
  ['SdaBold', poppins, '400'], ['SdaRoman', cinzel, '400'], ['SdaDancing', dancing, '400'],
];
let once: Promise<void> | undefined;
export const loadFonts = () => (once ??= Promise.all(FILES.map(async ([name, url, weight, style = 'normal']) => { try { document.fonts.add(await new FontFace(name, await file(url), { weight, style }).load()); } catch (e) { console.warn(`Going on without the typeface ${name}:`, e); } })).then(() => undefined));
