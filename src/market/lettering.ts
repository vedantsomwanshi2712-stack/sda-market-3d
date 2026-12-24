/** Sign lettering drawn by hand where no open font is close enough. Shapes only: outlines were read off the flattened sign pictures, no pixels are used. */
import { CatmullRomCurve3, Shape, Vector2, Vector3 } from 'three';
import { outline } from './shops/sandoz-logos';

export type Place = (x: number, y: number) => [number, number];

/** A brush stroke: x, y and width at points along it, drawn as one solid shape with a pointed or blunt end. */
export function stroke(points: [number, number, number][], place: Place, steps = 5): Shape {
  const curve = new CatmullRomCurve3(points.map(([x, y, w]) => new Vector3(x, y, w)), false, 'centripetal'), n = (points.length - 1) * steps, a: Vector2[] = [], b: Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), q = curve.getPoint(Math.min(1, i / n + 0.01)), o = curve.getPoint(Math.max(0, i / n - 0.01)), dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1, w = Math.max(0.3, p.z / 2);
    a.push(new Vector2(...place(p.x - (dy / l) * w, p.y + (dx / l) * w))); b.push(new Vector2(...place(p.x + (dy / l) * w, p.y - (dx / l) * w)));
  }
  return new Shape([...a, ...b.reverse()]);
}

// Subway: 170 units to a metre, from 0.3 m left of and above the board.
const SUB = [
  'M216 72 L184 74 C164 78 154 92 159 107 C165 119 182 122 194 132 C198 137 195 141 188 141 L159 141 L158 130 L132 152 L157 171 L158 162 L196 162 C212 161 221 150 220 136 C219 120 208 112 196 107 C190 104 184 101 182 98 L216 97 Z',
  'M227 74 L255 74 L251 134 C251 144 268 144 268 134 L270 75 L297 75 L294 138 C292 156 278 164 259 164 C238 164 224 154 225 134 Z',
  'M305 75 L352 74 C370 75 375 86 374 98 C373 108 370 113 363 117 C371 121 375 128 373 138 C371 154 360 163 344 163 L299 163 Z M331 95 L329 110 L346 110 C350 108 350 98 346 95 Z M329 127 L327 143 L344 143 C349 142 349 130 346 127 Z',
];
const WAY = [
  'M386 74 L410 73 L409 134 C410 141 422 141 423 134 L424 73 L449 73 L447 134 C448 141 460 141 461 134 L463 73 L489 73 L486 138 C483 154 470 160 455 160 C446 160 440 158 435 154 C430 159 424 160 414 160 C396 160 385 150 385 136 Z',
  'M495 158 L497 96 C498 78 510 71 530 71 C550 71 563 80 562 98 L561 158 L537 158 L538 134 L519 133 L517 158 Z M523 91 C518 93 517 104 517 115 L540 115 C541 112 541 93 536 91 Z',
  'M571 74 L595 72 L596 100 C597 114 612 114 613 102 C613 82 622 73 638 72 L652 72 L653 62 L680 80 L652 103 L651 91 L644 91 C637 92 636 97 637 106 C636 122 628 131 617 134 L615 158 L590 160 L590 134 C576 130 570 118 570 102 Z',
];
export const sub = (p: Place) => SUB.map((d) => outline(d, p));
export const way = (p: Place) => WAY.map((d) => outline(d, p));

/** Costa's leaf-shaped S, 62 wide and 118 high, standing on y = 100. */
export const costaS = (p: Place) => outline('M58 0 C28 0 0 10 0 36 C0 62 28 68 28 88 C28 104 16 109 4 118 C34 116 62 106 62 76 C62 48 36 46 36 28 C36 14 46 6 58 0 Z', p);

