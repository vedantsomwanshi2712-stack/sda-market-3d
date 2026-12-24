/** Tools for drawing a shop's print sheet: painted boards, banners, menus and badges. Everything is drawn in open fonts and plain shapes; no picture is copied. */
export type Area = [x: number, y: number, w: number, h: number];

/** The typefaces a print can use, all open licensed. The files are in src/render/fonts.ts. */
export const FONTS = {
  plain: 'SDA Arimo', roman: 'SDA Cinzel', tall: 'SDA Playfair', script: 'SDA Kaushan',
  rounded: 'SdaSans', italic: 'SdaItalic', narrow: 'SdaNarrow', brush: 'SdaScript', slab: 'SdaSlab', serif: 'SdaSerif', hindi: 'SdaHindi',
  slabHeavy: 'SdaSlabHeavy', cooper: 'SdaCooper', swash: 'SdaSwash', bubble: 'SdaBubble', hand: 'SdaBrush', thin: 'SdaThin', heavyItalic: 'SdaItalicHeavy',
};
export type Face = keyof typeof FONTS;
export interface Style { font?: Face; weight?: number; italic?: boolean; /** Extra thickness, as a share of the letter height. */ bold?: number; /** Extra room between letters, as a share of the letter height. */ gap?: number }

/** Where a print sits on an N by N sheet, as texture coordinates from its bottom left corner. */
export function area(N: number, [x, y, w, h]: Area): Area { const p = 1.5; return [(x + p) / N, 1 - (y + h - p) / N, (w - 2 * p) / N, (h - 2 * p) / N]; }

/** Everything needed to paint one sheet. `at` names the areas, in pixels. */
export function printer<K extends string>(c: CanvasRenderingContext2D, at: Record<K, Area>, first = 77) {
  let seed = first; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), spaced = c as CanvasRenderingContext2D & { letterSpacing: string };
  const area = (n: K, bg: string, unit: number, draw: (w: number, h: number) => void) => { const [x, y, w, h] = at[n]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.fillStyle = bg; c.fillRect(0, 0, w, h); c.scale(unit, unit); draw(w / unit, h / unit); c.restore(); };
  const face = (o: Style, size: number) => `${o.italic ? 'italic ' : ''}${o.weight ?? (['brush', 'slabHeavy', 'cooper', 'swash', 'hand', 'thin'].includes(o.font ?? '') ? 400 : 700)} ${size}px "${FONTS[o.font ?? 'plain']}", sans-serif`;
  /** Fills the box x0 y0 x1 y1 with the ink of these words exactly. */
  const fit = (s: string, x0: number, y0: number, x1: number, y1: number, colour: string, o: Style = {}) => {
    c.save(); c.font = face(o, 200); spaced.letterSpacing = `${(o.gap ?? 0) * 200}px`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const m = c.measureText(s), b = ((o.bold ?? 0) * 200) / 2, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight - (o.gap ?? 0) * 200 + 2 * b, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2 * b;
    c.translate(x0, y0); c.scale((x1 - x0) / w, (y1 - y0) / h); c.fillStyle = c.strokeStyle = colour; if (b) { c.lineWidth = 2 * b; c.strokeText(s, m.actualBoundingBoxLeft + b, m.actualBoundingBoxAscent + b); } c.fillText(s, m.actualBoundingBoxLeft + b, m.actualBoundingBoxAscent + b); c.restore();
  };
  /** Letters round a circle. `mid` is the middle of the word, clockwise from the top; `low` words read along the bottom. */
  const round = (s: string, x: number, y: number, R: number, size: number, step: number, colour: string, low = false, o: Style = {}) => {
    c.save(); c.font = face(o, size); c.fillStyle = colour; c.textAlign = 'center'; c.textBaseline = 'middle';
    [...s].forEach((ch, i) => { const a = (i - (s.length - 1) / 2) * step * (low ? -1 : 1) + (low ? Math.PI : 0); c.save(); c.translate(x + Math.sin(a) * R, y - Math.cos(a) * R); c.rotate(low ? a - Math.PI : a); c.fillText(ch, 0, 0); c.restore(); }); c.restore();
  };
  const ring = (x: number, y: number, R: number, w: number, colour: string, a0 = 0, a1 = 7) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.arc(x, y, R, a0, a1); c.stroke(); };
  const box = (x0: number, y0: number, x1: number, y1: number, colour: string) => { c.fillStyle = colour; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const wear = (w: number, h: number, amount: number, n = 70) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = w * (0.02 + r() * 0.08), g = c.createRadialGradient(x, y, 0, x, y, q), tone = r() < 0.6 ? '60,48,30' : '255,250,235'; g.addColorStop(0, `rgba(${tone},${amount * r()})`); g.addColorStop(1, `rgba(${tone},0)`); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); } };
  /** Print too small to read. */
  const lines = (x: number, y: number, w: number, n: number, step: number, colour: string, price = false) => { c.fillStyle = colour; for (let i = 0; i < n; i++) { let u = 0; const end = w * (price ? 0.45 + r() * 0.3 : 0.75 + r() * 0.25); while (u < end - 6) { const l = Math.min(end - u, 8 + r() * 26); c.fillRect(x + u, y + i * step, l, step * 0.34); u += l + 4; } if (price) c.fillRect(x + w - 16, y + i * step, 16, step * 0.34); } };
  return { r, area, face, fit, round, ring, box, wear, lines };
}