// Helter Skelter: the letters of the straightened back-lane board. The same set hangs on the front with wider gaps.
const HS: Record<string, [string, number, number]> = {
  H: ['M8 98 L24 97 L20 106 L20 182 L41 158 L41 106 L38 98 L56 97 L58 102 L53 108 L54 238 L64 252 L44 246 L40 236 L41 180 L20 200 L20 238 L28 252 L8 248 Z', 8, 64],
  e: ['M545 154 L594 150 L597 156 L597 182 L565 206 L565 222 L580 222 L587 213 L597 226 L590 246 L550 247 L543 238 Z M565 171 L565 183 L578 180 L579 167 Z', 543, 597],
  l: ['M622 90 L638 88 L636 98 L632 236 L642 252 L628 246 L610 244 L614 232 L620 100 Z', 610, 642],
  t: ['M656 170 L670 158 L680 137 L683 160 L702 155 L710 170 L700 176 L684 174 L684 282 L694 299 L672 290 L663 276 L664 174 Z', 656, 710],
  r: ['M803 142 L855 141 L854 186 L842 190 L833 182 L842 178 L838 165 L824 164 L824 234 L836 250 L820 244 L800 246 L806 234 L806 152 Z', 800, 855],
  S: ['M368 84 L418 80 L403 148 L418 166 L418 236 L412 246 L366 246 L364 182 L378 180 L378 214 L400 214 L400 172 L372 150 Z M386 98 L386 134 L394 134 L400 98 Z', 364, 418],
  k: ['M466 98 L486 118 L486 178 L498 152 L522 148 L530 158 L506 186 L528 240 L538 254 L512 246 L492 196 L486 202 L486 236 L492 250 L464 246 L468 234 L468 112 Z', 464, 538],
};
/** One letter with its left edge at `x`. `top` and `scale` place the picture's own heights, so letters keep their uneven line. */
export function gothic(ch: string, x: number, top: number, scale: number, drop = 0, wide = scale): Shape { const [d, left] = HS[ch]; return outline(d, (u, v) => [x + (u - left) * wide, top - (v + drop) * scale]); }

// Spice Aangan: loose brush letters, in pixels of the flattened picture, 170 to a metre.
const SPICE: [number, number, number][][] = [
  [[470, 298, 3], [456, 303, 9], [447, 309, 9], [460, 317, 11], [473, 327, 11], [462, 338, 10], [448, 347, 8], [438, 353, 3]],
  [[488, 310, 8], [484, 330, 9], [480, 350, 9], [484, 370, 3]], [[486, 326, 5], [499, 313, 8], [509, 318, 10], [508, 330, 9], [500, 342, 7], [487, 350, 3]],
  [[527, 306, 8], [525, 324, 9], [528, 347, 5]],
  [[554, 324, 6], [548, 312, 8], [541, 318, 8], [537, 332, 8], [542, 348, 9], [552, 350, 9], [561, 339, 5]],
  [[566, 332, 6], [575, 326, 7], [577, 312, 7], [570, 306, 7], [565, 318, 8], [565, 334, 9], [573, 345, 8], [584, 345, 8], [596, 340, 3]],
  [[662, 296, 8], [652, 316, 9], [643, 332, 9], [634, 347, 5]], [[665, 298, 10], [668, 320, 11], [670, 340, 9], [673, 357, 5]], [[645, 335, 5], [662, 331, 6], [680, 322, 4]],
  [[707, 318, 6], [699, 322, 7], [691, 335, 9], [693, 347, 9], [700, 345, 8], [706, 332, 7]], [[703, 305, 8], [709, 322, 9], [709, 338, 8], [715, 349, 5]],
  [[724, 311, 9], [725, 330, 9], [730, 347, 7]], [[730, 345, 6], [737, 328, 7], [746, 312, 8], [748, 330, 9], [747, 352, 5]],
  [[776, 312, 6], [768, 318, 7], [762, 333, 8], [766, 343, 8], [773, 338, 6], [777, 322, 6]], [[776, 310, 6], [783, 322, 9], [783, 342, 8], [777, 360, 7], [767, 370, 3]],
  [[812, 316, 6], [804, 320, 7], [797, 335, 8], [799, 345, 8], [806, 343, 8], [813, 330, 7]], [[812, 309, 7], [814, 325, 8], [817, 342, 8], [826, 344, 4]],
  [[826, 304, 8], [829, 328, 9], [834, 343, 7]], [[834, 342, 6], [842, 322, 7], [850, 308, 9], [850, 330, 8], [852, 347, 4]],
];
export const spice = (p: Place) => SPICE.map((s) => stroke(s, p, 4));

/** The neon word "Coffee" in The Cakecity's window, as one bent tube over a 100 by 60 box. */
export const COFFEE: [number, number][][] = [
  [[20, 12], [14, 4], [5, 14], [1, 32], [5, 45], [14, 44], [21, 36], [25, 28], [31, 27], [33, 36], [28, 44], [23, 40], [25, 30], [33, 30], [41, 22], [47, 8], [43, 3], [40, 18], [38, 40], [35, 57], [32, 54], [38, 40], [47, 30], [55, 18], [58, 5], [54, 3], [51, 20], [49, 42], [46, 58], [43, 55], [49, 40], [58, 37], [66, 32], [66, 26], [61, 28], [60, 38], [65, 44], [73, 38], [80, 32], [80, 26], [75, 28], [74, 38], [79, 44], [88, 40], [99, 30]],
];
